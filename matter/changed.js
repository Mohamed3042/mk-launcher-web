// The matter of the room Changed: thick black hide, flat, and the edge of a second one laid over it: what is new is sewn onto what was. One fine taut thread in a straight running stitch holds them; every stitch is one thing on one day.
// The light stands still and he draws the seam through it; the stitch in the light stands loose, lifted by the needle; behind the newest its thread still lies free.
// Pull it and the thread runs out: a straight gap between two cut edges, each turned back and sewn down, as wide and as high as the picture that lies flat behind it. One thread stays across it: above it lies what was before, under it what is now. Drag the thread.
import { ROOM, HEAD } from "./stage.js";
/** where a swipe leaves him. from: the one it began on, way: how far the seam was pulled (+ = towards the newer ones), up: how far the hand went up, v: how fast at the end, W: how wide the picture is, all in units.
 *  One swipe = one change, sideways or up (up = the one before it, as in every list that begins with the newest). Only a long fast throw runs on */
export function landing({ from, count, way, up = 0, v = 0, W = 1.4 }) {
  const flat = Math.abs(way) >= Math.abs(up), d = flat ? way : -up, thrown = flat && Math.abs(way) > .72*W && Math.abs(v) > 4 && v*way > 0; if (Math.abs(d) < .06) return from;
  return clamp(from + Math.sign(d)*(thrown ? Math.max(2, Math.round((Math.abs(way) + Math.abs(v)*.16)/GAP)) : 1), 0, count - 1);
}
export const GAP = .30; const N = 32, HEM = .085, ROUND = .026, WALL = .016;   // distance of two stitches (1 unit = half the window's height, 1/1.4 of its width on an upright phone); how many the picture can hold; the turned edge, the corners of the gap, how thick the leather is
const SHAPE = `uniform vec4 view; uniform vec4 st[${N}]; uniform float base, count, bend; uniform vec4 gash[2];   // view: px per unit, middle (px). bend: how far the seam is from a straight line. gash: place along the seam, half length, half height, corner
vec2 toQ(vec2 px){ return (px - view.yz)/view.x; }
float path(float s){ return bend*(.007*sin(s*2.3 + 1.) + .004*sin(s*5.1 + .4) + .002*sin(s*11.7)); }
float mouth(vec4 g, float s){ float x = abs(s - g.x), c = max(x - g.y + g.w, 0.); return x >= g.y || g.z <= 0. ? 0. : max(0., g.z - g.w + sqrt(max(0., g.w*g.w - c*c))); }
float open(float s){ return max(mouth(gash[0], s), mouth(gash[1], s)); }
vec3 rim(vec4 g, vec2 q){ if(g.z < .0005) return vec3(9., 0., 1.); vec2 p = q - vec2(g.x, 0.), a = abs(p) - g.yz + g.w, m = max(a, 0.); float l = length(m), d = l + min(max(a.x, a.y), 0.) - g.w; return vec3(d, (l > 1e-5 ? m/l : a.x > a.y ? vec2(1., 0.) : vec2(0., 1.))*sign(p)); }   // way to the edge of the gap (minus = inside), which way is out
vec4 stitch(float i){ int k = int(i - base); return i < 0. || i >= count || k < 0 || k >= ${N} ? vec4(0., 1., .08, 0.) : st[k]; }   // seed, dry, bite, held 0..1
vec2 hole(float i, float side){ vec4 a = stitch(i); float s = i*${GAP} + (side > 0. ? .03 + .03*fract(a.x*7.3) : a.z); return vec2(s, .011*(fract(a.x*3.1 + side*.17) - .5)); }   // where the thread comes out, where it goes in again (from the line of the seam)
float pow2(float x){ return x*x; }
vec2 seam(vec3 e, vec2 m){ float u = abs(e.y) > abs(e.z) ? m.y : m.x, x = abs(fract(u/.050) - .5); return vec2(exp(-pow2((max(e.x, 0.) - .050)/.0052)), 1. - smoothstep(.27, .33, x)); }   // the dry stitches in the turned edge: how near its line, on a stitch or between two
// the relief: thick hide, nearly flat; the edge of the upper one runs beside the thread; the taut thread has pressed itself in, and drawn a small hollow at every hole
const float LAP = .068;
float skinH(vec2 q){ vec2 m = vec2(q.x, q.y - path(q.x)); float shut = 1. - smoothstep(.0, .05, open(q.x)), h = .085*noise(m*vec2(.55, .9) + 4.) + .016*noise(m*vec2(1.9, 2.7) + 9.);
  float wob = .010*(noise(vec2(m.x*2.3, 3.)) - .5) + .003*(noise(vec2(m.x*21., 7.)) - .5), e2 = LAP + wob - m.y; h += shut*(.030*smoothstep(-.010, .009, e2) - .007*exp(-pow((e2 - .030)/.010, 2.)));   // the edge, and the crease beside it
  float i0 = floor(m.x/${GAP}); for(int j = -1; j <= 1; j++){ float i = i0 + float(j); vec4 a = stitch(i); if(a.w <= 0.) continue; vec2 p = hole(i, 1.), r = hole(i, -1.), d = r - p, z = m - p; float u = clamp(dot(z, d)/dot(d, d), 0., 1.), l = length(z - d*u), r1 = length(z), r2 = length(m - r);
    h += a.w*(-.013*exp(-l*l/.00042) + .0045*exp(-pow((l - .036)/.016, 2.)) - .030*(exp(-r1*r1/.00020) + exp(-r2*r2/.00020)) - .010*(exp(-r1*r1/.0030) + exp(-r2*r2/.0030))); }
  // the turned edge: the leather laid back on itself, sewn down, a crease where it ends
  vec3 e0 = rim(gash[0], q), e1 = rim(gash[1], q), e = e0.x < e1.x ? e0 : e1; float d = max(e.x, 0.), on = smoothstep(.01, .06, max(gash[0].z, gash[1].z)); if(on > 0. && d < .2){ vec2 w = seam(e, m); h += on*(.024*(1. - smoothstep(${(HEM - .012).toFixed(3)}, ${HEM.toFixed(3)}, d)) - .010*exp(-pow2((d - ${(HEM + .004).toFixed(3)})/.007)) + w.x*(.007*w.y - .009*(1. - w.y))); }
  return h; }`;
