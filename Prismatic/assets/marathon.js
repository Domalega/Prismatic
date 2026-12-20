"use strict";

// UESC Marathon. The beam runs along X. Each crust section has an exterior,
// a hollowed inner surface and independent fracture faces along its rim.
function marathonMesh() {
  const mesh = [];
  let seed = 211;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const TAU = Math.PI * 2;
  const { sin, cos, sqrt, abs, min, max } = Math;
  function triangle(a, b, c, mat, flip = false) {
    if (flip) [b, c] = [c, b];
    const u = b.map((v, i) => v - a[i]),
      v = c.map((n, i) => n - a[i]);
    const n = [
      u[1] * v[2] - u[2] * v[1],
      u[2] * v[0] - u[0] * v[2],
      u[0] * v[1] - u[1] * v[0],
    ];
    const length = Math.hypot(...n);
    if (length < 1e-10) return;
    const normal = n.map((k) => k / length);
    for (const p of [a, b, c]) mesh.push(...p, ...normal, mat);
  }
  function quad(a, b, c, d, mat, flip = false) {
    triangle(a, b, c, mat, flip);
    triangle(a, c, d, mat, flip);
  }
  // dark alloy, steel, warm ceramic, blue alloy, ice blue, lamps, basalt, breccia
  function box(x, y, z, l, h, w, m, angle = 0, offset = 0) {
    const pts = [];
    for (let i = 0; i < 8; i++) {
      const v = y + (i & 2 ? h : -h) * 0.5,
        k = z + (i & 4 ? w : -w) * 0.5;
      pts.push([
        x + (i & 1 ? l : -l) * 0.5,
        v * cos(angle) - k * sin(angle),
        v * sin(angle) + k * cos(angle) + offset,
      ]);
    }
    for (const [a, b, c, d] of [
      [0, 2, 3, 1],
      [4, 5, 7, 6],
      [0, 1, 5, 4],
      [2, 6, 7, 3],
      [0, 4, 6, 2],
      [1, 3, 7, 5],
    ])
      quad(pts[a], pts[b], pts[c], pts[d], m);
  }
  // Slotted spine, recessed tramway, armoured foils and service modules.
  box(-0.07, 0, 0, 10.42, 0.098, 0.53, 0);
  for (const side of [-1, 1]) {
    box(-2.51, 0, side * 0.188, 5.51, 0.123, 0.343, 3);
    box(-5.09, 0, side * 0.188, 0.38, 0.128, 0.346, 1);
    box(0.028, 0, side * 0.19, 0.39, 0.128, 0.35, 4);
    box(1.62, 0, side * 0.19, 2.77, 0.142, 0.355, 1);
    box(3.47, 0, side * 0.18, 1.19, 0.137, 0.33, 3);
    box(4.7, 0, side * 0.25, 1.09, 0.138, 0.484, 3);
    box(2.87, 0.08, side * 0.13, 2.4, 0.025, 0.22, 2);
    box(1.58, 0.093, side * 0.272, 1.91, 0.042, 0.083, 0);
    box(4.17, 0.085, side * 0.211, 0.38, 0.023, 0.418, 4);
    for (let i = 0; i < 62; i++) {
      const x = -4.89 + i * 0.161;
      const m = rand() < 0.11 ? 4 : rand() < 0.16 ? 1 : 3;
      box(
        x,
        0.063,
        side * (0.04 + rand() * 0.16),
        0.154,
        0.006,
        0.064 + rand() * 0.06,
        x > 0 && x < 3.96 ? 0 : m,
      );
      box(x, 0.068, side * 0.027, 0.158, 0.008, 0.009, 1);
      if (i % 3 === 0) box(x, 0, side * 0.363, 0.046, 0.013, 0.007, 0);
      if (i % 5 === 0) box(x, 0.069, side * 0.26, 0.08, 0.008, 0.007, 5);
    }
    for (let j = 0; j < 175; j++) {
      const x = rand() < 0.6 ? 4.03 + rand() * 0.88 : 0.2 + rand() * 2.9;
      const z = side * (0.255 + rand() * 0.18);
      box(
        x,
        -0.017 - rand() * 0.13,
        z,
        0.013 + rand() * 0.24,
        0.013 + rand() * 0.05,
        rand() * 0.05 + 0.011,
        rand() < 0.4 ? 1 : 0,
      );
    }
    for (let j = 0; j < 22; j++) {
      const x = rand() * 1.22 + 3.89;
      box(
        x,
        -0.115 - rand() * 0.36,
        side * (0.17 + 0.19 * rand()),
        0.025 + 0.26 * rand(),
        0.013 + 0.038 * rand(),
        0.03 + rand() * 0.05,
        j % 3 ? 0 : 1,
      );
    }
    for (let i = 0; i < 10; i++)
      box(
        2.3 + i * 0.141,
        0,
        side * 0.157,
        0.008,
        0.78 - i * 0.046,
        0.008,
        0,
        side * 0.38,
      );
  }
  for (let i = 0; i < 85; i++) {
    const x = -4.91 + i * 0.118;
    box(x, 0.056, 0, 0.098, 0.015, 0.028, i % 6 === 0 ? 2 : 1);
    if (i % 4 === 0) box(x, 0.076, 0.056, 0.009, 0.045, 0.009, 1);
  }
  // Recessed belly channels and ceramic ribs on the underside.
  for (const sign of [-1, 1]) {
    box(-2.39, -0.066, sign * 0.15, 4.76, 0.013, 0.147, 1);
    box(-2.39, -0.076, sign * 0.17, 4.75, 0.015, 0.037, 0);
    for (let i = 0; i < 32; i++) {
      const x = -4.71 + i * 0.148;
      box(x, -0.081, sign * 0.2, 0.117, 0.022, 0.021, i % 7 ? 3 : 4);
      box(x, -0.072, sign * 0.091, 0.052, 0.026, 0.042, 0);
    }
    for (let i = 0; i < 11; i++) {
      box(
        0.29 + i * 0.231,
        -0.083,
        sign * 0.179,
        0.186,
        0.035,
        0.134,
        i % 4 ? 1 : 2,
      );
      box(0.29 + i * 0.231, -0.11, sign * 0.18, 0.109, 0.024, 0.044, 0);
    }
  }
  // Radius varies along the beam so each blue rib follows the excavated moon.
  const cx = 2.3,
    R = 2.01;
  for (const [j, x] of [0.86, 1.55, 2.16, 2.38, 2.55, 2.98].entries()) {
    const radius = sqrt(R * R - (x - cx) ** 2) * 0.934;
    const w = [0.021, 0.028, 0.023, 0.046, 0.057, 0.061][j];
    const n = 180;
    for (let i = 0; i < n; i++) {
      const theta = (i * TAU) / n;
      box(x, radius, 0, w, 0.014, ((radius * TAU) / n) * 1.004, 3, theta);
      if (i % 14 === 0)
        box(x, radius + 0.004, 0, w * 1.16, 0.024, 0.072, 1, theta);
      if (i % 45 === 0)
        box(x, radius - 0.07, 0, w * 1.35, 0.17, 0.044, 0, theta);
    }
    // Raised UESC stencil along the forward arc of each support.
    const glyphs = [
      "1111110100101001010011111",
      "1111110101101011000110001",
      "1110110101101011010110111",
      "1111110001100011000110001",
    ];
    for (let letter = 0; letter < 4; letter++) {
      const mask = glyphs[letter],
        unit = w / 6;
      for (let k = 0; k < 25; k++)
        if (mask[k] === "1") {
          const theta =
            1.089 + ((letter * 6 + Math.floor(k / 5) - 11) * unit) / radius;
          box(
            x + (2 - (k % 5)) * unit,
            radius + 0.008,
            0,
            unit * 1.05,
            0.002,
            unit * 1.05,
            5,
            theta,
          );
        }
    }
  }
  function grid(nx, ny, get, mat, flip = false) {
    let prev;
    for (let i = 0; i <= nx; i++) {
      const line = [];
      for (let j = 0; j <= ny; j++) {
        line.push(get(i / nx, j / ny));
        if (i && j) quad(prev[j - 1], line[j - 1], line[j], prev[j], mat, flip);
      }
      prev = line;
    }
  }
  const uneven = (x, z) =>
    0.4 * sin(9 * x + 2 * z) +
    0.27 * sin(23 * z + 6 * x) +
    0.15 * sin(52 * x + 71 * z) +
    0.09 * sin(141 * x - 33 * z) +
    0.09 * sin(310 * x + 222 * z);
  function fragment(sign, x0, x1, lo, hi, phase) {
    const nx = Math.ceil((x1 - x0) * 51),
      nz = Math.ceil((hi - lo) * 44);
    function surface(u, v, f) {
      const x = x0 + (x1 - x0) * u;
      const angle = lo + (hi - lo) * v;
      const edge = 1 - min(1, min(u, 1 - u, v, 1 - v) * 10);
      const crack = f * (1 - f);
      const z =
        angle +
        (0.009 + 0.062 * edge) * uneven(x, angle + phase) +
        0.42 * crack * uneven(x + f, angle + phase);
      const a =
        x +
        0.063 * edge * uneven(angle, x + phase) +
        0.21 * crack * uneven(angle + f, x + phase);
      const k =
        R +
        0.006 * uneven(x, z) +
        0.107 * edge * uneven(x + phase, z) -
        f * (0.57 + 0.22 * uneven(x * 1.2, z * 1.5));
      const r = cos(a) * k;
      return [cx + sin(a) * k, sign * (0.063 + cos(z) * r), sin(z) * r];
    }
    grid(nx, nz, (u, v) => surface(u, v, 0), 6, sign > 0);
    grid(nx, nz, (u, v) => surface(u, v, 1), 7, sign < 0);
    for (const end of [0, 1]) {
      grid(nx, 9, (u, t) => surface(u, end, t), 7, sign > 0 === !!end);
      grid(nz, 9, (v, t) => surface(end, v, t), 7, sign < 0 === !!end);
    }
  }
  fragment(1, -1.28, 1.04, -1.14, 0.043, 1);
  fragment(1, -0.997, 0.114, 0.5, 1.048, 3);
  fragment(1, 0.17, 0.725, 0.46, 0.913, 5);
  fragment(-1, -1.32, 1.03, -1.26, 0.143, 7);
  fragment(-1, -0.84, 0.961, 0.213, 1.558, 8);
  // Fresh shards distributed over the two fault lines.
  for (let i = 0; i < 106; i++) {
    const sign = i % 2 ? 1 : -1;
    const a = rand() * 1.83 - 0.98,
      z = rand() < 0.6 ? 0.18 + 0.32 * rand() : 0.87 + 0.22 * rand();
    const r = 1.45 + rand() * 0.5;
    const size = 0.023 + Math.pow(rand(), 3) * 0.255;
    const center = [
      cx + sin(a) * r,
      sign * cos(z) * cos(a) * r,
      sin(z) * cos(a) * r,
    ];
    const pts = [];
    for (let j = 0; j < 8; j++) {
      const t = (j * TAU) / 8,
        k = (0.54 + rand() * 0.66) * size;
      pts.push([
        center[0] + k * cos(t),
        center[1] + k * sin(t) * 0.77,
        center[2] + rand() * 0.61 * size,
      ]);
    }
    for (const dir of [-1, 1]) {
      const apex = [
        center[0] + size * 0.33,
        center[1] - 0.12 * size,
        center[2] + dir * size,
      ];
      for (let j = 0; j < 8; j++)
        triangle(pts[j], pts[(j + 1) % 8], apex, 7, dir < 0);
    }
  }
  // Narrow trusses and fracture debris tucked under the aft deck.
  for (const side of [-1, 1]) {
    for (let j = 0; j < 90; j++) {
      const x = 4.18 + 0.68 * rand(),
        y = -0.12 - 0.25 * rand();
      box(
        x,
        y,
        side * (0.21 + 0.08 * rand()),
        0.012 + rand() * 0.094,
        0.005 + 0.024 * rand(),
        0.013,
        rand() > 0.67 ? 1 : 0,
      );
      if (j % 8 === 0)
        box(x, y * 0.53, side * 0.226, 0.012, -y + 0.04, 0.02, 0);
    }
    for (let j = 0; j < 67; j++) {
      const x = -4.7 + rand() * 4.41;
      box(
        x,
        0.068,
        side * (0.074 + 0.15 * rand()),
        0.018 + rand() * 0.21,
        0.004,
        0.01,
        rand() < 0.4 ? 4 : 3,
      );
    }
  }
  return new Float32Array(mesh);
}

