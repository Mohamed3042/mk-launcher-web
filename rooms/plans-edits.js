// What he changes in a plan: it shows at once, goes to the PC in small groups (each is a commit there), and when it fails the PC's own copy stands again with the reason. No page in here.
import * as R from "../plans-rules.js";

const WAIT = 650, MOST = 20;
/** edits({ send(id, ops) -> answer, away(id, ops), get() -> the PC's data, put(data), changed(), failed(words), t, clock }) */
export function edits({ send, away, get, put, changed, failed, t, today = () => new Date().toLocaleDateString("en-CA"), clock = { set: (f, ms) => setTimeout(f, ms), del: (x) => clearTimeout(x) } }) {
  let shown = null, plan = "", ops = [], flying = null, timer = 0, state = "";
  const why = (e) => (e instanceof R.EditError ? t(e.key) : e?.message || String(e)), entry = (d, id) => (d?.plans || []).find((p) => p.id === id);
  function lay(data, id, list) { const e = entry(data, id); if (!e?.plan) throw new R.EditError("errGone", 409); const did = R.applyOps(e.plan, list, today()); e.derived = R.derive(e.plan, e.derived); return did; }
  const later = (ms) => { clock.del(timer); timer = clock.set(flush, ms); };
  function lost(e) { shown = null; ops = []; flying = null; clock.del(timer); state = "bad"; failed(why(e)); changed(); }
  async function flush() {
    clock.del(timer); if (!ops.length || flying) return; const id = plan, now = flying = ops.splice(0, MOST);
    try { const r = await send(id, now); if (flying !== now) return; flying = null; if (r?.plans) put(r.plans);
      if (ops.length) { shown = structuredClone(get()); lay(shown, id, ops); later(250); } else { shown = null; state = "good"; } changed();
    } catch (e) { if (flying === now || !flying) lost(e); }
  }
  return {
    data: () => shown || get(), busy: () => !!(shown || flying), state: () => (shown || flying ? "busy" : state), quiet() { state = ""; },
    /** one or more changes that belong together. false: not possible, and he was told why */
    do(id, ...list) {
      if (plan && plan !== id && (ops.length || flying)) { failed(t("oneAtATime")); return false; }
      const next = structuredClone(shown || get()); let did; try { did = lay(next, id, list); } catch (e) { failed(why(e)); return false; }
      if (!did) return true; shown = next; plan = id; ops.push(...list); state = "busy"; later(WAIT); changed(); return true;
    },
    /** the page goes away: what still waits is sent so that it survives */
    leave() { clock.del(timer); while (ops.length) away(plan, ops.splice(0, MOST)); },
    /** the same page comes back (the browser had kept it) and has heard the PC again: what went out on the way is not "being saved" any more */
    back() { if (!shown || flying || ops.length) return; shown = null; state = ""; changed(); },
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
