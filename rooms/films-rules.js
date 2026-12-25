// The rules of the room Films, without the page: what stands under a film, what a run on the PC says, which cut wins. Which films belong together, the order and what the site shows are in ../cinema-rules.js.
import * as R from "../cinema-rules.js";
import { count, plain } from "../body/words.js";

export const SORTS = [["best", "Best"], ["new", "Newest"]], SEEK = 5;
/** the films he blinks through: sorted, of one product, with all the words he typed */
export function lineUp(choices, { sort = "best", product = "all", text = "" } = {}) { const w = plain(text).split(/\s+/).filter(Boolean); return R.sortChoices(R.filterChoices(choices, product), sort).filter((c) => { const all = plain([...c.members.map((m) => m.title), c.product, c.langs].join(" ")); return w.every((x) => all.includes(x)); }); }
/** where he stands when he comes: the film he asked for, the last one, the one on his site, the first */
export function startAt(list, choices, data, { id = "", last = "" } = {}) { const has = (x) => (x ? (c) => c.members.some((m) => m.id === x) : () => false), site = R.leadInfo("en", data)?.id; return choices.find(has(id)) || list.find(has(last)) || list.find(has(site)) || list[0] || null; }
export const languageOf = (c, id) => (c.ar?.id === id && c.en ? "ar" : c.en ? "en" : "ar");
/** "" or where his site shows it */
export function onSite(c, data) { const on = ["en", "ar"].filter((l) => c.members.some((m) => m.id === R.leadInfo(l, data)?.id)); return on.length === 2 || on.length && !(c.en && c.ar) ? "On your site now" : on.length ? `On your site now, in ${on[0] === "ar" ? "Arabic" : "English"}` : ""; }
export function factsOf(c, film = c.main) { return [R.clock(film.seconds), c.product, c.en && c.ar ? "English and Arabic" : c.ar ? "Arabic" : "", film.cuts?.ranked ? `Best cut ${film.cuts.best} of 100` : "No cuts found yet"].filter(Boolean); }
export const top = (cuts) => [...(cuts || [])].sort((a, b) => b.score - a.score || a.start - b.start)[0] || null;
/** what the skin gets: the film and the piece of it that plays while nobody holds the lid. Without cuts a few seconds from the first third */
export function pieceOf(film, info, cut = null, { bare = false } = {}) { const c = cut || top(info?.cuts), a = Math.round((film.seconds || 0) * 0.3); return { id: film.id, poster: film.poster || "", video: bare ? "" : info?.video ?? `/api/cinema/video?id=${encodeURIComponent(film.id)}`, start: c ? c.start : a, end: c ? c.end : film.seconds ? Math.min(film.seconds, a + 8) : 0 }; }

// ---------- which one looks better: two cuts, one stays ----------
/** the ticked cut he is least sure of against the best one that is not ticked, and so on */
export function pairs(cuts, sel) { const on = cuts.filter((c) => sel.includes(c.id)).sort((a, b) => a.score - b.score), off = cuts.filter((c) => !sel.includes(c.id)).sort((a, b) => b.score - a.score), n = Math.min(on.length, off.length); return on.slice(0, n).map((c, i) => [c.id, off[i].id]); }
export function settle(sel, stays, goes, max = R.MAX_CUTS) { const next = sel.filter((x) => x !== goes && x !== stays); return next.length < max ? [...next, stays] : next; }

