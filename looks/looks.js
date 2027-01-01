// Looks: his own apps, alive, under his own hands. He sees, taps, compares, keeps. A page of its own (like the news), made of the launcher's letters.
// Three places: #/ the two living screens and the wall, #/<app> one app with five words under the thumb, #/two/<a>/<b> two kept looks side by side.
// Nothing here can publish: "This one" only marks his pick on his PC, and says so.
import { BACKUP } from "../source.js";
import * as D from "./draft.js";
import { createFrame } from "./frame.js";

const $ = (q, from = document) => from.querySelector(q), all = (q, from = document) => [...from.querySelectorAll(q)], html = document.documentElement;
const page = $("#page"), layer = $("#screens"), over = $("#over"), told = $("#told"), esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
html.dataset.alive = ""; if (navigator.standalone === true) html.classList.add("ios-app");
const phone = () => innerWidth < 800 && (innerHeight > 480 || document.activeElement?.tagName === "TEXTAREA"); // a keyboard that comes up does not make a PC of it
const STORE = "mkl.looks.v1", kept = (() => { try { return JSON.parse(localStorage.getItem(STORE)) ?? {}; } catch { return {}; } })();
const S = { data: null, why: "", open: "", at: { place: "home" }, chosen: "", pairing: "", apps: {}, picked: null, held: false, title: "" };
let R = null; const frames = new Map(); // the rules come from his PC, beside the lists they read
let hush = 0, note = ""; const quiet = () => { note = ""; told.classList.remove("on"); named(); };
const say = (text, ms = Math.max(2600, text.length * 75)) => { clearTimeout(hush); if (S.at.place === "app") { note = text; named(); } else { told.textContent = text; told.classList.toggle("on", !!text); } if (text) hush = setTimeout(quiet, ms); };
/** the one line under the room's name: what the app wears; what just happened stands there for a moment; nothing of it ever lies over the app */
function named() { const el = $(".named", page); if (!el || S.at.place !== "app") return; const a = mine(), text = S.held ? "Today" : note || S.title || D.nameOf(appOf(S.at.app), a.state.look); if (el.textContent !== text) el.textContent = text; el.classList.toggle("note", !!note && !S.held); }

// ---- his PC
async function api(path, body) {
  let r; try { r = await fetch(path, { cache: "no-store", headers: { "X-MKL": "1", ...(body ? { "Content-Type": "application/json" } : {}) }, ...(body ? { method: "POST", body: JSON.stringify(body) } : {}) }); } catch { throw new Error("Your PC is not answering."); }
  const got = await r.json().catch(() => null); if (!r.ok || !got) throw new Error(r.status === 413 ? "That is too much to keep at once." : got?.error || "Your PC could not do that."); return got;
}
async function begin() {
  if (BACKUP) { S.why = "Your apps live on your PC. Open Looks there."; return go(); }
  try { [S.data, R] = await Promise.all([api("/api/looks"), import("/api/looks/inside/rules.js")]); S.why = S.data.available ? "" : "The apps are not on this PC yet."; } catch (e) { S.why = e.message; }
  for (const app of S.data?.apps ?? []) { const was = kept[app.id] ?? {}, state = D.start(app, was.look); S.apps[app.id] = { state: { ...state, at: was.at ?? -1 }, room: was.room ?? app.start ?? "", language: was.language === "ar" ? "ar" : "en", screen: was.screen === "pc" || was.screen === "phone" ? was.screen : phone() ? "phone" : "pc" }; }
  go();
}
const save = () => { try { localStorage.setItem(STORE, JSON.stringify({ hint: kept.hint, ...Object.fromEntries(Object.entries(S.apps).map(([id, a]) => [id, { look: a.state.look, at: a.state.at, room: a.room, language: a.language, screen: a.screen }])) })); } catch { /* this browser keeps nothing: it lasts for this visit */ } };
const appOf = (id) => S.data?.apps.find((a) => a.id === id), mine = (id = S.at.app) => S.apps[id], worldNow = (id = S.at.app) => D.worldOf(appOf(id), mine(id).state.look.world), roomIn = (world, id) => world.rooms.find((r) => r.id === id) ?? world.rooms.find((r) => !r.door) ?? world.rooms[0], roomNow = (id = S.at.app) => roomIn(worldNow(id), mine(id).room);
const wall = () => S.data?.kept ?? [], keptTwin = (id = S.at.app) => wall().find((k) => k.app === id && D.same(k, mine(id).state.look));

