// The matter of the room Films: a closed lid of black skin fills the picture. It opens and the eye is the film; the film is the only light and falls on the wet skin round it. A blink is the next one. Held open = watched, with sound.
// The lids have thickness, a wet edge and weight: the finger pulls them shut, they overshoot once and settle. While he watches, a drop of water sits on the lower lid where the film is; he can push it along.
// act: show(item | null), watch(on), pause(on), loud(on), seek(seconds), aside(on), fill(on), rest(); callbacks: onstep(+-1), ontap(inside), onwatch(on), ontime(), onfill(on), onquiet(on), onmute(), onend(), onopen(). item: { id, video, poster, start, end }
import { ROOM } from "./stage.js";
const SHAPE = `uniform vec4 view; uniform vec4 eye, lids; uniform vec2 full, ball;   // view: px per unit, middle (px), time. eye: half width, how high the upper lid can go, how deep the lower one, how boxy it is. lids: upper 0..1, lower 0..1, squeeze, 0. ball: where what lies under the closed lid looks, -1..1
const float SAG = .17;
float along(float x){ x /= eye.x; float a = abs(x); return sign(x)*(a < .9 ? a : .9 + .32*(1. - exp(-(a - .9)/.32))); }
float bow(float u, float n){ return pow(max(0., 1. - pow(abs(u), n)), mix(.88, .55, clamp((n - 2.)/3., 0., 1.))); }
float tilt_(float u){ return (.05*u - .02*sin(u*2.4 + .6))*lids.w; }
float shutLine(float u){ return -SAG*eye.y*1.6*(1. - u*u) + tilt_(u); }                       // where the two meet when it is closed: it hangs, and one corner is higher
float upper(float u){ float s = u + .10*(1. - u*u); return mix(shutLine(u), tilt_(u) + eye.y*bow(s, eye.w), lids.x); }
float lower(float u){ float s = u - .12*(1. - u*u); return mix(shutLine(u), tilt_(u) - eye.z*bow(s, eye.w + .25), lids.y); }
float soft(float x){ return x/(1. + abs(x)); }
float crease(float u){ return shutLine(u)*.35 + eye.y*(.92 + .42*lids.x)*(1. - .62*u*u); }   // where the upper lid goes in under the brow
float shut(){ return 1. - smoothstep(.05, .48, lids.x); }                             // closed it has a form of its own; opening, the skin gathers into its folds
float pouch(float u){ return lower(u) - eye.z*mix(.52 - .14*lids.y, .27, shut())*(1. - .62*u*u) - .05; }
vec3 orb(){ return vec3(ball.x*.23*eye.x, mix(shutLine(0.), crease(0.), .42) + ball.y*.04, .56*eye.x); }   // what lies under the closed lid: middle and size
float groove(float d, float w){ return 1./(1. + d*d/(w*w)); }                      // a deep fold: narrow at the bottom, round at its shoulders
float pillow(float x){ x = clamp(x, 0., 1.); return pow(max(4.*x*(1. - x), 0.), .55); }   // the full round of a lid between its edge and its crease
// what: x height, y way on the skin from the lid's edge (upper +, lower -)
vec2 lidAt(vec2 q){ float u = along(q.x), yu = upper(u), yl = lower(u), b0 = crease(u) - yu, yc = yu + .5*(b0 + sqrt(b0*b0 + .022)), yp = pouch(u), side = smoothstep(1.30, .72, abs(q.x/eye.x)), Z = shut(); bool up = q.y > (yu + yl)*.5; float D = .34*exp(-pow(q.x/(eye.x*1.05), 2.)*.8 - pow((q.y - .02)/(eye.y*1.5), 2.)), h = D;
  float a = q.y - yu, b = yl - q.y;
  if(up){ float band = max(yc - yu, .05), x = a/band; h += side*(mix(.135, .060, Z)*pillow(x)*smoothstep(.0, .25, band) + (a > band ? mix(.17, .10, Z)*pillow(min(.5, (a - band)/.52)) : 0.)); h += Z*.085*exp(-pow((a - band - .40*eye.y)/(.20*eye.y), 2.) - u*u*1.1); }   // closed: over the crease only the bone of the brow, one broad soft swelling
  else { float band = max(yl - yp, .04), x = b/band; h += mix(side, smoothstep(1.0, .15, abs(u)), Z)*(mix(.085, .050, Z)*pillow(x) + (b > band ? mix(.10, .045, Z)*pillow(min(.5, (b - band)/.44)) : 0.)); }
  // under the closed lid lies something round; where it looks, it stands out a little more, and that is what one sees move
  if(Z > 0.){ vec3 O = orb(); vec2 p = (q - O.xy)/O.z; float k = 1. - dot(p, p); h += Z*.34*O.z*(k + sqrt(k*k + .02)); p = (p - vec2(ball.x*.40, .06))/.46; k = 1. - dot(p, p); h += Z*.022*O.z*(k + sqrt(k*k + .06)); }
  // two more folds that follow the lid, above and below, fainter the further away
  float w1 = noise(vec2(u*2.1, 3.))*.05, c = q.y - yc; h -= side*(1. - Z)*(.075*groove(c - .30 - w1 + .06*u*u, .030) + .040*groove(c - .52 - w1*1.6 + .12*u*u, .040)); float bg = q.y - yp; h -= side*(1. - Z)*(.050*groove(bg + .21 + w1 - .05*u*u, .030) + .030*groove(bg + .40 + w1*1.5 - .1*u*u, .045));
  // at the corners the skin is gathered: a few folds run out from them
  float sx = sign(q.x); vec2 rc = q - vec2(sx*eye.x*1.0, shutLine(sx)); float r = length(rc), th = atan(rc.y, rc.x*sx), g = 0.; for(int j = 0; j < 4; j++){ float at = (float(j) - 1.5)*.52 + .22*sin(float(j)*4.1 + sx*2.) + .10*r, dd = (th - at)*r; g += groove(dd, .014 + .05*r)*(.6 + .4*sin(float(j)*2.7 + sx)); } h -= .085*g*smoothstep(.03, .16, r)*exp(-r*2.1)*smoothstep(-.12, .05, rc.x*sx);
  h += .10*noise(q*vec2(1., 1.3) + 5.) + .30*smoothstep(.85, 1.7, abs(q.y))*(noise(q*vec2(.9, 1.5) + vec2(9., q.x*.4)) - .5);   // far from the lid (a phone is tall) the skin goes on in slow waves, never flat: a flat one would mirror the lamp as a bar
  return vec2(h, up ? a + (yu - shutLine(u))*exp(-max(a, 0.)*.9) : -b - (shutLine(u) - yl)*exp(-max(b, 0.)*.9)); }`;