const FOLD = ROOM + SHAPE + `in vec2 uv; out vec4 o; uniform vec2 full; void main(){ vec2 q = toQ(uv*full); float k = 1.2/view.x; vec2 g = vec2(skinH(q + vec2(k, 0.)) - skinH(q - vec2(k, 0.)), skinH(q + vec2(0., k)) - skinH(q - vec2(0., k)))/(2.*k); o = vec4(skinH(q), g*(1./sqrt(1. + dot(g, g)*.10)), 1.); }`;
const LIGHT = ROOM + SHAPE + `in vec2 uv; out vec4 o; uniform sampler2D fold, nowA, wasA, nowB, wasB; uniform vec2 full; uniform vec4 seeA, seeB, clipA, clipB, state, edge, box[3], more; uniform vec3 lampA, lampB, lampC, lampD, spot;
// see: middle of the picture on the screen (units), half width and height. clip: the part of the screen it may fill. box: what is new in B (0..1, from the top left). more: how much only that is lit, how much the picture steps back behind words, how dark the skin lies under the words below it, 0. state: light of A, light of B, how cold (0..1), 0. edge: where the thread is drawn to: along (-1..1 of the slit), across (in half widths), 0, has a before
float Hs(vec2 xy){ return textureLod(fold, (xy*view.x + view.yz)/full, 0.).r; }
float thread(vec4 G, float s){ float x = clamp((s - G.x)/G.y, -1., 1.), f = clamp(edge.x, -.8, .8), k = x < f ? (x + 1.)/(f + 1.) : (1. - x)/(1. - f); k = 1. - (sqrt((1. - k)*(1. - k) + .0144) - .12)/.88717; k = k - .10*k*k*k*k; float lim = mouth(G, s)*.985; return clamp(mix(edge.y*G.z*1.11*k, sign(edge.y)*lim, smoothstep(.72, 1., abs(edge.y))), -lim, lim); }
vec3 lookAt(sampler2D n, sampler2D w, vec4 see, vec4 clip, vec2 xy, bool was, float lod){ vec2 u = (xy - see.xy)/see.zw*.5 + .5, c = clamp(u, 0., 1.), e = clip.zw - abs(xy - clip.xy); float in_ = step(0., min(e.x, e.y))*step(0., u.x)*step(u.x, 1.)*step(0., u.y)*step(u.y, 1.); if(lod > 2.) in_ = 1.; else in_ *= smoothstep(0., .006, min(e.x, e.y)); return (was ? textureLod(w, c, lod).rgb : textureLod(n, c, lod).rgb)*in_; }
void main(){ vec2 px = uv*full, q = toQ(px), xy = q; float t = q.y - path(q.x), side = t >= 0. ? 1. : -1.; vec4 F = texture(fold, uv); vec2 g = F.yz; vec3 v = normalize(vec3(-xy*.21, 1.));
  vec3 ra = rim(gash[0], q), rb = rim(gash[1], q), e = ra.x < rb.x ? ra : rb; bool second = rb.x <= ra.x; float on = smoothstep(.01, .06, (second ? gash[1] : gash[0]).z), dS = 9., d = min(e.x, dS), hem = on*(1. - smoothstep(${(HEM - .006).toFixed(3)}, ${(HEM + .012).toFixed(3)}, e.x)); bool gap = e.x < dS;
  float k = clamp(1. - d/.016, 0., 1.), drop = 1.25*k*k/sqrt(max(1. - k*k*.95, .04)); vec2 out_ = gap ? e.yz : vec2(0., side);
  float di = q.x/${GAP}, cell = floor(di), dry = max(hem, mix(stitch(cell).y, stitch(cell + 1.).y, smoothstep(0., 1., di - cell))*exp(-abs(t)*2.5)); vec3 n = normalize(vec3(-g - out_*drop*step(-.02, d), 1.)), col = vec3(0.);
  if(d > -.004){
    Hide s = hideOf(n, vec2(q.x, t)*1.25 + vec2(0., F.r*.5), clamp(.42 - dry*.30, 0., 1.), mix(1.25, .35, k), mat2(1.)); vec3 at = vec3(xy, F.r - k*k*.08);
    float sh = 1., jit = hash12(px)*.7; vec3 L = normalize(mix(lampA, lampB, .5)*vec3(1., 1., 1.) - at); L = normalize(vec3(L.xy, max(L.z, .28))); for(int j = 0; j < 12; j++){ float r = .010 + .045*(float(j) + jit)*(.5 + float(j)*.10); vec3 c = at + L*r; sh = min(sh, .5 + (c.z + .010 - Hs(c.xy))/(r*.18 + .012)); } sh = clamp(sh, 0., 1.); sh = sh*sh*(3. - 2.*sh);
    float ao = 1./(1. + max(0., .25*(Hs(xy + vec2(.09, 0.)) + Hs(xy - vec2(.09, 0.)) + Hs(xy + vec2(0., .09)) + Hs(xy - vec2(0., .09))) - F.r)*26.);
    float past = di - count + 1., up_ = smoothstep(.2, 2.8, past), ends = count < .5 ? 1. : 1. - smoothstep(-4.5, .1, past)*(1. - up_*up_);   // behind the last stitch the lamp comes up slowly on the bare skin, never with an edge
    // the edges are dry and dull: the lamp shines on the folds, not on them
    float dull = (1. - .96*hem)*(1. - .62*exp(-pow2(t/.055))*step(dS, 8.)); vec3 cool = mix(vec3(.90, .965, 1.), vec3(.78, .90, 1.05), state.z); col = cool*(1. - .55*state.z)*dull*(tube(s, v, at, lampA, lampB, .026)*9.*sh*ends*mix(.3, 1., ao) + tube(s, v, at, lampC, lampD, .10)*1.6*smoothstep(.35, 1.1, length(g)*(1. - k) + drop*k)*ao) + .0007*ao; { vec3 l = normalize(spot - at); col += cool*(1. - .7*state.z)*dull*(pow2(clamp(dot(s.m, l), 0., .46))*.186*(.35 + .65*s.cav) + min(sheen(s, v, l), .5)*.012)*exp(-pow2((at.x - spot.x)/.66))*smoothstep(1.05, .10, at.y)*mix(.10, 1., sh)*mix(.4, 1., ao); }   // the small lamp beyond the upper edge: it only grazes the hide, so its grain stands out, never as a white patch
    if(hem > .001){ float nl = .35*max(dot(n, normalize(vec3(-.35, .75, .55))), 0.) + .10, gr = .72 + .56*noise(q*vec2(70., 90.)); vec2 w = seam(e, vec2(q.x, t)); col += cool*hem*.030*nl*gr*ao; col = mix(col, cool*.085*nl*(.75 + .5*noise(q*260.)), hem*w.x*w.x*w.y); }
    col *= 1. - .93*more.z*smoothstep(.20, .56, -t - max(gash[0].z, gash[1].z));   // under the words it lies in the dark
  }
  if(d < .004){ vec4 G = second ? gash[1] : gash[0], see = second ? seeB : seeA; float th = thread(G, q.x), up = t - th, blur = 0.; bool was = second && edge.w > .5 && up > 0.; vec3 c = second ? lookAt(nowB, wasB, see, clipB, xy, was, blur) : lookAt(nowA, wasA, see, clipA, xy, false, blur); c *= second ? state.y : state.x;
    if(second && more.x > .01){ vec2 m = (xy - see.xy)/see.zw*.5 + .5; m.y = 1. - m.y; float on = 0.; for(int j = 0; j < 3; j++){ vec4 b = box[j]; if(b.z <= 0.) continue; vec2 h = b.zw*.5 + .012, k2 = abs(m - b.xy - b.zw*.5) - h; on = max(on, 1. - smoothstep(0., .035, length(max(k2, 0.)))); } c *= mix(1., mix(.34, 1., on), more.x); }   // only what is new stands in the light
    if(second) c *= 1. - .93*more.y;
    if(second && edge.w > .5) c *= 1. - .55*smoothstep(-.09, -.005, up)*step(up, 0.);   // the thread's own shadow on what lies below it
    float in_ = -e.x; if(gap){ c *= (.42 + .58*smoothstep(${WALL.toFixed(3)}, .052, in_))*(.55 + .45*smoothstep(.0, .13, G.z - t)); vec3 cutf = vec3(.052, .047, .043)*mix(.07, 1., .5 - .5*e.z)*(.55 + .9*noise(vec2(q.x + q.y, q.x - q.y)*150.))*on; c = mix(cutf, c, smoothstep(${(WALL - .002).toFixed(3)}, ${(WALL + .001).toFixed(3)}, in_)); } else c = vec3(0.);   // the thickness of the leather, lit where it looks up, and its shadow on the picture
    c += vec3(.0010, .0011, .0013); col = mix(c, col, smoothstep(-.004, .004, d)); }
  o = vec4(col, 1.); }`;
