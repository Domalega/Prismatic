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
  "Ретранслятор",
  "Керамика",
  "Тепловой след",
  "Над маяком",
  "Перигей",
  "Цитадель",
  "Полярная ночь",
  "Марафон",
  "Объектив",
  "Кассета",
  "Импульс",
  "Капсула 141",
  "Двойная порция",
  "Дуэт 08",
  "Полевой комплект",
  "Суточный рацион",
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
  Berry: "Питахайя",
  Cream: "Малина",
  Mineral: "Электролит",
  Harvest: "Мандарин",
  Kit: "Экспедиция",
  Optic: "Сигнальный оранжевый",
  Tape: "Ультрафиолет",
  Pulse: "Ионный лайм",
  Deimos: "Деймос",
  Transit: "Охра",
  Perigee: "Стратосфера",
  Citadel: "Бетон",
  Tundra: "Аврора",
  Relay: "Сигнал",
  Ceramic: "Фарфор",
  Infra: "Инфракрасная",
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
  metal: ["Металл деталей", 0, 100],
  gloss: ["Глянец пластика", 0, 100],
  relief: ["Фактура пластика", 0, 100],
  opening: ["Раскрытие", 0, 100],
  yaw: ["Разворот", -180, 180],
  pitch: ["Высота камеры", -180, 180],
  roll: ["Крен", -180, 180],
  spin: ["Автовращение, °/с", -30, 30],
  detail: ["Детализация корабля", 0, 100],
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
  metal: 88,
  gloss: 60,
  relief: 46,
  kinetic: false,
  capsuleMode: 0,
  opening: 0,
  roll: 0,
  spin: 0,
  detail: 85,
  yaw: -31,
  pitch: -14,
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
const isShipLayout = (layout) => [16, 17, 20].includes(layout);
// Internal drawing and poster IDs. The capsule remains a single catalog item.
const labLayouts = [29, 30];
const capsulePalettes = [
  palettes.Berry,
  ["#e8e7dd","#141828","#fc5829","#faf9f2","#efff87","#2435cc"],
  ["#090718","#141125","#c4ff24","#f3efff","#ff4a96","#6640ff"],
];
const capsuleModes = ["Классика", "Циферблат", "Резонанс"];
function sceneId(settings) {
  return settings.layout === 24 && settings.capsuleMode
    ? labLayouts[settings.capsuleMode - 1] : settings.layout;
}
const isPackage = (layout) => [24, 25, 26, 28, ...labLayouts].includes(layout);
const isObject = (layout) => (layout >= 21 && layout <= 23) || layout === 27;
const canOrbit = (layout) =>
  isShipLayout(layout) || isObject(layout) || isPackage(layout);
