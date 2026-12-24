// MK News: a page of its own (its address, its icon on the home screen, its guests), made of the launcher's own bones. This file goes from place to place; what each place does stands in its own file.
// ten.js (the headlines), pages.js (one story, every story, repos, saved), prices.js, reels.js (short videos), settings.js, guests.js. The matter lies under the page and comes later: a page without it is the same page.
import * as invite from "./invite.js";
import * as source from "../source.js";
// An invite link carries a guest's key behind the #: it is read and taken out of the address first, before anything else can see or keep it. Only the published copy has guests; the PC's copy just drops it.
const taken = invite.takeInvite(), arrival = source.BACKUP ? taken : null;
import { createWorld } from "../body/world.js";
import * as parts from "../body/parts.js";
import { createVersion } from "../body/version.js";
import { ago, esc, count } from "../body/words.js";
import { createData, isGuest } from "./data.js";
import { read } from "./where.js";
import { createTen } from "./ten.js";
import { createStory, createTopics, createRepos, createSaved } from "./pages.js";
import { createPrices } from "./prices.js";
import { createReels } from "./reels.js";
import { createSettings } from "./settings.js";
import { createGuests } from "./guests.js";
import { createRow } from "../body/row.js";
import { byKey } from "../body/places.js";
import { write } from "../body/address.js";

const $ = (q) => document.querySelector(q), html = document.documentElement, holder = $("#rooms"), told = $("#told"), state = $("#state"), input = $("#seek input"), nav = $("#line"), inner = $("#parts"), { word } = parts;
html.dataset.alive = ""; if (navigator.standalone === true) html.classList.add("ios-app"); // see life.js and body/type.css
const phone = () => innerWidth < 700, world = createWorld({ holder: $("#world"), device: null, phone }), rooms = new Map();
const MAKE = { ten: createTen, s: createStory, topics: createTopics, prices: createPrices, repos: createRepos, reels: createReels, saved: createSaved, settings: createSettings, invite: (ctx, el) => guests.invitePage(el) };
const NAMES = { ten: "", s: "", topics: "Every story", prices: "Prices", repos: "Others' repos", reels: "Short videos", saved: "Saved", settings: "News settings", invite: "Invite someone" };
const PARTS = [["ten", "Top ten"], ["topics", "Stories"], ["prices", "Prices"], ["repos", "Others' repos"], ["reels", "Videos"], ["settings", "News settings"]]; // no word that already means a room of the launcher; // they stand at the upper edge, in the room itself; the row of places below is the launcher's
const row = createRow({ line: nav, href: (id) => (id === "news" ? "#/ten" : `../${write(id)}`) });
let here = null, at = null, hush = 0, screen = false;

const D = createData({ changed, ended: () => guests.show("ended") }), S = D.S;
function changed(what) { if (screen) return; condition(); here?.room.update?.(what); }
function say(text) { clearTimeout(hush); told.textContent = text; told.classList.toggle("on", !!text); if (text) hush = setTimeout(() => told.classList.remove("on"), Math.max(3200, text.length * 70)); }
async function copy(text, done = "Copied.") { try { await navigator.clipboard.writeText(text); say(done); return true; } catch { const a = document.createElement("textarea"); a.value = text; a.readOnly = true; a.className = "unseen"; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand("copy"); } catch { /* no clipboard */ } a.remove(); if (ok) say(done); else window.prompt("Copy this", text); return ok; } }

// ---- words about the news itself
const newest = () => (isGuest() ? source.newsAt() : S.status?.last?.at || 0);
const updated = () => { if (S.checking || S.status?.refreshing) return "Looking for news now."; const t = newest(), n = Object.keys(S.status?.last?.counts || {}).length; return t ? `${n && !isGuest() ? `${count(n, "source")}, looked` : "Looked"} ${ago(t)}.` : ""; };
/** why there is nothing: [one word for the skin, a sentence] */
function nothing() {
  if (isGuest()) return S.offline ? ["Nothing yet", "No connection. The news stays on this device once it has come."] : S.error ? ["Nothing yet", "The news did not come. Try again in a while."] : S.asked ? ["Nothing yet", `${invite.OWNER}'s news fills through the day.`] : ["", "The news is on its way."];
  if (!S.asked) return ["", source.BACKUP ? "Reading the copy." : "Asking your PC."]; if (S.offline) return ["Nothing yet", source.BACKUP ? "The copy did not come. The news stays on this device once it has." : "Your PC is not answering. The news stays on this device once it has come."];
  if (S.error) return ["Nothing yet", S.error]; return S.status?.refreshing ? ["Looking", "The first round takes about a minute."] : ["Nothing yet", "No story has come. The first round takes about a minute."];
}
function condition() { // one sentence at the upper edge, only when something is not as usual
  let text = ""; if (!screen) { if (S.offline && S.items.length) text = isGuest() ? `No connection. This news came ${ago(source.newsAt() || S.feedAt)}.` : source.BACKUP ? "No connection. This is the copy on this device." : `Your PC is not answering. This news came ${ago(S.feedAt)}.`; else if (source.BACKUP && !isGuest() && source.snapshotAt()) text = `Your PC made this copy ${source.whenWords(source.snapshotAt())}.`; }
  if (state.textContent !== text) { const moved = !state.textContent !== !text; state.textContent = text; if (moved) dispatchEvent(new Event("resize")); } world.cold(!!S.offline);
}
async function refresh() {
  if (isGuest()) { const was = source.newsAt(); S.checking = true; changed("status"); try { await source.fetchNews(); S.offline = false; S.repos = {}; await D.all(); say(source.newsAt() > was ? "Fresh news is in." : "Nothing newer."); } catch (e) { if (["token", "access"].includes(e.code)) { S.checking = false; guests.show("ended"); return; } say("Cannot look for news now. Try again in a while."); } S.checking = false; changed("fresh"); return; }
  try { await D.refresh(); say("Looking for news. It takes about a minute."); } catch (e) { say(e.message); }
}

