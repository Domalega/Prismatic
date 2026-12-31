"use strict";

const sliderHints = {
  dirt: "Пыль, потёки и сколы на поверхности модели. Ноль полностью отключает загрязнение.",
  density:
    "Меняет размер и плотность зерна. Работает при включённой зернистости.",
  grain:
    "Интенсивность зерна. Ноль отключает текстуру, верхняя часть шкалы усиливает её заметнее.",
  brightness: "Яркость композиции.",
  blur: "Степень размытия готового кадра.",
};

function addSlider(container, id, [name, min, max], value, onInput) {
  const row = document.createElement("div");
  row.className = "range-row";
  row.title = sliderHints[id] ?? "";
  const label = document.createElement("label");
  label.htmlFor = id;
  label.textContent = name;
  const slider = document.createElement("input");
  Object.assign(slider, { id, type: "range", min, max, value });
  const output = document.createElement("output");
  output.htmlFor = id;
  output.id = "out" + id;
  output.setAttribute("aria-live", "off");
  slider.addEventListener("input", () => {
    syncSlider(id, Number(slider.value));
    onInput(Number(slider.value));
  });
  row.append(label, output, slider);
  container.append(row);
  syncSlider(id, value);
}

function syncSlider(id, value) {
  const input = $(id);
  input.value = value;
  input.style.setProperty(
    "--fill",
    (100 * (value - input.min)) / (input.max - input.min) + "%",
  );
  $("out" + id).textContent = String(value).replace("-", "−");
}

const motionNames = {
  21: ["Фокус", "Линзы расходятся, диафрагма меняет просвет"],
  22: ["Перемотка", "Катушки выходят из кассеты и набирают скорость"],
  23: ["Волна", "Мембрана пульсирует, решётка идёт волной"],
  25: ["Сепаратор", "Камеры расходятся вдоль оси корпуса"],
  26: ["Двойная спираль", "Секции поворачиваются в противофазе"],
  27: ["Эстафета", "Три механизма раскрываются по очереди"],
  28: ["Невесомость", "Упаковки разбираются на лету"],
};

let cameraPreset, workbench, sceneTitle = "";
function syncStudio(settings) {
  $("testScene").hidden=!(isAnomaly(settings.layout)||isStudy(settings.layout));
  workbench.sync();
  $("layout").value = settings.layout;
  const ship = flightModel(settings);
  const orbitable = canOrbit(settings);
  $("model").value = settings.model;
  $("equipment").value = settings.equipment;
  $("gearOptions").hidden = !ship || ship===6;
  $("fly").hidden = !ship;
  $("fly").textContent = settings.animate ? "Пауза" : "Полёт";
  $("fly").setAttribute("aria-pressed",settings.animate);
  $("fleetOptions").hidden = !supportsFleet(settings.layout);
  $("hullControls").hidden = ship < 3 || ship===6;
  $("hullActions").hidden = $("hullControls").hidden;
  $("editParts").hidden = !supportsFleet(settings.layout);
  $("cameraGroup").hidden = !orbitable;
  $("placementControls").hidden = !ship;
  $("fleetHint").hidden = !ship;
  $("saveShip").hidden = !ship;
  $("saveShip").textContent=settings.parts.some(p=>p.asset&&!p.hidden)?"Сохранить сборку GLB":"Сохранить модель GLB";
  $("shipHint").hidden = !orbitable;
  art.style.cursor = orbitEnabled() ? "grab" : "";
  $("orbitLink").textContent = ship ? "Настроить 3D" : orbitable ? "Ракурс" : "+ Модель";
  $("orbitLink").title = ship ? "Настроить 3D · " + modelNames[ship]
    : orbitable ? "Ракурс и вращение · " + layouts[settings.layout] : "+ Добавить 3D-модель";
  $("detail").parentNode.hidden = !ship;
  $("dirt").parentNode.hidden = !orbitable;
  $("markings").checked = settings.markings;
  $("markStyle").value = settings.markStyle;
  $("markSettings").hidden = !settings.markings;
  const pack = isPackage(settings.layout);
  for (const id of ["gloss","relief","metal"]) $(id).parentNode.hidden = !pack && !isObject(settings.layout);
  const motion = settings.layout>=47?null:motionNames[isStudy(settings.layout) ? settings.layout-22 : settings.layout];
  $("kineticRow").hidden = !motion;
  $("kinetic").checked = settings.kinetic;
  if (motion) {
    $("kineticName").textContent = "Кинетика · " + motion[0];
    $("kineticHint").textContent = motion[1];
  }
  const assembly = pack || (motion && settings.kinetic);
  $("packControls").hidden = !assembly;
  $("capsuleOptions").hidden = settings.layout !== 24;
  $("capsuleMode").value = settings.capsuleMode;
  $("opening").parentNode.hidden = !assembly;
  $("packMotion").textContent = settings.animate ? "Пауза" : "Запустить сборку";
  $("packOpen").textContent = settings.opening > 49 ? "Собрать" : "Раскрыть";
  for (const [key, name] of Object.entries({
    curve: "Положение света",
    width: "Размер модели",
    seed: "Рисунок фона",
  })) {
    $(key).parentNode.querySelector("label").textContent = pack
      ? name
      : ranges[key][0];
  }
  const spinning = settings.spin !== 0;
  $("spinShip").setAttribute("aria-pressed", spinning);
  $("spinShip").textContent = spinning ? "Остановить" : "Вращать";
  for (const id of ["yaw", "pitch", "roll", "spin"])
    $(id).parentNode.hidden = !orbitable;
  for (const id of ["animate", "autoRandom", "monochrome"])
    $(id).checked = settings[id];
  for (const id of Object.keys(ranges)) {
    if (id==="markSeed") $(id).value=settings[id];
    else syncSlider(id, settings[id]);
  }
  $("grain").setAttribute("aria-description", sliderHints.grain);
  $("density").setAttribute("aria-description", sliderHints.density);
  for (const key of Object.keys(colors)) {
    $(key).value = settings[key];
    $(key).parentElement.style.setProperty("--swatch", settings[key]);
  }
  $("palettes").value =
    Object.keys(palettes).find((key) =>
      Object.keys(colors).every(
        (color, index) => settings[color] === palettes[key][index],
      ),
    ) ?? "";
  const active = !settings.parts.length && presets.find((preset) =>
    Object.entries(preset.settings).every(
      ([key, value]) => settings[key] === value,
    ),
  );
  if (active || cameraPreset?.layout !== settings.layout) cameraPreset = active?.settings;
  for (const card of $("presets").querySelectorAll(".preset-card"))
    card.setAttribute(
      "aria-pressed",
      String(card.dataset.preset === active?.id),
    );
  $("compositionName").textContent = sceneTitle || active?.name || (ship ? modelNames[ship] : layouts[settings.layout]);
}

