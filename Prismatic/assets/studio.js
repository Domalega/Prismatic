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

function syncStudio(settings) {
  $("layout").value = settings.layout;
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
  for (const card of $("presets").children)
    card.setAttribute(
      "aria-pressed",
      String(card.dataset.preset === active?.id),
    );
  $("compositionName").textContent = active?.name ?? layouts[settings.layout];
}

function setupTabs() {
  const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
  function activate(selected) {
    for (const tab of tabs) {
      const active = tab === selected;
      tab.tabIndex = active ? 0 : -1;
      tab.setAttribute("aria-selected", String(active));
      $(tab.getAttribute("aria-controls")).hidden = !active;
    }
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
  for (const { id, name, tag, settings } of presets) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "preset-card";
    card.dataset.preset = id;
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

function setupStudio() {
  setupTabs();
  setupPresets();
  setupExport();
  setupPreview();
  layouts.forEach((name, index) => $("layout").add(new Option(name, index)));
  $("layout").addEventListener("change", (event) =>
    updateSettings({ layout: event.target.value }),
  );
  for (const [id, keys] of Object.entries({
    shapeControls: ["x", "y", "angle", "curve", "width", "zoom", "seed"],
    textureControls: ["density", "grain", "brightness", "blur"],
    animationControls: ["speed", "fps"],
    autoControls: ["randomInterval"],
  })) {
    for (const key of keys)
      addSlider($(id), key, ranges[key], state[key], (value) =>
        updateSettings({ [key]: value }),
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