const FOLD = ROOM + SHAPE + `in vec2 uv; out vec4 o; void main(){ vec2 q = (uv*full - view.yz)/view.x; float k = 1.1/view.x; vec2 c = lidAt(q); vec2 g = vec2(lidAt(q + vec2(k, 0.)).x - lidAt(q - vec2(k, 0.)).x, lidAt(q + vec2(0., k)).x - lidAt(q - vec2(0., k)).x)/(2.*k); o = vec4(c.x, g*(1./sqrt(1. + dot(g, g)*.10)), c.y); }`;
const LIGHT = ROOM + SHAPE + `in vec2 uv; out vec4 o; uniform sampler2D fold, film, small; uniform vec4 box, state, bead;   // box: middle and half size of the film (units). state: how bright, how much of the lamp outside, a tall picture or not, he watches. bead: where it sits (units), how big, held, 0
float Hs(vec2 q){ return textureLod(fold, (q*view.x + view.yz)/full, 0.).r; }
vec3 filmAt(vec2 q){ return texture(film, clamp((q - box.xy)/box.zw*.5 + .5, .002, .998)).rgb; }
vec3 lightAt(vec2 q, float lod){ return textureLod(small, clamp((q - box.xy)/box.zw*.5 + .5, .06, .94), lod).rgb; }
// lashes along the closed line: few, uneven, wet, lying down and outward, none in the middle. They hang on the upper lid; when it rises they turn towards the eye that looks and are gone. x: black, y: the hair of light on the back, z: shadow
vec3 lashes(vec2 q, float Z){ vec3 o = vec3(0.); float sx = q.x < 0. ? -1. : 1., px = 1./view.x; for(int j = 0; j < 13; j++){ float f = float(j) + (sx > 0. ? 3. : 31.), r1 = hash12(vec2(f, 3.1)), r2 = hash12(vec2(f, 7.7)), r3 = hash12(vec2(f, 13.3)); if(r3 < .14) continue;
  float m = .19 + .74*(float(j) + .5 + .9*(r1 - .5))/13., L = eye.x*(.085 + .10*r2)*(.70 + .5*m)*Z, an = .50 + .55*m + .24*(r3 - .57), c = .16 + .16*r1; vec2 P = vec2(sx*m*eye.x, 0.); P.y = upper(along(P.x)); vec2 p = q - P; float t = (p.x*sx*sin(an) - p.y*cos(an))/L; if(t < 0. || t > 1.) continue;
  float n = (p.x*sx*cos(an) + p.y*sin(an) - c*L*t*t)/sqrt(1. + 4.*c*c*t*t), w = eye.x*.0085*(.75 + .5*r2)*(1. - t*t), cov = clamp((w - abs(n))/(1.4*px) + .5, 0., 1.)*smoothstep(1., .92, t), hw = max(.24*w, .5*px);
  o.x = max(o.x, cov); o.y = max(o.y*(1. - cov), exp(-pow((n - .45*w)/hw, 2.))*exp(-pow((t - .34 - .22*r1)/.19, 2.))*(.40 + .60*r2)); o.z = max(o.z, exp(-pow((n + 2.2*w)/(3.*w + px), 2.))*smoothstep(1., .5, t)); } return o; }
void main(){ vec2 q = (uv*full - view.yz)/view.x; float u = along(q.x), yu = upper(u), yl = lower(u); vec4 F = texture(fold, uv); vec3 v = normalize(vec3(-q*.20, 1.));
  float e = .01, su = (upper(along(q.x + e)) - yu)/e, sl = (lower(along(q.x + e)) - yl)/e; float a = (q.y - yu)/sqrt(1. + su*su), b = (yl - q.y)/sqrt(1. + sl*sl); bool up = a > b; float d = max(a, b); if(abs(q.x) > eye.x) d = max(d, .0) + (abs(q.x) - eye.x);
  float gape = max(0., yu - yl), R = mix(.045, up ? .085 : .060, smoothstep(0., .3, gape)), k = clamp(1. - d/R, 0., 1.); vec2 out_ = up ? normalize(vec2(-su, 1.)) : normalize(vec2(sl, -1.)); float drop = 1.35*k*k/sqrt(max(1. - k*k*.94, .05));
  vec3 n = normalize(vec3(-F.yz - out_*drop, 1.)); vec3 col = vec3(0.), light = vec3(0.);
  if(d > -.004){
    Hide s = hideOf(n, vec2(q.x*1.02, F.a*1.02), 1., mix(1., .30, k), mat2(1.)); vec3 at = vec3(q, F.r - k*k*.05); Hide f = s; f.k = .20; f.a = .42; f.c = normalize(mix(s.c, s.m, .55));
    // the film shines out of the opening like out of a door: six patches of it, each with its own colour, and the folds stand in its way
    vec3 toC = vec3(clamp(q.x, -eye.x*.5, eye.x*.5), (upper(0.) + lower(0.))*.5, .60) - at; float L = length(toC.xy), jit = hash12(uv*full)*.8, sh = 1.; vec2 dir = toC.xy/max(L, .001); for(int j = 0; j < 11; j++){ float r = .010 + .036*(float(j) + jit)*(1. + float(j)*.12); if(r > L) break; float z = at.z + toC.z/max(L, .25)*r*.5; sh = min(sh, .5 + (z + .012 - Hs(q + dir*r))/(r*.18 + .012)); } sh = clamp(sh, 0., 1.); sh *= sh*(3. - 2.*sh);
    for(int j = 0; j < 6; j++){ float x = (float(j/2) - 1.)*.58*eye.x, uu = along(x), hi = upper(uu), lo = lower(uu), size = max(0., hi - lo); vec2 c = vec2(x, mix(lo, hi, (j&1) == 0 ? .28 : .72)); vec3 to = vec3(c - q, .42 - at.z*.7); float r2 = dot(to, to); light += lightAt(c, 1.5)*sheen(f, v, to/sqrt(r2))*size/(r2 + .10); }
    // and right at the edge the piece of film that is nearest: the wet rim
    float nx = q.x/pow(1. + pow(abs(q.x)/(eye.x*.93), 8.), .125), un = along(nx), hn = upper(un), ln = lower(un); vec2 ne = vec2(nx, clamp(q.y, mix(ln, hn, .15), mix(ln, hn, .85))); vec3 to = vec3(ne - q, .03 - .06*k); float r2 = dot(to, to); vec3 edge = lightAt(ne, 2.)*(sheen(f, v, to/sqrt(r2)) + .004*k*k)*sqrt(max(hn - ln, 0.))/(r2 + .010)*.055;
    col = (light*sh*3.2 + edge)*state.x*13.;
    // very little from outside, so that the lids are there before the film is: one long lamp far above
    float ao = 1./(1. + max(0., .25*(Hs(q + vec2(.07, 0.)) + Hs(q - vec2(.07, 0.)) + Hs(q + vec2(0., .07)) + Hs(q - vec2(0., .07))) - F.r)*30.);
    vec3 A = vec3(-1.15, .98, .34), B = vec3(.95, 1.10, .34); vec3 K = normalize(vec3(mix(A.xy, B.xy, .5) - q, .9)); float sk = 1.; for(int j = 0; j < 7; j++){ float r = .015 + .05*(float(j) + jit); vec3 c = at + K*r; sk = min(sk, .5 + (c.z + .015 - Hs(c.xy))/(r*.2 + .015)); } sk = clamp(sk, 0., 1.);
    float Z = shut(), over = q.y - crease(u);   // closed: the lamp lies as one arc on the round thing under the lid and goes with it; over the crease it finds only the bone of the brow
    col += vec3(.88, .955, 1.)*(tube(s, v, at, A, B, .026)*5.*sk + tube(s, v, at, vec3(-1.5, -1.25, .3), vec3(1.2, -1.35, .3), .12)*.9*(1. - .5*Z)*ao)*state.y*ao*mix(1., .06 + .94*smoothstep(1.10, .70, abs(q.y - .02)), state.z)*mix(1., mix(.78, .85*exp(-u*u*1.7 - pow((over - .30*eye.y)/(.20*eye.y), 2.)), smoothstep(-.02, .05, over))*mix(.05, 1., smoothstep(1.06, .84, abs(q.x)/eye.x)), Z) + .0006*ao;   // on a tall picture the lamp only reaches the lids
  }
  if(d < .004){ float inn = -d; vec3 c = filmAt(q); float hood = mix(smoothstep(0., .16, inn*2.2), smoothstep(0., .16, inn), smoothstep(-.09, .09, a - b)), lip = smoothstep(-.002, .028, inn); c *= state.x*(.25 + .75*hood)*lip;
    // the wet line on the lower lid, where the film mirrors itself
    if(!up){ float y = inn/.020; float w = exp(-pow((y - .8)/.45, 2.)); c += lightAt(q + vec2(0., .22), 1.)*w*mix(1., q.x < bead.x ? 1.5 : .45, bead.y)*.9*state.x*smoothstep(0., .25, gape)*(.5 + .8*noise(vec2(q.x*9., 1.))); }
    vec2 fq = abs(q - box.xy)/box.zw; c *= smoothstep(1.012, .995, max(fq.x, fq.y)); col = mix(c, col, smoothstep(-.004, .004, d)); }
  if(shut() > .02 && q.y < yu + .01 && q.y > yu - .34*eye.x){ float Z = shut(); vec3 l = lashes(q, Z); col *= 1. - .55*Z*smoothstep(.12, .30, abs(u))*exp(-pow(d/.022, 2.)); col = mix(col*(1. - .55*l.z), vec3(.0015), l.x) + vec3(.88, .955, 1.)*l.y*state.y*.30; }
  // the drop on the lower lid: where the film is. It carries the film upside down, like every drop
  if(bead.y > .02){ float D = .021*bead.y*(1. + .4*bead.z); vec2 dq = (q - vec2(bead.x, lower(along(bead.x)) + D*.55))/D; float r = length(dq*vec2(1., mix(1., 1.14, step(0., dq.y)))); if(r < 1.5){ float z = sqrt(max(1. - r*r, 0.)); vec3 c = lightAt(vec2(bead.x, .1) - dq*vec2(.30, .24), 1.)*state.x*(.30 + 1.1*pow(clamp(.5 - dq.y*.55, 0., 1.), 2.)) + vec3(.85, .93, 1.)*(smoothstep(.34, .10, length(dq - vec2(-.34, .40)))*1.3 + .05*pow(1. - z, 3.)); col = mix(col*(1. - .55*smoothstep(1.5, 1., r)), c, smoothstep(1., .86, r)); } }
  o = vec4(col, 1.); }`;
