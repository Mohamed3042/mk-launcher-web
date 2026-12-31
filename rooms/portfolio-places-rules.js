// What stands where, without a page: which tab he is on, what hangs on its wall, and what a tap, a drop or a slider makes of it. The PC looks at every change again (core/places.py).
// A tile = { key, id, row, name, poster, film, tall, note, on, ... }; a heading between them = { head, side, row }.

/** the tabs: the word in the address, the name he reads, the page's own name in the list, where it stands on the site */
export const TABS = [["", "Everywhere", "", ""], ["tar", "Tar", "ink", "ink/"], ["windows", "Windows", "windows", "windows/"], ["inside", "Inside", "inside", "inside/"], ["press", "Press", "press", "press/"], ["world", "World", "world", "en/world/"]];
export const pageOf = (tab) => TABS.find(([t]) => t === tab)?.[2] || "";
export const nameOf = (page) => TABS.find((t) => t[2] === page)?.[1] || "";
export const ROWS = [["wall", "The wall"], ["panels", "Five panels"], ["reel", "The reel"], ["strip", "Cinema strip"]];
export const MOST = 40; // so many tricks play one after the other

/** what an address means: { tab, page, one, view }. page = something that stands instead of the wall */
export function where(sub) {
  const [a = "", b = "", c = ""] = sub;
  if (["add", "versions", "before"].includes(a)) return { tab: "", page: a, one: "", view: "" };
  if (a === "trick") return { tab: "tar", page: "trick", one: b, view: "" };
  if (a === "wish") return { tab: "tar", page: "wish", one: b, view: "" };
  if (a === "seat") return { tab: "world", page: "seat", one: `${b}:${c}`, view: "" };
  if (a === "tar") return { tab: "tar", page: "", one: "", view: b === "works" ? "works" : "" };
  if (a && TABS.some(([t]) => t === a)) return { tab: a, page: "", one: "", view: "" };
  return { tab: "", page: a ? "one" : "", one: a, view: "" };
}

/** does this page hold something else than Everywhere? { n, words }: how much, and what in at most three words each */
export function apart(stands, page) {
  if (!stands) return { n: 0, words: [] };
  if (page === "world") { const n = Object.values(stands.world).filter((r) => r.own).length; return { n, words: n ? ["Your own seats"] : [] }; }
  const p = stands.pages[page], words = []; if (!p) return { n: 0, words };
  if (p.out.length) words.push(`${p.out.length} not here`); if (p.moved.length) words.push(`${p.moved.length} moved`);
  return { n: p.out.length + p.moved.length, words };
}
const tuned = (stands, id) => Object.keys(stands.tune[id] || {}).length > 0;