function setupTabs() {
  const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
  let previous=tabs[0];
  function activate(selected) {
    dirty=true;
    const exporting=selected===$("exportTab");
    if(!exporting) previous=selected;
    $("exportTab").setAttribute("aria-pressed",exporting);
    $("exportPanel").hidden=!exporting;
    if(exporting) {
      $("wallName").value=$("compositionName").textContent;
      $("exportPanel").scrollTop=0;
    }
    graphics.edit(selected.id === "layersTab" && $("markPanel").hidden);
    for (const tab of tabs) {
      const active = tab === selected;
      tab.tabIndex = tab===previous ? 0 : -1;
      tab.setAttribute("aria-selected", String(active));
      $(tab.getAttribute("aria-controls")).hidden = !active;
    }
    art.style.cursor = orbitEnabled() ? "grab" : "";
  }
  $("exportTab").onclick=()=>activate($("exportPanel").hidden ? $("exportTab") : previous);
  $("editParts").onclick=()=>$("partsTab").click();
  $("partBase").onclick=()=>$("orbitLink").click();
  for (const [index, tab] of tabs.entries()) {
    tab.addEventListener("click", () => activate(tab));
    tab.addEventListener("keydown", (event) => {
      const next = {
        ArrowLeft: tabs[(index - 1 + tabs.length) % tabs.length],
        ArrowRight: tabs[(index + 1) % tabs.length],
        Home: tabs[0],
        End: tabs[tabs.length - 1],
      }[event.key];
      if (!next) return;
      event.preventDefault();
      activate(next);
      next.focus();
    });
  }
}

