"use strict";

function createRenderer(canvas, brush, preserveDrawingBuffer=true) {
  const options = {
    alpha: false,
    depth: false, // Only offscreen model targets need a depth attachment.
    powerPreference: "high-performance",
    antialias: false,
    preserveDrawingBuffer,
  };
  const gl = canvas.getContext("webgl2", options) || canvas.getContext("webgl", options);
  if (!gl)
    throw Error("WebGL недоступен. Включите аппаратное ускорение в браузере.");
  function sh(type, src, defer=false) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!defer && !gl.getShaderParameter(s, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(s));
    return s;
  }
  const vs = sh(gl.VERTEX_SHADER, vertex);
  const parallel=gl.getExtension("KHR_parallel_shader_compile");
  const pending=new Map();
  function link(src) {
    const p = gl.createProgram();
    const f = sh(gl.FRAGMENT_SHADER, src, true);
    gl.attachShader(p, vs);
    gl.attachShader(p, f);
    gl.linkProgram(p);
    return {p,f};
  }
  function program(src) {
    const {p,f}=pending.get(src)??link(src);
    pending.delete(src);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS))
      throw Error(gl.getShaderInfoLog(f)||gl.getProgramInfoLog(p));
    gl.deleteShader(f);
    return p;
  }
  const bp = program(blurFragment);
  let standard, objects, packages, packPass, anomalies;
  const signals = new Map();
  const b = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
    gl.STATIC_DRAW,
  );
  function uniforms(program) {
    const loc = {};
    for (const k of [
      "Res",
      "Time",
      "Layout",
      "X",
      "Y",
      "Angle",
      "Curve",
      "Width",
      "Zoom",
      "Grain",
      "Dirt",
      "Density",
      "Mono",
      "Warp",
      "Ship",
      "Site",
      "Placement",
      "Aperture",
      "Pose",
      "Touch",
      "Hit",
      "Flow",
      "Sound",
      "Drops[0]",
      "Keys[0]",
      "DropShape[0]",
      "EchoA",
      "EchoB",
      "Basis",
      "Engines",
      "Vanes",
      "Orbit",
      "Samples",
      "Objects",
      "Motion",
      "Plastic",
      "Metal",
      "Pack",
      "Crop",
      "Clock",
      "Bright",
      "Seed",
      "Bg",
      "C1",
      "C2",
      "C3",
      "C4",
      "C5",
    ])
      loc[k] = gl.getUniformLocation(program, "u" + k);
    return loc;
  }
  const bl = {
    res: gl.getUniformLocation(bp, "uRes"),
    step: gl.getUniformLocation(bp, "uStep"),
    image: gl.getUniformLocation(bp, "uImage"),
  };
  const attrs = new Map([
    [bp, gl.getAttribLocation(bp, "a")],
  ]);
  const still=[0,0,0,0],expired=[0,0,3,0];
  function variantProgram(source) {
    const p = program(source);
    attrs.set(p, gl.getAttribLocation(p, "a"));
    return {p, loc: uniforms(p)};
  }
  function use(p) {
    gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    const a = attrs.get(p);
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  }
  function createLinearTexture() {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return texture;
  }
  gl.activeTexture(gl.TEXTURE1);
  const warpTex = createLinearTexture();
  let shipPass, importedPass, bakeScenery, mercury, clavier;
  let warpUploaded = -1, warpSource;
  let targets = [],
    tw = 0,
    th = 0;
  function release() {
    for (const q of targets) {
      gl.deleteFramebuffer(q.f);
      gl.deleteTexture(q.t);
    }
    targets = [];
    tw = th = 0;
  }
  function target(w, h) {
    const t = createLinearTexture();
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      w,
      h,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      null,
    );
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      t,
      0,
    );
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      gl.deleteFramebuffer(f);
      gl.deleteTexture(t);
      throw Error("Не удалось создать буфер размытия.");
    }
    return { t, f };
  }
  // The models draw offscreen. Canvas antialiasing only affects the final
  // full-screen quad, so resolve coverage here, before grain and typography.
  const limit = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE),
    gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
  const samples = format => gl.getInternalformatParameter(gl.RENDERBUFFER, format, gl.SAMPLES);
  let msaa = !!gl.blitFramebuffer && samples(gl.RGBA8).includes(4)
    && samples(gl.DEPTH_COMPONENT16).includes(4);
  let surface;
  function modelTarget(pixels, fallback) {
    // Share one color/depth pair across the mutually exclusive mesh passes.
    const side = Math.min(limit, msaa ? Math.min(2560, Math.ceil(pixels / 128) * 128) : fallback);
    if (surface?.side === side) return surface;
    surface?.dispose();
    surface = null;
    const resolved = target(side, side);
    const f = msaa ? gl.createFramebuffer() : resolved.f;
    const attachments = [];
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    function attach(slot, format) {
      const rb = gl.createRenderbuffer();
      attachments.push(rb);
      gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
      if (msaa) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, format, side, side);
      else gl.renderbufferStorage(gl.RENDERBUFFER, format, side, side);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, slot, gl.RENDERBUFFER, rb);
    }
    function dispose() {
      for (const rb of attachments) gl.deleteRenderbuffer(rb);
      if (f !== resolved.f) gl.deleteFramebuffer(f);
      gl.deleteTexture(resolved.t);
      gl.deleteFramebuffer(resolved.f);
    }
    if (msaa) attach(gl.COLOR_ATTACHMENT0, gl.RGBA8);
    attach(gl.DEPTH_ATTACHMENT, gl.DEPTH_COMPONENT16);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      dispose();
      if (!msaa) throw Error("Недоступен буфер глубины модели");
      msaa = false;
      return modelTarget(pixels, fallback);
    }
    function resolve(mipmaps) {
      if (msaa) {
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, f);
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, resolved.f);
        gl.blitFramebuffer(0,0,side,side, 0,0,side,side, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, resolved.t);
      if (mipmaps) gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER,
        mipmaps ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    }
    return surface = {f, side, resolve, dispose};
  }
  function pass(input, output, w, h, dx, dy) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, output);
    use(bp);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, input);
    gl.uniform1i(bl.image, 0);
    gl.uniform2f(bl.res, w, h);
    gl.uniform2f(bl.step, dx, dy);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  return {
    gl,
    // Queue the next tour shader without synchronously querying its status.
    // The usual program path validates it before first use.
    prepare(layout) {
      if(!parallel)return;
      let src;
      if(isSignal(layout)||isStudy(layout)){
        if(!signals.has(layout))src=(isSignal(layout)?signalFragments:studyFragments)[layout];
      }else if(isObject(layout)){if(!objects)src=objectFragment;}
      else if(isPackage(layout)){if(!packages)src=packFragment;}
      else if(isAnomaly(layout)){if(!anomalies)src=anomalyFragment;}
      else if(!standard)src=fragment;
      if(src && !pending.has(src))pending.set(src,link(src));
    },
    dispose() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
    draw(w, h, t, state, activeBrush=brush) {
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
      if (state.layout === 24) state = {...state, layout: sceneId(state)};
      const flight = flightModel(state);
      const pack = isPackage(state.layout);
      let crop, shipSpan = [0,0];
      if (!flight && !pack && surface) {
        surface.dispose();
        surface = null;
      }
      if (pack) {
        packPass ??= createPackPass(gl, sh, target, modelTarget);
        crop = packPass(w, h, t, state.layout===46 ? {...state,layout:24,submerged:true} : state);
      }
      const signal = isSignal(state.layout);
      const view = flight || signal ? flightView(w,h,t,state) : null;
      if (flight) {
        const pass = state.parts.some(p=>p.asset)
          ? (importedPass ??= createShipPass(gl, sh, target, modelTarget, true))
          : (shipPass ??= createShipPass(gl, sh, target, modelTarget, false));
        shipSpan = pass(w, h, t, state, view);
      }
      const scenery=hasScenery(state.layout);
      if(scenery) {
        bakeScenery ??= createScenery(gl,sh,target,limit);
        bakeScenery(state);
      }
      gl.activeTexture(gl.TEXTURE0);
      gl.viewport(0, 0, w, h);
      const blur = state.blur > 0;
      if (blur && (tw !== w || th !== h)) {
        release();
        targets.push(target(w, h));
        targets.push(target(w, h));
        tw = w;
        th = h;
      } else if (!blur && targets.length) release();
      gl.bindFramebuffer(gl.FRAMEBUFFER, blur ? targets[0].f : null);
      const studio = isObject(state.layout);

      let variant;
      if (signal || isStudy(state.layout)) {
        if (!signals.has(state.layout)) {
          const sources=signal ? signalFragments : studyFragments;
          signals.set(state.layout,variantProgram(sources[state.layout]));
        }
        variant = signals.get(state.layout);
      }
      else if (studio) variant = objects ??= variantProgram(objectFragment);
      else if (pack) variant = packages ??= variantProgram(packFragment);
      else if (isAnomaly(state.layout)) variant = anomalies ??= variantProgram(anomalyFragment);
      else variant = standard ??= variantProgram(fragment);
      const {loc} = variant;
      use(variant.p);
      if(state.layout===50){
        clavier??=createClavier();
        gl.uniform4fv(loc["Keys[0]"],clavier(t,state,w/h));
      }
      if(state.layout===38){
        mercury??=createMercury();
        const drops=mercury(w,h,t,state,view);
        gl.uniform4fv(loc["Drops[0]"],drops.points);
        gl.uniform4fv(loc["DropShape[0]"],drops.material);
      }
      if(isAnomaly(state.layout) || isStudy(state.layout)){
        const input=state.interaction;
        if(loc.Sound)gl.uniform4f(loc.Sound,...(state.spectrum??still));
        gl.uniform4f(loc.Touch,...(input?.cursor??still));
        gl.uniform4f(loc.Hit,...(input?.hit??expired));
        if(loc.Flow)gl.uniform4f(loc.Flow,...(input?.flow??still));
        if(loc.EchoA)gl.uniform4f(loc.EchoA,...(input?.echoA??expired));
        if(loc.EchoB)gl.uniform4f(loc.EchoB,...(input?.echoB??expired));
      }
      if ((state.layout === 32 && flight) || signal) {
        // Project the two axes containing the engine centres with the same
        // rotations as the hull vertex shader, including canvas Y inversion.
        const {yaw, pitch, roll, cx, cy, action, span, framing} = view;
        const {cos, sin} = Math;
        const screen = (x,z) => [x*cos(roll)+z*sin(pitch)*sin(roll),
          -x*sin(roll)+z*sin(pitch)*cos(roll)];
        const axis = screen(cos(yaw),sin(yaw));
        if (signal) {
          const cross = screen(-sin(yaw),cos(yaw));
          const k = span*framing/12;
          gl.uniform4f(loc.Pose,cx,cy,action,k);
          gl.uniform4f(loc.Basis,...axis,...cross);
          if (state.layout===40) gl.uniform4f(loc.Vanes,-sin(roll)*cos(pitch),
            -cos(roll)*cos(pitch),flight===5 ? state.modules : 0,2.38+state.spread*.0177);
          gl.uniform3f(loc.Engines,4.16+.12*(1-cos(1.7*t)),1.02+state.spread*.0138,
            flight===4 ? state.lamps/100 : 0);
        } else gl.uniform3f(loc.Aperture,...axis,(2.34+state.spread*.0135-1.11)/12);
      }
      if (studio) {
        // Uniform bounds prevent excessive inlining of the full ray marcher
        // on drivers that eagerly unroll nested constant-count loops.
        gl.uniform1i(loc.Samples,isStudy(state.layout)?2:4);
        gl.uniform1i(loc.Objects,state.layout===27?3:1);
        gl.uniform2f(loc.Plastic, state.gloss / 100, state.relief / 100);
        gl.uniform1f(loc.Metal, state.metal / 100);
      }
      if (studio || pack) {
        const phase = Math.acos(1 - state.opening / 50) + t * .94;
        gl.uniform2f(loc.Motion, state.kinetic ? .5 - .5 * Math.cos(phase) : 0, phase);
      }
      if (studio)
        gl.uniform3f(
          loc.Orbit,
          ...[state.yaw, state.pitch, state.roll].map(
            (v) => (v * Math.PI) / 180,
          ),
        );
      if (pack) {
        gl.uniform1i(loc.Pack, 2);
        gl.uniform1f(loc.Crop, crop);
        if (state.layout === 29) {
          const now = new Date();
          gl.uniform2f(loc.Clock, (now.getHours() % 12 + now.getMinutes() / 60) / 12, now.getMinutes() / 60);
        }
      }
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, warpTex);
      if (warpSource !== activeBrush || warpUploaded !== activeBrush.revision) {
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          activeBrush.size,
          activeBrush.size,
          0,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          activeBrush.encode(),
        );
        warpSource = activeBrush;
        warpUploaded = activeBrush.revision;
      }
      gl.uniform1i(loc.Warp, 1);
      gl.uniform1i(loc.Ship, flight ? 2 : 1);
      gl.uniform1i(loc.Site, scenery ? 5 : 1);
      gl.uniform4f(loc.Placement, state.modelX / 100, state.modelY / 100, ...shipSpan);
      gl.uniform1f(loc.Mono, Number(state.monochrome));
      gl.uniform1f(loc.Density, state.density / 100);
      gl.uniform2f(loc.Res, w, h);
      gl.uniform1f(loc.Time, t);
      gl.uniform1f(loc.Layout, state.layout);
      for (const k of [
        "x",
        "y",
        "angle",
        "curve",
        "width",
        "zoom",
        "grain",
        "dirt",
        "seed",
      ])
        gl.uniform1f(loc[k[0].toUpperCase() + k.slice(1)], state[k] / 100);
      gl.uniform1f(loc.Bright, state.brightness / 100);
      for (const k of Object.keys(colors))
        gl.uniform3fv(loc[k[0].toUpperCase() + k.slice(1)], rgb(state[k]));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (blur) {
        const step = (state.blur / 100) * h * 0.0035;
        pass(targets[0].t, targets[1].f, w, h, step / w, 0);
        pass(targets[1].t, null, w, h, 0, step / h);
      }
    },
  };
}