function frameOf(id) {
  if (!frames.has(id)) frames.set(id, createFrame({ app: appOf(id), holder: layer, withOf: R.withOf, says: (e) => heard(id, e) }));
  return frames.get(id);
}
const showApp = (id) => { const a = mine(id); return frameOf(id).show({ look: a.state.look, room: roomNow(id).id, language: a.language }).then(() => { if (S.at.app === id && S.open === "words") frameOf(id).ask({ do: "pick", on: true }); }); };
/** a world he may tap next stands ready behind this one (one that lives in the same pages needs nothing) */
const ready = (look) => { const id = S.at.app, app = appOf(id), whole = D.whole(app, look), world = D.worldOf(app, whole.world); frameOf(id).prepare(whole, roomIn(world, mine(id).room).id, mine(id).language); };
const readyNext = () => { const app = appOf(S.at.app), set = D.setsOf(app)[mine().state.at + 1]; if (set && set.world !== worldNow().id) ready(set); };

// ---- places
const read = () => { const [a, b, c] = D.parts(location.hash); return a === "two" && b && c ? { place: "two", a: b, b: c } : a && appOf(a) ? { place: "app", app: a } : { place: "home" }; };
let pair = [];
function go() {
  const was = S.at; if (was.app && S.open === "words") frames.get(was.app)?.ask({ do: "pick", on: false }); layer.style.translate = ""; clearTimeout(hush); note = ""; S.title = ""; S.held = false; html.classList.remove("held"); told.classList.remove("on"); S.at = read(); S.open = ""; S.picked = null; over.replaceChildren(); for (const f of pair) f.end(); pair = [];
  html.dataset.place = S.at.place; html.classList.toggle("phone", phone()); document.title = S.at.app ? `${appOf(S.at.app).name} · Looks` : "Looks";
  if (S.why || !S.data) { page.innerHTML = `<section class="home"><header><a class="word" href="../">Launcher</a></header><h1 tabindex="-1">Looks</h1><p class="why" role="status">${esc(S.why || "Asking your PC.")}</p>${S.why && !BACKUP ? `<button type="button" class="word big" data-do="again">Try again</button>` : ""}</section>`; return; }
  ({ home, app: tryOn, two })[S.at.place]({ from: was }); if (was.place !== S.at.place || was.app !== S.at.app) $("h1", page)?.focus({ preventScroll: true });
}
addEventListener("hashchange", go);

