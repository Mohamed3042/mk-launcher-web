// The way from room to room: one broad, heavy, plain fold crosses the window like the edge of a thick black curtain. In front of it still the old room, behind it already the new one, its words with it.
// It stays plain on purpose: one edge, one line of light, no inner seam, no gathers, no second round form beside it.
//   const passage = createPassage({ holder, less });   holder: the element with the room canvases. Costs nothing until ready()
//   await passage.ready();                             once, when nothing else is to do
//   passage.begin({ from, to, picture })               true = it runs. picture() gives the canvas of the old room, drawn in this moment. The old room can stop at once
//   passage.there()                                    the new room's canvas is up. If it is late the fold waits at two thirds, WAIT at most
//   passage.end()                                      gone at once
// Pressed again while it runs: the fold goes on, only the room behind it is another one. Its length goes by the clock: a slow machine shows fewer pictures, not a longer fold.
// The canvas lies over the rooms and under the words, takes no press, is alpha 0 behind the fold, and keeps no picture on the card once it is over. The words of the new room answer at once, but are seen only behind the fold (a mask that runs with it).
import { makeGL } from "./gl.js";
import { MICRO } from "./shaders.js";

const TIME = { pc: 420, phone: 360 }, WAIT = 250, SPEED = 40, REST = 0.61; // ms; REST: here it is two thirds across; SPEED: until it is as fast again as before
const CREASES = [2.41, 2.78, 6.85, 7.59]; // where the edge gives way a little: never twice the same
const ORDER = ["home", "thing", "changed", "films", "news", "repos", "pc", "plans", "settings", "connect"]; // how the rooms lie on the body, from left to right
const ease = (p) => 1 - (1 - p * p) ** 2.4; // weight: slow to start, fast in the middle, a soft landing
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), soft = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// dir: the way it runs. front: place of the edge along dir; tip: where across it lies; bow, span: how far and how wide it sags. x = rolls from the crest: 1 = it touches the old room, below 0 = the plain cloth behind the edge
const FOLD = `in vec2 uv; out vec4 o; uniform sampler2D old, MI; uniform vec2 view, dir; uniform float front, tip, bow, span, roll, seed, dark, cover, glint, over;
float hash(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x+p.y*7.13); }
float vn(vec2 p){ vec2 i=floor(p), f=p-i; f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
void main(){ vec2 P=vec2(uv.x,1.-uv.y)*view, nor=vec2(-dir.y,dir.x); float a=dot(P,dir), b=dot(P,nor)-tip, q=b/span;
 float lag=bow*(1.-1./(1.+q*q))+roll*(.20*(vn(vec2(b/(roll*5.)+seed,seed))-.5)+.035*(vn(vec2(b/(roll*.9)+seed,3.))-.5)), x=(a-front+lag)/roll, px=1./roll;
 // the old room: it goes dark before the fold, darkest where the cloth lies on it
 vec3 was=texture(old,P/view).rgb; was*=was; float gap=max(x-1.,0.); vec3 col=was*dark*(1.-over*(.97*exp(-gap*1.7)+.03*exp(-gap*.5)));
 // the fold: a round edge as thick as a wrist, behind it the cloth hangs plain
 vec4 t1=texture(MI,P/512.+seed), t2=texture(MI,P.yx/811.+seed); vec2 mg=t1.xy*.8+t2.yx*.35; float grain=clamp(dot(mg,dir),-.6,.6), turn=clamp(x,-1.,1.)+grain*.00040*roll*smoothstep(1.,.7,x);
 float run=(b-glint)/(span*1.15), lit=.22+.95*exp(-run*run), soft=.75+.5*vn(vec2(b/(roll*2.6)+seed*3.,2.));
 float line=exp(-pow((turn-.80)/.024,2.))*.64+exp(-pow((turn-.72)/.13,2.))*.030, hang=.0015*exp(-pow((x+.3)/1.1,2.))*(1.+clamp(grain,-.6,.6)*.5);   // one line of light on the edge, a little that runs over the cloth
 vec3 cloth=vec3(.95,.975,1.)*(line*lit*soft+hang*lit)*smoothstep(1.,.90,x)+vec3(.0004);
 float ahead=smoothstep(1.-px,1.+px,x), alpha=x>1.?1.:mix(smoothstep(-4.3,-2.1,x),1.,cover); vec3 c=mix(cloth,col,ahead); c=sqrt(c/(1.+c*.35)); o=vec4(c*alpha,alpha)*(x>1.?1.:over); }`;