const SMALL = `in vec2 uv; out vec4 o; uniform sampler2D film; void main(){ vec3 s = vec3(0.); for(int y = 0; y < 4; y++) for(int x = 0; x < 4; x++) s += texture(film, uv + (vec2(x, y) - 1.5)/vec2(48., 27.)*.3).rgb; o = vec4(s/16., 1.); }`;

const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, spring = (o, to, k, d, dt) => { o.v += ((to - o.x) * k - o.v * d) * dt; o.x += o.v * dt; }, still = (o, to) => Math.abs(o.x - to) < 0.002 && Math.abs(o.v) < 0.01, S0 = () => ({ x: 0, v: 0 });
const DOZE = 75, WARM = 3, REST = 60; // seconds without a hand until the lid sinks and the film stops; so many films stay loaded; so long it dreams without a hand
const DREAM = [[1, 1.9, -0.8], [3.1, 3.6, -0.45], [4.6, 6, 0.85], [7.4, 7.9, 0.55], [9.2, 10.4, 0]], TURN = 11.4; // from, until, where to
/** where it looks after so many seconds asleep, and how long it will still lie there: slowly to one side, a halt, back */
export const dream = (t) => { t = t < TURN + 1 ? t : 1 + (t - 1) % TURN; let x = 0; for (const [a, b, to] of DREAM) { if (t < a) return { x, rest: a - t }; if (t < b) { const k = (t - a) / (b - a); return { x: mix(x, to, k * k * (3 - 2 * k)), rest: 0 }; } x = to; } return { x, rest: TURN + 1 - t }; };

