// The matter of the repos room: the flank of something huge that lies along the wall. Heavy plates that grew over one another, wet leather between them, one lamp from the left. Every plate is a project.
// The chosen one always rests at the same place and lifts at its free edge; what burns under it is the only colour. A plate where much was done this month has a thin glow under its edge.
// Order of a picture: springs (here) -> shadow (the plates seen from the lamp) -> plates and leather with depth, four samples a pixel -> steam -> film finish. The plates are solid: twelve cut shapes, turned and scratched differently.
import { HEAD } from "./stage.js";
import { LEATHER, bake, later } from "./leather.js";
import { TEN, RING, which, row, step, inSight, heat } from "./flank-places.js";

const LONG = 1.10, DOWN = 0.74, HALF = 0.482, THICK = 0.125, REST = 0.165, KINDS = 12, ROUND = 112;   // a plate: its length, how far the next one lies below it, half its width, its rim, how it leans on the next one
const f = (x) => { const s = String(+x.toFixed(6)); return /[.e]/.test(s) ? s : s + "."; };
const seed = (i) => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };

// ---- a plate is cut once: outline with blunt corners, bits broken out of the free edge, a worn bevel, a real side. Position, smooth normal, kind (0 top, 1 rim, 2 below)
function cut(k) {
  const r = (n) => seed(k * 31 + n) - 0.5, L = LONG; let p = [[-.43, 0], [.43, 0], [.480, -.16], [.490 + r(1) * .02, -L + .17 + r(3) * .10], [.405 + r(4) * .07, -L + .02 + r(5) * .03], [.05 + r(11) * .3, -L + r(12) * .03], [-.400 + r(6) * .07, -L + .015 + r(7) * .03], [-.490 + r(8) * .02, -L + .16 + r(9) * .10], [-.480, -.16]];
  for (let n = 0; n < 2; n++) p = p.flatMap((a, i) => { const b = p[(i + 1) % p.length], t = n ? .25 : .09; return [[a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], [b[0] - (b[0] - a[0]) * t, b[1] - (b[1] - a[1]) * t]]; });
  const long = [0]; for (let i = 0; i < p.length; i++) { const b = p[(i + 1) % p.length]; long.push(long[i] + Math.hypot(b[0] - p[i][0], b[1] - p[i][1])); }
  const all = long[p.length], edge = []; for (let i = 0, j = 0; i < ROUND; i++) { const s = all * i / ROUND; while (long[j + 1] < s) j++; const a = p[j % p.length], b = p[(j + 1) % p.length], t = (s - long[j]) / (long[j + 1] - long[j]); edge.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  const bits = Array.from({ length: 7 }, (_, n) => ({ at: (seed(k * 53 + n) * .62 + .30) % 1 * ROUND, wide: 1.6 + 5 * seed(k * 59 + n), deep: .012 + .040 * seed(k * 61 + n) ** 2, slant: seed(k * 67 + n) * .8 + .1 }));
  const inside = edge.map((e, i) => { let d = .006 * (seed(k * 71 + i) - .3); for (const b of bits) { let x = (i - b.at + ROUND * 1.5) % ROUND - ROUND / 2; x /= b.wide; if (x > -1 && x < 1) d += b.deep * Math.min(1, Math.min((x + 1) / b.slant, (1 - x) / (1.4 - b.slant))); } return d; });
  const low = (y) => Math.min(1, Math.max(0, -y / L)), top = (x, y) => THICK * (.42 + .58 * low(y) ** .8) + .085 * (1 - (x / HALF) ** 2) * (.4 + .6 * low(y)) + .010 * Math.sin(x * 7 + k) * low(y);
  const C = [0, -L * .52], rings = [[0, 0, 0], [.4, 0, 0], [.7, 0, 0], [.86, 0, 0], [.935, 0, 0], [.968, .10, .5], [.988, .34, 1], [1, .62, 1], [.992, .86, 1], [.965, 1, 1], [.86, 1, 2], [0, 1, 2]], v = [], ix = [];
  for (const [s, down, kind] of rings) for (let i = 0; i <= ROUND; i++) { const e = edge[i % ROUND], to = [e[0] - C[0], e[1] - C[1]], l = Math.hypot(...to), q = s - (s > .8 && s <= 1 ? inside[i % ROUND] / l * (kind === 2 ? .4 : 1) : 0), x = C[0] + to[0] * q, y = C[1] + to[1] * q, t = top(x, y), rim = THICK * (.35 + .65 * low(y)), h = 1e-3, nx = -(top(x + h, y) - top(x - h, y)) / (2 * h), ny = -(top(x, y + h) - top(x, y - h)) / (2 * h), slope = [0, .25, .75][Math.min(2, Math.round(kind * 2))] * (kind === 2 ? 0 : 1); let n = kind === 2 ? [0, 0, -1] : [nx * (1 - slope) + to[0] / l * slope * 1.6, ny * (1 - slope) + to[1] / l * slope * 1.6, (1 - slope) - Math.max(0, down - .6)]; const m = Math.hypot(...n); v.push(x, y, t - down * rim, n[0] / m, n[1] / m, n[2] / m, kind); }
  for (let a = 0; a < rings.length - 1; a++) for (let i = 0; i < ROUND; i++) { const o = a * (ROUND + 1) + i, u = o + ROUND + 1; ix.push(o, u, o + 1, o + 1, u, u + 1); }
  return { v, ix };
}

// ---- the body all plates lie on: hide places (x to the right, y up the column, 1 = the width of a plate, 0 0 = the chosen one) -> space. It curves away to both sides; a muscle runs through it when it moves
const BODY = `uniform vec4 bend, wave; uniform mat3 look; uniform vec4 lens; uniform vec2 shift; uniform float aspect;
float Z(vec2 p){ float x = p.x - bend.z, r = x > 0. ? bend.x : bend.y, w = dot(p, wave.xy) - wave.z; return -r*x*x - bend.w*p.y*p.y + wave.w*exp(-w*w*.9) + .05*sin(p.x*1.1 + p.y*.6); }
mat3 frame(vec2 p, out vec3 o){ float e = .02, z = Z(p), dx = (Z(p + vec2(e, 0.)) - z)/e, dy = (Z(p + vec2(0., e)) - z)/e; o = vec3(p, z); vec3 X = normalize(vec3(1., 0., dx)), Y = vec3(0., 1., dy); Y = normalize(Y - X*dot(X, Y)); return mat3(X, Y, cross(X, Y)); }
vec4 onto(vec3 P){ vec3 c = P - vec3(0., 0., lens.x); return vec4(c.x*lens.y/aspect + shift.x*-c.z, c.y*lens.y + shift.y*-c.z, -c.z*1.002 - .4, -c.z); }\n`;
const PLATE = BODY + `layout(location=0) in vec3 at; layout(location=1) in vec3 nor; layout(location=2) in float kind; layout(location=3) in vec4 a; layout(location=4) in vec4 b; layout(location=5) in vec4 c;   // a = place, lift, seed; b = own heat, heat of the one above, roll, open; c = how open the one above stands, asleep
mat3 plate(out vec3 o){ mat3 F = frame(a.xy, o); float s = sin(a.z), k = cos(a.z), r = sin(b.z), q = cos(b.z); return look*F*mat3(1., 0., 0., 0., k, -s, 0., s, k)*mat3(q, 0., -r, 0., 1., 0., r, 0., q); }\n`;
const PLATE_VS = HEAD + PLATE + `out vec3 P, L; out vec3 N; out float K; flat out mat3 M; flat out vec4 I; flat out vec2 J; void main(){ vec3 o; M = plate(o); J = c.xy; P = look*o + M*at; N = nor; K = kind; L = at; I = vec4(b.x, b.y, a.w, b.w); gl_Position = onto(P); }`;
const DARK_VS = HEAD + PLATE + `uniform mat4 sun; void main(){ vec3 o; mat3 M = plate(o); gl_Position = sun*vec4(look*o + M*at, 1.); }`;
const SKIN_VS = HEAD + BODY + `out vec3 P; out vec2 H; flat out ivec2 none; out vec3 X, Y, N; uniform ivec2 grid; uniform vec4 field; void main(){ vec2 g = vec2(gl_VertexID%(grid.x + 1), gl_VertexID/(grid.x + 1))/vec2(grid); H = mix(field.xy, field.zw, g); vec3 o; mat3 F = look*frame(H, o); P = look*o; X = F[0]; Y = F[1]; N = F[2]; gl_Position = onto(P); }`;

const LIGHT = LEATHER + `uniform highp sampler2DShadow dark; uniform mat4 sun; uniform vec3 lampA, lampB, lampC, fireA, fireB; uniform vec4 lens, dusk, lampK; uniform vec2 pix; uniform float lit, fire, cold, time; uniform int flat_;
const vec3 EMBER = vec3(1., .245, .040), CORE = vec3(1., .47, .12);
float sees(vec3 P, vec3 n){ vec3 q = (sun*vec4(P + n*.018, 1.)).xyz*.5 + .5; float s = 0., r = 1.3/1024.; for(int i = 0; i < 4; i++) s += texture(dark, vec3(q.xy + (vec2(i & 1, i >> 1)*2. - 1.)*r, q.z - .0016)); return s*.25; }
float night(){ vec2 g = gl_FragCoord.xy/pix; return smoothstep(dusk.x, dusk.y, g.x)*smoothstep(dusk.z, dusk.w, g.y); }   // where the words stand the light has gone
float ember(vec3 P, vec3 n, vec3 v, float gloss){ vec3 ab = fireB - fireA, q = fireA + ab*clamp(dot(P - fireA, ab)/dot(ab, ab), 0., 1.) - P; float d2 = dot(q, q); q /= sqrt(d2); return (max(dot(n, q), 0.)*.05 + gloss*ggx(n, v, q, .34))*fire/(d2*d2*4.2 + d2*1. + .06); }\n`;
const PLATE_FS = LIGHT + `in vec3 P, L; in vec3 N; in float K; flat in mat3 M; flat in vec4 I; flat in vec2 J; out vec4 o; uniform sampler2D horn;
void main(){ vec3 v = normalize(vec3(0., 0., lens.x) - P), face = normalize(cross(dFdx(P), dFdy(P))); if(dot(face, v) < 0.) face = -face; float r1 = fract(I.z*7.31), r2 = fract(I.z*13.7), rim = clamp(K, 0., 1.)*step(K, 1.5);
  vec2 t = vec2(L.x/${f(HALF * 2.1)} + .5, -L.y/${f(LONG * 1.04)}), side = vec2(r1 > .5 ? 1. : -1., 1.); t.x = .5 + (t.x - .5)*side.x; vec4 h = texture(horn, (clamp(t, .012, .988) + vec2(floor(I.z*2.), floor(r2*2.)))*.5); h.xy *= side*vec2(1., -1.)*(I.z < .5 && r2 > .5 ? .38 : .75);
  vec4 g = grainAt(L.xy*.42 + I.z*5.); float along = L.x - L.y, lay = vn(vec2(L.z*110. + 5.*vn(vec2(along*4., I.z*70.)), along*5.)) - .5, bite = vn(vec2(along*30., L.z*46. + I.z*50.)) + .5*vn(vec2(along*73., L.z*97.)) - .75; vec3 n0 = normalize(M*normalize(N)); vec2 sl = h.xy*(1. - rim) + g.xy*.16; Coat s; vec3 d = M[0]*(sl.x + bite*.55*rim) + M[1]*(sl.y + bite*.3*rim) + M[2]*(lay*1.2 + bite*.4)*rim;
  s.m = normalize(mix(n0, face, rim*.40) - d); s.c = normalize(mix(n0, face, rim*.30) - d*.75); float worn = smoothstep(.25, .75, h.z); s.cav = mix(.35, 1., smoothstep(.10, .40, h.z)); s.a = mix(.46, .34, worn); s.k = mix(.22, .11, worn) + rim*.05; s.cav *= mix(1., .35, smoothstep(.45, 1., K)*smoothstep(.35, -.75, normalize(N).z)); s.k = sqrt(s.k*s.k + h.w*.10); s.wet = 1.;
  if(K > 1.5){ s.m = s.c = -M[2]; s.cav = .3; }
  float sh = sees(P, n0), w = lamp(s, v, P, lampA, lampB, lampK.x)*lampK.y*sh; vec3 c = vec3(.80, .92, 1.)*w;
  if(flat_ > 0){ float q = .06 + .8*max(dot(s.m, normalize(lampC - P)), 0.)*sh; o = vec4(vec3(q) + EMBER*ember(P, s.m, v, 1.), 1.); return; }
  float e = -(L.y + ${f(LONG - DOWN)}), glim = .35 + .9*smoothstep(.25, .75, vn(vec2(L.x*7., I.z*90.))), under = (exp(e > 0. ? -e*70. : e*30.) + .10*exp(-abs(e)*13.))*smoothstep(.16 + .32*I.y, .05 + .30*I.y, abs(L.x + .05*sin(I.z*40.)))*step(K, 1.5)*glim;   // the glow that comes out under the edge of the one above
  float low = smoothstep(.55, 1., K)*step(K, 1.5)*smoothstep(${f(-LONG * .80)}, ${f(-LONG * .97)}, L.y)*smoothstep(.5, -.9, normalize(N).z);
  c *= lit*mix(.62, 1., rim)*(1. - .72*J.y); c += vec3(.80, .92, 1.)*I.w*lit*(1. - rim)*step(K, 1.5)*(.0035 + .055*pow(max(dot(s.c, normalize(vec3(-.42, .72, .55))), 0.), 9.))*(.4 + .8*h.z); float there = night(); vec3 warm = EMBER*(ember(P, s.m, v, 1.1)*mix(.6, 1.2, h.z) + there*there*(pow(I.y, 1.6)*(1. - J.x)*under*.73*(.5 + h.z) + pow(I.x, 1.6)*low*.15));   // no glow behind the words
  o = vec4(min(c + warm*(1. - cold), vec3(6.))*there + vec3(.0010, .0015, .0021), 1.); }`;
const SKIN_FS = LIGHT + `in vec3 P; in vec2 H; in vec3 X, Y, N; out vec4 o; uniform vec2 slid;
void main(){ vec3 v = normalize(vec3(0., 0., lens.x) - P), n = normalize(N); vec2 p = H + slid; Coat s = coat(n, normalize(X), normalize(Y), grainAt(p*.30), .85, .75); float sh = sees(P, n), w = lamp(s, v, P, lampA, lampB, lampK.x)*lampK.y*sh;
  if(flat_ > 0){ o = vec4(vec3(.02 + .3*max(dot(n, normalize(lampC - P)), 0.)*sh) + EMBER*ember(P, n, v, 1.), 1.); return; }
  vec2 q = H; float bed = smoothstep(.56, .36, abs(q.x))*smoothstep(-1.05, -.62, q.y)*smoothstep(.06, -.04, q.y), coal = smoothstep(.86, .22, .5*vn(q*vec2(8., 11.) + 3.) + .3*vn(HR*q*21. - 7.) + .2*vn(q*47.)); float deep = smoothstep(-.95, -.35, q.y); vec3 hot = mix(EMBER, CORE, coal*deep*.8)*(.12 + 1.5*coal*coal)*bed*fire*(.35 + .65*s.cav)*(.12 + deep*deep);
  o = vec4(min(vec3(.80, .92, 1.)*w*lit*(1. - .98*smoothstep(0., .25, bed)*min(fire, 1.)) + (EMBER*min(ember(P, s.m, v, .35), .9) + hot)*(1. - cold), vec3(6.))*night() + vec3(.0010, .0015, .0021), 1.); }`;
const HORN = `in vec2 uv; out vec4 o; uniform sampler2D a; void main(){ vec2 e = vec2(1.4/1024.), g = vec2(0.); float h = 0.; for(int i = 0; i < 8; i++){ float k = float(i)*.7854; vec2 d = vec2(cos(k), sin(k)); float x = sqrt(texture(a, vec2(uv.x, 1. - uv.y) + d*e*vec2(1., -1.)).r); g += d*x; h += x*.125; } g *= .25/e*.5*.030; g /= sqrt(1. + dot(g, g)*.6); o = vec4(g, clamp((h - .5)*1.6 + .5, 0., 1.), dot(g, g)); }`;
const STEAM = `in vec2 uv; out vec4 o; uniform float time, fire, aspect; uniform vec4 from; uniform vec4 dusk; float hash(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y)*q.z); } float vn(vec2 p){ vec2 i = floor(p), f = p - i; f = f*f*(3. - 2.*f); return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y); }
float fb(vec2 p){ float s = 0., a = .5; for(int i = 0; i < 4; i++){ s += a*vn(p); p = mat2(1.6, 1.2, -1.2, 1.6)*p + 3.1; a *= .5; } return s; }
void main(){ vec2 p = (uv - from.xy)*vec2(aspect, 1.)/from.z; float up = p.y; vec2 q = vec2(p.x - .18*up*up - .25*up, up); float w = .42 + .35*max(up, 0.); q += (vec2(vn(q*1.4 + vec2(3.3, -time*.5)), vn(q*1.4 + vec2(7., -time*.5))) - .5)*.7*clamp(up + .3, 0., 1.); float m = exp(-q.x*q.x/(w*w))*smoothstep(-.18, .25, up)*exp(-max(up, 0.)*1.15); if(m < .004) discard; float d = smoothstep(.36, .78, fb(q*vec2(2.1, 1.2) + vec2(0., -time*.42)));
  o = vec4((vec3(.80, .92, 1.)*.10*smoothstep(.1, 1.0, up) + vec3(1., .245, .04)*.34*exp(-max(up, 0.)*2.2))*d*m*fire*from.w*smoothstep(dusk.x, dusk.y, uv.x), 1.); }`;

const spring = (b, k, to, w, d, dt) => { const v = "v" + k; b[v] = ((b[v] || 0) + (to - b[k]) * w * w * dt) / (1 + 2 * d * w * dt + w * w * dt * dt); b[k] += b[v] * dt; }; // never explodes, overshoots once when d < 1
const calm = (v, e) => !(v > e || v < -e), GX = 72, GY = 72, MOST = 160;
const mul = (a, b) => { const o = new Float32Array(9); for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o[c * 3 + r] = a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2]; return o; };

