// Everything that changes something. One way to ask the PC, one plain sentence when it says no. A room never calls fetch itself.
import * as source from "../source.js";
import * as H from "../host-rules.js";

const NO_PC = "Your PC is not answering.";
export const CUT = "Tailscale does not answer on your PC, so nobody can tell if it runs.";
/** ask(path, { method, body }): the PC's API, or the snapshot in the backup. Errors are plain sentences; code "offline" = nobody answered. */
export function createAsk({ backup = source.BACKUP, fetcher = (...a) => fetch(...a) } = {}) {
  const BROKE = (saving) => `Your PC could not ${saving ? "save" : "read"} that. Try again; if it keeps failing, restart the launcher on your PC.`; // its own words are for the log
  return async function ask(path, opts = {}) {
    if (backup) return source.backupApi(path, opts);
    let r, data = null;
    try { r = await fetcher(path, { ...opts, headers: { ...opts.headers, "X-MKL": "1", ...(opts.body ? { "Content-Type": "application/json" } : {}) } }); }
    catch { throw Object.assign(new Error(NO_PC), { code: "offline" }); }
    if (opts.text && r.ok) return r.text(); // a file as it is, not an answer
    try { data = await r.json(); } catch { /* no body */ }
    if (!r.ok) throw Object.assign(new Error(r.status === 500 ? BROKE(opts.body) : data?.error ? sentence(data.error) : r.status >= 502 ? NO_PC : `That didn't work (${r.status}).`), { code: r.status >= 502 ? "offline" : "refused", status: r.status });
    return data;
  };
}
export const sentence = (t) => { const x = String(t).trim(); return x ? x[0].toUpperCase() + x.slice(1) + (/[.!?]$/.test(x) ? "" : ".") : ""; };

