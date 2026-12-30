// What the repos room decides without a page, so Node can test it.
import { ms, dayKey, ago, clock, end, count, plain } from "../body/words.js";
import { isStale, layersOf } from "../scenes-rules.js";
import { pagesOf } from "../sheets-rules.js";

export const SORTS = [["recent", "Newest"], ["busy", "Busiest"], ["name", "By name"]], FILTERS = [["all", "All"], ["live", "Sites"], ["private", "Private"], ["public", "Public"]];
const FITS = { live: (r) => !!(r.pages || r.homepage), private: (r) => r.private, public: (r) => !r.private };

/** the PC writes some repos by itself every few minutes ("News 2026-05-20 15:00"): never the first thing he sees */
const byItself = (r) => /^\S+ \d{4}-\d\d-\d\d [\d:]{5}$/.test(r.recent?.[0]?.msg || ""), rank = (r) => (r.archived ? 2 : byItself(r) ? 1 : 0);
/** his repos as he wants them now: [{ repo, group }]. Only the newest-first order has layers (today, this week ...) */
export function lineUp(repos, { sort = "recent", filter = "all", now = Date.now() } = {}) {
  const all = (repos || []).filter(FITS[filter] || (() => true));
  if (sort === "recent") return layersOf(all, now).flatMap((l) => l.repos.map((repo) => ({ repo, group: [l.label, "Written by your PC", "Put away"][rank(repo)] }))).sort((a, b) => rank(a.repo) - rank(b.repo));
  const by = sort === "busy" ? (a, b) => byItself(a) - byItself(b) || (b.commits_30d || 0) - (a.commits_30d || 0) || ms(b.pushed) - ms(a.pushed) : (a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base", numeric: true });
  return [...all].sort(by).map((repo) => ({ repo, group: undefined }));
}
/** what he types against one repo: every word must begin something in it. 0 = no, the name counts most */
export function fits(repo, text) {
  const name = plain(repo.name), rest = plain(`${repo.description || ""} ${repo.language || ""} ${(repo.recent || []).filter((c) => c.visible !== false).slice(0, 3).map((c) => c.plain || c.msg).join(" ")}`).split(/[^\p{L}\p{N}]+/u); let s = 1;
  for (const w of plain(text).split(/[\s_-]+/).filter(Boolean)) s = Math.min(s, name.startsWith(w) ? 1 : name.split(/[^\p{L}\p{N}]+/u).some((x) => x.startsWith(w)) ? 0.9 : name.includes(w) ? 0.7 : rest.some((x) => x.startsWith(w)) ? 0.4 : 0);
  return s;
}
/** GitHub cuts a headline at 70 letters, in the middle of a word: back to the last whole one */
export const whole = (t) => { const x = String(t || "").trim(); return x.length === 70 && x.endsWith("…") && /\s/.test(x) ? `${x.slice(0, -1).replace(/\s+\S*$/, "").replace(/[\s,;:(–-]+$/, "")}…` : x; };
const neat = (c) => ({ ...c, plain: whole(c.plain || c.msg) }), cut = (c) => c.plain.endsWith("…");
export const seen = (repo) => (repo?.recent || []).filter((c) => c.visible !== false).sort((a, b) => ms(b.date) - ms(a.date)).map(neat);
const saying = (c) => plain(c.plain || c.msg).replace(/[\s.]+/g, " ").trim();
/** the same sentence stands once: the newest of them, with how often it was said (times) */
export function once(lines) { const all = new Map(); for (const c of (lines || []).map(neat)) { const k = saying(c), was = all.get(k); if (was) was.times++; else all.set(k, { ...c, times: 1 }); } return [...all.values()]; }
/** the newest of them beside the flank: three, or as many as stand there in about five rows. Where one of the three is cut off: two, whole ones of that same day if it has them */
export const some = (repo, room = 5) => { let rest = room; const all = once(seen(repo)), day = all[0] && dayKey(all[0].date), full = all.filter((c) => !cut(c) && dayKey(c.date) === day), first = all.slice(0, 3); return (!first.some(cut) ? first : full.length > 1 ? full.slice(0, 2) : first.slice(0, 2)).filter((c, i) => (rest -= Math.ceil(String(c.plain || c.msg || "").length / 44)) >= 0 || !i); };
export const today = (repos, now = Date.now()) => (repos || []).filter((r) => dayKey(r.pushed) === dayKey(now)).length;
/** one sentence about the whole list; how old it is only when that matters */
export function stateLine(gh, now = Date.now()) {
  if (!gh) return ""; const n = today(gh.repos, now), old = isStale(gh, now), at = ms(gh.fetched), when = !at ? "" : dayKey(at) === dayKey(now) ? clock(at) : ago(at, now).replace(/^on /, "");
  const first = old ? (when ? end(`As of ${when}`) : "") : n ? `${n} updated today.` : "Quiet today.";
  return [first, gh.source === "public" ? "Only your public repos: GitHub did not let your PC in." : "", gh.why && (gh.error || gh.stale || gh.source === "public") ? `${gh.why[0].toUpperCase()}${gh.why.slice(1).replace(/[.]$/, "")}.` : ""].filter(Boolean).join(" ");
}
/** the small facts of one repo in one sentence each */
export function facts(repo, now = Date.now()) {
  const r = (repo.releases || [])[0], n = repo.commits_30d || 0;
  return [n ? `${count(n, "change")} in 30 days.` : "Quiet for 30 days.", `Touched ${ago(repo.pushed, now)}.`, r ? `Released ${r.tag || r.name} ${ago(r.date, now)}.` : "", [repo.private ? "Private" : "Public", repo.language].filter(Boolean).join(", ") + ".", repo.archived ? "Put away." : ""].filter(Boolean);
}
/** how many changes of that day did not come along: only the last twelve of a repo do, the count of a day is whole (up to a hundred in 30 days) */
export const unsaid = (repo, day) => Math.max(0, (repo?.days?.[day] || 0) - (repo?.recent || []).filter((c) => dayKey(c.date) === day).length);
/** the days of one repo, newest first: { key, lines (what he can see), quiet (how many nobody sees), more (how many only GitHub tells) } */
export function daysOf(repo) {
  const quiet = new Map(); for (const c of repo?.recent || []) if (c.visible === false && ms(c.date)) quiet.set(dayKey(c.date), (quiet.get(dayKey(c.date)) || 0) + 1);
  const pages = pagesOf(repo).map((p) => ({ ...p, lines: once(p.lines), quiet: quiet.get(p.key) || 0 })), have = new Set(pages.filter((p) => p.lines.length).map((p) => p.key));
  const known = [...pages.filter((p) => p.lines.length || !quiet.has(p.key)), ...[...quiet].filter(([k]) => !have.has(k)).map(([key, n]) => ({ key, lines: [], quiet: n }))], there = new Set(known.map((d) => d.key));
  return [...known, ...Object.keys(repo?.days || {}).filter((k) => repo.days[k] && !there.has(k)).map((key) => ({ key, lines: [], quiet: 0 }))].map((d) => ({ ...d, more: unsaid(repo, d.key) })).sort((a, b) => b.key.localeCompare(a.key));
}
