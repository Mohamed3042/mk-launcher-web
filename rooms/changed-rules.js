// The rules of the room Changed, without the page: what one stitch is, what is said about it, where he stood last time, the numbers, two moments of one app.
import { ms, dayKey, dayName, clock, count, repoWords, DAY } from "../body/words.js";
import { appOfRepo, repoOfApp, lineOf, reasonOf } from "../body/store.js";
import { isWork } from "../changes-rules.js";
import { allNew, isStale } from "../scenes-rules.js";

export const KINDS = [["all", "All"], ["pictures", "Pictures"], ["updates", "Updates"]], DAYS = 21;
const plain = (x) => String(x || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
/** where the light stands when he comes: on the newest one; when that has no picture, on the newest picture, if it is hardly older */
export function firstOf(list, fits = () => true) { const last = list.length - 1; for (let i = last; i >= 0 && list[last].t - list[i].t < 1.5 * DAY; i--) if (list[i].pics.some(fits)) return i; return Math.max(0, last); }
/** a lone column in the middle of an empty page (a sign-in, a key to paste): nothing to greet him with. Beside the column it is calm, a slow shade at most. RGBA pixels of a small copy */
export function lone(px, w, h) { const tone = (x, y) => { const i = (y * w + x) * 4; return (px[i] + px[i + 1] + px[i + 2]) / 3; }; let n = 0, calm = 0; for (let y = 1; y < h; y++) for (let x = 1; x < w; x++) if (x < w * 0.28 || x > w * 0.72 + 1) { n++; if (Math.abs(tone(x, y) - tone(x - 1, y)) < 8 && Math.abs(tone(x, y) - tone(x, y - 1)) < 8) calm++; } return calm / n > 0.985; }
/** One stitch = one thing on one day: { id, key, day, t, name, app, repo, url, lines: [{ text, t, url }], pics: [{ id, size, after, before, small, boxes, t, was, all }] }. The oldest first, as he sewed them. */
export function stitches(s, { kind = "all", thing = "", text = "", now = Date.now(), days = DAYS } = {}) {
  const out = new Map(), from = now - days * DAY; // the pictures are few and stay however old they are
  const at = (key, day, make) => { const id = `${day}.${key}`; if (!out.has(id)) out.set(id, { id, key, day, t: 0, lines: [], pics: [], ...make() }); return out.get(id); };
  for (const r of s.github?.repos || []) { if (!isWork(r.name)) continue; const app = appOfRepo(s, r), key = app?.id || r.name;
    for (const c of r.recent || []) { const t = ms(c.date); if (c.visible === false || !lineOf(c) || t < from) continue; const x = at(key, dayKey(t), () => ({ name: app?.name || repoWords(r.name), app: app?.id || "", repo: r.name, url: r.url })); x.lines.push({ text: lineOf(c), t, url: c.url || r.url }); x.t = Math.max(x.t, t); } }
  for (const c of s.shots?.changes || []) { const app = s.byId?.[c.app], t = ms(c.t); if (!c.before || !app || app.hidden) continue; const repo = repoOfApp(s, app), x = at(c.app, dayKey(t), () => ({ name: app.name, app: app.id, repo: repo?.name || "", url: repo?.url || app.repo || "" }));
    x.pics.push({ id: c.id, size: c.size, after: c.src, small: c.thumb || c.src, before: c.before.src, boxes: c.boxes || [], all: allNew(c.boxes), t, was: ms(c.before.t), why: reasonOf(s, c) }); x.t = Math.max(x.t, t); }
  const words = plain(text).split(/\s+/).filter(Boolean);
  return [...out.values()].filter((x) => (kind === "pictures" ? x.pics.length : kind === "updates" ? x.lines.length : true) && (!thing || x.key === thing || x.repo === thing) && words.every((w) => plain(`${x.name} ${x.repo} ${x.lines.map((l) => l.text).join(" ")}`).includes(w)))
    .map((x) => ({ ...x, lines: x.lines.sort((a, b) => b.t - a.t), pics: x.pics.sort((a, b) => b.t - a.t) })).sort((a, b) => a.t - b.t || a.id.localeCompare(b.id));
}
const SIZE = { phone: "On the phone", desktop: "On the PC", tablet: "On the tablet" };
/** the one sentence of a stitch: what was done, else what the picture says */
export function sentence(x) { if (!x) return ""; const p = x.pics[0]; return x.lines[0]?.text || p?.why || (p ? `${SIZE[p.size] || "On one screen"} ${p.all ? "it is all new" : "it looks different"}.` : ""); }
export const when = (x, now = Date.now()) => `${dayName(x.day, now)}, ${clock(x.t)}`;
/** what the wound holds besides its first sentence */
export const rest = (x) => [x.lines.length > 1 ? `${x.lines.length - 1} more` : "", x.pics.length > 1 ? count(x.pics.length, "picture") : ""].filter(Boolean);
/** new to him: later than the time up to which he knows all, and not passed since. passed = { id: the time it had when he passed it } */
export const isNew = (x, seen, passed = {}) => seen > 0 && x.t > seen && !(passed[x.id] >= x.t);
/** where the knot sits: the first stitch he has not seen (-1: nothing new, or he was never here) and how many there are */
export function knotAt(list, seen, passed) { const i = list.findIndex((x) => isNew(x, seen, passed)); return { at: i > 0 ? i : -1, n: list.filter((x) => isNew(x, seen, passed)).length }; }
/** he goes: only what he passed counts as seen. The time moves on to just before the oldest one he did not pass. The first visit greets with everything, so there everything is known */
export function leaving(all, seen, passed = {}) {
  if (!all.length) return { seen, passed }; const top = Math.max(seen, ...all.map((x) => x.t)), left = all.filter((x) => isNew(x, seen, passed)); if (!seen || !left.length) return { seen: top, passed: {} };
  const first = Math.min(...left.map((x) => x.t)), upTo = Math.max(seen, ...all.filter((x) => x.t < first).map((x) => x.t)); return { seen: upTo, passed: Object.fromEntries(all.filter((x) => x.t > upTo && passed[x.id]).map((x) => [x.id, passed[x.id]])) };
}
export const sinceLine = (n, seen, now = Date.now()) => (!seen ? "" : n ? `${n} new since ${dayKey(seen) === dayKey(now) ? clock(seen) : dayName(dayKey(seen), now).replace("Yesterday", "yesterday")}.` : "Nothing new since you were last here.");
/** "" or why the list may be old */
export const ageLine = (gh, now = Date.now()) => (isStale(gh, now) && gh.fetched ? `As of ${dayKey(ms(gh.fetched)) === dayKey(now) ? "" : `${dayName(dayKey(ms(gh.fetched)), now)}, `}${clock(ms(gh.fetched))}.` : "");
/** the days on the seam: where each one begins */
export const daysOn = (list) => list.reduce((out, x, i) => (i && list[i - 1].day === x.day ? out : [...out, { i, day: x.day }]), []);
/** as a list: one row for every line and every picture, the newest first, by day */
export const rowsOf = (list, now = Date.now()) => [...list].reverse().flatMap((x) => [...x.pics.map((p) => ({ id: `${x.id}.p${p.id}`, of: x.id, name: x.name, note: `${SIZE[p.size] || "On one screen"} ${p.all ? "it is all new" : "it looks different"}${p.why ? `: ${p.why}` : ""}`, t: p.t, look: x.id, pic: p.id, app: x.app, search: p.why })), ...x.lines.map((l, i) => ({ id: `${x.id}.l${i}`, of: x.id, name: x.name, note: l.text, t: l.t, href: l.url, out: true, app: x.app, search: l.text }))].sort((a, b) => b.t - a.t).map((r) => ({ ...r, group: dayName(x.day, now), end: clock(r.t), more: !!r.app })));

// ---------- numbers ----------
const key = (now, back) => { const d = new Date(now); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - back); return dayKey(d.getTime()); };
/** The days of a repo are counted from its last 100 changes only (that is all GitHub sends), the sum of 30 days is whole: part = the days do not add up to the sum.
 *  { days: the last n days' keys, part, all: work a day, top: [{ name, work, days }] the busiest things, year, best: { key, n }, looks: [{ name, n }] } */
