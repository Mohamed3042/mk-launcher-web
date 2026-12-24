// What the matter of every room stands on: one WebGL2 context with programs, targets and pictures, one leather (skin(), hideOf(), sheen(), tube()), one light, one finish. host.js puts a room on it.
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
`;
const QUAD = HEAD + `out vec2 uv; void main(){ vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1)*2.; uv = p; gl_Position = vec4(p*2. - 1., 0., 1.); }`;

// The light and the matter all rooms share: true black, one long tube standing upper left, a faint low rim from the right. skin() is the one material of the body.
export const ROOM = `
float hash12(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y)*q.z); }
float noise(vec2 p){ vec2 i = floor(p), f = p - i; f = f*f*f*(f*(f*6. - 15.) + 10.); return mix(mix(hash12(i), hash12(i + vec2(1,0)), f.x), mix(hash12(i + vec2(0,1)), hash12(i + vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0., a = .5; for(int i = 0; i < 5; i++){ s += a*noise(p); p = mat2(1.6, 1.2, -1.2, 1.6)*p; a *= .5; } return s; }
// x right, y up, z towards the eye. The skin hangs in front of us (its rest normal is +z). A: the long tube, upper left, leaning a little. B: a low narrow rim from the right. soft: 0 mirror .. 1 dull
float tubeA(vec3 r, float soft){ if(r.z <= .001) return 0.; vec2 p = r.xy/r.z - vec2(-1.05, .55); p = mat2(.94, .34, -.34, .94)*p; vec2 d = abs(p) - vec2(.16, 1.7); float e = .010 + soft*.7; return (1. - smoothstep(-e, e, d.x))*(1. - smoothstep(-e*2., e*2. + .3, d.y)); }
float tubeB(vec3 r, float soft){ if(r.z <= -.25) return 0.; vec2 p = r.xy/max(r.z + .25, .02) - vec2(2.6, -.5); vec2 d = abs(p) - vec2(.18, 2.2); float e = .05 + soft*.9; return (1. - smoothstep(-e, e, d.x))*(1. - smoothstep(-e, e + .4, d.y)); }
vec3 room(vec3 r, float soft){ return vec3(.97, .985, 1.)*(tubeA(r, soft)*6. + tubeB(r, soft)*.8 + .010); }
float fresnel(float c, float f0){ return f0 + (1. - f0)*pow(clamp(1. - c, 0., 1.), 5.); }
// ---- the hide: the leather of the home, for all rooms. Near black; a fine grain and a little condensation that only show inside a highlight. One baked tile (HIDE below), bound by the stage by itself under the name "hide".
// p is the place on the skin; one unit of p is about half the window's height (one tile). p*.5 = nearer. Rules: folds are large and smooth, the lamp is near and small, so 70 % of the picture stays black.
uniform sampler2D hide;
const mat2 HR = mat2(.7986, .6018, -.6018, .7986);
struct Hide { vec3 m, c; float a, k, cav, h, wet; };   // m normal of the leather, c normal of the wet coat over it, a and k their roughness, cav 0 in a pore .. 1, h height 0..1
// slope of the grain (xy), its height 0..1 (z), how much of a drop it is (w)
vec4 hideAt(vec2 p){ vec4 a = texture(hide, p), b = texture(hide, HR*p*.63 + .37); b.xy = b.xy*HR; float zone = smoothstep(.30, .70, noise(p*2.1 + 3.)*.65 + noise(p*4.7 + 9.)*.35)*.75 + .25; return vec4(a.xy*zone + b.xy*.35, a.z*.7 + b.z*.3, a.w*zone); }
float leather(vec2 p){ return hideAt(p).z; }
vec3 tilt(vec3 n, vec2 g){ vec3 t = normalize(vec3(1., 0., 0.) - n*n.x), b = cross(n, t); return normalize(n - t*g.x - b*g.y); }
vec3 pores(vec3 n, vec2 p, float amount){ return tilt(n, hideAt(p).xy*amount); }
// hideOf(): the matter at one place. Then add up sheen() / tube() for each light. relief 1 = the home's skin, 0 = drawn tight and smooth. J: how p itself is stretched here (d p / d place), mat2(1.) if it is not
Hide hideOf(vec3 n, vec2 p, float wetness, float relief, mat2 J){ vec4 g = hideAt(p); g.xy = g.xy*J*.75*relief; float bead = g.w*wetness*min(1., relief); Hide s; s.h = g.z; s.wet = wetness; s.cav = mix(1., smoothstep(.0, .42, g.z), .45*min(1., relief));
  s.m = tilt(n, g.xy); s.c = tilt(n, g.xy*mix(.10, 1.1, bead)); s.a = mix(.36, .28, wetness); s.k = mix(.08, .048, bead); return s; }
Hide hideOf(vec3 n, vec2 p, float wetness){ return hideOf(n, p, wetness, 1., mat2(1.)); }
float ggx(vec3 n, vec3 v, vec3 l, float a){ vec3 h = normalize(l + v); float nh = max(dot(n, h), 0.), nl = max(dot(n, l), 0.), nv = max(dot(n, v), .02), a2 = a*a, q = nh*nh*(a2 - 1.) + 1., k = a*.5; return a2/(3.1416*q*q)*.25/((nl*(1. - k) + k)*(nv*(1. - k) + k))*fresnel(max(dot(v, h), 0.), .045)*nl; }
// what one light from direction l (unit) leaves on the hide: the wet coat, the satin of the leather, and the little the black itself gives back. Times the light's colour, times about 13
float sheen(Hide s, vec3 v, vec3 l){ return (ggx(s.c, v, l, s.k)*s.wet*.20 + ggx(s.m, v, l, s.a)*mix(.055, .035, s.wet))*s.cav + .0009*max(dot(s.m, l), 0.); }
// a long lamp from a to b with radius rad, seen from the place o. Near and real: it leaves one long streak, and falls off. near(): the point of it the mirror looks at
vec3 near(vec3 n, vec3 v, vec3 o, vec3 a, vec3 b, float rad, out float d){ vec3 r = reflect(-v, n), L0 = a - o, L = b - a; float ll = dot(L, L), rl = dot(r, L), t0 = clamp(-dot(L0, L)/ll, 0., 1.), t = mix(t0, clamp((dot(r, L0)*rl - dot(L0, L))/max(ll - rl*rl, 1e-4), 0., 1.), smoothstep(-.1, .45, dot(r, normalize(L0 + L*t0)))); vec3 l = L0 + L*t, c = dot(l, r)*r - l; l += c*clamp(rad/max(length(c), 1e-4), 0., 1.); d = length(l); return l/d; }
float tube(Hide s, vec3 v, vec3 o, vec3 a, vec3 b, float rad){ float d, e; vec3 l = near(s.m, v, o, a, b, rad, d), w = near(s.c, v, o, a, b, rad, e); float f = s.a/min(1., s.a + rad/(2.*d)), g = s.k/min(1., s.k + rad/(2.*e)); vec3 ab = b - a, q = a + ab*clamp(dot(o - a, ab)/dot(ab, ab), 0., 1.) - o; float qd = dot(q, q);
  return (ggx(s.c, v, w, s.k)*g*s.wet*.20*min(1., .8*sqrt(.69/e)) + ggx(s.m, v, l, s.a)*f*mix(.046, .024, s.wet)*min(1., .44/(d*d + .05)))*s.cav + .0009*max(dot(s.m, q/sqrt(qd)), 0.)/(1. + qd/.30); }
vec3 wet(vec3 n, vec3 v, float soft){ return room(reflect(-v, n), soft)*fresnel(max(dot(n, v), 0.), .045); }  // for smooth wet things (thread, water, a lip). n, v unit, v towards the eye. Nothing diffuse: where it mirrors nothing it is not there
// the skin of the body under the home's lamp: a short tube near the upper left corner. n smooth normal, p place on the skin (0 in the middle of the window), wetness 0 dry leather .. 1 wet
vec3 skin(Hide s, vec3 v, vec2 at){ return vec3(.90, .965, 1.)*(tube(s, v, vec3(at, 0.), vec3(-1.60, .80, .30), vec3(-1.02, 1.55, .30), .032)*13. + tube(s, v, vec3(at, 0.), vec3(2.6, .9, .3), vec3(2.4, -1.2, .3), .12)*2.2) + .0008; }
vec3 skin(vec3 n, vec3 v, vec2 p, float wetness){ return skin(hideOf(n, p, wetness), v, p); }
`;
// The leather itself, baked once into a tile, as the home bakes it: fine round grain in two sizes, sparse condensation in two sizes. o = slope xy, height, 1 where a drop stands
const HIDE = `in vec2 uv; out vec4 o; const float size = 512.;
vec2 h2(vec2 p){ vec3 q = fract(p.xyx*vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz)*q.zy); }
float beads(vec2 p, float n, float have, float r0, float r1, float tall){ vec2 g = p*n, i = floor(g), f = g - i; float h = 0.; for(int y = -1; y <= 1; y++) for(int x = -1; x <= 1; x++){ vec2 c = mod(i + vec2(x, y), n), j = h2(c + n*1.7), k = h2(c + n*3.1 + 9.); if(k.x > have) continue; float r = mix(r0, r1, k.y*k.y); vec2 d = vec2(x, y) + .15 + .7*j - f; d.y *= mix(1., .80, j.x); float q = 1. - dot(d, d)/(r*r); if(q > 0.) h = max(h, sqrt(q)*r*tall); } return h/n*size; }
float grain(vec2 p){ return beads(p, 190., .8, .25, .60, .20) + beads(p + .013, 120., .35, .2, .5, .16); }
float H(vec2 p){ return grain(p) + beads(p, 96., .20, .18, .42, .55) + beads(p, 43., .14, .10, .30, .60); }
void main(){ float e = .6/1024.; float h = H(uv); vec2 g = vec2(H(uv + vec2(e, 0.)) - H(uv - vec2(e, 0.)), H(uv + vec2(0., e)) - H(uv - vec2(0., e)))/(2.*e*size); o = vec4(clamp(g, -3., 3.), clamp(h*1.6, 0., 1.), smoothstep(.5, 1.6, h - grain(uv))); }`;
export { HEAD, QUAD };

export function createStage(canvas, opt = {}) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance", preserveDrawingBuffer: false });
  if (!gl) return null;
  gl.getExtension("EXT_color_buffer_float"); gl.getExtension("EXT_color_buffer_half_float"); gl.getExtension("OES_texture_float_linear");
  gl.bindVertexArray(gl.createVertexArray());

  const S = { gl, canvas, w: 0, h: 0, scale: 1, css: [1, 1], dpr: 1, cold: 0, time: 0, dt: 0, lang: opt.lang || "en", tall: false, calm: !!opt.calm, hand: { x: .5, y: .5, dx: 0, dy: 0, v: 0, down: false, held: 0, still: 0 } };

  const start = (fs, vs, name) => { const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src.startsWith("#version") ? src : HEAD + src); gl.compileShader(s); return s; }, p = gl.createProgram(), a = make(gl.VERTEX_SHADER, vs), b = make(gl.FRAGMENT_SHADER, fs); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p); return { p, a, b, name }; };
  const done = ({ p, a, b, name }) => {
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { const log = [gl.getShaderInfoLog(a), gl.getShaderInfoLog(b), gl.getProgramInfoLog(p)].filter(Boolean).join("\n"); console.error("shader " + name + ": " + log); throw new Error("shader " + name); }
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const f = gl.getActiveUniform(p, i), k = f.name.replace("[0]", ""); u[k] = { at: gl.getUniformLocation(p, f.name), type: f.type, size: f.size }; }
    return { p, u };
  };
  S.program = (fs, vs = QUAD, name = "") => done(start(fs, vs, name));
  // the same, but the page goes on while the card builds it: await S.later(...), several at once with Promise.all
  const quiet = gl.getExtension("KHR_parallel_shader_compile");
  S.later = async (fs, vs = QUAD, name = "") => { const x = start(fs, vs, name); while (quiet && !gl.isContextLost() && !gl.getProgramParameter(x.p, quiet.COMPLETION_STATUS_KHR)) await new Promise((r) => setTimeout(r, 12)); return done(x); };
  // target(w, h, {fmt: "rgba16f"|"rg16f"|"r16f"|"rgba8", filter, wrap, mips}) -> { t, f, w, h }
  const FMT = { rgba16f: [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT], rg16f: [gl.RG16F, gl.RG, gl.HALF_FLOAT], r16f: [gl.R16F, gl.RED, gl.HALF_FLOAT], rgba8: [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE] };
  S.target = (w, h, { fmt = "rgba16f", filter = gl.LINEAR, wrap = gl.CLAMP_TO_EDGE, mips = false } = {}) => {
    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h)); const [i, f, t] = FMT[fmt], x = gl.createTexture(), b = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, x); gl.texStorage2D(gl.TEXTURE_2D, mips ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1, i, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x, 0); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    return { t: x, f: b, w, h, mips, free() { gl.deleteTexture(x); gl.deleteFramebuffer(b); } };
  };
  S.pair = (w, h, o) => { let a = S.target(w, h, o), b = S.target(w, h, o); return { get read() { return a; }, get write() { return b; }, swap() { [a, b] = [b, a]; }, free() { a.free(); b.free(); } }; };
  S.mips = (x) => { gl.bindTexture(gl.TEXTURE_2D, x.t); gl.generateMipmap(gl.TEXTURE_2D); };
  S.picture = async (url, { mips = true, wrap = gl.CLAMP_TO_EDGE } = {}) => { const i = new Image(); i.src = url; await i.decode(); const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, i); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    if (mips) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); return { t: x, w: i.width, h: i.height, free() { gl.deleteTexture(x); } }; };
  // film(url): a video as a texture (linear light). Muted until loud(true), which must be called inside a tap.
  S.film = (url) => { const v = document.createElement("video"); v.src = url; v.muted = true; v.loop = true; v.playsInline = true; v.preload = "auto"; v.crossOrigin = "anonymous"; const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    for (const [k, z] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, z);
    let seen = -1; return { t: x, el: v, play: () => v.play().catch(() => {}), stop: () => v.pause(), loud(on) { v.muted = !on; if (on) v.play().catch(() => {}); }, get aspect() { return (v.videoWidth || 16) / (v.videoHeight || 9); },
      update() { if (v.readyState < 2) return false; const n = v.getVideoPlaybackQuality?.().totalVideoFrames || 0, now = n ? n + v.currentTime*(v.paused ? 1e3 : 0) : v.currentTime; /* a browser that counts no frames: by the clock */ if (now === seen) return false; seen = now; gl.bindTexture(gl.TEXTURE_2D, x); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, v); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); return true; }, free() { v.pause(); v.removeAttribute("src"); v.load(); gl.deleteTexture(x); } }; };
  // pass(program, out, uniforms): a full-screen pass. out: a target, or null for the picture (S.hdr). Uniforms by plain value; a texture is anything with .t
  S.set = (P, uniforms = {}) => { gl.useProgram(P.p); let unit = 0;
    for (const k in P.u) { const { at, type, size } = P.u[k], v = k in uniforms ? uniforms[k] : k === "res" ? [S.w, S.h] : k === "time" ? S.time : k === "aspect" ? S.w / S.h : k === "hide" ? S.hide : undefined; if (v === undefined) continue;
      if (type === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v && v.t || null); gl.uniform1i(at, unit++); }
      else if (type === gl.FLOAT) size > 1 ? gl.uniform1fv(at, v) : gl.uniform1f(at, v); else if (type === gl.FLOAT_VEC2) gl.uniform2fv(at, v); else if (type === gl.FLOAT_VEC3) gl.uniform3fv(at, v); else if (type === gl.FLOAT_VEC4) gl.uniform4fv(at, v);
      else if (type === gl.INT || type === gl.BOOL) gl.uniform1i(at, v); else if (type === gl.FLOAT_MAT3) gl.uniformMatrix3fv(at, false, v); else if (type === gl.FLOAT_MAT4) gl.uniformMatrix4fv(at, false, v); } };
  S.onto = (out) => { const o = out || S.hdr; gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.viewport(0, 0, o.w, o.h); return o; };
  S.pass = (P, out, uniforms) => { S.set(P, uniforms); S.onto(out); gl.drawArrays(gl.TRIANGLES, 0, 3); };

  { const H = S.target(1024, 1024, { wrap: gl.REPEAT, mips: true }), P = S.program(HIDE, undefined, "hide"); S.pass(P, H, {}); S.mips(H); const A = gl.getExtension("EXT_texture_filter_anisotropic"); if (A) gl.texParameterf(gl.TEXTURE_2D, A.TEXTURE_MAX_ANISOTROPY_EXT, 4); gl.deleteProgram(P.p); S.hide = H; }

  // ---- the film finish, the same for every act: bloom only from what is really bright, a soft shoulder, grain, no lifted blacks
  const down = S.program(`in vec2 uv; out vec4 o; uniform sampler2D a; uniform float knee; void main(){ vec2 e = .5/vec2(textureSize(a, 0)); vec3 c = (texture(a, uv + e*vec2(-1,-1)).rgb + texture(a, uv + e*vec2(1,-1)).rgb + texture(a, uv + e*vec2(-1,1)).rgb + texture(a, uv + e*vec2(1,1)).rgb)*.25; float m = max(c.r, max(c.g, c.b)); o = vec4(c*(knee > 0. ? max(m - knee, 0.)/max(m, 1e-4) : 1.), 1.); }`, QUAD, "down");
  const up = S.program(`in vec2 uv; out vec4 o; uniform sampler2D a, b; void main(){ vec2 e = 1./vec2(textureSize(a, 0)); vec3 c = texture(a, uv).rgb*.25; for(int i = 0; i < 4; i++){ vec2 d = vec2(i&1, i>>1)*2. - 1.; c += texture(a, uv + e*d).rgb*.125; } c += (texture(a, uv + e*vec2(1.4,0)).rgb + texture(a, uv - e*vec2(1.4,0)).rgb + texture(a, uv + e*vec2(0,1.4)).rgb + texture(a, uv - e*vec2(0,1.4)).rgb)*.0625; o = vec4(texture(b, uv).rgb + c*.8, 1.); }`, QUAD, "up");
  const end = S.program(ROOM + `in vec2 uv; out vec4 o; uniform sampler2D a, b; uniform vec2 res; uniform float time, fade, grain, glow; vec3 film(vec3 x){ x *= .82; return clamp((x*(2.51*x + .03))/(x*(2.43*x + .59) + .14), 0., 1.); }
    void main(){ vec3 c = texture(a, uv).rgb + texture(b, uv).rgb*glow; vec2 q = uv - .5; c *= 1. - .5*dot(q, q); c = pow(film(c*fade), vec3(1./2.2)); float g = hash12(gl_FragCoord.xy + fract(time)*vec2(917., 431.)) - .5; float l = dot(c, vec3(.3, .6, .1)); o = vec4(c + g*(grain*(.35 + l*(1. - l)*3.) + 1./255.), 1.); }`, QUAD, "end");
  S.fade = 1; S.grain = .022; S.glow = .16; let chain = [];

  // size(css width, css height, pixels per css pixel, sharpness 0.5 .. 1)
  S.size = (cw = S.css[0], ch = S.css[1], dpr = S.dpr, q = S.scale) => { S.css = [cw, ch]; S.dpr = dpr; S.scale = q; const w = Math.max(2, Math.round(cw*dpr*q)), h = Math.max(2, Math.round(ch*dpr*q)); if (w === S.w && h === S.h) return false; S.w = canvas.width = w; S.h = canvas.height = h; S.tall = h > w; S.hdr && S.hdr.free(); chain.forEach((c) => c.free()); S.hdr = S.target(w, h); chain = []; for (let i = 1, x = w >> 1, y = h >> 1; i < 7 && Math.min(x, y) > 6; i++, x >>= 1, y >>= 1) chain.push(S.target(x, y)); return true; };
  S.finish = () => { let from = S.hdr; chain.forEach((c, i) => { S.pass(down, c, { a: from, knee: i ? 0 : .9 }); from = c; }); let last = chain[chain.length - 1]; const ups = S.ups && S.ups.w === S.w && S.ups.h === S.h ? S.ups.list : (S.ups && S.ups.list.forEach((x) => x.free()), (S.ups = { w: S.w, h: S.h, list: chain.slice(0, -1).map((c) => S.target(c.w, c.h)) }).list);
    for (let i = chain.length - 2; i >= 0; i--) { S.pass(up, ups[i], { a: last, b: chain[i] }); last = ups[i]; }
    S.set(end, { a: S.hdr, b: last, fade: S.fade, grain: S.grain, glow: S.glow }); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, S.w, S.h); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  return S;
}
