// The new front: puts the parts together and goes from place to place. What each part does stands in its own file (body/), how a room is made in body/README.md.
import * as source from "./source.js";
import { createStore, deviceCopy } from "./body/store.js";
import { createAsk, createAct } from "./body/act.js";
import { createAddress, write } from "./body/address.js";
import { PLACES, KNOWN, byKey, wordOf } from "./body/places.js";
import { createWorld } from "./body/world.js";
import { createLine } from "./body/line.js";
import { createHost } from "./body/host.js";
import { createVersion } from "./body/version.js";
import { createOpening } from "./body/tear.js";
import { elsewhere } from "./body/find.js";
import * as words from "./body/words.js";
import * as parts from "./body/parts.js";

const $ = (q) => document.querySelector(q), html = document.documentElement, BACKUP = source.BACKUP, rooms = new Map(), holder = $("#rooms"), told = $("#told"), state = $("#state");
html.dataset.alive = ""; // see life.js
const device = deviceCopy(), phone = () => innerWidth < 700, touch = () => matchMedia("(hover: none) and (pointer: coarse)").matches;
const ask = createAsk(), store = createStore({ api: ask, backup: BACKUP, device }), s = store.s;
const world = createWorld({ holder: $("#world"), device, phone });
let here = null, turn = 0, hush = 0;

// ---- one line of words: beside the thing it is about when it is on screen, else over the lower edge
function say(text, id = "") { if (id && here?.room?.tell?.(id, text)) { told.textContent = ""; return; } clearTimeout(hush); told.textContent = text; told.classList.toggle("on", !!text); if (text) hush = setTimeout(() => { told.classList.remove("on"); }, Math.max(3200, text.length * 70)); }

const address = createAddress({ known: KNOWN, show, same() { if (!here?.room?.top?.()) here?.el.querySelector(".scroll:not([hidden])")?.scrollTo({ top: 0, behavior: world.less() ? "auto" : "smooth" }); } }), opening = createOpening({ less: world.less });
const host = createHost({ say, over: address.over, cover: (on) => { world.cover(on); if (!on) store.look(); }, tear(way, at, app) { // the skin he looks at tears and heals; null = nothing to tear here
  const room = here?.room, skin = at && !world.less() ? room?.shot?.() : null; if (!skin) return null; if (way === "heal") room.scar?.(at); return opening.run(way, at, { skin, colour: room.where?.(app?.id)?.light });
} });
const act = createAct({ store, ask, say, host, phone: touch, went: () => line.clear() }); // what he looked for is open: when he comes back he stands where he was before he typed
const listed = (id) => !!device.get(`list.${id}`);

const LIES = ["pc", "github", "cinema", "plans"]; let fetched = null, typed = ""; // where a word can lie outside the room he is in: fetched while he searches, also on a device that never opened those rooms
const seek = { // Find: the room first, then everything else he has
  find(text) { if (text) fetched ||= store.need(...LIES); else { fetched?.(); fetched = null; } if (!here?.room?.find) { if (text && here?.room) { const keep = text; address.go("#/home"); queueMicrotask(() => line.again(keep)); } return { n: 1, also: [] }; } // a room still on its way: the word waits in the field, and show() asks again once the room stands
    const got = here.room.find(text) || { n: 0 }; if (text && !line.text && typed !== text) { typed = text; queueMicrotask(() => line.again(text)); return { n: 1, also: [] }; } typed = ""; // the room went to its first page for this word, and that emptied the field: the word goes back in
    const most = innerHeight < 520 ? 3 : phone() ? 4 : 6, aside = (got.aside || []).slice(0, most - 1).map((id) => ({ kind: "app", word: "", name: s.byId[id].name, app: id })); // what the room found and cannot show, then what lies elsewhere
    return { ...got, wait: LIES.some((n) => store.missing(n) === "wait"), also: [...aside, ...elsewhere(s, text, { skip: got.kind || here.id, max: Math.min(most - aside.length, got.n > 3 ? 2 : 4) })] }; },
  pick: (e) => !!here?.room?.pick?.(e), key: (e) => !!here?.room?.key?.(e),
  take(f, e) { line.clear(); if (f.app) act.press(f.app, { from: e.clientX ? { x: e.clientX, y: e.clientY } : null }); else if (f.program) act.program(f.program); else address.go(f.to); },
};
const line = createLine({ foot: $("#foot"), listed, over: address.over, seek, toggle: () => view() });
parts.empty(holder, () => { if (line.text) line.clear(); }); // a press on the empty skin puts Find away

