// The rules behind the four rebuilt screens (PC, GitHub, Changes, Cinema), with no page in them so Node can test them.
import { isWork } from "./changes-rules.js";

const DAY = 86400e3;
const ms = (d) => (typeof d === "number" ? (d < 2e10 ? d * 1000 : d) : Date.parse(d)) || 0;
const startOfDay = (now) => { const d = new Date(now); d.setHours(0, 0, 0, 0); return d.getTime(); };
export const keyOf = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

// ---------- PC: a building at night ----------
/** One window per app, always in the same place. `blind` is the part of the day it was off (0 to 1), shown on lit windows only. */
export function windowsOf(apps, { stateOf, canStart = {}, uptime = {} }) {
  return apps.map((app) => {
    const state = stateOf(app), d1 = uptime[app.id]?.d1;
    const off = state === "up" && typeof d1 === "number" ? Math.min(1, Math.max(0, 1 - d1)) : 0;
    return { app, state, start: state === "down" && !!canStart[app.id], blind: off < 0.01 ? 0 : Math.max(0.08, off) };
  });
}
/** The line over the building: what runs. Most apps are off on purpose, so being off is not news; one that ran and
 *  stopped by itself in the last day is, and it gets a line of its own. What he stopped himself says nothing. */
export function lightsLine(windows, changes = [], now = Date.now()) {
  const up = windows.filter((w) => w.state === "up").length, starting = windows.filter((w) => w.state === "starting").length;
  const down = new Map(windows.filter((w) => w.state === "down").map((w) => [w.app.id, w.app]));
  const stopped = [], seen = new Set();
  for (const c of [...changes].sort((a, b) => ms(b.t) - ms(a.t))) {
    if (seen.has(c.app)) continue; // only the last thing that happened to an app counts
    seen.add(c.app);
    if (c.state === "down" && c.by !== "you" && down.has(c.app) && now - ms(c.t) < DAY) stopped.push({ app: down.get(c.app), t: ms(c.t) });
  }
  const text = !windows.length ? "No apps yet" : up ? `${up} on` : starting ? `${starting} starting` : down.size ? "All off" : "Checking…";
  return { text, up, stopped };
}
/** A name may break where a new word starts inside it (PhotoBox), never anywhere else. */
export const nameParts = (name) => String(name).split(/(?<=[\p{Ll}\d])(?=\p{Lu})/u);
/** The longest piece that cannot break: how small a name must be written to stay whole. */
export const longestPiece = (name) => Math.max(1, ...nameParts(name).flatMap((p) => p.split(/[\s-]+/)).map((p) => [...p].length));
/** The programs behind the doors: the ones he opened last. */
export const lastOpened = (shortcuts, opened, max = 12) => opened.map((id) => shortcuts.find((s) => s.id === id)).filter(Boolean).slice(0, max);

// ---------- GitHub: layers of ground ----------
export const LAYERS = [["today", "Today"], ["week", "This week"], ["month", "This month"], ["old", "Older"]];
/** Repos by the last push: the newest lie on top, the rest sink. */
export function layersOf(repos, now = Date.now(), filter = "all") {
  const today = startOfDay(now);
  const keep = { live: (r) => r.pages, private: (r) => r.private, public: (r) => !r.private }[filter] || (() => true);
  const out = Object.fromEntries(LAYERS.map(([id]) => [id, []]));
  for (const r of [...(repos || [])].filter(keep).sort((a, b) => ms(b.pushed) - ms(a.pushed))) {
    const t = ms(r.pushed);
    out[r.archived ? "old" : t >= today ? "today" : t >= today - 6 * DAY ? "week" : t >= today - 29 * DAY ? "month" : "old"].push(r);
  }
  return LAYERS.map(([id, label]) => ({ id, label, repos: out[id] })).filter((l) => l.repos.length);
}
/** How big a name is written: the first one largest, each next one deeper and smaller (px on a phone). */
export const depthSize = (i) => Math.round((17 + 31 * Math.exp(-i / 7)) * 10) / 10;
/** The last 30 days of commits as heights from 0 to 1, oldest first. */
export function pulse(days, now = Date.now(), n = 30) {
  const at = startOfDay(now) + DAY / 2; // noon: a clock change never skips a day
  const list = Array.from({ length: n }, (_, i) => days?.[keyOf(at - (n - 1 - i) * DAY)] || 0);
  const top = Math.max(6, ...list);
  return list.map((v) => v / top);
}

/** Is this list of repos worth calling "today"? Old, or the last reading failed: then only its time is true. */
export const isStale = (gh, now = Date.now()) => !!gh && (!!gh.error || !!gh.stale || now - ms(gh.fetched) > 2 * 3600e3);
/** A failed reading brings only the public repos: the full list this device already has is better. */
export const betterList = (had, got) => (had?.source !== "public" && had?.repos?.length && (got?.error || got?.stale) && (got.source === "public" || !got.repos?.length) ? { ...had, error: null, stale: true } : got);

/** True when most of the picture is new: a ring round it would say nothing. */
export const allNew = (boxes) => { const areas = (boxes || []).map(([, , w, h]) => w * h); return areas.some((a) => a > 1 / 3) || areas.reduce((a, b) => a + b, 0) > 0.5; };

// ---------- Changes: the days under the picture ----------
/** One mark per app and day, the busiest first; what nobody can see is only counted. */
export function daysOf(repos, now = Date.now(), max = 14) {
  const days = new Map();
  for (const r of repos || []) {
    if (!isWork(r.name)) continue;
    for (const c of r.recent || []) {
      const t = ms(c.date);
      if (!t || t > now + 60e3) continue;
      const key = keyOf(t);
      if (!days.has(key)) days.set(key, { key, marks: new Map(), quiet: 0 });
      const d = days.get(key);
      if (c.visible === false) { d.quiet++; continue; }
      if (!d.marks.has(r.name)) d.marks.set(r.name, []);
      d.marks.get(r.name).push(c);
    }
  }
  return [...days.values()].sort((a, b) => b.key.localeCompare(a.key)).slice(0, max).map((d) => ({ key: d.key, quiet: d.quiet,
    marks: [...d.marks].map(([repo, lines]) => ({ repo, lines: lines.sort((a, b) => ms(b.date) - ms(a.date)) }))
      .sort((a, b) => b.lines.length - a.lines.length || ms(b.lines[0].date) - ms(a.lines[0].date)) }));
}

// ---------- Cinema: the strip ----------
/** How tall a film stands on the strip: its score, from 0.62 (none) to 1. */
export const standing = (best) => (best == null ? 0.62 : Math.round((0.62 + 0.38 * Math.min(1, Math.max(0, (best - 40) / 55))) * 1000) / 1000);
/** The frame nearest to `x`; `mids` are the frames' own places. */
export function nearest(mids, x) {
  let at = 0;
  mids.forEach((m, i) => { if (Math.abs(m - x) < Math.abs(mids[at] - x)) at = i; });
  return at;
}
