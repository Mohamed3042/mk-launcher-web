// The launcher opens at once, and also when the PC sleeps: its own files come from this device, a new version is fetched behind it as a whole.
// Paths are relative to this file, so the same worker runs on the PC (/) and on GitHub Pages (/mk-launcher-web/).
// It keeps only the public shell: never the API, never GitHub, never a request that carries a key.
// FILES and STAMP are written by tools/shell.mjs (a test fails when they are old): another stamp = another version = a new worker.
const STAMP = "9d3808b95b";
const SHELLS = "mkl-shell-v25-", SHELL = SHELLS + STAMP;
const SHOTS = "mkl-shots-v1", PAGES = "mkl-pages-v1";
const OURS = ["mkl-shell-", "mkl-shots-", "mkl-pages-"]; // other apps on the same origin (MK Cinema on Pages) keep their caches
const FILES = [
  "./art/changed-pc.webp", "./art/changed-phone.webp", "./art/coat-pc-shut.webp", "./art/coat-pc.webp", "./art/coat-phone-shut.webp", "./art/coat-phone.webp",
  "./art/coat-rim.webp", "./art/films-pc.webp", "./art/films-phone.webp", "./art/horn.webp", "./art/news-ring.webp", "./art/news-spike.webp", "./art/plans-pc.webp",
  "./art/plans-phone.webp", "./art/pockets.webp", "./art/relief/things-256.webp", "./art/relief/things-512.webp", "./art/relief/things.json", "./art/relief/wound.webp",
  "./art/repos-pc.webp", "./art/repos-phone.webp", "./art/settings-cords.webp", "./art/settings-pc.webp", "./art/settings-phone.webp", "./art/still-pc.webp",
  "./art/still-phone.webp", "./backup-rules.js", "./body/act.js", "./body/address.js", "./body/face.js", "./body/find.js", "./body/health.js", "./body/host.js",
  "./body/line.js", "./body/parts.css", "./body/parts.js", "./body/pictures.js", "./body/places.js", "./body/player.js", "./body/relief.js", "./body/room.js",
  "./body/row.js", "./body/slit.js", "./body/store.js", "./body/tear.js", "./body/things.js", "./body/type.css", "./body/vein.js", "./body/version.js", "./body/voice.js",
  "./body/words.js", "./body/world.js", "./changes-rules.js", "./cinema-rules.js", "./first.js", "./fonts/anybody-wdth.woff2", "./fonts/kufi-arabic.woff2",
  "./host-rules.js", "./icons/apple-touch-icon.png", "./icons/icon.svg", "./icons/news-apple-touch-icon.png", "./icons/news.svg", "./index.html", "./life.js",
  "./looks/draft.js", "./looks/frame.js", "./looks/index.html", "./looks/looks.css", "./looks/looks.js", "./main.js", "./manifest.webmanifest", "./matter/changed.js",
  "./matter/coat.js", "./matter/films.js", "./matter/flank-places.js", "./matter/flank.js", "./matter/gl.js", "./matter/home.js", "./matter/host.js",
  "./matter/leather.js", "./matter/main.js", "./matter/news.js", "./matter/passage.js", "./matter/pc.js", "./matter/places.js", "./matter/plans.js",
  "./matter/settings.js", "./matter/shaders.js", "./matter/skin.css", "./matter/skin.js", "./matter/spikes.js", "./matter/stage.js", "./matter/tear.js",
  "./matter/thing.js", "./matter/things.js", "./matter/water.js", "./news/art/agents.jpg", "./news/art/claude-code.jpg", "./news/art/claude.jpg",
  "./news/art/default.jpg", "./news/art/models.jpg", "./news/art/open.jpg", "./news/art/outage.jpg", "./news/art/papers.jpg", "./news/art/prices.jpg",
  "./news/art/releases.jpg", "./news/art/repos.jpg", "./news/art/status.jpg", "./news/art/video.jpg", "./news/art/voice.jpg", "./news/block.js", "./news/data.js",
  "./news/guests.js", "./news/hems.js", "./news/index.html", "./news/invite.js", "./news/manifest.webmanifest", "./news/news.css", "./news/news.js", "./news/pages.js",
  "./news/pick.js", "./news/prices.js", "./news/reels-prefs.js", "./news/reels.js", "./news/settings.js", "./news/story.js", "./news/ten.js", "./news/where.js",
  "./plans-rules.js", "./public-site.js", "./rooms/changed-rules.js", "./rooms/changed.js", "./rooms/connect.js", "./rooms/films-rules.js", "./rooms/films.js",
  "./rooms/home.js", "./rooms/pc-rules.js", "./rooms/pc.js", "./rooms/plans-edits.js", "./rooms/plans-page.js", "./rooms/plans.js", "./rooms/portfolio-places-rules.js",
  "./rooms/portfolio-places.js", "./rooms/portfolio-rules.js", "./rooms/portfolio.js", "./rooms/repos-rules.js", "./rooms/repos.js", "./rooms/settings-rules.js",
  "./rooms/settings.js", "./rooms/thing.js", "./scenes-rules.js", "./sheets-rules.js", "./source.js", "./waiting/index.html",
];
const ROOT = new URL("./", self.location).pathname;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(SHELL).then(async (c) => {
    await Promise.all(FILES.map((f) => c.add(new Request(f, { cache: "reload" })))); // all of it or nothing: a half new version never runs
    if (versionIn(await (await c.match(new URL("./index.html", self.location).href)).text()) !== STAMP) throw new Error("the page is of another version: the next look gets all of it");
  }).then(() => self.skipWaiting(), async (err) => { await caches.delete(SHELL); throw err; }));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(tidy().then(() => self.clients.claim()));
});