function setupPresets() {
  const list = $("presets");
  const categories = catalogGroups.map(({name,items})=>[name,items]);
  const mine="Мои сцены", storeKey="prismatic-scenes-v1";
  let saved=[];
  try {
    const parsed=JSON.parse(localStorage.getItem(storeKey));
    if(Array.isArray(parsed)) saved=parsed.filter(s=>s?.settings && typeof s.name==="string");
  } catch {}
  for (const name of ["Все",mine,...categories.map(([name]) => name),"Marathon"])
    $("styles").add(new Option(name,name));
  const searchText = text => text.toLowerCase().replaceAll("ё","е");
  function filterLibrary() {
    const query=searchText($("findScene").value.trim()), category=$("styles").value;
    let total=0;
    for (const group of [$("savedScenes"),list]) {
      const counts=new Map();
      for (const item of group.querySelectorAll("[data-search]")) {
        const style=item.dataset.style;
        const include = category==="Все" || category===style ||
          category===item.dataset.family ||
          (category==="Marathon" && style!=="Абстракция" && style!==mine);
        item.hidden=!include || !searchText(item.dataset.search).includes(query);
        if(!item.hidden) {
          counts.set(style,(counts.get(style)??0)+1);
          total++;
        }
      }
      for(const heading of group.querySelectorAll("h3")){
        const count=counts.get(heading.dataset.style)??0;
        heading.hidden=!count;
        heading.lastChild.textContent=count;
      }
    }
    $("noScenes").hidden=!!total;
    $("presetsPanel").scrollTop=0;
  }
  $("findScene").oninput=$("styles").onchange=filterLibrary;
  function writeScenes(next) {
    try { localStorage.setItem(storeKey,JSON.stringify(next)); }
    catch {notify("Не удалось сохранить сцену. Проверьте свободное место в браузере.");return false;}
    saved=next;
    renderSaved();
    return true;
  }
  function snapshot(name,draft=false) {
    // Read the editor frame in the same task, before the compositor
    // releases the drawing buffer. The tour may have drawn a different scene.
    if(renderer)renderer.draw(art.width,art.height,time,viewSettings());
    const image=document.createElement("canvas");
    image.width=240;image.height=135;
    image.getContext("2d").drawImage(graphics.composite(art),0,0,240,135);
    return {name,draft,settings:{...state},time,orbit,warp:brush.serialize(),
      layers:graphics.serializeScene(),image:image.toDataURL("image/jpeg",.78)};
  }
  function switchScene(next,title="") {
    if(state.parts.length && !saved.some(s=>JSON.stringify(s.settings)===JSON.stringify(state)
      && s.layers===graphics.serializeScene() && s.warp===brush.serialize())) {
      if(!writeScenes([snapshot("Последняя сборка",true),...saved.filter(s=>!s.draft)])) return false;
    }
    workbench.reset();
    sceneTitle=title;
    time=next.time??0;
    if(next.layers) graphics.restore(next.layers,sceneId(next.settings));
    if(next.warp) brush.restore(next.warp); else brush.clear();
    updateSettings({parts:[],...surfaceDefaults,...next.settings});
    releaseUnusedModels(state.parts);
    orbit=next.orbit??0;
    return true;
  }
  function renderSaved() {
    const area=$("savedScenes"), heading=document.createElement("h3");
    heading.textContent=mine;
    heading.append(document.createElement("span"));
    heading.className="style-heading";
    heading.dataset.style=mine;
    area.replaceChildren(heading);
    for(const entry of saved) {
      const tile=document.createElement("div"), card=document.createElement("button");
      tile.className="saved-tile";
      tile.dataset.style=mine;
      tile.dataset.search=entry.name;
      card.className="preset-card";
      const image=new Image(), label=document.createElement("span"), name=document.createElement("strong");
      if(entry.image?.startsWith("data:image/jpeg;base64,")) image.src=entry.image;
      image.alt="";
      name.textContent=entry.name;
      label.append(name);
      card.append(image,label);
      card.onclick=async ()=>{
        try {
          if(entry.settings.parts?.some(p=>p.asset)) await restoreAssets(entry.settings.parts);
          switchScene(entry,entry.name);
        } catch(error) { notify(error.message); }
      };
      const del=document.createElement("button");
      del.className="button";
      del.textContent="×";
      del.title="Удалить сохранённую сцену";
      del.onclick=()=>{
        if(confirm("Удалить из каталога «"+entry.name+"»?")) writeScenes(saved.filter(s=>s!==entry));
      };
      tile.append(card,del);
      area.append(tile);
    }
    filterLibrary();
  }
  $("saveScene").onclick=()=>{
    const form=$("sceneForm");
    form.hidden=!form.hidden;
    if(!form.hidden) {
      $("sceneName").value=$("compositionName").textContent;
      $("sceneName").select();
    }
  };
  $("openScene").onclick=()=>$("sceneFile").click();
  $("sceneFile").onchange=async e=>{
    const file=e.target.files[0];
    if(!file) return;
    e.target.value="";
    try {
      const entry=await readSceneFile(file);
      if(switchScene(entry,entry.name)) {
        $(entry.settings.parts.length?"partsTab":"shapeTab").click();
        notify("Открыта сцена «"+entry.name+"»");
      }
    } catch(error) {
      notify(error instanceof SyntaxError ? "Не удалось прочитать файл сцены." : error.message);
    }
  };
  $("sceneForm").onsubmit=e=>{
    e.preventDefault();
    const name=$("sceneName").value.trim();
    if(!name) return;
    if(!writeScenes([snapshot(name),...saved])) return;
    sceneTitle=name;
    $("compositionName").textContent=name;
    $("sceneForm").hidden=true;
    $("findScene").value="";
    $("styles").value=mine;
    filterLibrary();
    notify("Сцена сохранена в этом браузере");
  };
  $("blank").onclick=$("startParts").onclick=()=>{
    if(switchScene({settings:{...base,...colorValues(palettes.Deimos),layout:20,
      model:6,grain:6,yaw:-24,pitch:16}})) $("partsTab").click();
  };
  for (const [style, items] of categories) {
    const heading = document.createElement("h3");
    heading.className = "style-heading";
    heading.dataset.style = style;
    heading.textContent = style;
    const count = document.createElement("span");
    count.textContent = items.length;
    heading.append(count);
    list.append(heading);
    for (const { id, name, tag, settings } of items) {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "preset-card";
      card.dataset.preset = id;
      card.dataset.style = style;
      card.dataset.family=isAnomaly(settings.layout) ? "Космос" : isStudy(settings.layout)
        ? (isObject(settings.layout) ? "Предметы" : "Упаковка") : style;
      card.dataset.search=[name,tag,style,id,layouts[settings.layout],modelNames[flightModel(settings)],
        card.dataset.family, isAnomaly(settings.layout)||isStudy(settings.layout) && settings.layout<47 ? "Marathon" : ""].join(" ");
      const image = new Image();
      image.src = "Prismatic/assets/presets/" + id + ".jpg";
      image.alt = "";
      image.width = 480;
      image.height = 270;
      const text = document.createElement("span");
      const title = document.createElement("strong");
      title.textContent = name;
      const caption = document.createElement("small");
      caption.textContent = tag;
      text.append(title, caption);
      card.append(image, text);
      card.addEventListener("click", () => switchScene({settings}));
      list.append(card);
    }
  }
  renderSaved();
  return switchScene;
}

