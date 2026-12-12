"use strict";

const sliderHints = {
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

function syncStudio(settings) {
  $("layout").value = settings.layout;
  $("saveShip").hidden = !isShipLayout(settings.layout);
  $("shipHint").hidden = !canOrbit(settings.layout);
  art.style.cursor = orbitEnabled() ? "grab" : "";
  $("orbitLink").hidden = !canOrbit(settings.layout);
  $("orbitLink").textContent = canOrbit(settings.layout)
    ? "Ракурс и вращение · " + layouts[settings.layout]
    : "";
  $("detail").parentNode.hidden = !isShipLayout(settings.layout);
  const pack = isPackage(settings.layout);
  for (const id of ["gloss","relief","metal"]) $(id).parentNode.hidden = !pack && !isObject(settings.layout);
  const motion = motionNames[settings.layout];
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
    $(id).parentNode.hidden = !canOrbit(settings.layout);
  for (const id of ["animate", "autoRandom", "monochrome"])
    $(id).checked = settings[id];
  for (const id of Object.keys(ranges)) syncSlider(id, settings[id]);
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
  const active = presets.find((preset) =>
    Object.entries(preset.settings).every(
      ([key, value]) => settings[key] === value,
    ),
  );
  for (const card of $("presets").querySelectorAll(".preset-card"))
    card.setAttribute(
      "aria-pressed",
      String(card.dataset.preset === active?.id),
    );
  $("compositionName").textContent = active?.name ?? layouts[settings.layout];
}

function setupTabs() {
  const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
  function activate(selected) {
    graphics.edit(selected.id === "layersTab");
    for (const tab of tabs) {
      const active = tab === selected;
      tab.tabIndex = active ? 0 : -1;
      tab.setAttribute("aria-selected", String(active));
      $(tab.getAttribute("aria-controls")).hidden = !active;
    }
    art.style.cursor = orbitEnabled() ? "grab" : "";
  }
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
  const categories = [
    ["Упаковка", (p) => isPackage(p.settings.layout)],
    ["Предметы", (p) => isObject(p.settings.layout)],
    ["Космос", (p) => isShipLayout(p.settings.layout)],
    ["Пейзажи", (p) => [13, 18, 19].includes(p.settings.layout)],
    ["Графика", (p) => [14, 15].includes(p.settings.layout)],
    ["Абстракция", (p) => p.settings.layout <= 12],
  ];
  for (const name of ["Все", "Marathon", ...categories.map(([name]) => name)]) {
    const button = document.createElement("button");
    button.className = "button";
    button.textContent = name;
    button.setAttribute("aria-pressed", name === "Все");
    button.onclick = () => {
      for (const b of $("styles").children)
        b.setAttribute("aria-pressed", b === button);
      for (const item of list.children)
        item.hidden =
          name === "Marathon"
            ? item.dataset.style === "Абстракция"
            : name !== "Все" && name !== item.dataset.style;
      $("presetsPanel").scrollTop = 0;
    };
    $("styles").append(button);
  }
  for (const [style, filter] of categories) {
    const items = presets.filter(filter);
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
      card.addEventListener("click", () => {
        time = 0;
        brush.clear();
        updateSettings(settings);
      });
      list.append(card);
    }
  }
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
  $("saveShip").onclick = () => {
    const url = URL.createObjectURL(marathonGLB(state.c4));
    download(url, "UESC-Marathon.glb");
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
    const data = JSON.stringify(window.prismatic.config(), null, 2);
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
    canOrbit(state.layout) && $("layersPanel").hidden && $("toolsPanel").hidden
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
  $("orbitLink").onclick = () => {
    $("shapeTab").click();
    $("shapePanel").scrollTop = 0;
  };
  $("resetOrbit").onclick = () => {
    const { yaw, pitch } = presets.find(
      (p) => p.settings.layout === state.layout,
    ).settings;
    time = 0;
    updateSettings({ yaw, pitch, roll: 0, spin: 0, opening: 0 });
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
    };
    art.setPointerCapture(e.pointerId);
    $("panel").classList.add("orbit-drag");
  });
  art.addEventListener("pointermove", (e) => {
    if (e.pointerId !== pointer?.id || !orbitEnabled()) return;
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
  setupOrbit();
  setupTabs();
  setupPresets();
  $("presetsTab").click();
  setupExport();
  setupPreview();
  layouts.forEach((name, index) => $("layout").add(new Option(name, index)));
  $("layout").addEventListener("change", (event) =>
    updateSettings({ layout: event.target.value }),
  );
  for (const [id, keys] of Object.entries({
    shapeControls: [
      "yaw",
      "pitch",
      "roll",
      "spin",
      "opening",
      "detail",
      "x",
      "y",
      "angle",
      "curve",
      "width",
      "zoom",
      "seed",
    ],
    textureControls: ["gloss", "relief", "metal", "density", "grain", "brightness", "blur"],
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
}

// Preserve flat normals and separate PBR materials for offline inspection.
function marathonGLB(accent) {
  const data = marathonMesh();
  const palette = [
    "#141722",
    "#414552",
    "#e0d6ab",
    accent,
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
    nodes: [{ name: "UESC Marathon", mesh: 0 }],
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
      emissiveFactor: material === 5 ? color : [0, 0, 0],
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
    const POSITION = add(new Float32Array(pos), "VEC3", { min, max });
    const NORMAL = add(new Float32Array(norm), "VEC3");
    doc.meshes[0].primitives.push({
      material,
      attributes: { POSITION, NORMAL },
      indices: add(new Uint32Array(indices), "SCALAR"),
    });
  });
  doc.buffers.push({ byteLength: bytes });
  const json = JSON.stringify(doc);
  const meta = new TextEncoder().encode(
    json.padEnd(Math.ceil(json.length / 4) * 4, " "),
  );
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