// Shared projection for rendering and picking individual parts in the studio.
function flightView(w, h, time, state) {
  const custom = flightModel(state) > 2;
  const aspect = w / h;
  const k = Math.min(1, Math.max(0, (aspect-1)/.7));
  const wide = k*k*(3-2*k);
  const span = (custom && state.layout === 20 ? Math.min(1.28, Math.max(1, aspect)) : state.layout === 20
    ? Math.min(aspect*1.142,2.69)/Math.min(aspect,1)
    : (state.layout === 16 ? .88 : 1.124)*(.88+.41*wide)) *
    (isShipLayout(state.layout) ? .65+.0067*state.width : 1)*state.modelScale/100;
  const yaw = (state.yaw * Math.PI) / 180 + 0.112 * Math.sin(time * 0.23);
  const pitch = (state.pitch * Math.PI) / 180 + 0.06 * Math.sin(time * 0.3);
  const roll =
    (state.roll * Math.PI) / 180 +
    (state.layout === 17 ? 0.17 : 0.023) +
    0.032 * Math.sin(time * 0.42);

  // Keep the extremities inside the frame during large rolls. Zoom remains manual.
  const vertical = Math.abs(
    Math.sin(roll) * Math.cos(yaw) -
      Math.cos(roll) * Math.sin(pitch) * Math.sin(yaw),
  );
  const extent = Math.max(5.3 * vertical + 0.44, 2.3 * vertical + 2.12);
  const referenceSpan =
    state.layout === 20
      ? Math.min(aspect * 1.142, 2.69)
      : state.layout === 17
        ? 1.45
        : 1.13;
  const framing = custom ? 1 : Math.min(1, (state.layout === 20 ? 5.55 : 5.25) / (referenceSpan * extent));
  // Expand the offscreen target's view volume without moving the on-screen model.
  let margin = 1;
  for (const p of state.parts ?? []) {
    if (!p.hidden) margin = Math.max(margin, ((p.travelRadius??Math.hypot(p.x,p.y,p.z))+.5*Math.hypot(p.w,p.h,p.d))/58);
  }
  return {span, wide, yaw, pitch, roll, framing, margin};
}