let statusTimer;
function notify(message) {
  const status = $("status");
  clearTimeout(statusTimer);
  status.hidden = false;
  status.textContent = message;
  statusTimer = setTimeout(() => {
    status.hidden = true;
  }, 3500);
}

function download(url, name) {
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
}

function exportPNG(width, height) {
  try {
    download(
      renderPNG(width, height),
      "Prismatic_" + width + "x" + height + ".png",
    );
    notify("PNG " + width + " × " + height + " готов");
  } catch (error) {
    notify("Не удалось сохранить PNG. " + error.message);
  }
}

const exportResolutions = [
  ["HD", 1280, 720],
  ["Full HD", 1920, 1080],
  ["WUXGA", 1920, 1200],
  ["Ultrawide Full HD", 2560, 1080],
  ["QHD", 2560, 1440],
  ["WQXGA", 2560, 1600],
  ["Ultrawide QHD", 3440, 1440],
  ["Ultrawide WQHD+", 3840, 1600],
  ["4K UHD", 3840, 2160],
  ["Dual QHD", 5120, 1440],
  ["Ultrawide 5K", 5120, 2160],
  ["5K", 5120, 2880],
  ["Dual 4K", 7680, 2160],
  ["8K UHD", 7680, 4320],
  ["Вертикальное Full HD", 1080, 1920],
  ["Вертикальное QHD", 1440, 2560],
];