// ---- first screen: the apps, alive, and the wall
const small = (world, c, tall) => { const d = R.dots(world, { colour: c.id }); if (c.picture) return `<img class="sky" src="/api/looks/samples/${tall ? "tall-" : ""}${esc(c.picture)}" alt="" style="background:${d[0]}">`; return `<span class="sky" style="--a:${d[0]};--b:${d[1]};--c:${d[2]}"></span>`; };
const dots = (k) => { const app = appOf(k.app), world = D.worldOf(app, k.world), c = R.dots(world, k); return `--a:${c[0]};--b:${c[1]};--c:${c[2]}`; };
const nameOf = (k) => D.nameOf(appOf(k.app), k);
function home({ from } = {}) {
  const shape = phone() ? "phone" : "pc", bare = !wall().length;
  page.innerHTML = `<section class="home${bare ? " bare" : ""}"><header><a class="word" href="../">Launcher</a></header><h1 tabindex="-1">Looks</h1>
    <div class="apps ${shape}">${S.data.apps.map((a) => `<a href="#/${a.id}" class="app"><span class="slot"></span><strong>${esc(a.name)}</strong></a>`).join("")}</div><section class="wall" aria-label="Kept looks"></section></section>`;
  S.data.apps.forEach((a, i) => { const f = frameOf(a.id); f.still(true); f.lay(all(".slot", page)[i], { screen: shape, grow: bare && shape === "pc", glide: !!f.box.dataset.scale }); showApp(a.id); });
  for (const [id, f] of frames) if (!appOf(id)) f.hide();
  drawWall(); follow(); if (from?.place === "two") $(".look[aria-pressed=true]", page)?.scrollIntoView({ block: "center" }); // back to the two he held side by side
}
function drawWall() {
  const el = $(".wall", page); if (!el) return; const list = wall(); if (!!list.length === $(".home", page).classList.contains("bare")) return home(); const one = list.find((k) => k.id === S.chosen) ?? list.find((k) => k.mine) ?? list[0]; S.chosen = one?.id ?? "";
  if (!list.length) { el.innerHTML = `<p class="hint">Open one. Then press Surprise me.</p>`; over.replaceChildren(); return; }
  const picks = list.filter((k) => k.mine);
  el.innerHTML = `<h2>Kept</h2>${picks.length ? `<p class="honest">${picks.map((k) => `<b>${esc(appOf(k.app)?.name)}: ${esc(nameOf(k))}.</b>`).join(" ")} Claude builds it in, tests it and puts it online. Until then nothing changes for visitors.</p>` : ""}
    <div class="looks">${list.map((k) => `<button type="button" class="look ${k.screen}" data-look="${esc(k.id)}" aria-pressed="${k.id === S.chosen}" aria-label="${esc(`${nameOf(k)}, ${appOf(k.app)?.name}${k.mine ? ", your pick" : ""}`)}">${k.picture ? `<img src="/api/looks/picture?id=${esc(k.id)}" alt="" loading="lazy">` : small(D.worldOf(appOf(k.app), k.world), D.worldOf(appOf(k.app), k.world).colours.find((c) => c.id === k.colour) ?? {}, k.screen === "phone")}<small>${esc(nameOf(k))}</small>${k.mine ? "<em>This one</em>" : ""}</button>`).join("")}</div>`;
  see(); const others = list.length > 1; // what can be done with the one he touched stands under the thumb
  over.innerHTML = S.pairing ? `<nav class="acts" aria-label="Side by side"><p>Tap another one.</p><button type="button" class="word" data-do="unpair">Not now</button></nav>`
    : `<nav class="acts" aria-label="${esc(nameOf(one))}"><button type="button" class="word" data-do="open">Open</button><button type="button" class="word" data-do="pick" aria-pressed="${!!one.mine}">This one</button>${others ? `<button type="button" class="word" data-do="pair">Side by side</button>` : ""}<button type="button" class="word quiet" data-do="drop">Take away</button></nav>`;
}
/** what can be done with the chosen one stands there only while he sees it */
let seeing = null; function see() { seeing?.disconnect(); over.classList.toggle("away", !S.pairing); const one = $(".look[aria-pressed=true]", page); if (!one || S.pairing) return; seeing = new IntersectionObserver((all) => over.classList.toggle("away", !S.pairing && all.at(-1).intersectionRatio < .3), { root: $("#scroll"), threshold: [0, .3, .6] }); seeing.observe(one); }
let looking = 0; // pictures are made on his PC, one after the other: the wall looks again until they are there
function follow() { clearTimeout(looking); if (!S.data?.kept.some((k) => !k.picture) || S.data.making === false) return; looking = setTimeout(async () => { try { const got = await api("/api/looks"); S.data.making = got.making; const news = JSON.stringify(got.kept) !== JSON.stringify(S.data.kept); S.data.kept = got.kept; if (news && S.at.place === "home") drawWall(); } catch { /* it asks again */ } follow(); }, 2500); }
function openKept(k) { const a = mine(k.app); if (!a) return; a.state = { ...D.change(appOf(k.app), a.state, { world: k.world, letters: k.letters, colour: k.colour, light: k.light, size: k.size, words: k.words }), at: a.state.at }; a.room = k.room; a.language = k.language; a.screen = phone() ? "phone" : k.screen; save(); location.hash = `#/${k.app}`; }
async function press(what, body, done) { try { const got = await api(`/api/looks/${what}`, body); S.data.kept = got.kept; S.data.making = true; done?.(got); follow(); return got; } catch (e) { say(e.message); return null; } }

