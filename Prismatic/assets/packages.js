"use strict";

// Wrap artwork around the perimeter of each container. The seam falls on
// the back. Scale the print master independently along both axes.
function packLabel(type, s, limit) {
  const sheet = document.createElement("canvas");
  sheet.width = Math.min(type === "light" || type === "dark" ? 2048 : 4096, limit);
  sheet.height = Math.min(2048, limit);
  const c = sheet.getContext("2d");
  c.scale(sheet.width / 1024, sheet.height / 1024);
  const ink = s.c1,
    fruit = s.c2,
    milk = s.c3,
    acid = s.c4;
  const block = (x, y, w, h, color) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  const text = (value, x, y, size, color, weight = 800, family = "Arial") => {
    c.fillStyle = color;
    c.font = weight + " " + size + "px " + family;
    c.fillText(value, x, y);
  };
  function barcode(x, y, w, h, color) {
    for (let i = 0; i < 60; i++) {
      if ((i * 37) % 23 < 12)
        block(x + (i * w) / 60, y, w / 60 + 0.2, h, color);
    }
  }
  function glyph(x, y, scale, color) {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.moveTo(i * 22, 0);
      c.lineTo(i * 22 + 16, 0);
      c.lineTo(i * 22 + 36, 39);
      c.lineTo(i * 22 + 20, 39);
      c.fillStyle = color;
      c.fill();
    }
    block(72, 0, 15, 14, color);
    c.restore();
  }
  function lines(x, y, width, count, color) {
    for (let i = 0; i < count; i++)
      block(
        x,
        y + i * 9,
        width * (0.67 + 0.33 * Math.abs(Math.cos(i * 31))),
        3,
        color,
      );
  }
  function title(str, x, y, w, h, color) {
    c.save();
    c.font = '900 200px "Arial Black", Arial';
    const m = c.measureText(str);
    c.translate(x, y);
    c.scale(w / m.width, h / 145);
    c.fillStyle = color;
    c.fillText(str, 0, 0);
    c.restore();
  }
  if (type === "bottle") {
    block(0, 0, 1024, 1024, fruit);
    block(0, 47, 1024, 5, ink);
    block(0, 59, 1024, 2, ink);
    glyph(409, 99, 0.9, ink);
    text("VITA", 501, 132, 42, ink, 900);
    text("FIELD  NUTRITION", 410, 168, 18, ink);
    c.save();
    c.translate(414, 838);
    c.rotate(-Math.PI / 2);
    title("141", 0, 194, 617, 197, ink);
    c.restore();
    block(376, 199, 7, 623, ink);
    block(376, 209, 7, 158, acid);
    block(627, 202, 36, 202, acid);
    c.save();
    c.translate(636, 390);
    c.rotate(-Math.PI / 2);
    text("CITRUS   +   24", 0, 16, 19, ink);
    c.restore();
    text("350 ML", 407, 918, 34, ink);
    text("R   /   01", 550, 918, 21, ink);
    barcode(720, 116, 132, 63, ink);
    text("VITA   14  /  1", 727, 205, 16, ink);
    for (let i = 0; i < 23; i++)
      block(760, 286 + i * 26, i % 5 ? 18 : 54, 3, ink);
    block(96, 107, 182, 169, milk);
    glyph(114, 134, 1.4, ink);
    text("01", 116, 250, 51, ink);
    lines(96, 319, 173, 10, ink);
    lines(96, 475, 173, 14, ink);
    barcode(96, 744, 175, 89, ink);
    block(0, 958, 1024, 7, ink);
  } else if (type === "twin") {
    block(0, 0, 1024, 1024, milk);
    block(0, 264, 1024, 578, fruit);
    block(0, 866, 1024, 12, fruit);
    c.save();
    c.scale(1, 4.6);
    title("2X", 354, 161, 151, 80, milk);
    glyph(534, 83, 0.68, milk);
    text("VITA", 534, 136, 18, milk);
    text("TWIN  /  GEL", 535, 154, 9, milk);
    barcode(709, 86, 80, 54, milk);
    text("TWO PARTS", 98, 97, 16, milk);
    lines(98, 109, 91, 5, milk);
    block(384, 38, 141, 34, acid);
    text("MANGO   +   LIME", 394, 61, 13, ink);
    for (let i = 0; i < 4; i++) block(586 + i * 15, 36, 9, 10, ink);
    c.restore();
  } else {
    const dark = type === "dark",
      base = dark ? ink : fruit,
      contrast = dark ? acid : milk;
    block(0, 0, 1024, 1024, base);
    glyph(377, 63, 1.24, contrast);
    text("VITA", 501, 106, 38, contrast);
    block(363, 155, 289, 3, contrast);
    title(dark ? "09" : "08", 355, 417, 292, 183, contrast);
    block(371, 464, 268, 62, contrast);
    text(dark ? "NIGHT  MIX" : "DAY   MIX", 401, 507, 34, base);
    barcode(383, 831, 226, 79, contrast);
    c.save();
    c.translate(729, 899);
    c.rotate(-Math.PI / 2);
    title("VITA", 0, 122, 735, 120, contrast);
    c.restore();
    for (let i = 0; i < 7; i++) {
      block(386, 605 + i * 24, 223 - i * 18, 12, contrast);
      block(398 + i * 22, 570, 12, 12, contrast);
    }
    lines(162, 121, 126, 17, contrast);
    lines(162, 402, 126, 12, contrast);
    barcode(125, 782, 134, 84, contrast);
  }
  // Print across the rear UV seam without splitting the type manually.
  for (const offset of [0, 1024]) {
    c.save();
    c.translate(offset, 0);
    if (type === "twin") {
      c.scale(1, 4.6);
      glyph(-97, 84, 0.58, milk);
      text("VITA   /   02", -96, 133, 14, milk);
      barcode(-30, 84, 95, 49, milk);
    } else {
      const color = type === "dark" ? acid : ink;
      const w = type === "bottle" ? 76 : 106;
      block(-w, 100, w * 2, 4, color);
      text(
        "VITA   /   " +
          (type === "bottle" ? "141" : type === "dark" ? "09" : "08"),
        -w,
        150,
        26,
        color,
      );
      for (let i = 0; i < 5; i++) {
        const y = 206 + i * 71;
        block(-w, y, w * 2, 2, color);
        text(
          ["ENERGY", "FIBRE", "SUGAR", "PROTEIN", "SALT"][i],
          -w,
          y + 38,
          17,
          color,
        );
        block(w - 32, y + 20, 32, 18, color);
      }
      glyph(-w, 631, 1.5, color);
      text("FIELD SERIES", -w, 741, 18, color);
      block(-w, 784, w * 2, 6, color);
    }
    c.restore();
  }
  return sheet;
}

