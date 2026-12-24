// The matter of the PC room: the inside of his own heavy black coat, one garment, all its edges lost in black. In its pockets lie real things; a pocket without a folder is shut.
// One low light comes in from the opening of the coat and goes where his hand is. Two pictures of the same coat, one full, one with every pocket shut, are mixed pocket by pocket; light, relief, depth and what a pocket does when he touches it live here.
// Reach in: the eye goes down into the pocket, the coat goes black, and what is left is its rim: one thin edge of light across the top. The files (words of the room) are the brightest thing.
import { later } from "./leather.js";
import { layout, hang, tall, DEEP } from "../rooms/pc-rules.js";

const N = DEEP + 1;
const COAT = `in vec2 uv; out vec4 o; uniform sampler2D full, shut, rim; uniform vec3 cam, beam; uniform vec4 hangs, pk[${N}], st[${N}], look, edge; uniform vec2 sway; uniform float aspect, high, born, cold, deep, tall_, gulp;
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y)*q.z); }
float vn(vec2 p){ vec2 i = floor(p), f = p - i; f = f*f*(3. - 2.*f); return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y); }
const vec3 LUM = vec3(.3, .6, .1);
// how near a part of the coat hangs: its two front sides 1, the lining behind them 0
float near(vec2 q){ return tall_ > .5 ? smoothstep(.19, .13, q.x - .02*(1. - q.y)) + smoothstep(.74, .80, q.x) : smoothstep(.31, .26, q.x) + smoothstep(.69, .725, q.x); }
void main(){
  vec2 P = cam.xy + (uv - .5)*vec2(aspect, 1.)*cam.z; float spot = 0., mine = 0., off = 1.;
  // a pocket he touches comes a little nearer, and what lies in it comes up out of its mouth
  for(int k = 0; k < ${N}; k++){ if(abs(st[k].z) < .002) continue; vec2 d = (P - pk[k].xy)/pk[k].zw; float w = exp(-dot(d, d)*.9); P -= (P - pk[k].xy)*.055*st[k].z*w; float up = P.y - st[k].w; if(up > 0.) P.y -= up*.09*st[k].z*smoothstep(1.35, .8, max(abs(d.x), abs(d.y))); }
  vec2 q = vec2((P.x - hangs.x)/hangs.z, 1. - (hangs.y - P.y)/hangs.w); float n = near(q); q.x += (n - .35)*sway.x*.010; q.y += (n - .35)*sway.y*.006 + .0016*sin(q.x*17. + sway.x*2.)*sway.x;   // the front sides hang nearer: they move against the lining
  for(int k = 0; k < ${N}; k++){ vec2 d = (P - pk[k].xy)/pk[k].zw; float r = max(abs(d.x), abs(d.y)); if(r > 2.6) continue; mine = max(mine, st[k].x*smoothstep(1.06, .97, r)); spot += st[k].y*exp(-dot(d, d)*.62); off = min(off, 1. - (1. - st[k].x)*smoothstep(1.25, .7, r)); }
  vec3 A = texture(full, q).rgb, B = texture(shut, q).rgb, c = mix(B, A, mine);
  // the light: low, from the opening at the left; it dies on its way across. relief: what leans toward the lamp gets more of it, so the folds move when it moves
  vec2 to = beam.xy - P; float far = length(to*vec2(.80, 1.)), pool = exp(-far*far/(beam.z*beam.z)); vec2 l = normalize(to + vec2(-.35, .12))*.0042*vec2(1./hangs.z, 1.);
  float a = dot(textureLod(shut, q + l, 1.).rgb, LUM), b = dot(textureLod(shut, q - l, 1.).rgb, LUM), lean = clamp((b - a)/(a + b + .004), -.6, .6);
  float x = (P.x - hangs.x)/hangs.z, rake = exp(-pow(max(x - .05, 0.)/.46, 2.))*smoothstep(-.52, .28, P.y);
  float li = look.x*mix(.55, 1., off) + look.y*rake + look.z*pool*mix(.45, 1., off) + look.w*spot; li *= 1. + lean*1.5*min(1., li*1.6);
  float open_ = smoothstep(0., 1., clamp(born*1.5 - x*.55, 0., 1.)); li *= open_;   // he opens it: the light runs over the lining once
  float y = dot(c, LUM); c = mix(vec3(y), c, mix(.30, .82, clamp(li, 0., 1.))); c *= pow(max(y, 1e-4)/.12, .34*(1. - clamp(li, 0., 1.)));   // in the dark only the edges and the metal are left
  c *= li*(1. + .30*(hash(floor(uv*vec2(aspect, 1.)*high*.5)) - .5));   // the weave
  float lost = smoothstep(0., .035, q.x)*smoothstep(1., .965, q.x)*smoothstep(0., .10, q.y)*mix(smoothstep(1., .93, q.y), 1., edge.x); c *= lost*mix(1., smoothstep(edge.z, edge.w, uv.y), edge.y);
  c = mix(c, vec3(y*li)*vec3(.62, .82, 1.1), cold*.8);
  // inside a pocket: black, and its rim above
  if(deep > .002){ float d = smoothstep(.10, .80, deep); c *= 1. - d; float s = mix(.80, 1., d), wide = tall_ > .5 ? .62 : 1.; vec2 r = vec2(((uv.x - .5)*s + .5)*wide + (tall_ > .5 ? .30 : 0.), 1. - ((1. - uv.y)*s + (tall_ > .5 ? .004 : .03) + (1. - d)*.10 + gulp*.03)/(.26*aspect/wide));
    if(r.y > .001 && r.y < .999){ vec3 e = texture(rim, r).rgb; float g = dot(e, LUM)*smoothstep(.0, .08, r.y), at = exp(-pow((uv.x - beam.x)/(tall_ > .5 ? .55 : .36), 2.)); c += vec3(.93, .97, 1.)*g*mix(.06, .80, at)*d*mix(vec3(1.), vec3(.6, .8, 1.1), cold); } }
  o = vec4(max(c, 0.) + .00033, 1.); }`;

