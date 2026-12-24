// Addresses: #/<place>[/<more>...][?list]. Every address the launcher ever had leads to its place. Back goes one step back.
// Pure rules on top (tested), the browser part below.
const OLD = { "": ["home"], apps: ["home", "?list"], changes: ["changed"], cinema: ["films"], github: ["repos"], reels: ["news", "reels"], waiting: ["home"] };
const decode = (x) => { try { return decodeURIComponent(x); } catch { return x; } };

/** "#/thing/abc?list" -> { place, sub: ["abc"], list, hash } ; hash is the one true spelling of it */
export function read(hash, known) {
  const [path, query = ""] = String(hash || "").replace(/^#\/?/, "").split("?"), parts = path.split("/").filter(Boolean).map(decode);
  let place = parts.shift() || "", list = /(^|&)list\b/.test(query);
  const old = Object.hasOwn(OLD, place) ? OLD[place] : null;
  if (old) { place = old[0]; if (old[1] === "?list") list = true; else if (old[1]) parts.unshift(old[1]); }
  if (!known.includes(place)) return { place: "home", sub: [], list: false, hash: "#/home" };
  return { place, sub: parts, list, hash: write(place, parts, list) };
}
export const write = (place, sub = [], list = false) => `#/${[place, ...sub].map(encodeURIComponent).join("/")}${list ? "?list" : ""}`;

/** show(at, how) is called for every new place; how = "go" | "back" | "first" | "swap". Something that lies over the page
 *  (an app, the find field, a spread) puts itself on the pile: Back takes the top one away and the page under it stays. */
export function createAddress({ known, show, same = null, win = window }) {
  const pile = [], trail = [], jobs = []; let at = null, depth = 0, waits = null, timer = 0; // waits: how deep our own step back will land
  const hist = win.history, now = () => read(win.location.hash, known);
  const arrive = (next, how) => { at = next; show(at, how); };
  // What he pressed shows at once. The browser's history follows, one job after the other: on a slow machine it delivers a Back seconds later, and nothing he pressed since may be overtaken by it
  const run = () => { while (waits === null && jobs.length) { const [what, hash, d, back] = jobs.shift(); if (what === "back") { waits = d; timer = setTimeout(late, 15000); hist.back(); } else hist[what]({ depth: d, back }, "", hash); } };
  const note = (what, hash) => { if (what === "pushState") trail.length = ++depth; if (what === "back") depth--; else trail[depth] = hash; jobs.push([what, hash, depth, trail[depth - 1]]); run(); };
  function landed(moved = true) { waits = null; clearTimeout(timer); run(); const next = now(); if (waits !== null || next.hash === at.hash) return; if (moved) arrive(next, "back"); else note("replaceState", at.hash); } // in the end address and room are the same
  const late = () => { if (waits !== null) landed(hist.state?.depth === waits); }; // the browser never said that it went back: do not wait for ever
  function go(to, { swap = false } = {}) {
    const next = typeof to === "string" ? read(to, known) : read(write(to.place, to.sub, to.list), known);
    const steps = clear(); // what lay over the page goes; its step in the history becomes this one
    if (at && next.hash === at.hash) return void same?.(at); // he pressed the word of the place he is in
    if (at && swap && trail[depth] !== at.hash) return; // a room he is already leaving has no say in the address
    note(swap || steps ? "replaceState" : "pushState", next.hash);
    arrive(next, swap ? "swap" : "go");
  }
  function clear() { const all = pile.splice(0); for (const one of all.reverse()) one.close(); return all.some((one) => one.step); }
  /** one step back: the thing on top, else the last place, else home */
  function back() { if (pile.length) { const top = pile.pop(); if (top.step) note("back"); top.close(); return; } const last = trail[depth - 1]; if (last) { note("back"); arrive(read(last, known), "back"); } else if (depth > 0) note("back"); else if (at?.hash !== "#/home") go("#/home", { swap: true }); }
  win.addEventListener("popstate", (e) => {
    const deep = e.state?.depth; if (e.state?.back) trail[deep - 1] ??= e.state.back;
    if (waits !== null && deep === waits) return landed(); // our own step back, shown long ago
    if (waits !== null) { waits = null; clearTimeout(timer); jobs.length = 0; } // he went elsewhere by himself meanwhile: that counts
    const top = pile[pile.length - 1]; if (top?.step) { pile.pop(); top.close(); if (now().hash === at.hash) { depth = e.state?.depth ?? 0; return; } } // Back takes away what lies on top
    const next = now(), was = depth, to = e.state?.depth ?? (depth = depth + 1, depth); // no state: an address typed by hand or a plain link
    if (pile.length && at) { depth = to; trail[to] = next.hash; note("pushState", at.hash); pile.pop().close(); return; }
    depth = to; trail[depth] = next.hash; if (e.state?.depth == null || next.hash !== win.location.hash) note("replaceState", next.hash);
    if (at && next.hash === at.hash) return;
    arrive(next, to < was ? "back" : "go");
  });
  win.addEventListener("pageshow", late);
  win.document.addEventListener("click", (e) => { // links inside the page
    const a = e.target.closest?.('a[href^="#/"]'); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); go(a.getAttribute("href"));
  });
  return {
    get at() { return at; }, go, back,
    first() { const next = now(); const st = hist.state; depth = st?.depth || 0; if (st?.back) trail[depth - 1] = st.back; note("replaceState", next.hash); arrive(next, "first"); },
    /** Put something over the page: Esc and Back take it away again (close is called). Returns the end of it: call that when it goes by itself.
     *  step: true gives it a step of its own in the browser's history (an app that fills the screen), for the phone's Back. */
    over(name, close, { step = false } = {}) {
      const one = { name, close, step }; pile.push(one); if (step) note("pushState", at?.hash);
      return () => { const i = pile.indexOf(one); if (i < 0) return; pile.splice(i, 1); if (step) note("back"); };
    },
    top: () => pile[pile.length - 1]?.name || "",
  };
}