// ---- one app, and five words
const WORDS = [["letters", "Letters"], ["colour", "Colour"], ["light", "Light"], ["size", "Size"], ["words", "Words"]];
/** only what can really be chosen here: the second light when it is there, colours where a world has more than its own */
const openWords = () => { const w = worldNow(), has = { letters: w.letters.length > 1, colour: w.colours.length > 1, light: appOf(S.at.app).worlds.length > 1, size: w.size[1] > w.size[0], words: true }; return WORDS.filter(([id]) => has[id]); };
const five = () => openWords().map(([id, name], i) => `<button type="button" class="word" data-open="${id}" aria-expanded="false" aria-keyshortcuts="${i + 1}"><span>${name}</span><small></small></button>`).join("");
/** another world may have other words; what lies open stays open */
function refive() { const nav = $(".five", page), ids = openWords().map(([id]) => id).join(); if (!nav || nav.dataset.ids === ids) return; nav.dataset.ids = ids; const tray = $(".tray", page); $(".hand", page).prepend(tray); nav.innerHTML = five(); if (!S.open) return; if (!ids.split(",").includes(S.open)) { S.open = ""; tray.hidden = true; } else if (!phone()) $(`[data-open=${S.open}]`, page).after(tray); else nav.before(tray); }
function tryOn() {
  const app = appOf(S.at.app), f = frameOf(app.id);
  page.innerHTML = `<section class="try"><h1 class="unseen" tabindex="-1">${esc(app.name)}</h1>
    <header><a class="word back" href="#/" aria-label="Back to Looks">Looks</a><div class="step"><button type="button" class="word arrow" data-do="before" aria-label="Room before">‹</button><b id="room" aria-live="polite"></b><button type="button" class="word arrow" data-do="after" aria-label="Next room">›</button></div>
      <button type="button" class="word" data-do="language"></button><button type="button" class="word" data-do="screen"></button></header><p class="named" role="status" aria-live="polite"></p>
    <div class="stage"><div class="slot"></div></div>
    <div class="hand"><div class="tray" hidden></div><nav class="five" aria-label="What to change"></nav>
      <div class="do"><button type="button" class="word quiet" data-do="undo" aria-keyshortcuts="U">Undo</button><button type="button" class="word surprise" data-do="surprise" aria-keyshortcuts="S">Surprise me</button><button type="button" class="word" data-do="keep" aria-keyshortcuts="K">Keep</button></div>
      <button type="button" class="word today" data-hold aria-keyshortcuts="T">Hold: today</button></div></section>`;
  for (const [id, other] of frames) if (id !== app.id) other.hide();
  f.still(false); sync(); place(true); showApp(app.id).then(() => f.ahead(mine(app.id).state.look.world)); // the words first: they say how much room is left for the app
}
/** said once: after his first change, when nothing lies open */
let hinting = 0; function hint() { clearTimeout(hinting); if (kept.hint || S.open || S.at.place !== "app" || !D.canUndo(mine().state)) return; hinting = setTimeout(() => { if (S.open || S.at.place !== "app" || kept.hint) return; kept.hint = 1; save(); say("Hold the app: how it is today.", 5200); }, 2200); }
function place(glide = false) {
  if (S.at.place === "app") { const a = mine(), f = frameOf(S.at.app); $(".stage", page).dataset.screen = a.screen; f.lay($(".stage .slot", page), { screen: a.screen, grow: true, glide }); }
  else if (S.at.place === "two") pair.forEach((p) => p.relay()); else for (const f of frames.values()) f.relay();
}
/** everything on the page that says how things stand now */
function sync() {
  if (S.at.place !== "app") return; const app = appOf(S.at.app), a = mine(), look = a.state.look, world = worldNow(), twin = keptTwin(); refive(); named(); hint();
  const room = $("#room"); room.textContent = roomNow().name; room.toggleAttribute("data-long", roomNow().name.length > 8); for (const b of all(".arrow", page)) b.disabled = world.rooms.length < 2; const lang = $("[data-do=language]", page), screen = $("[data-do=screen]", page); lang.textContent = a.language === "ar" ? "EN" : "ع"; lang.setAttribute("aria-label", a.language === "ar" ? "English" : "Arabic"); lang.lang = a.language === "ar" ? "en" : "ar"; screen.textContent = a.screen === "pc" ? "Phone" : "PC";
  const letters = world.letters.find((l) => l.id === look.letters), colour = world.colours.find((c) => c.id === look.colour), now = { letters: letters?.name, colour: colour?.name, light: world.name, size: `${Math.round(look.size * 100)}%`, words: look.words.length || "" };
  for (const b of all("[data-open]", page)) { b.setAttribute("aria-expanded", String(b.dataset.open === S.open)); $("small", b).textContent = now[b.dataset.open] ?? ""; }
  $("[data-do=undo]", page).disabled = !D.canUndo(a.state); const keep = $("[data-do=keep]", page); keep.textContent = !twin ? "Keep" : twin.mine ? "Yours" : "This one"; keep.classList.toggle("mine", !!twin?.mine);
  const tray = $(".tray", page); if (tray.hidden) return;
  for (const b of all("[data-choose]", tray)) { const [key, id] = b.dataset.choose.split(":"); b.setAttribute("aria-checked", String(look[key] === id)); }
  const light = $("#light", tray); if (light) { light.style.setProperty("--strip", `linear-gradient(90deg, ${R.strip(world, look.colour).join(", ")})`); if (document.activeElement !== light || !S.drawing) light.value = look.light ?? R.lightOf(world, look.colour); light.style.setProperty("--now", R.dots(world, look)[2]); }
  const size = $("#size", tray); if (size && !S.drawing) size.value = look.size;
}
/** put it on: the app first, then the words around it */
function wear() { frameOf(S.at.app).wear(mine().state.look); save(); sync(); }
function change(more, opts) { const a = mine(); a.state = D.change(appOf(S.at.app), a.state, more, opts); if (more.world) { const f = frameOf(S.at.app); showApp(S.at.app).then(() => f.ahead(more.world)); save(); sync(); } else wear(); }