const spring = (b, k, to, w, d, dt) => { const v = "v" + k; b[v] = ((b[v] || 0) + (to - b[k]) * w * w * dt) / (1 + 2 * d * w * dt + w * w * dt * dt); b[k] += b[v] * dt; }, calm = (v, e = 0.002) => v < e && v > -e;

/** the coat. The room gives it set(pockets), hot(i), open(i), gulp(); it tells the room nothing: every pocket is a link of the page */
export default () => ({
  pockets: Array.from({ length: N }, () => ({ is: 0, s: 0, l: 0, r: 0 })), eye: { z: 1, y: 0 }, near: -1, inside: -1, last: DEEP, f: { f: 0 }, c: { x: 0, y: 0, z: 1.1 }, beam: { x: -0.35, y: 0.1, s: 0.3 }, sway: { x: 0, y: 0 }, awake: 0, born: 0, shut: 0,
  /** which pockets are somebody's. The others are shut and in the dark */
  set(used) { this.pockets.forEach((p, i) => { p.is = used.includes(i) ? 1 : 0; if (this.born < 0.1) p.s = p.is; }); this.wake(); },
  /** the coat seen from further away, because words stand above it */
  fit(eye) { if (this.eye.z === eye.z && this.eye.y === eye.y) return; const c = this.c, first = this.born < 0.1; this.eye = eye; if (first && this.inside < 0) Object.assign(c, { x: 0, y: eye.y, z: eye.z * 1.05 }); this.wake(); },
  hot(i) { if (this.near === i) return; this.near = i; this.wake(); },
  open(i, hard = false) { if (this.inside === i) return; this.inside = i; if (i >= 0) this.last = i; if (hard) this.jump(); this.wake(); },
  /** what lies in it changes: the rim gives way for a moment */
  gulp() { this.shut = 0.13; this.wake(); },
  wake() { this.awake = 0; this.S?.ask(); },
  async load(S) { this.S = S; this.way = tall(S.w / S.h); const kind = this.way ? "phone" : "pc"; [this.P, this.full, this.none, this.rim] = await Promise.all([later(S, COAT, undefined, "coat"), S.picture(`art/coat-${kind}.webp`), S.picture(`art/coat-${kind}-shut.webp`), S.picture("art/coat-rim.webp")]); this.size(S); },
  size(S) { const a = S.w / S.h; this.at = layout(a); this.hangs = hang(a); this.u = { pk: new Float32Array(N * 4), st: new Float32Array(N * 4) }; this.K = tall(a) ? [0.24, 0.42, 0.70, 1.0] : [0.16, 0.34, 0.66, 1.0]; /* everywhere | from the opening | where the lamp is | on the pocket he touches */
    if (this.P && tall(a) !== this.way) { this.way = tall(a); const kind = this.way ? "phone" : "pc", old = [this.full, this.none]; Promise.all([S.picture(`art/coat-${kind}.webp`), S.picture(`art/coat-${kind}-shut.webp`)]).then(([f, n]) => { [this.full, this.none] = [f, n]; old.forEach((t) => t.free()); this.wake(); }).catch(() => {}); } },
  goal() { const p = this.at[this.inside]; if (!p) return { x: 0, ...this.eye }; return { x: p[0], y: p[7] - 0.02, z: Math.max(p[2] * 2.2 / (this.S.w / this.S.h), 0.16) }; },
  enter() { this.born = 0; this.wake(); if (this.inside < 0) { this.c.z = this.eye.z * 1.05; this.c.y = this.eye.y; } },
  jump() { Object.assign(this.c, this.goal(), { vx: 0, vy: 0, vz: 0 }); this.f = { f: this.inside >= 0 ? 1 : 0, vf: 0 }; },
  still(S) { this.jump(); this.born = 9; this.awake = 9; this.shut = 0; this.sway = { x: 0, y: 0 }; this.pockets.forEach((p, i) => { const on = i === this.near; Object.assign(p, { s: p.is, vs: 0, l: on ? 1 : 0, vl: 0, r: on ? 1 : 0, vr: 0 }); }); Object.assign(this.beam, this.light(S), { vx: 0, vy: 0, vs: 0 }); this.frame(S, 0, 0); },
  light(S) { const p = this.at[this.near], a = S.w / S.h; if (this.inside >= 0) return { x: S.hand.in && !S.hand.touch && !S.less ? S.hand.x : 0.36, y: 0, s: 0.3 }; if (S.hand.in && !S.hand.touch && !S.less) return { x: this.c.x + (S.hand.x - 0.5) * a * this.c.z, y: this.c.y + (0.5 - S.hand.y) * this.c.z + 0.05, s: 0.30 }; const rest = this.at[this.way ? 2 : 1]; return p ? { x: p[0] - p[2] * 0.4, y: p[1] + p[3] * 0.4, s: 0.26 } : { x: rest[0] + (this.way ? 0 : 0.05), y: rest[7] + 0.03, s: this.way ? 0.20 : 0.34 }; },
  frame(S, time, dt) {
    this.awake += dt; this.born += dt; this.shut -= dt; let goes = this.awake < 0.4 || this.born < 1.3 || this.shut > 0 || (S.cold > 0.01 && S.cold < 0.99);
    const g = this.goal(), c = this.c, into = this.inside >= 0, f = this.f; for (const k of ["x", "y", "z"]) spring(c, k, g[k], into ? 9.5 : 8.5, 1, dt); spring(f, "f", into ? 1 : 0, into ? 10 : 12, 1, dt); if (!calm(c.vz, 0.0015) || !calm(c.vx, 0.0015) || !calm(f.vf, 0.004)) goes = true;
    const L = this.light(S), b = this.beam; if (into !== this.was) { this.was = into; Object.assign(b, L, { vx: 0, vy: 0, vs: 0 }); } spring(b, "x", L.x, 9, 0.9, dt); spring(b, "y", L.y, 9, 0.9, dt); spring(b, "s", L.s, 8, 1, dt); if (!calm(b.vx) || !calm(b.vy)) goes = true;
    const w = this.sway, hx = S.hand.in && !S.hand.touch && !S.less ? S.hand.x * 2 - 1 : 0, hy = S.hand.in && !S.hand.touch && !S.less ? 1 - S.hand.y * 2 : 0; spring(w, "x", hx, 5, 0.5, dt); spring(w, "y", hy, 5, 0.6, dt); if (!calm(w.vx, 0.004) || !calm(w.vy, 0.004)) goes = true;
    const { pk, st } = this.u; this.pockets.forEach((p, i) => { const on = i === this.near && !into; spring(p, "s", p.is, 9, 1, dt); spring(p, "l", on ? 1 : 0, 13, 0.9, dt); spring(p, "r", on ? 1 : 0, 13, 0.55, dt); if (!calm(p.vs, 0.004) || !calm(p.vl, 0.004) || !calm(p.vr, 0.004)) goes = true; const at = this.at[i]; pk.set(at.slice(0, 4), i * 4); st.set([p.s, Math.max(i === DEEP ? 0.22 * p.s : 0, p.l), p.r, at[7]], i * 4); /* the deep one is never quite dark */ });
    const h = this.hangs; S.pass(this.P, null, { full: this.full, shut: this.none, rim: this.rim, cam: [c.x, c.y, c.z], beam: [b.x, b.y, b.s], hangs: [h.x, h.y, h.w, h.h], pk, st, look: this.K, edge: [Math.max(0, Math.min(1, 1 - (c.y + c.z / 2 - h.y) / 0.02)), 0, 0, 1] /* its upper edge is out of sight, or it is lost in black */, sway: [w.x, w.y], high: S.h, born: this.born, cold: S.cold, deep: Math.max(0, Math.min(1, f.f)), tall_: this.way ? 1 : 0, gulp: this.shut > 0 ? 1 : 0 });
    return goes;
  },
  hand(S, e) { if (e.type === "move") this.wake(); return false; },
});
