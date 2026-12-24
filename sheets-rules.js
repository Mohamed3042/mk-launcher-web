// The rules behind the app sheet, the compare sheet, the repo sheet and Settings, with no page in them so Node can test them.
import { keyOf } from "./scenes-rules.js";

const DAY = 86400e3;
const ms = (d) => (typeof d === "number" ? (d < 2e10 ? d * 1000 : d) : Date.parse(d)) || 0;

// ---------- app sheet: a device you turn over ----------
/** What state is it in, and the one thing to press. `kind` draws the screen: on, new, off, mute (it should answer and does
 *  not), starting, unseen (no PC to ask), away (the backup: it needs the PC), page (nothing to check). */
export function faceOf({ app, state, canStart = false, online = true, backup = false, away = false, fell = 0, fresh = 0 }) {
  const open = { do: "open", label: "Open" }, look = { do: "look", label: "Check again" };
  if (app.type === "page") return { kind: "page", main: open };
  if (backup) return away ? { kind: "away", main: null } : { kind: "on", main: open };
  if (!online) return app.type === "app" ? { kind: "unseen", main: look } : { kind: "on", main: open };
  if (state === "starting") return { kind: "starting", main: null };
  if (state === "down") {
    if (app.type === "site") return { kind: "mute", main: look };
    if (fell) return { kind: "mute", main: canStart ? { do: "start", label: "Start again" } : look };
    return { kind: "off", main: canStart ? { do: "start", label: "Start" } : look };
  }
  if (state === "up" && fresh) return { kind: "new", main: { do: "news", label: "See what's new" } };
  return { kind: "on", main: open };
}
/** When it stopped by itself in the last day (0: it did not, or he stopped it). */
export function fellAt(changes, id, now = Date.now()) {
  const last = [...(changes || [])].filter((c) => c.app === id).sort((a, b) => ms(b.t) - ms(a.t))[0];
  return last && last.state === "down" && last.by !== "you" && now - ms(last.t) < DAY ? ms(last.t) : 0;
}
/** The newest change of its look that he has not opened yet, no older than a week (null: nothing new). */
export function newLook(changes, recents, id, now = Date.now()) {
  const opened = ms((recents || []).find((r) => r.id === id)?.at || 0);
  return (changes || []).filter((c) => c.app === id && c.before && ms(c.t) > Math.max(opened, now - 7 * DAY)).sort((a, b) => ms(b.t) - ms(a.t))[0] || null;
}
/** The last day as `n` bars from 0 to 1 (null: nobody looked). */
export function dayBars(points, now = Date.now(), n = 48) {
  const step = DAY / n, from = now - DAY, sum = Array.from({ length: n }, () => []);
  for (const p of points || []) { const i = Math.floor((ms(p.t) - from) / step); if (i >= 0 && i < n && p.up != null) sum[i].push(p.up); }
  return sum.map((v) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : null));
}