// ---- the thread: a rope drawn as a ribbon that knows it is round. a: x, y (units), side -1..1, way along it. b: direction x, y, half width, how much of it shows (minus = dry)
const ROPE_VS = HEAD + `in vec4 a, b; out vec4 A; out vec2 T0, P; uniform vec4 view; uniform vec2 full, off; uniform float fat; void main(){ vec2 n = vec2(-b.y, b.x); P = a.xy + n*a.z*b.z*fat + off; A = vec4(a.z, a.w, b.w, b.z); T0 = b.xy; gl_Position = vec4((P*view.x + view.yz)/full*2. - 1., 0., 1.); }`;
// the light: two long lamps, and the picture; over the picture that light comes from all of it, not from one point
const ROPE = ROOM + `in vec4 A; in vec2 T0, P; out vec4 o; uniform vec3 lampA, lampB, lampC, lampD, spot, glowC; uniform float ghost, cold, steel; uniform vec4 glow;
void main(){ float u = A.x, show = abs(A.z), dry = A.z < 0. ? 1. : 0., w = fwidth(u); if(ghost > .5){ o = vec4(vec3(1. - .85*exp(-u*u*3.4)*show), 1.); return; }
  float a = 1. - smoothstep(1. - w*1.5, 1., abs(u)); if(a <= 0.) discard; vec2 T = normalize(T0), N = vec2(-T.y, T.x);
  if(steel > .5){ float e = max(abs(A.y - .004)/.026, 0.), eye_ = length(vec2(u/.50, max(e - .45, 0.)/.55)); a *= smoothstep(1. - fwidth(eye_), 1. + fwidth(eye_), eye_); float z = sqrt(max(0., 1. - u*u)); vec3 n = normalize(vec3(N*(u + .10*(noise(vec2(A.y*900., u*3.)) - .5)*.5) , z)), v = normalize(vec3(-P*.21, 1.)), r = reflect(-v, n); float up = dot(r.xy, normalize(vec2(-.42, .91))), hard = exp(-pow((up - .62)/.13, 2.)), low = exp(-pow((up + .70)/.16, 2.)), rim = exp(-pow((eye_ - 1.12)/.16, 2.));
   float along = .35 + .65*smoothstep(-.03, .30, A.y)*(1. - .35*smoothstep(.40, .60, A.y)); o = vec4((vec3(.90, .965, 1.)*(hard*2.1*along + low*.16 + rim*.25*max(up, 0.)) + vec3(.010, .012, .014))*(1. - .5*cold), a*show); return; } float z = sqrt(max(0., 1. - u*u)), tw = A.y/A.w*.42 + asin(clamp(u, -1., 1.))*.62, s = fract(tw), ply = sqrt(max(0., 1. - pow(s*2. - 1., 2.)));   // strands wound round each other
  float sl = -(s*2. - 1.)*.95; vec3 n = normalize(vec3(N*(u + sl*.36) + T*sl*.60, z*.9 + .12)); float fib = noise(vec2(tw*3. + 34.*s, A.y*120.)) - .5; n = normalize(n + vec3(T*fib*.45 + N*fib*.25, 0.));
  Hide h; h.m = n; h.c = n; h.a = .36; h.k = mix(.13, .4, dry); h.cav = smoothstep(.05, .75, ply)*(.35 + .65*z); h.h = 0.; h.wet = mix(1., .12, dry); vec3 v = normalize(vec3(-P*.21, 1.)), at = vec3(P, .20);
  vec3 c = vec3(.90, .965, 1.)*(tube(h, v, at, lampA, lampB, .05)*26. + tube(h, v, at, lampC, lampD, .12)*9.)*(1. - .5*cold) + .0012*z*ply; { vec3 q = spot - at; float r2 = dot(q, q); c += vec3(1., .955, .87)*pow(max(dot(n, q/sqrt(r2))*.75 + .25, 0.), 1.4)*mix(.45, 1., ply)*(.8 + .5*fib)*mix(1., .55, dry)*1.25*(.35 + .65*exp(-(P.x - spot.x)*(P.x - spot.x)/.56))/r2*(1. - .8*cold); }   /* pale waxed thread */ vec3 to = vec3(glow.xy - P, -.05); float r2 = dot(to, to), in_ = 1. - smoothstep(glow.w - .03, glow.w + .03, abs(P.x - glow.x)); c += glowC*mix((sheen(h, v, to/sqrt(r2)) + .002)*glow.z/(r2 + .05)*13., (sheen(h, v, vec3(-.18, .72, .67))*3. + sheen(h, v, vec3(.25, -.80, .54))*1.2 + .002)*glow.z*6., in_); o = vec4(c*smoothstep(0., .5, show), a*smoothstep(0., .12, show)); }`;

