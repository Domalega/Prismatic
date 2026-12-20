"use strict";

function createBrush(art, enabled, invalidate) {
  const WARP_SIZE = 256,
    WARP_KEY = "prismatic-warp-v1",
    warp = new Float32Array(WARP_SIZE * WARP_SIZE * 2);
  let warpRevision = 0,
    warpHistory = [],
    activeBrush = null,
    brushRadius = 10,
    brushStrength = 100,
    brushChanged = false;
  function encodeWarp() {
    const out = new Uint8Array(WARP_SIZE * WARP_SIZE * 4);
    for (let i = 0, j = 0; i < warp.length; i += 2, j += 4) {
      const x = Math.max(
          0,
          Math.min(65535, Math.round(32768 + warp[i] * 65536)),
        ),
        y = Math.max(
          0,
          Math.min(65535, Math.round(32768 + warp[i + 1] * 65536)),
        );
      out[j] = x >> 8;
      out[j + 1] = x & 255;
      out[j + 2] = y >> 8;
      out[j + 3] = y & 255;
    }
    return out;
  }
  function decodeWarp(bytes) {
    if (bytes.length !== WARP_SIZE * WARP_SIZE * 4) return;
    for (let i = 0, j = 0; i < warp.length; i += 2, j += 4) {
      warp[i] = (bytes[j] * 256 + bytes[j + 1] - 32768) / 65536;
      warp[i + 1] = (bytes[j + 2] * 256 + bytes[j + 3] - 32768) / 65536;
    }
  }
  function serializeWarp() {
    if (!warp.some((value) => Math.round(value * 65536) !== 0)) return "";
    const bytes = encodeWarp();
    let binary = "";
    for (let i = 0; i < bytes.length; i += 8192) {
      binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    }
    return btoa(binary);
  }
  function loadWarp(saved) {
    if (typeof saved !== "string") return;
    if (saved === "") {
      warp.fill(0);
    } else {
      const byteLength = WARP_SIZE * WARP_SIZE * 4;
      if (saved.length !== Math.ceil(byteLength / 3) * 4) return;
      try {
        const binary = atob(saved);
        if (binary.length !== byteLength) return;
        decodeWarp(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
      } catch {
        return;
      }
    }
    warpDirty();
  }
  function saveWarp() {
    if (!enabled) return;
    try {
      const saved = serializeWarp();
      if (saved) localStorage.setItem(WARP_KEY, saved);
      else localStorage.removeItem(WARP_KEY);
    } catch (e) {}
  }
  if (enabled) {
    try {
      loadWarp(localStorage.getItem(WARP_KEY));
    } catch (e) {}
  }
  function warpDirty() {
    warpRevision++;
    invalidate();
  }
  function rememberWarp() {
    warpHistory.push(warp.slice());
    if (warpHistory.length > 20) warpHistory.shift();
  }
  function undoWarp() {
    if (!warpHistory.length) return;
    warp.set(warpHistory.pop());
    warpDirty();
    saveWarp();
  }
  function clearWarp() {
    if (!warp.some((v) => v !== 0)) return;
    rememberWarp();
    warp.fill(0);
    warpDirty();
    saveWarp();
  }
  function dab(x, y, dx, dy, aspect, erase) {
    const r = brushRadius / 100,
      rx = r / aspect,
      ry = r,
      N = WARP_SIZE;
    const x0 = Math.max(0, Math.floor((x - rx) * N)),
      x1 = Math.min(N - 1, Math.ceil((x + rx) * N)),
      y0 = Math.max(0, Math.floor((y - ry) * N)),
      y1 = Math.min(N - 1, Math.ceil((y + ry) * N));
    const strength = brushStrength / 100;
    for (let iy = y0; iy <= y1; iy++)
      for (let ix = x0; ix <= x1; ix++) {
        const d =
          Math.hypot(((ix + 0.5) / N - x) * aspect, (iy + 0.5) / N - y) / r;
        if (d >= 1) continue;
        const w = (1 - d * d) ** 2;
        const i = (iy * N + ix) * 2;
        if (erase) {
          const a = Math.min(1, w * strength * 0.45);
          warp[i] *= 1 - a;
          warp[i + 1] *= 1 - a;
        } else {
          warp[i] = Math.max(
            -0.49,
            Math.min(0.49, warp[i] - dx * w * strength),
          );
          warp[i + 1] = Math.max(
            -0.49,
            Math.min(0.49, warp[i + 1] - dy * w * strength),
          );
        }
      }
  }
  function moveBrush(a, b, erase) {
    const aspect = art.clientWidth / Math.max(1, art.clientHeight),
      dx = b.x - a.x,
      dy = b.y - a.y,
      dist = Math.hypot(dx * aspect, dy),
      n = Math.max(1, Math.ceil(dist / ((brushRadius / 100) * 0.24)));
    for (let i = 1; i <= n; i++)
      dab(
        a.x + (dx * i) / n,
        a.y + (dy * i) / n,
        dx / n,
        dy / n,
        aspect,
        erase,
      );
    warpDirty();
    brushChanged = true;
  }
  function brushPoint(e) {
    const rect = art.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
    };
  }
  function cursor(e) {
    const c = $("brushCursor");
    if (!$("brushEnabled").checked || !enabled || orbitEnabled() || !$("partsPanel").hidden) {
      c.style.display = "none";
      return;
    }
    const diameter = (2 * art.clientHeight * brushRadius) / 100;
    c.style.cssText =
      "display:block;width:" +
      diameter +
      "px;height:" +
      diameter +
      "px;left:" +
      e.clientX +
      "px;top:" +
      e.clientY +
      "px";
  }
  function setupBrush() {
    for (const [id, label, min, max, value, set] of [
      ["brushRadius", "Радиус, %", 2, 30, 10, (v) => (brushRadius = v)],
      ["brushStrength", "Сила, %", 1, 200, 100, (v) => (brushStrength = v)],
    ]) {
      addSlider($("brushControls"), id, [label, min, max], value, set);
    }
    $("undoBrush").onclick = undoWarp;
    $("clearBrush").onclick = clearWarp;
    art.addEventListener("pointerdown", (e) => {
      if (
        orbitEnabled() || !$("partsPanel").hidden ||
        !$("brushEnabled").checked ||
        ![0, 2].includes(e.button) ||
        activeBrush
      )
        return;
      e.preventDefault();
      rememberWarp();
      brushChanged = false;
      activeBrush = {
        id: e.pointerId,
        point: brushPoint(e),
        erase: e.button === 2 || e.shiftKey,
      };
      art.setPointerCapture(e.pointerId);
      cursor(e);
      if (activeBrush.erase) {
        const p = activeBrush.point;
        dab(
          p.x,
          p.y,
          0,
          0,
          art.clientWidth / Math.max(1, art.clientHeight),
          true,
        );
        warpDirty();
        brushChanged = true;
      }
    });
    art.addEventListener("pointermove", (e) => {
      cursor(e);
      if (!activeBrush || e.pointerId !== activeBrush.id) return;
      const p = brushPoint(e);
      moveBrush(activeBrush.point, p, activeBrush.erase || e.shiftKey);
      activeBrush.point = p;
    });
    const end = (e) => {
      if (!activeBrush || e.pointerId !== activeBrush.id) return;
      activeBrush = null;
      if (brushChanged) saveWarp();
      else warpHistory.pop();
    };
    for (const ev of ["pointerup", "pointercancel", "lostpointercapture"])
      art.addEventListener(ev, end);
    art.addEventListener("pointerleave", () => {
      $("brushCursor").style.display = "none";
    });
    art.addEventListener("contextmenu", (e) => {
      if ($("brushEnabled").checked) e.preventDefault();
    });
    window.addEventListener("keydown", (e) => {
      if (
        $("layersPanel").hidden && $("partsPanel").hidden &&
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "z" &&
        !["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)
      ) {
        e.preventDefault();
        undoWarp();
      }
    });
  }
  if (enabled) setupBrush();
  return {
    size: WARP_SIZE,
    // Match the bilinear warp lookup in canvasCoordinates for 3D picking.
    warpPoint(x,y) {
      const coord=v=>Math.min(WARP_SIZE-1,Math.max(0,v*WARP_SIZE-.5));
      const u=coord(x), v=coord(y), i=Math.floor(u), j=Math.floor(v);
      const offset=axis=>{
        const row=r=>{
          const sample=c=>warp[2*(r*WARP_SIZE+c)+axis];
          return sample(i)*(1-u+i)+sample(Math.ceil(u))*(u-i);
        };
        return row(j)*(1-v+j)+row(Math.ceil(v))*(v-j);
      };
      return [x+offset(0),y+offset(1)];
    },
    encode: encodeWarp,
    serialize: serializeWarp,
    load: loadWarp,
    restore(value) {
      rememberWarp();
      loadWarp(value);
      saveWarp();
    },
    clear: clearWarp,
    get revision() {
      return warpRevision;
    },
  };
}
