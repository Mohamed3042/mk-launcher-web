// One state for every room. It opens from the copy on this device and never waits for the network; every answer of the PC (or of the
// backup's snapshot) goes through here. A room says what it needs while it is open; only that is asked again, and only while he looks.
import { betterList } from "../scenes-rules.js";
import { ms } from "./words.js";

const S = 1000, LATE = 5 * S, HANGS = 20 * S;
/** name: { path | paths, key (device copy, mkl.<key>), every (ms, while needed), put(state, answer), same(old, new), again(answer) -> ms } */
export const SOURCES = {
  apps: { path: "/api/apps", key: "apps", fresh: 60 * S, again: (d) => (d.scanning ? 9 * S : 0),
    put(s, d) { Object.assign(s, { apps: d.apps || [], groups: d.groups || [], canStart: d.can_start || {}, staysOff: d.stays_off || {}, pins: d.pins || [], recents: d.recents || [], client: d.client || { pc: false }, version: d.version || "",
      origin: d.public_origin || "", backupUrl: d.backup_url || "", selfRepo: d.self_repo || "" }); s.byId = Object.fromEntries(s.apps.map((a) => [a.id, a])); } },
  status: { path: "/api/status", key: "status", every: 10 * S, fresh: 3 * S, pick: (d) => d.apps || {},
    put(s, d, raw) { s.status = d; if (raw) { s.checkedAt = raw.checked || 0; s.unsaved = !!raw.unsaved; } },
    look: (d, raw) => Object.entries(d).map(([k, v]) => k + v.state).join() + (raw?.unsaved ? " unsaved" : "") }, // another state is news, and that the PC could not save; the milliseconds go in quietly
  overview: { path: "/api/history/overview", key: "overview", every: 120 * S, put(s, d) { s.overview = d || {}; } },
  history: { path: "/api/history/changes", key: "history", every: 120 * S, live: true, put(s, d) { s.history = d.changes || []; } },
  shots: { paths: ["/api/shots/latest", "/api/shots/changes"], key: "shots", every: 120 * S, pick: ([a, b]) => ({ latest: a.latest || {}, changes: b.changes || [], state: b.state || {} }),
    put(s, d) { s.shots = { latest: d.latest || {}, changes: d.changes || [], state: d.state || {} }; }, look: (d) => JSON.stringify([d.latest, d.changes]) },
  github: { path: "/api/github", key: "github", fresh: 300 * S, pick: (d, s) => betterList(s.github, d), put(s, d) { s.github = d; } },
  pc: { path: "/api/pc", key: "pc", fresh: 60 * S, live: true, put(s, d) { s.pc = d; } },
  health: { path: "/api/health", key: "health", fresh: 60 * S, put(s, d) { s.health = d; }, look: (d) => JSON.stringify({ ...d, time: 0 }) },
  plans: { path: "/api/plans", key: "plansAll", fresh: 60 * S, put(s, d) { s.plans = d; } },
  cinema: { path: "/api/cinema", key: "cinemaAll", fresh: 60 * S, again: (d) => (d.refreshing ? 5 * S : 0), put(s, d) { s.cinema = d; } },
  settings: { path: "/api/settings", key: "settingsAll", fresh: 30 * S, put(s, d) { s.settings = d; } },
};

