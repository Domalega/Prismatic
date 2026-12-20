"use strict";

function createRenderer(canvas, brush) {
  const options = {
    alpha: false,
    antialias: false,
    preserveDrawingBuffer: true,
  };
  const gl = canvas.getContext("webgl2", options) || canvas.getContext("webgl", options);
  if (!gl)
    throw Error("WebGL недоступен. Включите аппаратное ускорение в браузере.");
  function sh(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(s));
    return s;
  }
  const vs = sh(gl.VERTEX_SHADER, vertex);
  function program(src) {
    const p = gl.createProgram();
    const f = sh(gl.FRAGMENT_SHADER, src);
    gl.attachShader(p, vs);
    gl.attachShader(p, f);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS))
      throw Error(gl.getProgramInfoLog(p));
    gl.deleteShader(f);
    return p;
  }
  const pr = program(fragment),
    bp = program(blurFragment);
  let objects, packages, packPass;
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
      "Density",
      "Mono",
      "Warp",
      "Ship",
      "Placement",
      "Orbit",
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
  const standard = uniforms(pr);
  const bl = {
    res: gl.getUniformLocation(bp, "uRes"),
    step: gl.getUniformLocation(bp, "uStep"),
    image: gl.getUniformLocation(bp, "uImage"),
  };
  const attrs = new Map([
    [pr, gl.getAttribLocation(pr, "a")],
    [bp, gl.getAttribLocation(bp, "a")],
  ]);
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
  let shipPass;
  let warpUploaded = -1;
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
    dispose() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
    draw(w, h, t, state) {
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
        crop = packPass(w, h, t, state);
      }
      if (flight) {
        shipPass ??= createShipPass(gl, sh, target, modelTarget);
        shipSpan = shipPass(w, h, t, state);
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

      if (studio && !objects) {
        const p = program(objectFragment);
        objects = { p, loc: uniforms(p) };
        attrs.set(p, gl.getAttribLocation(p, "a"));
      }
      if (pack && !packages) {
        const p = program(packFragment);
        packages = { p, loc: uniforms(p) };
        attrs.set(p, gl.getAttribLocation(p, "a"));
      }
      const variant = studio ? objects : pack ? packages : null;
      const loc = variant?.loc ?? standard;
      use(variant?.p ?? pr);
      if (studio) {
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
      if (warpUploaded !== brush.revision) {
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          brush.size,
          brush.size,
          0,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          brush.encode(),
        );
        warpUploaded = brush.revision;
      }
      gl.uniform1i(loc.Warp, 1);
      gl.uniform1i(loc.Ship, flight ? 2 : 1);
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
