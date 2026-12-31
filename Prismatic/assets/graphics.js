"use strict";

const symbols = {
  box: "Прямоугольник",
  disc: "Круг",
  ring: "Кольцо",
  line: "Полоса",
  plus: "Крест",
  aim: "Прицел",
  bars: "Штрихкод",
  stripe: "Штриховка",
  grid: "Сетка",
  arrow: "Стрелка",
  ticks: "Шкала",
  mark: "Модуль",
};
const fonts = {
  heavy: '900 100px "Arial Black", Arial, sans-serif',
  mono: "bold 100px Consolas, monospace",
  plain: "100px Arial, sans-serif",
  italic: "italic bold 100px Arial, sans-serif",
};
const widgetNames = {
  dial: "Циферблат", day: "Прогресс дня", spectrum: "Спектр музыки",
};
const dateFormat = new Intl.DateTimeFormat("ru-RU", {
  weekday: "short", day: "2-digit", month: "long",
});

function liveCaption(text, now) {
  return text.replaceAll("{TIME}", now.toTimeString().slice(0, 5))
    .replaceAll("{SECONDS}", now.toTimeString().slice(0, 8))
    .replaceAll("{DATE}", dateFormat.format(now).toUpperCase());
}

function drawWidget(c, kind, now, levels, demo) {
  const minute = now.getMinutes() + now.getSeconds() / 60;
  const hour = now.getHours() + minute / 60;
  if (kind === "day") {
    const progress = hour / 24;
    const alpha = c.globalAlpha;
    for (let i = 0; i < 48; i++) {
      c.globalAlpha = alpha * (i < progress * 48 ? 1 : .22);
      c.fillRect(-50 + i * 100 / 48, -3, 1.48, 6);
    }
    c.globalAlpha = alpha;
    c.font = "bold 7px Consolas, monospace";
    c.textAlign = "center";
    c.fillText(Math.floor(progress * 100) + "%", 0, -6);
    return [100, 26];
  }
  if (kind === "dial") {
    const turn = 2 * Math.PI;
    for (let i = 0; i < 60; i++) {
      const major = i % 5 === 0;
      c.fillRect(major ? -1 : -.4, -49, major ? 2 : .8, major ? 6 : 2);
      c.rotate(turn / 60);
    }
    for (const [phase, length, width] of [[hour / 12, 26, 4], [minute / 60, 38, 2.4], [now.getSeconds() / 60, 43, .8]]) {
      c.save();
      c.rotate(turn * phase);
      c.fillRect(-width / 2, -length, width, length + 4);
      c.restore();
    }
    c.beginPath();
    c.arc(0, 0, 3.2, 0, turn);
    c.fill();
    return [100, 100];
  }
  for (let i = 0; i < levels.length; i++) {
    const t = now.getTime() / 500;
    const level = demo ? .14 + .66 * Math.pow(Math.sin(i * .49 + t) * Math.cos(i * .16 - t * .6), 2) : levels[i];
    const height = 1 + 24 * level;
    c.fillRect(-50 + i * 100 / levels.length, 12.5 - height, 2.15, height);
  }
  return [100, 25];
}

const layerNames = { ...symbols, ...widgetNames, text: "Текст", stroke: "Мазок" };

function makeLayer(kind, color, size, x = 0.5, y = 0.5) {
  return { kind, color, size, x, y, angle: 0, opacity: 100, stretch: 100 };
}

const vitaLayouts = [24, 25, 26, 28];

function vitaPoster(layout) {
  const i = vitaLayouts.indexOf(layout);
  const ink = i === 0 || i === 3 ? "#fff6ee" : "#101022";
  const accent = ["#ff2368", "#db0048", "#452bde", "#ccff18"][i];
  const code = ["141", "02X", "08+09", "24H"][i];
  const text = (text, x, y, size, color = ink, font = "mono") => ({
    ...makeLayer("text", color, size, x, y), text, font,
  });
  return [
    makeLayer("stripe", accent, 7, .06, .064),
    text("FIELD  NUTRITION    /    V.0" + (i + 1), .168, .064, 1.36),
    text("VITA", i === 3 ? .099 : .148, i === 3 ? .142 : .186, i === 3 ? 8 : 15, ink, "heavy"),
    text(["CITRUS   /   350 ML", "MANGO  +  LIME", "DAY  /  NIGHT MIX", "DAILY  FIELD  KIT"][i], i === 3 ? .095 : .125, i === 3 ? .201 : .266, i === 3 ? 1.4 : 1.95, accent),
    text("SERIES    —    " + code, .851, .064, 1.55),
    makeLayer("plus", accent, 2.4, .958, .064),
    makeLayer("ticks", ink, 19, .955, i === 3 ? .78 : .49),
    makeLayer("bars", ink, 14, .104, .884),
    text("VTA   /   LOT  26-" + code, .104, .94, 1.28),
    text(["SINGLE   DOSE", "TWIN   CHAMBER", "DUAL   SYSTEM", "RATION   PACK"][i], .847, .908, 2.1),
    text("PRISMATIC    //    SUPPLY", .847, .944, 1.18),
    makeLayer("plus", accent, 2.4, .958, .925),
  ].map(l => ({ ...l, scope: layout, originalSize: l.size }));
}