export const deviceCopy = (storage = globalThis.localStorage) => ({
  get(k, d = null) { try { const v = storage.getItem("mkl." + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { storage.setItem("mkl." + k, JSON.stringify(v)); return true; } catch { return false; } },
  del(k) { try { storage.removeItem("mkl." + k); } catch { /* blocked */ } },
});

export function createStore({ api, backup = false, device = deviceCopy(), visible = () => document.visibilityState === "visible", sources = SOURCES, clock = { now: () => Date.now(), set: (f, t) => setTimeout(f, t), clear: (t) => clearTimeout(t) } }) {
  const s = { apps: [], byId: {}, groups: [], canStart: {}, staysOff: {}, pins: [], recents: [], client: { pc: false }, version: "", origin: "", backupUrl: "", selfRepo: "", status: {}, checkedAt: 0, unsaved: false, overview: {}, history: [],
    shots: { latest: {}, changes: [], state: {} }, github: null, pc: null, health: null, plans: null, cinema: null, settings: null,
    backup, online: null, savedAt: 0, snapAt: 0, back: false }; // online: null = nobody has answered yet; back: the backup sees the PC again
  const all = { ...sources }, had = new Map(), wanted = new Map(), listeners = new Set();
  let news = new Set(), due = null, hung = 0; // hung: status questions in a row that nobody answered at all (a PC that sleeps refuses nothing)
  const meta = (n) => { if (!had.has(n)) had.set(n, { at: 0, tried: 0, wait: 0, late: false, look: "", job: null, known: false, error: null, turn: 0, done: 0, least: 0, held: 0, stop: null }); return had.get(n); };
  const look = (def, v, raw) => (def.look ? def.look(v, raw) : JSON.stringify(v)), words = (e) => e && `${e.code} ${e.message}`;

  function tell(name) { news.add(name); if (news.size === 1) queueMicrotask(() => { const n = news; news = new Set(); for (const fn of [...listeners]) { try { fn(n); } catch (e) { console.error(e); } } }); }
  function put(name, value, raw = null) {
    const def = all[name], m = meta(name), l = look(def, value, raw), other = l !== m.look || !m.known;
    m.look = l; m.known = true; def.put(s, value, raw);
    if (other) tell(name);
    return other;
  }
  /** take the copy on this device (once): true when there was one */
  function remember(...names) {
    let any = false;
    for (const n of names) { const def = all[n], m = meta(n); if (m.known || !def.key || backup) { any ||= m.known; continue; } const v = device.get(def.key); if (v != null) try { put(n, v); any = true; } catch { device.del(def.key); } } // a broken copy goes by itself, he never has to clear anything
    if (!s.savedAt) s.savedAt = device.get("savedAt", 0) || 0;
    return any;
  }
  /** ask now. A question that is younger than `within` and still open is the same one; otherwise a new one goes out. An answer counts when nothing newer
   *  was heard and nothing was changed here since it was asked. Never throws: false when it did not come. */
  function load(name, { query = "", within = 0.1 * S } = {}) {
    const def = all[name], m = meta(name);
    if (backup && def.live) return Promise.resolve(false);
    if (m.job && !query && m.turn >= m.least && clock.now() - m.tried < within) return m.job;
    const turn = ++m.turn, end = new AbortController(), ask = (p) => api(p, { signal: end.signal }), old = () => m.held > 0 || turn < m.least || turn <= m.done;
    m.stop = () => { m.least = Math.max(m.least, turn + 1); end.abort(); };
    m.tried = clock.now(); if (!backup) clock.set(() => { if (m.job && m.turn === turn && !m.late) { m.late = true; tell("late"); } }, LATE);
    return (m.job = (async () => {
      try {
        const raw = def.paths ? await Promise.all(def.paths.map(ask)) : await ask(def.path + query); hung = 0; if (old()) return false;
        const v = def.pick ? def.pick(raw, s) : raw; m.done = turn;
        m.at = clock.now(); if (m.error) { m.error = null; tell(name); } // it is well again: that is news too
        if (!backup) { if (s.online !== true && (name === "status" || s.online === false)) { s.online = true; tell("online"); } if (name === "status") { s.savedAt = m.at; device.set("savedAt", m.at); } }
        const other = put(name, v, raw); if (!backup && def.key && other) device.set(def.key, v);
        m.wait = def.again?.(raw) || 0; // the shared clock below asks again
        return true;
      } catch (e) {
        if (e.code === "refused") hung = 0; if (old()) return false; const other = words(m.error) !== words(e); m.error = e;
        if (!backup && e.code === "offline" && s.online !== false) { s.online = false; tell("online"); }
        if (!m.known || other) tell(name); // a room that waits for it must be able to say so, and the sentence at the upper edge too
        return false;
      } finally { if (m.turn === turn) m.job = null; if (m.late && (m.turn === turn || m.done === turn)) { m.late = false; tell("late"); } plan(); }
    })());
  }
  /** something of it is being changed on the PC right now: no answer counts that was asked before the change is done. Call the result then. */
  function hold(name) {
    const m = meta(name); m.held++; return () => { m.held--; const open = m.job || m.turn > m.done; m.least = m.turn + 1; if (open) load(name); };
  }
  const pace = (n) => (n === "status" && Object.values(s.status).some((v) => v.state === "starting") ? 2 * S : meta(n).wait || all[n].every || (meta(n).error ? 30 * S : 0));
  function plan() { // one timer for everything that is due next
    clock.clear(due); due = null; if (!visible()) return;
    let next = Infinity;
    for (const [n, k] of wanted) { const p = k > 0 && pace(n), m = meta(n); if (p && !(backup && all[n].live)) next = Math.min(next, m.tried + (m.job ? Math.max(p, HANGS) : p) - clock.now()); }
    if (next < Infinity && !backup) due = clock.set(() => { for (const [n, k] of wanted) { const m = meta(n), p = k > 0 && pace(n); if (p && clock.now() - m.tried >= (m.job ? Math.max(p, HANGS) : p) - 50) { if (m.job) { m.stop(); if (n === "status" && ++hung > 1 && s.online !== false) { s.online = false; tell("online"); } } load(n); } } plan(); }, Math.max(50, next));
  }
  /** a room needs these while it is open: the device's copy at once, a fresh one behind it, again and again while he looks. Returns the end of it. */
  function need(...names) {
    remember(...names);
    for (const n of names) { wanted.set(n, (wanted.get(n) || 0) + 1); const m = meta(n); if (!m.at || clock.now() - m.at > (all[n].fresh ?? all[n].every ?? 60 * S)) load(n, { within: LATE }); }
    plan(); let open = true;
    return () => { if (!open) return; open = false; for (const n of names) wanted.set(n, wanted.get(n) - 1); plan(); };
  }
  return {
    s, load, need, remember, hold, tell, device,
    put(name, value) { const m = meta(name); m.least = m.turn + 1; return put(name, value); }, // the PC said this just now, in the answer to a change: what was asked before is old
    on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    add(name, def) { all[name] ||= def; }, // a room may bring a source of its own
    /** what to say while there is nothing to show: "" (it is there), "wait", "offline" or "error" */
    missing(name) { const m = meta(name); return m.known ? "" : m.error ? (m.error.code === "offline" || m.error.code === "needs-pc" ? "offline" : "error") : "wait"; },
    late: (name) => meta(name).late, // asked, and no answer for five seconds
    at: (name) => meta(name).at, error: (name) => meta(name).error,
    soon(name, ...delays) { for (const d of delays) clock.set(() => load(name), d); },
    look() { if (visible()) { for (const [n, k] of wanted) if (k > 0 && pace(n) && clock.now() - meta(n).tried > 2 * S && !backup) load(n, { within: LATE }); plan(); } else plan(); }, // he came back, or went away
    again() { for (const [n] of had) if (meta(n).known || wanted.get(n)) { meta(n).at = 0; if (wanted.get(n) > 0 || !all[n].live) load(n); } }, // a new snapshot
  };
}

// ---------- questions about the state that more than one room asks ----------
export const appOfRepo = (s, repo) => { const want = String(repo?.url || repo || "").replace(/\/+$/, "").toLowerCase(), name = want.split("/").pop(); return s.apps.find((a) => { const r = (a.repo || "").replace(/\/+$/, "").toLowerCase(); return r && (r === want || r.split("/").pop() === name); }) || null; };
export const repoOfApp = (s, app) => { const want = (app?.repo || "").replace(/\/+$/, "").toLowerCase(); return (want && s.github?.repos?.find((r) => r.url.replace(/\/+$/, "").toLowerCase() === want)) || null; };
export const lineOf = (c) => c.plain || c.msg || "";
/** why a picture changed: the newest line he can see between the two pictures ("" when nothing explains it) */
export function reasonOf(s, c) {
  const from = ms(c.before?.t), to = ms(c.t) + 60e3, hit = (repoOfApp(s, s.byId[c.app])?.recent || []).find((x) => { const t = ms(x.date); return t > from && t <= to && x.visible !== false; });
  return hit ? lineOf(hit) : "";
}
