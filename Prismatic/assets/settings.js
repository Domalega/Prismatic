"use strict";

const $ = (id) => document.getElementById(id);
const layouts = [
  "Обёртка",
  "Затмение",
  "Сияние",
  "Орбита",
  "Разлом",
  "Прилив",
  "Каскад",
  "Поток",
  "Гало",
  "Мираж",
  "Вихрь",
  "Осмос",
  "Солнечная корона",
];
const colors = {
  bg: "Фон",
  c1: "Акцент 1",
  c2: "Акцент 2",
  c3: "Акцент 3",
  c4: "Акцент 4",
  c5: "Акцент 5",
};
const paletteNames = {
  Phosphor: "Фосфор",
  Iridescent: "Перелив",
  RGB: "RGB",
  Crimson: "Кармин",
  Violet: "Фиолетовая",
  Ice: "Лёд",
  Solar: "Солнце",
  Acid: "Кислота",
  Rose: "Роза",
};
const ranges = {
  x: ["Смещение по X", 0, 100],
  y: ["Смещение по Y", 0, 100],
  angle: ["Наклон", 0, 100],
  curve: ["Изгиб", 0, 100],
  width: ["Ширина", 0, 100],
  zoom: ["Масштаб", 0, 100],
  seed: ["Вариация узора", 0, 100],
  density: ["Плотность точек", -100, 100],
  grain: ["Зернистость", 0, 100],
  brightness: ["Яркость", 0, 120],
  blur: ["Размытие", 0, 100],
  speed: ["Скорость", 1, 100],
  fps: ["Кадров в секунду", 15, 60],
  randomInterval: ["Интервал, сек.", 10, 180],
};
const base = {
  layout: 0,
  bg: "#08080b",
  c1: "#f02445",
  c2: "#00ed47",
  c3: "#0056ef",
  c4: "#30e4ff",
  c5: "#ad9bff",
  x: 50,
  y: 50,
  angle: 50,
  curve: 58,
  width: 52,
  zoom: 50,
  grain: 27,
  density: 0,
  blur: 0,
  brightness: 100,
  speed: 20,
  fps: 30,
  seed: 28,
  monochrome: false,
  animate: false,
  autoRandom: false,
  randomInterval: 45,
};
const textureDefaults = {
  grain: base.grain,
  density: base.density,
  blur: base.blur,
  brightness: base.brightness,
  monochrome: false,
};
const colorValues = (values) =>
  Object.fromEntries(
    Object.keys(colors).map((key, index) => [key, values[index]]),
  );
const rgb = (hex) =>
  [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16) / 255);
const presets = [
  {
    id: "black-sun",
    name: "Чёрное солнце",
    tag: "Монохром",
    settings: {
      ...colorValues([
        "#0b0b0b",
        "#363636",
        "#676767",
        "#9d9d9d",
        "#d4d4d4",
        "#fcfcfc",
      ]),
      layout: 12,
      x: 50,
      y: 50,
      angle: 50,
      zoom: 50,
      curve: 68,
      width: 72,
      seed: 41,
      grain: 83,
      density: 94,
      blur: 0,
      brightness: 103,
      monochrome: true,
    },
  },
  {
    id: "cascade",
    name: "Фосфорный каскад",
    tag: "Каскад",
    layout: 6,
    palette: "Phosphor",
    seed: 28,
    curve: 58,
    width: 52,
  },
  {
    id: "halo",
    name: "Фиолетовый ореол",
    tag: "Гало",
    layout: 8,
    palette: "Violet",
    seed: 37,
    curve: 65,
    width: 58,
  },
  {
    id: "vortex",
    name: "Солнечный вихрь",
    tag: "Вихрь",
    layout: 10,
    palette: "Solar",
    seed: 15,
    curve: 66,
    width: 50,
  },
  {
    id: "flux",
    name: "Иризация",
    tag: "Поток",
    layout: 7,
    palette: "Iridescent",
    seed: 28,
    curve: 55,
    width: 60,
  },
  {
    id: "mirage",
    name: "Ледяной мираж",
    tag: "Мираж",
    layout: 9,
    palette: "Ice",
    seed: 53,
    curve: 62,
    width: 54,
  },
  {
    id: "osmosis",
    name: "Кислотный осмос",
    tag: "Осмос",
    layout: 11,
    palette: "Acid",
    seed: 76,
    curve: 48,
    width: 57,
  },
].map((preset) => ({
  ...preset,
  settings: preset.settings ?? {
    ...textureDefaults,
    ...colorValues(palettes[preset.palette]),
    layout: preset.layout,
    seed: preset.seed,
    curve: preset.curve,
    width: preset.width,
    x: base.x,
    y: base.y,
    zoom: base.zoom,
    angle: base.angle,
  },
}));
const studioDefaults = { ...base, ...presets[0].settings };
const storageKey = "prismatic-v1";