const aa = (l) => !l.sample ? "" : `font-family:'${esc(l.sample[0])}',sans-serif;font-weight:${l.sample[1]}`;
const TRAYS = {
  letters: (world) => `<div class="samples" role="radiogroup" aria-label="Letters">${world.letters.map((l) => `<button type="button" role="radio" class="sample" data-choose="letters:${l.id}"><span class="aa" style="${aa(l)}">Aa <i lang="ar">أهلا</i></span><small>${esc(l.name)}</small></button>`).join("")}</div>`,
  colour: (world) => `<div class="samples skies" role="radiogroup" aria-label="Colour">${world.colours.map((c) => `<button type="button" role="radio" class="sample" data-choose="colour:${c.id}">${small(world, c)}<small>${esc(c.name)}</small></button>`).join("")}</div>${world.light ? `<label class="slide"><span class="unseen">The one light</span><input type="range" id="light" min="0" max="359" step="1"></label>` : ""}`,
  light: () => `<div class="samples worlds" role="radiogroup" aria-label="Light">${appOf(S.at.app).worlds.map((w) => `<button type="button" role="radio" class="sample" data-choose="world:${w.id}">${small(w, w.colours[0])}<small>${esc(w.name)}</small></button>`).join("")}</div>`,
  size: (world) => `<label class="slide aas"><span aria-hidden="true">Aa</span><input type="range" id="size" aria-label="Size of the letters" min="${world.size[0]}" max="${world.size[1]}" step="0.01"><span aria-hidden="true">Aa</span></label>`,
  words: () => { const n = mine().state.look.words.length; return S.picked ? wordsOf(S.picked) : `<p class="tap">Tap a sentence.</p>${n ? `<button type="button" class="word quiet" data-do="oldwords">Old words back</button>` : ""}`; },
};
function wordsOf(p) {
  const words = mine().state.look.words, field = (language, old) => (old ? `<label class="new" lang="${language}" dir="${language === "ar" ? "rtl" : "ltr"}"><span>${esc(old)}</span><textarea rows="1" maxlength="${D.LONG}" data-old="${esc(old)}" data-language="${language}" aria-label="${language === "ar" ? "Arabic" : "English"}" spellcheck="false" autocomplete="off">${esc(D.saidOf(words, language, old) || old)}</textarea></label>` : "");
  const other = p.language === "ar" ? "en" : "ar"; return `${field(p.language, p.old)}${field(other, p.twin)}<p class="fits" role="status"></p><button type="button" class="word" data-do="said">Done</button>`;
}
function openTray(id) {
  const tray = $(".tray", page), was = S.open; S.open = was === id ? "" : id; if (was === "words" || S.open === "words") { S.picked = null; frameOf(S.at.app).ask({ do: "pick", on: S.open === "words" }); } lift(null);
  if (!S.open) { tray.hidden = true; $(".hand", page).prepend(tray); } else { fill(); if (!phone()) $(`[data-open=${S.open}]`, page).after(tray); else $(".five", page).before(tray); tray.hidden = false; tray.dataset.is = S.open; }
  sync(); if (S.open === "letters") lettersHere(); if (S.open === "light") for (const w of appOf(S.at.app).worlds) if (w.id !== worldNow().id) ready({ world: w.id }); $("[aria-checked=true]", tray)?.scrollIntoView({ block: "nearest", inline: "center" });
}
const fill = () => { $(".tray", page).innerHTML = TRAYS[S.open](worldNow()); for (const t of all("textarea", page)) grow(t); };
const grow = (t) => { t.style.height = "auto"; t.style.height = `${t.scrollHeight}px`; };
const fonts = new Set(); // the samples are drawn in the letters themselves
function lettersHere() { for (const l of worldNow().letters) { if (!l.sample || fonts.has(l.sample[0])) continue; fonts.add(l.sample[0]); for (const f of (l.sampleFaces ?? l.faces).filter((x) => x.family === l.sample[0])) { const face = new FontFace(f.family, `url(/api/looks/fonts/${f.file})`, { weight: f.weight, unicodeRange: f.for === "ar" ? "U+0600-06FF,U+0750-077F,U+FB50-FDFF,U+FE70-FEFC" : "U+0000-02FF" }); document.fonts.add(face); face.load().catch(() => {}); } } }

