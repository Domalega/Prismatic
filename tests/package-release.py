"""Build the two Prismatic 1.0 downloads from a committed tree, never the working copy."""
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import subprocess
import sys
import tarfile
from zipfile import ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ["index.html", "favicon.png", "README.md", "signal-02.html", "tau-ceti.html",
          "Prismatic", "docs", "wallpapers"]
OFFLINE = "Prismatic-1.0.0-offline.zip"
WALLPAPER = "Prismatic-1.0.0-Wallpaper-Engine.zip"


def check_collection(data):
    with ZipFile(BytesIO(data)) as archive:
        if archive.testzip():
            raise ValueError("Invalid collection archive")
        prefix = "Prismatic - Signal 02 Interactive/"
        names = {prefix + f for f in ["project.json", "index.html", "preview.jpg", "scene.js"]}
        if set(archive.namelist()) != names or len(archive.infolist()) != len(names):
            raise ValueError("Unexpected project contents")
        project = json.loads(archive.read(prefix + "project.json"))
        if "workshopid" in project or project["file"] != "index.html":
            raise ValueError("Collection must be portable")
        options = project["general"]["properties"]["scene"]["options"]
        ids = {option["value"] for option in options}
        if len(options) != 20 or len(ids) != 20:
            raise ValueError("Expected 20 distinct scenes")
        return ids


def build(dest, ref):
    data = subprocess.check_output(["git", "archive", "--format=tar", ref, "--", *PUBLIC], cwd=ROOT)
    files = {}
    with tarfile.open(fileobj=BytesIO(data), mode="r:") as tree:
        for member in tree:
            if member.isdir():
                continue
            if not member.isfile() or ".." in Path(member.name).parts:
                raise ValueError(member.name)
            if member.name.startswith("wallpapers/") and (
                member.name.count("/") != 1 or not member.name.endswith((".zip", ".jpg", ".md"))
            ):
                raise ValueError("Unexpected wallpaper file: " + member.name)
            files[member.name] = tree.extractfile(member).read()
    bundle = files["wallpapers/signal-02.zip"]
    ids = check_collection(bundle)
    for scene in ids:
        with ZipFile(BytesIO(files[f"wallpapers/{scene}.zip"])) as archive:
            if archive.testzip():
                raise ValueError(scene)
            projects = [name for name in archive.namelist() if name.endswith("/project.json")]
            if len(projects) != 1 or "workshopid" in json.loads(archive.read(projects[0])):
                raise ValueError(scene)
        for thumb in (f"wallpapers/{scene}.jpg", f"Prismatic/assets/presets/{scene}.jpg"):
            if not files[thumb].startswith(b"\xff\xd8"):
                raise ValueError(thumb)
    dest.mkdir(parents=True, exist_ok=True)
    (dest / WALLPAPER).write_bytes(bundle)
    # Fixed ZIP metadata gives identical hashes on Windows and the Linux runner.
    with ZipFile(dest / OFFLINE, "w") as archive:
        for name, contents in sorted(files.items()):
            info = ZipInfo("Prismatic/" + name, date_time=(2027, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, contents)
    hashes = "".join(f"{sha256((dest / name).read_bytes()).hexdigest()}  {name}\n"
                     for name in (OFFLINE, WALLPAPER))
    (dest / "SHA256SUMS.txt").write_bytes(hashes.encode("ascii"))
    print(hashes, end="")


if __name__ == "__main__":
    build(Path(sys.argv[1]), sys.argv[2] if len(sys.argv) > 2 else "HEAD")
