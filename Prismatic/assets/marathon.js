"use strict";

// UESC Marathon. The beam runs along X. Each crust section has an exterior,
// a hollowed inner surface and independent fracture faces along its rim.
function marathonMesh(split = false) {
  // Reserve the typical hull once. The dynamic fallback keeps larger
  // revisions valid without building a multi-million-element JS array.
  let mesh = new Float32Array(150000 * 21), cursor = 0;
  let shellTag = 0;
  let seed = 211;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const TAU = Math.PI * 2;
  const { sin, cos, sqrt, abs, min, max } = Math;
  function vertex(p,nx,ny,nz,material) {
    mesh[cursor++]=p[0]; mesh[cursor++]=p[1]; mesh[cursor++]=p[2];
    mesh[cursor++]=nx; mesh[cursor++]=ny; mesh[cursor++]=nz;
    mesh[cursor++]=material;
  }
  function triangle(a, b, c, mat, flip = false) {
    if (flip) [b, c] = [c, b];
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2];
    const vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
    const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
    const length = Math.hypot(x,y,z);
    if (length < 1e-10) return;
    if(cursor+21>mesh.length){
      const larger=new Float32Array(mesh.length*2);
      larger.set(mesh);
      mesh=larger;
    }
    const nx=x/length,ny=y/length,nz=z/length,material=mat+shellTag;
    vertex(a,nx,ny,nz,material);
    vertex(b,nx,ny,nz,material);
    vertex(c,nx,ny,nz,material);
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
    if (split) shellTag = sign > 0 ? 640 : 648;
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
    if (split) shellTag = sign > 0 ? 640 : 648;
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
  shellTag = 0;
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
  return mesh.subarray(0,cursor);
}