// Loft circular or rounded rectangular profiles. Each station gives its
// height, half-width, half-depth and corner radius. Cap normals stay flat.
function packSurface(stations) {
  const vertices = [];
  function perimeter([y, x, z = x, r = Math.min(x, z)]) {
    const pts = [[0, y, -z, 0, -1]];
    for (let quadrant = 0; quadrant < 4; quadrant++) {
      const sx = quadrant < 2 ? -1 : 1,
        sz = quadrant === 0 || quadrant === 3 ? -1 : 1;
      for (let i = 0; i <= 36; i++) {
        const a = -Math.PI + ((quadrant + i / 36) * Math.PI) / 2;
        const nx = Math.sin(a),
          nz = Math.cos(a);
        pts.push([sx * (x - r) + r * nx, y, sz * (z - r) + r * nz, nx, nz]);
      }
    }
    pts.push(pts[0]);
    return pts;
  }
  const rows = stations.map(perimeter);
  const outer = rows.reduce((a, b) => (a[38][0] < b[38][0] ? a : b));
  const u = [0];
  for (let i = 1; i < outer.length; i++)
    u.push(
      u[i - 1] +
        Math.hypot(
          outer[i][0] - outer[i - 1][0],
          outer[i][2] - outer[i - 1][2],
        ),
    );
  const start = stations[0][0],
    span = stations.at(-1)[0] - start;
  function emit(i, j, cap = 0) {
    const [x, y, z, nx, nz] = rows[i][j];
    let slope = 0;
    for (const k of [i - 1, i + 1]) {
      if (!rows[k]) continue;
      const q = rows[k][j];
      slope +=
        Math.atan2(
          ((x - q[0]) * nx + (z - q[2]) * nz) * Math.sign(k - i),
          Math.abs(y - q[1]),
        ) * (i === 0 || i === rows.length - 1 ? 1 : 0.5);
    }
    const d = cap ? 0 : Math.cos(slope);
    vertices.push(
      x,
      y,
      z,
      nx * d,
      cap || Math.sin(slope),
      nz * d,
      u[j] / u.at(-1),
      1 - (y - start) / span,
    );
  }
  for (let j = 1; j < outer.length; j++) {
    for (let i = 1; i < rows.length; i++) {
      emit(i - 1, j - 1);
      emit(i - 1, j);
      emit(i, j);
      emit(i - 1, j - 1);
      emit(i, j);
      emit(i, j - 1);
    }
    for (const k of [-1, 1]) {
      const i = k < 0 ? 0 : rows.length - 1;
      vertices.push(0, stations[i][0], 0, 0, k, 0, 0.5, k < 0 ? 1 : 0);
      emit(i, j - 1, k);
      emit(i, j, k);
    }
  }
  return new Float32Array(vertices);
}