function labPoster(layout) {
  const ink = layout === 29 ? "#151725" : "#f4efff";
  const accent = layout === 29 ? "#2337d8" : "#c4ff24";
  const label = (text,x,y,size,color=ink,font="mono") => ({
    ...makeLayer("text",color,size,x,y), text, font,
  });
  const items = layout === 29 ? [
    makeLayer("stripe",accent,7,.191,.295),
    label("VITA   /   LOCAL TIME",.306,.295,1.51),
    label("{TIME}",.302,.44,18.5,ink,"heavy"),
    label("{DATE}",.274,.548,2.38,accent),
    makeLayer("line",ink,18,.246,.61),
    label("FIELD PROTOCOL    01",.251,.653,1.5),
    label("CITRUS    /    141",.68,.944,1.52),
  ] : [
    makeLayer("mark",accent,5,.052,.075),
    label("VITA    /    KINETIC STUDIES",.19,.075,1.35),
    label("PHASE",.157,.19,10.8,ink,"heavy"),
    label("09   /   RESONANCE",.124,.258,1.85,accent),
    makeLayer("ticks",accent,18,.947,.46),
    makeLayer("bars",ink,13,.09,.914),
    label("SYNCHRONIZED    /    09",.841,.924,1.44),
    makeLayer("plus",accent,2.6,.956,.924),
  ];
  return items.map(l => ({...l, scope:layout, originalSize:l.size}));
}

function poster(layout) {
  if (isStudy(layout)) return [];
  if (labLayouts.includes(layout)) return labPoster(layout);
  if (isPackage(layout)) return vitaPoster(layout);
  const i = layout >= 21 ? layout - 14 : layout - 13;
  if (i < 0 || i > 9 || layout === 20) return [];
  const ink = [2, 4, 6, 9].includes(i) ? "#eef3ff" : "#090c0d";
  const bottom = i === 0 ? "#cbff16" : i >= 3 && i <= 6 ? "#f5f4e3" : ink;
  const accent = i === 2 ? "#ff4023" : ink;
  const label = (text, x, y, size, color = ink, font = "mono") => ({
    ...makeLayer("text", color, size, x, y),
    text,
    font,
  });
  return [
    makeLayer("mark", ink, 5, 0.052, 0.065),
    label("PRISMATIC   /   FIELD   STUDIES", 0.199, 0.065, 1.14),
    label(
      [
        "AERIAL",
        "AXIOM",
        "PHASE",
        "DRIFT",
        "UESC",
        "VAULT",
        "AURORA",
        "OPTIC",
        "INDEX",
        "PULSE",
      ][i],
      0.167,
      0.205,
      10.6,
      ink,
      "heavy",
    ),
    label(
      [
        "01    /    RELAY STATION",
        "02    /    CERAMIC CORE",
        "03    /    THERMAL MAP",
        "04    /    LOW TRANSIT",
        "05    /    ORBITAL SURVEY",
        "06    /    SECTOR ZERO",
        "07    /    POLAR LIGHT",
        "08    /    FIELD OPTICS",
        "09    /    DATA ARCHIVE",
        "10    /    AUDIO SENSOR",
      ][i],
      0.121,
      0.276,
      1.35,
    ),
    makeLayer("stripe", accent, 11, 0.88, 0.064),
    makeLayer("plus", ink, 2.1, 0.96, 0.064),
    makeLayer("plus", ink, 2.1, 0.04, 0.48),
    makeLayer("ticks", ink, 20, 0.94, 0.48),
    makeLayer("bars", bottom, 15, 0.111, 0.91),
    label(
      "P R S   —   " + String(i + 1).padStart(2, "0") + "    //    26",
      0.112,
      0.955,
      1.14,
      bottom,
    ),
    label("N  58°  37′   +   E  14°  09′", 0.842, 0.93, 1.15, bottom),
    makeLayer("plus", bottom, 2.1, 0.96, 0.93),
  ].map((l) => ({ ...l, scope: layout, originalSize: l.size }));
}

// All primitives use a 100-unit local width. Bounds also drive picking.
function drawSymbol(c, kind) {
  const rect = (x, y, w, h) => c.fillRect(x, y, w, h);
  const height =
    { line: 5, bars: 35, stripe: 22, box: 60, arrow: 62 }[kind] || 100;
  if (kind === "box" || kind === "line") rect(-50, -height / 2, 100, height);
  if (kind === "disc" || kind === "ring" || kind === "aim") {
    c.beginPath();
    c.arc(
      0,
      0,
      kind === "aim" ? 34 : kind === "ring" ? 46 : 50,
      0,
      Math.PI * 2,
    );
    c.lineWidth = kind === "aim" ? 2 : 8;
    if (kind === "disc") c.fill();
    else c.stroke();
  }
  if (kind === "plus" || kind === "aim") {
    const w = kind === "aim" ? 2 : 22;
    rect(-50, -w / 2, 100, w);
    rect(-w / 2, -50, w, 100);
  }
  if (kind === "bars") {
    for (let x = -50, j = 1; x < 49; j++) {
      const n = 1 + ((j * j * 17) % 7) * 0.53;
      rect(x, -17, n, 34);
      x += n + 1 + (j % 3);
    }
  }
  if (kind === "grid") {
    for (let x = -50; x <= 50; x += 10)
      for (let y = -50; y <= 50; y += 10) rect(x - 1, y - 1, 2, 2);
  }
  if (kind === "ticks") {
    for (let j = 0; j <= 50; j++) {
      const w = j % 10 === 0 ? 10 : j % 5 === 0 ? 6 : 3;
      rect(5 - w, j * 2 - 50, w, 0.7);
    }
    return [12, 100];
  }
  if (kind === "arrow" || kind === "stripe" || kind === "mark") {
    const poly = (...points) => {
      c.beginPath();
      for (const [x, y] of points) c.lineTo(x, y);
      c.fill();
    };
    if (kind === "arrow") {
      rect(-50, -7, 84, 14);
      poly([3, -31], [23, -31], [50, 0], [23, 31], [3, 31], [30, 0]);
    } else if (kind === "mark") {
      for (let j = 0; j < 3; j++) {
        poly([-48, -6], [-19, -48], [46, -48], [28, -20], [-5, -20], [-14, -6]);
        c.rotate((Math.PI * 2) / 3);
      }
    } else {
      for (let x = -50; x < 36; x += 11)
        poly([x, 11], [x + 10, -11], [x + 16, -11], [x + 6, 11]);
    }
  }
  return [100, height];
}

