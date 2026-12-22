export const BODY = 0, STRAND = 1, HOLE = 2, CRACK = 3;
const MAX = 1400, FLOATS = 16, KB = 13, KS = 2.6;
function program(gl, vs, fs) {
  const p = gl.createProgram(), s = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([t, src]) => { const x = gl.createShader(t); gl.shaderSource(x, `#version 300 es\n${src}`); gl.compileShader(x); gl.attachShader(p, x); return x; });
  gl.linkProgram(p); let u = null; const ext = gl.getExtension("KHR_parallel_shader_compile");
  return { ready: () => !ext || gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR), use() {
    gl.useProgram(p); if (u) return u;
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(`tar: ${s.map((x) => gl.getShaderInfoLog(x)).join("\n")}${gl.getProgramInfoLog(p)}`);
    u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return u;
  } };
}
function layer(gl, count) {
  const t = Array.from({ length: count }, () => gl.createTexture()), f = gl.createFramebuffer(), L = { t, f, w: 0, h: 0, size(w, h) {
    w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h)); if (w === L.w && h === L.h) return; L.w = w; L.h = h; gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    t.forEach((x, i) => { gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, x, 0); });
    gl.drawBuffers(t.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
  } }; return L;
}
const LAMPS = [
  [-36, 55, 96, 46, -22, .5, [.56, .74, .95], 2.4], [-38, 56, 30, 12, -30, .05, [.84, .95, 1], 13], [26, 34, 9, 30, 24, .03, [.9, .96, 1], 17], [112, 30, 16, 50, 20, .10, [.62, .80, .95], 5], [-108, 20, 12, 44, -16, .10, [.70, .84, .97], 3.6],
];
const f = (x) => { const s = x.toFixed(5); return s.includes(".") ? s : `${s}.0`; }, v3 = (a) => `vec3(${a.map(f).join(",")})`;
const lamps = LAMPS.map(([az, el, w, h, roll, soft, c, power]) => {
  const R = Math.PI / 180, A = az * R, E = el * R, d = [Math.sin(A) * Math.cos(E), Math.sin(E), Math.cos(A) * Math.cos(E)], r0 = [Math.cos(A), 0, -Math.sin(A)], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], up0 = cross(d, r0), k = roll * R, r = r0.map((x, i) => x * Math.cos(k) + up0[i] * Math.sin(k)), up = cross(d, r);
  return `lamp(d, r, ${v3(d)}, ${v3(r)}, ${v3(up)}, vec3(${f(Math.tan(w / 2 * R))}, ${f(Math.tan(h / 2 * R))}, ${f(soft)}), ${v3(c.map((x) => x * power))})`;
});
const HEAD = "precision highp float; precision highp int; precision highp sampler2D;\n";
const VERT = `uniform vec2 uView; out vec2 vP; void main(){ vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0; vP = q * uView; gl_Position = vec4(q.x * 2.0 - 1.0, 1.0 - q.y * 2.0, 0.0, 1.0); }`;
const GOO_V = `
uniform vec2 uView; layout(location = 0) in vec4 aA; layout(location = 1) in vec4 aB; layout(location = 2) in vec4 aC; layout(location = 3) in vec4 aD; out vec2 vP; flat out vec4 vA, vB, vC, vD;
void main(){ vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1); float k = aB.w, m = k < 0.5 ? max(aA.z, aB.z) + aA.w * ${f(KB * 4.2)} : k < 1.5 ? max(aA.z, aB.z) + aA.w * ${f(KS * 4.5)} : k < 2.5 ? aA.z * 1.5 + 40.0 : 10.0;
  vec2 e = k > 1.5 && k < 2.5 ? aA.xy : aB.xy; vP = mix(min(aA.xy, e) - m, max(aA.xy, e) + m, q); vA = aA; vB = aB; vC = aC; vD = aD; gl_Position = vec4(vP.x / uView.x * 2.0 - 1.0, 1.0 - vP.y / uView.y * 2.0, 0.0, 1.0); }`;
