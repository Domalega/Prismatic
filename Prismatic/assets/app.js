"use strict";

const isWallpaper = document.body.classList.contains("wallpaper");
const art = $("art");
let state = loadSettings(isWallpaper);
let dirty = true;
let paused = false;
let hostPaused=false,contextLost=false;
let hostFPS = 60;
let time = 0;
let orbit = 0;
function viewSettings(current=state,phase=time,rotation=orbit) {
  const view=canOrbit(current) && rotation
    ? { ...current, yaw: current.yaw + rotation }
    : current;
  return view.parts.some(p=>p.motion)?{...view,parts:view.parts.map(p=>animatedPart(p,phase))}:view;
}
let nextDraw = 0;
let lastTick = 0;
let randomElapsed = 0;
let renderer;
let signalInput;
let signalSpectrum;
let signalPlaylist;
const brush = createBrush(art, !isWallpaper, () => {
  dirty = true;
});

const graphics = createGraphics($("graphics"), isWallpaper);
function updateSettings(values) {
  const patch = normalizeSettings(values);
  if ("autoRandom" in patch || "randomInterval" in patch) randomElapsed = 0;
  if ("layout" in patch || "yaw" in patch) orbit = 0;
  if (patch.spin === 0 && orbit) {
    patch.yaw = Math.round(((state.yaw + orbit + 540) % 360) - 180);
    orbit = 0;
  }
  state = { ...state, ...patch };
  if("layout" in patch && !patch.guide)delete state.guide;
  if (isWallpaper || "layout" in patch || "capsuleMode" in patch || "monochrome" in patch ||
      Object.keys(patch).some(k=>k.startsWith("mark")))
    graphics.refresh();
  dirty = true;
  if (isWallpaper) return;
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    // The editor remains usable without local storage.
  }
  syncStudio(state);
}

function randomBetween(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function shuffleMarkings() {
  updateSettings({markings:true,markSeed:1+(state.markSeed+randomBetween(0,9997))%9999});
}

function randomForm() {
  const values = { seed: randomBetween(0, 100) };
  for (const key of ["angle", "curve", "x", "y", "width"])
    values[key] = randomBetween(28, 72);
  updateSettings(values);
}

function randomComposition() {
  if (!isWallpaper) sceneTitle="";
  const layout = layoutIds[(layoutIds.indexOf(state.layout) +
    randomBetween(1, layoutIds.length - 1)) % layoutIds.length];
  const choices = Object.values(palettes);
  const monochrome = !state.monochrome && randomBetween(0, 2) === 0;
  updateSettings({
    ...colorValues(choices[randomBetween(0, choices.length - 1)]),
    layout,
    monochrome,
    x: randomBetween(40, 60),
    y: randomBetween(40, 60),
    angle: randomBetween(28, 72),
    curve: randomBetween(30, 85),
    width: randomBetween(30, 78),
    zoom: randomBetween(38, 67),
    grain: randomBetween(7, 45),
    density: randomBetween(-35, 75),
    blur: 0,
    brightness: randomBetween(82, 110),
    seed: randomBetween(0, 100),
  });
  randomElapsed = 0;
}

function resetStudio() {
  sceneTitle="";
  workbench.reset();
  brush.clear();
  time = 0;
  graphics.reset();
  updateSettings(studioDefaults);
  releaseUnusedModels(state.parts);
}

function renderPNG(width, height) {
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width < 1 ||
    height < 1
  ) {
    throw Error("Укажите целые положительные ширину и высоту.");
  }
  if (width * height > 7680 * 4320) {
    throw Error("Уменьшите разрешение до 33 177 600 пикселей или меньше.");
  }
  const canvas = document.createElement("canvas");
  const exporter = createRenderer(canvas, brush);
  try {
    const gl = exporter.gl;
    const [maxWidth, maxHeight] = gl.getParameter(gl.MAX_VIEWPORT_DIMS);
    const maxBuffer = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE);
    const maxTexture = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    const maxSide =
      state.blur > 0 ? Math.min(maxBuffer, maxTexture) : maxBuffer;
    if (
      width > Math.min(maxWidth, maxSide) ||
      height > Math.min(maxHeight, maxSide)
    ) {
      throw Error("Это разрешение превышает возможности WebGL на устройстве.");
    }
    exporter.draw(width, height, time, viewSettings());
    if (gl.drawingBufferWidth !== width || gl.drawingBufferHeight !== height) {
      throw Error("Браузер не смог создать изображение такого размера.");
    }
    const url = graphics.composite(canvas).toDataURL("image/png");
    if (url === "data:,")
      throw Error("Браузер не смог закодировать изображение.");
    return url;
  } finally {
    exporter.dispose();
  }
}

window.prismatic = {
  config: () => {
    const config=wallpaperConfig(state,brush.serialize(),graphics.serialize());
    if(state.parts.some(p=>p.asset)) config.general.properties.meshdata={
      type:"textinput",text:"Геометрия 3D",condition:"false",value:JSON.stringify(packedAssets(state.parts))
    };
    return config;
  },
  getState: () => ({ ...state }),
  randomize: randomComposition,
  set: (key, value) => updateSettings({ [key]: value }),
  render: renderPNG,
};