// Match the equipment to its markings. Use a private, repeatable random
// sequence so redraws, PNG export and standalone playback agree exactly.
function drawMarkings(c,w,h,s) {
  if(!s.markings || !s.markOpacity) return;
  let seed=(s.markSeed*2654435761 + s.layout*2129)>>>0;
  function roll(n) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return Math.floor((seed/4294967296)*n);
  }
  const pick=a=>a[roll(a.length)];
  const pad=(n,d=2)=>String(n).padStart(d,"0");
  const [id,title,warning,reading]=([
    ["RX","DROPOUT","LINK LOST","PACKET LOSS"],
    ["GT","UNDERTOW","GATE OPEN","ECHO DELAY"],
    ["ID","DECOY","FALSE ID","DUPLICATE"],
    ["SP","BLOOM","BIOHAZARD","SPORE COUNT"],
    ["K7","POLE","STAND CLEAR","THRUST"],
    ["UT","INVERSE","NO ENTRY","ALTITUDE"],
    ["CR","MOULT","SEAL BROKEN","CORE TEMP"],
    ["HG","MERCURY","TOXIC","DENSITY"],
    ["WX","UPDRAFT","WHITEOUT","WIND SPEED"],
    ["HX","HELIX","KEEP CLEAR","ROTOR RATE"],
    ["LD","DESCENT","NO VISUAL","CLEARANCE"],
    ["XR","X-RAY","EXPOSURE","SCAN DEPTH"],
    ["IR","OPTIC","TRACKING","PUPIL LOCK"],
    ["MX","REWIND","DO NOT ERASE","TAPE SPEED"],
    ["AC","NODES","HIGH SPL","FREQUENCY"],
    ["VT","SUSPEND","CONTAMINATED","FLUID LEVEL"],
  ])[s.layout-31] || ["PR","PRISMATIC","RESTRICTED","SIGNAL"];
  const style=s.markStyle || 1+roll(4);
  const number=pad(roll(99)+1), lot=pad(roll(100000),5);
  const sector=pick(["A","B","C","D","E","F","X","V"]);
  const serial=id+"-"+sector+number+" / "+lot;
  const accent=pick(["#d5ff19","#ff5427","#57ffcd","#fcff4c","#ff6c38"]);
  const white="#f2f4e9", black="#0b0d12";
  const tint=s.monochrome ? "#cccccc" : accent;
  const unit=Math.min(Math.min(w,h)/1000*s.markSize/100*(w<h?1.38:1),w/660,h/590);
  const width=224, height=76;
  const margin=Math.min(w,h)*.044;
  const start=roll(4);
  const corners=[start,start^3,start^1,start^2];
  const rect=(x,y,w,h,ink=white)=>{
    c.fillStyle=ink;
    c.fillRect(x,y,w,h);
  };
  function text(str,x,y,px,ink=white,bold=false,max=width-x){
    c.fillStyle=ink;
    c.font=bold?'900 '+px+'px "Arial Black",Arial,sans-serif':'bold '+px+'px Consolas,monospace';
    c.fillText(str,x,y,max);
  }
  function barcode(x,y,w,h,ink){
    for(let i=0;i<w-1;){
      const size=1+roll(4);
      rect(x+i,y,Math.min(w-i,size),h,ink);
      i+=size+1+roll(3);
    }
  }
  function chevrons(x,y,n,ink){
    c.save();
    c.translate(x+5,y);
    c.transform(1,0,-.44,1,0,0);
    for(let i=0;i<n;i++)rect(i*9,0,5,11,ink);
    c.restore();
  }
  function emblem() {
    c.save();
    rect(0,0,42,42,tint);
    c.translate(21,21);
    c.fillStyle=black;
    if(style===2){
      c.beginPath(); c.moveTo(0,-16); c.lineTo(17,13); c.lineTo(-17,13); c.fill();
      rect(-1.7,-6,3.4,9,tint); rect(-1.7,6,3.4,3.4,tint);
    }else if(style===3){
      for(let i=-3;i<=3;i++){
        const d=i===0?15:3+roll(10);
        rect(4*i-1.3,-d,2.6,2*d,black);
      }
    }else if(style===1){
      for(let i=0;i<3;i++){
        c.rotate(Math.PI*2/3);
        rect(-3,-16,9,13,black);
      }
    }else{
      rect(-13,-12,26,24,black);
      for(let i=0;i<3;i++)rect(-10+i*7,-8,3,16,tint);
    }
    c.restore();
  }
  c.save();
  c.textBaseline="alphabetic";
  c.textAlign="left";
  c.globalAlpha=s.markOpacity/100;
  c.shadowColor="rgba(0,0,0,.68)";
  c.shadowBlur=2*unit;
  c.shadowOffsetY=unit;
  for(let i=0;i<s.markCount;i++){
    const side=corners[i];
    c.save();
    c.translate(side&1?w-margin-width*unit:margin,side&2?h-margin-height*unit:margin);
    c.scale(unit,unit);
    if(i===0){
      const top=[null,"FIELD EQUIPMENT", "HAZARD   /   "+sector+number, "TELEMETRY   "+id, "FREIGHT  /  "+sector];
      const name=[null,title,warning,reading,id+"–"+number+"."+sector];
      emblem();
      text(top[style],52,10,13,white);
      text(name[style],50,41,30,white,true,174);
      rect(0,52,width,1.6);
      text(serial,0,71,15);
      chevrons(width-45,60,5,tint);
    }else if(i===1){
      const kind=style===4 ? 0 : style===3 ? 2 : roll(3);
      if(kind===0){
        barcode(33,8,157,31,white);
        rect(0,8,22,31,tint);
        rect(201,8,23,31,tint);
        text("LOT   "+lot+"   /   "+id+number,0,61,16);
      }else if(kind===1){
        rect(0,9,86,46,tint);
        c.shadowColor="transparent";
        text(number,7,48,44,black,true,71);
        c.shadowColor="#000a";
        text("SECTOR  "+sector,97,23,16);
        text("TAU CETI  IV",97,44,14);
        chevrons(97,54,10,white);
      }else{
        text("CH  "+number+"    /    "+id,0,15,16);
        for(let j=0;j<44;j++){
          const amp=roll(28)+5;
          rect(j*5,54-amp,3.2,amp,j>32?tint:white);
        }
        text(pick(["RELAY","ARRAY","PORT","LINK"])+"    "+sector+"."+lot,0,73,14);
      }
    }else if(i===2){
      text("TC.IV  /  "+sector+number,0,24,17,white,true);
      text(pick(["REMOTE ONLY","OFF GRID","NO RETURN","UNVERIFIED"]),0,47,15,tint);
      for(let j=0;j<42;j++) rect(j*5,56,1.6,j%5===0?15:6);
    }else{
      chevrons(0,3,8,tint);
      text("R"+number+"   "+lot+"  "+id,0,37,17);
      text("FIELD TEST   "+sector+" / "+pad(roll(9)+1),0,59,15);
    }
    c.restore();
  }
  c.restore();
}