// ---- places
const ctx = { D, S, source, invite, parts, word, esc, count, world, say, copy, phone, less: world.less, isGuest, refresh, updated, nothing, busy: () => document.activeElement === input || html.classList.contains("finding"),
  go: (hash, { swap = false } = {}) => { if (swap) { history.replaceState(null, "", hash); show("swap"); } else location.hash = hash; }, back: () => { if (depth > 0) history.back(); else ctx.go("#/ten", { swap: true }); }, room: (id) => rooms.get(id)?.room, at: () => at, leaveGuest: () => guests.leave(), guest: () => source.guest() };
let depth = 0, was = 0;
const ends = () => { inner.classList.toggle("off", inner.scrollLeft > 2); inner.classList.toggle("end", inner.scrollLeft >= inner.scrollWidth - inner.clientWidth - 2); }; inner.addEventListener("scroll", ends, { passive: true }); addEventListener("resize", ends); inner.addEventListener("focusin", (e) => e.target.scrollIntoView({ block: "nearest", inline: "nearest" }));
function drawLine() { const on = { s: "topics", saved: "settings", invite: "settings" }[at?.place] || at?.place; inner.innerHTML = PARTS.map(([id, name]) => word(name, { href: `#/${id}`, cls: id === on ? "here" : "" })).join(""); inner.querySelector(".here")?.setAttribute("aria-current", "page"); inner.querySelector(".here")?.scrollIntoView({ block: "nearest", inline: "center" }); ends(); nav.hidden = isGuest(); row.set("news"); }
function show(how = "go") {
  if (screen) return; at = read(location.hash); const id = at.place, old = here; let r = rooms.get(id); if (!r) { const el = document.createElement("section"); el.className = "room"; el.dataset.place = `n-${id}`; holder.append(el); r = { id, el, room: MAKE[id](ctx, el) }; rooms.set(id, r); }
  if (old && old !== r) { old.room.leave?.(id); old.el.hidden = true; } here = r; r.el.hidden = false; html.dataset.place = `n-${id}`; html.classList.toggle("dense", !r.room.matter); html.classList.toggle("guest", isGuest()); drawLine(); condition();
  document.title = NAMES[id] ? `${NAMES[id]} · MK News` : "MK News"; if (how !== "back" && how !== "swap" && old !== r) r.el.querySelector(".scroll")?.scrollTo(0, 0); r.room.enter(at, how, old?.id || "", found && how === "back"); found = false; world.enter(id, r.room.matter ? (stage) => r.room.matter(stage) : null);
  if (how === "go" && !ctx.busy()) r.el.querySelector("h1")?.focus({ preventScroll: true });
}