const mix = (a, b, k) => a + (b - a)*k, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), fract = (x) => x - Math.floor(x), soft = (x) => { x = clamp(x, 0, 1); return x*x*(3 - 2*x); };
const spring = (o, to, k, d, dt) => { o.v += ((to - o.x)*k - o.v*d)*dt; o.x += o.v*dt; o.to = to; return o.x; }, calm = (o, e = .0006) => Math.abs(o.v) < e*8 && Math.abs((o.to ?? o.x) - o.x) < e, at0 = (x = 0) => ({ x, v: 0, to: x });
let bend = 1; const path = (s) => bend*(.007*Math.sin(s*2.3 + 1) + .004*Math.sin(s*5.1 + .4) + .002*Math.sin(s*11.7)), mouth = (g, s) => { const x = Math.abs(s - g[0]), c = Math.max(x - g[1] + g[3], 0); return x >= g[1] || g[2] <= 0 ? 0 : Math.max(0, g[2] - g[3] + Math.sqrt(Math.max(0, g[3]*g[3] - c*c))); };
const slot = () => ({ i: -1, open: at0(), long: at0(-1), wide: at0(-1), to: 0, now: null, was: null, pic: null, big: false });

/** list: [{ pics: [{ size, after, before, small, boxes, all }], lines, dry: 0 (wet, new) .. 1 (healed) }], the oldest first.
 *  The room may set: onpick(i), onpull(i), onclose(), onedge(-1..1), onstep(+1/-1), onhover(i or -1), onmove() */
