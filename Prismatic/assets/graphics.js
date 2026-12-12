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
const layerNames = { ...symbols, text: "Текст", stroke: "Мазок" };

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

function poster(layout) {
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

function createGraphics(canvas, wallpaper) {
  const storage = "prismatic-graphics-v1";
  const initial = () =>
    [13, 14, 15, 16, 17, 18, 19, 21, 22, 23, ...vitaLayouts].flatMap(poster);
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
  const visible = (l) => !l.scope || (l.scope === state.layout && !l.hidden);
  const hasLabels = () =>
    layers.some((l) => l.scope === state.layout && !l.hidden);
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
      const current = localStorage.getItem("prismatic-graphics-v4");
      const v3 = localStorage.getItem("prismatic-graphics-v3");
      const previous = localStorage.getItem("prismatic-graphics-v2");
      load(
        current ?? v3 ?? previous ?? localStorage.getItem(storage),
        current === null,
      );
      if (!current && layers.length && !layers.some((l) => l.scope === 21))
        layers = [...[21, 22, 23].flatMap(poster), ...layers];
    } catch {}
  }

  function draw(c, w, h, interactive = false) {
    const unit = Math.min(w, h) / 100;
    if (interactive) {
      hits = [];
      handle = null;
    }
    for (const l of layers) {
      if (!visible(l)) continue;
      c.save();
      c.translate(l.x * w, l.y * h);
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
        const lines = l.text.split("\n");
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
    if (!layers.some(visible)) return source;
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
    if (lastLayout !== state.layout) {
      lastLayout = state.layout;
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
      state.layout < 13 || state.layout === 20 || state.layout === 27;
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
      localStorage.setItem("prismatic-graphics-v4", serialize());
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
        for (const l of layers) if (l.scope === state.layout) l.hidden = hide;
        if (selected?.scope) selected = null;
      });
    $("restoreLabels").onclick = () =>
      change(() => {
        layers = [
          ...poster(state.layout),
          ...layers.filter((l) => l.scope !== state.layout),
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
    serialize,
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