// ---- A page and everything it loads come from one version. The page says which one it is (mkl-version); its files come from the store of that version,
// also a room it opens for the first time an hour later. An old store stays until no open page needs it.
const now = new Map(); // open page → version; the same is written down in PAGES, because the system ends a worker that has nothing to do
const note = (id, version) => { if (!id) return Promise.resolve(); now.set(id, version); return caches.open(PAGES).then((c) => c.put("./page/" + id, new Response(version, { headers: { "x-at": Date.now() } }))); };
async function versionOf(id) { if (!id) return STAMP; if (!now.has(id)) { const hit = await (await caches.open(PAGES)).match("./page/" + id); if (hit) now.set(id, await hit.text()); } return now.has(id) ? now.get(id) : STAMP; }
async function tidy() {
  const pages = await caches.open(PAGES), open = new Set((await self.clients.matchAll({ type: "all", includeUncontrolled: true })).map((c) => c.id)), keep = new Set([SHELL, SHOTS, PAGES]);
  for (const r of await pages.keys()) { const id = r.url.split("/").pop(), hit = await pages.match(r); if (!hit) continue; if (open.has(id) || Date.now() - hit.headers.get("x-at") < 60e3) keep.add(SHELLS + (await hit.text())); else { now.delete(id); await pages.delete(r); } } // a page that is only just loading is not in the list of open ones yet
  const all = await caches.keys(); if (self.registration.installing || self.registration.waiting) return; // the next version is filling its store
  await Promise.all(all.filter((k) => OURS.some((p) => k.startsWith(p)) && !keep.has(k)).map((k) => caches.delete(k)));
}
self.addEventListener("message", (e) => { // a page says hello when it is loaded and when another worker takes over: it hears which version is in charge
  if (typeof e.data?.page !== "string" || !e.source?.id) return; e.waitUntil(note(e.source.id, e.data.page).then(tidy)); e.source.postMessage({ version: STAMP });
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || e.request.headers.has("Authorization") || !url.pathname.startsWith(ROOT)) return;
  const rel = url.pathname.slice(ROOT.length);
  if (rel.startsWith("api/")) return; // live data is never served stale from here
  if (rel.startsWith("shots/")) {
    e.respondWith(caches.open(SHOTS).then(async (c) => { const hit = await c.match(e.request); if (hit) return hit; const res = await fetch(e.request); if (res.ok) c.put(e.request, res.clone()); return res; }));
    return;
  }
  if (e.request.mode === "navigate") { e.respondWith(page(e, rel)); return; }
  e.respondWith(versionOf(e.clientId).then(async (v) => (await caches.match(url.pathname, { cacheName: SHELLS + v, ignoreSearch: true })) || fetch(e.request, v === STAMP ? {} : { cache: "no-cache" })).catch(() => Response.error())); // from this device, whole and at once. What is not in the list, and a version so new that it is not here yet, comes from the network
});

/** A page is asked fresh: its rules (which apps may open inside) change without a new version. If the PC says nothing for SOON ms, the saved one opens. */
const SOON = 1500, versionIn = (html) => html.match(/name="mkl-version" content="([^"]*)"/)?.[1] || "";
async function page(e, rel) {
  const name = new URL("./" + (!rel || rel.endsWith("/") ? rel + "index.html" : rel), self.location).href, own = await caches.open(SHELL); let no = null;
  const fresh = fetch(e.request, { cache: "no-cache" }).then(async (res) => {
    if (res.type === "opaqueredirect") return res; if (!res.ok) { no = res; return null; }
    const v = versionIn(await res.clone().text()); if (v === STAMP) e.waitUntil(own.put(name, res.clone())); // the saved one has the newest rules too
    return Object.assign(res, { v });
  }).catch(() => null);
  e.waitUntil(fresh);
  const saved = await own.match(name), first = await (saved ? Promise.race([fresh, new Promise((r) => setTimeout(r, SOON, null))]) : fresh);
  e.waitUntil(note(e.resultingClientId, first ? first.v ?? STAMP : STAMP));
  return first || saved || no || (rel && (await own.match(new URL("./index.html", self.location).href)) ? Response.redirect(new URL("./", self.location).href) : Response.error()); // an address nobody knows without the PC leads home
}