function normalizeSettings(values) {
  const result = {};
  for (const [key, value] of Object.entries(values ?? {})) {
    if (!Object.prototype.hasOwnProperty.call(base, key)) continue;
    if (key in colors) {
      if (typeof value !== "string" || !/^#[\da-f]{6}$/i.test(value)) continue;
      result[key] = value.toLowerCase();
    } else if (typeof base[key] === "boolean") {
      result[key] =
        value === true || value === 1 || value === "true" || value === "1";
    } else {
      const number = Number(value);
      if (!Number.isFinite(number)) continue;
      const [, min, max] = ranges[key] ?? ["", 0, layouts.length - 1];
      result[key] = Math.min(max, Math.max(min, Math.round(number)));
    }
  }
  return result;
}

function loadSettings(wallpaper) {
  if (wallpaper) return { ...base };
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved) return { ...base, ...normalizeSettings(JSON.parse(saved)) };
  } catch {
    // Local storage can be unavailable when opening a local HTML file.
  }
  return { ...studioDefaults };
}

function wallpaperSettings(properties) {
  const values = {};
  for (const key of Object.keys(base)) {
    if (!Object.prototype.hasOwnProperty.call(properties, key)) continue;
    let value = properties[key].value;
    if (key in colors) {
      const channels = String(value).trim().split(/\s+/).map(Number);
      if (channels.length !== 3 || !channels.every(Number.isFinite)) continue;
      value =
        "#" +
        channels
          .map((channel) =>
            Math.round(Math.max(0, Math.min(1, channel)) * 255)
              .toString(16)
              .padStart(2, "0"),
          )
          .join("");
    }
    values[key] = value;
  }
  return values;
}

function wallpaperConfig(settings, deformation = "") {
  const properties = {};
  let order = 0;
  const put = (key, property) => {
    properties[key] = { ...property, order: order++ };
  };
  put("layout", {
    text: "Композиция",
    type: "combo",
    value: String(settings.layout),
    options: layouts.map((label, index) => ({ label, value: String(index) })),
  });
  for (const [key, name] of Object.entries(colors)) {
    put(key, {
      text: name,
      type: "color",
      value: rgb(settings[key])
        .map((channel) => channel.toFixed(5))
        .join(" "),
    });
  }
  for (const [key, [text, min, max]] of Object.entries(ranges)) {
    put(key, {
      text,
      type: "slider",
      value: settings[key],
      min,
      max,
      precision: 0,
    });
  }
  put("animate", { text: "Анимация", type: "bool", value: settings.animate });
  put("autoRandom", {
    text: "Автосмена композиции",
    type: "bool",
    value: settings.autoRandom,
  });
  put("monochrome", {
    text: "Чёрно-белый фильтр",
    type: "bool",
    value: settings.monochrome,
  });
  put("prismaticwarp", {
    text: "Деформация кистью",
    type: "textinput",
    condition: "false",
    value: deformation,
  });
  return {
    title: "Prismatic",
    description: "Процедурный генератор абстрактных обоев.",
    type: "web",
    file: "index.html",
    preview: "preview.jpg",
    general: { properties },
  };
}