let receivedLayout = false;
window.wallpaperPropertyListener = {
  async applyUserProperties(properties) {
    if (isWallpaper) graphics.applyWidgets(properties);
    if (isWallpaper && properties.prismaticlayers)
      graphics.load(properties.prismaticlayers.value);
    if (isWallpaper && properties.prismaticwarp) {
      brush.load(properties.prismaticwarp.value);
    }
    const values = wallpaperSettings(properties);
    if(properties.meshdata && values.parts) {
      try {
        const records=await unpackAssets(normalizeParts(values.parts),JSON.parse(properties.meshdata.value));
        records.forEach((asset,id)=>meshLibrary.set(id,asset));
      } catch(error) { showRenderError(error.message); return; }
    }
    // Older projects have no placement keys. Keep the original framing even
    // when the standalone wallpaper preview uses a closer view.
    if (isWallpaper && !receivedLayout && properties.layout) {
      receivedLayout = true;
      updateSettings({...base, ...values});
    } else updateSettings(values);
  },
  applyGeneralProperties(properties) {
    if (properties.fps) hostFPS = Number(properties.fps.value ?? properties.fps) || 60;
  },
  setPaused(value) {
    hostPaused=value;
    paused=hostPaused || contextLost;
    lastTick=nextDraw=0;
    dirty = true;
  },
};

function showRenderError(message) {
  const error = $("error");
  error.textContent = message;
  error.hidden = false;
}

let displayedMinute;
function frame(now) {
  if(!isWallpaper) pendingFrame=0;
  const seconds = lastTick ? Math.min((now - lastTick) / 1000, 1) : 0;
  const elapsed = Math.min(seconds, 0.1);
  lastTick = now;
  if (!isWallpaper && gallery.active) {
    try {
      if (!paused) gallery.tick(now,elapsed);
    } catch (error) {
      gallery.stop();
      showRenderError(error.message);
    }
    schedulePreview();
    return;
  }
  if (!paused) {
    signalPlaylist?.tick(elapsed);
    graphics.tick();
    if (sceneId(state) === 29) {
      const minute = Math.floor(Date.now() / 60000);
      if (minute !== displayedMinute) {
        dirty = true;
      }
      displayedMinute = minute;
    }
    if (state.autoRandom) {
      randomElapsed += elapsed;
      if (randomElapsed >= state.randomInterval) randomComposition();
    }
    const rotating = canOrbit(state) && state.spin !== 0;
    if (rotating) orbit = (orbit + seconds * state.spin) % 360;
    if (state.animate) time += (elapsed * state.speed) / 20;
    const interaction=state.animate && signalInput?.sample(elapsed,state);
    const spectrum=state.animate && signalSpectrum?.sample(elapsed);

    const width = Math.max(1, Math.round(art.clientWidth * devicePixelRatio));
    const height = Math.max(1, Math.round(art.clientHeight * devicePixelRatio));
    const resized = art.width !== width || art.height !== height;
    const due=nextFrameTime(now,nextDraw,Math.min(hostFPS,state.fps));
    if (resized || ((dirty || state.animate || rotating) && due)) {
      try {
        if (resized) graphics.refresh();
        let view = viewSettings();
        if(interaction || spectrum)view={...view,interaction,spectrum};
        const selecting = !isWallpaper && !$("panel").hidden && !$("partsPanel").hidden;
        renderer.draw(width, height, time, selecting ? {...view,selectedPart:workbench.selected} : view);
      } catch (error) {
        showRenderError(error.message);
        return;
      }
      dirty = false;
      if(due) nextDraw=due;
    }
  }
  if(isWallpaper) requestAnimationFrame(frame);
  else schedulePreview();
}

let gallery, pendingFrame=0, ready=false;
function schedulePreview(){
  if(!ready || isWallpaper) return;
  if(document.hidden || !gallery.needsFrame){
    if(pendingFrame) cancelAnimationFrame(pendingFrame);
    pendingFrame=lastTick=nextDraw=0;
    return;
  }
  if(!pendingFrame) pendingFrame=requestAnimationFrame(now=>{
    if(!renderer){
      try { renderer=createRenderer(art,brush,false); }
      catch(error){pendingFrame=0;showRenderError(error.message);return;}
    }
    frame(now);
  });
}
graphics.refresh();
if (!isWallpaper) {
  const openScene=setupStudio();
  gallery=createGallery(openScene);
  document.addEventListener("visibilitychange",schedulePreview);
  window.addEventListener("resize",()=>{if(gallery.active) gallery.refresh();});
}
art.addEventListener("webglcontextlost", (event) => {
  event.preventDefault();
  contextLost=paused=true;
  showRenderError(
    "Соединение с WebGL потеряно. Холст восстановится после переподключения.",
  );
});
art.addEventListener("webglcontextrestored", () => {
  renderer = createRenderer(art, brush, isWallpaper);
  $("error").hidden = true;
  contextLost=false;
  paused=hostPaused;
  lastTick=nextDraw=0;
  dirty = true;
  if (!isWallpaper && gallery.active) gallery.refresh();
  if (!isWallpaper) schedulePreview();
});
async function startRenderer() {
  if(!isWallpaper && state.parts.some(p=>p.asset)) {
    try { await restoreAssets(state.parts); }
    catch(error) { notify(error.message); }
  }
  if(!isWallpaper){
    ready=true;
    schedulePreview();
    return;
  }
  try {
    renderer = createRenderer(art, brush);
    requestAnimationFrame(frame);
  } catch (error) {
    showRenderError(error.message);
  }
}
startRenderer();
