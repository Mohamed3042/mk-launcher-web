// What the news holds and where it comes from: the PC, the backup's snapshot, or a guest's own copy. This device's copy is there first, the fresh one follows.
// Only this device keeps what he wiped, which ten it is today and which of them he has seen (mkn.gone, mkn.ten, mkn.told).
import * as source from "../source.js";
import { setMyWork } from "./story.js";
import { edition } from "./pick.js";

export const ENDED = ["token", "access"]; // GitHub no longer takes a guest's key: taken back, over, or its access gone
export const isGuest = () => source.isGuest();
const KEEP = { gone: 3000, told: 400 };

/** changed(what) = something came: "feed" | "charts" | "status" | "saved" | "repos" | "reels" | "all"; ended() = the guest's key is dead; closed() = the backup's key is, and what was here went with it */
export function createData({ changed = () => {}, ended = () => {}, closed = () => {}, storage = globalThis.localStorage } = {}) {
  const get = (k, d) => { try { const v = storage.getItem(`mkn.${k}`); return v == null ? d : JSON.parse(v); } catch { return d; } }, put = (k, v) => { try { storage.setItem(`mkn.${k}`, JSON.stringify(v)); } catch { /* private or full */ } };
  const S = { items: [], byId: new Map(), charts: null, status: null, saved: [], looked: false, repos: {}, reels: null, invites: null, offline: false, feedAt: 0, error: "", checking: false, asked: false, gone: new Set(), told: new Set(), ten: null };

  let looked = null; // the backup's key is tried once per visit, as in the launcher: without that a lost phone would go on showing the news
  const look = () => (looked ||= source.fetchSnapshot().catch(async (e) => { if (e.code === "token") { closed(); throw e; } if (!(await source.cachedSnapshot())) { looked = null; throw e; } }));
  async function api(path, opts = {}) {
    if (isGuest()) { try { return await source.guestApi(path, opts); } catch (e) { if (ENDED.includes(e.code)) ended(); throw Object.assign(new Error(e.message), { code: e.code, offline: ["offline", "github-unreachable", "no-snapshot"].includes(e.code) }); } }
    if (source.BACKUP) { if (!source.token()) throw Object.assign(new Error("Connect the backup first."), { offline: true }); await look(); return source.backupApi(path, opts); }
    let r; try { r = await fetch(path, { ...opts, headers: { "X-MKL": "1", ...(opts.body ? { "Content-Type": "application/json" } : {}) } }); } catch { throw Object.assign(new Error("Your PC is not answering."), { offline: true }); }
    let data = null; try { data = await r.json(); } catch { /* an empty answer */ } if (!r.ok) throw new Error(data?.error || `${r.status} ${r.statusText}`); return data;
  }
  const post = (p, b = {}) => api(p, { method: "POST", body: JSON.stringify(b) });

  function index() { S.byId = new Map(); for (const list of Object.values(S.repos)) for (const r of list || []) S.byId.set(r.id, r); for (const e of S.saved) if (e.item?.id) S.byId.set(e.item.id, { tags: [], metrics: {}, ...e.item }); for (const r of S.reels?.items || []) S.byId.set(r.id, r); for (const it of S.items) S.byId.set(it.id, it); }
  function cut() { const next = edition(S.ten, S.items, { gone: S.gone }); if (JSON.stringify(next) !== JSON.stringify(S.ten)) { S.ten = next; put("ten", next); } }
  async function loadFeed() {
    try { S.items = (await api("/api/news/feed?limit=300")).items || []; S.offline = false; S.error = ""; S.feedAt = Date.now(); put("feed", S.items); put("feedAt", S.feedAt); } catch (e) { S.offline = !!e.offline; S.error = e.offline ? "" : e.message; }
    S.asked = true; index(); if (S.items.length) cut(); changed("feed");
  }
  async function loadCharts() { try { S.charts = await api("/api/news/charts"); put("charts", S.charts); } catch { /* what is there stays */ } changed("charts"); }
  async function loadStatus() { try { S.status = await api("/api/news/status"); setMyWork(S.status?.my_work); put("status", S.status); } catch { /* not needed to read */ } changed("status"); }
  async function loadSaved() { if (isGuest()) { S.saved = []; return; } try { S.saved = (await api("/api/news/saved")).items || []; put("saved", S.saved); S.looked = true; } catch { /* what is there stays */ } index(); changed("saved"); }
  async function loadRepos(list) {
    const store = S.repos; if (store[list] === null) return; if (!store[list]) store[list] = null; // null: on its way
    let items = false; try { items = (await api(`/api/news/repos?list=${encodeURIComponent(list)}&limit=30`)).items || []; } catch { /* false: it did not come, and the page says so */ } if (S.repos !== store) return; store[list] = items; index(); changed("repos");
  }
  const all = () => Promise.all([loadFeed(), loadCharts(), loadStatus(), loadSaved()]);
  const OLD = 10 * 60e3; let asking = null;
  /** the PC is back, or the page lay open for hours: what he sees is asked for again, without a word. first() = what a guest needs before that */
  const again = (first = null) => (asking ||= !S.asked || (!S.offline && Date.now() - S.feedAt < OLD) ? null : (async () => {
    try { await first?.(); await loadFeed(); if (S.offline) return; S.repos = {}; await Promise.all([loadCharts(), loadStatus(), loadSaved()]); changed("fresh"); } catch { /* still away */ } finally { asking = null; }
  })());
  function fromDevice() { S.items = get("feed", []); S.feedAt = get("feedAt", 0); S.charts = get("charts", null); S.status = get("status", null); S.saved = isGuest() ? [] : get("saved", []); S.gone = new Set(get("gone", [])); S.told = new Set(get("told", [])); S.ten = get("ten", null); setMyWork(S.status?.my_work); index(); if (S.items.length) cut(); }
  /** a guest reads his own copy only: nothing that was here before stays */
  function reset() { Object.assign(S, { items: [], charts: null, status: null, saved: [], repos: {}, reels: null, invites: null, feedAt: 0, offline: false, error: "", ten: null, asked: false }); index(); }

  const keep = (k) => put(k, [...S[k]].slice(-KEEP[k]));
  let watching = false;
  /** the PC goes round its sources; ask until it is done */
  async function refresh() { await post("/api/news/refresh"); S.status = { ...(S.status || {}), refreshing: true }; changed("status"); watch(); }
  function watch() { if (watching) return; watching = true; const tick = async () => { try { S.status = await api("/api/news/status"); if (S.status.refreshing) { setTimeout(tick, 2500); return; } watching = false; S.repos = {}; await Promise.all([loadFeed(), loadCharts()]); changed("fresh"); } catch { setTimeout(tick, 4000); } }; setTimeout(tick, 2500); }

  return { S, api, post, get, put, all, again, fromDevice, reset, refresh, watch, loadFeed, loadCharts, loadStatus, loadSaved, loadRepos, index,
    wipe(id) { S.gone.delete(id); S.gone.add(id); keep("gone"); }, back(id) { S.gone.delete(id); keep("gone"); }, allBack() { S.gone.clear(); keep("gone"); S.ten = null; cut(); }, tell(id) { if (S.told.has(id)) return; S.told.add(id); keep("told"); }, untell() { for (const id of S.ten?.ids || []) S.told.delete(id); keep("told"); },
    /** the ten of today that are still there */
    ten: () => (S.ten?.ids || []).map((id) => S.items.find((i) => i.id === id)).filter((i) => i && !S.gone.has(i.id)),
    savedPlain: (id) => S.saved.find((e) => e.item?.id === id && !e.idea) };
}
