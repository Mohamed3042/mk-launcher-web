// The words of anything that plays: Play, Sound, one thin line he can pull, the time in words. The same beside a film and for a sound or a film in a pocket, never the browser's own bar.
// player(media, options) -> { el, key(e), tick(), free() }. It starts nothing by itself.
import { esc } from "./words.js";
import { word } from "./parts.js";
import { clock } from "../cinema-rules.js";

export const SEEK = 5; // seconds an arrow goes; in something short a tenth of it
/** where it stands: { at, long, share, text }. known = its length from the PC, until the file has said it (0 = not known) */
export function where(media, known = 0) {
  const d = media?.duration, long = Number.isFinite(d) && d > 0 ? d : known, at = Math.max(0, long ? Math.min(media?.currentTime || 0, long) : media?.currentTime || 0);
  return { at, long, share: long ? at / long : 0, text: long ? `${clock(at)} of ${clock(long)}` : at ? clock(at) : "" };
}
export const reach = (at, by, long) => Math.max(0, Math.min(long, at + by * Math.min(SEEK, long / 10)));

/** seconds = its length if known, loud = sound on, onloud(on) = he chose, whole = the element that fills the screen (none = no such word), words = html of more words behind them */
export function player(media, { name = "", seconds = 0, loud = true, onloud = () => {}, whole = null, words = "" } = {}) {
  const el = document.createElement("div"); el.className = "player"; media.controls = false; media.muted = !loud;
  el.innerHTML = `<div class="reel"><i></i><input type="range" min="0" max="1" step="any" value="0" aria-label="${esc(name ? `Time in ${name}` : "Time")}"></div><div class="do start">${word("Play", { data: { play: "pause" }, cls: "main" })}${word("Sound on", { data: { play: "sound" } })}${whole ? word("Full screen", { data: { play: "whole" } }) : ""}${words}<span class="num"></span></div>`;
  const reel = el.firstChild, line = reel.firstChild, input = reel.lastChild, time = el.querySelector(".num"), button = (n) => el.querySelector(`[data-play=${n}]`), wide = () => !!whole && document.fullscreenElement === whole;
  let raf = 0, pulled = false; const ends = [], on = (to, names, fn) => { for (const n of names.split(" ")) { to.addEventListener(n, fn); ends.push(() => to.removeEventListener(n, fn)); } };
  const say = (b, text) => { if (!b || b.dataset.t === text) return; b.dataset.t = text; b.firstChild.textContent = text; };
  function tick() { const w = where(media, seconds); line.style.transform = `scaleX(${w.share})`; if (time.textContent !== w.text) { time.textContent = w.text; input.setAttribute("aria-valuetext", w.text); } input.max = String(w.long || 1); input.value = String(w.at); input.disabled = !w.long; }
  function told() { say(button("pause"), media.paused || media.ended ? "Play" : "Pause"); say(button("sound"), media.muted ? "Sound off" : "Sound on"); say(button("whole"), wide() ? "Small again" : "Full screen"); tick(); run(); }
  const run = () => { cancelAnimationFrame(raf); raf = media.paused || media.ended ? 0 : requestAnimationFrame(() => { tick(); run(); }); }; // only while it plays
  const to = (t) => { const { long } = where(media, seconds); if (!long || !media.readyState) return; media.currentTime = Math.max(0, Math.min(long, t)); tick(); };
  const does = {
    pause: () => { if (media.paused || media.ended) media.play().catch(() => {}); else media.pause(); },
    sound: () => { media.muted = !media.muted; onloud(!media.muted); },
    whole: () => { if (wide()) document.exitFullscreen(); else if (whole.requestFullscreen) whole.requestFullscreen().catch(() => {}); else media.webkitEnterFullscreen?.(); },
  };
  on(media, "play pause ended volumechange loadedmetadata durationchange seeked emptied", told); on(document, "fullscreenchange", told);
  on(el, "click", (e) => { const b = e.target.closest("[data-play]"); if (b) { e.preventDefault(); e.stopPropagation(); does[b.dataset.play](); } });
  if (media.tagName === "VIDEO") on(media, "click", does.pause);
  // the line: a finger anywhere on it goes there and pulls on; the range under it is for keys and for a voice that reads the page
  const pull = (e) => { const r = reel.getBoundingClientRect(); to(((e.clientX - r.left) / r.width) * where(media, seconds).long); };
  on(reel, "pointerdown", (e) => { if (e.button) return; pulled = true; reel.classList.add("pulled"); reel.setPointerCapture(e.pointerId); pull(e); }); on(reel, "pointermove", (e) => { if (pulled) pull(e); });
  on(reel, "pointerup pointercancel lostpointercapture", () => { pulled = false; reel.classList.remove("pulled"); });
  on(input, "input", () => to(Number(input.value)));
  /** Space or K, M, Home, and the left and right one. arrows = false: left and right stay with the room, and K and M belong to the player only while it plays (else he is typing a word). true = it was for the player */
  function key(e, arrows = true) {
    if (e.ctrlKey || e.metaKey || e.altKey) return false; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key, by = arrows || e.target === input ? { ArrowLeft: -1, ArrowRight: 1 }[k] : 0;
    if (by) { const w = where(media, seconds); to(reach(w.at, by, w.long)); return true; } if (k === " " && e.target?.closest?.("button, a")) return false;
    if (/^[km]$/.test(k) && !arrows && media.paused && e.target !== input) return false;
    if (k === " " || k === "k") does.pause(); else if (k === "m") does.sound(); else if (k === "Home") to(0); else return false; return true;
  }
  on(input, "keydown", (e) => { if (key(e)) { e.preventDefault(); e.stopPropagation(); } });
  told(); return { el, key, tick, pause: () => media.pause(), free() { cancelAnimationFrame(raf); for (const f of ends) f(); if (!media.paused) media.pause(); el.remove(); } };
}
