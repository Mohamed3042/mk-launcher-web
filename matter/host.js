// Puts a room's matter (an act) on the shared stage and gives the world what it asks for (body/README.md, "The matter").
// act: { load(S) (may wait), frame(S, t, dt) -> false when nothing moves any more, and if it wants: enter(S, from), leave(S, to), hand(S, e), size(S), still(S), cold(S, on), free(S) }
// e: { type: "down" "move" "up" "wheel", x, y (0..1 of the window), dx, dy, v (windows a second), event }. hand() gives back true when it used it.
// S.hand holds the same all the time; S.ask() wakes the clock; S.less = less motion; S.cold 0..1 = the PC is off.
import { createStage } from "./stage.js";

export async function mount(stage, act, { el = null, room = null } = {}) {
  const S = createStage(stage.canvas, { calm: stage.less() }); if (!S) return null;
  Object.assign(S, { room, ask: () => stage.ask(), phone: stage.phone, get less() { return stage.less(); } });
  S.size(innerWidth, innerHeight, Math.min(devicePixelRatio || 1, 2), stage.phone() ? 0.8 : 1);
  await act.load(S);
  const H = S.hand, off = []; let last = null, id = null, coldTo = 0, dead = false;
  const on = (t, n, fn, o) => { t.addEventListener(n, fn, o); off.push(() => t.removeEventListener(n, fn, o)); };
  const at = (e) => { const x = e.clientX / innerWidth, y = e.clientY / innerHeight; H.dx = last ? x - last[0] : 0; H.dy = last ? y - last[1] : 0; if (last) H.v = Math.hypot(H.dx, H.dy) / Math.max(0.004, (e.timeStamp - last[2]) / 1000); last = [x, y, e.timeStamp]; H.x = x; H.y = y; H.still = 0; H.in = true; H.touch = e.pointerType !== "mouse"; };
  const tell = (type, e) => { const used = act.hand?.(S, { type, x: H.x, y: H.y, dx: H.dx, dy: H.dy, v: H.v, event: e }); stage.ask(); return used; };
  if (el) { // what is a link, a button, a field or a list keeps its own touch
    for (const n of ["pointerdown", "keydown"]) on(el, n, () => { H.still = 0; stage.ask(); }, { capture: true }); // also a word he presses is a hand
    on(el, "pointerdown", (e) => { if (e.button || id !== null || e.target.closest("a, button, input, select, textarea, summary, [data-own]")) return; id = e.pointerId; last = null; at(e); H.down = true; H.held = 0; try { el.setPointerCapture(id); } catch { /* gone */ } tell("down", e); });
    on(el, "pointermove", (e) => { if (id !== null && e.pointerId !== id) return; at(e); tell("move", e); });
    for (const n of ["pointerup", "pointercancel"]) on(el, n, (e) => { if (e.pointerId !== id) return; id = null; H.down = false; tell(n === "pointerup" ? "up" : "cancel", e); });
    on(el, "wheel", (e) => { H.still = 0; if (!e.target.closest("[data-own]") && tell("wheel", e)) e.preventDefault(); }, { passive: false });
  }
  const step = (dt) => { S.dt = dt; S.time += dt; S.cold += (coldTo - S.cold) * Math.min(1, dt * 1.6); if (H.down) H.held += dt; H.still += dt; const goesOn = act.frame(S, S.time, dt); H.v *= Math.exp(-dt * 8); H.dx = H.dy = 0; return goesOn; };
  return {
    S, act,
    frame(dt) { const goesOn = step(dt); S.finish(); return goesOn === false && Math.abs(coldTo - S.cold) < 0.01 ? false : true; },
    resize(w, h, dpr, q) { if (S.size(w, h, dpr, q)) { act.size?.(S); stage.ask(); } },
    enter: (from) => act.enter?.(S, from), leave: (to) => act.leave?.(S, to), stop: () => act.stop?.(S), go: () => { act.go?.(S); stage.ask(); },
    still() { S.cold = coldTo; if (act.still) act.still(S); else for (let i = 0; i < 90; i++) step(1 / 60); S.finish(); },
    cold(on_) { coldTo = on_ ? 1 : 0; act.cold?.(S, on_); stage.ask(); },
    free() { if (dead) return; dead = true; off.forEach((f) => f()); act.free?.(S); },
  };
}