// ---------- compare sheet: two moments that blink ----------
/** One size's pictures from old to new. */
export const momentsOf = (shots, size) => (shots || []).filter((s) => s.size === size).sort((a, b) => a.t - b.t);
/** The two moments to start with: the ones asked for, else the newest change and the picture before it. */
export function pairOf(list, beforeId, afterId) {
  if (!list.length) return null;
  const at = (id) => list.findIndex((s) => s.id === Number(id));
  let b = at(afterId);
  if (b < 0) { b = list.length - 1; for (let i = list.length - 1; i > 0; i--) if (list[i].changed) { b = i; break; } }
  let a = at(beforeId);
  if (a < 0 || a >= b) a = Math.max(0, b - 1);
  return { a, b };
}
/** The thumb is at picture `i`: the nearer of the two moments goes there. They never meet and never swap. */
/** More pictures came: the two he looks at stay the same two, wherever they stand in the longer line. */
export function keepPair(was, m, list) { const two = m && m.a !== m.b; return pairOf(list, two ? was[m.a]?.id : undefined, two ? was[m.b]?.id : undefined); }
export function slide({ a, b }, i, n, hold = "") {
  const who = hold || (Math.abs(i - a) < Math.abs(i - b) || (i < a) ? "a" : "b");
  return who === "a" ? { a: Math.max(0, Math.min(i, b - 1)), b, who } : { a, b: Math.min(n - 1, Math.max(i, a + 1)), who };
}
/** Where two pictures differ: a grid of cells (true: different), the box round them (0 to 1) and their share. */
export function differ(A, B, w, h, limit = 26) {
  const mask = new Array(w * h).fill(false);
  let n = 0, x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let i = 0; i < w * h; i++) {
    const k = i * 4, d = Math.max(Math.abs(A[k] - B[k]), Math.abs(A[k + 1] - B[k + 1]), Math.abs(A[k + 2] - B[k + 2]));
    if (d < limit) continue;
    mask[i] = true; n++;
    const x = i % w, y = (i / w) | 0;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  return { mask, share: n / (w * h), box: n ? [x0 / w, y0 / h, (x1 - x0 + 1) / w, (y1 - y0 + 1) / h] : null };
}
/** The part of the picture to show so the change is large: `ratio` is the picture's height over its width, `frame` the frame's. */
export function closeUp(box, ratio, frame, least = 0.5) {
  const whole = { x: 0, y: 0, w: 1, h: Math.min(1, frame / ratio) };
  if (!box) return whole;
  let w = Math.max(least, box[2] * 1.3), h = (w * frame) / ratio;
  if (h < box[3] * 1.2) { h = box[3] * 1.2; w = (h * ratio) / frame; }
  if (w > 1) { w = 1; h = frame / ratio; }
  if (h > 1) return { x: 0, y: 0, w: 1, h: Math.min(1, frame / ratio) };
  const put = (c, s) => Math.min(Math.max(c - s / 2, 0), 1 - s);
  return { x: put(box[0] + box[2] / 2, w), y: put(box[1] + box[3] / 2, h), w, h };
}

// ---------- repo sheet: a tear-off calendar ----------
/** One page for each day something visible changed, the newest first. */
export function pagesOf(repo) {
  const days = new Map();
  for (const c of [...(repo?.recent || [])].sort((a, b) => ms(b.date) - ms(a.date))) {
    if (!ms(c.date) || c.visible === false) continue;
    const key = keyOf(ms(c.date));
    if (!days.has(key)) days.set(key, { key, lines: [] });
    days.get(key).lines.push(c);
  }
  if (!days.size && repo?.pushed) return [{ key: keyOf(ms(repo.pushed)), lines: [] }];
  return [...days.values()];
}
/** The month of a page as weeks from Sunday: null before the 1st, else { n, key, work } with the commits of that day. */
export function monthOf(key, days = {}) {
  const [y, m] = key.split("-").map(Number), lead = new Date(y, m - 1, 1).getDay(), size = new Date(y, m, 0).getDate();
  return [...Array.from({ length: lead }, () => null), ...Array.from({ length: size }, (_, i) => {
    const k = `${y}-${String(m).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`;
    return { n: i + 1, key: k, work: days[k] || 0 };
  })];
}
/** Where he can go from a repo, the best first: its site, else its app in the launcher, else the code. */
export function waysOf(repo, app) {
  const site = repo.pages || repo.homepage || "";
  const out = [];
  if (site) out.push({ to: "site", url: site });
  if (app && !(site && app.type === "site")) out.push({ to: "app", app });
  out.push({ to: "code", url: repo.url });
  return out;
}
/** Long words need small letters: the size of a headline so it stays whole and still reads across a room. */
export const lineSize = (text, big = 38, small = 19) => Math.round(Math.max(small, Math.min(big, big * Math.sqrt(26 / Math.max(26, String(text).length)))));

// ---------- Settings: a box of small working models ----------
/** How large a topic is written: by how many stories it has. */
export const topicSize = (count, most) => Math.round(17 + 17 * Math.sqrt(Math.min(1, (count || 0) / Math.max(1, most))));
/** The voice that comes after (or before) this one; "" is the device's own. */
export function nextVoice(voices, now, step) {
  const ids = ["", ...(voices || []).map((v) => v.voiceURI)], at = Math.max(0, ids.indexOf(now || ""));
  return ids[(at + step + ids.length) % ids.length];
}