function setupExport() {
  $("exportScene").onclick=saveWallpaperScene;
  $("saveShip").onclick = () => {
    let url;
    try { url=URL.createObjectURL(flightGLB(state)); }
    catch(error) { return notify(error.message); }
    download(url, (state.parts.some(p=>p.asset)?"Prismatic-scene":modelNames[flightModel(state)].replace(" ", "-")) + ".glb");
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    notify("Модель GLB сохранена с базовыми материалами");
  };
  const resolution = $("resolution");
  const widthInput = $("exportWidth");
  const heightInput = $("exportHeight");
  for (const [label, width, height] of exportResolutions) {
    resolution.add(
      new Option(width + " × " + height + " · " + label, width + "x" + height),
    );
  }
  resolution.add(new Option("Своё разрешение", "custom"));
  resolution.value = "1920x1080";
  resolution.addEventListener("change", () => {
    const custom = resolution.value === "custom";
    $("customResolution").hidden = !custom;
    widthInput.disabled = heightInput.disabled = !custom;
  });
  $("exportForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const [width, height] =
      resolution.value === "custom"
        ? [widthInput.valueAsNumber, heightInput.valueAsNumber]
        : resolution.value.split("x").map(Number);
    exportPNG(width, height);
  });
  $("config").addEventListener("click", () => {
    let data;
    try { data=JSON.stringify(window.prismatic.config(),null,2); }
    catch(error) { return notify(error.message); }
    const url = URL.createObjectURL(
      new Blob([data], { type: "application/json" }),
    );
    download(url, "project.json");
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    notify("Настройки Wallpaper Engine сохранены");
  });
}

function setupPreview() {
  const panel = $("panel");
  const openButton = $("openPanel");
  const closeButton = $("focusPreview");
  const full = $("full");
  function togglePanel() {
    dirty=true;
    panel.hidden = !panel.hidden;
    graphics.preview(panel.hidden);
    openButton.hidden = !panel.hidden;
    (panel.hidden ? openButton : $("panelTitle")).focus();
  }
  openButton.addEventListener("click", togglePanel);
  closeButton.addEventListener("click", togglePanel);
  full.addEventListener("click", async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      notify("Браузер не смог открыть полноэкранный режим");
    }
  });
  document.addEventListener("fullscreenchange", () => {
    const label = document.fullscreenElement
      ? "Выйти из полноэкранного режима"
      : "На весь экран";
    full.setAttribute("aria-label", label);
    full.title = label;
  });
  window.addEventListener("keydown", (event) => {
    if (
      event.defaultPrevented ||
      event.repeat ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey
    )
      return;
    if (
      ["INPUT", "SELECT", "TEXTAREA"].includes(event.target?.tagName) ||
      event.target?.isContentEditable
    )
      return;
    if (
      event.code === "KeyH" ||
      (event.key === "Escape" && panel.hidden && !document.fullscreenElement)
    ) {
      event.preventDefault();
      togglePanel();
    }
  });
}

function orbitEnabled() {
  return (
    canOrbit(state) && $("layersPanel").hidden && $("toolsPanel").hidden
  );
}

