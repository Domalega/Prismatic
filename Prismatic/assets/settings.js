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
  null, null, // 29 and 30 are internal capsule modes.
  "Потеря сигнала",
  "Обратный прилив",
  "Ложный след",
  "Цветение",
  "Поул-позиция",
  "Город над городом",
  "Линька",
  "Чёрная ртуть",
  "Снег идёт вверх",
  "В разобранном виде",
  "Слепая посадка",
  "Томограмма",
  "Слепое пятно",
  "Петля памяти",
  "Узлы тишины",
  "Взвесь",
  "Световод",
  "Феррополе",
  "Эклиптика",
  "Клавесин",
];
const layoutIds = layouts.flatMap((name, i) => name ? [i] : []);
const anomalyModels = {31:2, 32:3, 33:4, 34:5, 35:4, 36:3, 37:2, 38:5, 39:2, 40:5, 41:4, 42:3};
const isAnomaly = layout => Object.hasOwn(anomalyModels, layout);
const isSignal = layout => layout >= 35 && isAnomaly(layout);
const isStudy = layout => layout >= 43 && layout <= 50;
const supportsFleet = layout => layout <= 20 || isAnomaly(layout);
const colors = {
  bg: "Фон",
  c1: "Акцент 1",
  c2: "Акцент 2",
  c3: "Акцент 3",
  c4: "Акцент 4",
  c5: "Акцент 5",
};
const paletteNames = {
  Ash: "Пепел",
  Meridian: "Терракота",
  Kestrel: "Термосфера",
  Helix: "Северное сияние",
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
  modelScale: ["Размер модели, %", 20, 200],
  modelX: ["Модель по X", -100, 100],
  modelY: ["Модель по Y", -100, 100],
  modules: ["Число секций", 3, 12],
  spread: ["Размах", 0, 100],
  lamps: ["Бортовые огни", 0, 100],
  metal: ["Металл деталей", 0, 100],
  gloss: ["Глянец пластика", 0, 100],
  relief: ["Фактура пластика", 0, 100],
  opening: ["Раскрытие", 0, 100],
  yaw: ["Разворот", -180, 180],
  pitch: ["Высота камеры", -180, 180],
  roll: ["Крен", -180, 180],
  spin: ["Автовращение, °/с", -30, 30],
  detail: ["Детализация корабля", 0, 100],
  dirt: ["Грязь на модели", 0, 100],
  markSeed: ["Вариант", 1, 9999],
  markCount: ["Блоки", 1, 4],
  markOpacity: ["Непрозрачность", 0, 100],
  markSize: ["Масштаб надписей", 65, 135],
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
const modelNames = ["По композиции", "Без модели", "UESC Marathon", "Меридиан", "Сапсан", "Спираль", "Только мои детали"];
const partNames = ["Блок", "Крыло", "Кольцо", "Цилиндр", "Панель", "Сопло"];
const partMaterials = ["Графит", "Сталь", "Керамика", "Акцент 4", "Серебро", "Свечение"];
const partLimit = 48;
const partRanges = {
  x: ["X", -50, 50], y: ["Y", -50, 50], z: ["Z", -50, 50],
  w: ["Длина", 1, 100], h: ["Высота", 1, 100], d: ["Глубина", 1, 100],
  rx: ["Поворот X", -180, 180], ry: ["Поворот Y", -180, 180], rz: ["Поворот Z", -180, 180],
};
const motionRanges={
  dx:["Размах X",-40,40,16],dy:["Размах Y",-40,40,7],dz:["Размах Z",-40,40,0],
  period:["Цикл, сек",1,120,12],phase:["Фаза, °",0,360,0],
  vx:["X, °/с",-180,180,0],vy:["Y, °/с",-180,180,0],vz:["Z, °/с",-180,180,0]
};
function normalizeMotion(input={}) {
  const m={path:[1,2,3,4].includes(input.path)?input.path:0};
  for(const [key,[,lo,hi,def]] of Object.entries(motionRanges))
    m[key]=Number.isFinite(input[key])?Math.max(lo,Math.min(hi,Math.round(input[key]))):def;
  if(Array.isArray(input.points)) m.points=input.points.slice(0,64).filter(v=>
    Array.isArray(v)&&v.length===3&&v.every(n=>Number.isFinite(n)&&Math.abs(n)<=100));
  if(m.path===4 && !(m.points?.length>=2)) m.path=0;
  return m;
}

function animatedPart(p,t) {
  const m=p.motion;
  if(!m || p.hidden || m.paused) return p;
  const u=t/m.period+m.phase/360, a=u*2*Math.PI;
  const s=Math.sin(a), c=Math.cos(a);
  const pose={...p};
  // Keep the offscreen target constant for the entire loop. Catmull-Rom
  // has an absolute weight sum of at most 1.25 between adjacent keys.
  const reach=m.path===4?1.25*Math.max(...m.points.map(v=>Math.hypot(...v))):
    m.path?Math.hypot(m.dx,m.dy,m.dz):0;
  pose.travelRadius=Math.hypot(p.x,p.y,p.z)+reach;
  for(const [i,k] of ["x","y","z"].entries()) {
    let offset=0;
    if(m.path===4) {
      const points=m.points, n=points.length;
      const pos=(u-Math.floor(u))*n, j=Math.floor(pos), f=pos-j;
      const at=d=>points[(j+d+n)%n][i];
      const b=at(0),d=at(1),v=(d-at(-1))/2,w=(at(2)-b)/2;
      offset=b+(d-b)*f*f*(3-2*f)+f*(1-f)*((1-f)*v-f*w);
    } else if(m.path) {
      const wave=m.path===1?s:m.path===2?(i===0?c:s):[s,2*s*c,c][i];
      offset=m["d"+k]*wave;
    }
    pose[k]+=offset;
    pose["r"+k]+=t*m["v"+k]%360;
  }
  return pose;
}
function normalizeParts(parts) {
  if (!Array.isArray(parts)) return [];
  return parts.slice(0,partLimit).filter(p => p && Number.isInteger(p.kind) &&
    (partNames[p.kind] || (p.kind===6 && typeof p.asset==="string" && /^[a-f0-9-]{36}$/.test(p.asset)))).map(p => {
    const part = {kind:p.kind, mat:Number.isInteger(p.mat) && partMaterials[p.mat] ? p.mat : 2,
      hidden:p.hidden === true};
    for (const [key,[,min,max]] of Object.entries(partRanges)) {
      const n = Number(p[key]);
      part[key] = Math.max(min, Math.min(max, Number.isFinite(n) ? Math.round(n) : 0));
    }
    if(p.motion && typeof p.motion==="object")
      part.motion={...normalizeMotion(p.motion),paused:p.motion.paused===true};
    if(p.kind===6) {
      part.asset=p.asset;
      part.name=String(p.name||"Модель").slice(0,80);
      part.flip=p.flip===true;
      part.h=part.d=part.w;
      if(p.mat===-1) part.mat=-1;
    }
    return part;
  });
}
const equipmentNames = ["Без оборудования", "Солнечные батареи", "Радиомачты", "Стыковочный узел"];
const modelDefaults = {
  model: 0, equipment: 0, modelScale: 100, modelX: 0, modelY: 0,
  modules: 8, spread: 50, lamps: 65,
};
const markStyles = ["Смешанный", "Техпаспорт", "Карантин", "Телеметрия", "Грузовая бирка"];
const surfaceDefaults = {
  dirt:0, markings:false, markSeed:1, markStyle:0, markCount:2, markOpacity:87, markSize:100,
};
const base = {
  ...surfaceDefaults,
  parts: [],
  ...modelDefaults,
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
  ...surfaceDefaults,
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
const isShipLayout = (layout) => [16, 17, 20].includes(layout) || isAnomaly(layout);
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
const isPackage = (layout) => [24, 25, 26, 28, 46, ...labLayouts].includes(layout);
const isObject = (layout) => (layout >= 21 && layout <= 23) || layout === 27 || (layout>=43 && layout<=45) || (layout>=47 && layout<=50);
// Explicit model choices only affect backgrounds, never the product scenes.
function flightModel({layout, model, parts}) {
  if (!supportsFleet(layout) || model === 1) return 0;
  const hull = model || anomalyModels[layout] || (isShipLayout(layout) ? 2 : 0);
  if (!hull || hull === 6) return parts?.some(p => !p.hidden) ? 6 : 0;
  return hull;
}
const canOrbit = (s) =>
  !!flightModel(s) || isObject(s.layout) || isPackage(s.layout);
function encounter({id, palette, ...pose}) {
  const series = isSignal(pose.layout) ? "Сигнал 02" : "Тау Кита";
  return {
    id, name:layouts[pose.layout], tag:series + "  /  " + modelNames[anomalyModels[pose.layout]],
    settings:{
      ...textureDefaults, ...modelDefaults, ...colorValues(palette),
      x:50, y:50, zoom:50, angle:50, width:52, curve:50, spin:0, detail:92,
      grain:22, lamps:86, animate:true, autoRandom:false, speed:20, ...pose,
      dirt:58, markings:true, markSeed:pose.seed*79+pose.layout,
    },
  };
}
const signalPresets = [
  {id:"pole", layout:35, palette:["#d3fa0e","#09090f","#282c33","#a3aaaf","#ff3910","#fffef1"],
    yaw:0, pitch:87, roll:26, modules:5, spread:43, modelScale:69, grain:18, seed:44},
  {id:"overcity", layout:36, palette:["#040815","#040818","#15223a","#3686d5","#ff2812","#cbe9ff"],
    yaw:-48, pitch:12, roll:24, modules:8, spread:64, modelScale:61, grain:12, seed:43},
  {id:"moult", layout:37, palette:["#10060b","#08050a","#621409","#ff6104","#ffe517","#fff8d9"],
    yaw:-57, pitch:4, roll:-9, modelScale:103, modelX:-12, grain:24, seed:28},
  {id:"quicksilver", layout:38, palette:["#100813","#06060a","#391134","#fe88b5","#ff1629","#fffdf1"],
    yaw:-60, pitch:21, roll:-38, modules:5, spread:42, modelScale:67, grain:13, seed:31},
  {id:"updraft", layout:39, palette:["#060911","#040711","#0e1e33","#184b62","#ff4709","#80ffdc"],
    yaw:-18, pitch:-15, roll:-15, modelY:-26, modelX:-9, modelScale:75, grain:23, seed:64},
  {id:"exploded", layout:40, palette:["#090947","#030312","#384cff","#839dff","#ff5514","#f6f7ee"],
    yaw:-63, pitch:10, roll:-29, modules:6, spread:36, modelScale:62, grain:14, seed:16},
  {id:"blind", layout:41, palette:["#120f20","#090818","#6c1947","#cc6087","#ff281c","#fff3d4"],
    yaw:67, pitch:-11, roll:5, modules:6, spread:77, modelScale:91, modelY:-7, grain:20, seed:10},
  {id:"tomogram", layout:42, palette:["#0b100f","#121a17","#254335","#5e9366","#b7ff21","#eeffcf"],
    yaw:-35, pitch:-28, roll:-34, modules:9, spread:57, modelScale:78, grain:13, seed:72},
].map(encounter);
const studyPresets = [
  {id:"blindspot", layout:43, palette:["#070609","#160e12","#a1aba4","#28272b","#ff2a0a","#fff5e3"],
    yaw:20, pitch:18, roll:-15, opening:0, seed:36},
  {id:"feedback", layout:44, palette:["#070715","#050517","#aeb8d1","#3940ff","#ff4411","#fffce9"],
    yaw:8, pitch:4, roll:-6, opening:56, seed:55},
  {id:"nodes", layout:45, palette:["#0b1115","#161a1c","#d2ff18","#32343a","#fa4115","#efffd9"],
    yaw:5, pitch:4, roll:-38, opening:34, seed:63},
  {id:"suspend", layout:46, palette:["#052c38","#131d31","#ff4215","#f9f8ec","#dafa23","#f7fffa"],
    yaw:19, pitch:-14, roll:48, opening:62, seed:29},
].map(({id,palette,...pose}) => ({
  id,name:layouts[pose.layout],tag:"Сигнал 02  /  "+layouts[pose.layout-22],
  settings:{...textureDefaults,...modelDefaults,...colorValues(palette),...pose,
    angle:50,x:50,y:50,curve:50,width:50,zoom:50,spin:0,grain:24,gloss:40,relief:77,
    metal:84,kinetic:pose.layout===44 || pose.layout===45,animate:true,autoRandom:false,speed:20,
    dirt:53,markings:true,markSeed:pose.seed*79+pose.layout},
}));
const resonancePresets=[
  {id:"lightguide",layout:47,tag:"Оптическое стекло",yaw:-31,pitch:19,roll:23,seed:18,
    palette:["#04050e","#24194b","#5950ff","#37ecff","#ff663b","#fff6e2"]},
  {id:"ferro",layout:48,tag:"Магнитная жидкость",yaw:14,pitch:-9,roll:-17,seed:42,
    palette:["#e8e4d7","#090b14","#333345","#9098a3","#ff3a12","#fff9e9"]},
  {id:"ecliptic",layout:49,tag:"Астролябия",yaw:14,pitch:21,roll:-23,seed:79,
    palette:["#040608","#132331","#376779","#e89949","#ffe1a2","#fffbed"]},
  {id:"clavier",layout:50,tag:"Кинетическая скульптура",yaw:-18,pitch:32,roll:-22,seed:58,
    palette:["#070710","#171635","#5352ed","#bc9efa","#ff693d","#fffceb"]},
].map(({id,tag,palette,...pose})=>({
  id,name:layouts[pose.layout],tag:"Резонанс  /  "+tag,
  settings:{...textureDefaults,...modelDefaults,...colorValues(palette),...pose,
    x:50,y:50,angle:50,zoom:50,curve:50,width:50,spin:0,grain:14,gloss:70,
    relief:50,metal:85,dirt:19,animate:true,autoRandom:false,speed:20,
    markings:false,markSeed:pose.seed*79+pose.layout},
}));
const anomalyPresets = [
  {id:"dropout", layout:31, palette:["#050910","#05080c","#284232","#374c3a","#ff4118","#b1ee19"],
    yaw:-25, pitch:5, roll:9, modelY:-15, modelX:-5, modelScale:90, seed:24},
  {id:"undertow", layout:32, palette:["#04050c","#030711","#1c244b","#394582","#ff4310","#fff9d6"],
    yaw:-84, pitch:0, roll:-31, modelY:-12, modules:9, spread:73, modelScale:70, seed:72},
  {id:"decoy", layout:33, palette:["#070915","#060711","#1724d8","#8e99ff","#ff4516","#fcfdf3"],
    yaw:-12, pitch:64, roll:24, modules:5, spread:45, modelScale:74, seed:43},
  {id:"bloom", layout:34, palette:["#080817","#2117a2","#534aff","#b5bfff","#c1ff18","#f6ffce"],
    yaw:-67, pitch:12, roll:-15, modules:7, spread:61, modelScale:65, seed:65},
].map(encounter);
const fleetPresets = [
  {id: "meridian", palette: "Meridian", layout: 16, model: 3, yaw: -54, pitch: 13, roll: -21,
    modelScale: 97, modelX: 6, modelY: 16, modules: 9, spread: 68, seed: 48},
  {id: "kestrel", palette: "Kestrel", layout: 17, model: 4, yaw: -28, pitch: 28, roll: -18,
    modelScale: 103, modelY: -6, modules: 7, spread: 62, seed: 26},
  {id: "helix", palette: "Helix", layout: 19, model: 5, yaw: -47, pitch: 24, roll: 52,
    modelScale: 82, modelX: 10, modelY: 10, modules: 5, spread: 64, seed: 59},
  {id: "ash", palette: "Ash", layout: 16, model: 0, yaw: -26, pitch: -11, roll: -3,
    modelScale: 115, modelY: 11, modules: 8, spread: 50, seed: 48},
].map(({id, palette, ...pose}) => ({
  id, name: id === "ash" ? "Пепельный транзит" : modelNames[pose.model],
  tag: id === "ash" ? "Marathon  /  3D" : "Конструктор  /  3D",
  settings: {
    ...textureDefaults, ...colorValues(palettes[palette]), ...modelDefaults,
    x: 50, y: 50, zoom: 50, angle: 50, curve: 55, width: 52, spin: 0,
    grain: 19, detail: 82, ...pose,
  },
}));
const classicPresets = [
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
const presets = [...resonancePresets, ...signalPresets, ...studyPresets, ...anomalyPresets, ...fleetPresets, ...classicPresets.map(preset => ({
  ...preset, settings: {...modelDefaults, ...surfaceDefaults, ...preset.settings},
}))];
const studioDefaults = {
  ...base,
  ...presets.find((p) => p.id === "black-sun").settings,
};
const storageKey = "prismatic-v1";

// Keep the next deadline on the display clock. Carry sub-frame lateness
// forward, but never queue a burst of catch-up frames after a long stall.
function nextFrameTime(now,deadline,fps) {
  const interval=1000/fps;
  if(deadline>now+.5 && deadline<=now+interval+.5) return 0;
  return (deadline && Math.abs(now-deadline)<interval ? deadline : now)+interval;
}
const choicesByKey = {model: modelNames, equipment: equipmentNames, capsuleMode: capsuleModes, markStyle:markStyles};

// Optional viewer preferences on editable ZIP scenes. Bound imported
// coordinates and retain only the small set of supported controls.
function normalizeGuide(input){
  if(!input || typeof input!=="object")return;
  const result={};
  for(const key of ["reactive","dragrotate","impulses","soundmotion"])
    if(typeof input[key]==="boolean")result[key]=input[key];
  for(const [key,min,max,scale] of [["response",10,100,1],["linger",.2,6,10],
    ["period",5,60,1],["soundgain",5,100,1],["sensitivity",25,200,1]]){
    if(Number.isFinite(input[key]))
      result[key]=Math.max(min,Math.min(max,Math.round(input[key]*scale)/scale));
  }
  const path=input.path;
  if(Array.isArray(path) && path.length>=2 && path.length<=64 &&
    path.every(p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&n>=0&&n<=1)))
    result.path=path.map(p=>[p[0],p[1]]);
  if(input.pilot==="off" || input.pilot==="scene" || input.pilot==="path" && result.path)
    result.pilot=input.pilot;
  for(const key of ["pathCues","sceneCues"]){
    const cues=input[key];
    if(key==="pathCues" && !result.path)continue;
    if(Array.isArray(cues) && cues.length>0 && cues.length<=3 &&
       cues.every(v=>Number.isFinite(v) && v>=0 && v<1))
      result[key]=[...new Set(cues)];
  }
  return Object.keys(result).length?result:undefined;
}

function normalizeSettings(values) {
  const result = {};
  const layout = Math.round(Number(values?.layout));
  if (labLayouts.includes(layout)) {
    values = {...values, capsuleMode: layout - 28, layout: 24};
  }
  for (const [key, value] of Object.entries(values ?? {})) {
    if(key==="guide" && (!Object.hasOwn(values,"layout")||isAnomaly(layout)||isStudy(layout))){
      const guide=normalizeGuide(value);
      if(guide)result.guide=guide;
      continue;
    }
    if (!Object.prototype.hasOwnProperty.call(base, key)) continue;
    if (key === "parts") {
      result.parts = normalizeParts(value);
    } else if (key in colors) {
      if (typeof value !== "string" || !/^#[\da-f]{6}$/i.test(value)) continue;
      result[key] = value.toLowerCase();
    } else if (typeof base[key] === "boolean") {
      result[key] =
        value === true || value === 1 || value === "true" || value === "1";
    } else {
      const number = Number(value);
      if (!Number.isFinite(number)) continue;
      const [, min, max] = ranges[key] ?? ["", 0, (choicesByKey[key] ?? layouts).length - 1];
      result[key] = Math.min(max, Math.max(min, Math.round(number)));
    }
  }
  return result;
}

const wallpaperDefaults = {...base, ...fleetPresets.find(p => p.id === "ash").settings};
function loadSettings(wallpaper) {
  if (wallpaper) return { ...wallpaperDefaults };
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
    if (key === "parts") {
      try { value = JSON.parse(value); } catch { continue; }
    }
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
    options: layoutIds.map(i => ({ label: layouts[i], value: String(i) })),
  });
  const fleet = "(layout.value <= 20 || (layout.value >= 31 && layout.value <= 42))";
  const autoBuild = Object.keys(anomalyModels).filter(id => anomalyModels[id] > 2)
    .map(id => "layout.value == " + id).join(" || ");
  put("model", {
    text: "3D-модель на фоне", type: "combo", value: String(settings.model),
    options: modelNames.map((label, index) => ({label, value: String(index)})),
    condition: fleet,
  });
  const withShip = fleet + " && (model.value >= 2 || (model.value == 0 && (layout.value == 16 || layout.value == 17 || layout.value == 20 || layout.value >= 31)))";
  put("equipment", {
    text: "Оборудование", type: "combo", value: String(settings.equipment),
    options: equipmentNames.map((label, index) => ({label, value: String(index)})),
    condition: withShip + " && model.value != 6",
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
    const shape = key === "modules" || key === "spread";
    const flight = key in modelDefaults || key === "detail";
    put(key, {
      text,
      type: "slider",
      value: settings[key],
      min,
      max,
      precision: 0,
      ...(flight ? {condition: shape ? fleet + " && ((model.value >= 3 && model.value <= 5) || (model.value == 0 && (" + autoBuild + ")))" : withShip} : {}),
    });
  }
  put("markings", {text:"Маркировка", type:"bool", value:settings.markings});
  put("markStyle",{text:"Тип маркировки",type:"combo",value:String(settings.markStyle),
    options:markStyles.map((label,i)=>({label,value:String(i)}))});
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
  put("parts", {text:"Детали 3D", type:"textinput", condition:"false", value:JSON.stringify(settings.parts ?? [])});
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
