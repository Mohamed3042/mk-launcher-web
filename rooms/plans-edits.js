// What he changes in a plan: it shows at once and goes to the PC in small groups (each is a commit there). When the PC says no, its own copy stands again with the reason. When nobody answered,
// everything stays on the screen (and on this device) and goes out again; what the PC had saved all the same is taken out first, so nothing is done twice. No page in here.
import * as R from "../plans-rules.js";

const WAIT = 650, MOST = 20, AGAIN = 20e3, OLD = 600e3;
/** edits({ send(id, ops) -> answer, away(id, ops), load() -> true when get() is what the PC has now, keep { get, set } on this device, get() -> the PC's data, put(data), changed(), failed(words, true when it goes out again by itself), t, clock }) */
export function edits({ send, away, get, put, changed, failed, t, load = async () => false, keep = { get: () => null, set() {} }, today = () => new Date().toLocaleDateString("en-CA"), clock = { set: (f, ms) => setTimeout(f, ms), del: (x) => clearTimeout(x) } }) {
  let shown = null, plan = "", ops = [], flying = null, timer = 0, state = "", unsure = 0, twice = false, asking = false, left = false, said = false, from = null; // unsure: so many of the first ones may be saved already
  const why = (e) => (e instanceof R.EditError ? t(e.key) : e?.message || String(e)), entry = (d, id) => (d?.plans || []).find((p) => p.id === id);
  function lay(data, id, list) { const e = entry(data, id); if (!e?.plan) throw new R.EditError("errGone", 409); const did = R.applyOps(e.plan, list, today()); e.derived = R.derive(e.plan, e.derived); return did; }
  const tick = (op) => op.do === "step-done" || op.do === "part-done";
  /** lay these on a copy from the PC, one by one. open: what was not there yet (what does nothing any more has arrived; so has a requirement that stands there under a name he gave it later). no: why one cannot be done any more, though he did not take it away himself */
  function missing(data, id, list) {
    const e = entry(data, id), open = []; let no = null;
    list.forEach((op, i) => {
      const p = R.findPart(e.plan, op.part || op.id)?.part, has = (n) => !!p?.steps?.some((s) => s.text === n), after = list.slice(i + 1).filter((o) => o.part && o.part === op.part), step = op.do.startsWith("step-"); let last = R.cleanText(op.to ?? op.text), there = step && has(last), away = false;
      for (const o of after) if (o.do === "part-remove" || (step && o.do === "step-remove" && o.text === last)) { away = true; break; } else if (step && o.do === "step-edit" && o.text === last) { last = R.cleanText(o.to); there ||= has(last); }
      if (there && (op.do === "step-add" || (op.do === "step-edit" && after.some((o) => (o.do === "step-add" || o.do === "step-edit") && R.cleanText(o.to) === op.text)))) return; // the old name stands there only because he used it again
      try { if (lay(data, id, [op])) open.push(op); } catch (x) { if (!there && !away && !op.do.endsWith("-remove") && !(op.do === "part-add" && p)) no ||= x; }
    });
    return { open, no };
  }
  const later = (ms) => { clock.del(timer); timer = clock.set(flush, ms); };
  function end(how) { shown = null; ops = []; flying = null; unsure = 0; twice = said = false; from = null; clock.del(timer); state = how; if (keep.get()) keep.set(null); }
  function lost(e) { end("bad"); failed(why(e)); changed(); }
  const store = () => keep.set({ plan, ops, sig: from ? from.sig : entry(get(), plan)?.sig, at: from?.at || Date.now() }); // sig: how the plan stood when he did it
  function wait() { state = "waiting"; store(); clock.del(timer); timer = clock.set(again, AGAIN); }
  async function flush() {
    clock.del(timer); if (!ops.length || flying) return; if (unsure) return again(); const id = plan, now = flying = ops.splice(0, MOST);
    try { const r = await send(id, now); if (flying !== now) return; flying = null; twice = said = false; if (r?.plans) put(r.plans);
      if (ops.length) { shown = structuredClone(get()); lay(shown, id, ops); later(250); } else end("good"); changed();
    } catch (e) {
      if (flying !== now && !(e instanceof R.EditError)) return; const nobody = e?.code === "offline"; if (!nobody && !(twice && e?.status === 409)) { lost(e); return; }
      ops = [...now, ...ops]; flying = null; unsure = now.length; if (!nobody) { twice = false; return again(); } // the first try was only slow and has arrived in the meantime
      wait(); if (!said) { said = true; failed(why(e), true); } changed();
    }
  }
  /** what may be saved already is laid on the PC's own copy, and only what is missing there goes out */
  async function again() {
    clock.del(timer); if (!ops.length || flying || asking) return; asking = true; const fresh = await load(); asking = false; if (!ops.length || flying || left) return; if (!fresh) { wait(); return; }
    let next = structuredClone(get()); if (!entry(next, plan)?.plan) { lost(new R.EditError("errGone", 409)); return; }
    const old = from && entry(next, plan).sig !== from.sig && Date.now() - from.at > OLD ? ops.slice(0, unsure).filter(tick) : []; let { open, no } = missing(next, plan, ops), words = no ? why(no) : ""; from = null;
    const parts = () => JSON.stringify(entry(next, plan).plan.layers), all = parts();
    if (open.some((op) => old.includes(op))) { next = structuredClone(get()); open = missing(next, plan, open.filter((op) => !old.includes(op))).open; if (parts() !== all) words = `${words} ${t("oldTicks")}`.trim(); } // long ago, and the plan went on since then: an old tick never comes back over a newer one
    ops = open; unsure = 0; twice = true; if (words) failed(words); if (!ops.length) { end(words ? "bad" : "good"); changed(); return; } shown = next; state = "busy"; store(); changed(); await flush();
  }
  return {
    data: () => shown || get(), busy: () => !!(shown || flying), state: () => (state === "waiting" ? state : shown || flying ? "busy" : state), quiet() { state = ""; },
    /** one or more changes that belong together. false: not possible, and he was told why */
    do(id, ...list) {
      if (plan && plan !== id && (ops.length || flying)) { failed(t("oneAtATime")); return false; }
      const next = structuredClone(shown || get()); let did; try { did = lay(next, id, list); } catch (e) { failed(why(e)); return false; }
      if (!did) return true; shown = next; plan = id; ops.push(...list); if (state === "waiting") wait(); else { state = "busy"; later(WAIT); } changed(); return true;
    },
    again,
    /** the page goes away: what still waits is sent so that it survives; whether it arrived is looked at when he comes back, here or on a new page */
    leave() { clock.del(timer); if (flying) { ops = [...flying, ...ops]; unsure = flying.length; flying = null; } if (!ops.length) return; store(); for (let i = unsure; i < ops.length; i += MOST) away(plan, ops.slice(i, i + MOST)); unsure = ops.length; left = true; },
    /** the same page comes back (the browser had kept it) */
    async back() { if (!left) return; left = false; await again(); },
    /** a new page: is there something the last one could not see arrive? */
    async wake() {
      const was = keep.get(); if (!was || shown || flying || ops.length) return; if (!was.plan || !Array.isArray(was.ops) || !was.ops.length) { keep.set(null); return; }
      plan = was.plan; ops = was.ops; unsure = ops.length; from = { sig: was.sig, at: was.at || 0 }; if (entry(get(), plan)?.plan) { shown = structuredClone(get()); missing(shown, plan, ops); } changed(); await again();
    },
  };
}

