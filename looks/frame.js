// One living screen: an app's real pages in a frame, with a hand inside (it takes orders by postMessage, looks/inside/wear.js on his PC).
// The frame is laid over the page wherever a place for it is (its "slot") and moves there; it never loads again for a look.
const SIZES = { phone: [390, 844], pc: [1440, 900] };
// the browser's bars and the room's own words leave a short window; a page made for a phone looks different there (its picture goes dark behind the words). So it gets at least this height for its width, and is shown a little smaller.
const TALL = 1.55;

export function createFrame({ app, holder, withOf, says = () => {}, still = false }) {
  const box = document.createElement("div"), jobs = new Map(); box.className = "screen"; holder.append(box);
  // the pages that stand here, one for each world he has seen: {want, view, up (the promise that it stands), stood, language, keys, room}; now: the one that takes the orders
  const pages = new Map(); let next = 0, now = null, front = null, flying = null, waiting = null, slot = null, gone = false, led = 0;
  const world = (id) => app.worlds.find((w) => w.id === id) ?? app.worlds[0], roomOf = (w, id) => w.rooms.find((r) => r.id === id) ?? w.rooms[0];

  function hear(e) {
    const from = e.data?.look === 1 && e.origin === location.origin && [...pages.values()].find((p) => p.view.contentWindow === e.source); if (!from) return;
    if (e.data.done) { jobs.get(e.data.id)?.(e.data); jobs.delete(e.data.id); return; }
    if (e.data.says === "ready") from.ready(e.data); else if (from === now && (e.data.says !== "room" || !led)) says(e.data);
  }
  addEventListener("message", hear);
  const ask = (order, late = 8000, to = now) => new Promise((done) => { const id = ++next, end = setTimeout(() => { jobs.delete(id); done({ late: true }); }, late); jobs.set(id, (got) => { clearTimeout(end); done(got); }); to?.view.contentWindow?.postMessage({ look: 1, id, ...order }, location.origin); });

  const wanted = (w, r) => [w.folder, w.query ?? "", r.door ?? ""].join("|");
  /** a page of the app, behind everything until it is brought to the front */
  function open(w, r, language) {
    const view = document.createElement("iframe"), page = { want: wanted(w, r), view, stood: false, language, keys: w.keys ? JSON.stringify(w.keys) : "", room: r.hash }; page.up = new Promise((ok) => { page.ready = (got) => { page.stood = true; ok(got); }; });
    view.title = app.name; view.setAttribute("sandbox", "allow-scripts allow-same-origin"); view.setAttribute("allow", "autoplay 'none'; camera 'none'; microphone 'none'; geolocation 'none'"); view.tabIndex = -1;
    const q = new URLSearchParams({ lang: language }); if (r.door) q.set("door", r.door); if (still) q.set("still", "1"); if (w.keys) for (const [k, v] of Object.entries(w.keys)) { if (/skin$/.test(k)) q.set("skin", v); if (/appearance$/.test(k)) q.set("tone", v); }
    view.src = `/api/looks/app/${w.folder}/?${q}${w.query ? `&${w.query}` : ""}${r.hash.startsWith("#") ? r.hash : ""}`; pages.set(page.want, page); box.append(view);
    for (const old of [...pages.values()]) if (pages.size > (innerWidth < 800 ? 2 : 3) && old !== page && old !== now && old !== front) { pages.delete(old.want); old.view.remove(); } // a phone carries two at once
    return page;
  }
  /** the page this look and this room need takes the orders from here on; true when it had to be opened */
  function load(look, room, language) {
    const w = world(look.world), r = roomOf(w, room), want = wanted(w, r); if (now?.want === want) return false;
    const had = pages.get(want); if (had) { pages.delete(want); pages.set(want, had); } now = had ?? open(w, r, language); if (!now.stood) box.classList.remove("here"); else ask({ do: "rest", on: false }); return !had;
  }
  /** what he sees: the old page stays until the new one stands in its clothes, then one goes over into the other, and the old one rests */
  function show_(page) {
    if (front === page) return; const old = front; front = page; for (const p of pages.values()) { p.view.classList.toggle("front", p === page); p.view.classList.toggle("under", p === old); }
    if (old) setTimeout(() => { if (front === old) return; old.view.classList.remove("under"); if (now !== old) ask({ do: "rest", on: true }, 8000, old); }, 420);
  }
  /** a world he may ask for next, opened behind this one; it rests as soon as it stands */
  function prepare(look, room, language) { const w = world(look.world), r = roomOf(w, room); if (gone || !now?.stood || pages.has(wanted(w, r))) return; const page = open(w, r, language); page.up.then(async () => { if (now === page || gone) return; await ask({ do: "wear", with: withOf(w, look) }, 8000, page); if (now !== page) ask({ do: "rest", on: true }, 8000, page); }); }
  function wear(look) { // only the newest one counts: while one is put on, the next waits, and what came between is never drawn
    if (flying || !now?.stood) { waiting = look; return flying; } return flying = dress(look).finally(() => { flying = null; });
  }
  async function dress(look) {
    for (let one = look; one; one = now?.stood ? waiting : null) { waiting = null; const w = world(one.world), keys = w.keys ? JSON.stringify(w.keys) : ""; const turned = now && keys && keys !== now.keys ? ask({ do: "face", keys: w.keys }) : null; if (turned) now.keys = keys; const got = await ask({ do: "wear", with: withOf(w, one) }); await turned; box.dataset.ms = got.ms ?? ""; }
  }
  /** everything at once: which pages, which room, which language, and the look on them */
  async function show(want) { led++; try { await lead(want); } finally { setTimeout(() => { led--; }, 250); } }
  async function lead({ look, room, language }) {
    const loaded = load(look, room, language), mine = now; if (loaded || !mine.stood) { let late = 0; const got = await Promise.race([mine.up, new Promise((ok) => { late = setTimeout(() => ok({ failed: "It did not open." }), 26000); })]); clearTimeout(late); mine.stood = true; if (mine !== now || gone) { if (!gone) ask({ do: "rest", on: true }, 8000, mine); return; } if (got.failed) says({ says: "failed" }); }
    const w = world(look.world), r = roomOf(w, room); if (mine.language !== language) { mine.language = language; await ask({ do: "language", to: language }, 8000, mine); }
    if (r.hash && (loaded ? !r.hash.startsWith("#") : mine.room !== r.hash)) { mine.room = r.hash; await ask({ do: "room", hash: r.hash }, 8000, mine); }
    if (mine !== now) return; if (loaded && waiting) look = waiting; waiting = null; await wear(look); if (mine === now) { show_(mine); box.classList.add("here"); }
  }
  /** the letters of this world, brought before he asks for them: one set after the other, and only while nothing else waits */
  async function ahead(id) { const w = world(id), mine = now; for (const l of w.letters) { if (gone || mine !== now || !mine?.stood) return; if (l.faces?.length) await ask({ do: "bring", faces: l.faces }); } }
  /** the app went somewhere by itself */
  const went = (hash) => { if (now) now.room = hash; };

  const where = (place) => { const page = holder.parentElement, o = page.getBoundingClientRect(), at = place.getBoundingClientRect(); return { left: at.left - o.left + page.scrollLeft, top: at.top - o.top + page.scrollTop, width: at.width, height: at.height }; };
  /** Into a place on the page. `grow`: it takes the whole place, as a real phone and a real window do; else it keeps its shape and is made smaller. */
  function lay(place, { screen = "phone", grow = false, glide = false } = {}) {
    if (place !== slot?.place) { eye?.disconnect(); if (place) for (const n of [place, holder.parentElement]) eye?.observe(n); } slot = { place, screen, grow }; box.hidden = !place; if (!place) return; const r = slot.at = where(place), [w, h] = SIZES[screen], tall = w * r.height / r.width, own = screen === "phone" ? r.width < 600 : tall > 760 && r.height < r.width * 1.12, fill = grow && own; // a phone on a phone and a window on a PC take the whole place
    const W = !fill ? w : screen === "phone" ? Math.max(300, r.width) : tall > 1200 ? Math.round(1200 * r.width / r.height) : w, H = !fill ? h : screen === "phone" ? Math.max(r.height, Math.min(Math.round(W * TALL), r.height / .7)) : Math.min(1200, Math.round(tall)), k = fill && screen === "pc" ? r.width / W : Math.min(r.width / W, r.height / H, fill ? 1 : 1.15), x = r.left + (r.width - W * k) / 2, y = r.top + (r.height - H * k) / 2;
    box.classList.toggle("glide", glide); box.classList.toggle("mini", fill && screen === "phone" && k < .995); box.style.cssText = `width:${W}px;height:${H}px;transform:translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${k.toFixed(4)})`; box.dataset.scale = k.toFixed(3);
  }
  const relay = () => slot?.place && lay(slot.place, slot);
  // Safari moves its bars while a page opens and does not always tell the window: the place itself and the page are watched
  const eye = globalThis.ResizeObserver && new ResizeObserver(() => { if (!slot?.place?.isConnected) return; const at = where(slot.place); if (Object.keys(at).some((k) => Math.abs(at[k] - slot.at[k]) > .5)) relay(); });
  return { app, box, ask, show, wear, ahead, prepare, went, lay, relay, still: (on) => { box.inert = on; box.classList.toggle("asleep", on); }, hide: () => lay(null), end() { gone = true; eye?.disconnect(); removeEventListener("message", hear); box.remove(); } };
}
