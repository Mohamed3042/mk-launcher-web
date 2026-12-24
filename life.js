// The page did not come to life: then the screen says so, instead of staying dark. At once when one of its own scripts is lost; after fifteen seconds when nothing
// failed but nothing lives yet (a PC with its hands full takes more than ten for a cold page). The words go away by themselves the moment the page lives.
// A plain script without an import, so it runs when the others do not. main.js and news.js set data-alive as soon as all their files are there.
(() => {
  const html = document.documentElement; let word = null, wait = setTimeout(look, 15000);
  function look() {
    clearTimeout(wait); if ("alive" in html.dataset) { word?.remove(); return; }
    if (!word) { word = document.createElement("button"); word.type = "button"; word.id = "lost"; word.textContent = "This did not load. Press to try again."; word.addEventListener("click", () => location.reload()); document.body.append(word); }
    wait = setTimeout(look, 250);
  }
  addEventListener("error", (e) => { if (!word && (e.target?.tagName === "SCRIPT" || e.target === window)) look(); }, true);
  if (performance.getEntriesByType("resource").some((r) => /\.js$/.test(r.name) && r.responseStatus >= 400)) look(); // it failed before this script was here
})();