// Shared projection for rendering and picking individual parts in the studio.
function flightView(w, h, time, state) {
  const model = flightModel(state);
  const custom = model > 2;
  const aspect = w / h;
  const k = Math.min(1, Math.max(0, (aspect-1)/.7));
  const wide = k*k*(3-2*k);
  const span = (custom && state.layout === 20 ? Math.min(1.28, Math.max(1, aspect)) : state.layout === 20
    ? Math.min(aspect*1.142,2.69)/Math.min(aspect,1)
    : (state.layout === 16 ? .88 : 1.124)*(.88+.41*wide)) *
    (isShipLayout(state.layout) ? .65+.0067*state.width : 1)*state.modelScale/100;
  let yaw = (state.yaw * Math.PI) / 180 + 0.112 * Math.sin(time * 0.23);
  let pitch = (state.pitch * Math.PI) / 180 + 0.06 * Math.sin(time * 0.3);
  let roll =
    (state.roll * Math.PI) / 180 +
    (state.layout === 17 ? 0.17 : 0.023) +
    0.032 * Math.sin(time * 0.42);

  // The field camera, picking, emitter positions and both mesh passes all
  // consume the same clock. A pose is reproducible even after seeking.
  let cx = [16,17].includes(state.layout) ? .133*wide : 0;
  let cy = state.layout===20 ? span*.022 : .013*Math.sin(time*.4)-(state.layout===16?.111:0);
  let action = 0;
  const ease = v => { const f=Math.max(0,Math.min(1,v)); return f*f*(3-2*f); };
  const a = time*Math.PI/8;
  const [mx,my,focus,kick]=state.interaction?.cursor ?? [0,0,0,0];
  const [vx,vy,charge]=state.interaction?.flow ?? [0,0,0];
  const [bass,mid,high,attack]=state.spectrum ?? [0,0,0,0];
  const steer=(from,to)=>from+(to-from)*focus;
  const limit=v=>Math.max(-1,Math.min(1,v));
  switch (state.layout) {
    case 32:
      roll+=.035*mid;
      break;
    case 33:
      roll+=.052*attack;
      break;
    case 35:
      action = ease(.5+.72*Math.sin(a-.74));
      action+=(1-action)*(.47*bass+.31*attack);
      action+=(1-action)*kick;
      cx = .08*wide*(.5-action);
      cy = .055*Math.cos(2*a);
      // Move across the track in its rotated frame.
      const lane=limit((.459*mx+.888*my)*3)*focus;
      cx+=.053*lane;
      cy+=.102*lane;
      pitch-=.24*lane+.11*(.459*vx+.888*vy);
      yaw -= .112*Math.sin(time*.23);
      roll += .056*Math.cos(a*2);
      break;
    case 36:
      cx = wide*.109*Math.sin(a+.45);
      cy = -.041*Math.cos(a);
      roll += .25*Math.sin(a);
      roll+=limit(mx*2)*.21*focus;
      roll+=.04*mid;
      cx+=.032*vx;
      break;
    case 37:
      action = steer(ease(.48+.62*Math.cos(a+.68)),ease(.5-my*1.65));
      action+=(1-action)*(.31*bass+.21*attack);
      action*=1-.88*charge;
      action+=(1-action)*kick;
      pitch += .16*(1-action);
      break;
    case 38:
      yaw += .38*Math.sin(a);
      roll -= .2*Math.sin(a);
      break;
    case 39:
      cx = wide*.13*Math.sin(a);
      cy = .043*Math.cos(a+.7);
      break;
    case 40:
      action = steer(ease(.53+.81*Math.cos(a+.3)),ease(.5+mx*1.16))*(1-kick);
      action+=(.27*bass+.18*attack)*(1-action);
      action+=(1-action)*charge;
      yaw -= .56*(1-action);
      roll += .16*Math.sin(a);
      break;
    case 41:
      action = ease(.5-.6*Math.cos(a));
      cx = wide*.06*Math.sin(2*a);
      cy = .12*action-.09;
      roll += .16*Math.cos(a*2+.6)*(1-action);
      roll+=.115*vx;
      break;
    case 42:
      // The mesh lattice and the indicators use the same slice coordinate.
      action = steer(.5+.5*Math.sin(a),.5+.5*limit((my-cy-state.modelY/200*Math.max(1,1/aspect))/.31));
      action+=(1-focus)*(.5-action)*(.36*mid+.18*high);
      yaw -= .43*Math.sin(a);
      break;
  }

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
  let margin = state.layout===40 && model===5 ? 1.22 : 1;
  for (const p of state.parts ?? []) {
    if (!p.hidden) margin = Math.max(margin, ((p.travelRadius??Math.hypot(p.x,p.y,p.z))+.5*Math.hypot(p.w,p.h,p.d))/58);
  }
  return {span, wide, yaw, pitch, roll, framing, margin, cx, cy, action};
}

// All directions are in camera space. Each orthonormal basis projects the
// moving hull into its own light view, including imported and detached parts.
function flightLights(layout) {
  const unit=v=>v.map(x=>x/Math.hypot(...v));
  function basis(v){
    const [x,y,z]=unit(v);
    const [a,,b]=unit([z,0,-x]);
    return [a,b*y,-x, 0,z*a-x*b,-y, b,-a*y,-z];
  }
  // Key direction, backlight direction, incident colour, scattered rim.
  const daylight=[[.78,.7,.32],[-.65,.32,-.72],[1.16,.98,.84],[1,.47,.21]];
  const orbit=[[-.64,.86,.43],[.38,-.72,-.5],[1,.99,1.08],[.25,.56,1]];
  const ice=[[-.58,.85,.39],[.83,-.27,-.55],[.76,1.05,1.24],[.24,1,.91]];
  const violet=[[.72,.8,.42],[-.62,-.52,-.65],[1,.96,1.1],[.51,.34,1]];
  const flare=[[-.58,.77,.44],[.71,-.34,-.62],[1.16,.93,.87],[1,.22,.07]];
  const profiles={
    16:daylight,17:orbit,19:ice,20:orbit,31:daylight,32:orbit,33:orbit,34:violet,
    35:daylight,36:orbit,37:flare,38:flare,39:ice,40:violet,41:flare,42:ice,
  };
  const [key,rim,sun,edge]=profiles[layout]||orbit;
  return {key:basis(key),rim:basis(rim),sun,edge};
}

