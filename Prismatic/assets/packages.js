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

function createPackPass(gl, compile, target, modelTarget) {
  const vertexShader = compile(
    gl.VERTEX_SHADER,
    `
   attribute vec3 pos, normal;
   attribute vec2 tex;
   uniform vec3 orbit,shift,part;
   uniform float size,twist,tilt,crop;
   uniform vec2 slice;
   varying vec3 N,P,viewPos,shadowPos,T;
   varying float capFace;
   uniform highp float alloy;
   uniform highp float light,shadowPass;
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
     capFace=abs(normal.y);
     P=pos;uv=vec2(tex.x, slice.x+tex.y*slice.y);N=turn(piece(normal));
     vec3 q=turn(piece(pos)+part)*size+shift;
     viewPos=q;
     vec3 tangent=alloy>0.?vec3(-pos.z,0.,pos.x):vec3(1.,0.,0.);
     T=turn(piece(tangent));
     vec3 key=normalize(vec3(-.72+light,.87,.62));
     vec3 across=normalize(cross(vec3(0,1,0),key));
     vec3 projected=vec3(dot(across,q),dot(cross(key,across),q),-dot(q,key))*.95;
     shadowPos=.5+.5*projected;
     gl_Position=vec4(mix(vec3(q.xy*crop,-q.z*.8),projected,shadowPass),1.);
   }`,
  );
  const fs = compile(
    gl.FRAGMENT_SHADER,
    `
   precision highp float;
   varying vec3 N,P,viewPos,shadowPos,T;
   varying float capFace;
   uniform highp float alloy;
   uniform highp float light,shadowPass;
   varying vec2 uv;
   uniform sampler2D label;
   uniform vec3 tint;
   uniform float printed,ridges,finish,submerged;
   uniform sampler2D shadowMap;
   uniform vec3 filling;
   ` + plasticGLSL + `
   // The cut face belongs to the shell mesh. No stacked decals or plates
   // cross it when the pieces close. Local coordinates keep pulp stationary.
   vec3 cutFace(vec3 n,float vis,float diffuse){
     vec2 p=P.xz;
     bool citrus=filling.x==1.;
     bool twin=filling.x==2.;
     bool outside=(filling.y==0. && P.y<0.) || (filling.y==filling.z-1. && P.y>0.);
     vec2 halfBox=citrus?vec2(.152):twin?vec2(.326,.137):vec2(.099,.061);
     float radius=citrus?.152:twin?.112:.012;
     vec2 v=abs(p)-halfBox+radius;
     float depth=radius-length(max(v,0.))-min(max(v.x,v.y),0.);
     vec3 shellColor=texture2D(label,vec2(.50,uv.y),-8.).rgb;
     if(outside){
       float edge=abs(depth-.016);
       vec3 cap=shellColor*(.92-.44*exp(-edge*620.));
       return cap*(.55+.47*diffuse*vis)+vec3(.11)*exp(-abs(depth-.019)*540.);
     }
     float wall=citrus?.014:twin?.016:.009;
     if(twin)depth=min(depth,abs(p.x)+.008);
     float inside=depth-wall;
     vec3 seed=vec3(p*33.,filling.y+(P.y>0.?1.:0.));
     float pulp=resinNoise(seed)+.46*resinNoise(seed*3.1)+.26*resinNoise(seed*7.9);
     vec3 fruit;
     if(citrus){
       float r=length(p);
       float a=atan(p.y,p.x)+pulp*.059+seed.z*.047;
       float segment=abs(sin(a*5.))*r;
       float membrane=1.-smoothstep(.0007,.0028,segment);
       membrane=max(membrane,1.-smoothstep(.009,.014,r+pulp*.005));
       membrane=max(membrane,1.-smoothstep(.003,.008,inside+pulp*.004));
       fruit=mix(vec3(1.,.23,.055),vec3(1.,.72,.085),.49+pulp*.65+.16*sin(a*10.));
       fruit=mix(fruit,vec3(1.,.94,.64),membrane*.86);
     }else if(twin){
       vec3 mango=mix(vec3(1.,.32,.016),vec3(1.,.84,.12),.55+pulp*.68);
       vec3 lime=mix(vec3(.32,.68,.025),vec3(.88,1.,.24),.53+pulp*.8);
       fruit=p.x<0.?mango:lime;
     }else{
       fruit=mix(vec3(.32,.074,.032),vec3(.93,.59,.22),.46+pulp*.94);
       fruit=mix(fruit,vec3(1.,.86,.55),smoothstep(.25,.36,pulp));
     }
     // Small air bubbles and a curved meniscus along the container wall.
     vec2 grid=p*58.;
     vec3 cell=vec3(floor(grid),seed.z);
     vec2 b=fract(grid)-.5+.32*vec2(resinHash(cell)-.5,resinHash(cell+1.)-.5);
     float bead=length(b)-.08-.13*resinHash(cell+2.);
     float bubbles=step(.73,resinHash(cell+3.));
     float shine=(citrus||twin)?exp(-abs(bead)*15.)*bubbles:0.;
     float rim=exp(-abs(inside-.0045)*430.);
     float gloss=pow(max(0.,dot(reflect(vec3(0.,0.,-1.),n),normalize(vec3(-.6,.8,.55)))),12.);
     fruit*=.87+.13*vis+.14*pulp-.2*rim;
     fruit+=vec3(1.,.97,.78)*(.52*shine+.28*rim+.42*gloss+.07);
     vec3 lip=mix(shellColor,vec3(1.,.95,.85),.56);
     lip*=.86+.15*cos(inside*440.);
     return mix(lip,fruit,smoothstep(-.001,.001,inside))*(.67+.34*diffuse*vis+.1*vis);
   }
   float visibility(float facing){
     float bias=.0012+.002*(1.-facing);
     float result=0.;
     for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
       vec2 uvLight=shadowPos.xy+vec2(float(i),float(j))*.0016;
       vec2 rg=texture2D(shadowMap,uvLight).rg;
       float z=rg.r+rg.g/255.;
       result+=smoothstep(-.0018,.0018,z+bias-shadowPos.z);
     }
     return result/9.;
   }
   void main(){
     if(shadowPass>.5){
       float z=gl_FragCoord.z;
       float f=fract(z*255.);
       gl_FragColor=vec4(z-f/255.,f,0.,1.);
       return;
     }
     vec3 n=normalize(N);
     vec3 base=mix(tint,texture2D(label,uv).rgb,printed);
     float rib=sin(uv.x*6.283185*ridges);
     float groove=smoothstep(.15,.83,rib)*smoothstep(.07,.16,uv.y)*(1.-smoothstep(.84,.94,uv.y));
     if(ridges>0.){
       n=normalize(n+vec3(n.z,0.,-n.x)*groove*.18);
       base*=1.-.19*groove;
     }
     vec3 key=normalize(vec3(-.72+light,.87,.62));
     float d=max(0.,dot(n,key));
     float vis=visibility(d);
     if(filling.x>0. && capFace>.9999){
       gl_FragColor=vec4(cutFace(n,vis,d),1.);
       return;
     }
     float bounce=max(0.,dot(n,normalize(vec3(.88,-.36,.15))));
     float seam=.85+.15*smoothstep(0.,.04,min(uv.y,1.-uv.y));
     float ink=1.-smoothstep(.09,.36,max(base.r,max(base.g,base.b)));
     float polish=finish-.31*ink-.16*printed;
     float fill=.125*max(0.,n.z)+.045*max(0.,n.y);
     vec3 body=base*(.39+.62*d*vis+.17*bounce+fill)*seam;
     body+=.014*max(0.,n.y);
     vec3 c=plasticLight(body,P,n,viewPos,polish,seam*(.48+.52*vis),light);
     if(alloy!=0. && uMetal>0.){
       float brush=alloy>0.?length(P.xz)+P.y:P.y+P.z;
       vec3 metal=brushedAlloy(n,viewPos,normalize(T+vec3(.00001)),brush,light);
       c=mix(c,metal*(.56+.26*vis+.18*d)*seam*(1.-.26*groove),uMetal*abs(alloy));
     }
     c=weathered(c,P,1.-seam*(1.-.6*groove),d*vis,abs(alloy));
     if(submerged>0.){
       c+=vec3(.09,.89,.73)*pow(max(0.,1.-abs(n.z)),3.)*.57;
     }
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
      "slice",
      "twist",
      "tilt",
      "tint",
      "printed",
      "ridges",
      "light",
      "finish", "alloy", "uMetal", "uDirt", "submerged",
      "filling", "shadowPass", "shadowMap", "uPlastic",
      "label",
    ].map((k) => [k, gl.getUniformLocation(program, k)]),
  );
  const attrs = ["pos", "normal", "tex"].map((k) =>
    gl.getAttribLocation(program, k),
  );
  const surfaces = new Map(),
    labels = new Map();
  let palette, shadows;
  const shadowSize = Math.min(1536, gl.getParameter(gl.MAX_RENDERBUFFER_SIZE), gl.getParameter(gl.MAX_TEXTURE_SIZE));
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
    alloy = 0,
    filling = null,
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
    gl.uniform1f(uniforms.finish, ridges ? .43 : .76);
    gl.uniform1f(uniforms.alloy, alloy);
    gl.uniform3fv(uniforms.filling, filling || [0,0,0]);
    gl.uniform3fv(uniforms.part, xyz);
    gl.uniform1f(uniforms.twist, twist);
    gl.uniform1f(uniforms.tilt, tilt);
    gl.drawArrays(gl.TRIANGLES, 0, count);
  }
  const round = (r, h, b = 0.002) => rounded(r, r, h, r, b);
  // Positive for turned parts, negative for straight brushed inserts.
  const metal = (rows, color, xyz, twist=0, tilt=0, ribs=0, amount=1) =>
    draw(rows,color,xyz,twist,tilt,ribs,amount);
  function bottle(s, f) {
    texture("bottle", s);
    draw(rounded(0.129, 0.129, 0.251, 0.129, 0.012), null, [0, -0.045, 0]);
    metal(round(0.117, 0.006), s.c1, [0, -0.296, 0]);
    draw(round(0.108, 0.005), s.c2, [0, -0.301, 0]);
    draw(round(0.119, 0.013), s.c1, [0, 0.209, 0]);
    metal(round(0.084, 0.036), s.c3, [0, 0.232, 0]);
    for (let j = 0; j < 3; j++)
      draw(round(0.089, 0.003, 0.001), s.c2, [0, 0.226 + j * 0.011, 0]);
    draw(round(0.079, 0.003), s.c1, [0, 0.268, 0]);
    draw(round(0.063, 0.004), s.c4, [0, 0.269, 0]);
    const gap = 0.106 * f;
    metal(round(0.129, 0.012), s.c2, [0, 0.219 + gap * 0.56, 0], f, 0, 84, .89);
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
  // Each collar carries its own horizontal strip of the continuous print.
  function resonator(s, f, time) {
    texture("bottle", s);
    const step = .053 + .041 * f;
    const wave = time * 1.88;
    for (let j = -4; j <= 4; j++) {
      const phase = wave + j * .88;
      const x = .119 * f * Math.sin(phase);
      const z = .119 * f * Math.cos(phase);
      const y = j * step;
      const twist = .65 * f * Math.sin(phase);
      gl.uniform2f(uniforms.slice, (4 - j) / 9, 1 / 9);
      draw(round(.152, .025, .004), null, [x, y, z], twist, 0, 0, 0, [1,j+4,9]);
      if (j === 4) {
        const angle = twist + .46;
        for (let k = -1; k <= 1; k++) {
          draw(rounded(.01,.048,.002,.006,.001),s.c1,
            [x+k*.029*Math.cos(angle),y+.026,z+k*.029*Math.sin(angle)],angle);
        }
      }
      gl.uniform2f(uniforms.slice, 0, 1);
    }
  }

  // Print each band with its portion of the original UV range. Only the
  // transforms move, so the mesh cache stays bounded throughout the cycle.
  function bands(count, width, depth, halfHeight, radius, center, amount, phase, direction) {
    const half = halfHeight / count;
    const spread = direction ? .108 : .124;
    for (let i=0; i<count; i++) {
      const row = 2*i/(count-1)-1;
      const weight = amount * Math.sin(Math.PI * i / (count-1));
      const turn = direction ? direction * weight * (row*2.6 + .68*Math.sin(phase*2)) : 0;
      const wave = Math.sin(row*3 + phase*2);
      const x = weight * wave * (direction ? .044 : .093);
      const z = weight * Math.cos(row*3 + phase*2) * (direction ? .041 : .085);
      const y = center + half*(2*i-count+1) + row*spread*amount;
      gl.uniform2f(uniforms.slice, (count-1-i)/count, 1/count);
      draw(rounded(width,depth,half-.00045,radius,.003), null,[x,y,z],turn,0,0,0,[direction ? 3 : 2,i,count]);
      gl.uniform2f(uniforms.slice,0,1);
    }
  }

  function twin(s, f, phase) {
    texture("twin", s);
    const split = s.kinetic ? f : 0;
    const offset = .124 * split;
    if (s.kinetic) bands(5,.326,.137,.126,.112,-.062,split,phase,0);
    else draw(rounded(0.326, 0.137, 0.126, 0.112, 0.021), null, [0, -0.062, 0]);
    draw(rounded(0.306, 0.119, 0.012, 0.097, 0.007), s.c1, [0, -0.187-offset, 0]);
    draw(rounded(0.293, 0.113, 0.012, 0.088, 0.007), s.c3, [0, -0.194-offset, 0]);
    draw(rounded(0.16, 0.097, 0.012, 0.036, 0.007), s.c3, [0, 0.07+offset, 0]);
    for (const side of [-1, 1]) {
      const a = -side * 0.36;
      const at = (y) => [
        side * 0.209 - y * Math.sin(a),
        0.038 + offset + y * Math.cos(a),
        0,
      ];
      draw(
        [
          [s.kinetic ? .018 : -0.05, 0.112],
          [s.kinetic ? .026 : .012, 0.112],
          [0.058, 0.096],
          [0.091, 0.068],
          [0.106, 0.066],
        ],
        s.c3,
        at(0),
        0,
        a,
      );
      metal(round(0.068, 0.007), s.c1, at(0.105), 0, a);
      metal(round(0.054, 0.015), s.c3, at(0.122), 0, a, 38);
      draw(round(0.044, 0.002, 0.001), s.c1, at(0.137), 0, a);
      const lift = (s.kinetic ? .072 : .118) * (side < 0 ? f : f * f);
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
  function stick(s, f, dark, phase) {
    texture(dark ? "dark" : "light", s);
    const casing = dark ? s.c1 : s.c2;
    const offset = s.kinetic ? .108*f : 0;
    if (s.kinetic) bands(9,.099,.061,.266,.012,-.027,f,phase,dark ? -1 : 1);
    else draw(rounded(0.099, 0.061, 0.266, 0.012, 0.005), null, [0, -0.027, 0]);
    metal(rounded(0.097, 0.058, 0.005, 0.009, 0.002), s.c1, [0, 0.241+offset, 0],0,0,0,-.94);
    metal(rounded(0.085, 0.044, s.kinetic ? .043 : .05, 0.009, 0.004), s.c3, [
      0,
      0.257 + offset + f * 0.025 + (s.kinetic ? .007 : 0),
      0,
    ],0,0,0,-1);
    for (let j = 0; j < 3; j++)
      draw(rounded(0.08, 0.046, 0.002, 0.004, 0.001), s.c1, [
        0,
        0.253 + offset + j * 0.01 + f * 0.025,
        0,
      ]);
    draw(rounded(0.1, 0.062, 0.032, 0.011, 0.006), casing, [
      0,
      0.279 + offset + f * 0.103,
      0,
    ]);
    draw(rounded(0.043, 0.024, 0.002, 0.009, 0.001), s.c4, [
      0,
      0.311 + offset + f * 0.103,
      0,
    ]);
    draw(rounded(0.095, 0.058, 0.004, 0.007, 0.002), s.c1, [0, -0.293-offset, 0]);
  }
  return (w, h, time, state) => {
    // Leave room for fully extended lids at arbitrary orbit angles.
    const kinetic = state.kinetic && [25,26,28].includes(state.layout);
    const crop = state.submerged ? 1.55 : kinetic ? (state.layout === 28 ? 1.01 : 1.35) : state.layout === 30 ? 1.48 : state.layout === 28 ? 1.1 : state.layout === 25 ? 1.54 : 1.72;
    const pixels = Math.min(w, h) * 1.78 / crop;
    gl.activeTexture(gl.TEXTURE2);
    const buffer = modelTarget(pixels * 2, Math.ceil(pixels * 3));
    const side = buffer.side;
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer.f);
    gl.viewport(0, 0, side, side);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(program);
    gl.uniform1f(uniforms.crop, crop);
    gl.uniform1f(uniforms.uMetal, state.metal / 100);
    gl.uniform1f(uniforms.uDirt, state.dirt / 100);
    gl.uniform1f(uniforms.submerged, state.submerged ? 1 : 0);
    gl.uniform2f(uniforms.uPlastic, state.gloss / 100, state.relief / 100);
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
    // Sample the wave under two points of the rigid capsule. Translate
    // with the mean height, roll with the height difference. Both passes
    // see the same motion and the detached lid retains its own clearance.
    let bob=0,rock=0,pressure=0;
    if(state.submerged && state.interaction){
      const {hit,echoA,echoB,cursor,flow}=state.interaction;
      const wave=(x,impact)=>{
        if(!impact)return 0;
        const phase=Math.abs(x-impact[0])-.69*impact[2];
        return impact[3]*Math.exp(-Math.abs(phase)*5)*Math.cos(phase*15);
      };
      for(const impact of [[hit[0],hit[1],hit[2],Math.max(cursor[3],flow?.[3]??0)],echoA,echoB]){
        const a=wave(-.128,impact),b=wave(.128,impact);
        bob-=.023*(a+b);
        rock+=.115*(a-b);
      }
      const height=Math.max(-.34,Math.min(.34,cursor[1]));
      bob-=.12*height*cursor[2];
      pressure=flow?.[2]??0;
      rock+=(flow?.[0]??0)*.087;
      bob=Math.max(-.055,Math.min(.055,bob-.024*pressure));
    }
    function pose(x, y, z, scale, yaw, pitch, roll, delay = 0) {
      // The nine collars and their orbit share a single loop period.
      const rate = frequency => state.layout === 30 || kinetic ? .94 : frequency;
      gl.uniform3f(
        uniforms.orbit,
        state.yaw * rad +
          yaw +
          0.15 * (Math.sin(time * rate(.6) + delay) - Math.sin(delay)),
        state.pitch * rad + pitch + 0.09 * Math.sin(time * rate(.5)),
        state.roll * rad + roll + 0.05 * Math.sin(time * rate(.71)),
      );
      gl.uniform3f(
        uniforms.shift,
        x,
        y + 0.019 * Math.sin(time * rate(.86) + delay),
        z,
      );
      gl.uniform1f(uniforms.size, scale);
    }
    function renderParts() {
    gl.uniform2f(uniforms.slice, 0, 1);
    if (state.layout === 29) {
      pose(0, -.008, 0, .98, -.18, .32, .27);
      bottle(state, f);
    } else if (state.layout === 30) {
      pose(0, 0, 0, 1.02, .12, .43, -.68);
      resonator(state, f, time);
    } else if (state.layout === 24) {
      pose(0, -0.026+bob, 0, 1.18, 0.06, 0.33, -0.32+rock);
      bottle(state, f*(1-.63*pressure));
    } else if (state.layout === 25) {
      pose(0, -.018, 0, kinetic ? 1.16-.24*f : 1.16, .22, .35, .13);
      twin(state, f, time*.94);
    } else if (state.layout === 26) {
      const spread = kinetic ? f : 0;
      pose(-.153-.064*spread,.014,.15,1.06-.22*spread,-.23,.27,-.23+.46*spread);
      stick(state, f, false, time*.94);
      pose(.154+.064*spread,-.03,-.13,1.04-.2*spread,.36,.25,-.22,1.7);
      stick(state, f*f, true, time*.94);
    } else {
      const spread = kinetic ? f : 0;
      pose(-.423-.047*spread,.05,-.28,1.02-.21*spread,-.28,.26,.24+.46*spread);
      if (kinetic) resonator(state,f,time);
      else bottle(state,f);
      pose(.404+.058*spread,.08,-.28,1.02-.28*spread,.35,.18,-.29-.27*spread,1.5);
      stick(state,f,true,time*.94);
      pose(.004,-.15+.05*spread,.33,.93-.22*spread,-.16,.45,-.08,3.);
      twin(state, f, time*.94);
    }
    }
    gl.activeTexture(gl.TEXTURE5);
    if (!shadows) {
      shadows = target(shadowSize, shadowSize);
      const depthMap = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, depthMap);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, shadowSize, shadowSize);
      gl.bindFramebuffer(gl.FRAMEBUFFER, shadows.f);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depthMap);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
        throw Error("Недоступен буфер теней упаковки.");
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadows.f);
    gl.viewport(0, 0, shadowSize, shadowSize);
    gl.clearColor(1,1,1,1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE4);
    gl.uniform1i(uniforms.shadowMap, 4);
    gl.uniform1f(uniforms.shadowPass, 1);
    renderParts();

    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer.f);
    gl.viewport(0, 0, side, side);
    gl.activeTexture(gl.TEXTURE5);
    gl.bindTexture(gl.TEXTURE_2D, shadows.t);
    gl.activeTexture(gl.TEXTURE4);
    gl.clearColor(0,0,0,0);
    gl.uniform1i(uniforms.shadowMap, 5);
    gl.uniform1f(uniforms.shadowPass, 0);
    renderParts();
    for (const a of attrs) gl.disableVertexAttribArray(a);
    gl.disable(gl.DEPTH_TEST);
    buffer.resolve(false);
    return crop;
  };
}
