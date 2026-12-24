// The matter under the words. The page (links, buttons, names) is the truth; the world lays one canvas under it and never the other way round:
// no WebGL, less motion, a covered or hidden page = the same page with a still picture. The contract for a room's matter stands in README.md.
const WARM = { pc: 3, phone: 2 }; // so many places keep their matter; the one he left longest ago is freed
const SLOW = 19, STEP = 0.12, LEAST = 0.5; // ms a frame may take before pixels go; how many go; how few may stay

export function createWorld({ holder, device, less = () => matchMedia("(prefers-reduced-motion: reduce)").matches, phone = () => innerWidth < 700, win = window }) {
  const doc = win.document, stages = new Map(), hand = { x: -1e4, y: -1e4, down: 0, in: false, touch: false }, picture = holder.querySelector("img");
  let here = null, raf = 0, last = 0, T = 0, covered = false, cold = false, order = 0, beat = 0;
  picture.addEventListener("error", () => picture.removeAttribute("src")); if (picture.complete && !picture.naturalWidth) picture.removeAttribute("src");
  const dpr = () => Math.min(win.devicePixelRatio || 1, 2), size = () => [win.innerWidth, win.innerHeight];

  // ---- the still picture: what he saw last time, else the empty skin
  const stillKey = (name) => `still.${name}.${phone() ? "phone" : "pc"}`;
  const ground = () => `art/still-${phone() ? "phone" : "pc"}.webp`; // the wet skin with nothing behind it
  function showStill(name) { const kept = device?.get(stillKey(name)); picture.src = kept?.src || ground(); }
  function keepStill(st) { // called right after a frame was drawn, in the same task: the picture is still in the canvas
    if (st.kept || !st.keep || cold) return; st.kept = true;
    try { const k = Math.min(1, 900 / st.canvas.width), c = doc.createElement("canvas"); c.width = Math.round(st.canvas.width * k); c.height = Math.round(st.canvas.height * k);
      c.getContext("2d").drawImage(st.canvas, 0, 0, c.width, c.height); const src = c.toDataURL("image/webp", 0.7);
      if (src.length < 260e3) device?.set(stillKey(st.name), { src, w: win.innerWidth, h: win.innerHeight }); } catch { /* no room on the device */ }
  }

  // ---- one clock for all matter: only the place he is in, only while he sees it
  // Matter with frame(dt, t) is drawn by this clock. Matter with a loop of its own (go, stop) is only told when to go and when to stop.
  const resting = () => doc.visibilityState !== "visible" || covered || !here?.matter?.frame;
  const ask = () => { if (!raf && !resting()) raf = win.requestAnimationFrame(frame); };
  function frame(now) {
    raf = 0; if (resting()) { last = 0; return; }
    if (last && passage?.running && passage.slow && ++beat % 3) return ask(); // a slow card: while the fold runs the room behind it is drawn at every third picture
    const st = here, gap = last ? now - last : 16, dt = Math.min(0.05, gap / 1000); last = now; T += dt;
    if (less()) { st.matter.still(); keepStill(st); last = 0; return; }
    const goesOn = st.matter.frame(dt, T); st.since += dt; if (!passage?.running) govern(st, gap);
    if (st.since > 2.5) keepStill(st);
    if (goesOn !== false) ask(); else last = 0;
  }
  function govern(st, gap) { // slower than the best pace seen = fewer pixels
    if (st.skip > 0) { st.skip--; return; } st.pace.push(gap); if (st.pace.length < 45) return;
    const p = st.pace.sort((a, b) => a - b)[33]; st.pace = []; st.best = Math.min(st.best, Math.max(p, 8));
    if (p > Math.max(SLOW, st.best * 1.25) && st.q > LEAST) { st.q = Math.max(LEAST, st.q - STEP); st.matter.resize(...size(), dpr(), st.q); st.skip = 40; }
  }

  // the fold that carries him from one room to the next: the old room is a picture on it, the new one lives behind it
  let passage = null; const shotOf = (o) => { const m = o.matter; if (!m) return null; if (m.shot) return m.shot(); m.frame?.(0, T); return o.canvas; };
  async function ready() { try { passage ||= (await import("../matter/passage.js")).createPassage({ holder, less }); await passage.ready(); } catch (e) { console.error(e); passage = null; } }

  // the system took the graphics away (a phone does it to a page in the background): the words stand on the still, and the picture is built once more as soon as he looks. Three times a minute at most.
  let falls = []; function again(st, make, keep) {
    const now = Date.now(); falls = falls.filter((t) => now - t < 60e3); if (falls.push(now) > 3) return;
    const back = () => { if (here !== st) return; if (doc.visibilityState !== "visible") { doc.addEventListener("visibilitychange", back, { once: true }); return; } here = null; enter(st.name, make, { keep }); }; win.setTimeout(back, 500 * falls.length);
  }

  /** go to a place. keep: true = its last picture is kept for the next first paint, "skin" = the empty skin stands under it. make(stage) builds its matter once (may be a promise; null = it has none). The page never waits for it. */
  async function enter(name, make, { keep = false, from = null } = {}) {
    const old = here; let st = stages.get(name);
    if (!st) { const canvas = doc.createElement("canvas"); canvas.className = "matter"; canvas.setAttribute("aria-hidden", "true"); holder.append(canvas);
      st = { name, canvas, matter: null, job: null, q: phone() ? 0.8 : 1, pace: [], best: 1e9, skip: 60, since: 0, kept: false, keep: keep === true, hand, ask, phone, less, dead: false, settled: () => keepStill(st), get cold() { return cold; } }; stages.set(name, st);
      canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (st.dead) return; drop(st); if (here !== st) return; holder.classList.add("bare"); again(st, make, keep); }); }
    const folds = !!(old && old !== st && make && !covered && passage?.begin({ from: old.name, to: name, picture: () => shotOf(old) })); if (old !== st && !folds) passage?.end();
    here = st; st.used = ++order; st.since = 0; last = 0;
    if (st.keep) showStill(name); else if (keep) picture.src = ground(); else picture.removeAttribute("src"); // a room never stands on another room's picture; one with a still of its own shows it itself
    if (from) holder.style.setProperty("--at", `${Math.round(from.x)}px ${Math.round(from.y)}px`); else holder.style.removeProperty("--at");
    if (old && old !== st) { old.canvas.classList.remove("here"); const m = old.matter; if (folds) { m?.leave?.(name); m?.stop?.(); } else Promise.resolve(m?.leave?.(name)).then(() => { if (here !== old) m?.stop?.(); else m?.go?.(); }); }
    holder.classList.toggle("bare", !st.matter && !make);
    if (!st.matter && make) {
      st.job ||= Promise.resolve().then(() => make(st)).catch((e) => { console.error(e); return null; });
      const m = await st.job; if (st.dead) { m?.free?.(); return null; } st.matter = m;
      if (!m) { if (here === st) { holder.classList.add("bare"); passage?.there(); } return null; }
      m.resize?.(...size(), dpr(), st.q); m.cold?.(cold);
    }
    if (here !== st) return st.matter; // he went on while it was built: it stays warm
    if (st.matter) { holder.classList.remove("bare"); st.matter.enter?.(old?.name || ""); if (covered) st.matter.stop?.(); if (less()) st.matter.still?.(); st.canvas.classList.add("here"); passage?.there(); ask(); }
    for (const s of [...stages.values()].filter((x) => x !== here).sort((a, b) => b.used - a.used).slice((phone() ? WARM.phone : WARM.pc) - 1)) drop(s);
    return st.matter;
  }
  function drop(st) { st.dead = true; stages.delete(st.name); try { st.matter?.free?.(); st.canvas.getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext(); } catch { /* gone already */ } st.matter = null; st.canvas.remove(); }

  win.addEventListener("pointermove", (e) => { hand.x = e.clientX; hand.y = e.clientY; hand.in = true; hand.touch = e.pointerType !== "mouse"; ask(); }, { passive: true });
  win.addEventListener("pointerdown", (e) => { hand.x = e.clientX; hand.y = e.clientY; hand.in = true; hand.down = 1; hand.touch = e.pointerType !== "mouse"; ask(); }, { passive: true });
  for (const n of ["pointerup", "pointercancel"]) win.addEventListener(n, () => { hand.down = 0; if (hand.touch) hand.in = false; ask(); }, { passive: true });
  doc.documentElement.addEventListener("pointerleave", () => { hand.in = false; ask(); });
  doc.addEventListener("visibilitychange", ask);
  let wait = 0; win.addEventListener("resize", () => { win.clearTimeout(wait); wait = win.setTimeout(() => { for (const st of stages.values()) if (st.matter) { st.kept = false; st.matter.resize?.(...size(), dpr(), st.q); } ask(); }, 80); });

  return { enter, ask, hand, showStill, less, phone,
    ready, get here() { return here?.name || ""; }, matter: (name) => stages.get(name)?.matter || null,
    /** something lies over everything (an app inside the launcher): stop drawing */
    cover(on) { if (covered === on) return; covered = on; const m = here?.matter; if (on) { passage?.end(); m?.stop?.(); } else { m?.go?.(); ask(); } },
    keepStill: (name) => { const st = stages.get(name); if (st) keepStill(st); },
    /** the PC is off: no pulse, no glow, frost */
    cold(on) { cold = on; doc.documentElement.classList.toggle("cold", on); for (const st of stages.values()) st.matter?.cold?.(on); ask(); } };
}