function createShipPass(gl, compile, makeTarget, modelTarget) {
  const vs = compile(
    gl.VERTEX_SHADER,
    `
    attribute vec3 position,normal;
    attribute vec2 modelUV;
    attribute vec3 modelColor;
    uniform bool imported;
    uniform mat4 modelMatrix;
    varying vec2 uv;
    varying vec3 tint;
    attribute float material;
    uniform vec3 orientation;
    uniform float framing, margin;
    uniform bool customHull;
    uniform vec2 assembly;
    uniform float selection;
    varying float highlight;
    uniform bool shadowPass;
    varying vec3 shadowPosition;
    varying vec3 local,n;
    varying float m;
    mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
    vec3 rotate(vec3 p){
      p.xz=turn(orientation.x)*p.xz;
      p.yz=turn(orientation.y)*p.yz;
      p.xy=turn(orientation.z)*p.xy;
      return p;
    }
    void main(){
      vec3 point=position, axis=normal;
      if(imported){
        point=(modelMatrix*vec4(position,1.)).xyz;
        axis=mat3(modelMatrix)*normal;
      }
      uv=modelUV;
      tint=modelColor;
      m=material;
      highlight=0.;
      if(material>=16.){
        float id=floor(material/8.)-2.;
        highlight=abs(id-selection)<.5 ? 1. : 0.;
        m=mod(material,8.);
      }else if(material>=8.){
        point.yz=turn(assembly.x)*point.yz;
        axis.yz=turn(assembly.x)*axis.yz;
        point.x+=assembly.y;
        m-=8.;
      }
      vec3 p=rotate(point);
      n=rotate(axis);local=imported?point:position;
      vec3 light=normalize(vec3(.58,.68,.77));
      vec3 right=normalize(cross(vec3(0.,1.,0.),light));
      vec3 up=cross(light,right);
      shadowPosition=vec3(dot(point,right)/5.,dot(point,up)/3.7,-dot(point,light)/6.);
      if(customHull) shadowPosition.xy*=vec2(5.,3.7)/6.;
      shadowPosition/=margin;
      gl_Position=shadowPass?vec4(shadowPosition,1.):vec4(p.xy*framing/6.,-p.z/(9.*margin),1.);
    }`,
  );
  const fs = compile(
    gl.FRAGMENT_SHADER,
    `
    precision highp float;
    varying vec3 local,n;
    varying float m;
    uniform vec3 accent;
    uniform float detail;
    uniform bool customHull;
    uniform vec2 lighting;
    varying float highlight;
    uniform vec3 sky;
    uniform bool shadowPass;
    uniform sampler2D shadows;
    uniform bool imported,textured;
    uniform sampler2D albedo;
    varying vec2 uv;
    varying vec3 tint;
    uniform float texel;
    varying vec3 shadowPosition;
    float visibility(){
      vec3 q=shadowPosition*.5+.5;
      float vis=0.;
      for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
        vec2 d=texture2D(shadows,q.xy+vec2(float(i),float(j))*texel).rg;
        vis+=smoothstep(-.0012,.0012,d.r+d.g/255.-q.z+.0017);
      }
      return vis/9.;
    }
    float hash(vec3 v){
      vec3 p=fract(v*vec3(.1031,.103,.0973));
      p+=dot(p,p.yzx+33.33);
      return fract((p.x+p.y)*p.z);
    }
    float noise(vec3 v){
      vec3 p=floor(v),f=fract(v);
      f=f*f*(3.-2.*f);
      vec3 a=vec3(1.,0.,0.);
      return mix(mix(mix(hash(p),hash(p+a),f.x),mix(hash(p+a.yxz),hash(p+a+a.yxz),f.x),f.y),
        mix(mix(hash(p+a.zyx),hash(p+a+a.zyx),f.x),mix(hash(p+a.yxz+a.zyx),hash(p+1.),f.x),f.y),f.z);
    }
    float strata(vec3 p){
      return noise(p)*.49+noise(p*2.15)*.27+noise(p*4.44)*.14+noise(p*11.)*.07+noise(p*27.)*.03;
    }
    void main(){
      vec4 texelColor=vec4(1.);
      if(imported && textured) {
        texelColor=texture2D(albedo,uv);
        if(texelColor.a<.5)discard;
      }
      if(shadowPass){
        float depth=gl_FragCoord.z*255.;
        gl_FragColor=vec4(floor(depth)/255.,fract(depth),0.,1.);
        return;
      }
      float direct=visibility();
      vec3 N=normalize(n),L=normalize(vec3(.81,.37,.45));
      vec3 pos=local-vec3(2.3,0.,0.);
      float dist=length(pos);
      float light=max(0.,dot(N,L))*direct;
      float fres=pow(max(0.,1.-abs(N.z)),4.);
      vec3 c;
      if(imported && m>5.5){
        vec3 base=pow(max(tint,vec3(0.)),vec3(1./2.2))*texelColor.rgb;
        float spec=pow(max(0.,dot(N,normalize(L+vec3(0.,0.,1.)))),28.);
        c=base*(.4+.12*N.y+.72*light)*(.65+.35*direct)+vec3(.11,.14,.18)*fres+.22*spec*direct;
      }else if(customHull || imported){
        vec3 base=m<.5?vec3(.063,.075,.103):m<1.5?vec3(.265,.29,.34):
          m<2.5?vec3(.94,.91,.84):m<3.5?accent:vec3(.57,.65,.71);
        vec3 panel=local*vec3(3.,4.,4.);
        float tone=hash(floor(panel));
        float wear=noise(local*39.);
        vec3 seams=smoothstep(vec3(.94),vec3(.99),fract(panel));
        float occlusion=.55+.45*direct;
        float spec=pow(max(0.,dot(N,normalize(L+vec3(0.,0.,1.)))),32.);
        c=base*(.29+.84*light+.12*N.y)*occlusion+vec3(.028,.036,.055);
        c*=1.+detail*(.19*(tone-.5)+.095*(wear-.5)-.10*max(seams.x,max(seams.y,seams.z)));
        c+=vec3(.49,.69,.92)*(fres*.28+.44*spec*direct);
        if(m>4.5){
          float pulse=.82+.18*cos(local.x*2.7+atan(local.z,local.y)*3.-lighting.y*1.6);
          c=mix(vec3(.09,.1,.13),mix(accent,vec3(1.),.52)*1.8,pulse*lighting.x);
        }
      }else if(m>5.5){
        float f=strata(pos*3.1);
        float g=strata(pos*18.);
        float rough=noise(pos*157.);
        float chalk=smoothstep(.42,.55,f+.20*g-.09);
        vec3 rock=mix(vec3(.325,.311,.289),vec3(.56,.555,.553),chalk);
        float cavity=smoothstep(1.16,2.01,dist);
        float facing=max(0.,dot(normalize(N+vec3(g-.5,f-.5,rough-.5)*.22*detail),L));
        float facet=m>6.5?.6:1.;
        float shade=(.085+.91*facing*(.12+.88*direct))*(.22+.78*cavity)*facet;
        c=rock*shade*(.77+.34*g+.13*rough)+vec3(.044,.045,.086);
        c+=fres*.023+smoothstep(.66,.73,g)*.078*facing*direct;
        c*=1.-.31*smoothstep(.68,.81,f);
        c=mix(vec3(.33,.344,.39)*(.21+.86*shade),c,detail);
        // Broken strata following the satellite, stable in object space.
        float vein=abs(fract(pos.y*3.+f*2.+g*.22)-.5);
        c*=1.-detail*.14*(1.-smoothstep(.0,.045,vein));
      }else{
        vec3 metal=m<.5?vec3(.071,.077,.106):m<1.5?vec3(.22,.235,.275):
          m<2.5?vec3(.89,.84,.68):m<3.5?accent:vec3(.51,.73,.81);
        vec3 panel=local*vec3(7.,23.,13.);
        float patch=hash(floor(panel));
        float line=smoothstep(.956,.99,fract(panel.x))+smoothstep(.935,.99,fract(panel.z));
        float wear=strata(local*36.);
        float pits=smoothstep(.66,.8,wear)*detail;
        metal=mix(metal,vec3(.12,.13,.15),pits*.6);
        float under=1.-.8*smoothstep(.4,1.52,1.95-length(pos.xz+vec2(.45,-.08)))*(1.-smoothstep(.1,.87,abs(local.y)));
        float ao=mix(under,1.,smoothstep(1.24,2.1,dist));
        c=metal*(.27+.11*direct+.89*light)*(.97+detail*(.15*patch-.08-.16*line))*ao;
        c+=vec3(.039,.042,.071)*(1.-ao*direct);
        float rivet=step(.82,fract(local.x*72.))*step(.74,fract(local.y*35.));
        if(local.x<-.7)c*=1.-.28*rivet*detail*(1.-smoothstep(.45,.81,abs(N.y)));
        float rail=abs(abs(local.z)-.252);
        if(local.x<.0 && abs(local.y)<.08){
          float stripe=1.-smoothstep(.004,.009,rail);
          c=mix(c,vec3(.69,.78,.85),stripe*.66*detail*smoothstep(.18,.22,fract(local.x*1.6)));
        }
        c+=.11*pow(max(0.,dot(N,normalize(L+vec3(0.,0.,1.)))),28.)*ao;
        if(m>4.5)c=vec3(.87,.91,1.)*ao*(.42+.58*detail)*lighting.x/.65;
      }
      // Sky bounce and atmospheric contrast loss link the model to its environment.
      c+=sky*(.035+.16*fres+.06*max(0.,N.y))*(1.-detail*.78);
      c=mix(c,sky,.18*(1.-detail));
      c=mix(c,vec3(.69,.61,1.),highlight*(.18+.65*fres));
      gl_FragColor=vec4(c,1.);
    }`,
  );
  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(program));
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  const buffer = gl.createBuffer();
  let geometryKey, shadowKey, vertices, cachedHull, cachedKey;
  const attributes = ["position", "normal", "material"].map((name) =>
    gl.getAttribLocation(program, name),
  );
  let drawModels;
  const uniform = (name) => gl.getUniformLocation(program, name);
  const orientation = uniform("orientation"),
    accent = uniform("accent");
  const limit = Math.min(
    4096,
    gl.getParameter(gl.MAX_TEXTURE_SIZE),
    gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),
  );
  const shadowPass = uniform("shadowPass");
  const shadowSize = Math.min(2048, limit);
  const shadowDepth = gl.createRenderbuffer();
  let shadow, shadowTime;
  return (w, h, time, state) => {
    const model = flightModel(state);
    const custom = model > 2;
    const hullKey = [model,state.equipment,custom && state.modules,custom && state.spread].join("/");
    // Imported poses change the shadows, but only procedural parts require
    // rebuilding the hull buffer. Keep empty slots for selection IDs.
    const key = hullKey + JSON.stringify(state.parts.map(p=>p.asset?null:p));
    const sceneKey = hullKey + JSON.stringify(state.parts);
    const {span, yaw, pitch, roll, framing, margin} = flightView(w,h,time,state);
    const pixels = span * margin*Math.min(w,h)*(.65+.007*state.zoom);
    gl.activeTexture(gl.TEXTURE2);
    const target = modelTarget(Math.max(1024, pixels*1.35), pixels > 1400 ? 4096 : 2048);
    const size = target.side;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.f);
    gl.viewport(0, 0, size, size);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(program);
    gl.uniform1i(uniform("customHull"), custom);
    gl.uniform1f(uniform("selection"), state.selectedPart ?? -1);
    gl.uniform1f(uniform("margin"), margin);
    gl.uniform2f(uniform("lighting"), state.lamps / 100, time);
    gl.uniform2f(uniform("assembly"), model === 3 ? -.25*time : model === 5 ? .19*time : 0,
      model === 4 ? .12*(1-Math.cos(1.7*time)) : 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    if (geometryKey !== key) {
      if (cachedKey !== hullKey) {
        cachedHull = flightMesh({...state,parts:[]},true);
        cachedKey = hullKey;
      }
      let data = cachedHull;
      if (state.parts.some(p=>!p.asset)) {
        const parts = flightMesh({...state,model:6,equipment:0},true);
        data = new Float32Array(cachedHull.length+parts.length);
        data.set(cachedHull);
        data.set(parts,cachedHull.length);
      }
      vertices = data.length / 7;
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      geometryKey = key;
    }
    if(!drawModels && state.parts.some(p=>p.asset))
      drawModels=createModelDrawer(gl,program,attributes);
    function drawScene() {
      if(vertices) {
        gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
        attributes.forEach((a,i)=>{
          gl.enableVertexAttribArray(a);
          gl.vertexAttribPointer(a,i===2?1:3,gl.FLOAT,false,28,i*12);
        });
        gl.drawArrays(gl.TRIANGLES,0,vertices);
      } else {
        gl.enableVertexAttribArray(attributes[0]);
        gl.enableVertexAttribArray(attributes[1]);
      }
      drawModels?.(state.parts);
    }
    gl.uniform1i(uniform("shadows"), 3);
    gl.uniform1f(uniform("texel"), 1 / shadowSize);
    gl.activeTexture(gl.TEXTURE3);
    if (!shadow) {
      shadow = makeTarget(shadowSize, shadowSize);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindRenderbuffer(gl.RENDERBUFFER, shadowDepth);
      gl.renderbufferStorage(
        gl.RENDERBUFFER,
        gl.DEPTH_COMPONENT16,
        shadowSize,
        shadowSize,
      );
      gl.bindFramebuffer(gl.FRAMEBUFFER, shadow.f);
      gl.framebufferRenderbuffer(
        gl.FRAMEBUFFER,
        gl.DEPTH_ATTACHMENT,
        gl.RENDERBUFFER,
        shadowDepth,
      );
    }
    if (shadowKey!==sceneKey || ((model>=3 && model<=5) && time !== shadowTime)) {
      shadowKey=sceneKey;
      shadowTime = time;
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, shadow.f);
      gl.viewport(0, 0, shadowSize, shadowSize);
      gl.clearColor(1, 1, 1, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform1i(shadowPass, 1);
      drawScene();
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.f);
      gl.viewport(0, 0, size, size);
      gl.uniform1i(shadowPass, 0);
    }
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, shadow.t);
    gl.uniform3f(orientation, yaw, pitch, roll);
    gl.uniform1f(uniform("framing"), framing / margin);
    gl.uniform3fv(accent, rgb(state.c4));
    gl.uniform1f(uniform("detail"), state.detail / 100);
    gl.uniform3fv(
      uniform("sky"),
      rgb(state.layout === 17 ? state.c3 : state.bg),
    );

    drawScene();
    for (const a of attributes) gl.disableVertexAttribArray(a);
    gl.disable(gl.DEPTH_TEST);
    target.resolve(true);
    return [span*margin, span];
  };
}
