// Small words every room needs: how long ago, which day, how long, how big, a repo's name in plain words. No page in here.
export const DAY = 86400e3;
/** any time the server gives (seconds, milliseconds, ISO text) as milliseconds; 0 when there is none */
export const ms = (t) => (typeof t === "number" ? (t < 2e10 ? t * 1000 : t) : Date.parse(t || "")) || 0;
const two = (n) => String(n).padStart(2, "0");
export const dayKey = (t) => { const d = new Date(ms(t)); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
/** "7:05 p.m.", never the 24-hour clock */
export const clock = (t, lang = "en") => { const d = new Date(ms(t)), h = d.getHours(); return `${h % 12 || 12}:${two(d.getMinutes())} ${lang === "ar" ? (h < 12 ? "ص" : "م") : h < 12 ? "a.m." : "p.m."}`; };
/** a sentence that may end with a time: "p.m." brings its full stop along */
export const end = (s) => (s.endsWith(".") ? s : `${s}.`);
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], WEEK = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const date = (t) => { const d = new Date(ms(t)); return `${d.getDate()} ${MONTHS[d.getMonth()]}`; };
/** "just now", "5 min ago", "3 h ago", "yesterday", "4 days ago", then "on 3 Dec". A sentence around it must read right with every one of them */
export function ago(t, now = Date.now()) {
  const at = ms(t); if (!at) return "never";
  const s = Math.max(0, (now - at) / 1000);
  if (s < 90) return "just now";
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400 && (s < 6 * 3600 || dayKey(at) === dayKey(now))) return `${Math.round(s / 3600)} h ago`;
  const days = Math.round((Date.parse(dayKey(now)) - Date.parse(dayKey(at))) / DAY);
  return days <= 1 ? "yesterday" : days < 7 ? `${days} days ago` : `on ${date(at)}`;
}
/** a day as he says it: "Today", "Yesterday", "Monday", "3 Dec" */
export function dayName(key, now = Date.now()) {
  const days = Math.round((Date.parse(dayKey(now)) - Date.parse(key)) / DAY);
  return days <= 0 ? "Today" : days === 1 ? "Yesterday" : days < 7 ? WEEK[new Date(`${key}T12:00:00`).getDay()] : date(Date.parse(`${key}T12:00:00`));
}
/** a length of time from seconds: "40 s", "12 min", "2 h 20 min", "3 days" */
export function long(secs) {
  const s = Math.max(0, Math.round(secs || 0));
  if (s < 60) return `${s} s`;
  if (s < 3600) return `${Math.round(s / 60)} min`;
  if (s < 86400) { const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); return m && h < 10 ? `${h} h ${m} min` : `${h} h`; }
  const d = Math.round(s / 86400); return `${d} day${d === 1 ? "" : "s"}`;
}
export function size(n) {
  if (n == null) return "";
  const u = ["B", "KB", "MB", "GB", "TB"]; let i = 0;
  while (n >= 1024 && i < u.length - 1) { n /= 1024; i++; }
  return `${n >= 10 || !i ? Math.round(n) : n.toFixed(1)} ${u[i]}`;
}
export const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const SHORT = { mk: "MK", os: "OS", ai: "AI", ui: "UI", pc: "PC", api: "API" };
/** "some-repo-name" as words */
export const repoWords = (name) => String(name).split(/[-_\s]+/).filter(Boolean).map((w) => SHORT[w.toLowerCase()] || w[0].toUpperCase() + w.slice(1)).join(" ");
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
/** a text as it is searched: small letters, no marks, and Arabic the way it is typed (احمد finds أحمد, موسسه finds مؤسسة, على finds علي) */
export const plain = (x) => String(x || "").toLowerCase().normalize("NFKD").replace(/[\p{M}\u0640]/gu, "").replace(/\u0649/g, "\u064a").replace(/\u0629/g, "\u0647");