/** the works of one page in its own order. What is out everywhere is on no page, so it is not here either */
export function onPage(works, stands, page) {
  const p = stands.pages[page], by = new Map(works.map((w) => [w.id, w]));
  return p.order.map((id) => by.get(id)).filter((w) => w?.show).map((w) => ({ key: w.id, id: w.id, row: "", name: w.name.en, poster: w.poster, tall: w.tall, on: !p.out.includes(w.id), moved: p.moved.includes(w.id), note: p.out.includes(w.id) ? "Not here" : p.moved.includes(w.id) ? "Moved" : "" }));
}
/** his journey first, then what waits, then what he wished for */
export function tricks(works, d) {
  const by = new Map(works.map((w) => [w.id, w])), st = d.stands, all = new Map(d.tricks.map((t) => [t.id, t])), gone = new Set(st.pages.ink.out), wished = d.wishes || [];
  const tile = (t, on, n = 0) => { const w = by.get(t.work), out = !!t.work && (!w?.show || gone.has(t.work)); return { key: t.id, id: t.id, work: t.work, row: "t", name: t.name || w?.name.en || t.id, poster: t.still || w?.poster || "", film: t.film, gesture: t.gesture, on, nr: n, plays: on && !out, out, tuned: tuned(st, t.id), note: !out ? t.gesture : w?.show ? "Not here" : "Out everywhere", trick: true }; };
  const on = st.journey.map((id) => all.get(id)).filter(Boolean), rest = d.tricks.filter((t) => !st.journey.includes(t.id));
  return [{ head: "Your journey", side: `${on.length} of ${MOST}`, row: "on" }, ...on.map((t, i) => tile(t, true, i + 1)), ...(rest.length ? [{ head: "Waiting", side: "", row: "off" }] : []), ...rest.map((t) => tile(t, false)),
    ...(wished.length ? [{ head: "Wished", side: "", row: "wish" }] : []), ...wished.map((x) => ({ key: `wish:${x.work}`, id: x.work, row: "wish", name: by.get(x.work)?.name.en || x.work, poster: by.get(x.work)?.poster || "", on: true, wish: true, note: x.state === "building" ? "Being built" : x.sent ? "Wished" : "Not sent yet" }))];
}
/** the picture a work has in the World: the first of its own clip there, else the one of the list */
const hung = (d, w) => (w && d.stands.hangs?.[w.id]) || w?.poster || "";
/** the seats of the World, row by row, as they hang there */
export function seats(works, d) {
  const by = new Map([...Object.entries(d.stands.guests || {}), ...works.map((w) => [w.id, w])]), out = [];
  for (const [row, name] of ROWS) {
    const r = d.stands.world[row]; out.push({ head: name, side: String(r.most), row, own: r.own });
    r.ids.forEach((id, at) => { const w = by.get(id), m = d.making?.[id]; out.push({ key: `${row}:${id}`, id, row, at, nr: at + 1, name: w?.name.en || id, poster: hung(d, w), tall: false, on: true, seat: true, note: m?.clip ? (m.why ? "No clip" : "Being made") : "", makes: !!m?.clip && !m.why, need: !!m?.clip && !!m.why }); });
    if (r.ids.length < r.most) out.push({ key: `${row}:+`, id: "", row, at: r.ids.length, nr: r.ids.length + 1, name: "Choose", poster: "", on: false, seat: true, note: "" });
  }
  return out;
}

// ---- what he does. Each gives the page as it will be, or { no: why }
/** id goes before another one, null = to the end */
export function put(list, id, before) { if (id === before) return list; const rest = list.filter((x) => x !== id), at = before == null ? rest.length : rest.indexOf(before); return at < 0 ? list : [...rest.slice(0, at), id, ...rest.slice(at)]; }
/** a page as it goes to the PC: the whole of it, so that what he sees is what is kept */
export const says = (stands, page) => (page === "world" ? Object.fromEntries(ROWS.map(([r]) => [r, stands.world[r].own ? stands.world[r].ids : null])) : { order: stands.pages[page].order, out: stands.pages[page].out, ...bare(stands, page) });
/** "As Everywhere": a page without an order and an "out" of its own. The journey of tricks is something else and stays */
export const bare = (stands, page) => (page === "ink" ? { journey: stands.own ? stands.journey : null } : {});
/** and what brings it back: as the PC kept it, also for works that are out everywhere at the moment. A page he touched since is as he sees it */
export const asLeft = (stands, page) => ({ ...says(stands, page), ...stands.pages[page].kept });

/** what goes to the PC with a press: the page as it will be and as he saw it before. When the PC has something else by then, another device was there, and nothing is written over */
export const told = (was, next, page, is = says(next, page)) => ({ place: { page, is, was: says(was, page) } });
export const toldKnobs = (was, id, is) => ({ tune: { trick: id, is, was: was.tune[id] || {} } });