function createPackPass(gl, compile, target) {
  const vertexShader = compile(
    gl.VERTEX_SHADER,
    `
   attribute vec3 pos, normal;
   attribute vec2 tex;
   uniform vec3 orbit,shift,part;
   uniform float size,twist,tilt,crop;
   varying vec3 N,P;
   varying vec2 uv;
   mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
   vec3 turn(vec3 p){
     p.xz=rot(orbit.x)*p.xz;
     p.yz=rot(orbit.y)*p.yz;
     p.xy=rot(orbit.z)*p.xy;
     return p;
   }
   vec3 piece(vec3 p){
     p.xz=rot(twist)*p.xz;
     p.xy=rot(tilt)*p.xy;
     return p;
   }
   void main(){
     P=pos;uv=tex;N=turn(piece(normal));
     vec3 q=turn(piece(pos)+part)*size+shift;
     gl_Position=vec4(q.xy*crop,-q.z*.8,1.);
   }`,
  );
  const fs = compile(
    gl.FRAGMENT_SHADER,
    `
   precision highp float;
   varying vec3 N,P;
   varying vec2 uv;
   uniform sampler2D label;
   uniform vec3 tint;
   uniform float printed,ridges,light,finish;
   void main(){
     vec3 n=normalize(N);
     vec3 base=mix(tint,texture2D(label,uv).rgb,printed);
     float rib=sin(uv.x*6.283185*ridges);
     float groove=smoothstep(.15,.83,rib)*smoothstep(.07,.16,uv.y)*(1.-smoothstep(.84,.94,uv.y));
     if(ridges>0.){
       n=normalize(n+vec3(n.z,0.,-n.x)*groove*.18);
       base*=1.-.19*groove;
     }
     vec3 key=normalize(vec3(-.72+light,.87,.62));
     vec3 v=vec3(0.,0.,1.), r=reflect(-v,n);
     float edge=pow(1.-abs(n.z),3.);
     float d=max(0.,dot(n,key));
     float bounce=max(0.,dot(n,normalize(vec3(.88,-.36,.15))));
     float spec=pow(max(0.,dot(n,normalize(key+v))),32.);
     float stripe=exp(-19.*abs(r.x+.61-light*.37))*smoothstep(-.4,.4,r.z);
     float rim=pow(max(0.,dot(n,normalize(vec3(.94,.37,.09)))),16.);
     float seam=.85+.15*smoothstep(0.,.04,min(uv.y,1.-uv.y));
     vec3 c=base*(.46+.64*d+.21*bounce)*seam;
     c+=finish*(.18*spec+.33*stripe+.44*rim+.17*edge)*vec3(.95,.97,1.);
     c+=.027*max(0.,n.y);
     gl_FragColor=vec4(c,1.);
   }`,
  );
  const program = gl.createProgram();
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(program));
  gl.deleteShader(vertexShader);
  gl.deleteShader(fs);
  const uniforms = Object.fromEntries(
    [
      "orbit",
      "shift",
      "part",
      "size",
      "crop",
      "twist",
      "tilt",
      "tint",
      "printed",
      "ridges",
      "light",
      "finish",
      "label",
    ].map((k) => [k, gl.getUniformLocation(program, k)]),
  );
  const attrs = ["pos", "normal", "tex"].map((k) =>
    gl.getAttribLocation(program, k),
  );
  const depth = gl.createRenderbuffer();
  const surfaces = new Map(),
    labels = new Map();
  let buffer, side, palette;
  const anisotropy = gl.getExtension("EXT_texture_filter_anisotropic");
  const maxFilter = anisotropy ? Math.min(4, gl.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT)) : 1;
  function texture(key, state) {
    if (!labels.has(key)) {
      const image = packLabel(key, state, gl.getParameter(gl.MAX_TEXTURE_SIZE)),
        tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        image,
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_MIN_FILTER,
        gl.LINEAR_MIPMAP_LINEAR,
      );
      gl.generateMipmap(gl.TEXTURE_2D);
      if (anisotropy)
        gl.texParameterf(gl.TEXTURE_2D, anisotropy.TEXTURE_MAX_ANISOTROPY_EXT, maxFilter);
      labels.set(key, tex);
    }
    gl.bindTexture(gl.TEXTURE_2D, labels.get(key));
  }
  const rounded = (w, d, h, r, b) => [
    [-h, w - b, d - b, r - b],
    [-h + b * 0.29, w - b * 0.29, d - b * 0.29, r - b * 0.29],
    [-h + b, w, d, r],
    [h - b, w, d, r],
    [h - b * 0.29, w - b * 0.29, d - b * 0.29, r - b * 0.29],
    [h, w - b, d - b, r - b],
  ];
  function draw(
    rows,
    color,
    xyz = [0, 0, 0],
    twist = 0,
    tilt = 0,
    ridges = 0,
    finish = 0.78,
  ) {
    const key = JSON.stringify(rows);
    if (!surfaces.has(key)) {
      const data = packSurface(rows),
        b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      surfaces.set(key, { b, count: data.length / 8 });
    }
    const { b, count } = surfaces.get(key);
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    attrs.forEach((a, i) =>
      gl.vertexAttribPointer(a, i === 2 ? 2 : 3, gl.FLOAT, false, 32, i * 12),
    );
    gl.uniform3fv(uniforms.tint, rgb(color || "#ffffff"));
    gl.uniform1f(uniforms.printed, color ? 0 : 1);
    gl.uniform1f(uniforms.ridges, ridges);
    gl.uniform1f(uniforms.finish, finish);
    gl.uniform3fv(uniforms.part, xyz);
    gl.uniform1f(uniforms.twist, twist);
    gl.uniform1f(uniforms.tilt, tilt);
    gl.drawArrays(gl.TRIANGLES, 0, count);
  }
  const round = (r, h, b = 0.002) => rounded(r, r, h, r, b);
  function bottle(s, f) {
    texture("bottle", s);
    draw(rounded(0.129, 0.129, 0.251, 0.129, 0.012), null, [0, -0.045, 0]);
    draw(round(0.117, 0.006), s.c1, [0, -0.296, 0]);
    draw(round(0.108, 0.005), s.c2, [0, -0.301, 0]);
    draw(round(0.119, 0.013), s.c1, [0, 0.209, 0]);
    draw(round(0.084, 0.036), s.c3, [0, 0.232, 0]);
    for (let j = 0; j < 3; j++)
      draw(round(0.089, 0.003, 0.001), s.c2, [0, 0.226 + j * 0.011, 0]);
    draw(round(0.079, 0.003), s.c1, [0, 0.268, 0]);
    draw(round(0.063, 0.004), s.c4, [0, 0.269, 0]);
    const gap = 0.106 * f;
    draw(round(0.129, 0.012), s.c2, [0, 0.219 + gap * 0.56, 0], f, 0, 84);
    draw(round(0.125, 0.003), s.c1, [0, 0.231 + gap * 0.56, 0]);
    draw(round(0.129, 0.043, 0.008), s.c2, [0, 0.277 + gap, 0], f * 2.7);
    draw(round(0.106, 0.002, 0.001), s.c1, [0, 0.32 + gap, 0]);
    draw(round(0.103, 0.002, 0.001), s.c2, [0, 0.322 + gap, 0]);
    for (let j = -1; j <= 1; j++) {
      const a = f * 2.7 + 0.46;
      draw(
        rounded(0.009, 0.042, 0.0015, 0.004, 0.001),
        s.c1,
        [j * 0.025 * Math.cos(a), 0.325 + gap, j * 0.025 * Math.sin(a)],
        a,
      );
    }
  }
  function twin(s, f) {
    texture("twin", s);
    draw(rounded(0.326, 0.137, 0.126, 0.112, 0.021), null, [0, -0.062, 0]);
    draw(rounded(0.306, 0.119, 0.012, 0.097, 0.007), s.c1, [0, -0.187, 0]);
    draw(rounded(0.293, 0.113, 0.012, 0.088, 0.007), s.c3, [0, -0.194, 0]);
    draw(rounded(0.16, 0.097, 0.012, 0.036, 0.007), s.c3, [0, 0.07, 0]);
    for (const side of [-1, 1]) {
      const a = -side * 0.36;
      const at = (y) => [
        side * 0.209 - y * Math.sin(a),
        0.038 + y * Math.cos(a),
        0,
      ];
      draw(
        [
          [-0.05, 0.112],
          [0.012, 0.112],
          [0.058, 0.096],
          [0.091, 0.068],
          [0.106, 0.066],
        ],
        s.c3,
        at(0),
        0,
        a,
      );
      draw(round(0.068, 0.007), s.c1, at(0.105), 0, a);
      draw(round(0.054, 0.015), s.c3, at(0.122), 0, a, 38);
      draw(round(0.044, 0.002, 0.001), s.c1, at(0.137), 0, a);
      const lift = 0.118 * (side < 0 ? f : f * f);
      draw(
        round(0.073, 0.015, 0.004),
        s.c2,
        at(0.125 + lift),
        side * f * 4,
        a,
        56,
      );
      draw(
        [
          [0.137, 0.062],
          [0.143, 0.055],
          [0.148, 0.033],
          [0.184, 0.032],
          [0.196, 0.024],
          [0.201, 0.012],
        ],
        s.c2,
        at(lift),
        side * f * 4,
        a,
      );
      draw(round(0.016, 0.002, 0.001), s.c1, at(0.201 + lift), 0, a);
      draw(round(0.012, 0.002, 0.001), s.c4, at(0.203 + lift), 0, a);
    }
  }
  function stick(s, f, dark) {
    texture(dark ? "dark" : "light", s);
    const casing = dark ? s.c1 : s.c2;
    draw(rounded(0.099, 0.061, 0.266, 0.012, 0.005), null, [0, -0.027, 0]);
    draw(rounded(0.097, 0.058, 0.005, 0.009, 0.002), s.c1, [0, 0.241, 0]);
    draw(rounded(0.085, 0.044, 0.05, 0.009, 0.004), s.c3, [
      0,
      0.257 + f * 0.025,
      0,
    ]);
    for (let j = 0; j < 3; j++)
      draw(rounded(0.08, 0.046, 0.002, 0.004, 0.001), s.c1, [
        0,
        0.253 + j * 0.01 + f * 0.025,
        0,
      ]);
    draw(rounded(0.1, 0.062, 0.032, 0.011, 0.006), casing, [
      0,
      0.279 + f * 0.103,
      0,
    ]);
    draw(rounded(0.043, 0.024, 0.002, 0.009, 0.001), s.c4, [
      0,
      0.311 + f * 0.103,
      0,
    ]);
    draw(rounded(0.095, 0.058, 0.004, 0.007, 0.002), s.c1, [0, -0.293, 0]);
  }
  return (w, h, time, state) => {
    const limit = Math.min(
      gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),
      gl.getParameter(gl.MAX_TEXTURE_SIZE),
    );
    // Leave room for fully extended lids at arbitrary orbit angles.
    const crop = state.layout === 28 ? 1.1 : state.layout === 25 ? 1.54 : 1.72;
    const next = Math.min(limit, 4096, Math.ceil(Math.min(w, h) * 1.78 * 3 / crop));
    gl.activeTexture(gl.TEXTURE2);
    if (side !== next) {
      if (buffer) {
        gl.deleteTexture(buffer.t);
        gl.deleteFramebuffer(buffer.f);
      }
      side = next;
      buffer = target(side, side);
      gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, side, side);
      gl.bindFramebuffer(gl.FRAMEBUFFER, buffer.f);
      gl.framebufferRenderbuffer(
        gl.FRAMEBUFFER,
        gl.DEPTH_ATTACHMENT,
        gl.RENDERBUFFER,
        depth,
      );
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
        throw Error("Недоступен буфер моделей упаковки.");
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer.f);
    gl.viewport(0, 0, side, side);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(program);
    gl.uniform1f(uniforms.crop, crop);
    for (const a of attrs) gl.enableVertexAttribArray(a);
    gl.activeTexture(gl.TEXTURE4);
    gl.uniform1i(uniforms.label, 4);
    const colors = [state.c1, state.c2, state.c3, state.c4].join("");
    if (palette !== colors) {
      for (const tex of labels.values()) gl.deleteTexture(tex);
      labels.clear();
      palette = colors;
    }
    gl.uniform1f(uniforms.light, (state.curve - 50) / 75);
    // Start the cycle at the selected opening, including fully open.
    const phase = Math.acos(1 - (2 * state.opening) / 100);
    const f = 0.5 - 0.5 * Math.cos(time * 0.94 + phase);
    const rad = Math.PI / 180;
    function pose(x, y, z, scale, yaw, pitch, roll, delay = 0) {
      gl.uniform3f(
        uniforms.orbit,
        state.yaw * rad +
          yaw +
          0.15 * (Math.sin(time * 0.6 + delay) - Math.sin(delay)),
        state.pitch * rad + pitch + 0.09 * Math.sin(time * 0.5),
        state.roll * rad + roll + 0.05 * Math.sin(time * 0.71),
      );
      gl.uniform3f(
        uniforms.shift,
        x,
        y + 0.019 * Math.sin(time * 0.86 + delay),
        z,
      );
      gl.uniform1f(uniforms.size, scale);
    }
    if (state.layout === 24) {
      pose(0, -0.026, 0, 1.18, 0.06, 0.33, -0.32);
      bottle(state, f);
    } else if (state.layout === 25) {
      pose(0, -0.018, 0, 1.16, 0.22, 0.35, 0.13);
      twin(state, f);
    } else if (state.layout === 26) {
      pose(-0.153, 0.014, 0.15, 1.06, -0.23, 0.27, -0.23);
      stick(state, f, false);
      pose(0.154, -0.03, -0.13, 1.04, 0.36, 0.25, -0.22, 1.7);
      stick(state, f * f, true);
    } else {
      pose(-0.423, 0.05, -0.28, 1.02, -0.28, 0.26, 0.24);
      bottle(state, f);
      pose(0.404, 0.08, -0.28, 1.02, 0.35, 0.18, -0.29, 1.5);
      stick(state, f, true);
      pose(0.004, -0.15, 0.33, 0.93, -0.16, 0.45, -0.08, 3);
      twin(state, f);
    }
    for (const a of attrs) gl.disableVertexAttribArray(a);
    gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, buffer.t);
    return crop;
  };
}
