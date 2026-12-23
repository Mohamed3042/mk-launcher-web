const SHELL = "mkl-shell-v24";
const SHOTS = "mkl-shots-v1";
const OURS = ["mkl-shell-", "mkl-shots-"];
const FILES = [
  "./", "./index.html", "./app.css", "./app.js", "./charts.js", "./glyphs.js", "./manifest.webmanifest",
  "./reels.js", "./reels.css", "./reels-prefs.js", "./cinema.js", "./cinema.css", "./cinema-rules.js", "./scenes.css", "./scenes-rules.js", "./scene-pc.js", "./scene-github.js", "./scene-changes.js", "./scene-cinema.js", "./scene-settings.js", "./sheets.css", "./sheets-rules.js", "./sheet-app.js", "./sheet-compare.js", "./sheet-repo.js", "./plans.js", "./plans.css", "./plans-rules.js", "./waiting.js", "./waiting.css", "./waiting-rules.js", "./waiting-ink.js", "./waiting-marks.js", "./connect.js", "./home-rules.js", "./changes-rules.js","./settings.js", "./source.js", "./backup-rules.js", "./host.js", "./host-rules.js",
  "./skin-boot.js", "./skin-rules.js", "./skin-ink.js", "./skin-ink.css",
  "./skin-tar.css", "./larder.js", "./larder-rules.js", "./larder-sim.js", "./larder-corner.js", "./tar-draw.js",
  "./ink-kit/tokens.css", "./ink-kit/components.css", "./ink-kit/ink-liquid.js", "./ink-kit/dip.css", "./ink-kit/dip.js",
  "./fonts/dm-sans-latin-400-normal.woff2", "./fonts/dm-sans-latin-600-normal.woff2",
  "./fonts/cormorant-garamond-latin-500-normal.woff2", "./fonts/caveat-latin-600-normal.woff2",
  "./fonts/im-fell-english-sc-latin-400-normal.woff2", "./icons/icon.svg", "./icons/backup.svg",
  "./waiting/", "./waiting/index.html", "./waiting/page.js", "./waiting/manifest.webmanifest", "./icons/waiting.svg",
  "./icons/waiting-apple-touch-icon.png", "./icons/waiting-192.png",
  "./art/home-desert.webp", "./art/home-desert-phone.webp",
  "./news/", "./news/index.html", "./news/news.js", "./news/news.css", "./news/story.js", "./news/rows.js",
  "./news/ambient.js", "./news/icons.js", "./news/invite.js", "./news/guests.js",
  ...["agents", "claude-code", "claude", "default", "models", "open", "outage", "papers", "prices", "releases", "repos",
    "status", "video", "voice"].map((a) => `./news/art/${a}.jpg`),
];
const LOOK = ["./art/tar-folds.webp", "./art/larder-wall.webp", "./art/tar-drop.webp", "./art/tar-cord.webp", "./fonts/tar-display.woff2", "./fonts/tar-text.woff2",
];
self.addEventListener("message", (e) => {
  if (e.data === "keep-look") e.waitUntil(caches.open(SHELL).then((c) => Promise.allSettled(LOOK.map(async (f) => (await c.match(f)) || c.add(f)))));
});
const ROOT = new URL("./", self.location).pathname;
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(SHELL)
    .then((c) => Promise.allSettled(FILES.map((f) => c.add(new Request(f, { cache: "reload" })))))
    .then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => OURS.some((p) => k.startsWith(p)) && ![SHELL, SHOTS].includes(k)).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || e.request.headers.has("Authorization")) return;
  if (!url.pathname.startsWith(ROOT)) return;
  const rel = url.pathname.slice(ROOT.length);
  if (rel.startsWith("api/")) return;
  if (rel.startsWith("shots/")) {
    e.respondWith(caches.open(SHOTS).then(async (c) => {
      const hit = await c.match(e.request);
      if (hit) return hit;
      const res = await fetch(e.request);
      if (res.ok) c.put(e.request, res.clone());
      return res;
    }));
    return;
  }
  e.respondWith(fetch(e.request).then((res) => {
    if (res.ok) {
      const copy = res.clone();
      caches.open(SHELL).then((c) => c.put(e.request, copy));
    }
    return res;
  }).catch(() => caches.match(e.request).then((hit) => {
    if (hit) return hit;
    if (e.request.mode === "navigate") return caches.match(new URL("./index.html", self.location).href);
    return Response.error();
  })));
});