/** say(text, id?) shows one line (beside the thing when it has one). host = apps inside the launcher. */
export function createAct({ store, ask, say, host, backup = source.BACKUP, phone = () => false, win = window, went = null }) {
  const s = store.s, post = (path, body = {}) => ask(path, { method: "POST", body: JSON.stringify(body) });
  const away = (app) => backup && source.needsPc(app), waits = new Map();
  /** do it, and say why not. true when it worked */
  async function tried(job, done) { try { const r = await job(); if (done) say(typeof done === "function" ? done(r) : done); return r || true; } catch (e) { say(e.message); return false; } }

  const mode = (app) => H.openMode(app, { backup, phone: phone(), pref: H.readPref(win.localStorage) });
  function opened(id) { // remembered on the PC; the page may be gone a moment later, so it is sent to survive that
    went?.(id);
    if (backup) return;
    try { fetch("/api/recent", { method: "POST", keepalive: true, headers: { "X-MKL": "1", "Content-Type": "application/json" }, body: JSON.stringify({ id }) }).catch(() => {}); } catch { /* no net */ }
    s.recents = [{ id, at: Date.now() / 1000 }, ...s.recents.filter((r) => r.id !== id)].slice(0, 12); store.tell("recents");
  }
  const lately = new Map();
  /** a quick second press (or Enter held down) belongs to the first: not two tabs, not two starts, not pinned and unpinned */
  const twice = (what) => { const now = Date.now(), was = lately.get(what); lately.set(what, now); return now - was < 600; };
  /** a new tab (on the phone: its browser). false = the browser would not let us */
  function tab(url) { if (twice(url)) return true; const w = win.open(url, "_blank"); if (!w) lately.delete(url); if (w) { try { w.opener = null; } catch { /* another origin already */ } } return !!w; }

  const act = {
    post, tried, opened, tab, mode, away,
    /** open an app: inside the launcher where that is right, else a new tab. from = { x, y } where the skin tears */
    open(id, { from = null, link = false, outside = false } = {}) {
      const app = s.byId[id]; if (!app) return false;
      if (away(app)) { say(source.REASON.open, id); return false; }
      waits.delete(id);
      if (!outside && mode(app) === "inside") { host.open(app, from); opened(id); return true; }
      if (!link && !tab(app.url)) { say("Press again to open it.", id); return false; } // the browser wants a fresh press
      opened(id); return true;
    },
    /** what one press on a thing does: open what runs, wake what sleeps (and open it when it is awake and he still waits for it) */
    press(id, how = {}) {
      const app = s.byId[id], st = s.status[id]?.state; if (!app) return false;
      if (!backup && s.online === false && app.type === "app") { say(NO_PC, id); store.load("status"); return false; } // nothing would come: an empty page, and "opened just now" that never was
      if (!backup && st === "unreachable") { say(CUT, id); store.load("status"); return false; }
      if (st === "starting") { waits.set(id, Date.now()); say("It is starting. It opens by itself.", id); return true; }
      if (!backup && app.type === "app" && st === "down") { if (s.canStart[id]) return act.start(id, { open: true }); say("Off. Only your PC itself can start it.", id); return false; }
      return act.open(id, how);
    },
    async start(id, { open = false } = {}) {
      const app = s.byId[id]; if (!app) return false;
      if (backup) { say(source.REASON.start, id); return false; }
      const was = s.status[id]; s.status[id] = { ...was, state: "starting" }; if (open) waits.set(id, Date.now()); store.tell("status"); const done = store.hold("status"); // a state from before the press says nothing about it
      try { await post("/api/start", { id }); store.soon("status", 1500); return true; }
      catch (e) { waits.delete(id); s.status[id] = was; store.tell("status"); say(e.message, id); return false; } finally { done(); }
    },
    /** a note for the history: he stopped it himself. Nothing is stopped */
    stopped: (id) => tried(() => post("/api/stopped", { id }), "Noted. It was you.").then((r) => { store.load("history"); return r; }),
    async pins(next, change) { const was = s.pins, done = store.hold("apps"); s.pins = next; store.tell("pins"); try { s.pins = (await post("/api/pins", change)).pins; store.tell("pins"); return true; } catch (e) { s.pins = was; store.tell("pins"); say(e.message); return false; } finally { done(); } },
    keep: (id, on = true) => twice(`keep ${id}`) ? false : act.pins(on ? [...s.pins.filter((p) => p !== id), id] : s.pins.filter((p) => p !== id), { id, on: !!on }), // keep close = pin
    first: (id) => act.pins([id, ...s.pins.filter((p) => p !== id)], { id, first: true }),
    async picture(id) { if (twice(`picture ${id}`)) return false; const r = await tried(() => post("/api/shots/snap", id ? { id } : { all: true }), id ? "Taking a new picture." : (x) => `Taking pictures of ${x.queued.length}.`); if (r) store.soon("shots", 20e3, 60e3); return r; },
    async program(id) { if (twice(`program ${id}`)) return false; if (!backup) store.device.set("pcOpened", [id, ...store.device.get("pcOpened", []).filter((x) => x !== id)].slice(0, 24)); return tried(() => post("/api/pc/open", { id }), s.client.pc ? "Opening." : "Opening on your PC."); },
    file: (root, path) => tried(() => post("/api/files/open", { root, path }), "Opening on your PC."),
    /** a file of his goes to the PC as it is. progress(0..1). Throws a sentence like ask does */
    upload: (path, file, progress = () => {}) => new Promise((done, no) => {
      const x = new XMLHttpRequest(), fail = (text, code) => no(Object.assign(new Error(text), { code })); x.open("POST", path); x.setRequestHeader("X-MKL", "1"); x.setRequestHeader("X-Name", encodeURIComponent(file.name || ""));
      x.upload.onprogress = (e) => { if (e.lengthComputable) progress(e.loaded / e.total); }; x.onerror = () => fail("The file did not reach your PC. Try again.", "offline");
      x.onload = () => { let d = null; try { d = JSON.parse(x.responseText); } catch { /* no body */ } if (x.status === 200 && d) done(d); else fail(d?.error ? sentence(d.error) : `That didn't work (${x.status}).`, "refused"); }; x.send(file);
    }),
    async repos() { const r = await tried(() => post("/api/github/refresh"), "Asking GitHub."); if (r) store.soon("github", 9e3, 20e3); return r; },
    async copy(text, done = "Copied.") { try { await navigator.clipboard.writeText(text); say(done); return true; } catch { say(text); return false; } },
    /** call it when the states changed: opens what he woke, if he is still waiting for it */
    woke() {
      for (const [id, at] of [...waits]) { const st = s.status[id]?.state;
        if (st === "up") { waits.delete(id); if (Date.now() - at < 180e3 && win.document.visibilityState === "visible") act.open(id); }
        else if (st === "down" || Date.now() - at > 180e3) { waits.delete(id); if (st === "down") say("It did not start.", id); } }
    },
    leave() { waits.clear(); }, // he went on to something else: nothing opens under his hand any more
    waiting: (id) => waits.has(id),
  };
  return act;
}