export default function wound() {
  let S = null, list = [], st = [], pick = 0, pulled = false, knot = -1, slots = [slot(), slot()], on = 1, asked = 0, edgeTo = 1, edgeS = 0, grab = null, hover = -1, floor = 206, showing = false, box = [], unit = 1, buf, vao, flat, none, half, fold, light, rope, awake = true;
  const pics = new Map(), cam = at0(), edge = at0(1), edgeAt = at0(), tail = at0(), up = at0(), pluck = at0(), only = at0(), back = at0(), zoom = at0(), pan = [at0(.5), at0(.5), at0(1)]; let camTo = 0, onlyTo = 0, backTo = 0, zoomTo = 0;
  const pos = (i) => (i + .25)*GAP, lightAt = () => (S.tall ? -.12 : -.02), seat = () => pos(pick) - (pulled ? 0 : lightAt()), wake = () => { awake = true; S?.ask(); }, now = () => slots[on];
  // the gap is as wide and as high as its picture, as large as the window lets it be: a strip under it belongs to the words (floor, css px). On a phone on its side the gap lies at the left and the words beside it
  const low = () => !S.tall && S.css[1] < 500, one = () => (S.tall ? S.css[0]/1.4 : S.css[1]/2), room = () => { const m = HEM*one(), top = (S.css[1] < 500 ? 8 : 18) + m, end = S.css[1] - floor - m; return [Math.max(40, end - top)/2, (top + end)/2]; };
  const form = (o) => { const A = o.now ? o.now.w/o.now.h : o.pic?.size === "phone" ? .46 : 1.6, u = one(), h = Math.min(room()[0]/u, (S.tall ? .7 - HEM - .015 : low() ? .285*S.css[0]/u : .84*S.css[0]/2/u)/A); return [h*A, h]; };
  const fit = (o) => { const [l, w] = form(o); o.long.x = o.long.to = l; o.wide.x = o.wide.to = w; o.long.v = o.wide.v = 0; }, sits = at0(.385), sit = () => room()[1]/S.css[1];
  const length = (o = now()) => o.long.x, wide = (o) => o.wide.x, mid = (u = up.x) => [mix(.5, low() ? .33 : .5, u)*S.w, mix(S.tall || low() ? .27 : .40, sits.x, u)*S.h];
  const best = (d) => d?.pics.find((x) => (x.size === "phone") === S.tall) || d?.pics[0] || null;
  // a picture on the card; the ones he left longest ago go
  function get(src) { if (!src) return Promise.resolve(null); if (pics.has(src)) { const p = pics.get(src); pics.delete(src); pics.set(src, p); return p; }
    const job = S.picture(src).then(async (x) => { const c = document.createElement("canvas"); c.width = c.height = 12; const g = c.getContext("2d"), i = new Image(); i.src = src; await i.decode(); g.drawImage(i, 0, 0, 12, 12); const d = g.getImageData(0, 0, 12, 12).data; let m = 0; for (let k = 0; k < d.length; k += 4) m += d[k + 1]; x.light = m/144/255; return x; }).catch(() => null);
    pics.set(src, job); for (const [k, v] of [...pics].slice(0, Math.max(0, pics.size - 10))) v.then((x) => { if (x && !slots.some((o) => o.now === x || o.was === x)) { x.free(); pics.delete(k); } }); return job; }
  async function fill(o, pic, big) { // the small picture at once, the sharp one when it is there
    const mine = o.turn = ++asked; o.pic = pic; box = big && pic && !pic.all ? pic.boxes || [] : []; if (!pic) { o.now = o.was = null; wake(); return; }
    const small = await get(pic.small || pic.after); if (o.turn !== mine) return; if (!o.now || o.key !== pic.after) { o.now = small; o.was = null; o.key = pic.after; } wake(); if (!big) return;
    const [a, b] = await Promise.all([get(pic.after), get(pic.before)]); if (o.turn !== mine) return; o.now = a || small; o.was = b; if (b && o.big && o === now()) hint(); wake(); }
  function aim(i, big) { const d = list[i], c = now(); if (c.i !== i) { c.to = 0; c.big = false; on = 1 - on; Object.assign(now(), slot(), { i }); } const o = now(), fresh = o.long.x < 0; o.big = big; o.to = big ? 1 : 0; fill(o, best(d), big); if (fresh && S) fit(o); wake(); }
  function choose(i, how = "") { i = clamp(i, 0, list.length - 1); if (i === pick && how !== "again") return; pick = i; if (pulled) { settle(); aim(i, true); } if (how !== "drag") camTo = seat(); act.onpick?.(i, how); wake(); }
  // the thread hangs along a lip (above = after, below = before). It lies across the picture only while something pulls it, and once, for a second, when the wound opens: that is how he sees that it moves
  let hang = 0, hinted = false; const fall = (way, ms) => { clearTimeout(hang); hang = setTimeout(() => { if (!grab && pulled) setEdge(way); }, ms); };
  const settle = () => { clearTimeout(hang); edge.x = edgeTo = 1; edge.v = 0; edgeS = 0; onlyTo = zoomTo = 0; }, hint = () => { if (hinted || S.less || !pulled || grab) return; hinted = true; edgeTo = .3; edgeS = .15; wake(); fall(1, 1050); };
  function set(next, { at = next.length - 1, knot: k = -1 } = {}) { list = next; knot = k; pick = clamp(at, 0, Math.max(0, next.length - 1)); slots = [slot(), slot()]; const n = next.length;
    st = next.map((d, i) => { const seed = fract(Math.sin(i*12.9898 + 4.1)*43758.5453); return { seed, dry: d.dry ?? clamp((n - 6 - i)/9, 0, 1), bite: .196 + Math.min(.030, d.lines*.003 + d.pics.length*.010) + .022*seed }; }); if (!S) return; if (n) aim(pick, pulled); camTo = seat(); if (!S.time) cam.x = camTo + (S.less ? 0 : -.9); wake(); }
  const pull = (i = pick) => { if (!list.length) return; if (!list[i].pics.length && list[i].lines < 2 && !showing) { if (i !== pick) choose(i); pluck.i = i; pluck.v += 9; act.onnone?.(i); wake(); return; } if (!pulled) hinted = false; pulled = true;   // nothing lies behind it: the thread gives a little and holds
    if (i !== pick) { pick = i; act.onpick?.(i, "pull"); } settle(); aim(i, true); camTo = seat(); act.onpull?.(i); };
  const close = () => { if (!pulled) return; pulled = false; settle(); backTo = 0; const o = now(); o.to = 0; o.big = false; camTo = seat(); act.onclose?.(); wake(); };
  const setEdge = (x, s = 0) => { clearTimeout(hang); edgeTo = clamp(x, -1, 1); edgeS = s; act.onedge?.(edgeTo); wake(); };

  // ---- where things are, in css px
  const px = (s, t, u) => { const m = mid(u), k = S.css[0]/S.w; return { x: (m[0] + s*unit)*k, y: (m[1] - t*unit)*k }; };
  const along = (e) => { const m = mid(); return [(e.x*S.w - m[0])/unit, (m[1] - e.y*S.h)/unit]; };
  const under = (e) => clamp(Math.round((along(e)[0] + cam.x)/GAP - .23), 0, list.length - 1);
  // first the lacing runs out, from the loose stitch to both sides, then the edges part
  const gash = (o) => { const k = Math.max(0, o.open.x); return [pos(o.i) - cam.x, length(o), wide(o)*Math.max(0, k - .16)/.84, ROUND]; };
  const held = (s) => { let h = 1; for (const o of slots) if (o.i >= 0 && o.open.x > .001) { const far = Math.abs(s - pos(o.i))/(length(o) + HEM + .02); if (far < 1 || (low() && s > pos(o.i))) h = Math.min(h, 1 - clamp((o.open.x - .26*Math.min(far, 1))/.10, 0, 1)); } return h; };
  // where the picture lies: flat behind the gap, whole
  const see = (o, G) => (o.now ? [G[0], 0, length(o) - .008, wide(o) - .008] : [0, 0, 1, 1]);
  const near = (v, C) => { const z = soft(zoom.x), k = 1/mix(1, pan[2].x, z), cx = mix(.5, pan[0].x, z), cy = mix(.5, pan[1].x, z); return [v[0] - (cx - .5)*2*v[2]*k, v[1] + (cy - .5)*2*v[3]*k, v[2]*k, v[3]*k]; };
  const thread = (G, s) => { const x = clamp((s - G[0])/G[1], -1, 1), f = clamp(edgeAt.x, -.8, .8); let k = x < f ? (x + 1)/(f + 1) : (1 - x)/(1 - f); k = 1 - (Math.sqrt((1 - k)*(1 - k) + .0144) - .12)/.88717; k -= .1*k*k*k*k; const lim = mouth(G, s)*.985, e = edge.x; return clamp(mix(e*G[2]*1.11*k, Math.sign(e)*lim, soft((Math.abs(e) - .72)/.28)), -lim, lim); };

  function draw(t) {
    unit = S.tall ? S.w/1.4 : S.h/2; const C = cam.x, base = Math.floor(C/GAP) - (N >> 1), sew = new Float32Array(N*4), G = slots.map((o) => (o.i < 0 ? [0, .001, 0, ROUND] : gash(o))), g2 = G.map((g) => [g[0] + C, g[1], g[2], g[3]]), m = mid(), o = now();
    bend = 1 - soft(Math.max(...slots.map((x) => x.open.x))*3); for (let k = 0; k < N; k++) { const i = base + k, a = st[i]; if (a) sew.set([a.seed, a.dry, a.bite, held((i + .23)*GAP)*(i === o.i ? .55 : 1)], k*4); }
    const view = [unit, m[0] - C*unit, S.h - m[1], 0], move = (l) => [l[0] + C, l[1], l[2]], u = clamp(up.x, 0, 1);
    // the one long lamp lies low beyond the upper edge: it only rakes over the hide and catches the edge, the thread, the needle. When the seam opens it goes back further
    const L = (S.tall ? [[mix(-1.05, -1.5, u), mix(1.02, 1.16, u), mix(.20, .30, u)], [mix(.55, .10, u), mix(1.06, 1.42, u), mix(.21, .30, u)], [-1.3, -.8, .3], [.3, -1.1, .3]] : [[mix(-1.55, -1.9, u), mix(.98, .86, u), mix(.20, .30, u)], [mix(.95, -.5, u), mix(1.03, 1.10, u), mix(.21, .30, u)], [-2.4, -.9, .3], [.4, -1.25, .3]]).map(move);
    const world = (v) => [v[0] + C, v[1], v[2], v[3]], clip = slots.map((x, k) => see(x, G[k])), look = clip.map((v, k) => (k === on ? near(v) : v)), lit = slots.map((x) => (x.i < 0 || !x.now ? 0 : clamp(x.open.x*4, 0, 1))), q = on === 0 ? [1, 0] : [0, 1], [A, B] = q.map((k) => slots[k]);
    const U = { full: [S.w, S.h], view, bend, base, count: st.length, lampA: L[0], lampB: L[1], lampC: L[2], lampD: L[3], spot: move([lightAt() - .20, S.tall ? .86 : 1.02, .34]) }, gl = S.gl, arrays = { st: sew, gash: new Float32Array(q.flatMap((k) => g2[k])), box: new Float32Array(12) }; box.slice(0, 3).forEach((b, k) => arrays.box.set(b, k*4));
    const put = (P, more) => { S.set(P, { ...U, ...more, st: undefined, gash: undefined, box: undefined }); for (const k in arrays) if (P.u[k]) gl.uniform4fv(P.u[k].at, arrays[k]); };
    gl.bindVertexArray(flat); put(fold, {}); S.onto(half); gl.drawArrays(gl.TRIANGLES, 0, 3);
    put(light, { fold: half, nowA: A.now || none, wasA: A.was || none, nowB: B.now || none, wasB: B.was || none, seeA: world(look[q[0]]), seeB: world(look[q[1]]), clipA: world(clip[q[0]]), clipB: world(clip[q[1]]), more: [box.length ? only.x : 0, back.x, S.tall || low() ? 1 : 0, 0], state: [lit[q[0]], lit[q[1]], S.cold, 0], edge: [clamp(edgeAt.x, -.8, .8), edge.x, 0, B.was && B.big ? 1 : 0] }); S.onto(null); gl.drawArrays(gl.TRIANGLES, 0, 3);
    sewn(U, sew, base, g2, o);
  }
  // the thread as one strip of ribbons: the stitches, the one across the slit, the loose end, the knot where he stood last time
  function sewn(U, sew, base, g2, o) {
    const gl = S.gl, out = [], ribbon = (pts, w, show, dry, ends = 1) => { let way = 0; const n = pts.length; for (let k = 0; k < n; k++) { const p = pts[k], a = pts[Math.max(0, k - 1)], b = pts[Math.min(n - 1, k + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; if (k) way += Math.hypot(p[0] - a[0], p[1] - a[1]); const f = k/(n - 1), s = show*(ends ? Math.min(1, Math.min(f, ends > 1 ? 1 : 1 - f)*7 + .02) : 1)*(dry ? -1 : 1); for (const [c, z] of k === 0 ? [[-1, 0], [-1, 1], [1, 1]] : k === n - 1 ? [[-1, 1], [1, 1], [1, 0]] : [[-1, 1], [1, 1]]) out.push(p[0], p[1], c, way, dx, dy, w, z ? s : 0); } };
    const xy = (s, t) => [s, t], hole = (i, side) => { const a = st[i]; const s = i*GAP + (side > 0 ? .03 + .03*fract(a.seed*7.3) : a.bite); return [s, .011*(fract(a.seed*3.1 + side*.17) - .5) + path(s)]; };
    const arc = (p, q, bow, lift = 0) => { const r = []; for (let m = 0; m <= 10; m++) { const f = m/10, h = Math.sin(Math.PI*f), b = h*bow; r.push(xy(mix(p[0], q[0], f) + b*.5 + h*lift, mix(p[1], q[1], f) + b*.1)); } return r; }, W = .0090;
    // the needle stands in the light like the lamp does; he draws the seam past it, and it lifts the stitch that lies over it into a loop
    const free = 1 - clamp(o.open.x*4, 0, 1), nx = cam.x + lightAt() + .04, lifted = (u, l) => soft(1 - Math.abs((u[0] + l[0])/2 - nx)/.17)*free;
    const slack = (p, q, k) => { const r = [], sway = tail.x*.10; for (let m = 0; m <= 26; m++) { const f = m/26, h = Math.sin(Math.PI*f); r.push(xy(mix(p[0], q[0], f) + k*h*(sway - .020*Math.sin(Math.PI*2*f)), mix(p[1], q[1], f) + k*h*.105)); } return r; };
    for (let k = 0; k < N; k++) { const i = base + k, a = st[i]; if (!a) continue; const u = hole(i, 1), l = hole(i, -1), loose = lifted(u, l), on1 = Math.min(held(u[0]), held(l[0])), lift = i === hover || (hover < 0 && i === pluck.i) ? Math.abs(pluck.x) : 0;
      if (on1 > .05) ribbon(loose > .01 ? slack(u, l, loose) : arc(u, l, .006*(a.seed - .5), 0).map(([x, y], m) => [x, y + Math.sin(Math.PI*m/10)*lift*.8]), W*(1 + Math.min(.2, lift*3)), on1, a.dry > .5);
      if (st[i + 1] && i + 1 === knot) { const n = hole(i + 1, 1), c = [mix(l[0], n[0], .5), mix(l[1], n[1], .5)]; for (const [r1, r2, turn] of [[.024, .011, .9], [.022, .012, -.55], [.016, .014, 2.1]]) { const r = []; for (let m = 0; m <= 20; m++) { const f = m/20*Math.PI*2, x = Math.cos(f)*r1, y = Math.sin(f)*r2; r.push(xy(c[0] + x*Math.cos(turn) - y*Math.sin(turn), c[1] + x*Math.sin(turn) + y*Math.cos(turn))); } ribbon(r, W*.92, 1, false, 0); } for (const d of [-1, 1]) { const r = []; for (let m = 0; m <= 10; m++) { const f = m/10; r.push(xy(c[0] + d*(.01 + .03*f), c[1] - .01 - .06*f + .012*f*f)); } ribbon(r, W*.8, 1, false, 2); } } }
    const g = g2[on]; if (o.big && o.was && g[2] > .1) { const r = []; for (let m = 0; m <= 48; m++) { const s = g[0] + g[1]*(m/24 - 1)*.985; r.push(xy(s, thread(g, s) + path(s))); } ribbon(r, .0121, clamp((g[2] - .1)*6, 0, 1), false, 0); }
    // the newest one is not fastened yet: its thread runs on, free over the hide; when it lies in the light, back to the eye of the needle. Never behind the words: they stand well below
    const T = S.tall, long = T ? .60 : .74, way = (T ? 1.00 : .70) + tail.x*.20, dir = [Math.cos(way), Math.sin(way)], eye = [nx - dir[0]*.21, path(nx) + .012 - dir[1]*.21];
    const last = st.length - 1, end = st[last] && last >= base && last < base + N ? hole(last, -1) : null, there = end ? clamp(held(end[0]), 0, 1)*(slots.some((x) => x.i === last && x.open.x > .02) ? 0 : 1) : 0;
    if (there > .05) { const k = lifted(hole(last, 1), end), a = end, b = [a[0] + .07, a[1] - mix(.005, .10, k)], c = [mix(a[0] + .12, eye[0] + .13, k), mix(a[1] + .11, eye[1] - .10, k)], d = [mix(a[0] + .30, eye[0], k), mix(a[1] + .06, eye[1], k)], r = []; for (let m = 0; m <= 30; m++) { const f = m/30, g = 1 - f, w = [g*g*g, 3*g*g*f, 3*g*f*f, f*f*f]; r.push([0, 1].map((n) => w[0]*a[n] + w[1]*b[n] + w[2]*c[n] + w[3]*d[n])); } ribbon(r, W, there, false, k > .5 ? 0 : 2);
      if (k > .5) { const q = []; for (let m = 0; m <= 9; m++) { const f = m/9; q.push([eye[0] - .07*f, eye[1] + .030*Math.sin(f*2.6) - .035*f]); } ribbon(q, W*.85, there*(k - .5)*2, false, 2); } }   // the short end on the other side of the eye
    let threads = 0; if (free > .02 && st.length) { threads = out.length/8; const n = 44, back = .030; for (let m = 0; m <= n; m++) { const f = m/n, x = -back + f*long, w = .0150*Math.min(1, Math.sqrt(Math.min(1, (f + .004)*26)))*(f < .62 ? 1 : Math.pow(Math.max(0, (1 - f)/.38), .72)) + .0006, p = [eye[0] + dir[0]*x, eye[1] + dir[1]*x]; for (const c of m === 0 ? [-1, -1, 1] : m === n ? [-1, 1, 1] : [-1, 1]) out.push(p[0], p[1], c, x, dir[0], dir[1], w, free); } }
    if (!out.length) return; const data = new Float32Array(out), all = data.length/8, n = threads || all; gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.SRC_COLOR); S.set(rope, { ...U, off: [-.010, -.022], fat: 2.6, ghost: 1, cold: 0, glow: [0, 0, 0, 0], glowC: [0, 0, 0], steel: 0 }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, n); if (all > n) { S.set(rope, { steel: 1, off: [-.012, -.030], fat: 1.9 }); gl.drawArrays(gl.TRIANGLE_STRIP, n, all - n); }
    const c = xy(g[0], 0), li = o.now ? .25 + o.now.light*2 : 0; gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); S.set(rope, { ...U, off: [0, 0], fat: 1, ghost: 0, cold: S.cold, glow: [c[0], c[1], g[1]*g[2]*.5, g[2] > .1 ? g[1] : -1], glowC: [li*.9, li*.95, li], steel: 0 }); if (all > n) { S.set(rope, { steel: 1 }); gl.drawArrays(gl.TRIANGLE_STRIP, n, all - n); S.set(rope, { steel: 0 }); } gl.drawArrays(gl.TRIANGLE_STRIP, 0, n); gl.disable(gl.BLEND); gl.bindVertexArray(flat);
  }

  const act = {
    set, pull, close, choose, wake, setEdge, /** a push from a key or the wheel: it goes on falling the same way */ nudge(d) { setEdge(edgeTo + d); fall(Math.sign(d), 700); }, step: (d) => choose(pick + d), get pick() { return pick; }, get pulled() { return pulled; }, get edge() { return edgeTo; },
    /** another pair of pictures in the open wound (two moments he picked) */
    show(pic) { settle(); showing = true; if (!pulled) pull(); showing = false; fill(now(), pic, true); },
    /** only what is new stands in the light */ only(on_) { onlyTo = on_ && box.length ? 1 : 0; wake(); return onlyTo > 0; }, get boxes() { return box; },
    /** come close to a part of the picture: [x, y, w, h] in 0..1, null = the whole */
    close_up(b) { if (b) { const k = clamp(Math.max(b[2], b[3])*1.35, .28, 1), h = k/2; [clamp(b[0] + b[2]/2, h, 1 - h), clamp(b[1] + b[3]/2, h, 1 - h), k].forEach((x, i) => { pan[i].x = pan[i].to = x; }); } zoomTo = b ? 1 : 0; wake(); },
    /** the picture steps back behind words */ read(on_) { backTo = on_ ? 1 : 0; wake(); },
    /** so many pixels at the bottom belong to the words while the wound is open (a wide window) */ keep(px) { if (px !== floor) { floor = px; wake(); } },
    /** a phone on its side: the words stand beside the hole */ get low() { return !!S && low(); }, /** where stitch i stands on the page */ at: (i) => px(pos(i) - cam.x, 0), /** an upright phone */ get tall() { return !!S?.tall; }, /** css px of one unit */ get unit() { return S ? one() : 1; }, /** the place it has once it is fully open, also while it still moves */ get wound() { const o = now(), [l, w] = form(o), x = sits.x; sits.x = sit(); const a = px(-l - HEM, w + HEM, 1), b = px(l + HEM, -w - HEM, 1); sits.x = x; return { left: Math.min(a.x, b.x), top: Math.min(a.y, b.y), right: Math.max(a.x, b.x), bottom: Math.max(a.y, b.y) }; },
    async load(stage) { [fold, light, rope] = await Promise.all([stage.later(FOLD, undefined, "fold"), stage.later(LIGHT, undefined, "light"), stage.later(ROPE, ROPE_VS, "rope")]); S = stage; const gl = S.gl;
      buf = gl.createBuffer(); vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); for (const [k, o] of [["a", 0], ["b", 16]]) { const at = gl.getAttribLocation(rope.p, k); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 4, gl.FLOAT, false, 32, o); } flat = gl.createVertexArray(); gl.bindVertexArray(flat);
      const px1 = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, px1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])); none = { t: px1, w: 16, h: 10, light: 0 }; act.size(); if (list.length) set(list, { at: pick, knot }); },
    size() { half?.free(); half = S.target(S.w*.5, S.h*.5); unit = S.tall ? S.w/1.4 : S.h/2; slots.forEach((o) => o.i >= 0 && fit(o)); sits.x = sits.to = sit(); if (list.length) camTo = seat(); act.onmove?.(); wake(); },
    enter() { wake(); }, leave() { if (hover >= 0) { hover = -1; act.onhover?.(-1); } },
    hand(_, e) {
      const [s, t] = along(e);
      if (e.type === "down") { grab = { s, t, x: e.x, y: e.y, from: pick, at: under(e), edge: edgeTo, cam: camTo, moved: 0, on: Math.abs(t) < (pulled ? mouth(gash(now()), s) : .42), t0: performance.now(), v: 0 }; if (pulled && grab.on && now().was) { const mine = grab; grab.held = setTimeout(() => { if (grab === mine && mine.moved < .03) { mine.peek = true; mine.was = edgeTo; setEdge(-1); } }, 260); } return true; }
      if (e.type === "move" && S.hand.down && grab) { const ds = s - grab.s, dt = t - grab.t; grab.moved = Math.max(grab.moved, Math.hypot(ds, dt)); if (grab.peek) return true; if (grab.moved > .03) clearTimeout(grab.held);
        if (pulled) { if (now().was && grab.moved > .03) setEdge(clamp(grab.edge + dt/wide(now()), -1, 1), clamp(s/length(), -.7, .7)); }
        else { const c = clamp(grab.cam - ds, pos(0) - lightAt(), pos(list.length - 1) - lightAt()); grab.v = mix(grab.v, (c - camTo)*60, .4); camTo = c; const near = S.hand.touch ? [grab.from - 1, grab.from + 1] : [0, 1e9], i = clamp(clamp(Math.round((camTo + lightAt())/GAP - .25), ...near), 0, list.length - 1); if (i !== pick) choose(i, "drag"); }
        wake(); return true; }
      if ((e.type === "up" || e.type === "cancel") && grab) { const g = grab, quick = performance.now() - g.t0 < 420; grab = null; clearTimeout(g.held); if (g.peek) { setEdge(g.was); return true; }
        if (!pulled) { if (g.moved < .03) { if (e.type === "up" && g.on) pull(g.at); } else choose(S.hand.touch ? landing({ from: g.from, count: list.length, way: g.s - s, up: t - g.t, v: g.v, W: S.tall ? 1.4 : 2*S.w/S.h }) : clamp(Math.round((camTo + g.v*.16 + lightAt())/GAP - .25), 0, list.length - 1), "again"); }
        else if (g.moved < .03) { if (e.type === "up") { if (!g.on) close(); else if (now().was) setEdge(edgeTo > 0 ? -1 : 1); } }
        else if (quick && Math.abs(s - g.s) > .30 && Math.abs(s - g.s) > 2.2*Math.abs(t - g.t)) { setEdge(g.edge); act.onstep?.(s < g.s ? 1 : -1); }
        else if (now().was) setEdge(Math.abs(edgeTo - g.edge) > .22 ? Math.sign(edgeTo - g.edge) : Math.sign(g.edge) || 1);
        return true; }
      if (e.type === "move" && !S.hand.touch) { const i = !pulled && Math.abs(t) < .30 && list.length ? under(e) : -1; if (i !== hover) { if (i >= 0) pluck.i = i; hover = i; act.onhover?.(i); } if (hover >= 0) { pluck.i = hover; } wake(); return false; }
      if (e.type === "wheel") { const d = e.event.deltaY + e.event.deltaX; if (pulled) { if (now().was) act.nudge(-d*.0016); return true; } act.roll = (act.roll || 0) + d; if (Math.abs(act.roll) > 60) { choose(pick + Math.sign(act.roll)); act.roll = 0; } return true; }
      return false; },
    frame(_, t, dt) {
      const was = cam.x + up.x*9; for (let n = 0, h = dt/2; n < 2; n++) {
        spring(cam, camTo, grab ? 420 : 60, grab ? 40 : 14, h); for (const o of slots) { spring(o.open, o.to, o.to > .5 ? 46 : 70, o.to > .5 ? 9.5 : 15, h); if (o.i >= 0) { const [l, w] = form(o); spring(o.long, l, 90, 18, h); spring(o.wide, w, 90, 18, h); } } spring(sits, sit(), 90, 18, h); spring(edge, edgeTo, grab ? 900 : 130, grab ? 60 : 13, h); spring(edgeAt, edgeS, 200, 26, h); spring(tail, -clamp(cam.v, -3, 3)*.10 - edge.v*.02, 26, 2.6, h); spring(up, pulled ? 1 : 0, 60, 13, h);
        spring(only, onlyTo, 90, 18, h); spring(back, backTo, 90, 18, h); spring(zoom, zoomTo, 70, 15, h); const e = S.hand, reach = hover >= 0 ? clamp(along(e)[0] + cam.x - pos(hover), -.10, .10)*.75 : 0; spring(pluck, reach, hover >= 0 ? 500 : 900, hover >= 0 ? 30 : 6, h); }
      if (!pulled && list.length && now().i !== pick && Math.abs(cam.v) < .9) aim(pick, false);
      if (up.x < .02) { sits.x = sits.to = sit(); sits.v = 0; }
      draw(t); if (Math.abs(cam.x + up.x*9 - was) > 1e-5 || awake) act.onmove?.(); awake = false;
      return !!grab || [cam, edge, edgeAt, tail, up, pluck, only, back, zoom, sits, ...slots.flatMap((o) => [o.open, o.long, o.wide])].some((o) => !calm(o)); },
    still() { for (const [o, x] of [[cam, camTo], [edge, edgeTo], [edgeAt, edgeS], [tail, 0], [up, pulled ? 1 : 0], [pluck, 0], [only, onlyTo], [back, backTo], [zoom, zoomTo]]) { o.x = o.to = x; o.v = 0; } if (!pulled && list.length && now().i !== pick) aim(pick, false); sits.x = sits.to = sit(); sits.v = 0; slots.forEach((o, k) => { if (o.i >= 0) fit(o); o.open.x = o.open.to = k === on ? o.to : 0; o.open.v = 0; }); draw(0); act.onmove?.(); },
    free() { for (const p of pics.values()) p.then((x) => x?.free()); pics.clear(); half?.free(); },
  };
  return act;
}