/** what waits for his hand, the next one first marked: [{ part, title, ask, layer, stop, next }] (the seals he can break) */
export function stuck(entry) {
  const list = (entry?.derived?.needs_you || []).map((n) => ({ ...n })), next = nextNow(entry); if (!next) return list;
  const hit = list.find((n) => n.part && n.part === next.part), p = !hit && next.part ? R.findPart(entry.plan, next.part) : null;
  if (hit) hit.next = true; else if (p && p.part.status !== "live") list.unshift({ part: p.part.id, title: p.part.title, ask: next.note || "", layer: p.layer.name, stop: p.part.stop ?? null, who: p.part.who, next: true }); else if (list.length) list[0].next = true;
  return list;
}
/** every seal on the flask: first what is done of his, then what waits, the next one first. [{ id, done }]. broken: what he broke just now, it stays where it was */
export function seals(entry, waits = stuck(entry), broken = []) {
  const open = waits.map((x) => x.part).filter(Boolean), had = new Set(open), all = (entry?.plan?.layers || []).flatMap((l) => l.parts || []); return [...all.filter((p) => p.status === "live" && !had.has(p.id) && (p.who !== "me" || broken.includes(p.id))).map((p) => ({ id: p.id, done: true })), ...open.map((id) => ({ id, done: false }))];
}
/** the plan's next step; a step whose part is done already is not the next one any more */
export function nextNow(entry) {
  const n = R.nextOf(entry); if (!n) return null; if (!n.part || R.findPart(entry.plan, n.part)?.part.status !== "live") return n;
  const w = entry.derived?.needs_you?.[0]; return w ? { text: w.title, note: w.ask, part: w.part, from: "needs" } : null;
}
/** his share: what is or was in his hands. { done, total, full 0..1 (requirements ticked count in part) } */
export function share(entry) {
  const parts = (entry?.plan?.layers || []).flatMap((l) => l.parts || []), his = parts.filter((p) => p.status === "needs-you" || (p.status === "live" && p.who !== "me")), done = his.filter((p) => p.status === "live").length;
  const some = his.reduce((a, p) => { const s = R.steps(p); return a + (p.status === "live" ? 1 : s.total ? s.done / s.total : 0); }, 0); return { done, total: his.length, full: his.length ? some / his.length : parts.length ? 1 : 0 };
}
/** a part broken loose, and the way back to exactly what it was */
export function doneOps(part) { return { go: [{ do: "part-done", part: part.id, done: true }], back: [{ do: "part-done", part: part.id, done: false }, ...R.steps(part).list.map((s, i) => ({ do: "step-done", part: part.id, i, text: s.text, done: false, was: s.done })).filter((o) => !o.was).map(({ was, ...o }) => o)] }; }