/** a window too low for a tall room (a phone on its side): there it stands as a list, and as a skin again when he turns it back */
const low = (id) => !!PLACES[id].tall && innerHeight < 480;
/** the same place as a plain list, or as a skin again. He finds it that way next time too */
function view(list = !address.at.list) { const at = address.at; if (PLACES[at.place].plain || PLACES[at.place].only || low(at.place)) return; if (list) device.set(`list.${at.place}`, true); else device.del(`list.${at.place}`); address.go({ ...at, list }, { swap: true }); }

const base = { store, s, act, ask, world, say, back: address.back, go: address.go, over: address.over, write, view, parts, words, source, device, host, backup: BACKUP, phone, floor: () => line.top, brow: () => (state.textContent ? state.offsetHeight - 20 : 0), touch, less: world.less };

// with the keyboard: coming back, he stands again on the word he left from, or on the thing he comes from
let keys = false, early = null; const stood = new Map(); for (const n of ["keydown", "pointerdown"]) addEventListener(n, () => { keys = n === "keydown"; }, true);
const standsOn = (el) => { const d = el.dataset; return d.id ? `[data-id="${CSS.escape(d.id)}"]` : el.getAttribute("href") ? `[href="${CSS.escape(el.getAttribute("href"))}"]` : d.do ? `[data-do="${CSS.escape(d.do)}"]${d.v ? `[data-v="${CSS.escape(d.v)}"]` : ""}` : ""; };
const again = (r, from) => { const at = stood.get(r.at.hash), id = from?.place === "thing" && from.sub[0]; return at && r.el.querySelector(at) || id && r.el.querySelector(`[data-id="${CSS.escape(id)}"]`); };

async function show(at, how) {
  const id = at.place, place = PLACES[id], my = ++turn;
  if (place.page) { line.set(id, false, false); location.replace(place.page + (at.sub.length ? `#/${at.sub.map(encodeURIComponent).join("/")}` : "")); return; } // a page of its own, for now
  if (place.backup && !BACKUP) { address.go("#/home", { swap: true }); return; }
  if (!at.list && !at.sub.length && how !== "swap" && !place.plain && listed(id)) { address.go({ ...at, list: true }, { swap: true }); return; }
  if (low(id)) at = { ...at, list: true };
  act.leave(); early = null; const old = here, left = old?.at; let r = rooms.get(id); if (left) stood.set(left.hash, old.el.contains(document.activeElement) ? standsOn(document.activeElement) : "");
  if (!r) { const el = holder.querySelector(`[data-place="${id}"]`) || document.createElement("section"); el.className = "room"; el.dataset.place = id; if (!el.parentNode) holder.append(el); r = { id, el, room: null, end: null, used: 0 }; rooms.set(id, r); }
  lately(); here = r; r.used = my; r.at = at; line.set(id, at.list, !place.plain && !place.only && !low(id)); if (old && old !== r) { old.end?.(); old.end = null; old.room?.leave?.(id); old.el.hidden = true; }
  r.el.hidden = false; html.dataset.place = id; html.classList.toggle("dense", at.list || !!place.plain);
  document.title = place.name && id !== "home" ? `${place.name} · MK Launcher` : "MK Launcher";
  try { r.mod ||= (await place.file()).default; } catch (e) { console.error(e); if (turn === my) { if (version.failed()) return; r.el.innerHTML = `<div class="scroll">${parts.says("error", BACKUP ? "This place needs a connection the first time." : "This place did not load.")}<div class="do start">${parts.word("Try again", { act: "again" })}</div></div>`; r.el.querySelector("[data-do=again]").addEventListener("click", () => location.reload()); } return; }
  if (turn !== my) return; r.end ||= store.need(...(place.needs || [])); // after its files: a browser asks a slow PC six things at a time, and the room itself must not be the seventh
  if (!r.room) r.room = r.mod.open({ ...base, el: r.el, id });
  r.room.enter?.({ sub: at.sub, list: at.list, how }); if (how !== "first" && how !== "swap" && !line.busy) (how === "back" && keys && again(r, left) || r.el.querySelector("h1"))?.focus?.({ preventScroll: true });
  if (early) { const e = early; early = null; r.room.key?.(e); } // pressed while the room was still on its way
  world.enter(id, r.mod.matter && !at.list ? (stage) => r.mod.matter(stage, r.room) : null, { keep: r.mod.still });
  line.again(); for (const x of [...rooms.values()].filter((x) => x !== r && x.id !== "home" && x.room).sort((a, b) => b.used - a.used).slice(3)) { x.room.free?.(); x.el.remove(); rooms.delete(x.id); }
}