export function createPassage({ holder, less = () => matchMedia("(prefers-reduced-motion: reduce)").matches, phone = () => innerWidth < 700, win = window }) {
  const canvas = win.document.createElement("canvas"); canvas.className = "fold"; canvas.hidden = true; canvas.width = canvas.height = 1; canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1"; holder.append(canvas);
  let made = null, G = null, P = null, raf = 0, now = null, held = null, crease = -1, fine = 1, slow = false, press = { x: 0, y: 0, t: -1e9 };
  win.addEventListener("click", (e) => { const b = e.detail || !e.target.getBoundingClientRect ? null : e.target.getBoundingClientRect(); press = { x: b ? b.x + b.width / 2 : e.clientX, y: b ? b.y + b.height / 2 : e.clientY, t: performance.now() }; }, true); // the word he pressed, also with Enter
  win.document.addEventListener("visibilitychange", () => { if (win.document.visibilityState !== "visible") end(); }); win.addEventListener("resize", () => end());
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); end(); G = P = made = null; });

  const ready = () => (made ||= (async () => { const g = makeGL(canvas, true); if (!g) return false; const p = { fold: g.program("fold", FOLD), micro: g.program("micro", MICRO) }; await g.built(); for (const k in p) p[k].ready(); G = g; P = p; await pace(); return true; })().catch((e) => { console.error(e); return false; }));
  function picture(src) { const { gl } = G, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); return t; }

  function grain() { // the leather's own grain, baked for this one fold. No question to the card in between: that would wait for all it still has to draw
    const { gl } = G, tex = gl.createTexture(), fb = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 10, gl.RGBA16F, 512, 512); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); G.full(P.micro, { fb, w: 512, h: 512 }, { size: 512 }); gl.bindTexture(gl.TEXTURE_2D, tex); gl.generateMipmap(gl.TEXTURE_2D); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); return tex;
  }
  const blank = () => { const c = win.document.createElement("canvas"); c.width = c.height = 1; c.getContext("2d").fillRect(0, 0, 1, 1); return picture(c); };
  /** the words of the new room come out from behind the fold: seen from here on back, not before it */
  function veil(s) {
    const room = win.document.querySelector(".room:not([hidden])"); if (s.room && s.room !== room) bare(s); if (!room) return; s.room = room;
    const at = s.front - (s.d[0] * s.W + s.d[1] * s.H) / 2 + (Math.abs(s.d[0]) * s.W + Math.abs(s.d[1]) * s.H) / 2, turn = (Math.atan2(s.d[0], -s.d[1]) * 180) / Math.PI;
    room.style.maskImage = `linear-gradient(${turn.toFixed(2)}deg, #000 ${(at - s.now * 3.9).toFixed(1)}px, transparent ${(at - s.now * 2.3).toFixed(1)}px)`;
  }
  const bare = (s) => { if (s.room) s.room.style.maskImage = ""; s.room = null; };

  /** which way it runs: from the word he pressed, else from the side the new room lies on */
  function way(from, to, W, Hh) {
    const side = Math.sign(ORDER.indexOf(to) - ORDER.indexOf(from)) || 1, at = performance.now() - press.t < 1500 ? press : null; press.t = -1e9; let d = [-side, -0.24], x = at ? at.x : W * 0.5, y = at ? at.y : Hh * 0.6;
    if (at && y > Hh * 0.75) d = [-side * 0.45, -1]; else if (at && y < Hh * 0.25) d = [-side * 0.45, 1]; const low = at && Math.abs(d[1]) > Math.abs(d[0]) ? at : null; const l = Math.hypot(...d); d = d.map((v) => v / l); const tip = -d[1] * x + d[0] * y;
    return { d, tip, low };
  }
  function setOff({ from, to }, old) {
    const W = holder.clientWidth, Hh = holder.clientHeight, small = Math.min(W, Hh), { d, tip, low } = way(from, to, W, Hh), n = [-d[1], d[0]], roll = small * (phone() ? 0.20 : 0.15), bow = small * 0.03, ends = [[0, 0], [W, 0], [0, Hh], [W, Hh]].map(([x, y]) => n[0] * x + n[1] * y - tip), span = Math.max(...ends.map(Math.abs)) * 0.42;
    let lo = 1e9, hi = -1e9; for (let i = 0; i <= 24; i++) for (const [x, y] of [[W * i / 24, 0], [W * i / 24, Hh], [0, Hh * i / 24], [W, Hh * i / 24]]) { const q = (n[0] * x + n[1] * y - tip) / span, f = d[0] * x + d[1] * y + bow * (1 - 1 / (1 + q * q)); lo = Math.min(lo, f); hi = Math.max(hi, f); }
    if (low) lo += clamp(d[0] * low.x + d[1] * low.y - lo, 0, Hh * 0.13); // it rises from the word itself
    crease = (crease + 1 + Math.floor(Math.random() * (CREASES.length - 1))) % CREASES.length; // never the same twice
    const up = ends.reduce((a, b) => (b * n[1] < a * n[1] ? b : a)), down = ends.reduce((a, b) => (b * n[1] > a * n[1] ? b : a)); // the light comes in at the upper end
    return { d, tip, roll, bow, span, lo, hi, W, H: Hh, old, micro: grain(), room: null, front: 0, now: roll, seed: CREASES[crease], glint: [up, down], u: 0, v: 1, t0: performance.now(), done: 0, n: 0, there: 0, cover: 1, time: phone() ? TIME.phone : TIME.pc, breath: 0 };
  }
  function draw(s) {
    const e = s.u < 1 ? 0.05 * soft(0, 0.12, s.u) + 0.95 * ease(s.u) : 1, roll = s.roll * (0.70 + 0.30 * soft(0, 0.3, s.u)) * (1 + 0.03 * Math.sin(s.breath * 7)), from = s.lo - roll * 0.5, to = s.hi + s.roll * 2.2; // the first picture already shows it at the edge
    const run = clamp((s.u - 0.05) / 0.8); s.now = roll; s.front = from + (to - from) * e;
    G.full(P.fold, null, { old: s.old, MI: s.micro, view: [s.W, s.H], dir: s.d, front: s.front, tip: s.tip, bow: s.bow, span: s.span, roll, seed: s.seed, dark: 1 - 0.62 * soft(0, 0.18, s.u), cover: s.cover, glint: s.glint[0] + (s.glint[1] - s.glint[0]) * run, over: soft(0, 0.07, s.u) * (1 - soft(0.92, 1, s.u)) });
  }
  const free = (s) => { for (const t of [s.old, s.micro]) if (t) G.gl.deleteTexture(t); };
  function sized() { const k = fine * (phone() ? Math.min(win.devicePixelRatio || 1, 2) * 0.75 : Math.min(win.devicePixelRatio || 1, 1.5)); canvas.width = Math.round(holder.clientWidth * k); canvas.height = Math.round(holder.clientHeight * k); }
  /** once, while he still looks at the first room: how long one picture takes here. A slow card gets coarser ones from the first fold on; the time stays the same */
  async function pace() {
    let best = 1e9; for (let i = 0; i < 3 && G && !now; i++) {
      const { gl } = G; sized(); const s = setOff({ from: "home", to: "films" }, blank()); s.u = 0.4; const t = performance.now(); draw(s); const sign = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
      do await new Promise((go) => win.setTimeout(go, 1)); while (G && !now && !gl.isContextLost() && gl.clientWaitSync(sign, 0, 0) === gl.TIMEOUT_EXPIRED && performance.now() - t < 400);
      best = Math.min(best, performance.now() - t); if (G) { gl.deleteSync(sign); free(s); }
    }
    if (now || !G) return; canvas.width = canvas.height = 1; fine = clamp(Math.sqrt(10 / best), 0.75, 1); slow = fine < 1; canvas.dataset.ms = best.toFixed(1);
  }
  function step() {
    raf = 0; const s = now, t = performance.now(); if (!s) return; if (s.there) s.there++; // the real clock: the time a frame is given lags behind when the card is late
    const open = s.there > 2; // two frames after its canvas is up the new room has drawn
    s.n++;
    if (held !== null) { s.u = held; s.cover = open ? 0 : 1; draw(s); veil(s); raf = win.requestAnimationFrame(step); return; } // for the lab: one moment of it stands still
    const age = Math.max(0, t - s.t0); for (; s.done < age && s.u < 1; s.done += 2) { // two ms at a time up to now, however long the last picture took
      const go = open || s.u > REST + 0.01 || s.done - s.u * s.time > WAIT - SPEED; s.v += ((go ? 1 : clamp((REST - s.u) / 0.2)) - s.v) * (2 / (go ? SPEED : 24)); s.u += (s.v * 2) / s.time; if (!go) s.breath += 0.002 * soft(0.4, REST, s.u); s.cover = go ? Math.max(0, s.cover - 2 / 90) : 1;
    }
    if (s.u >= 1) { const gap = age / s.n; slow ||= gap > 22; fine = clamp(gap > 26 ? fine * 0.75 : gap < 20 ? fine * 1.15 : fine, 0.5, 1); end(); return; } draw(s); veil(s); // a card that shows too few pictures gets coarser ones the next time
    raf = win.requestAnimationFrame(step);
  }
  function end() { win.cancelAnimationFrame(raf); raf = 0; const s = now; now = null; if (!s) return; bare(s); if (G) free(s); canvas.width = canvas.height = 1; canvas.hidden = true; holder.classList.remove("folding", "sparing"); }
  function begin({ from, to, picture: give }) {
    if (!G || less() || win.document.visibilityState !== "visible" || G.gl.isContextLost()) { end(); return false; }
    if (now && now.u < 0.85) { now.there = 0; now.cover = 1; return true; } // he went on before it was over: it runs on, and behind it comes the other room
    end(); const src = give(); if (!src || src.width < 2) return false; sized(); now = setOff({ from, to }, picture(src));
    canvas.hidden = false; holder.append(canvas); holder.classList.add("folding"); holder.classList.toggle("sparing", slow); draw(now); raf = win.requestAnimationFrame(step); return true;
  }
  return (canvas.passage = { ready, begin, there() { if (now && !now.there) now.there = 1; }, end, get running() { return !!now; }, hold(u, seed) { held = u; if (now) { if (u === null) Object.assign(now, { t0: performance.now() - now.u * now.time, done: now.u * now.time }); else { now.u = u; if (seed) now.seed = seed; draw(now); veil(now); } } }, state: () => now, get slow() { return slow; }, set slow(v) { slow = v; } }); // on the canvas for the lab
}