function wrapAngle(a) {
  return ((((a + 180) % 360) + 360) % 360) - 180;
}
function setOpening(opening) {
  time = 0;
  updateSettings({ animate: false, opening });
}
function setupOrbit() {
  let pointer;
  modelNames.forEach((name, i) => $("model").add(new Option(name, i)));
  equipmentNames.forEach((name, i) => $("equipment").add(new Option(name, i)));
  $("equipment").onchange = e => updateSettings({equipment: e.target.value});
  $("fly").onclick = () => updateSettings({animate: !state.animate});
  function defaultView(model) {
    if (model===6) return {yaw:-24,pitch:16,roll:0};
    if (anomalyModels[state.layout] === model)
      return presets.find(p => p.settings.layout === state.layout).settings;
    if (model > 2) return fleetPresets.find(p => p.settings.model === model).settings;
    if (cameraPreset && model === flightModel(cameraPreset) && canOrbit(cameraPreset))
      return cameraPreset;
    const source = classicPresets.find(p => p.settings.layout === state.layout && canOrbit(p.settings));
    return (source ?? classicPresets.find(p => p.id === "marathon")).settings;
  }
  function chooseModel(model, reset = false) {
    const selected = flightModel({...state, model});
    if (!reset && (!selected || selected === flightModel(state))) return updateSettings({model});
    const view = defaultView(selected);
    const {yaw,pitch,roll,modules,spread,modelScale,modelX,modelY} = view;
    const placement = view.layout === state.layout ? {modelScale,modelX,modelY} : {};
    updateSettings({
      ...(reset ? {...modelDefaults, ...placement} : {}),
      model, yaw, pitch, roll, spin:0,
      ...(selected > 2 && selected < 6 ? {modules,spread} : {}),
    });
  }
  $("model").onchange = e => chooseModel(Number(e.target.value));
  $("resetHull").onclick = () => chooseModel(state.model, true);
  $("varyHull").onclick = () => updateSettings({
    modules: randomBetween(3,12), spread: randomBetween(0,100),
    equipment: randomBetween(0,equipmentNames.length-1),
    lamps: randomBetween(40,100),
  });
  $("orbitLink").onclick = () => {
    $("shapeTab").click();
    $("shapePanel").scrollTop = 0;
  };
  $("resetOrbit").onclick = () => {
    const { yaw, pitch, roll } = defaultView(flightModel(state));
    time = 0;
    updateSettings({ yaw, pitch, roll, spin: 0, opening: 0 });
  };
  capsuleModes.forEach((name, i) => $("capsuleMode").add(new Option(name, i)));
  $("capsuleMode").onchange = e => {
    time = 0;
    const capsuleMode = Number(e.target.value);
    const current = colorValues(capsulePalettes[state.capsuleMode]);
    const auto = Object.keys(current).every(key => current[key].toLowerCase() === state[key].toLowerCase());
    updateSettings({
      ...(auto ? colorValues(capsulePalettes[capsuleMode]) : {}),
      capsuleMode, opening: capsuleMode === 2 ? 78 : 0, animate: capsuleMode === 2
    });
  };
  $("modeColors").onclick = () => updateSettings(colorValues(capsulePalettes[state.capsuleMode]));
  $("kinetic").onchange = e => {
    time = 0;
    updateSettings({kinetic: e.target.checked, animate: e.target.checked, opening: 0});
  };
  $("packMotion").onclick = () => updateSettings({ animate: !state.animate });
  $("packOpen").onclick = () => setOpening(state.opening > 49 ? 0 : 100);
  $("spinShip").onclick = () => updateSettings({ spin: state.spin ? 0 : 6 });
  art.addEventListener("wheel", e => {
    if (!orbitEnabled() || !flightModel(state) || e.ctrlKey || !e.deltaY) return;
    e.preventDefault();
    updateSettings({modelScale: state.modelScale - Math.sign(e.deltaY)*4});
  }, {passive:false});
  art.addEventListener("pointerdown", (e) => {
    if (!orbitEnabled() || pointer || e.button !== 0) return;
    if (state.spin) updateSettings({ spin: 0 });
    pointer = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      yaw: state.yaw,
      pitch: state.pitch,
      roll: state.roll,
      bank: e.shiftKey,
      move: e.altKey && flightModel(state),
      modelX: state.modelX, modelY: state.modelY,
    };
    art.setPointerCapture(e.pointerId);
    $("panel").classList.add("orbit-drag");
  });
  art.addEventListener("pointermove", (e) => {
    if (e.pointerId !== pointer?.id || !orbitEnabled()) return;
    if (pointer.move) {
      const a = (state.angle/100-.5)*1.8;
      const dx=e.clientX-pointer.x, dy=e.clientY-pointer.y;
      const scale=200/(.65+.007*state.zoom);
      updateSettings({
        modelX:pointer.modelX+scale*(dx*Math.cos(a)-dy*Math.sin(a))/art.clientWidth,
        modelY:pointer.modelY+scale*(dy*Math.cos(a)+dx*Math.sin(a))/art.clientHeight,
      });
      return;
    }
    const degrees = 240 / Math.min(art.clientWidth, art.clientHeight);
    const yaw = pointer.yaw + (e.clientX - pointer.x) * degrees;
    updateSettings(
      pointer.bank
        ? { roll: wrapAngle(pointer.roll + (e.clientX - pointer.x) * degrees) }
        : {
            yaw: wrapAngle(yaw),
            pitch: wrapAngle(pointer.pitch + (e.clientY - pointer.y) * degrees),
          },
    );
  });
  art.addEventListener("lostpointercapture", (e) => {
    if (e.pointerId === pointer?.id) {
      pointer = null;
      $("panel").classList.remove("orbit-drag");
    }
  });
}