function createShipPass(gl, compile, makeTarget, modelTarget, imports=true) {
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
    uniform vec2 assembly;
    uniform vec3 rig;
    uniform float selection;
    varying float highlight;
    uniform bool shadowPass;
    uniform mat3 projection;
    varying vec3 camera;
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
      if(material>=640.){
        // Keep every triangle in a crust fragment rigid, including chips.
        point.y+=(material<648.?1.:-1.)*rig.x*1.03;
        m=mod(material,8.);
      }else if(material>=512.){
        float blade=floor((material-512.)/8.);
        float a=blade*6.2831853/rig.y+.18;
        float release=smoothstep(.15*mod(blade,3.),.67+.15*mod(blade,3.),rig.x);
        point.yz+=vec2(cos(a),sin(a))*release*1.62;
        point.x+=release*(mod(blade,2.)-.5)*1.95;
        point.yz=turn(assembly.x)*point.yz;
        axis.yz=turn(assembly.x)*axis.yz;
        m=mod(material,8.);
      }else if(material>=16.){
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
      camera=p/(6.*margin);
      gl_Position=shadowPass?vec4(projection*camera,1.):vec4(p.xy*framing/6.,-camera.z,1.);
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
    ${wearGLSL}
    uniform bool customHull;
    uniform vec2 lighting;
    uniform vec4 probe;
    uniform float probeFocus;
    uniform vec3 rig;
    uniform vec2 plate;
    varying float highlight;
    uniform vec3 sky;
    uniform bool shadowPass;
    uniform sampler2D shadows,edgeMap,viewDepth;
    uniform mat3 keyView,edgeView;
    uniform vec3 sunlight,backlight;
    uniform float fit,footprint;
    ${imports ? "#define HAS_IMPORTS\nuniform bool imported,textured;" : "const bool imported=false;"}
    uniform sampler2D albedo;
    varying vec2 uv;
    varying vec3 tint;
    uniform float texel;
    varying vec3 camera;
    float depthAt(sampler2D map,vec2 p){
      vec2 d=texture2D(map,p).rg;
      return d.x+d.y/255.;
    }
    // Fractionally weighted PCF. Project the receiver plane through each
    // sample centre instead of applying a large fixed shadow offset.
    float visibility(sampler2D map,mat3 basis,vec3 N,float stepUV){
      vec3 nLight=basis*N;
      if(nLight.z>=0.)return 0.;
      vec3 q=(basis*camera)*.5+.5;
      vec2 slope=nLight.xy/max(.22,-nLight.z);
      vec2 f=fract(q.xy/stepUV-.5);
      float sum=0.;
      for(int j=-1;j<=2;j++)for(int i=-1;i<=2;i++){
        vec2 offset=vec2(float(i),float(j))-f;
        vec2 weight=2.-abs(offset);
        vec2 delta=offset*stepUV;
        float blocker=depthAt(map,q.xy+delta);
        float gap=blocker-q.z-dot(slope,delta);
        sum+=weight.x*weight.y*smoothstep(-.48,.08,gap/stepUV);
      }
      return sum/16.;
    }
    // Orthographic depth in camera space. Neighbours in front of a panel
    // occlude its sky hemisphere. Reject distant surfaces and empty pixels.
    float contact(vec3 N){
      vec2 uv=camera.xy*(.5*fit)+.5;
      vec2 axis=vec2(.73,.68345);
      float sum=0.;
      for(int i=0;i<16;i++){
        float t=(float(i)+.5)/16.;
        vec2 d=axis*(1.4*texel+.032*t*t);
        vec2 at=(floor((uv+d*fit)/(2.*texel))+.5)*2.*texel;
        vec3 dir=vec3((at-uv)/fit,.5-depthAt(viewDepth,at)-camera.z*.5);
        float r2=dot(dir,dir);
        float angle=(dot(dir,N)-.00016)*inversesqrt(r2+1.e-9);
        sum+=max(0.,angle-.09)/(1.+1450.*r2);
        axis=mat2(-.73737,.67549,-.67549,-.73737)*axis;
      }
      return max(.23,1.-sum*.168);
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
    // Integrate a periodic line across the pixel. At a grazing angle the
    // average tends to the duty cycle instead of blinking between 0 and 1.
    float lineIntegral(float p,float width){
      return floor(p)*width+min(fract(p),width);
    }
    float seam(float x,float width,float pixel){
      float halfPixel=.5*pixel;
      return (lineIntegral(x+halfPixel,width)-lineIntegral(x-halfPixel,width))/pixel;
    }
    void main(){
      vec4 texelColor=vec4(1.);
      // Avoid discard in the opaque variant so early depth testing can
      // reject hidden fragments before running the material shader.
      #ifdef HAS_IMPORTS
      if(imported && textured) {
        texelColor=texture2D(albedo,uv);
        if(texelColor.a<.5)discard;
      }
      if(shadowPass){
        float depth=gl_FragCoord.z*255.;
        gl_FragColor=vec4(floor(depth)/255.,fract(depth),0.,1.);
        return;
      }
      #endif
      vec3 N=normalize(n);
      if(N.z<0.)N=-N;
      vec3 L=-vec3(keyView[0].z,keyView[1].z,keyView[2].z);
      vec3 R=-vec3(edgeView[0].z,edgeView[1].z,edgeView[2].z);
      float direct=visibility(shadows,keyView,N,texel);
      float rim=visibility(edgeMap,edgeView,N,texel*2.);
      float access=contact(N);
      float skyView=.5+.5*N.y;
      float surfacePixel=footprint/max(.32,N.z);
      vec3 pos=local-vec3(2.3,0.,0.);
      float dist=length(pos);
      float light=max(0.,dot(N,L))*direct;
      float edge=max(0.,dot(N,R))*rim;
      vec3 halfKey=normalize(L+vec3(0.,0.,1.));
      vec3 halfRim=normalize(R+vec3(0.,0.,1.));
      float glow=max(0.,dot(N,halfKey)), glint=max(0.,dot(N,halfRim));
      vec3 irradiance=(vec3(.11,.124,.16)+skyView*.14+sky*.082)*access
        +(.68+.32*access)*(sunlight*light*1.04+backlight*edge*.66);
      float fres=pow(max(0.,1.-abs(N.z)),4.);
      vec3 c;
      if(imported && m>5.5){
        vec3 base=pow(max(tint,vec3(0.)),vec3(1./2.2))*texelColor.rgb;
        c=base*irradiance;
      }else if(customHull || imported){
        vec3 base=m<.5?vec3(.063,.075,.103):m<1.5?vec3(.265,.29,.34):
          m<2.5?vec3(.94,.91,.84):m<3.5?accent:vec3(.57,.65,.71);
        vec3 panel=local*vec3(3.,4.,4.);
        float tone=hash(floor(panel));
        float wear=noise(local*39.);
        vec3 seams=vec3(seam(-panel.x,.035,surfacePixel*3.),
          seam(-panel.y,.035,surfacePixel*4.),seam(-panel.z,.035,surfacePixel*4.));
        c=base*irradiance;
        c*=1.+detail*(.21*(tone-.5)+.098*(wear-.5)-.17*max(seams.x,max(seams.y,seams.z)));
        if(m>4.5){
          float pulse=.82+.18*cos(local.x*2.7+atan(local.z,local.y)*3.-lighting.y*1.6);
          c=mix(vec3(.09,.1,.13),mix(accent,vec3(1.),.52)*1.8,pulse*lighting.x);
        }
      }else if(m>5.5){
        float f=strata(pos*3.1);
        float g=strata(pos*18.);
        float rough=mix(noise(pos*157.),.5,smoothstep(.48,1.55,surfacePixel*157.));
        float chalk=smoothstep(.42,.55,f+.20*g-.09);
        vec3 rock=mix(vec3(.325,.311,.289),vec3(.56,.555,.553),chalk);
        float cavity=smoothstep(1.16,2.01,dist);
        float facing=max(0.,dot(normalize(N+vec3(g-.5,f-.5,rough-.5)*.22*detail),L));
        float facet=m>6.5?.6:1.;
        vec3 shade=(.125*access+sunlight*facing*direct*1.08+backlight*edge*.69)
          *(.28+.72*cavity)*facet*(.55+.45*access);
        c=rock*shade*(.77+.34*g+.13*rough)+vec3(.026,.034,.064)*access;
        c+=fres*.023*access+smoothstep(.66,.73,g)*.078*facing*direct;
        c*=1.-.31*smoothstep(.68,.81,f);
        c=mix(vec3(.33,.344,.39)*(.12*access+.86*shade),c,detail);
        // Broken strata following the satellite, stable in object space.
        float vein=abs(fract(pos.y*3.+f*2.+g*.22)-.5);
        c*=1.-detail*.14*(1.-smoothstep(.0,.045,vein));
      }else{
        vec3 metal=m<.5?vec3(.071,.077,.106):m<1.5?vec3(.22,.235,.275):
          m<2.5?vec3(.89,.84,.68):m<3.5?accent:vec3(.51,.73,.81);
        vec3 panel=local*vec3(7.,23.,13.);
        float patch=hash(floor(panel));
        float line=seam(-panel.x,.027,surfacePixel*7.)+seam(-panel.z,.038,surfacePixel*13.);
        float wear=strata(local*36.);
        float pits=smoothstep(.66,.8,wear)*detail;
        metal=mix(metal,vec3(.12,.13,.15),pits*.6);
        float under=1.-.8*smoothstep(.4,1.52,1.95-length(pos.xz+vec2(.45,-.08)))*(1.-smoothstep(.1,.87,abs(local.y)));
        float ao=mix(under,1.,smoothstep(1.24,2.1,dist));
        c=metal*irradiance*(.97+detail*(.15*patch-.08-.16*line))*ao;
        c+=vec3(.023,.03,.046)*access*(1.-ao*direct);
        float rivet=seam(-local.x*72.,.18,surfacePixel*72.)*seam(-local.y*35.,.26,surfacePixel*35.);
        if(local.x<-.7)c*=1.-.28*rivet*detail*(1.-smoothstep(.45,.81,abs(N.y)));
        float rail=abs(abs(local.z)-.252);
        if(local.x<.0 && abs(local.y)<.08){
          float aa=.0025+.42*surfacePixel;
          float stripe=(1.-smoothstep(.0065-aa,.0065+aa,rail))*min(1.,.013/surfacePixel);
          c=mix(c,vec3(.69,.78,.85),stripe*.66*detail*smoothstep(.18,.22,fract(local.x*1.6)));
        }
        if(m>4.5)c=vec3(.87,.91,1.)*ao*(.42+.58*detail)*lighting.x/.65;
      }
      // Sky bounce and atmospheric contrast loss link the model to its environment.
      c+=sky*(.035+.16*fres+.06*max(0.,N.y))*(1.-detail*.78);
      c=mix(c,sky,.18*(1.-detail));
      if(imported || m<4.5 || m>5.5){
        vec3 seams=abs(fract(local*vec3(3.,4.,4.))-.5);
        float joint=smoothstep(.43,.5,max(seams.x,max(seams.y,seams.z)));
        bool stone=!imported && m>5.5;
        float pixel=.23*surfacePixel;
        c=filteredWear(c,local*.23,stone?.24:.51*joint,light+.3*edge,stone?.08:.83,pixel);
        // Broad reflection on paint, tighter highlights along bare metal
        // and chamfers. Backscatter fades inside contact shadows.
        float metal=stone?.05:((m<1.5||abs(m-4.)<.5)?1.:.44);
        float gloss=mix(21.,85.,metal)*(1.-.46*uDirt);
        vec3 spec=sunlight*direct*(pow(glow,gloss)+.24*pow(glow,9.))
          +backlight*rim*(pow(glint,gloss*.66)*1.24+.32*pow(glint,9.));
        c+=access*(spec*(.036+.41*metal)+(.04+.12*metal)*fres*sunlight*skyView);
        c+=backlight*access*edge*(.16+.38*fres);
        vec3 reflection=reflect(vec3(0.,0.,-1.),N);
        float horizon=1.-smoothstep(.015,.16+.09*uDirt,abs(reflection.y+.28));
        float strip=1.-smoothstep(.018,.19,abs(reflection.y-.78));
        c+=access*metal*(1.-.56*uDirt)*(.09*backlight*horizon+.134*sunlight*strip);
        c*=.77+.23*access;
        // Roll the shoulder off on bright ceramic while preserving signal lamps.
        vec3 excess=max(c-.77,0.);
        c=min(c,vec3(.77))+excess/(1.+excess*3.9);
      }
      if(!imported && rig.z>=31. && rig.z<=42.){
        if(m<4.5)c+=accent*fres*.14*access;
        if(rig.z==36. || rig.z==39. || rig.z==32.)
          c=c*vec3(.68,.81,1.)+vec3(.15,.55,.98)*(.24*fres+.108*max(0.,-N.y))*access;
        if(rig.z==38.) c+=vec3(.97,.035,.23)*(.32*fres+.22*max(0.,-N.x))*access;
      }
      if(!imported && rig.z==37.){
        float furnace=exp(-abs(pos.y)*1.7)*rig.x;
        c=c*vec3(1.,.79,.65)+vec3(1.,.25,.04)*furnace*(.38+fres);
        if(m>2.5 && m<3.5)c+=accent*rig.x*.43;
      }else if(!imported && rig.z==41.){
        c=c*vec3(.64,.48,.68)+vec3(.8,.09,.18)*(.39*fres+.26*max(0.,-N.y))*access;
        if(m>4.5)c+=vec3(.93,.65,.36)*lighting.x;
      }else if(!imported && rig.z==42.){
        // The lattice rotates with the part, the plane travels in film space.
        float depth=(.5-gl_FragCoord.y/plate.x)*plate.y-(rig.x-.5)*.62;
        vec3 grid=vec3(local.x+local.z,local.y-local.x,local.z-local.y)*5.+.063;
        float aa=surfacePixel*7.;
        float lattice=max(seam(grid.x,.126,aa),max(seam(grid.y,.126,aa),seam(grid.z,.126,aa)));
        vec3 xray=accent*(.095+.23*direct+.52*lattice+.48*fres);
        c=mix(xray,c,smoothstep(-.002,.002,depth));
        c+=accent*exp(-abs(depth)*147.);
        // A held probe reverses the cutaway locally, revealing the other
        // side of the material boundary without moving the model.
        float lens=length(camera.xy*probe.w-probe.xy);
        float mask=1.-smoothstep(.082,.091,lens);
        c=mix(c,xray,probeFocus*mask*smoothstep(-.006,.008,depth));
      }
      if(probe.z>0.){
        // Camera-space inspection lamp. The glint follows each face normal,
        // preserving occlusion in joints and the roughness of exposed rock.
        vec3 delta=vec3(probe.xy-camera.xy*probe.w,.145-.063*camera.z);
        float falloff=.016/(.017+dot(delta.xy,delta.xy)*1.46);
        vec3 lamp=normalize(delta);
        float diffuse=max(0.,dot(N,lamp));
        float spec=pow(max(0.,dot(N,normalize(lamp+vec3(0.,0.,1.)))),m>5.5?7.:42.);
        vec3 hue=mix(accent,vec3(.93,.95,1.),.54);
        c+=hue*falloff*probe.z*access*(diffuse*(.14+.27*c)+spec*(m>5.5?.09:.47));
      }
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
  // The three depth maps need identical vertex motion, but no normal,
  // colour or texture work on opaque hulls. Share attribute locations
  // so switching programs does not require a second copy of the mesh.
  const depthProgram=gl.createProgram();
  const depthFragment=compile(gl.FRAGMENT_SHADER,`
    precision highp float;
    void main(){
      float depth=gl_FragCoord.z*255.;
      gl_FragColor=vec4(floor(depth)/255.,fract(depth),0.,1.);
    }`);
  gl.attachShader(depthProgram,vs);
  gl.attachShader(depthProgram,depthFragment);
  for(const name of ["position","material"])
    gl.bindAttribLocation(depthProgram,gl.getAttribLocation(program,name),name);
  gl.linkProgram(depthProgram);
  gl.deleteShader(depthFragment);
  if(!gl.getProgramParameter(depthProgram,gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(depthProgram));
  const depthLoc=Object.fromEntries(["shadowPass","projection","orientation","margin","assembly","rig"]
    .map(name=>[name,gl.getUniformLocation(depthProgram,name)]));
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  const buffer = gl.createBuffer();
  const depthIndices = gl.drawBuffers ? gl.createBuffer() : null;
  // Flat shading splits vertices at every face. The three depth passes
  // only need position and motion tag. Reuse matching vertices in the
  // original buffer, retaining triangle order and exact float bits.
  function indexDepth(data) {
    const bits=new Uint32Array(data.buffer,data.byteOffset,data.length);
    const indices=new Uint32Array(data.length/7);
    const recent=new Int32Array(16384).fill(-1);
    for(let i=0,v=0;i<bits.length;i+=7,v++){
      const hash=Math.imul(bits[i],31)^Math.imul(bits[i+1],131)^bits[i+2];
      const slot=(hash^(hash>>>16))&16383;
      const prev=recent[slot],j=prev*7;
      if(prev>=0 && bits[i]===bits[j] && bits[i+1]===bits[j+1] &&
         bits[i+2]===bits[j+2] && bits[i+6]===bits[j+6]){
        indices[v]=prev;
      }else{
        recent[slot]=indices[v]=v;
      }
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,depthIndices);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null);
  }
  let geometryKey, shadowKey, vertices, cachedHull, cachedKey;
  const attributes = ["position", "normal", "material"].map((name) =>
    gl.getAttribLocation(program, name),
  );
  let drawModels;
  const uniforms=new Map();
  function uniform(name){
    if(!uniforms.has(name)) uniforms.set(name,gl.getUniformLocation(program,name));
    return uniforms.get(name);
  }
  const orientation = uniform("orientation"),
    accent = uniform("accent");
  const limit = Math.min(
    4096,
    gl.getParameter(gl.MAX_TEXTURE_SIZE),
    gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),
  );
  const shadowPass = uniform("shadowPass");
  const shadowSize = Math.min(2048, limit);
  const depthMaps = [];
  return (w, h, time, state, view) => {
    const model = flightModel(state);
    const custom = model > 2;
    const rig = state.layout===37 || state.layout===40 ? state.layout : 0;
    const hullKey = [model,state.equipment,custom && state.modules,custom && state.spread,rig].join("/");
    // Imported poses change the shadows, but only procedural parts require
    // rebuilding the hull buffer. Keep empty slots for selection IDs.
    const key = hullKey + JSON.stringify(state.parts.map(p=>p.asset?null:p));
    const sceneKey = hullKey + JSON.stringify(state.parts);
    const {span, yaw, pitch, roll, framing, margin, action} = view;
    const pixels = span * margin*Math.min(w,h)*(.65+.007*state.zoom);
    gl.activeTexture(gl.TEXTURE2);
    // MSAA smooths silhouettes, supersampling also resolves shading and decals.
    const target = modelTarget(Math.max(1024,pixels*1.88),pixels>1400 ? 4096 : 2048);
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
    const pointer=state.interaction?.cursor;
    const focus=state.interaction?.flow?.[2]??0;
    if(pointer){
      const x=pointer[0]-view.cx-state.modelX/200*Math.max(1,w/h);
      const y=pointer[1]-view.cy-state.modelY/200*Math.max(1,h/w);
      gl.uniform4f(uniform("probe"),x,-y,pointer[2]*.74+focus*.36,span*framing*margin*.5);
    }else gl.uniform4f(uniform("probe"),0,0,0,1);
    gl.uniform1f(uniform("probeFocus"),focus);
    gl.uniform3f(uniform("rig"), action, state.modules, state.layout);
    if(state.layout===42) gl.uniform2f(uniform("plate"),size,span*margin);
    const spin=model===3 ? -.25*time : model===5 ? .19*time : 0;
    const slide=model===4 ? .12*(1-Math.cos(1.7*time)) : 0;
    gl.uniform2f(uniform("assembly"),spin,slide);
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
      if(depthIndices && vertices)indexDepth(data);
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
    gl.uniform3f(orientation,yaw,pitch,roll);
    gl.uniform1f(uniform("framing"),framing/margin);
    gl.uniform1f(uniform("fit"),framing);
    gl.uniform1f(uniform("footprint"),12*margin/(framing*Math.max(1,pixels)));
    const {key:keyView,rim,sun,edge}=flightLights(state.layout);
    gl.uniformMatrix3fv(uniform("keyView"),false,keyView);
    gl.uniformMatrix3fv(uniform("edgeView"),false,rim);
    gl.uniform3fv(uniform("sunlight"),sun);
    gl.uniform3fv(uniform("backlight"),edge);
    gl.uniform1f(uniform("texel"),1/shadowSize);
    const pose=[state.layout,yaw,pitch,roll,framing,margin,action,
      model>=3 && model<=5 ? time : 0].join("/")+"|"+sceneKey;
    // The light and view depth passes see exactly the same geometry and
    // cutouts. Reuse all three when only paint, film or overlay settings change.
    const update=pose!==shadowKey;
    const maps=[
      [3,"shadows",keyView,shadowSize],
      [6,"edgeMap",rim,shadowSize/2],
      [7,"viewDepth",[framing,0,0,0,framing,0,0,0,-1],shadowSize/2],
    ];
    // Imported meshes can use alpha cutouts. Keep the original depth path
    // for those scenes so transparent texels never cast a solid shadow.
    const opaque=update && vertices && !state.parts.some(p=>p.asset);
    const projection=opaque?depthLoc.projection:uniform("projection");
    if(opaque){
      if(depthIndices)gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,depthIndices);
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      for(const i of [0,2]){
        gl.enableVertexAttribArray(attributes[i]);
        gl.vertexAttribPointer(attributes[i],i===0?3:1,gl.FLOAT,false,28,i*12);
      }
      gl.useProgram(depthProgram);
      gl.uniform1i(depthLoc.shadowPass,1);
      gl.uniform3f(depthLoc.orientation,yaw,pitch,roll);
      gl.uniform1f(depthLoc.margin,margin);
      gl.uniform3f(depthLoc.rig,action,state.modules,state.layout);
      gl.uniform2f(depthLoc.assembly,spin,slide);
    }else if(update) gl.uniform1i(shadowPass,1);
    for(const [unit,name,basis,side] of maps) {
      gl.activeTexture(gl.TEXTURE0+unit);
      let map=depthMaps[unit];
      if(!map) {
        map=depthMaps[unit]=makeTarget(side,side);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
        const depth=gl.createRenderbuffer();
        gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
        gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,side,side);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,
          gl.RENDERBUFFER,depth);
      }
      if(update) {
        gl.bindTexture(gl.TEXTURE_2D,null);
        gl.bindFramebuffer(gl.FRAMEBUFFER,map.f);
        gl.viewport(0,0,side,side);
        gl.clearColor(1,1,1,1);
        gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        gl.uniformMatrix3fv(projection,false,basis);
        if(opaque && depthIndices)gl.drawElements(gl.TRIANGLES,vertices,gl.UNSIGNED_INT,0);
        else if(opaque) gl.drawArrays(gl.TRIANGLES,0,vertices);
        else drawScene();
      }
      gl.activeTexture(gl.TEXTURE0+unit);
      gl.bindTexture(gl.TEXTURE_2D,map.t);
    }
    shadowKey=pose;
    if(opaque){
      if(depthIndices)gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null);
      gl.useProgram(program);
    }
    for(const [unit,name] of maps) gl.uniform1i(uniform(name),unit);
    gl.bindFramebuffer(gl.FRAMEBUFFER,target.f);
    gl.viewport(0,0,size,size);
    gl.uniform1i(shadowPass,0);
    gl.uniform3fv(accent, rgb(state.c4));
    gl.uniform1f(uniform("detail"), state.detail / 100);
    gl.uniform1f(uniform("uDirt"), state.dirt / 100);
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