// is there anything to see in it? A black frame or a black picture is an empty eye
let tiny = null; const sees = (x) => { try { tiny ||= Object.assign(document.createElement("canvas"), { width: 16, height: 9 }).getContext("2d", { willReadFrequently: true }); tiny.clearRect(0, 0, 16, 9); tiny.drawImage(x, 0, 0, 16, 9); const px = tiny.getImageData(0, 0, 16, 9).data; return !painted(px) || bright(px); } catch { return true; } };
export const painted = (px) => px.some((a, k) => k % 4 === 3 && a); // a browser that draws nothing here can't tell: then the film counts as seen
export const bright = (px) => { let sum = 0, most = 0; for (let k = 0; k < px.length; k += 4) { const l = (px[k] * 2 + px[k + 1] * 5 + px[k + 2]) / 8; sum += l; most = Math.max(most, l); } return sum / (px.length / 4) > 7 || most > 70; };

export default function lid() {
  let S = null, fold, light, mini, small, half = null, cur = null, next, waiting = false, state = "shut", wait = 0.25, late = 0, watching = false, paused = false, sound = false, side = false, filling = false, on = false, g = null, drag = 0, press = 0, eye = [1, 1, 1, 2], view = [1, 0, 0, 0], box = [0, 0, 1, 1], shown = null, dirty = false, quiet = false, wheel = 0, lock = 0, filled = false, doze = false, told = -1, tilt = 1, look = 0, dark = 0, slept = 0, clock = 0, held = 0, nap = 0;
  const up = S0(), low = S0(), wide = S0(), away = S0(), big = S0(), drop = S0(), pull = S0(), glow = S0(), ball = S0(), warm = new Map();

  function source(item) { // a film, its first picture, and the window of it he sees while it only looks at him
    if (!item) return null; let c = warm.get(item.id);
    if (!c) { c = { id: item.id, film: S.film(""), pic: null, live: false, first: -1, broken: false, url: "" }; warm.set(item.id, c); c.film.el.loop = false; c.film.el.addEventListener("ended", () => { if (cur === c && watching) act.onend?.(); else if (cur === c) c.film.el.currentTime = c.start; }); c.film.el.addEventListener("error", () => { if (c.url) { c.broken = true; act.onbroken?.(c.id); S.ask(); } }); for (const n of ["seeked", "loadeddata"]) c.film.el.addEventListener(n, () => { dirty = true; S.ask(); }); }
    c.used = performance.now(); c.start = item.start || 0; c.end = item.end || 0; if (item.poster && !c.pic && !c.asked) { c.asked = true; Promise.all([S.picture(item.poster), Object.assign(new Image(), { src: item.poster })].map(async (x, k) => (k ? (await x.decode(), sees(x)) : x))).then(([p, ok]) => { if (ok && warm.get(c.id) === c) { c.pic = p; dirty = true; S.ask(); } else p.free(); }).catch(() => {}); }
    if (item.video && c.url !== item.video) { c.url = item.video; c.broken = false; c.film.el.src = item.video; }
    for (const [id, x] of [...warm].sort((a, b) => b[1].used - a[1].used).slice(WARM)) if (x !== cur) { warm.delete(id); x.film.free(); x.pic?.free(); }
    return c;
  }
  const hasFilm = (c) => c && c.url && !c.broken, playing = () => on && hasFilm(cur) && (watching ? !paused : !S.less && !doze && state !== "shut" || state === "shut" && !S.less);
  function sync() { if (!cur) return; const v = cur.film.el; if (!playing()) { if (!v.paused) v.pause(); return; } if (v.muted === (watching && sound)) v.muted = !(watching && sound); if (v.paused && !v.ended) v.play().catch((e) => { if (e.name !== "NotAllowedError" || v.muted) return; sound = false; v.muted = true; v.play().catch(() => {}); act.onmute?.(); }); }
  const go = (c) => { const v = c.film.el; if (v.readyState < 1) { v.addEventListener("loadedmetadata", () => { if (!(watching && cur === c)) go(c); }, { once: true }); return; }
    if (c.start > v.duration - 1) { const long = c.end - c.start; c.start %= Math.max(1, v.duration - long - 1); c.end = c.start + long; } if (Math.abs(v.currentTime - c.start) > 0.2) v.currentTime = c.start; }; // a file that is shorter than the library says
  const texOf = (c) => (c ? (c.live ? c.film : c.pic) : null); // what stands in the eye: the film once a frame of it shows something, until then its picture, else nothing, and then the lid is shut
  // asleep: what lies under the lid moves. Is the film ready, or does he press, it comes to the middle, holds, and only then the lid opens
  const rouse = (ready, dry) => { const now = performance.now() / 1000, dt = clamp(now - clock, 0, 0.12); clock = now; if (dry || S.less) { ball.x = ball.v = 0; return ready; } if (S.hand.still < 0.05 && slept > REST) slept = 1; slept += dt;
    const to = ready || press || slept > REST ? 0 : dream(slept).x; for (let i = 0; i < 4; i++) spring(ball, to, 110, 19, dt / 4); held = ready && still(ball, 0) || ready && Math.abs(ball.x) < 0.03 ? held + dt : 0; return ready && (slept < 1.05 || held > 0.26); };
  const wake = () => { if (doze) { doze = false; sync(); } S.ask(); };

  // the lower lid, as the picture has it: where the drop sits
  const bend = (x) => { x /= eye[0]; const a = Math.abs(x); return Math.sign(x) * (a < 0.9 ? a : 0.9 + 0.32 * (1 - Math.exp(-(a - 0.9) / 0.32))); }, bow = (u, n) => Math.max(0, 1 - Math.abs(u) ** n) ** mix(0.88, 0.55, clamp((n - 2) / 3, 0, 1));
  const lean = (u) => (0.05 * u - 0.02 * Math.sin(u * 2.4 + 0.6)) * tilt, lower = (x) => { const u = bend(x); return lean(u) - eye[2] * bow(u - 0.12 * (1 - u * u), eye[3] + 0.25); }, upper = (x) => { const u = bend(x); return lean(u) + eye[1] * bow(u + 0.1 * (1 - u * u), eye[3]); };
  const toQ = (e) => [(e.x * S.w - view[1]) / view[0], ((1 - e.y) * S.h - view[2]) / view[0]], inside = (p) => Math.abs(p[0]) < eye[0] && p[1] < upper(p[0]) + 0.03 && p[1] > lower(p[0]) - 0.03, atDrop = (p) => watching && !filling && Math.abs(p[0]) < eye[0] * 1.02 && Math.abs(p[1] - lower(p[0])) < (S.hand.touch || S.phone() ? 0.13 : 0.07);
  const length = () => cur?.film.el.duration || 0, slideTo = (p) => { const L = length(); if (L) { cur.film.el.currentTime = clamp(p[0] / eye[0] / 1.8 + 0.5, 0, 1) * (L - 0.1); act.ontime?.(); } };

  const act = {
    get item() { return cur?.id || ""; }, get time() { return cur?.film.el.currentTime || 0; }, get length() { return length(); }, get watching() { return watching; }, get paused() { return paused; }, get sound() { return sound; }, get video() { return cur?.film.el || null; }, get broken() { return !!cur?.broken; },
    get eye() { const k = view[0] / S.dpr / S.scale, x = view[1] / S.dpr / S.scale, y = S.css[1] - view[2] / S.dpr / S.scale; return { left: x - eye[0] * k, right: x + eye[0] * k, top: y - eye[1] * k, bottom: y + eye[2] * k }; },
    show(item) { // another film, or another piece of the same: the lid closes over the one and opens on the other
      if (!S) { next = item; waiting = true; return; } const c = source(item); if (!cur && state === "shut") { cur = c; if (c) go(c); wait = 0.2; late = 0; sync(); S.ask(); return; }
      if (c === cur && state === "open" && c && !S.less && Math.abs(c.film.el.currentTime - c.start) < 0.2) return; next = item; waiting = true; state = "closing"; paused = false; wake(); if (S.less) act.still(S);
    },
    aim(item) { if (!cur || cur.id !== item?.id) return; source(item); if (!watching) go(cur); S.ask(); }, // the same film, only now its best piece is known: no blink
    watch(yes, { from = null } = {}) { watching = yes; paused = false; S.hand.still = 0; press = 0; told = -1; if (cur && yes && from !== null) cur.film.el.currentTime = from; if (!yes) { filling = false; if (cur && state === "open") go(cur); } wake(); sync(); act.onwatch?.(yes); },
    pause(yes) { paused = yes; if (cur && !yes && cur.film.el.ended) cur.film.el.currentTime = 0; sync(); S.ask(); act.ontime?.(); }, loud(yes) { sound = yes; if (cur) cur.film.el.muted = !(yes && watching); sync(); },
    seek(t) { const L = length(); if (L) { cur.film.el.currentTime = clamp(t, 0, L - 0.1); S.hand.still = 0; S.ask(); act.ontime?.(); } }, aside(yes) { side = yes; S?.ask(); }, fill(yes) { filling = yes; if (!yes) { filled = false; act.onfill?.(false); } S.ask(); },
    async load(s) { [fold, light, mini] = await Promise.all([s.later(FOLD, undefined, "fold"), s.later(LIGHT, undefined, "light"), s.later(SMALL, undefined, "small")]); S = s; small = S.target(48, 27, { mips: true }); act.size(S); if (waiting) { waiting = false; act.show(next); } },
    size() { half?.free(); half = S.target(S.w * 0.5, S.h * 0.5); },
    enter() { on = true; state = "shut"; slept = 0.9; ball.x = ball.v = held = 0; wait = 0.3; late = 0; up.x = low.x = 0; up.v = low.v = 0; doze = false; if (cur) go(cur); sync(); S.ask(); }, leave() { on = false; clearTimeout(nap); watching = paused = filling = filled = false; wide.x = big.x = 0; sync(); }, stop() { on = false; clearTimeout(nap); sync(); }, go() { on = true; sync(); },
    free() { clearTimeout(nap); for (const c of warm.values()) { c.film.free(); c.pic?.free(); } warm.clear(); cur = null; },
    hand(_, e) {
      S.hand.still = 0; if (e.type === "down") { wake(); const p = toQ(e); g = { x: e.x, y: e.y, t: S.time, words: quiet && S.hand.touch, far: false, slide: atDrop(p), hold: false, inside: inside(p) }; if (g.slide) slideTo(p); else if (!watching && !side && g.inside) { press = 1; if (state === "shut" && slept > 1.05) slept = TURN - 1; } return true; } // pressed asleep: to the middle, and it stays there a moment
      if (e.type === "move" && g) { if (g.slide) { slideTo(toQ(e)); return true; } const dx = (e.x - g.x) * S.w / S.h * (S.tall ? 1.6 : 1), dy = e.y - g.y; if (Math.hypot(dx, dy) > 0.02) g.far = true; if (g.far && !g.hold) { press = 0; drag = clamp(Math.max(Math.abs(dx) / 0.34, dy / 0.30), 0, 1); g.way = Math.abs(dx) > Math.abs(dy) && dx > 0 ? -1 : 1; } return true; }
      if ((e.type === "up" || e.type === "cancel") && g) { const was = g, d = drag; g = null; drag = 0; press = 0; if (was.slide || e.type === "cancel") return true; if (was.hold) act.watch(false); else if (was.far) { if (d > 0.5 || d > 0.14 && S.hand.v > 0.9) act.onstep?.(was.way || 1); } else if (!was.words) act.ontap?.(was.inside); return true; } // a finger on a film whose words have gone: first only the words come back
      if (e.type === "wheel") { const d = e.event.deltaY || e.event.deltaX; if (S.time < lock || e.event.ctrlKey) return !e.event.ctrlKey; wheel = Math.sign(d) === Math.sign(wheel) ? wheel + d : d; if (Math.abs(wheel) > 50) { act.onstep?.(Math.sign(wheel)); wheel = 0; lock = S.time + 0.55; } return true; }
      return false;
    },
    still() { if (waiting) { waiting = false; cur = source(next); state = "open"; if (cur?.pic === null) wait = 0; } state = texOf(cur) ? "open" : "shut"; for (let i = 0; i < 80; i++) act.frame(S, 3, 1 / 60, i < 79); },
    frame(_, t, dt, dry = false) {
      const H = S.hand, v = cur?.film.el; if (g && !g.far && !g.slide && !g.hold && press && t - g.t > 0.42) { g.hold = true; act.watch(true); }
      if (v && on && !watching && !v.seeking && cur.end > cur.start && (v.currentTime >= cur.end || v.currentTime < cur.start - 0.6)) v.currentTime = cur.start;
      if (cur && cur.film.update()) { dirty = true; if (cur.first < 0) cur.first = t; if (!cur.live && (watching && t - cur.first > 1.5 || t - look > 0.08)) { look = t; cur.live = watching && t - cur.first > 1.5 || sees(v); } else if (cur.live && !watching && t - look > 0.25) { dark = sees(v) ? 0 : dark + Math.min(1, t - look); look = t; } } // a black place in the film: the lid sinks until there is something again
      if (watching || state !== "open") dark = 0; const tex = texOf(cur), seen = tex && (!cur.live || !v.seeking || cur.end === 0);
      if (tex && (dirty || tex !== shown)) { S.pass(mini, small, { film: tex }); S.mips(small); shown = tex; dirty = false; }
      const dozing = !watching && !side && H.still > DOZE && !S.less; if (dozing !== doze) { doze = dozing; sync(); }
      if (state === "open" && !tex) state = "shut"; let a = 0, b = 0; if (state === "shut") { a = tex ? 0.02 : 0; if (cur) { wait -= dt; late += dt; if (rouse(wait < 0 && seen && (cur.live && !v.seeking || !hasFilm(cur) || late > 0.9), dry)) { state = "open"; act.onopen?.(cur.id); } } else rouse(false, dry); }
      if (state === "closing" && up.x < 0.015) { waiting = false; if (cur) cur.film.el.pause(); const to = source(next); cur = to; if (cur) go(cur); shown = null; state = "shut"; slept = 0; ball.x = ball.v = held = 0; wait = 0.05; late = 0; sync(); }
      const lazy = 0.60 + (playing() ? 0.045 * Math.sin(t * 0.7) + 0.02 * Math.sin(t * 1.9 + 1) : 0);
      if (state === "open") { a = watching || filling ? (paused && !filling ? 0.84 : 1) : press ? 0.95 : dark > 0.4 ? 0.02 : doze ? 0.13 : side ? 0.92 : lazy; b = watching || filling ? (paused && !filling ? 0.92 : 1) : press ? 0.95 : dark > 0.4 ? 0.1 : doze ? 0.4 : side ? 0.92 : 0.66 + (playing() ? 0.03 * Math.sin(t * 0.7 + 0.4) : 0); if (H.still < 2 && H.x > 0 && !watching && !side && !press && !drag && !dark && !S.less) a += clamp(0.5 - H.y, -0.4, 0.4) * 0.30; }
      spring(pull, drag, 420, 34, dt); a *= 1 - 0.97 * pull.x; b *= 1 - 0.55 * pull.x; const fast = state === "closing"; if (dt) { spring(up, a, fast ? 900 : g ? 420 : 150, fast ? 58 : g ? 32 : 15, dt); spring(low, b, fast ? 700 : g ? 340 : 110, fast ? 50 : g ? 28 : 15, dt); spring(wide, (watching || filling || side) && state === "open" ? 1 : 0, 70, 14, dt); spring(away, side ? 1 : 0, 60, 13, dt); spring(big, filling && state === "open" ? 1 : 0, 46, 13.6, dt); spring(glow, tex && state !== "shut" ? 1 : tex ? 0.7 : 0, 60, 15, dt); }
      up.x = Math.max(0, up.x); low.x = Math.max(0, low.x); const rests = H.still > 2.6 && watching && !paused && !g; if (rests !== quiet) { quiet = rests; act.onquiet?.(quiet); } spring(drop, watching && !filling && length() && state === "open" && (!quiet || paused) ? 1 : 0, 160, 20, dt);
      if (watching && Math.floor(v?.currentTime || 0) !== told) { told = Math.floor(v?.currentTime || 0); act.ontime?.(); } if (filling !== filled && (!filling || big.x > 0.985)) { filled = filling; if (filled) act.onfill?.(true); }
      if (dry) return true;
      // the opening takes the shape of the film: wide, or tall. Beside a list the whole lid goes to the left (phone: up), and for really watching the lids go out of the picture
      const T = S.tall, lying = S.css[1] < 500 && S.css[0] > S.css[1], A = tex === cur?.pic && tex ? tex.w / tex.h : cur?.film.aspect || 16 / 9, w = clamp(wide.x, 0, 1.1), s = away.x, F = clamp(big.x, 0, 1.02), unit = (T ? S.w / 1.8 : S.h / 2) * mix(1, T ? 0.94 : 0.60, s) * (lying ? mix(mix(mix(0.74, 0.80, w), 0.92, s), 1, F) : 1), W2 = S.w / 2 / unit, H2 = S.h / 2 / unit;
      const mid = [S.w * mix(mix(lying ? mix(0.665, 0.5, w) : 0.5, T ? 0.5 : 0.295, s), 0.5, F), S.h * mix(mix(T ? 0.635 : lying ? 0.645 : 0.54, T ? 0.80 : lying ? 0.62 : 0.56, s), 0.5, F)], mw = T ? 0.87 : 1.46, mh = T ? 1.15 : 0.74, hw = Math.min(mw, mh * A), hh = hw / A, fw = Math.min(W2, H2 * A), ex = Math.max(hw * mix(0.80, 1.03, w), T ? 0.5 : 0.55);
      const zoom = mix(Math.max(1, ex * 0.92 / hw), 1.03, w); eye = [mix(ex, W2 * 1.5, F), mix(hh * mix(0.92, 1.02, w), H2 * 1.7, F), mix(hh * mix(0.87, 1.02, w), H2 * 1.7, F), mix(mix(2, 7, w), 8, F)]; tilt = mix(1, 0.15, w); box = [0, 0, mix(hw * zoom, fw, F), mix(hh * zoom, fw / A, F)]; view = [unit, mid[0], mid[1], t];
      const L = length(), dropX = L ? (v.currentTime / L - 0.5) * 1.8 * eye[0] : 0, U = { view, full: [S.w, S.h], eye, lids: [up.x, low.x, clamp(1 - up.x * 2, 0, 1), tilt], ball: [ball.x, Math.abs(ball.x)], box }, bright = clamp(glow.x, 0, 1) * (paused ? 0.86 : 1);
      S.pass(fold, half, U); S.pass(light, null, { ...U, fold: half, film: tex || small, small, state: [bright, 1 - 0.45 * S.cold, Math.max(T ? 1 : 0, clamp(s, 0, 1) * (1 - F)), watching ? 1 : 0], bead: [dropX, clamp(drop.x, 0, 1.1), g?.slide ? 1 : 0, 0] });
      clearTimeout(nap); if (state === "shut" && (!cur || late > 2.5) && !g && Math.abs(up.v) + Math.abs(low.v) + Math.abs(glow.v) < 0.02) { const d = dream(slept), moves = Math.abs(ball.v) > 0.01 || Math.abs(ball.x - d.x) > 0.01 && slept < REST; if (moves || slept < REST) { const lies = moves ? 0 : d.rest; nap = setTimeout(() => { if (lies) { slept += lies; clock = performance.now() / 1000; } S.ask(); }, lies * 1000 || 50); } return false; } // asleep a few pictures a second are enough, none while it lies still
      return playing() || state !== "open" && !!cur || !!g || H.still < 2 || !(still(wide, watching || filling || side ? 1 : 0) && still(away, side ? 1 : 0) && still(big, filling ? 1 : 0) && Math.abs(up.v) + Math.abs(low.v) + Math.abs(pull.v) + Math.abs(drop.v) + Math.abs(glow.v) < 0.02);
    },
  };
  return act;
}