function setupStudio() {
  workbench=createWorkbench();
  setupOrbit();
  setupTabs();
  const openScene=setupPresets();
  $("presetsTab").click();
  setupExport();
  setupPreview();
  layoutIds.forEach(i => $("layout").add(new Option(layouts[i], i)));
  $("layout").addEventListener("change", (event) => {
    sceneTitle="";
    updateSettings({ layout: event.target.value });
  });
  for (const [id, keys] of Object.entries({
    hullControls: ["modules", "spread"],
    placementControls: ["modelScale","modelX","modelY","lamps"],
    cameraControls: ["yaw","pitch","roll","spin","detail"],
    openingControls: ["opening"],
    shapeControls: [
      "x",
      "y",
      "angle",
      "curve",
      "width",
      "zoom",
      "seed",
    ],
    textureControls: ["dirt", "gloss", "relief", "metal", "density", "grain", "brightness", "blur"],
    markSliders: ["markCount","markSize","markOpacity"],
    animationControls: ["speed", "fps"],
    autoControls: ["randomInterval"],
  })) {
    for (const key of keys)
      addSlider($(id), key, ranges[key], state[key], (value) =>
        key === "opening"
          ? setOpening(value)
          : updateSettings({ [key]: value }),
      );
  }

  markStyles.forEach((name,i)=>$("markStyle").add(new Option(name,i)));
  $("markings").onchange = e=>updateSettings({markings:e.target.checked});
  $("markStyle").onchange = e=>updateSettings({markStyle:e.target.value});
  $("markSeed").onchange = e=>updateSettings({markSeed:e.target.value || state.markSeed});
  $("markSeed").onkeydown = e=>{ if(e.key==="Enter") e.target.blur(); };
  $("shuffleMarks").onclick = shuffleMarkings;
  function layerMode(mark) {
    $("manualLayers").hidden=mark;
    $("markPanel").hidden=!mark;
    $("manualTab").setAttribute("aria-pressed",!mark);
    $("markTab").setAttribute("aria-pressed",mark);
    graphics.edit(!mark);
  }
  $("manualTab").onclick=()=>layerMode(false);
  $("markTab").onclick=()=>layerMode(true);
  const palette = $("palettes");
  const custom = new Option("Своя палитра", "");
  custom.disabled = true;
  palette.add(custom);
  for (const [key, name] of Object.entries(paletteNames))
    palette.add(new Option(name, key));
  palette.addEventListener("change", () =>
    updateSettings(colorValues(palettes[palette.value])),
  );

  for (const [key, name] of Object.entries(colors)) {
    const label = document.createElement("label");
    label.title = name;
    const input = document.createElement("input");
    Object.assign(input, { id: key, type: "color", value: state[key] });
    input.setAttribute("aria-label", name);
    input.addEventListener("input", () =>
      updateSettings({ [key]: input.value }),
    );
    label.append(input);
    $("swatches").append(label);
  }

  for (const key of ["animate", "autoRandom", "monochrome"]) {
    $(key).addEventListener("change", (event) =>
      updateSettings({ [key]: event.target.checked }),
    );
  }
  $("random").addEventListener("click", randomForm);
  $("randomAll").addEventListener("click", randomComposition);
  $("reset").addEventListener("click", resetStudio);
  syncStudio(state);
  return openScene;
}