// ---------- a run on the PC: finding cuts, or putting a film on the site ----------
/** "" when there is nothing to say. { text, state: "runs" | "done" | "bad", steps } */
export function jobOf(j, { seen = 0, gone = 0 } = {}) {
  if (!j?.kind || !j.running && (j.started !== seen || j.started === gone)) return null;
  const what = j.kind === "rank" ? (j.film === "all" ? "Finding the best cuts of all films" : `Finding the best cuts of ${R.publicName(j.title || "this film")}`) : `Putting ${R.publicName(j.title || "it")} on your site`;
  if (j.running) return { state: "runs", text: what, now: j.label || "", steps: R.stepRows(j) };
  return j.ok ? { state: "done", text: j.kind === "rank" ? "The best cuts are found." : `${R.publicName(j.title || "It")} is on your site.`, now: j.note || "", steps: [] } : { state: "bad", text: j.kind === "rank" ? (j.found && j.film === "all" ? `The best cuts of ${j.found} of ${j.n} films are found.` : "The cuts were not found.") : "It did not reach your site.", now: j.error || "It stopped. Try again.", steps: R.stepRows(j) };
}
/** what goes to the site: for every language its film, the cuts in film order, their names, the public name and line */
export function pickOf(c, own) { const lead = R.leadFor(c), cuts = {}, labels = {}, copy = {}, ids = []; for (const id of new Set(Object.values(lead))) { const o = own(id); if (!o?.info?.ranked) continue; cuts[id] = R.inFilmOrder(o.sel, o.info.cuts); labels[id] = o.labels; copy[id] = o.copy; ids.push(id); } return { lead, cuts, labels, copy: R.copyBody(ids, copy) }; }
/** why it cannot go to the site yet ("" when it can) */
export function whyNot(c, id, own, { publish = true, busy = false } = {}) { const lead = R.leadFor(c), ids = [...new Set(Object.values(lead))]; if (ids.some((x) => !own(x))) return "Looking at the film."; if (!own(id)?.info?.ranked) return "Find its best cuts first."; if (ids.some((x) => !own(x).info?.ranked)) return `Find the cuts of the ${id === lead.en ? "Arabic" : "English"} one first.`; return R.featureBlock(lead, (x) => own(x)?.sel || [], id) || (busy ? "Your PC is busy with a film." : publish ? "" : "Your film library cannot do that yet."); }
/** the name and the line for the site: what he typed comes before what the PC kept */
export const copyOf = (info, typed) => ({ name: info?.copy?.name || "", line: info?.copy?.line || "", ...typed });
/** a ranking is over: only the film it looked at has other cuts now. What he chose for the others stays */
export const rankedAnew = (own, film) => { for (const id of [...own.keys()]) if (film === "all" || film === id) own.delete(id); };
export const rename = (labels, cut, text) => { const t = String(text).replace(/\s+/g, " ").trim().slice(0, 60), next = { ...labels }; if (!t || t === (cut.label || "Cut")) delete next[cut.id]; else next[cut.id] = t; return next; };

/** as a list: every film one row */
export const rowsOf = (list, data) => list.map((c) => ({ id: c.id, name: R.publicName(c.title), note: [c.product, c.en && c.ar ? "English and Arabic" : c.ar ? "Arabic" : "", onSite(c, data)].filter(Boolean).join(", "), end: [c.best == null ? "" : `${c.best}`, R.clock(c.seconds)].filter(Boolean).join(", ") }));
/** what one language of his site shows */
export function siteOf(lang, data, backup = false) { const x = R.leadInfo(lang, data); if (!x) return null; const film = x.film, picked = x.pending && !backup ? (data.films || []).find((f) => f.id === x.picked) : null; return { lang: lang === "en" ? "English" : "Arabic", name: x.name, id: film?.id || "", facts: [film ? R.clock(film.seconds) : "Built into the site, no film", x.item?.chapters ? count(x.item.chapters, "chapter") : "", x.item?.cuts?.length ? count(x.item.cuts.length, "cut") : ""].filter(Boolean), next: x.pending && !backup ? `You chose ${picked ? R.publicName(picked.title) : "another one"}. The site still shows this.` : "" }; }

// ---------- what he chose and has not sent yet, kept on this device: a press on another room takes nothing away ----------
const told = (info) => [JSON.stringify([(info?.cuts || []).map((c) => c.id), info?.selected || [], info?.labels || {}]), JSON.stringify(copyOf(info))];
/** null when all of it is on the PC already */
export function draftOf(o) { const [picks, name] = told(o.info), sel = JSON.stringify([o.sel, o.labels]) !== JSON.stringify([o.info.selected || [], o.info.labels || {}]), copy = JSON.stringify(copyOf(null, o.copy)) !== name; return sel || copy ? { picks, name, ...(sel ? { sel: o.sel, labels: o.labels } : {}), ...(copy ? { copy: o.copy } : {}) } : null; }
/** the film as the PC tells it, with his draft over it. A draft made from other cuts, or before a later choice, is left out */
export function withDraft(info, draft, typed) { const [picks, name] = told(info), mine = draft?.sel && draft.picks === picks; return { info, sel: [...(mine ? draft.sel : info.selected || [])], labels: { ...(mine ? draft.labels : info.labels) }, copy: copyOf(info, typed || (draft?.name === name ? draft.copy : undefined)) }; }