const presets = [
  ...["Berry", "Cream", "Mineral", "Kit", "Harvest"].map((palette, i) => ({
    id: ["capsule", "duo", "sticks", "kit", "ration"][i],
    name: layouts[24 + i],
    tag: i === 3 ? "Предметы  /  3D" : "Питание  /  3D",
    settings: {
      ...textureDefaults,
      ...colorValues(palettes[palette]),
      layout: 24 + i,
      seed: 50,
      curve: 50,
      width: 50,
      zoom: 50,
      angle: 50,
      x: 50,
      y: 50,
      grain: i === 3 ? 10 : 9,
      yaw: 0,
      pitch: 0,
      roll: 0,
      spin: 0,
      opening: 0,
    },
  })),
  ...["Optic", "Tape", "Pulse"].map((palette, i) => ({
    id: palette.toLowerCase(),
    name: layouts[21 + i],
    tag: "Промдизайн",
    settings: {
      ...textureDefaults,
      ...colorValues(palettes[palette]),
      layout: 21 + i,
      opening: 0,
      yaw: 0,
      pitch: 0,
      roll: 0,
      spin: 0,
      seed: [28, 55, 76][i],
      curve: 50,
      width: 50,
      grain: 12,
      x: 50,
      y: 50,
      zoom: 50,
      angle: 50,
    },
  })),
  {
    id: "marathon",
    name: "UESC Marathon",
    tag: "Модель  /  3D",
    settings: {
      ...textureDefaults,
      ...colorValues(palettes.Deimos),
      layout: 20,
      seed: 50,
      curve: 50,
      width: 52,
      grain: 6,
      x: 50,
      y: 50,
      zoom: 50,
      angle: 50,
      yaw: -25,
      roll: 0,
      spin: 0,
      detail: 90,
      pitch: 19,
    },
  },

  ...["Transit", "Perigee", "Citadel", "Tundra"].map((palette, i) => ({
    id: palette.toLowerCase(),
    name: layouts[16 + i],
    tag: i < 2 ? "UESC  /  3D" : "Marathon",
    settings: {
      ...textureDefaults,
      ...colorValues(palettes[palette]),
      layout: 16 + i,
      seed: [48, 26, 34, 59][i],
      curve: 55,
      width: 52,
      grain: [24, 18, 30, 17][i],
      x: 50,
      y: 50,
      zoom: 50,
      angle: 50,
      ...(i < 2
        ? {
            roll: 0,
            spin: 0,
            detail: i === 0 ? 36 : 62,
            yaw: i === 0 ? -22 : -47,
            pitch: i === 0 ? 16 : 21,
          }
        : {}),
    },
  })),
  ...["Relay", "Ceramic", "Infra"].map((palette, i) => ({
    id: palette.toLowerCase(),
    name: layouts[13 + i],
    tag: "Marathon",
    settings: {
      ...textureDefaults,
      ...colorValues(palettes[palette]),
      layout: 13 + i,
      seed: [37, 64, 21][i],
      curve: 55,
      width: 52,
      grain: [29, 21, 33][i],
      x: 50,
      y: 50,
      zoom: 50,
      angle: 50,
    },
  })),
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
const studioDefaults = {
  ...base,
  ...presets.find((p) => p.id === "black-sun").settings,
};
const storageKey = "prismatic-v1";

function normalizeSettings(values) {
  const result = {};
  if (labLayouts.includes(Number(values?.layout))) {
    values = {...values, capsuleMode: Number(values.layout) - 28, layout: 24};
  }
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
      const [, min, max] = ranges[key] ?? ["", 0, key === "capsuleMode" ? 2 : layouts.length - 1];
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

// Wallpaper Engine shortcuts are independent of the editor's saved layers.
function widgetProperties() {
  const slider = (text, value, min = 0, max = 100) => ({
    type: "slider", text, value, min, max, precision: 0,
  });
  return {
    liveclock: {
      type:"combo", text:"Часы", value:"0",
      options:["Выкл.", "Часы и минуты", "С секундами", "Циферблат"].map((label,i)=>({label,value:String(i)})),
    },
    livedate: {type:"bool", text:"Показывать дату", value:false},
    liveaudio: {type:"bool", text:"Спектр музыки", value:false},
    livex: slider("Виджеты · позиция X", 18),
    livey: slider("Виджеты · позиция Y", 43),
    livesize: slider("Виджеты · масштаб", 100, 25, 200),
    livecolor: {type:"color", text:"Цвет виджетов", value:"1 1 1"},
  };
}

function wallpaperConfig(settings, deformation = "", layers = "") {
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
  put("kinetic", {text:"Кинетика предметов", type:"bool", value:settings.kinetic});
  put("capsuleMode", {
    text: "Режим капсулы", type: "combo", value: String(settings.capsuleMode),
    options: capsuleModes.map((label, index) => ({label, value: String(index)})),
  });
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
  for (const [key, property] of Object.entries(widgetProperties())) put(key, property);
  put("prismaticlayers", {
    text: "Графические слои",
    type: "textinput",
    condition: "false",
    value: layers,
  });
  put("prismaticwarp", {
    text: "Деформация кистью",
    type: "textinput",
    condition: "false",
    value: deformation,
  });
  return {
    // Keep these listing fields in sync with Prismatic/project.json for offline export.
    title: "Prismatic // Marathon",
    description: "Предметные обои в эстетике Marathon: объёмные упаковки и артефакты, кинетическая анимация, вращение объектов, гибкие пресеты и интерактивные виджеты.",
    tags: ["Sci-Fi", "Abstract", "Game", "Customizable"],
    type: "web",
    file: "index.html",
    preview: "preview.jpg",
    general: { properties },
  };
}