function createGraphics(canvas, wallpaper, fixedLayers, currentState=()=>state) {
  const storage = "prismatic-graphics-v1";
  const initial = () => fixedLayers ??
    [13, 14, 15, 16, 17, 18, 19, 21, 22, 23, ...vitaLayouts, ...labLayouts].flatMap(poster);
  let layers = initial(),
    selected = null,
    editing = false,
    preview = false,
    painting = false;
  let drag = null,
    handle = null,
    hits = [],
    lastLayout = -1,
    draft = null;
  const pen = makeLayer("stroke", "#ff4121", 1.5);
  const history = [],
    future = [];
  const belongs = (l,id) => (l.scope == null || l.scope === id) && (l.only == null || l.only === id);
  const visible = l => !l.hidden && belongs(l,sceneId(currentState()));
  const hasLabels = () =>
    layers.some((l) => l.scope === sceneId(state) && !l.hidden);
  const serialize = () => JSON.stringify(layers);
  const active = () => (painting ? pen : selected);
  const clamp = (v) => Math.min(1, Math.max(0, v));

  function load(value, migrate = false) {
    try {
      const parsed = JSON.parse(value);
      if (
        !Array.isArray(parsed) ||
        !parsed.every(
          (l) =>
            l &&
            Object.hasOwn(layerNames, l.kind) &&
            [l.size, l.x, l.y, l.angle, l.opacity, l.stretch].every(
              Number.isFinite,
            ) &&
            l.size > 0 &&
            l.stretch > 0 &&
            /^#[a-f0-9]{6}$/i.test(l.color) &&
            (l.kind !== "text" ||
              (typeof l.text === "string" && Object.hasOwn(fonts, l.font))) &&
            (l.kind !== "stroke" ||
              (Array.isArray(l.points) &&
                l.points.length >= 2 &&
                l.points.length % 2 === 0 &&
                l.points.every(Number.isFinite) &&
                Number.isFinite(l.w) &&
                Number.isFinite(l.h))),
        )
      )
        throw Error();
      layers = parsed;
      if (migrate && layers.length && !layers.some(l => isPackage(l.scope))) {
        layers = [...vitaLayouts.flatMap(poster), ...layers];
      }
      if (migrate && layers.length && !layers.some((l) => l.scope >= 16 && l.scope <= 19)) {
        layers = [...[16, 17, 18, 19].flatMap(poster), ...layers];
      }
    } catch {
      layers = initial();
    }
    selected = null;
  }
  if (!wallpaper) {
    try {
      const current = localStorage.getItem("prismatic-graphics-v5");
      const v4 = localStorage.getItem("prismatic-graphics-v4");
      const v3 = localStorage.getItem("prismatic-graphics-v3");
      const previous = localStorage.getItem("prismatic-graphics-v2");
      load(
        current ?? v4 ?? v3 ?? previous ?? localStorage.getItem(storage),
        current === null,
      );
      if (!current && layers.length && !layers.some(l => labLayouts.includes(l.scope)))
        layers = [...labLayouts.flatMap(poster), ...layers];
      if (!current && layers.length && !layers.some((l) => l.scope === 21))
        layers = [...[21, 22, 23].flatMap(poster), ...layers];
    } catch {}
  }

  let shortcuts = [];
  const hostControls = widgetProperties();
  function applyWidgets(properties) {
    for (const [key, prop] of Object.entries(hostControls)) {
      if (properties[key] != null) prop.value = properties[key].value;
    }
    const value = key => hostControls[key].value;
    const mode = Number(value("liveclock"));
    const x = value("livex") / 100, y = value("livey") / 100;
    const size = value("livesize") / 100;
    const color = wallpaperSettings({c1:hostControls.livecolor}).c1 || "#ffffff";
    shortcuts = [];
    let offset = 0;
    function add(kind, width, text, font) {
      shortcuts.push({...makeLayer(kind, color, size * width, x, y), text, font, offset});
    }
    if (mode === 3) {
      add("dial", 20);
      offset = .14;
    } else if (mode) {
      add("text", mode === 1 ? 10 : 6, mode === 1 ? "{TIME}" : "{SECONDS}", "heavy");
      offset = .087;
    }
    if (value("livedate")) {
      add("text", 2.4, "{DATE}", "mono");
      offset += .073;
    }
    if (value("liveaudio")) add("spectrum", 26);
  }

  const levels = new Float32Array(32);
  // Wallpaper Engine accepts one listener. Share it between the optional
  // spectrum widget and scene motion, even when both are visible.
  let spectrumMotion;
  function listen(){
    if(!listening && typeof window.wallpaperRegisterAudioListener==="function"){
      listening=true;
      window.wallpaperRegisterAudioListener(receiveAudio);
    }
  }
  let liveInterval = 0, lastLive = -1, listening = false, audioVisible = false;
  function receiveAudio(samples) {
    if (paused || samples?.length!==128) return;
    if(spectrumMotion && currentState().animate)spectrumMotion.receive(samples);
    if (!audioVisible) return;
    for (let i = 0; i < levels.length; i++) {
      const k = i * 2;
      const amp = (samples[k] + samples[k + 1] + samples[64 + k] + samples[65 + k]) / 4;
      levels[i] = Math.max(levels[i] * .83, Math.min(1, Math.sqrt(Math.max(0, amp))));
    }
  }
  function tick() {
    if (!liveInterval) return;
    const stamp = Math.floor(Date.now() / liveInterval);
    if (stamp === lastLive) return;
    lastLive = stamp;
    redraw();
  }

  function draw(c, w, h, interactive = false) {
    const state=currentState();
    const now = new Date();
    const demo = !wallpaper && typeof window.wallpaperRegisterAudioListener !== "function";
    let interval = Infinity;
    let spectrum = false;
    const unit = Math.min(w, h) / 100;
    if (interactive) {
      hits = [];
      handle = null;
    }
    drawMarkings(c,w,h,state);
    for (const l of shortcuts.length ? layers.concat(shortcuts) : layers) {
      if (!visible(l)) continue;
      c.save();
      c.translate(l.x * w, l.y * h + (l.offset || 0) * unit * hostControls.livesize.value);
      c.rotate((l.angle * Math.PI) / 180);
      const scale = (unit * l.size) / 100;
      c.scale((scale * l.stretch) / 100, scale);
      c.globalAlpha = l.opacity / 100;
      const [r, g, b] = rgb(l.color);
      const gray = Math.round(255 * (0.2126 * r + 0.7152 * g + 0.0722 * b));
      c.fillStyle = c.strokeStyle =
        state.monochrome && l.scope
          ? "rgb(" + gray + "," + gray + "," + gray + ")"
          : l.color;
      let bounds;
      if (l.kind === "text") {
        const vita = isPackage(l.scope);
        if (vita) c.textRendering = "geometricPrecision";
        c.font = fonts[l.font];
        c.textAlign = "center";
        c.textBaseline = "middle";
        const dynamic = /\{(TIME|DATE|SECONDS)\}/.test(l.text);
        if (dynamic) interval = Math.min(interval, l.text.includes("{SECONDS}") ? 1000 : 60000);
        if (dynamic && l.scope == null) {
          c.shadowBlur = 3 * unit / 6;
          c.shadowColor = gray > 127 ? "#0009" : "#fff8";
        }
        const lines = (dynamic ? liveCaption(l.text, now) : l.text).split("\n");
        const width = Math.max(40, ...lines.map((s) => c.measureText(s).width));
        // Keep lettering inside a portrait canvas without distorting glyphs.
        const fit = l.scope
          ? Math.min(
              1,
              ((l.font === "heavy" ? 0.26 : 0.18) * w) /
                ((unit * (l.originalSize || l.size) * width) / 100),
            )
          : 1;
        // Keep small batch codes legible on existing posters as well.
        const boost = vita && l.font === "mono" && l.originalSize < 1.6 ? 1.17 : 1;
        const textScale = Math.max(0.12, fit < 1 ? fit : boost);
        c.scale(textScale, textScale);
        lines.forEach((s, i) =>
          c.fillText(s, 0, (i - (lines.length - 1) / 2) * 110),
        );
        bounds = [width, lines.length * 110];
      } else if (Object.hasOwn(widgetNames, l.kind)) {
        spectrum ||= l.kind === "spectrum";
        interval = Math.min(interval, l.kind === "dial" ? 1000 : 60000);
        bounds = drawWidget(c, l.kind, now, levels, demo);
      } else if (l.kind === "stroke") {
        c.lineCap = c.lineJoin = "round";
        c.lineWidth = 100;
        c.beginPath();
        const pts = l.points;
        for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
        if (pts.length === 2) c.lineTo(pts[0] + 0.01, pts[1]);
        c.stroke();
        bounds = [l.w + 100, l.h + 100];
      } else bounds = drawSymbol(c, l.kind);
      if (interactive && editing && !preview) {
        const m = c.getTransform(),
          pad = (4 * devicePixelRatio) / Math.hypot(m.a, m.b);
        const x = bounds[0] / 2 + pad,
          y = bounds[1] / 2 + pad;
        hits.push({ l, x, y, inverse: m.inverse() });
        if (l === selected && !painting) {
          c.globalAlpha = 1;
          c.lineWidth = pad * 0.65;
          c.strokeStyle = "#14131f";
          c.strokeRect(-x, -y, x * 2, y * 2);
          c.lineWidth = pad * 0.32;
          c.strokeStyle = "#fff";
          c.setLineDash([pad * 1.6, pad]);
          c.strokeRect(-x, -y, x * 2, y * 2);
          handle = m.transformPoint({ x, y });
          c.resetTransform();
          c.setLineDash([]);
          c.fillStyle = "#c1b5ff";
          c.strokeStyle = "#181623";
          c.lineWidth = 1.5 * devicePixelRatio;
          c.beginPath();
          c.arc(handle.x, handle.y, 6 * devicePixelRatio, 0, Math.PI * 2);
          c.fill();
          c.stroke();
        }
      }
      c.restore();
    }
    if (interactive) {
      audioVisible = spectrum;
      if(spectrum)listen();
      liveInterval = spectrum ? 1000 / Math.min(30, hostFPS, state.fps) : Number.isFinite(interval) ? interval : 0;
    }
  }

  function redraw() {
    const w = Math.max(1, Math.round(canvas.clientWidth * devicePixelRatio));
    const h = Math.max(1, Math.round(canvas.clientHeight * devicePixelRatio));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const c = canvas.getContext("2d");
    c.clearRect(0, 0, w, h);
    draw(c, w, h, true);
  }
  function composite(source) {
    if (!currentState().markings && !shortcuts.length && !layers.some(visible)) return source;
    const out = document.createElement("canvas");
    out.width = source.width;
    out.height = source.height;
    const c = out.getContext("2d");
    c.drawImage(source, 0, 0);
    draw(c, out.width, out.height);
    return out;
  }

  const controls = {
    size: ["Размер", 0.1, 100],
    stretch: ["Ширина", 10, 400],
    angle: ["Поворот", -180, 180],
    opacity: ["Непрозрачность", 0, 100],
    x: ["Позиция X", 0, 100],
    y: ["Позиция Y", 0, 100],
  };
  function refresh() {
    const state=currentState();
    if (lastLayout !== sceneId(state)) {
      lastLayout = sceneId(state);
      if (selected && !visible(selected)) selected = null;
    }
    redraw();
    if (!editing) return;
    const l = active(),
      list = $("layerList");
    list.replaceChildren(new Option("Выбрать слой", ""));
    layers.forEach((item, i) => {
      if (!visible(item)) return;
      const title =
        item.kind === "text" ? item.text.slice(0, 40) : layerNames[item.kind];
      list.add(new Option((item.scope ? "◇  " : "") + title, i), 1);
    });
    list.value = selected && !painting ? String(layers.indexOf(selected)) : "";
    $("layerProps").hidden = !l;
    $("typeProps").hidden = l?.kind !== "text";
    $("layerActions").hidden = painting;
    $("posterControls").hidden =
      sceneId(state) < 13 || sceneId(state) === 20 || sceneId(state) === 27 || isAnomaly(state.layout) || isStudy(state.layout);
    $("toggleLabels").textContent = hasLabels()
      ? "Скрыть разметку"
      : "Показать разметку";
    $("backLayer").disabled = !history.length;
    $("redoLayer").disabled = !future.length;
    $("paint").setAttribute("aria-pressed", painting);
    $("moveLayer").setAttribute("aria-pressed", !painting);
    canvas.style.cursor = painting ? "crosshair" : "default";
    $("layerHint").textContent = painting
      ? "Рисуйте по холсту. Каждый мазок станет слоем."
      : selected
        ? "Тяните за угол для поворота и масштаба."
        : "Перетаскивайте объекты на холсте. ◇ — разметка пресета.";
    if (!l) return;
    $("localLayerRow").hidden = painting || l.scope != null;
    $("localLayer").checked = l.only != null;
    if (l.kind === "spectrum") $("layerHint").textContent =
      "В браузере показан пример. В Wallpaper Engine полосы реагируют на системный звук.";
    if (l.kind === "text" && /\{(TIME|DATE|SECONDS)\}/.test(l.text)) $("layerHint").textContent =
      "Добавляйте подписи к {TIME}, {SECONDS} и {DATE}. В PNG сохраняется текущий момент.";
    $("ink").value = l.color;
    if (l.kind === "text") {
      $("caption").value = l.text;
      $("typeface").value = l.font;
    }
    for (const k in controls) {
      const id = "layer" + k;
      $(id).parentNode.hidden = painting && !["size", "opacity"].includes(k);
      syncSlider(id, k === "x" || k === "y" ? Math.round(l[k] * 100) : l[k]);
    }
    const items = layers.filter(visible);
    $("lower").disabled = items[0] === l;
    $("raise").disabled = items.at(-1) === l;
  }

  function save() {
    try {
      localStorage.setItem("prismatic-graphics-v5", serialize());
    } catch {
      notify("Память браузера заполнена. Сохраните результат в PNG.");
    }
  }
  function checkpoint() {
    history.push(serialize());
    if (history.length > 35) history.shift();
    future.length = 0;
  }
  function undo(from, to) {
    if (!from.length) return;
    to.push(serialize());
    load(from.pop());
    painting = false;
    save();
    refresh();
  }
  function choose(l) {
    selected = l;
    painting = false;
    refresh();
  }
  function change(fn) {
    checkpoint();
    fn();
    save();
    refresh();
  }
  function insert(l) {
    change(() => {
      layers.push(l);
      selected = l;
      painting = false;
    });
  }
  function reorder(step) {
    const i = layers.indexOf(selected);
    let j = i + step;
    while (layers[j] && !visible(layers[j])) j += step;
    if (layers[j])
      change(() => {
        [layers[i], layers[j]] = [layers[j], layers[i]];
      });
  }
  function remove() {
    if (!selected || painting) return;
    change(() => {
      layers.splice(layers.indexOf(selected), 1);
      selected = null;
    });
  }
  function bindInput(input, fn) {
    let before = null;
    input.addEventListener("input", () => {
      if (!active()) return;
      if (!painting && before !== active()) {
        checkpoint();
        before = active();
        $("backLayer").disabled = false;
        $("redoLayer").disabled = true;
      }
      fn(active());
      redraw();
      if (!painting) save();
    });
    input.addEventListener("change", () => {
      before = null;
      refresh();
    });
  }

  function nearHandle(e) {
    return (
      handle &&
      Math.hypot(
        e.clientX * devicePixelRatio - handle.x,
        e.clientY * devicePixelRatio - handle.y,
      ) <
        14 * devicePixelRatio
    );
  }
  function setup() {
    $("addWidget").onclick = () => {
      const kind = $("widgetType").value;
      const tokens = {time:"{TIME}", seconds:"{SECONDS}", date:"{DATE}"};
      const color = rgb(state.bg).reduce((a,b) => a+b) > 1.65 ? "#141522" : "#fafaff";
      const token = tokens[kind];
      const size = {time:10, seconds:7, date:3, day:26, dial:22, spectrum:30}[kind];
      const y = {time:.39, seconds:.39, date:.48, day:.58, dial:.71, spectrum:.65}[kind];
      const l = makeLayer(token ? "text" : kind, color, size, .18, y);
      if (token) Object.assign(l, {text:token, font:kind === "time" ? "heavy" : "mono"});
      insert(l);
    };
    $("localLayer").onchange = e => {
      if (!selected || selected.scope != null) return;
      change(() => {
        if (e.target.checked) selected.only = sceneId(state);
        else delete selected.only;
      });
    };
    $("addText").onclick = () => {
      insert({
        ...makeLayer("text", pen.color, 8, 0.4, 0.36),
        text: "ТЕКСТ",
        font: "heavy",
      });
      $("caption").focus();
      $("caption").select();
    };
    $("paint").onclick = () => {
      painting = true;
      selected = null;
      refresh();
    };
    $("moveLayer").onclick = () =>
      choose(
        painting && layers.at(-1)?.kind === "stroke" ? layers.at(-1) : selected,
      );
    $("layerList").onchange = (e) => choose(layers[e.target.value] ?? null);
    $("dropLayer").onclick = remove;
    $("copyLayer").onclick = () => {
      const l = structuredClone(selected);
      delete l.scope;
      l.x = clamp(l.x + 0.03);
      l.y = clamp(l.y + 0.03);
      insert(l);
    };
    $("lower").onclick = () => reorder(-1);
    $("raise").onclick = () => reorder(1);
    $("backLayer").onclick = () => undo(history, future);
    $("redoLayer").onclick = () => undo(future, history);
    $("toggleLabels").onclick = () =>
      change(() => {
        const hide = hasLabels();
        for (const l of layers) if (l.scope === sceneId(state)) l.hidden = hide;
        if (selected?.scope) selected = null;
      });
    $("restoreLabels").onclick = () =>
      change(() => {
        layers = [
          ...poster(sceneId(state)),
          ...layers.filter((l) => l.scope !== sceneId(state)),
        ];
        selected = null;
      });
    for (const [kind, name] of Object.entries(symbols)) {
      const b = document.createElement("button"),
        icon = document.createElement("canvas");
      b.title = name;
      b.setAttribute("aria-label", name);
      b.className = "button";
      icon.width = 100;
      icon.height = 100;
      const c = icon.getContext("2d");
      c.translate(50, 50);
      c.scale(0.75, 0.75);
      c.fillStyle = c.strokeStyle = "#dddbea";
      drawSymbol(c, kind);
      b.append(icon);
      $("symbols").append(b);
      b.onclick = () => insert(makeLayer(kind, pen.color, 16, 0.4, 0.34));
    }
    for (const color of [
      "#090b0f",
      "#ffffff",
      "#c2ff09",
      "#ff4121",
      "#134fff",
      "#00e8d2",
      "#ff63be",
    ]) {
      const b = document.createElement("button");
      b.style.background = color;
      b.title = color;
      b.setAttribute("aria-label", color);
      b.onclick = () => {
        pen.color = color;
        if (!painting)
          change(() => {
            selected.color = color;
          });
        else refresh();
      };
      $("inks").append(b);
    }
    bindInput($("ink"), (l) => {
      pen.color = l.color = $("ink").value;
    });
    bindInput($("caption"), (l) => {
      l.text = $("caption").value;
    });
    bindInput($("typeface"), (l) => {
      l.font = $("typeface").value;
    });
    for (const [k, range] of Object.entries(controls)) {
      const id = "layer" + k;
      addSlider($("layerSliders"), id, range, 10, () => {});
      const input = $(id);
      if (k === "size") input.step = 0.1;
      bindInput(input, (l) => {
        l[k] = Number(input.value) / (k === "x" || k === "y" ? 100 : 1);
      });
    }
    window.addEventListener("keydown", (e) => {
      if (!editing || drag || e.target.tagName === "TEXTAREA") return;
      if ((e.ctrlKey || e.metaKey) && e.code === "KeyZ") {
        e.preventDefault();
        if (e.shiftKey) undo(future, history);
        else undo(history, future);
      }
      if (e.key === "Delete") remove();
    });
    canvas.onpointerdown = (e) => {
      if (drag || e.button !== 0) return;
      const x = e.clientX / canvas.clientWidth,
        y = e.clientY / canvas.clientHeight;
      const resize = nearHandle(e);
      if (painting) {
        checkpoint();
        draft = { ...pen, x, y, points: [0, 0], w: 0, h: 0 };
        layers.push(draft);
      } else if (!resize) {
        const hit = hits
          .slice()
          .reverse()
          .find((h) => {
            const p = h.inverse.transformPoint({
              x: x * canvas.width,
              y: y * canvas.height,
            });
            return Math.abs(p.x) < h.x && Math.abs(p.y) < h.y;
          });
        choose(hit?.l ?? null);
        if (!selected) return;
      }
      const l = draft || selected;
      drag = {
        id: e.pointerId,
        x,
        y,
        ox: l.x,
        oy: l.y,
        l,
        changed: false,
        resize,
        size: l.size,
        angle: l.angle,
      };
      canvas.setPointerCapture(e.pointerId);
      redraw();
    };
    canvas.onpointermove = (e) => {
      if (!drag) {
        canvas.style.cursor = painting
          ? "crosshair"
          : nearHandle(e)
            ? "nwse-resize"
            : "default";
        if (painting) {
          const d =
            (pen.size * Math.min(canvas.clientWidth, canvas.clientHeight)) /
            100;
          $("brushCursor").style.cssText =
            "display:block;width:" +
            d +
            "px;height:" +
            d +
            "px;left:" +
            e.clientX +
            "px;top:" +
            e.clientY +
            "px;background:" +
            pen.color +
            "55";
        }
        return;
      }
      if (drag.id !== e.pointerId) return;
      $("brushCursor").style.display = "none";
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      const dx = e.clientX / w - drag.x,
        dy = e.clientY / h - drag.y;
      if (draft) {
        const scale = (Math.min(w, h) * draft.size) / 10000;
        draft.points.push((dx * w) / scale, (dy * h) / scale);
      } else {
        if (!drag.changed) checkpoint();
        if (drag.resize) {
          const a = (drag.x - drag.ox) * w,
            b = (drag.y - drag.oy) * h;
          const u = a + dx * w,
            v = b + dy * h;
          const ratio = Math.hypot(u, v) / Math.max(1, Math.hypot(a, b));
          drag.l.size = Math.max(
            0.1,
            Math.min(100, Math.round(drag.size * ratio * 10) / 10),
          );
          const turn = ((Math.atan2(v, u) - Math.atan2(b, a)) * 180) / Math.PI;
          drag.l.angle = Math.round(((drag.angle + turn + 540) % 360) - 180);
        } else {
          drag.l.x = clamp(drag.ox + dx);
          drag.l.y = clamp(drag.oy + dy);
        }
      }
      drag.changed = true;
      redraw();
    };
    canvas.onpointerleave = () => {
      $("brushCursor").style.display = "none";
    };
    canvas.onlostpointercapture = (e) => {
      if (drag?.id !== e.pointerId) return;
      if (draft) {
        // Recenter freehand strokes so rotation and resizing use their center.
        const pts = draft.points,
          w = canvas.clientWidth,
          h = canvas.clientHeight;
        for (let axis = 0; axis < 2; axis++) {
          let low = 0,
            high = 0;
          for (let j = axis; j < pts.length; j += 2) {
            low = Math.min(low, pts[j]);
            high = Math.max(high, pts[j]);
          }
          const mid = (low + high) / 2;
          draft[axis ? "h" : "w"] = high - low;
          draft[axis ? "y" : "x"] +=
            (mid * Math.min(w, h) * draft.size) / 10000 / (axis ? h : w);
          for (let j = axis; j < pts.length; j += 2)
            pts[j] = Math.round(pts[j] - mid);
        }
      }
      drag = draft = null;
      save();
      refresh();
    };
  }
  if (!wallpaper) setup();
  return {
    refresh,
    tick,
    applyWidgets,
    setSpectrumMotion(value){spectrumMotion=value;listen();},
    serialize,
    sceneLayers: () => layers.filter(visible),
    serializeScene: () => JSON.stringify(layers.filter(l=>belongs(l,sceneId(state)))),
    restore(saved,id) {
      checkpoint();
      const others=layers.filter(l=>!belongs(l,id));
      load(saved);
      layers=[...others,...layers.filter(l=>belongs(l,id))];
      painting = false;
      save();
      refresh();
    },
    load,
    composite,
    reset() {
      change(() => {
        layers = initial();
        selected = null;
        painting = false;
      });
    },
    edit(value) {
      $("brushCursor").style.display = "none";
      editing = value;
      canvas.style.pointerEvents = value ? "auto" : "none";
      refresh();
    },
    preview(value) {
      preview = value;
      redraw();
    },
  };
}