export function numbers(s, now = Date.now(), n = 30) {
  const days = Array.from({ length: n }, (_, i) => key(now, n - 1 - i)), rows = (s.github?.repos || []).filter((r) => isWork(r.name)).map((r) => { const d = days.map((k) => r.days?.[k] || 0); return { name: appOfRepo(s, r)?.name || repoWords(r.name), repo: r.name, days: d, seen: d.reduce((a, b) => a + b, 0), work: Math.max(r.commits_30d || 0, d.reduce((a, b) => a + b, 0)) }; }).filter((r) => r.work).sort((a, b) => b.work - a.work || a.name.localeCompare(b.name));
  const cal = s.github?.calendar || [], best = cal.reduce((a, c) => (c.count > (a?.n || 0) ? { key: c.date, n: c.count } : a), null), looks = new Map(); for (const c of s.shots?.changes || []) if (c.before && s.byId?.[c.app] && !s.byId[c.app].hidden) looks.set(c.app, (looks.get(c.app) || 0) + 1);
  return { days, part: rows.some((r) => r.work > r.seen), all: days.map((_, i) => rows.reduce((a, r) => a + r.days[i], 0)), top: rows.slice(0, 10), others: rows.slice(10).reduce((a, r) => a + r.work, 0), total: rows.reduce((a, r) => a + r.work, 0), year: cal.reduce((a, c) => a + c.count, 0), calendar: cal, best, looks: [...looks].map(([id, k]) => ({ name: s.byId[id].name, app: id, n: k })).sort((a, b) => b.n - a.n) };
}
/** lines written and taken away in one repo: the answer of the PC in one sentence and a row of weeks */
export function weeksOf(d) { const w = d?.weeks || []; if (d?.pending && !w.length) return { wait: true, text: "GitHub is still counting." }; const add = w.reduce((a, x) => a + x.add, 0), del = w.reduce((a, x) => a + x.del, 0), top = Math.max(1, ...w.map((x) => x.add + x.del)); return { wait: false, text: w.length ? `${add.toLocaleString("en")} lines written and ${del.toLocaleString("en")} taken away in ${count(w.length, "week")}.` : "GitHub has no count for it.", weeks: w.map((x) => ({ t: ms(x.t), add: x.add, del: x.del, h: (x.add + x.del) / top })) }; }

// ---------- two moments of one app ----------
/** what was done between two pictures: the lines he can see, the newest first */
export const between = (s, app, a, b) => (repoOfApp(s, app)?.recent || []).filter((c) => c.visible !== false && ms(c.date) > ms(a) && ms(c.date) <= ms(b) + 60e3).map((c) => ({ text: lineOf(c), url: c.url, t: ms(c.date) })).sort((x, y) => y.t - x.t);