const LEAF = (LONG - DOWN) / DOWN, HIGH = .2;   // how much of a plate the one above covers, in rows; how high its back stands over the hide
const lies = ([a, b]) => [a, row(a, b)];

/** a new flank. The room gives it set(list, pick), go(i), and listens: onpick(i), onopen(i) */
export default () => ({
  // place = the lattice name of where the chosen one lies; x, r (columns, rows) = where the hide stands now, it runs after goal
  list: [], pick: 0, place: [0, 0], x: 0, r: 0, vx: 0, vr: 0, goal: null, held: null, run: null, wave: null, breath: 0, open: new Map(), hot: -1, awake: 0, born: 0, far: false, K: {}, view: {},
  /** list in the order he wants: { id, work: commits of 30 days }. Another order: a wave goes through the hide and the plates lie anew */
  set(list, pick = 0) {
    const same = this.list.length === list.length && this.list.every((x, i) => x.id === list[i].id), first = !this.list.length; this.list = list.map((x) => ({ id: x.id, heat: heat(x.work) })); this.pick = Math.max(0, Math.min(list.length - 1, pick)); this.held = this.run = null; this.hot = -1;
    if (!same) { this.place = step([0, 0], this.pick, list.length); [this.x, this.r] = lies(this.place); this.vx = this.vr = 0; this.open.clear(); if (!first) this.wave = { x: -.5, y: -.87, t: 0, a: .34 }; } else this.place = step(this.place, this.pick, list.length); this.wake();
  },
  wake() { this.awake = 0; clearTimeout(this.sleep); this.S?.ask(); },
  /** on to another plate. true when it is another one */
  go(i, place = null) {
    i = Math.max(0, Math.min(this.list.length - 1, i)); this.wake(); if (i === this.pick || !this.list.length) return false; const was = lies(this.place); this.place = place || step(this.place, i, this.list.length); this.pick = i; const to = lies(this.place), x = to[0] - was[0], y = (to[1] - was[1]) * DOWN, l = Math.hypot(x, y) || 1; // the wave runs the way the hide slides
    if (!this.wave) this.wave = { x: x / l, y: y / l, t: 0, a: Math.min(.20, .11 + l * .02) }; this.onpick?.(i); return true;
  },
  async load(S) {
    const { gl } = S; this.S = S; let art; [this.pPlate, this.pSkin, this.pDark, this.pHorn, this.pSteam, this.tile, art] = await Promise.all([later(S, PLATE_FS, PLATE_VS, "plates"), later(S, SKIN_FS, SKIN_VS, "between"), later(S, "void main(){}", DARK_VS, "shadow"), later(S, HORN, undefined, "horn"), later(S, STEAM, undefined, "steam"), bake(S), S.picture(new URL("../art/horn.webp", import.meta.url).href)]);
    this.horn = S.target(1024, 1024, { mips: true }); S.pass(this.pHorn, this.horn, { a: art }); S.mips(this.horn); art.free(); const an = gl.getExtension("EXT_texture_filter_anisotropic"); if (an) { gl.bindTexture(gl.TEXTURE_2D, this.horn.t); gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); }
    const main = this.main = gl.getParameter(gl.VERTEX_ARRAY_BINDING), all = Array.from({ length: KINDS }, (_, k) => cut(k)), V = new Float32Array(all.flatMap((p) => p.v)), X = new Uint16Array(all[0].ix), one = all[0].v.length * 4; this.count = X.length; this.data = new Float32Array(MOST * 12); this.inst = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.inst); gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    const vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, V, gl.STATIC_DRAW);
    this.vao = all.map((_, k) => { const a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, vb); for (const [i, n, at] of [[0, 3, 0], [1, 3, 12], [2, 1, 24]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 28, k * one + at); } for (let i = 3; i < 6; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); if (!k) gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, X, gl.STATIC_DRAW); return a; });
    this.skin = gl.createVertexArray(); gl.bindVertexArray(this.skin); const G = new Uint16Array(GX * GY * 6); let n = 0; for (let y = 0; y < GY; y++) for (let x = 0; x < GX; x++) { const a = y * (GX + 1) + x, b = a + 1, c = a + GX + 1; G.set([a, b, c, b, c + 1, c], n); n += 6; } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, G, gl.STATIC_DRAW); gl.bindVertexArray(main); gl.bindBuffer(gl.ARRAY_BUFFER, null);
    const t = gl.createTexture(), b = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 1024, 1024); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); this.dark = { t, f: b };
    for (const P of [this.pPlate, this.pSkin]) { gl.useProgram(P.p); if (P.u.dark) gl.uniform1i(P.u.dark.at, 12); } this.size(S);
  },
  size(S) {
    const { gl } = S; if (this.ms) { gl.deleteFramebuffer(this.ms.f); gl.deleteRenderbuffer(this.ms.c); gl.deleteRenderbuffer(this.ms.d); } const n = Math.min(4, Math.max(0, ...(gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES) || [0]))), b = gl.createFramebuffer(), c = gl.createRenderbuffer(), d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA16F, S.w, S.h); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, S.w, S.h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); this.ms = { f: b, c, d };
    this.look(S);
  },
  look(S) {
    // x, y: where the chosen plate's hinge lies in the picture; unit: the width of a plate in half heights; turn: how slanted the columns run; tilt: how far the wall leans away; eye: how near we stand
    const tall = S.tall; this.view = Object.assign(tall ? { x: .56, y: .20, unit: .285, eye: 9, turn: -.40, tilt: .62, bend: [.05, .03, -.3, .03], dusk: [-.2, -.1, .54, .68] } : { x: .345, y: .37, unit: .425, eye: 7.5, turn: -.42, tilt: .62, bend: [.085, .03, -.3, .03], dusk: [.66, .44, .08, .30] }, this.V0);
    this.K = Object.assign({ lift: .46, lampA: [-5.5, -3.2, 1.0], lampB: [-4.9, 2.4, 1.8], lampR: .4, power: 24, fire: 1, steam: 1.3, flat: 0 }, this.K0);
  },
  enter(S) { this.born = 0; this.far = false; this.held = this.run = null; if (!S?.less) { [this.x, this.r] = lies(this.place); this.x += 1.6; this.r -= .5; this.open.clear(); } this.wake(); },
  leave() { clearTimeout(this.sleep); }, stop() { clearTimeout(this.sleep); },
  free(S) { clearTimeout(this.sleep); this.S = null; },
  /** one designed picture: the chosen one stands open, nothing slides */
  still(S) { clearTimeout(this.sleep); [this.x, this.r] = lies(this.place); this.vx = this.vr = 0; this.wave = null; this.breath = 0; this.hot = -1; this.open = new Map([[this.pick, { open: 1, vopen: 0 }]]); this.born = 9; this.awake = 99; this.frame(S, 0, 0); },
  frame(S, time, dt) {
    const { gl } = S, W = this.view, K = this.K, n0 = this.list.length; this.born += dt; this.awake += dt; if (this.far) return false; // no repos: every plate is a blank one and lies shut
    let goes = this.awake < 2.6 || this.born < 1.2 || S.cold > .01 && S.cold < .99;
    // ---- the hide is heavy: under the finger it goes with him, thrown it slides on, and it always comes to rest on a plate
    if (this.run) { const q = this.run, g = this.goal, slow = Math.exp(-dt * 2.7); g[0] += q[0] * dt; g[1] += q[1] * dt; q[0] *= slow; q[1] *= slow; this.nearest(); if (Math.hypot(...q) < 1.3) this.run = null; }
    const rest = lies(this.place), to = this.held || this.run ? [this.goal[0] + (rest[0] - this.goal[0]) * .22, this.goal[1] + (rest[1] - this.goal[1]) * .22] : rest, w = this.held ? 26 : this.run ? 18 : 7.6; spring(this, "x", to[0], w, this.held ? .9 : .74, dt); spring(this, "r", to[1], w, this.held ? .9 : .74, dt); if (this.held || this.run || !calm(this.vx, .004) || !calm(this.vr, .004)) goes = true;
    const off = Math.hypot(rest[0] - this.x, (rest[1] - this.r) * DOWN), speed = Math.min(6, Math.hypot(this.vx, this.vr * DOWN)), near = dt ? Math.max(0, Math.min(1, 1.35 - off * 1.5)) : 1; if (!this.open.has(this.pick)) this.open.set(this.pick, { open: 0, vopen: 0 });
    for (const [i, o] of this.open) { const on = i === this.pick; spring(o, "open", on ? near : i === this.hot ? .16 : 0, on ? 8.5 : 12, on ? .5 : .62, dt); if (!calm(o.vopen, .006)) goes = true; else if (!on && i !== this.hot && calm(o.open, .004)) this.open.delete(i); }
    if (this.wave) { this.wave.t += dt; if (this.wave.t >= 1.5) this.wave = null; else goes = true; } const wave = this.wave, ws = wave ? -3.2 + wave.t * 6.4 : 0, wa = wave ? wave.a * Math.min(1, wave.t * 5) * Math.min(1, (1.5 - wave.t) * 2.5) : 0;
    if (this.breath > 0) { this.breath = Math.max(0, this.breath - dt / 4.2); if (this.breath) goes = true; } const air = this.breath > 0 ? Math.sin(Math.PI * this.breath) ** 2 : 0;
    // ---- which plates are in the picture, how each one stands
    const mid0 = Math.round(this.x), seen = inSight([mid0, Math.round(this.r - (mid0 & 1) * .5)], n0, { left: 5, right: 4, up: 6, down: 6 }), D = this.data, bins = Array.from({ length: KINDS }, () => []);
    const mine = (a, i) => i >= 0 && (i !== this.pick || a === this.place[0]), how = (a, i) => mine(a, i) ? this.open.get(i)?.open || 0 : 0; let ox = 0, oy = 0, on = 0, fa = 99, fi = -1; for (const [a, b, i] of seen) { const o = how(a, i); if (o > on) { on = o; fa = a; fi = i; ox = -(a - this.x); oy = -(row(a, b) - this.r) * DOWN; } } // it burns under the one that stands open widest
    for (const [a, b, id] of seen) { const i = id < 0 ? 1009 + Math.abs(a * 131 + b * 17) : id, x = -(a - this.x), y = -(row(a, b) - this.r) * DOWN, o = how(a, id), burns = id >= 0 && id === fi && a === fa, s = seed(i + 11), dx = x - ox, dy = y - oy, away = burns ? 0 : on * Math.exp(-(dx * dx + dy * dy) * .8), up = which(a, b - 1, n0), at = wave ? x * wave.x + (y - .5) * wave.y - ws : 9, ripple = wa * Math.exp(-at * at * 1.1) * 1.5;
      const lift = REST + (seed(i + 23) - .5) * .05 + o * K.lift + away * (dy > 0 ? .16 : -.03) + ripple + speed * (.012 + .02 * seed(i + 91)) + air * .035 * (1 + Math.sin(i * 2.4));
      bins[Math.floor(seed(i + 57) * KINDS)].push([x, y, lift, s, id < 0 ? 0 : this.list[id].heat, up < 0 ? 0 : this.list[up].heat, (seed(i + 71) - .5) * .09 - away * Math.sign(dx) * .24 * Math.min(1, Math.abs(dx)) + ripple * .3 * (s - .5), burns ? on : 0, up >= 0 && up === fi && a === fa ? on : 0, id < 0 ? 1 : 0, 0, 0]); }
    let n = 0; const runs = bins.map((b) => { const at = n; for (const p of b) if (n < MOST) { D.set(p, n * 12); n++; } return [at, n - at]; }); gl.bindBuffer(gl.ARRAY_BUFFER, this.inst); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D, 0, n * 12);
    const plates = () => { gl.bindBuffer(gl.ARRAY_BUFFER, this.inst); runs.forEach(([at, many], k) => { if (!many) return; gl.bindVertexArray(this.vao[k]); for (let i = 0; i < 3; i++) gl.vertexAttribPointer(3 + i, 4, gl.FLOAT, false, 48, at * 48 + i * 16); gl.drawElementsInstanced(gl.TRIANGLES, this.count, gl.UNSIGNED_SHORT, 0, many); }); gl.bindVertexArray(this.main); };
    // ---- the wall as we see it, the lamp as it sees the wall
    const s = Math.sin(W.turn), c = Math.cos(W.turn), st = Math.sin(W.tilt), ct = Math.cos(W.tilt), look = mul([1, 0, 0, 0, ct, -st, 0, st, ct], [c, s, 0, -s, c, 0, 0, 0, 1]), at = (p) => [0, 1, 2].map((i) => look[i] * p[0] + look[3 + i] * p[1] + look[6 + i] * p[2]);
    const mid = K.lampA.map((v, i) => (v + K.lampB[i]) / 2), len = Math.hypot(...mid), d = mid.map((v) => v / len), sx = [d[2], 0, -d[0]], sl = Math.hypot(...sx); sx.forEach((v, i) => { sx[i] = v / sl; }); const sy = [d[1] * sx[2] - d[2] * sx[1], d[2] * sx[0] - d[0] * sx[2], d[0] * sx[1] - d[1] * sx[0]], R = W.reach || 4.6, F = 7, sun = new Float32Array([sx[0] / R, sy[0] / R, -d[0] / F, 0, sx[1] / R, sy[1] / R, -d[1] / F, 0, sx[2] / R, sy[2] / R, -d[2] / F, 0, 0, 0, 0, 1]);
    const fy = .5, z = .10 + .22 * on, fireA = at([ox - .30, oy - fy, z]), fireB = at([ox + .30, oy - fy, z]), body = { bend: W.bend, wave: wave ? [wave.x, wave.y, ws, wa] : [0, 1, 0, air * .05], look, lens: [W.eye, W.unit * W.eye, 0, 0], shift: [W.x * 2 - 1, 1 - W.y * 2], aspect: S.w / S.h }, light = { ...body, sun, tile: this.tile, lampA: K.lampA, lampB: K.lampB, lampC: mid, lampK: [K.lampR, K.power, 0, 0], fireA, fireB, fire: K.fire * on * (1 + air * .35), dusk: W.dusk, pix: [S.w, S.h], lit: Math.min(1, this.born / .9), cold: S.cold, time, flat_: K.flat };
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.frontFace(gl.CW);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.dark.f); gl.viewport(0, 0, 1024, 1024); gl.clear(gl.DEPTH_BUFFER_BIT); S.set(this.pDark, { ...body, sun }); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); plates(); gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.ms.f); gl.viewport(0, 0, S.w, S.h); gl.clearColor(.0010, .0015, .0021, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D, this.dark.t);
    S.set(this.pPlate, { ...light, horn: this.horn }); plates(); gl.disable(gl.CULL_FACE); S.set(this.pSkin, { ...light, field: [-5, -4.6, 5, 5.4], slid: [-this.x, -this.r * DOWN] }); gl.uniform2i(this.pSkin.u.grid.at, GX, GY); gl.bindVertexArray(this.skin); gl.drawElements(gl.TRIANGLES, GX * GY * 6, gl.UNSIGNED_SHORT, 0); gl.bindVertexArray(this.main); gl.disable(gl.DEPTH_TEST);
    gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.ms.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, S.hdr.f); gl.blitFramebuffer(0, 0, S.w, S.h, 0, 0, S.w, S.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    if (on > .02 && K.steam && !K.flat) { const p = at([ox, oy - LONG * .9, .5]), k = W.eye - p[2], u = [(p[0] * body.lens[1] / body.aspect / k + body.shift[0]) * .5 + .5, (p[1] * body.lens[1] / k + body.shift[1]) * .5 + .5]; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); S.pass(this.pSteam, null, { from: [u[0], u[1], W.unit * .62, K.steam], fire: on * (1 - S.cold), dusk: W.dusk }); gl.disable(gl.BLEND); }
    // at rest nothing is drawn. Now and then it draws one slow breath, only where he looks at it
    if (!goes && !S.less && !S.calm) { clearTimeout(this.sleep); this.sleep = setTimeout(() => { if (!this.S || this.far || document.hidden) return; this.breath = 1; this.S.ask(); }, 15000); }
    return goes;
  },
  // ---- the hand: a place of the picture (0..1) <-> a place on the hide
  sees([x, y], z = HIGH) { const W = this.view, S = this.S, [bx, by, bz, bw] = W.bend, u = x - bz, h = z - (u > 0 ? bx : by) * u * u - bw * y * y, s = Math.sin(W.turn), c = Math.cos(W.turn), st = Math.sin(W.tilt), ct = Math.cos(W.tilt), X = c * x - s * y, Y = s * x + c * y, k = W.eye / (W.eye - (ct * h - st * Y)); return [(X * W.unit * k * S.h / S.w + W.x * 2 - 1) * .5 + .5, .5 - ((ct * Y + st * h) * W.unit * k + 1 - W.y * 2) * .5]; },
  under(x, y) { let p = [0, 0]; for (let i = 0; i < 7; i++) { const e = .01, a = this.sees(p), b = this.sees([p[0] + e, p[1]]), c = this.sees([p[0], p[1] + e]), m = (b[0] - a[0]) / e, n = (c[0] - a[0]) / e, o = (b[1] - a[1]) / e, q = (c[1] - a[1]) / e, d = m * q - n * o; if (Math.abs(d) < 1e-7) break; const u = x - a[0], v = y - a[1]; p = [Math.max(-7, Math.min(6, p[0] + (u * q - n * v) / d)), Math.max(-7, Math.min(7, p[1] + (m * v - u * o) / d))]; } return p; },
  /** the plate that lies there: [column, row, project] */
  plate(x, y) { const p = this.under(x, y), a = Math.round(this.x - p[0]), b = Math.floor(this.r - p[1] / DOWN - LEAF - (a & 1) * .5); return [a, b, which(a, b, this.list.length)]; },
  /** while it slides, the plate that comes to the place is the chosen one */
  nearest() { const n = this.list.length, g = this.goal; if (n < RING) { const ends = lies([Math.floor((n - 1) / TEN), 0])[0]; g[0] = Math.max(-.4, Math.min(ends + .4, g[0])); g[1] = Math.max(-.6, Math.min(Math.min(n, TEN) - .4, g[1])); } const a = Math.round(g[0]), b = Math.round(g[1] - (a & 1) * .5), i = which(a, b, n); if (i < 0) return; this.place = [a, b]; if (i !== this.pick) { this.pick = i; this.onpick?.(i); } },
  hand(S, e) {
    if (!this.list.length || this.far) return false; const now = e.event.timeStamp;
    if (e.type === "wheel") { const k = e.event.deltaMode === 1 ? 32 : e.event.deltaMode === 2 ? 400 : 1, side = Math.abs(e.event.deltaX) > Math.abs(e.event.deltaY), px = (side ? -e.event.deltaX : e.event.deltaY) * k; if (now - (this.rolled || 0) > 260 || side !== this.side) this.roll = 0; this.rolled = now; this.side = side; this.run = null; this.roll = (this.roll || 0) + px; const need = side ? 120 : 56, n = Math.trunc(this.roll / need); if (n) { this.roll -= n * need; this.go(this.on(n * (side ? TEN : 1))); } return true; }
    if (e.type === "down") { const [, , i] = this.plate(e.x, e.y); if (S.tall ? e.y > .5 : e.x > .56) return false; this.run = null; this.held = { from: this.under(e.x, e.y), x: this.x, r: this.r, way: 0 }; this.goal = [this.x, this.r]; this.speed = [0, 0]; this.last = now; this.hot = -1; if (i >= 0) { const o = this.open.get(i) || { open: 0, vopen: 0 }; o.vopen -= i === this.pick ? 2.4 : 1.6; this.open.set(i, o); } this.wake(); return true; } // what he touches gives way at once
    if (!this.held) { if (e.type !== "move" || S.hand.touch) return false; const i = (S.tall ? e.y > .5 : e.x > .56) ? -1 : this.plate(e.x, e.y)[2], hot = i === this.pick ? -1 : i; if (hot !== this.hot) { this.hot = hot; if (hot >= 0 && !this.open.has(hot)) this.open.set(hot, { open: 0, vopen: 0 }); this.wake(); } return false; }
    const h = this.held;
    if (e.type === "move") { const p = this.under(e.x, e.y), g = [h.x + p[0] - h.from[0], h.r + (p[1] - h.from[1]) / DOWN], gone = Math.max(4, now - this.last) / 1000; h.way += Math.abs(e.dx) + Math.abs(e.dy); this.speed = this.speed.map((v, i) => v + ((g[i] - this.goal[i]) / gone - v) * .4); this.last = now; this.goal = g; if (h.way > .012) this.nearest(); this.wake(); return true; }
    this.held = null; if (e.type === "up" && h.way < .012) { const [a, b, i] = this.plate(e.x, e.y); if (i === this.pick) this.onopen?.(i); else if (i >= 0) this.go(i, [a, b]); } else if (Math.hypot(...this.speed) > 2.2 && now - this.last < 90) { const l = Math.hypot(...this.speed), k = Math.min(1, 16 / l); this.run = this.speed.map((v) => v * k); this.goal = [this.x, this.r]; } this.wake(); return true;
  },
  /** so many plates further: on a ring it goes round */
  on(by) { const n = this.list.length, i = this.pick + by; return n >= RING ? ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i)); },
});
