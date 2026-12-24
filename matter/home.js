// Pure rules of the home: what state a thing is in, how much he probably wants it now, what the words say, where the wheel leads. No page, no GPU. Tests: tests/web/things.test.mjs, front.test.mjs
export const DAY = 86400;
/** a whole place [x, y, half size, how near, turn, side out]: what a device saved for a new thing has only the first three */
export const whole = (p) => [p[0], p[1], p[2], p[3] ?? 0.4, p[4] ?? 0, p[5] ?? 0];

// Nameless key of a thing for the tables in this folder (FNV-1a): names and ids come only from the server.
export function key(id) { let h = 0x811c9dc5; for (const c of id) h = Math.imul(h ^ c.codePointAt(0), 0x01000193) >>> 0; return h.toString(36); }

// One of: up (runs), sleep (off: a calm, normal condition), waking, fallen (he expects it to run and it does not), blank (never checked).
// Fallen: it ran nearly all week, he keeps it close, he did not stop it himself, and it is off for more than ten minutes (a busy PC blinks). With the PC off (away) nothing has fallen: it is only cold.
export const fallen = (a, now) => a.state === "down" && !a.away && a.week >= 0.8 && (a.pin != null || (a.last && now - a.last < 30 * DAY)) && a.by !== "you" && now - (a.since || 0) > 600;
export function stateOf(a, now, waking) { return waking && waking.has(a.id) ? "waking" : !a.state ? "blank" : a.state === "up" ? "up" : fallen(a, now) ? "fallen" : "sleep"; }

// How likely he wants it now. Last use counts most and fades in two days, then slowly over a month; then what he keeps close, what changed, his work hours.
export function wanted(a, now, { work = "", tzMin = 180 } = {}) {
  const d = new Date((now + tzMin * 60) * 1000), h = d.getUTCHours(), wd = d.getUTCDay();
  const age = a.last ? Math.max(0, now - a.last) / DAY : Infinity;
  let s = 3 * Math.exp(-age / 2) + 1.2 * Math.exp(-age / 30);
  if (a.pin != null) s += 0.9 - a.pin * 0.03;
  if (a.changed) s += 0.35;
  if (work && a.group === work && wd < 5 && h >= 8 && h < 17) s += 0.4; // Sunday to Thursday, office hours
  return s + (a.state === "up" ? 0.25 : 0);
}
export const order = (apps, now, opt) => apps.map((a) => [a, wanted(a, now, opt)]).sort((x, y) => y[1] - x[1] || x[0].id.localeCompare(y[0].id)).map((x) => x[0]);
// One to three come forward: the first always, the next two only when he really uses them.
export const forward = (apps, now, opt) => order(apps, now, opt).slice(0, 3).filter((a, i) => !i || wanted(a, now, opt) > 1.5);
// Use polishes a place: 0 = never touched (matt, dusty), 1 = worn shiny. touches = how often this device pressed it.
export const wear = (a, now, touches = 0) => Math.min(1, (a.last ? 0.35 + 0.45 * Math.exp(-(now - a.last) / DAY / 30) : 0) + (a.pin != null ? 0.2 : 0) + 0.05 * Math.min(8, touches));

export function ago(now, t) {
  const s = Math.max(0, now - t);
  return s < 90 ? "just now" : s < 3600 ? Math.round(s / 60) + " min ago" : s < DAY ? Math.round(s / 3600) + " h ago" : s < DAY * 45 ? Math.round(s / DAY) + (s < DAY * 1.5 ? " day ago" : " days ago") : "long ago";
}
export const STATE_WORDS = { up: "running", sleep: "asleep", fallen: "fallen, needs you", waking: "starting", blank: "not checked" };
export const say = (a, now, st = stateOf(a, now)) => [a.name, STATE_WORDS[st], a.away ? "needs your PC" : "", a.changed ? "changed " + ago(now, a.changed) : "", a.last ? "opened " + ago(now, a.last) : ""].filter(Boolean).join(", ");

// Typing: every word he typed must start a word of the name (or sit in it), the name before the description. 0 = no match.
const LETTERS = /[^\p{L}\p{N}]+/u, plain = (s) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
export function match(a, q, common = new Set()) {
  q = plain(q).trim(); if (!q) return 1;
  const name = plain(a.name), words = plain(`${a.name} ${a.name_ar || ""}`).split(LETTERS), about = plain(`${a.about || ""} ${a.group || ""}`).split(LETTERS), own = words.filter((x) => !common.has(x));
  let score = 1;
  for (const w of q.split(/\s+/)) score = Math.min(score, words.includes(w) || (w.length > 2 ? words : own).some((x) => x.startsWith(w)) ? 1 : words.some((x) => x.startsWith(w)) ? 0.8 : w.length > 1 && name.includes(w) ? 0.7 : w.length > 2 && about.some((x) => x.startsWith(w)) ? 0.45 : 0);
  return score;
}
/** how far down the skin goes: the lowest thing with its name, 4 px clear of the words below, and never less than the room round it (edge) */
export const lowest = (things, edge, foot) => Math.max(...things.map((t) => t.y + Math.max(edge, foot(t) + t.nh + 4)));
/** does he ask for more? A wheel, a pull, an arrow, a swipe: then every thing comes up and says its name, however far the skin can go (with many things on a large screen it is hardly 5 px). Pressing Home takes them back. step(dt, px from the first view) -> 0..1, dt 0 = at once */
export function asking() {
  let on = false, v = 0;
  return { more() { on = true; }, rest() { on = false; }, get on() { return on; }, step(dt, px) { const to = on ? 1 : Math.min(1, Math.abs(px) / 90); v = dt > 0 && Math.abs(to - v) > 0.01 ? v + (to - v) * (1 - Math.exp(-8 * dt)) : to; return v; } };
}
/** the wheel on a wide skin. Down goes down as far as there is something, then on to the right; up takes the same way back, then goes up. far: how much there is to the left, right, up, down */
export function wheel(pan, dx, dy, far) {
  let [x, y] = pan; const down = dy > 0 ? Math.min(dy, far[3] - y) : -Math.max(0, -dy - Math.max(0, x)); y += down; x += dx + dy - down; return [Math.min(far[1], Math.max(-far[0], x)), Math.min(far[3], Math.max(-far[2], y))];
}
// Words that stand in many of his names (a brand) say little: a letter should find the word that is the thing's own. Three letters of the brand, or all of it, mean the brand itself.
export function commonWords(apps) { const n = new Map(); for (const a of apps) for (const w of new Set(plain(a.name).split(LETTERS))) n.set(w, (n.get(w) || 0) + 1); return new Set([...n].filter((x) => x[1] >= 5).map((x) => x[0])); }
