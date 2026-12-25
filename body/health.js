// The health of one thing: what the PC measured, as sentences and as the shape of a vein. Pure; vein.js draws it.
import { long, clock, date, ms, DAY } from "./words.js";
export const RANGES = [["24h", "24 hours", 1], ["7d", "7 days", 7], ["30d", "30 days", 30]];
/** a time to answer: "48 ms", "10.8 s", "6 min" */
export const quick = (n) => (n < 1000 ? `${Math.round(n)} ms` : n < 60e3 ? `${(n / 1000).toFixed(1)} s` : long(n / 1000));
const pct = (x) => { const p = x * 100; return p >= 99.95 ? "100" : p >= 99 ? p.toFixed(1) : String(Math.round(p)); };

/** off: it does not run now, so what it did is said as the past. { line, answer, falls } : "It ran 97 % of the last 7 days." / "It answers in 48 ms." / each time it was away, the longest first */
export function healthWords(h, range, now = Date.now(), off = false) {
  const name = (RANGES.find((r) => r[0] === range) || RANGES[0])[1], seen = (h?.points || []).filter((p) => p.up != null); if (!seen.length) return { line: `Nobody looked in the last ${name}.`, answer: "", falls: [] };
  const up = h.uptime ?? seen.reduce((a, p) => a + p.up, 0) / seen.length, answers = seen.filter((p) => p.up > 0 && p.ms != null).map((p) => p.ms).sort((a, b) => a - b), mid = answers[Math.floor(answers.length / 2)], worst = Math.max(0, ...seen.map((p) => p.max || 0));
  const falls = [...(h.outages || [])].map((o) => ({ from: ms(o.from), to: ms(o.to) || now, secs: o.secs })).sort((a, b) => b.from - a.from);
  const all = seen.length * (h.step || 0) * 1000 >= 0.95 * DAY * (RANGES.find((r) => r[0] === range) || RANGES[0])[2]; // was somebody looking all the time?
  return { line: up >= 0.9995 && !falls.length ? (all ? `It ran all ${name}.` : `It ran whenever the PC looked in the last ${name}.`) : up <= 0 ? `It did not run in the last ${name}.` : `It ran ${up < 0.005 ? "less than 1" : pct(up)} % of the last ${name}.`, answer: mid == null ? "" : off ? `It answered in ${quick(mid)} while it ran.` : `It answers in ${quick(mid)}${worst > mid * 3 && worst > 400 ? `, once it took ${quick(worst)}` : ""}.`,
    falls: falls.map((o) => ({ ...o, when: `${now - o.from < DAY ? "" : `${date(o.from)}, `}${clock(o.from)} to ${now - o.to < 60e3 ? "now" : clock(o.to)}`, long: long(o.secs) })) };
}
/** the vein as n places from old to new: 0 = it was away, 1 = it ran, null = nobody looked */
export function veinOf(h, range, n, now = Date.now()) {
  const days = (RANGES.find((r) => r[0] === range) || RANGES[0])[2], step = (days * DAY) / n, from = now - days * DAY, sum = Array.from({ length: n }, () => []), grain = Math.max(step, (h?.step || 0) * 1000);
  for (const p of h?.points || []) { if (p.up == null) continue; const t = ms(p.t), a = Math.floor((t - from) / step), b = Math.floor((t + grain - 1 - from) / step); for (let i = Math.max(0, a); i <= Math.min(n - 1, b); i++) sum[i].push(p.up); }
  return sum.map((v) => (v.length ? Math.min(...v) : null));
}
/** what the hand points at: x from 0 (oldest) to 1 (now) */
export function healthAt(h, range, x, now = Date.now()) {
  const days = (RANGES.find((r) => r[0] === range) || RANGES[0])[2], t = now - (1 - x) * days * DAY, away = (h?.outages || []).find((o) => ms(o.from) <= t && (ms(o.to) || now) >= t), step = (h?.step || 300) * 1000, p = (h?.points || []).find((q) => t >= ms(q.t) && t < ms(q.t) + step);
  const when = days > 1 ? `${date(t)}, ${clock(t)}` : clock(t); return away ? `${when}: away for ${long(away.secs)}` : p?.up != null ? (p.up > 0 ? `${when}: ${p.ms != null ? `${p.ms} ms` : "it ran"}` : `${when}: away`) : `${when}: nobody looked`;
}