let flat = innerHeight < 480; addEventListener("resize", () => { if (flat === innerHeight < 480) return; flat = !flat; if (PLACES[address.at.place].tall) show(address.at, "swap"); });

// ---- on Home two quiet words at the edges: what he opened last, one press away; and all his things as a list
const last = $("#last"), form = $("#form"); let lastly = ""; form.addEventListener("click", (e) => { if (e.target.closest("[data-do=view]")) view(); });
function lately() { const r = address.at?.place === "home" && s.recents.reduce((a, b) => (s.byId[b.id] && b.at > (a?.at || 0) ? b : a), null), next = r ? parts.word(`Last: ${s.byId[r.id].name}`, { data: { last: r.id } }) : ""; if (next !== lastly) last.innerHTML = lastly = next; const all = address.at?.place === "home" && !low("home") ? (address.at.list ? "As a skin" : "As a list") : ""; if (form.textContent !== all) form.innerHTML = all && parts.word(all, { act: "view" }); }
last.addEventListener("click", (e) => { const b = e.target.closest("[data-last]"); if (b) act.press(b.dataset.last, { from: { x: e.clientX || 40, y: e.clientY || innerHeight - 60 } }); });

// ---- what the PC says reaches the room he is in
store.on((news) => { lately(); if (news.has("status")) act.woke(); if (news.has("online")) world.cold(s.online === false); if (here?.room) here.room.update?.(news); if (!line.busy || line.text) line.again(); condition(); });
function condition() { // one sentence at the upper edge, only when something is not as usual
  let text = "", link = "";
  if (BACKUP) { text = s.snapAt ? source.bannerText(s.snapAt, Date.now(), keyOver) : ""; if (keyOver && s.snapAt) link = parts.word("New key", { href: "#/connect", cls: "small" }); if (s.back) { text = "Your PC is back."; link = parts.word("Open the launcher", { href: source.liveOrigin() || s.origin, cls: "small" }); } }
  else if (s.online === false) { text = `Your PC is not answering.${s.savedAt ? ` This is how it was ${words.ago(s.savedAt)}.` : ""}`; if (s.backupUrl || source.BACKUP_URL) link = parts.word("Open the backup", { href: s.backupUrl || source.BACKUP_URL, cls: "small", out: true }); }
  else if (store.error("status")) text = `Your PC answers with an error.${s.savedAt ? ` This is how it was ${words.ago(s.savedAt)}.` : ""}`;
  else if (store.late("status") && s.savedAt && Date.now() - s.savedAt > 60e3) text = `Your PC is slow to answer. This is how it was ${words.ago(s.savedAt)}.`; // younger than a minute = as good as now
  else if (s.unsaved) text = "Your PC hasn't saved the last changes yet.";
  const next = text ? `${words.esc(text)} ${link}` : ""; if ((state.dataset.t || "") !== next) { const moved = !state.dataset.t !== !next; state.dataset.t = next; state.innerHTML = next; if (moved && here && address.at.place !== "home") dispatchEvent(new Event("resize")); here?.room?.brow?.(base.brow()); } // the room begins lower or higher now
}