// Preserve flat normals and separate PBR materials for offline inspection.
function flightGLB(settings) {
  const data = flightMesh(settings);
  const model = flightModel(settings);
  const palette = [
    "#141722",
    "#414552",
    "#e0d6ab",
    settings.c4,
    "#77b6da",
    "#e5f4ff",
    "#747274",
    "#46454b",
  ];
  const names = [
    "Composite",
    "Steel",
    "Ceramic",
    "Hull",
    "Panels",
    "Markings",
    "Crust",
    "Fractures",
  ];
  const doc = {
    asset: { version: "2.0", generator: "Prismatic" },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ name: modelNames[model], mesh: 0 }],
    meshes: [{ primitives: [] }],
    materials: [],
    bufferViews: [],
    accessors: [],
    buffers: [],
  };
  const chunks = [];
  let bytes = 0;
  function add(array, type, bounds = {}) {
    const bufferView = doc.bufferViews.length;
    doc.bufferViews.push({
      buffer: 0,
      byteOffset: bytes,
      byteLength: array.byteLength,
    });
    bytes += array.byteLength;
    chunks.push(array);
    return (
      doc.accessors.push({
        bufferView,
        componentType: array instanceof Float32Array ? 5126 : 5125,
        count: array.length / (type === "VEC3" ? 3 : 1),
        type,
        ...bounds,
      }) - 1
    );
  }
  palette.forEach((hex, material) => {
    const color = rgb(hex).map((v) => Math.pow(v, 2.2));
    doc.materials.push({
      name: names[material],
      doubleSided: true,
      pbrMetallicRoughness: {
        baseColorFactor: [...color, 1],
        metallicFactor: material < 5 ? 0.31 : 0,
        roughnessFactor: material < 5 ? 0.55 : 0.94,
      },
      emissiveFactor: material === 5 ? color.map(c => Math.min(1,c*settings.lamps/65)) : [0, 0, 0],
    });
    const pos = [],
      norm = [],
      indices = [],
      ids = new Map();
    const min = [Infinity, Infinity, Infinity],
      max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < data.length; i += 7) {
      if (data[i + 6] !== material) continue;
      const key = data.subarray(i, i + 6).join(",");
      if (!ids.has(key)) {
        ids.set(key, pos.length / 3);
        for (let j = 0; j < 3; j++) {
          pos.push(data[i + j]);
          norm.push(data[i + j + 3]);
          min[j] = Math.min(min[j], data[i + j]);
          max[j] = Math.max(max[j], data[i + j]);
        }
      }
      indices.push(ids.get(key));
    }
    if (!indices.length) return;
    const POSITION = add(new Float32Array(pos), "VEC3", { min, max });
    const NORMAL = add(new Float32Array(norm), "VEC3");
    doc.meshes[0].primitives.push({
      material,
      attributes: { POSITION, NORMAL },
      indices: add(new Uint32Array(indices), "SCALAR"),
    });
  });
  if(!data.length) {
    doc.nodes=[];
    doc.scenes[0].nodes=[];
    doc.meshes=[];
  }
  // Share interleaved vertices and images across instances. A material
  // override needs only a new mesh descriptor referencing the same data.
  const sources=new Map(), meshes=new Map();
  function appendView(array,byteStride) {
    const index=doc.bufferViews.push({buffer:0,byteOffset:bytes,byteLength:array.byteLength,byteStride})-1;
    const pad=(4-array.byteLength%4)%4;
    chunks.push(array,new Uint8Array(pad));
    bytes+=array.byteLength+pad;
    return index;
  }
  function sourcePrimitives(id) {
    if(sources.has(id)) return sources.get(id);
    const asset=meshLibrary.get(id);
    if(!asset) throw Error("Нет данных модели. Откройте ZIP сцены.");
    const {vertices,groups,images}=asset;
    const bufferView=appendView(vertices,44);
    const materials=images.map(image=>{
      const source=(doc.images??=[]).push({bufferView:appendView(image.bytes),mimeType:image.mime})-1;
      const index=(doc.textures??=[]).push({source})-1;
      return doc.materials.push({doubleSided:true,pbrMetallicRoughness:{
        baseColorTexture:{index},metallicFactor:0,roughnessFactor:.8}})-1;
    });
    const primitives=groups.map(({first,count,image})=>{
      const min=[Infinity,Infinity,Infinity], max=[-Infinity,-Infinity,-Infinity];
      for(let i=first*11;i<(first+count)*11;i+=11) for(let k=0;k<3;k++) {
        min[k]=Math.min(min[k],vertices[i+k]);
        max[k]=Math.max(max[k],vertices[i+k]);
      }
      const field=(offset,type="VEC3",bounds={})=>doc.accessors.push({
        bufferView,byteOffset:first*44+offset,componentType:5126,count,type,...bounds
      })-1;
      return {attributes:{POSITION:field(0,"VEC3",{min,max}),NORMAL:field(12),
        TEXCOORD_0:field(24,"VEC2"),COLOR_0:field(32)},material:materials[image]};
    });
    sources.set(id,primitives);
    return primitives;
  }
  for(const p of settings.parts??[]) {
    if(!p.asset || p.hidden) continue;
    const key=p.asset+"/"+p.mat;
    if(!meshes.has(key)) {
      const primitives=sourcePrimitives(p.asset).map(prim=>{
        if(p.mat===-1) return prim;
        const {POSITION,NORMAL}=prim.attributes;
        return {attributes:{POSITION,NORMAL},material:p.mat};
      });
      meshes.set(key,doc.meshes.push({primitives})-1);
    }
    doc.scenes[0].nodes.push(doc.nodes.push({name:p.name,mesh:meshes.get(key),matrix:modelTransform(p)})-1);
  }
  doc.buffers.push({ byteLength: bytes });
  const json = new TextEncoder().encode(JSON.stringify(doc));
  const meta = new Uint8Array(Math.ceil(json.length/4)*4).fill(32);
  meta.set(json);
  const header = new Uint32Array([
    0x46546c67,
    2,
    28 + meta.length + bytes,
    meta.length,
    0x4e4f534a,
  ]);
  return new Blob(
    [header, meta, new Uint32Array([bytes, 0x004e4942]), ...chunks],
    { type: "model/gltf-binary" },
  );
}
