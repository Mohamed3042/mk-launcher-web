// The room of one thing: the same skin, one relief large under it. Words stand beside it (PC: left 40 %) or below (phone: lower half), they are the launcher's.
//   const room = await mountThing({ canvas, base, id, state, away, less });   room.set({ id, state, away })
// state as in the home: "up" burns, "starting" beats, "down" sleeps, "fallen" is caved in with a red thread, null is unknown. Its own loop, no frame when idle or hidden.
import { BURNS, WARM, beat } from "./main.js";
import { createSkin, tube, pacer, FLOATS, EMBER } from "./skin.js";
import { THINGS, SPARE, LIGHT } from "./things.js";
import { key } from "./home.js";
import { water } from "./water.js";

const PLACE = { pc: [0.715, 0.46, 0.30, 0.46], phone: [0.5, 0.25, 0.47, 0.235] }; // middle as shares of the window; half size as shares of its width and height, the smaller one counts
const PUSH = { up: 0.60, starting: 0.42, down: 0.30, fallen: -0.5, none: 0.2 }, CRISP = { up: 1, starting: 1, down: 0.8, fallen: 0.8, none: 0.25 };
const IDLE = 25; // s until the skin holds still
const near = (dt, rate) => 1 - Math.exp(-dt * rate);

export async function mountThing({ canvas, base = "", id, state = "down", away = false, less = matchMedia("(prefers-reduced-motion: reduce)").matches }) {
  const off = new AbortController(), sig = { signal: off.signal, passive: true }, names = await (await fetch(base + "relief/things.json")).json(), small = innerWidth < 700, size = small ? 256 : 512;
  const buf = new Float32Array(FLOATS), fing = new Float32Array(8), eye = [0, 0], hand = { x: 0, y: 0, in: false, down: 0, depth: 0 }, now = { push: 0, speed: 0, lit: 0, crisp: 0, red: 0, on: 1, out: 0 };
  let skin = null, free = 0, W = 1, H = 1, S = 1, phone = small, x = 0, y = 0, r = 100, T = 0, life = 1, quiet = 0, since = 0, last = 0, spared = 0, raf = 0, going = 0, halted = false, want = 1, q = small ? 0.8 : 1, relief = "", own = WARM, seed = 0;
  const dpr = () => Math.min(devicePixelRatio || 1, 2), burns = () => BURNS[relief] || [0, 0, 20];
  const who = (i) => { const k = key(i), t = THINGS[k] || [SPARE[parseInt(k, 36) % SPARE.length], "bone"]; [relief, own] = [t[0], LIGHT[t[1]]]; seed = (parseInt(k, 36) % 628) / 100; };
  function aim(dt) {
    const breath = Math.sin(T * 1.05 + seed) * life, st = state in PUSH ? state : "none"; let push = PUSH[st], lit = 0, flash = 0;
    if (st === "up" && !away) { push *= 1 + 0.03 * breath; lit = 1 + 0.3 * breath; }
    if (st === "starting") { const s = T - since, up = Math.min(1, s / 4.2), b = beat(s); push = 0.3 + 0.3 * up * up + b * 0.2; lit = 0.02 + up * 0.35 + b * (0.35 + up * 0.5); flash = b * 0.5; }
    push = Math.max(st === "fallen" ? -9 : 0, push) * r * want; lit *= want; const crisp = CRISP[st] * want, red = (st === "fallen" ? 0.8 + 0.2 * Math.sin(T * 1.7) * life : 0) * want;
    if (dt > 0) { const h = dt / 3; for (let k = 0; k < 3; k++) { now.speed += ((push - now.push) * 160 - now.speed * 20) * h; now.push += now.speed * h; } now.lit += (lit - now.lit) * near(dt, st === "starting" ? 30 : 5); now.crisp += (crisp - now.crisp) * near(dt, 5); now.red += (red - now.red) * near(dt, 5); now.on += ((away ? EMBER : 1) - now.on) * near(dt, 1.5); }
    else Object.assign(now, { push, speed: 0, lit, crisp, red, on: away ? EMBER : 1 });
    buf.set([x, y, r, 0, now.push, names.indexOf(relief), now.crisp, now.lit, ...(st === "up" ? WARM : own), seed, st === "none" ? 1 : 0.1, st === "up" ? 0.45 : 0, now.red, 2 + Math.min(flash, 0.99), ...burns(), 0, 0, 0, 0, 0]); skin.things(buf, 1);
  }
  const lamp = () => { const l = tube(W, H, S, phone, eye[0], eye[1], Math.sin(T * 0.31) * 6 * life); return phone ? l : { ...l, a: [l.a[0] - W * 0.02, l.a[1] - H * 0.1], b: [l.b[0] - W * 0.02, l.b[1] - H * 0.1] }; }; // beside words it hangs higher: its light ends over the name
  const paint = () => skin.draw({ view: [0, 0], eye, lamp: { ...lamp(), on: now.on }, t: T, fine: phone ? 1.6 : 1 / S, size: phone ? 0.6 : S });
  function place() {
    W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight; phone = W < 700; S = phone ? W / 390 : Math.min(1.6, Math.max(0.44, Math.min(W / 1707, H / 987))); const p = PLACE[phone ? "phone" : "pc"]; x = W * p[0]; y = H * p[1]; r = Math.min(W * p[2], H * p[3]); if (phone && free) { r = Math.min(r, free * 0.52); y = Math.min(y, free - r * 0.96); } // it hangs above its name, whatever the length of that
    if (!skin) return; const pad = 60; skin.setWorld(-pad, -pad, W + 2 * pad, H + 2 * pad, phone ? 2 : 3); const wet = water({ x: -pad, y: -pad, w: W + 2 * pad, h: H + 2 * pad }, [{ x, y, r, over: true }], { runs: phone ? 1.5 : 1, floor: phone ? free || H * 0.4 : Infinity }); skin.drops(wet.drops, wet.nd); skin.runs(wet.runs, wet.nr); skin.pads(buf, 0);
    skin.resize(W, H, dpr(), q); aim(0); skin.membrane(0, 0, fing, 1200); paint(); if (!less) now.push *= 0.7; stir();
  }
  function still() { if (!skin) return; life = 0; aim(0); skin.membrane(T, 0, fing, 700); paint(); }
  const pace = pacer((v) => { q = v; skin?.resize(W, H, dpr(), q); }, q);
  function frame(ms) {
    raf = 0; if (document.hidden || halted || !skin) { last = 0; return; } const fold = canvas.parentNode.classList; if (last && fold.contains("sparing") && ++spared % 3) return ask(); if (less) { T = 1; still(); last = 0; return; } const gap = last ? ms - last : 16, dt = Math.min(0.05, gap / 1000); last = ms; T += dt; quiet += dt;
    const busy = quiet < IDLE || state === "starting"; life += ((busy ? 1 : 0) - life) * near(dt, 1.6); const nx = hand.in ? (hand.x / W) * 2 - 1 : 0, ny = hand.in ? (hand.y / H) * 2 - 1 : 0; eye[0] += (nx * 200 - eye[0]) * near(dt, 4); eye[1] += (ny * 110 - eye[1]) * near(dt, 4);
    hand.depth += ((hand.down ? 34 : hand.in && !phone ? 6 : 0) - hand.depth) * near(dt, 12); fing.set([hand.x, hand.y, hand.down ? 120 : 240, hand.depth > 0.3 ? hand.depth : 0]); aim(dt); skin.membrane(T, dt, fing); paint(); if (!fold.contains("folding")) pace(gap); if (busy || life > 0.01) ask(); else last = 0;
  }
  const ask = () => { if (!raf && skin && !halted && !document.hidden) raf = requestAnimationFrame(frame); }, stir = () => { quiet = 0; ask(); };
  const touch = (e, down) => { const b = canvas.getBoundingClientRect(); hand.x = e.clientX - b.left; hand.y = e.clientY - b.top; if (down != null) hand.down = down; hand.in = e.pointerType === "mouse" || !!hand.down; stir(); };
  addEventListener("pointermove", (e) => touch(e), sig); addEventListener("pointerdown", (e) => touch(e, 1), sig); addEventListener("pointerup", (e) => touch(e, 0), sig); addEventListener("pointercancel", (e) => touch(e, 0), sig); addEventListener("resize", place, sig); document.addEventListener("visibilitychange", stir, sig);
  const bring = async () => { const made = createSkin(canvas); if (!made) return; await made.relief(`${base}relief/things-${size}.webp`, 8, names.length, size); if (off.signal.aborted) return made.free(); skin = made; place(); }; // no picture is drawn before the reliefs are there: a touch may come earlier
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); skin = null; }, { signal: off.signal }); canvas.addEventListener("webglcontextrestored", bring, { signal: off.signal });
  who(id); await bring(); if (!skin) { off.abort(); return null; } // no WebGL: the empty skin stands there
  return {
    set(next) { if (next.id && next.id !== id) { id = next.id; who(id); now.push *= 0.2; now.crisp = now.lit = 0; } if ("state" in next && next.state !== state) { if (next.state === "starting") since = T; state = next.state; } if ("away" in next) away = !!next.away; if ("free" in next && Math.abs(next.free - free) > 2) { free = next.free; place(); } if (less) still(); else stir(); },
    enter() { clearTimeout(going); halted = false; want = 1; stir(); }, leave() { want = 0; stir(); return new Promise((done) => { clearTimeout(going); going = setTimeout(() => { halted = true; done(); }, less ? 0 : 260); }); }, still, stop() { halted = true; cancelAnimationFrame(raf); raf = 0; last = 0; }, go() { halted = false; stir(); },
    shot() { if (skin) paint(); return canvas; }, where: () => ({ x, y, r, light: own, relief }), free() { halted = true; cancelAnimationFrame(raf); off.abort(); skin?.free(); },
  };
}
