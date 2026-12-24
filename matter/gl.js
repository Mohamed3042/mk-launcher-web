// Small WebGL2 helpers. All inner pictures have row 0 at the TOP (y down, like the page); only the last pass turns the picture for the screen.
export const HEAD = "#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray;\n";
const FULL = HEAD + "out vec2 uv; void main(){ vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); uv=p; gl_Position=vec4(p*2.-1.,0,1); }";
export function makeGL(canvas, clear = false) { // clear: the page shines through
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: clear, premultipliedAlpha: true, depth: false, stencil: false, powerPreference: "high-performance", preserveDrawingBuffer: false });
  if (!gl) return null;
  const f32 = gl.getExtension("EXT_color_buffer_float"), f16 = f32 || gl.getExtension("EXT_color_buffer_half_float"); if (!f16) return null;
  gl.getExtension("OES_texture_float_linear"); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  const vao = gl.createVertexArray(), par = gl.getExtension("KHR_parallel_shader_compile"), all = [];
  // resolves when every program is built, without holding up the page (words answer while the skin comes)
  const built = async () => { while (par && !gl.isContextLost() && all.some((o) => !gl.getProgramParameter(o, par.COMPLETION_STATUS_KHR))) await new Promise((r) => setTimeout(r, 6)); };
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  function program(name, fs, vs = FULL, attrs = []) {
    const o = gl.createProgram(), a = sh(gl.VERTEX_SHADER, vs), b = sh(gl.FRAGMENT_SHADER, HEAD + fs); gl.attachShader(o, a); gl.attachShader(o, b); attrs.forEach((n, i) => gl.bindAttribLocation(o, i, n)); gl.linkProgram(o); all.push(o);
    const p = { o, u: null, name, ready() { if (this.u) return this.u; if (!gl.getProgramParameter(o, gl.LINK_STATUS)) throw new Error(name + ": " + (gl.getShaderInfoLog(a) || gl.getShaderInfoLog(b) || gl.getProgramInfoLog(o))); this.u = {}; for (let i = 0, n = gl.getProgramParameter(o, gl.ACTIVE_UNIFORMS); i < n; i++) { const k = gl.getActiveUniform(o, i).name.replace(/\[0\]$/, ""); this.u[k] = gl.getUniformLocation(o, k); } return this.u; } };
    return p;
  }
  const FMT = { rgba16f: [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT], rg32f: [gl.RG32F, gl.RG, gl.FLOAT], rgba8: [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE], r16f: [gl.R16F, gl.RED, gl.HALF_FLOAT] };
  function target(w, h, kinds, { linear = true, mips = 0, wrap = gl.CLAMP_TO_EDGE } = {}) {
    w = Math.max(1, w | 0); h = Math.max(1, h | 0); const list = [].concat(kinds), fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    const t = list.map((k, i) => { const o = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, o); gl.texStorage2D(gl.TEXTURE_2D, mips || 1, FMT[k][0], w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : linear ? gl.LINEAR : gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, linear ? gl.LINEAR : gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, o, 0); return o; });
    gl.drawBuffers(list.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error("target " + list);
    return { w, h, fb, t, tex: t[0], free() { t.forEach((x) => gl.deleteTexture(x)); gl.deleteFramebuffer(fb); }, mip() { gl.bindTexture(gl.TEXTURE_2D, t[0]); gl.generateMipmap(gl.TEXTURE_2D); } };
  }
  let cur;
  const to = (t) => { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fb : null); gl.viewport(0, 0, t ? t.w : canvas.width, t ? t.h : canvas.height); };
  const use = (p, uni = {}) => { const u = p.ready(); if (cur !== p) { gl.useProgram(p.o); cur = p; } let unit = 0;
    for (const k in uni) { const l = u[k], v = uni[k]; if (!l) continue; // [texture, "a"] = array texture; {i} = whole number
      if (v instanceof WebGLTexture) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(l, unit++); } else if (Array.isArray(v) && v[0] instanceof WebGLTexture) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D_ARRAY, v[0]); gl.uniform1i(l, unit++); }
      else if (typeof v === "number") gl.uniform1f(l, v); else if (v.i !== undefined) gl.uniform1i(l, v.i); else if (v.length > 4) gl.uniform4fv(l, v); else gl["uniform" + v.length + "fv"](l, v); } };
  const full = (p, t, uni) => { gl.bindVertexArray(vao); to(t); use(p, uni); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  // instanced quads: n vec4 per instance
  function flock(n) { const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); for (let i = 0; i < n; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, n * 16, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null);
    return { count: 0, fill(a, count) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, a, gl.DYNAMIC_DRAW); this.count = count; }, draw(p, uni) { if (!this.count) return; use(p, uni); gl.bindVertexArray(v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.count); } }; }
  let can32 = !!f32; if (can32) try { target(4, 4, "rg32f", { linear: false }).free(); } catch { can32 = false; } // some phones promise it and cannot draw into it
  return { gl, built, f32: can32, program, target, to, use, full, flock };
}