// after a hard flick the browser swallows the next tap, as if it had to stop a list: here that tap still counts
let flicked = -1e4, clicked = 0, given = -1e4, pressed = null; const CAN = "[data-do], [data-open], [data-choose]";
const under = (e) => document.elementFromPoint(e.clientX, e.clientY)?.closest(CAN);
document.addEventListener("click", (e) => { clicked = performance.now(); if (e.isTrusted && clicked - given < 700) { e.preventDefault(); e.stopImmediatePropagation(); } }, true); document.addEventListener("pointercancel", () => { pressed = null; }, true);
document.addEventListener("pointerdown", (e) => { const at = performance.now(); given = -1e4; pressed = e.pointerType === "touch" && at - flicked < 2500 ? { b: under(e), at } : null; }, true);
document.addEventListener("pointerup", (e) => { const was = pressed; pressed = null; if (!was?.b || performance.now() - was.at > 450 || under(e) !== was.b) return; setTimeout(() => { if (clicked < was.at && was.b.isConnected) { was.b.click(); given = performance.now(); } }, 90); }, true);
// ---- what the app itself says
function heard(id, e) {
  if (S.at.place !== "app" || S.at.app !== id) return;
  if (e.says === "room") { frameOf(id).went(e.hash); const room = D.roomOf(worldNow(), e.hash); if (room && room !== mine().room && !roomNow().door) { mine().room = room; save(); sync(); } if (S.open === "words" && S.picked) { S.picked = null; fill(); lift(null); } }
  if (e.says === "held" || e.says === "let") { S.held = e.says === "held"; html.classList.toggle("held", S.held); named(); }
  if (e.says === "flick") flicked = performance.now(); if (e.says === "swipe") step(e.by);
  if (e.says === "key") key({ code: e.code, repeat: e.repeat, type: e.type, target: null, preventDefault() {} });
  if (e.says === "shut" && S.open === "words") openTray("words");
  if (e.says === "failed") say("This app did not open. Go back and try again.");
  if (e.says === "picked") { if (S.open !== "words") return; /* he shut the words before the app answered */ if (!e.old) return say("Tap right on the words."); S.picked = e; fill(); sync(); lift(e.box); const first = $("textarea", page); if (first && !phone()) { first.focus(); first.select(); } }
}
/** the sentence he changes stays in sight above the tray and above the phone's keyboard */
function lift(box) { const stage = $(".stage", page); if (!stage) return; S.box = box; if (!box || !phone()) { layer.style.translate = ""; return; } const scale = Number(frameOf(S.at.app).box.dataset.scale) || 1, top = stage.getBoundingClientRect().top, tray = $(".tray", page).getBoundingClientRect().top; const low = top + box.bottom * scale + 14, up = Math.max(0, Math.min(low - tray, top + box.top * scale - top - 10)); layer.style.translate = up > 1 ? `0 ${-Math.round(up)}px` : ""; }
let judging = 0;
function typed(t) {
  grow(t); const { old, language } = t.dataset, a = mine(), words = D.say(a.state.look.words, { language, room: roomNow().id, old, text: t.value });
  if (!S.writing) { S.writing = true; a.state = D.mark(a.state); } a.state = { ...a.state, look: { ...a.state.look, words } }; save();
  const turn = ++judging, f = frameOf(S.at.app); clearTimeout(S.later); S.later = setTimeout(() => wear(), 350);
  if (language === a.language) f.ask({ do: "say", old, text: t.value.replace(/\s+/g, " ").trim() }).then((got) => { if (turn !== judging) return; const p = $(".fits", page); if (p) p.textContent = got.why ? D.WHY[got.why] : ""; if (got.box) lift(got.box); });
  sync();
}