const GOO_F = `${HEAD}in vec2 vP; flat in vec4 vA, vB, vC, vD; layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1; layout(location = 2) out vec4 o2;
void main(){
  o0 = o1 = o2 = vec4(0.0); float kind = vB.w, u = vA.w;
  if (kind > 1.5 && kind < 2.5) {                              // the icon's place: a rounded square, half = A.z, corner = B.x, turned by B.y
    float c = cos(vB.y), s = sin(vB.y); vec2 p = vP - vA.xy; p = abs(vec2(c * p.x + s * p.y, -s * p.x + c * p.y)) - (vA.z - vB.x);
    float d = length(max(p, 0.0)) + min(max(p.x, p.y), 0.0) - vB.x; o0.a = exp(clamp(-d / 6.0, -8.0, 6.0)); return;
  }
  vec2 d = vB.xy - vA.xy, q = vP - vA.xy; float t = clamp(dot(q, d) / max(dot(d, d), 1e-3), 0.0, 1.0), r = mix(vA.z, vB.z, t), s = length(q - d * t) - r;
  if (kind > 2.5) { o2.a = exp(-max(s, 0.0) / 0.8); return; }
  bool st = kind > 0.5; float k = u * (st ? ${f(KS)} : ${f(KB)}), e = max(0.0, exp(min(-s / k, 7.5)) - (st ? 0.011 : 0.015));
  o0 = st ? vec4(0.0, e, e * r, 0.0) : vec4(e, 0.0, 0.0, 0.0); o1 = vec4(u, vC.x, vC.y, vC.z) * e; o2 = vec4(vD.rgb * e, 0.0);
}`;
const RELIEF = `${HEAD}in vec2 vP; out vec4 o;
uniform sampler2D tA, tB, tC, tFold; uniform vec2 uView, uSlide; uniform float uTime; uniform vec4 uFlood, uFlow, uRing;
float fold(vec2 c, float lod){ return textureLod(tFold, c, lod).r; }
float edge(vec2 p){                                            // the flood: 1 covers from a point, 2 is a ring that runs outwards; below zero = under tar
  if (uFlood.x < 0.5) return 60.0; vec2 q = p - uFlood.yz; float s = uFlow.x, r = length(q), a = atan(q.y, q.x) * 0.1591549;
  float n = fold(vec2(a + s, s * 0.7 + r * 0.00010), 5.0) * 1.5 + fold(vec2(a * 2.0 + s, s + r * 0.0002), 4.5) * 0.6 - 1.1, tip = pow(max(fold(vec2(a * 2.0 + s * 3.0, 0.3 + s), 4.6) * 2.6 - 1.25, 0.0), 1.6);
  float far = r - uFlood.w - uFlow.y * (n + 1.5 * tip); if (uFlood.x < 1.5) return far;
  vec2 e = (p - uRing.xy) * uFlow.zw; return max(uRing.z + uRing.w * (n + 1.5 * tip) - length(e), far);      // 2: a skin between its front (round, from the icon) and a hole (as wide as the window)
}
void main(){
  vec2 uv = vec2(vP.x, uView.y - vP.y) / uView; vec4 g = texture(tA, uv), m = texture(tB, uv); float w = max(g.x + g.y, 1e-5), u = clamp(m.x / w, 0.25, 3.0), dry = clamp(m.y / w, 0.0, 1.0), df = edge(vP);
  if (uFlood.x > 0.5 && df < 20.0) { u = mix(u, 1.0, step(df, 0.0)); dry *= step(0.0, df); }
  float db = g.x > 0.0 ? -log(g.x) * ${f(KB)} : 60.0, ds = g.y > 0.0 ? -log(g.y) * ${f(KS)} : 60.0, sr = g.z / max(g.y, 1e-4); db = min(db, df / u);
  if (min(db, ds) > 34.0) { o = vec4(0.0, 34.0, 60.0, 0.0); return; }
  vec2 p = (vP - uSlide) / u; p += vec2(sin(p.y * 0.021 + uTime * 0.13) + sin(p.x * 0.013 - uTime * 0.09), sin(p.x * 0.017 + uTime * 0.11)) * 2.0;
  vec2 c = p / vec2(1138.0, 569.0); float F = 0.5 * (fold(c, 0.6) + fold(c + vec2(0.0007, 0.0014), 0.6)), big = fold(c * 0.45 + 0.37, 4.0), mid = fold(c, 2.2);
  float rag = ((big - 0.55) * 26.0 + (mid - 0.55) * 20.0) * (1.0 + 0.5 * dry);                 // the rim is torn by the same folds
  db -= rag; ds -= (mid - 0.55) * 1.8 * smoothstep(1.6, 5.0, sr);
  float d = min(db, ds), blend = max(0.0, 7.0 - abs(db - ds)) / 7.0; d -= blend * blend * 1.75;
  float hole = g.a > 0.0 && df > 0.0 ? -log(g.a) * 6.0 : 60.0, lip = hole + (F - 0.5) * 5.0;      // px outside the icon's place; its edge is wet and uneven
  d = max(d, -lip / u);
  float s = max(-d, 0.0), L = mix(34.0, clamp(sr / u, 1.2, 17.0), smoothstep(3.0, -3.0, ds - db)); L = mix(L, min(L, 13.0), smoothstep(26.0, 6.0, hole)); float x = min(s / L, 1.0), deep = smoothstep(0.0, 14.0, s);
  float h = sqrt(max(0.0, 1.0 - (1.0 - x) * (1.0 - x))) * L * 0.46 * mix(1.0, 0.45 + 0.6 * F, smoothstep(6.0, 14.0, L)) + (big * 9.0 + F * (17.0 + 9.0 * dry)) * deep;
  h -= texture(tC, uv).a * 5.0; o = vec4(h * u, d * u, hole, u);
}`;
const SHADE = `${HEAD}in vec2 vP; out vec4 o; uniform sampler2D tR, tA, tB, tC, tFold; uniform vec2 uView; uniform float uPx, uFade, uBeat;
vec3 lamp(vec3 d, float r, vec3 D, vec3 X, vec3 Y, vec3 s, vec3 c){
  float k = dot(d, D); if (k <= 0.02) return vec3(0.0); float x = abs(dot(d, X)) / k, y = abs(dot(d, Y)) / k, e = s.z + r * (0.10 + 1.5 * r);
  return c * ((1.0 - smoothstep(s.x - min(e, s.x), s.x + e, x)) * (1.0 - smoothstep(s.y - min(e, s.y), s.y + e, y)) * s.x * s.y / ((s.x + 0.5 * e) * (s.y + 0.5 * e)));
}
vec3 room(vec3 d, float r){ return vec3(0.030, 0.040, 0.050) * (0.7 + 0.6 * d.y) + ${lamps.join(" + ")}; }
vec2 brdf(float r, float nv){ vec4 q = r * vec4(-1.0, -0.0275, -0.572, 0.022) + vec4(1.0, 0.0425, 1.04, -0.04); float a = min(q.x*q.x, exp2(-9.28*nv))*q.x + q.y; return vec2(-1.04, 1.04)*a + q.zw; }
vec4 R(vec2 p){ return textureLod(tR, vec2(p.x, uView.y - p.y) / uView, 0.0); }
void main(){
  vec4 c = R(vP); float d = c.y, e = uPx, hole = c.z, cover = smoothstep(0.7 * e, -0.7 * e, d);
  if (d > 33.0 && hole > 50.0) discard;
  vec2 uv = vec2(vP.x, uView.y - vP.y) / uView; vec4 g = texture(tA, uv), m = texture(tB, uv), cr = texture(tC, uv); float w = max(g.x + g.y, 1e-5), u = clamp(m.x / w, 0.25, 3.0), dry = clamp(m.y / w, 0.0, 1.0), far = clamp(m.z / w, 0.0, 1.0), beat = m.w / w; vec3 inner = cr.rgb / w;
  float drop = 0.44 * max(exp(-max(R(vP - vec2(0.0, 6.0) * u).y, 0.0) / (9.0 * u)) - 0.0245, 0.0) + 0.30 * max(exp(-max(d, 0.0) / (6.0 * u)) - 0.0038, 0.0);
  vec4 film = vec4(0.0);
  if (hole < 0.0) {                                            // over the icon: only a thin wet skin. Its edge is dark where the tar holds it, a broken glint sits high on it
    drop *= 0.72; vec2 gr = vec2(R(vP + vec2(2.0, 0.0)).z - R(vP - vec2(2.0, 0.0)).z, R(vP + vec2(0.0, 2.0)).z - R(vP - vec2(0.0, 2.0)).z) / 4.0; float s = -hole / (11.0 * u), k = exp(-s * s * 1.4) * step(0.12, s) , up = smoothstep(0.35, 0.95, dot(gr, normalize(vec2(-0.5, -0.85)))), br = smoothstep(0.50, 0.62, textureLod(tFold, vP / u / vec2(420.0, 300.0), 2.5).r);
    film.rgb = vec3(0.78, 0.86, 0.92) * k * up * br * 0.42 * (1.0 - dry);
  }
  if (cover <= 0.0) { float a = drop * uFade; o = vec4(film.rgb * uFade * (1.0 - far * 0.5), a); if (a < 0.004 && film.r < 0.004) discard; return; }
  vec2 x = vec2(1.0, 0.0), y = vec2(0.0, 1.0), g1 = vec2(R(vP + x * e).x - R(vP - x * e).x, R(vP + y * e).x - R(vP - y * e).x) / (2.0 * e);
  float w1 = 4.0 * u; vec4 hx = vec4(R(vP + x * w1).x, R(vP - x * w1).x, R(vP + y * w1).x, R(vP - y * w1).x); vec2 g2 = vec2(hx.x - hx.y, hx.z - hx.w) / (2.0 * w1);
  float w3 = 11.0 * u; vec4 h3 = vec4(R(vP + (x + y) * w3).x, R(vP - (x + y) * w3).x, R(vP + (x - y) * w3).x, R(vP - (x - y) * w3).x);
  float cav = ((dot(hx, vec4(0.25)) - c.x) / 4.5 * 0.55 + (dot(h3, vec4(0.25)) - c.x) / 14.0) / u, ao = clamp(1.0 - 1.15 * cav, 0.0, 1.0); ao *= ao;
  vec3 v = normalize(vec3((0.5 - vP.x / uView.x) * 0.9, -0.03 - 0.13 * vP.y / uView.y, 1.6));
  vec3 nc = normalize(vec3(-g1.x, g1.y, 1.0)), nb = normalize(vec3(-g2.x, g2.y, 1.0)), ng = normalize(vec3(-(h3.x - h3.y + h3.z - h3.w), h3.x - h3.y - h3.z + h3.w, 44.0 * u)), glint = vec3(0.0); float wet = 1.0 - dry, gr = mix(0.46, 0.10, wet);
  for (int k = 0; k < 2; k++) { vec2 q = vP + (k == 0 ? vec2(0.3, 0.2) : vec2(-0.3, -0.2)) * e; float t = e * 0.85; vec2 z = vec2(R(q + x * t).x - R(q - x * t).x, R(q + y * t).x - R(q - y * t).x) / (2.0 * t); glint += min(room(reflect(-v, normalize(vec3(-z.x, z.y, 1.0))), gr), vec3(14.0)) * 0.5; }
  vec2 q = vP; float patchy = 0.22 + 1.0 * smoothstep(-0.55, 0.9, sin(q.x * 0.0127 + 1.7 * sin(q.y * 0.017 + 0.6)) + 0.7 * sin(q.x * 0.0291 + q.y * 0.023 + 2.0));     // the room does not light all of it
  float rb = mix(0.75, 0.38, wet), rc = mix(0.52, 0.10, wet), nvb = clamp(dot(nb, v), 0.03, 1.0), nvc = clamp(dot(nc, v), 0.03, 1.0); vec3 Rb = reflect(-v, nb), Rc = reflect(-v, nc), f0 = vec3(0.045);
  float hb = clamp(1.0 + 1.5 * dot(Rb, ng), 0.0, 1.0), hc = clamp(1.0 + 1.5 * dot(Rc, ng), 0.0, 1.0); hc *= mix(1.0, 0.10 + 1.3 * smoothstep(0.50, 0.68, textureLod(tFold, vP / vec2(900.0, 700.0), 3.0).r), smoothstep(-24.0 * u, -8.0 * u, d));
  vec2 bb = brdf(rb, nvb), bc = brdf(rc, nvc); vec3 skin = mix(vec3(0.0045, 0.0052, 0.0060), vec3(0.016, 0.0165, 0.017), dry);
  vec3 L = skin * room(nb, 1.0) * ao + room(Rb, rb) * (f0 * bb.x + bb.y) * hb * ao * 1.9 * patchy * mix(0.42, 1.5, wet) + glint * (f0 * bc.x + bc.y) * hc * min(1.0, ao * 1.4) * mix(0.10, 2.3, wet);
  L *= 0.95; L = (L * (2.51 * L + 0.03)) / (L * (2.43 * L + 0.59) + 0.14); L = pow(clamp(L, 0.0, 1.0), vec3(1.0 / 2.2)); float lum = dot(L, vec3(0.3, 0.5, 0.2));
  L = mix(vec3(0.012, 0.016, 0.020), vec3(0.070, 0.090, 0.106), smoothstep(0.0, 0.34, lum)) + vec3(0.776, 0.816, 0.848) * pow(max(0.0, lum - 0.16), 1.35) * 0.95;
  L += inner * (0.015 + 0.62 * exp(-max(hole, 0.0) / (2.6 * u))) * beat * (0.35 + 0.65 * clamp(nb.z, 0.0, 1.0)) * step(hole, 45.0);      // lit from inside: the icon's own colour through the thin edge that holds it
  L = mix(L, vec3(0.56, 0.050, 0.060) * (0.62 + 0.25 * uBeat + 2.4 * dot(L, vec3(0.33))), smoothstep(0.55, 1.05, cr.a));      // the sinew: red flesh under the same light, not paint L *= 1.0 - 0.7 * far;
  float a = cover * uFade; o = vec4(L * a, a + (1.0 - cover) * drop * uFade);
}`;
export class Tar {
  constructor(canvas, fold) {
    const gl = this.gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: "default" }); if (!gl) throw new Error("no WebGL2");
    if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) throw new Error("no float layers");
    this.canvas = canvas; this.goo = layer(gl, 3); this.relief = layer(gl, 1); const t = this.fold = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, fold); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.REPEAT);
    this.p = [program(gl, GOO_V, GOO_F), program(gl, VERT, RELIEF), program(gl, VERT, SHADE)]; this.vao = gl.createVertexArray(); this.empty = gl.createVertexArray(); this.buf = gl.createBuffer(); this.data = new Float32Array(MAX * FLOATS); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, FLOATS * 4, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null);
    this.time = 0; this.beat = 0; this.slide = [0, 0]; this.look = { unit: 1, dry: 0, far: 0, beat: 0, color: [0, 0, 0] }; this.begin();
  }
  get ready() { return this.p.every((x) => x.ready()); }
  get lost() { return this.gl.isContextLost(); }
  resize(w, h, dpr) { this.w = w; this.h = h; this.dpr = dpr; const W = Math.max(2, Math.round(w * dpr)), H = Math.max(2, Math.round(h * dpr)); if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; } this.goo.size(W / 2, H / 2); this.relief.size(W, H); this.px = 1 / Math.min(2, dpr); }
  begin() { this.n = 0; this.flood = null; this.box = [1e9, 1e9, -1e9, -1e9]; }
  put(x0, y0, r0, x1, y1, r1, kind) {
    if (this.n >= MAX) return; const L = this.look, m = kind === HOLE ? r0 : Math.max(r0, r1) + 50 * L.unit, bx = kind === HOLE ? x0 : x1, by = kind === HOLE ? y0 : y1; if (Math.max(x0, bx) + m < 0 || Math.min(x0, bx) - m > this.w || Math.max(y0, by) + m < 0 || Math.min(y0, by) - m > this.h) return;
    const o = this.n++ * FLOATS, D = this.data; D[o] = x0; D[o + 1] = y0; D[o + 2] = r0; D[o + 3] = L.unit; D[o + 4] = x1; D[o + 5] = y1; D[o + 6] = r1; D[o + 7] = kind; D[o + 8] = L.dry; D[o + 9] = L.far; D[o + 10] = L.beat; D[o + 11] = 0; D[o + 12] = L.color[0]; D[o + 13] = L.color[1]; D[o + 14] = L.color[2]; D[o + 15] = 0;
    const b = this.box; b[0] = Math.min(b[0], x0 - m, bx - m); b[1] = Math.min(b[1], y0 - m, by - m); b[2] = Math.max(b[2], x0 + m, bx + m); b[3] = Math.max(b[3], y0 + m, by + m);
  }
  body(x0, y0, r0, x1 = x0, y1 = y0, r1 = r0) { this.put(x0, y0, r0, x1, y1, r1, BODY); }
  strand(x0, y0, r0, x1, y1, r1 = r0) { this.put(x0, y0, r0, x1, y1, r1, STRAND); }
  hole(x, y, half, corner, turn = 0) { this.put(x, y, half, corner, turn, 0, HOLE); }
  crack(x0, y0, x1, y1, r = 0.5) { this.put(x0, y0, r, x1, y1, r, CRACK); }
  draw(fade = 1) {
    const gl = this.gl, F = this.flood, W = this.canvas.width, H = this.canvas.height; gl.disable(gl.DEPTH_TEST); gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); if (!this.n && !F) return;
    const b = F ? F.box : [Math.max(0, this.box[0]), Math.max(0, this.box[1]), Math.min(this.w, this.box[2]), Math.min(this.h, this.box[3])]; if (b[2] <= b[0] || b[3] <= b[1]) return;
    const cut = (w, h, more) => { const k = w / this.w, q = h / this.h; gl.scissor(Math.max(0, Math.floor((b[0] - more) * k)), Math.max(0, Math.floor((this.h - b[3] - more) * q)), Math.ceil((b[2] - b[0] + 2 * more) * k) + 1, Math.ceil((b[3] - b[1] + 2 * more) * q) + 1); }, tex = (i, t, loc) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(loc, i); };
    gl.enable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, this.goo.f); gl.viewport(0, 0, this.goo.w, this.goo.h); cut(this.goo.w, this.goo.h, 30); gl.clear(gl.COLOR_BUFFER_BIT);
    if (this.n) { gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, 0, this.n * FLOATS); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); const u = this.p[0].use(); gl.uniform2f(u.uView, this.w, this.h); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.n); }
    gl.bindVertexArray(this.empty); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, this.relief.f); gl.viewport(0, 0, W, H); cut(W, H, 28); let u = this.p[1].use(); const [A, B, C] = this.goo.t;
    tex(0, A, u.tA); tex(1, B, u.tB); tex(2, C, u.tC); tex(3, this.fold, u.tFold); gl.uniform2f(u.uView, this.w, this.h); gl.uniform2f(u.uSlide, this.slide[0], this.slide[1]); gl.uniform1f(u.uTime, this.time); gl.uniform4f(u.uFlood, F ? F.kind : 0, F?.x || 0, F?.y || 0, F?.at || 0); gl.uniform4f(u.uFlow, F?.seed || 0, F?.fingers ?? 90, F?.sx || 1, F?.sy || 1); gl.uniform4f(u.uRing, F?.hx || 0, F?.hy || 0, F?.hole || 0, F?.ragged || 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); cut(W, H, 14); u = this.p[2].use();
    tex(0, this.relief.t[0], u.tR); tex(1, A, u.tA); tex(2, B, u.tB); tex(3, C, u.tC); tex(4, this.fold, u.tFold); gl.uniform2f(u.uView, this.w, this.h); gl.uniform1f(u.uPx, this.px); gl.uniform1f(u.uFade, fade); gl.uniform1f(u.uBeat, this.beat); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST);
  }
  finish() { const x = new Uint8Array(4); this.gl.readPixels(0, 0, 1, 1, this.gl.RGBA, this.gl.UNSIGNED_BYTE, x); return x; }
  dispose() { const x = this.gl.getExtension("WEBGL_lose_context"); x?.loseContext(); return x; }
}