const turned = (stands, page, is) => ({ ...stands, pages: { ...stands.pages, [page]: { ...stands.pages[page], kept: undefined, ...is } } });
export function tapped(stands, page, id) {
  const p = stands.pages[page], on = p.out.includes(id); if (!on && p.order.length - p.out.length <= 1) return { no: "One must stay." };
  return turned(stands, page, { out: on ? p.out.filter((x) => x !== id) : [...p.out, id] });
}
export const ordered = (stands, page, id, before) => turned(stands, page, { order: put(stands.pages[page].order, id, before) });
export function played(stands, id, on = !stands.journey.includes(id), before = null) {
  const j = stands.journey, had = j.includes(id); if (on && !had && j.length >= MOST) return { no: `Only ${MOST} fit.` }; if (!on && had && j.length <= 1) return { no: "One must stay." };
  return { ...stands, own: true, journey: on ? put(j, id, before) : j.filter((x) => x !== id) };
}
/** a tap on a trick (its tile): on or off. One whose work is out here only gets its work back, it never left the journey. stood = the journey it was taken out of: there it goes back to its place */
export function toggled(stands, t, stood = null) {
  const ink = stands.pages.ink, here = t.out ? turned(stands, "ink", { out: ink.out.filter((x) => x !== t.work) }) : stands; if (t.on) return t.out ? here : played(stands, t.id, false);
  return played(here, t.id, true, stood && homeOf(stands.journey, stood, t.id));
}
/** somebody takes a seat. Who sat there makes room; who sits in this row already changes places with him */
export function seated(stands, row, at, id) {
  const r = stands.world[row], ids = [...r.ids], was = ids.indexOf(id), here = Math.min(at, ids.length); if (was >= 0 && here < ids.length) ids[was] = ids[here]; if (was < 0 || here < ids.length) ids[here] = id;
  return { ...stands, world: { ...stands.world, [row]: { ...r, own: true, ids } } };
}
export const reseated = (stands, row, id, before) => ({ ...stands, world: { ...stands.world, [row]: { ...stands.world[row], own: true, ids: put(stands.world[row].ids, id, before) } } });
/** what stands elsewhere here goes back to its place: right before the one that follows it everywhere */
export function homeOf(order, everywhere, id) { const rest = order.filter((x) => x !== id); for (const x of everywhere.slice(everywhere.indexOf(id) + 1)) if (rest.includes(x)) return x; return null; }

// ---- the sliders
export const valueOf = (stands, id, k) => stands.tune[id]?.[k.id] ?? k.is;
/** the address of the live preview, with the sliders as they stand */
export const tryOf = (base, id, knobs, stands) => { const t = knobs.map((k) => `${k.id}:${valueOf(stands, id, k)}`).join(","); return `${base}?act=${encodeURIComponent(id)}&play=1${t ? `&tune=${encodeURIComponent(t)}` : ""}`; };
export const share = (k, v) => Math.round(((v - k.min) / (k.max - k.min)) * 1000) / 1000; // 0 to 1

/** who may sit in the World: who has a clip, whom the PC makes one for, and who has no film at all */
export function sitters(works, d) { const st = d.stands, here = works.filter((w) => w.show && !w.private), clip = new Set(st.clips), can = new Set(st.can || []); return { ready: [...here.filter((w) => clip.has(w.id)).map((w) => ({ ...w, poster: hung(d, w) })), ...Object.entries(st.guests || {}).map(([id, g]) => ({ id, ...g }))], make: here.filter((w) => !clip.has(w.id) && can.has(w.id)), none: here.filter((w) => !clip.has(w.id) && !can.has(w.id)) }; }
/** what he can wish for: works without a trick first */
export function wishable(works, d) { const has = new Set(d.tricks.map((t) => t.work)), here = works.filter((w) => w.show && !w.private); return { fresh: here.filter((w) => !has.has(w.id)), more: here.filter((w) => has.has(w.id)) }; }

/** the check said no because of a place: the word and the way that help. null = it is about the work itself */
export const leads = (f) => { const tab = f.what === "places" && TABS.find((t) => t[2] && t[2] === f.at); return tab ? { word: f.at === "world" ? "Change its seat" : `Open ${tab[1]}`, sub: [tab[0]] } : null; };

/** the same as rows, for the plain list */
export function rows(tiles) { let group = ""; const out = []; for (const t of tiles) { if (t.head) { group = t.head; continue; } out.push({ id: t.key, name: t.name, note: t.trick ? t.gesture : "", end: t.trick ? (t.out ? "Out" : t.on ? "On" : "Off") : t.seat ? `Seat ${t.nr}` : t.note || (t.on ? "On" : "Off"), quiet: !t.on, group: group || undefined, search: t.gesture || "" }); } return out; }
