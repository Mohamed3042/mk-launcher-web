// An app inside the launcher: it fills the screen down to the lower edge. There, where the row of places stands elsewhere, under the thumb: Back (the app
// stays awake) and More (open outside, load again, close it). Rules: host-rules.js.
import * as H from "../host-rules.js";

const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const ALLOW = "microphone; camera; autoplay; fullscreen; clipboard-read; clipboard-write; display-capture; screen-wake-lock; picture-in-picture";
const SLOW = 8000; // ms until there is a way out

export function createHost({ say, over, cover, tear = async () => false }) {
  const layer = H.createLayer(), root = document.createElement("div"); let frame = null, app = null, last = null, slow = 0, hide = 0, end = null, at = null;
  root.id = "inside"; root.hidden = true; root.setAttribute("role", "dialog"); root.setAttribute("aria-modal", "true");
  root.innerHTML = `<div class="stage"></div><div class="wait"><b dir="auto"></b><span>Opening</span><a class="word" target="_blank" rel="noopener" data-t="Open it outside" hidden><span>Open it outside</span></a></div>
    <div class="edge"><button type="button" class="word drop" data-t="Back" aria-label="Back to the launcher"><span>Back</span></button><button type="button" class="word other" data-t="More" aria-haspopup="menu" aria-expanded="false"><span>More</span></button></div>
    <div class="ways" role="menu" hidden>${[["outside", IOS ? "Open in Safari" : "Open in a new tab"], ["again", "Load again"], ["close", "Close it"]].map(([k, t]) => `<button type="button" role="menuitem" class="word" data-way="${k}" data-t="${t}"><span>${t}</span></button>`).join("")}</div>`;
  document.body.append(root);
  const [stage, wait, drop, other, ways] = [".stage", ".wait", ".drop", ".other", ".ways"].map((q) => root.querySelector(q)), out = wait.querySelector("a");

  function load(a) {
    frame?.remove(); frame = document.createElement("iframe"); frame.title = a.name; frame.allow = ALLOW; frame.setAttribute("allowfullscreen", "");
    wait.classList.remove("gone"); out.hidden = true; out.href = a.url; wait.querySelector("b").textContent = a.name; clearTimeout(slow); slow = setTimeout(() => (out.hidden = false), SLOW);
    frame.addEventListener("load", () => { clearTimeout(slow); wait.classList.add("gone"); }, { once: true });
    frame.src = a.url; stage.append(frame); // a new frame for each app: nothing of the last one is left
  }
  function open(a, from = null) {
    clearTimeout(hide); menu(false); const step = layer.open(a); app = a; at = from; root.setAttribute("aria-label", a.name);
    if (root.hidden || !end) { last = document.activeElement; end = over("app", () => { end = null; gone(); }, { step: true }); }
    if (step.load) load(a); const torn = tear("open", from, a); root.hidden = false; document.documentElement.classList.add("app-on"); if (torn) root.classList.add("torn", "on"); else requestAnimationFrame(() => root.classList.add("on")); cover(true); drop.focus({ preventScroll: true });
  }
  function gone(keys = false) { // the app stays loaded: going back to it is instant
    menu(false); if (!layer.close().hide) return; cover(false); const healed = tear("heal", at, app), off = () => { if (layer.state.open) return; root.classList.remove("on", "torn"); root.hidden = true; }; document.documentElement.classList.remove("app-on");
    clearTimeout(hide); if (healed) healed.then(off); else { root.classList.remove("on", "torn"); hide = setTimeout(off, 380); } if (keys) last?.focus?.({ preventScroll: true }); else document.activeElement?.blur?.();
  }
  function back(keys = false) { const e = end; end = null; gone(keys); e?.(); }
  function close() { const name = app?.name; back(); layer.drop(); clearTimeout(slow); setTimeout(() => { if (!layer.state.id) { frame?.remove(); frame = null; } }, 380); app = null; if (name) say(`${name} is closed.`); }
  function menu(on) { ways.hidden = !on; other.classList.toggle("here", on); other.setAttribute("aria-expanded", String(on)); if (on) ways.querySelector("button").focus({ preventScroll: true }); }

  ways.addEventListener("click", (e) => {
    const way = e.target.closest("[data-way]")?.dataset.way; if (!way || !app) return; menu(false);
    if (way === "outside") { if (IOS) location.href = H.safariUrl(app.url, { ios: true }); else window.open(app.url, "_blank", "noopener"); } else if (way === "again") load(app); else close();
  });
  root.addEventListener("pointerdown", (e) => { if (!ways.hidden && !e.target.closest(".ways, .other")) menu(false); });
  drop.addEventListener("click", (e) => back(e.detail === 0)); other.addEventListener("click", () => menu(ways.hidden));
  return { open, back, close, get isOpen() { return layer.state.open; }, get warm() { return layer.state.id; }, 
    key(e) { if (e.key !== "Escape") return false; if (!ways.hidden) { menu(false); other.focus(); } else back(true); return true; } };
}