// ---- Find: every story, from anywhere. He types, the word grows large; Esc brings him back where he was
let came = "", kept = "", over = "", found = false; // where he was when he began to type; what he had typed when he opened a story; he is on his way back from Find
function typed() {
  const q = input.value.trim(), begins = !html.classList.contains("finding"); html.classList.toggle("finding", !!q); input.classList.toggle("long", q.length > 9); if (!q) { rooms.get("topics")?.room.find(""); if (came && here?.id === "topics") { came = ""; found = true; history.back(); } came = ""; return; }
  if (here?.id !== "topics") { if (screen) return; came = location.hash || "#/ten"; history.pushState({ depth: ++was }, "", "#/topics"); depth = was; show("find"); } else if (begins) { came = over = location.hash; history.pushState({ depth: ++was }, "", over); depth = was; } here.room.find(q); // typed where every story already stands: Back only closes Find
}
addEventListener("popstate", (e) => { const to = e.state?.depth ?? 0; if (!over || here?.id !== "topics" || location.hash !== over || to >= was) return; was = depth = to; over = came = ""; found = false; if (html.classList.contains("finding")) { input.value = ""; input.blur(); html.classList.remove("finding"); here.room.find(""); } });
function clear() { if (!input.value) { input.blur(); return; } input.value = ""; typed(); input.blur(); }
input.addEventListener("input", typed); parts.keyboard(input); $("#shut").addEventListener("click", clear); parts.empty(holder, () => { if (input.value) clear(); });
input.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); clear(); } else if (e.key === "Enter") { e.preventDefault(); if (input.value.trim() && here?.room.pick?.(e)) input.blur(); } else if (["ArrowDown", "ArrowUp", "PageDown", "PageUp"].includes(e.key) && here?.room.key?.(e)) e.preventDefault(); e.stopPropagation(); });
addEventListener("keydown", (e) => {
  if (e.defaultPrevented || screen) return; const field = e.target.matches?.("input, textarea, select"), plain = !e.metaKey && !e.ctrlKey && !e.altKey; if (e.key === "Escape") { if (row.open) { e.preventDefault(); row.turn(false); return; } if (here?.room.key?.(e)) return; e.preventDefault(); if (field) e.target.blur(); else if (input.value) clear(); else if (at?.place !== "ten") ctx.back(); else if (!isGuest()) location.href = `../${write("home")}`; return; } // from the first page of the news it goes home, as everywhere
  if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === "k") { e.preventDefault(); input.focus(); return; } if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !field && here?.room.undo) { e.preventDefault(); here.room.undo(); return; }
  if (e.altKey && !e.ctrlKey && !e.metaKey && !isGuest()) { const to = byKey(e.code); if (to) { e.preventDefault(); location.href = to === "news" ? "#/ten" : `../${write(to)}`; } return; } // the same keys as in the launcher
  if (field || !plain) return; if (here?.room.key?.(e)) { e.preventDefault(); return; } if (e.key === "/") { e.preventDefault(); input.focus(); return; } if (e.key.length === 1 && e.key !== " " && !e.target.closest?.("[data-own]")) input.focus();
});
addEventListener("hashchange", () => { // an invite opened where the news is already open only changes what is behind the #: the page does not load again
  const next = invite.takeInvite(); if (next) { if (source.BACKUP) guests.open(next); return; } if (location.hash && !location.hash.startsWith("#/")) return; const to = history.state?.depth; const back = to != null && to < was; if (to == null) { was += 1; history.replaceState({ depth: was }, ""); } else was = to; depth = was; if (html.classList.contains("finding") && read(location.hash).place !== "topics") { kept = read(location.hash).place === "s" ? input.value : ""; input.value = ""; input.blur(); html.classList.remove("finding"); found ||= !!came; came = ""; } show(back ? "back" : "go"); if (back && kept && here?.id === "topics") { input.value = kept; kept = ""; html.classList.add("finding"); here.room.find(input.value.trim()); } });

// ---- guests: their screens take the whole page (guests.js)
const guests = createGuests({ ...ctx, screen(on) { screen = on; html.classList.toggle("screen", on); html.classList.toggle("guest", isGuest()); if (on) { here?.room.leave?.(""); if (here) here.el.hidden = true; here = null; html.dataset.place = "n-guest"; html.classList.add("dense"); world.enter("guest", null); condition(); } }, start, startGuest });
async function startGuest() { // his copy of the news, read with the guest's own key
  guests.close(); D.fromDevice(); show("first"); let off = false; try { await source.fetchNews(); } catch (e) { if (["token", "access"].includes(e.code)) { guests.show("ended"); return; } off = true; }
  await D.all(); if (screen) return; S.offline ||= off; changed("fresh"); drawLine();
}
async function start() { // his own: the PC, or the backup's snapshot
  guests.close(); D.fromDevice(); show("first"); await D.all(); changed("all"); if (S.status?.refreshing) D.watch(); D.loadRepos("today");
}
const again = () => { if (!screen && !document.hidden) D.again(isGuest() ? () => source.fetchNews() : null); }; document.addEventListener("visibilitychange", again); for (const type of ["online", "pageshow"]) addEventListener(type, again); setInterval(() => { if (S.offline) again(); }, 20000);
history.replaceState({ depth: 0 }, "");
createVersion({ url: "../sw.js", free: () => false }); // the news never loads itself again while he may be reading
if (arrival) guests.open(arrival); else if (isGuest()) startGuest(); else if (source.BACKUP && !source.token()) guests.show(source.guest()?.left ? "left" : "paste"); else start();
window.__news = { D, world, rooms, get here() { return here; } }; // for the lab