// ---- steps and presses
function step(by) { const a = mine(), rooms = worldNow().rooms; if (rooms.length < 2) return; const at = rooms.findIndex((r) => r.id === roomNow().id), next = rooms[(at + by + rooms.length) % rooms.length]; a.room = next.id; S.picked = null; if (S.open === "words") fill(); lift(null); save(); sync(); showApp(S.at.app); }
const DO = {
  again: () => { S.why = ""; go(); begin(); }, before: () => step(-1), after: () => step(1),
  language: () => { const a = mine(); a.language = a.language === "ar" ? "en" : "ar"; S.picked = null; if (S.open === "words") fill(); save(); sync(); showApp(S.at.app); },
  screen: () => { const a = mine(); a.screen = a.screen === "pc" ? "phone" : "pc"; save(); sync(); place(true); },
  surprise: () => { const a = mine(), was = a.state.look.world, got = D.surprise(appOf(S.at.app), a.state); a.state = got.state; if (a.state.look.world !== was) showApp(S.at.app); wear(); if (S.open && S.open !== "words") fill(); sync(); S.title = got.at < got.of ? `${got.name}, ${got.at + 1} of ${got.of}` : "As it is today"; note = ""; named(); readyNext(); },
  undo: () => { const a = mine(), was = a.state.look.world; a.state = D.undo(a.state); S.title = ""; if (a.state.look.world !== was) showApp(S.at.app); wear(); if (S.open) { fill(); sync(); } },
  keep: async () => { const id = S.at.app, a = mine(), twin = keptTwin(); if (twin) { DO.mark(twin); return; } const got = await press("keep", { app: id, ...a.state.look, room: roomNow().id, language: a.language, screen: a.screen }); if (got) { S.chosen = got.id; sync(); say("Kept. It hangs in Looks."); } },
  mark: async (k) => { const on = !k.mine, before = S.data.kept, show = () => { if (S.at.place === "home") drawWall(); else if (S.at.place === "app") sync(); else signs(); }; S.data.kept = before.map((x) => (x.app === k.app ? { ...x, mine: on && x.id === k.id } : x)); show(); if (!(await press("pick", { id: k.id, on }))) { S.data.kept = before; show(); } else { S.chosen = k.id; say(on ? (phone() ? "Your pick. Claude builds it in." : "Your pick. Claude builds it in, tests it and puts it online.") : "No pick any more.", on ? 7000 : 2600); if (S.at.place === "home") drawWall(); else if (S.at.place === "app") sync(); else signs(); } },
  said: () => { S.picked = null; S.writing = false; wear(); fill(); lift(null); frameOf(S.at.app).ask({ do: "pick", on: true }); }, oldwords: () => { change({ words: [] }); fill(); },
  open: () => { const k = wall().find((x) => x.id === S.chosen); if (k) openKept(k); }, pick: () => { const k = wall().find((x) => x.id === S.chosen); if (k) DO.mark(k); },
  pair: () => { S.pairing = S.chosen; drawWall(); }, unpair: () => { S.pairing = ""; drawWall(); },
  drop: async () => { const id = S.chosen; if (!(await press("drop", { id }))) return; S.chosen = ""; drawWall(); told.innerHTML = `Taken away. <button type="button" class="word" data-back="${esc(id)}">Put back</button>`; told.classList.add("on"); clearTimeout(hush); hush = setTimeout(() => told.classList.remove("on"), 9000); },
};
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-do], [data-open], [data-choose], [data-look], [data-back], [data-one]"); if (!b || b.disabled) return; if (!b.dataset.back) { clearTimeout(hush); quiet(); } // what he does next is never under an old message
  if (b.dataset.do) DO[b.dataset.do](); else if (b.dataset.open) openTray(b.dataset.open);
  else if (b.dataset.choose) { const [key, id] = b.dataset.choose.split(":"); S.title = ""; change({ [key]: id }); }
  else if (b.dataset.back) press("back", { id: b.dataset.back }, () => { S.chosen = b.dataset.back; told.classList.remove("on"); if (S.at.place === "home") drawWall(); });
  else if (b.dataset.one) DO.mark(wall().find((k) => k.id === b.dataset.one));
  else if (S.pairing) { const a = S.pairing, z = b.dataset.look; S.pairing = ""; if (a !== z) location.hash = `#/two/${a}/${z}`; else drawWall(); }
  else if (S.chosen === b.dataset.look) DO.open(); else { S.chosen = b.dataset.look; drawWall(); $(`[data-look="${CSS.escape(S.chosen)}"]`, page)?.focus({ preventScroll: true }); }
});
// sliders: the step is taken when his finger comes down, every point between is only shown
page.addEventListener("input", (e) => { const t = e.target; if (t.tagName === "TEXTAREA") return typed(t); if (t.type !== "range") return; if (!S.drawing) { S.drawing = true; mine().state = D.mark(mine().state); S.title = ""; } change(t.id === "light" ? { light: Number(t.value) } : { size: Number(t.value) }, { step: false }); });
page.addEventListener("change", (e) => { if (e.target.type === "range") { S.drawing = false; sync(); } });
page.addEventListener("focusout", (e) => { if (e.target.tagName === "TEXTAREA") S.writing = false; });
page.addEventListener("keydown", (e) => { if (e.target.tagName === "TEXTAREA" && (e.key === "Enter" || e.key === "Escape")) { e.preventDefault(); e.stopPropagation(); DO.said(); } });
// radios go with the arrow keys, as everywhere
page.addEventListener("keydown", (e) => { const b = e.target.closest?.("[role=radio]"); if (!b || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return; e.preventDefault(); e.stopPropagation(); const row = all("[role=radio]", b.parentElement), next = row[(row.indexOf(b) + (/Right|Down/.test(e.key) ? 1 : -1) + row.length) % row.length]; next.focus(); next.click(); });
const hold = (on) => { if (S.at.place !== "app" || S.held === on) return; S.held = on; html.classList.toggle("held", on); named(); frameOf(S.at.app).ask({ do: "today", on }); };
page.addEventListener("pointerdown", (e) => { if (e.target.closest("[data-hold]")) hold(true); }); for (const n of ["pointerup", "pointercancel"]) addEventListener(n, () => { if (S.held && !S.keyed) hold(false); });
page.addEventListener("keydown", (e) => { if (e.target.closest("[data-hold]") && /^(Enter|Space)$/.test(e.code) && !e.repeat) { e.preventDefault(); S.keyed = true; hold(true); } }); page.addEventListener("keyup", (e) => { if (e.target.closest("[data-hold]") && S.keyed) { S.keyed = false; hold(false); } });
function key(e) {
  if (e.target?.closest?.("input, textarea") || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === "KeyT" && S.at.place === "app") { if (e.type === "keydown" && !e.repeat) { S.keyed = true; hold(true); } if (e.type === "keyup") { S.keyed = false; hold(false); } return; }
  if (e.type !== "keydown" || (e.repeat && !/^Arrow/.test(e.code))) return; const to = (fn) => { e.preventDefault(); fn(); };
  if (e.code === "Escape") return to(() => { if (S.pairing) DO.unpair(); else if (S.at.place === "app" && S.open) openTray(S.open); else if (S.at.place !== "home") location.hash = "#/"; });
  if (S.at.place === "two") { if (/^Arrow(Left|Right)$/.test(e.code)) to(() => both(e.code === "ArrowRight" ? 1 : -1)); return; }
  if (S.at.place !== "app") return; const n = /^Digit([1-5])$/.exec(e.code); if (n) { const b = all("[data-open]", page)[n[1] - 1]; if (b) to(() => b.click()); return; }
  const does = { KeyS: DO.surprise, KeyK: DO.keep, KeyU: DO.undo, KeyL: DO.language, KeyP: DO.screen, ArrowLeft: DO.before, ArrowRight: DO.after }[e.code]; if (does) to(does);
}
for (const type of ["keydown", "keyup"]) addEventListener(type, key);
page.addEventListener("focusin", (e) => { if (e.target.tagName === "TEXTAREA" && S.picked) setTimeout(() => lift(S.box), 60); });

// ---- two kept ones side by side
let shared = "";
function two() {
  const looks = [S.at.a, S.at.b].map((id) => wall().find((k) => k.id === id)); if (looks.some((k) => !k)) { location.replace("#/"); return; }
  for (const f of frames.values()) if (phone()) f.end(); else f.hide(); if (phone()) frames.clear(); // a phone carries two apps at once, not four
  const shape = phone() ? "phone" : looks.every((k) => k.screen === "pc") ? "pc" : "phone"; shared = looks[0].room;
  page.innerHTML = `<section class="both ${shape}"><h1 class="unseen" tabindex="-1">Side by side</h1><header><a class="word back" href="#/" aria-label="Back to Looks">Looks</a><div class="step"><button type="button" class="word arrow" data-both="-1" aria-label="Room before">‹</button><b id="room" aria-live="polite"></b><button type="button" class="word arrow" data-both="1" aria-label="Next room">›</button></div></header>
    <div class="pair">${looks.map((k) => `<div class="half"><div class="slot"></div><p><b>${esc(nameOf(k))}</b><small>${esc(appOf(k.app).name)}</small></p><button type="button" class="word" data-one="${esc(k.id)}">This one</button></div>`).join("")}</div></section>`;
  pair = looks.map((k, i) => { const f = createFrame({ app: appOf(k.app), holder: layer, withOf: R.withOf }); f.lay(all(".both .slot", page)[i], { screen: shape }); f.still(true); return f; }); both(0); signs();
}
function both(by) { const looks = [S.at.a, S.at.b].map((id) => wall().find((k) => k.id === id)), rooms = D.worldOf(appOf(looks[0].app), looks[0].world).rooms, at = Math.max(0, rooms.findIndex((r) => r.id === shared)); shared = rooms[(at + by + rooms.length) % rooms.length].id; $("#room").textContent = rooms.find((r) => r.id === shared).name; pair.forEach((f, i) => { const own = D.worldOf(appOf(looks[i].app), looks[i].world).rooms; f.show({ look: looks[i], room: own.some((r) => r.id === shared) ? shared : looks[i].room, language: looks[0].language }); }); }
const signs = () => { for (const b of all("[data-one]", page)) { const k = wall().find((x) => x.id === b.dataset.one); b.textContent = k?.mine ? "Yours" : "This one"; b.classList.toggle("mine", !!k?.mine); } };
page.addEventListener("click", (e) => { const b = e.target.closest("[data-both]"); if (b) both(Number(b.dataset.both)); });

// ---- the window changes, the phone's keyboard comes, another window kept something
let wide = 0; addEventListener("resize", () => { cancelAnimationFrame(wide); wide = requestAnimationFrame(() => { if (html.classList.contains("phone") !== phone() && !S.why) go(); else place(); }); });
const strip = window.visualViewport; if (strip) for (const n of ["resize", "scroll"]) strip.addEventListener(n, () => { html.style.setProperty("--keys", `${Math.max(0, Math.round(innerHeight - strip.height - strip.offsetTop))}px`); if (S.picked) requestAnimationFrame(() => lift(S.box)); });
document.addEventListener("visibilitychange", async () => { if (document.hidden || !S.data) return; try { const got = await api("/api/looks"); S.data.kept = got.kept; S.data.making = got.making; if (S.at.place === "home") drawWall(); else if (S.at.place === "app") sync(); follow(); } catch { /* what stands here stays */ } });
if ("serviceWorker" in navigator && !BACKUP) navigator.serviceWorker.getRegistration?.().then((r) => r?.active?.postMessage({ page: $("meta[name=mkl-version]").content })).catch(() => {});
go(); begin();
