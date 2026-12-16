/* Palace Creeps — live chrome
   Native WebGL; the original artwork is the texture and alpha mask.
   No dependencies, extra media, or changes to the wireframe globe. */
(() => {
  "use strict";
  const hero = document.getElementById("hero");
  const mount = hero?.querySelector(".hero-logo");
  const image = mount?.querySelector(".chrome img");
  if (!image) return;

  const canvas = document.createElement("canvas");
  canvas.className = "liquid-canvas";
  canvas.setAttribute("aria-hidden", "true");
  const gl = canvas.getContext("webgl", {
    alpha: true, premultipliedAlpha: false, antialias: false,
    depth: false, stencil: false, powerPreference: "low-power"
  });
  if (!gl) return; // Original chrome image remains visible.

  const vertex = `
    attribute vec2 a_position;
    varying vec2 v_uv;
    void main() {
      gl_Position = vec4(a_position, 0.0, 1.0);
      v_uv = vec2(a_position.x * 0.5 + 0.5, 0.5 - a_position.y * 0.5);
    }
  `;
  const fragment = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    uniform sampler2D u_logo;
    uniform float u_aspect;
    uniform float u_time;
    uniform vec2 u_pointer;
    uniform float u_presence;
    uniform float u_energy;
    uniform float u_mobile;
    varying vec2 v_uv;

    void main() {
      vec2 uv = v_uv;
      vec4 original = texture2D(u_logo, uv);
      if (original.a < 0.004) {
        gl_FragColor = vec4(0.0);
        return;
      }

      // Work in units of logo height so wide and stacked artwork behave alike.
      vec2 p = vec2(uv.x * u_aspect, uv.y);
      vec2 d = (uv - u_pointer) * vec2(u_aspect, 1.0);
      float distanceToPointer = length(d);
      float local = exp(-2.6 * dot(d, d)) * u_presence;
      float movement = local * (0.52 + 0.48 * u_energy);

      // Very small continuous changes in the metal, stronger near the cursor.
      float clock = u_time;
      vec2 idle = vec2(
        sin(p.y * 9.0 + p.x * 4.5 + clock * 0.72),
        cos(p.x * 5.0 - p.y * 7.0 - clock * 0.60)
      ) * mix(0.0018, 0.0030, u_mobile);
      float wave = sin(distanceToPointer * 14.0 - clock * 2.1 + d.y * 3.0);
      vec2 ripple = vec2(wave, cos(d.x * 9.0 + d.y * 8.0 - clock * 1.4))
                  * (0.016 * movement);
      vec2 displacement = (idle + ripple) / vec2(u_aspect, 1.0);
      vec4 shifted = texture2D(u_logo, clamp(uv + displacement, 0.0, 1.0));
      // Preserve the exact outer silhouette; don't sample through transparent edges.
      float interior = smoothstep(0.70, 0.97, shifted.a)
                     * smoothstep(0.70, 0.97, original.a);
      vec3 metal = mix(original.rgb, shifted.rgb, interior * (0.40 + 0.55 * movement));

      // Sweep a narrow, soft specular reflection through the existing metal.
      // A darker neighbouring band gives the light a reflective, wet quality.
      float bent = d.x + 0.48 * d.y + 0.045 * sin(p.y * 11.0 + clock * 0.9);
      float band = bent / 0.105;
      float highlight = exp(-band * band);
      float darkBand = (bent - 0.16) / 0.14;
      float shadow = exp(-darkBand * darkBand);
      float idleBand = sin(p.x * 2.0 + p.y * 3.0 + clock * 0.34) / 0.22;
      float ambient = exp(-idleBand * idleBand);
      float luminance = dot(metal, vec3(0.2126, 0.7152, 0.0722));
      float mids = 4.0 * luminance * (1.0 - luminance);
      float shine = (0.19 * highlight - 0.10 * shadow) * local
                  + ambient * mix(0.026, 0.048, u_mobile);
      metal += vec3(0.91, 0.96, 1.0) * (shine * mids * interior);
      gl_FragColor = vec4(clamp(metal, 0.0, 1.0), original.a);
    }
  `;

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  const vs = compile(gl.VERTEX_SHADER, vertex);
  const fs = compile(gl.FRAGMENT_SHADER, fragment);
  if (!vs || !fs) return;
  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "a_position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const uniforms = {};
  for (const name of ["logo","aspect","time","pointer","presence","energy","mobile"]) {
    uniforms[name] = gl.getUniformLocation(program, "u_" + name);
  }
  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.uniform1i(uniforms.logo, 0);
  mount.append(canvas);

  const pointer = matchMedia("(hover:hover) and (pointer:fine)");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const root = document.documentElement;
  let available = false, visible = true, lost = false;
  let raf = 0, previous = 0, seconds = 0;
  let px = .5, py = .5, tx = .5, ty = .5;
  let presence = 0, targetPresence = 0, energy = 0;
  let lastPointerX = null, lastPointerY = null;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  function enabled() {
    return available && !lost && visible && !document.hidden &&
      !root.classList.contains("motion-off") && !reduced.matches;
  }
  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
    previous = 0;
    mount.classList.remove("liquid-ready");
    presence = targetPresence = energy = 0;
    lastPointerX = lastPointerY = null;
  }
  function sync() {
    if (!enabled()) { stop(); return; }
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function size() {
    const w = image.clientWidth, h = image.clientHeight;
    if (!w || !h) return false;
    const scale = Math.min(window.devicePixelRatio || 1, 1.5, 1600 / w, 1000 / h);
    const cw = Math.max(1, Math.round(w * scale));
    const ch = Math.max(1, Math.round(h * scale));
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw; canvas.height = ch;
      gl.viewport(0, 0, cw, ch);
    }
    gl.uniform1f(uniforms.aspect, w / h);
    return true;
  }
  function upload() {
    if (lost || !image.complete || !image.naturalWidth) return;
    available = false;
    mount.classList.remove("liquid-ready");
    try {
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      available = gl.getError() === gl.NO_ERROR && size();
    } catch (_) { available = false; }
    sync();
  }

  function tick(now) {
    raf = 0;
    if (!enabled()) { stop(); return; }
    const mobile = !pointer.matches;
    const interval = mobile ? 40 : 30;
    if (!previous || now - previous >= interval) {
      const dt = previous ? Math.min((now - previous) / 1000, .1) : 0.033;
      previous = now;
      seconds = (seconds + dt) % 10000;
      const easing = 1 - Math.exp(-6.5 * dt);
      px += (tx - px) * easing;
      py += (ty - py) * easing;
      presence += (targetPresence - presence) * (1 - Math.exp(-4.8 * dt));
      energy *= Math.exp(-2.1 * dt);
      gl.uniform1f(uniforms.time, seconds);
      gl.uniform2f(uniforms.pointer, px, py);
      gl.uniform1f(uniforms.presence, presence);
      gl.uniform1f(uniforms.energy, energy);
      gl.uniform1f(uniforms.mobile, mobile ? 1 : 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      mount.classList.add("liquid-ready");
    }
    raf = requestAnimationFrame(tick);
  }

  hero.addEventListener("pointermove", event => {
    if (!pointer.matches || event.pointerType === "touch" || !enabled()) return;
    const r = image.getBoundingClientRect();
    if (!r.width || !r.height) return;
    tx = clamp((event.clientX - r.left) / r.width, -.4, 1.4);
    ty = clamp((event.clientY - r.top) / r.height, -.6, 1.6);
    const dx = Math.max(0, r.left - event.clientX, event.clientX - r.right);
    const dy = Math.max(0, r.top - event.clientY, event.clientY - r.bottom);
    targetPresence = Math.exp(-Math.hypot(dx, dy) / Math.max(45, r.height * .45));
    if (lastPointerX !== null) {
      const speed = Math.hypot(event.clientX-lastPointerX, event.clientY-lastPointerY);
      energy = Math.max(energy, clamp(speed / 45, 0, 1));
    }
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
  }, {passive: true});
  hero.addEventListener("pointerleave", () => {
    targetPresence = 0;
    lastPointerX = lastPointerY = null;
  });
  image.addEventListener("load", upload);
  if ("ResizeObserver" in window) new ResizeObserver(() => {
    if (available && !lost) size();
  }).observe(image);
  else window.addEventListener("resize", () => { if (available && !lost) size(); });
  if ("IntersectionObserver" in window) new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    sync();
  }).observe(mount);
  new MutationObserver(sync).observe(root, {attributes: true, attributeFilter: ["class"]});
  reduced.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
  canvas.addEventListener("webglcontextlost", () => {
    lost = true;
    available = false;
    stop();
  });
  upload();
})();