// ---- keys. A letter finds, 1 to 9 open what he keeps close, Alt and a letter goes to a place, Esc goes one step back
addEventListener("keydown", (e) => {
  if (host.isOpen) { if (host.key(e)) e.preventDefault(); return; }
  if (e.defaultPrevented) return; const inField = e.target.matches?.("input, textarea, select, [contenteditable]"), plain = !e.metaKey && !e.ctrlKey && !e.altKey;
  if (e.key === "Escape") { if (here?.room?.key?.(e)) return; e.preventDefault(); if (address.top() || address.at?.place !== "home") address.back(); return; }
  if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === "k") { e.preventDefault(); line.focus(); return; }
  if (e.altKey && !e.ctrlKey && !e.metaKey) { if (e.code === "KeyV") { e.preventDefault(); view(); return; } const id = byKey(e.code); if (id) { e.preventDefault(); address.go({ place: id, sub: [], list: listed(id) }); } return; }
  if (inField || !plain) return; if (here && !here.room && e.key === "Enter") { early = e; return; } if (here?.room?.key?.(e)) { e.preventDefault(); return; }
  if (/^[1-9]$/.test(e.key)) { const id = s.pins[Number(e.key) - 1]; if (id && s.byId[id]) { e.preventDefault(); act.press(id); } return; }
  if (e.key === "/") { e.preventDefault(); line.focus(); return; } if (e.key.length === 1 && e.key !== " ") line.type();
});
document.addEventListener("visibilitychange", () => store.look()); addEventListener("online", () => store.look()); addEventListener("pageshow", (e) => { if (e.persisted) store.look(); });

// ---- the copy that works without the PC: everything comes from the newest snapshot
let busy = false;
var keyOver = false; // GitHub no longer takes the key: he goes on reading the copy, and the upper edge says so (var: condition() may run before this line)
async function snapshot(first = false) {
  if (busy || !source.token()) return; busy = true;
  try { const was = source.snapshotAt(); await source.fetchSnapshot(); if (keyOver) { keyOver = false; condition(); } if (first || source.snapshotAt() !== was) { s.snapAt = source.snapshotAt(); store.again(); condition(); } }
  catch (e) { const what = source.keyEnded(e.code, s.snapAt); if (e.code === "token") { try { sessionStorage.setItem("key.ended", `${e.message}.`); } catch { /* blocked */ } history.replaceState(null, "", "#/connect"); location.reload(); } else if (what === "connect") { say(e.message); address.go("#/connect"); } else if (what === "say") { keyOver = true; condition(); } else if (first) say(s.snapAt ? `${words.esc(e.message)}. This is the copy on this device.` : e.message); } finally { busy = false; }
}
async function backup() {
  html.classList.add("backup"); world.cold(true); if (!source.token()) await source.forget(); // without the key nothing of his is kept, whatever was written last
  if (await source.cachedSnapshot()) s.snapAt = source.snapshotAt();
  if (!source.token() && !/connect/.test(location.hash)) history.replaceState(null, "", "#/connect"); address.first(); condition(); snapshot(true); base.refresh = snapshot;
  setInterval(() => document.visibilityState === "visible" && snapshot(), 300e3);
  const look = async () => { if (document.visibilityState === "visible" && source.liveOrigin()) { const back = await source.probeLive(); if (back !== s.back) { s.back = back; condition(); } } setTimeout(look, s.back ? 120e3 : 45e3); }; setTimeout(look, 4000);
}

addEventListener("error", (e) => console.error(e.message)); // nothing he sees; the console keeps it
const version = createVersion({ free: () => !host.isOpen });
line.set("home", false, true); if (BACKUP) backup(); else { store.remember("apps", "status", "overview", "shots", "history", "github", "pc", "cinema", "plans"); address.first(); }
setTimeout(() => { if (!world.less()) (window.requestIdleCallback || setTimeout)(() => { opening.ready(); world.ready(); }); }, 2500); // so that the first press does not wait for it
window.__front = { opening, store, world, address, act, host, line, get here() { return here; } }; // for the lab
