// The few things every room is made of: a word you press, a hold with a plain twin, the dense list, the words for nothing there.
// No icons, boxes, cards or tabs. What is under the hand stretches, like the skin does.
import { esc } from "./words.js";

/** a word that does something. do = data-do (the room listens with parts.on), href = a real link */
export function word(text, { act = "", href = "", cls = "", data = {}, label = "", out = false, off = "" } = {}) {
  const d = Object.entries(data).map(([k, v]) => ` data-${k}="${esc(v)}"`).join(""), c = `class="word ${cls}" data-t="${esc(text)}"${act ? ` data-do="${esc(act)}"` : ""}${label ? ` aria-label="${esc(label)}"` : ""}${off ? ` aria-disabled="true" title="${esc(off)}"` : ""}${d}`;
  return href ? `<a ${c} href="${esc(href)}"${out ? ` target="_blank" rel="noopener"` : ""}><span>${esc(text)}</span></a>` : `<button type="button" ${c}><span>${esc(text)}</span></button>`;
}
/** one choice out of a few: plain words in a row, the chosen one is bright and wide */
export const choice = (name, list, now, label) => `<div class="choice" role="group" aria-label="${esc(label || name)}">${list.map(([id, text]) => `<button type="button" class="word" data-t="${esc(text)}" data-do="${esc(name)}" data-v="${esc(id)}" aria-pressed="${id === now}"><span>${esc(text)}</span></button>`).join("")}</div>`;

/** a press that hit nothing one can press: the empty skin, the black between two rows */
export const nowhere = (target) => !target.closest?.("a, button, input, textarea, select, label, summary, video, .row, [data-do], [data-own], [contenteditable]");

/** fn for every press on nothing inside el. Who puts the mouse down, pulls and lets go somewhere else has pressed nothing at all */
export function empty(el, fn) { let from = null; el.addEventListener("pointerdown", (e) => { from = e; }, true); el.addEventListener("click", (e) => { const far = from && Math.hypot(e.clientX - from.clientX, e.clientY - from.clientY) > 9; from = null; if (!far && nowhere(e.target)) fn(e); }); }

/** clicks in a room: on(el, { name(target, event) {} }) with data-do="name". Returns the end of it. */
export function on(el, does) {
  const go = (e) => { const t = e.target.closest("[data-do]"); if (!t || !el.contains(t)) return; const fn = does[t.dataset.do]; if (!fn) return; if (t.tagName !== "A") e.preventDefault(); fn(t, e); };
  el.addEventListener("click", go); return () => el.removeEventListener("click", go);
}

/** hold to do it (for what cannot be undone). The twin: press Enter or Space twice within 3 s, or a screen reader's click. progress(0..1) while he holds */
export function hold(el, { ms = 700, progress = () => {}, done }) {
  let t0 = 0, raf = 0, armed = 0, held = false; const stop = () => { cancelAnimationFrame(raf); if (t0) progress(0); t0 = 0; el.classList.remove("held"); };
  const step = (now) => { const p = Math.min(1, (now - t0) / ms); progress(p); if (p < 1) { raf = requestAnimationFrame(step); return; } stop(); held = true; navigator.vibrate?.(12); done(); };
  const down = (e) => { if (e.button) return; held = false; t0 = performance.now(); el.classList.add("held"); el.setPointerCapture?.(e.pointerId); raf = requestAnimationFrame(step); };
  const click = (e) => { e.preventDefault(); if (held) { held = false; return; } if (e.detail) { el.dataset.say = "Hold"; setTimeout(() => delete el.dataset.say, 1200); return; } const now = Date.now(); if (now - armed < 3000) { armed = 0; delete el.dataset.say; done(); } else { armed = now; el.dataset.say = "Again to confirm"; setTimeout(() => { if (el.dataset.say === "Again to confirm") delete el.dataset.say; }, 3000); } };
  const menu = (e) => e.preventDefault();
  el.addEventListener("pointerdown", down); for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) el.addEventListener(n, stop); el.addEventListener("click", click); el.addEventListener("contextmenu", menu);
  return () => { stop(); el.removeEventListener("pointerdown", down); el.removeEventListener("click", click); el.removeEventListener("contextmenu", menu); };
}

/** the words for nothing there. kind: "wait" | "empty" | "offline" | "error". Waiting shows itself only after a moment */
const SAYS = { wait: "Asking your PC.", empty: "Nothing here.", offline: "This needs your PC. Nothing is saved here yet.", error: "That did not come." };
export const says = (kind, text = "", more = "") => `<p class="says ${kind}" role="status">${esc(text || SAYS[kind] || "")}${more}</p>`;

/** The dense form. rows: [{ id, name, note, end, href, out, group, dir, search, more }], best order first. open(row, event) = press or Enter,
 *  more(row) = the second word, right-click, hold, or Shift+Enter. find(text) keeps what fits; key(event) = arrows, page, home, end, enter. */
export function list(el, { open, more = null, moreWord = "More", empty = "", nothing = () => "Nothing like that.", score = null, label = "" }) {
  let all = [], shown = [], at = -1, text = "", foot = "";
  el.classList.add("rows"); el.setAttribute("role", "list"); if (label) el.setAttribute("aria-label", label);
  const plain = (x) => String(x || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
  const fits = score || ((r, q) => { const n = plain(r.name), rest = plain(r.search || r.note); let s = 1; for (const w of plain(q).split(/\s+/).filter(Boolean)) { const k = n.startsWith(w) ? 1 : n.split(/[^\p{L}\p{N}]+/u).some((x) => x.startsWith(w)) ? 0.9 : n.includes(w) ? 0.7 : rest.split(/[^\p{L}\p{N}]+/u).some((x) => x.startsWith(w)) ? 0.45 : 0; s = Math.min(s, k); } return s; });
  const row = (r, i) => { const main = `<span class="row-name" dir="${r.dir || "auto"}">${esc(r.name)}</span>${r.note ? `<span class="row-note" dir="auto">${esc(r.note)}</span>` : ""}`;
    return `<div class="row${r.quiet ? " quiet" : ""}${r.need ? " need" : ""}" role="listitem" data-i="${i}">${r.href ? `<a class="row-main" data-id="${esc(r.id)}" href="${esc(r.href)}"${r.out ? ` target="_blank" rel="noopener"` : ""}>${main}</a>` : `<button type="button" class="row-main" data-id="${esc(r.id)}">${main}</button>`}<span class="row-end">${r.ends ? r.ends.map((x) => `<span>${esc(x)}</span>`).join("") : esc(r.end || "")}</span>${more && r.more !== false ? `<button type="button" class="row-more" tabindex="-1" aria-label="${esc(r.moreWord || moreWord)}: ${esc(r.name)}${r.note && all.some((x) => x !== r && x.name === r.name) ? `, ${esc(r.note)}` : ""}">${esc(r.moreWord || moreWord)}</button>` : ""}</div>`; };
  function draw() {
    const was = shown[at]?.id, focus = el.contains(document.activeElement); let group = null, html = "";
    shown = text ? all.map((r) => [r, fits(r, text)]).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]).map((x) => x[0]) : all;
    shown.forEach((r, i) => { if (!text && r.group !== undefined && r.group !== group) { group = r.group; html += `<h2 class="row-group">${esc(group)}</h2>`; } html += row(r, i); });
    el.innerHTML = html ? html + foot : says("empty", text ? nothing() : empty || undefined); at = -1;
    const keep = shown.findIndex((r) => r.id === was); if (text && shown.length) mark(0); else if (keep >= 0) mark(keep, focus);
  }
  const node = (i) => el.querySelector(`.row[data-i="${i}"]`);
  function mark(i, focus = false) { node(at)?.removeAttribute("data-on"); at = i; const n = node(i); if (!n) return; n.setAttribute("data-on", ""); n.scrollIntoView({ block: "nearest" }); if (focus) n.querySelector(".row-main").focus({ preventScroll: true }); }
  const rowOf = (e) => { const n = e.target.closest(".row"); return n && el.contains(n) ? shown[Number(n.dataset.i)] : null; };
  let long = 0, held = false;
  el.addEventListener("click", (e) => { const r = rowOf(e); if (!r) return; if (held) { held = false; e.preventDefault(); return; } if (e.target.closest(".row-more")) { more(r, e); return; } if (!e.target.closest(".row-main") || e.metaKey || e.ctrlKey) return; if (open(r, e) !== "link") e.preventDefault(); });
  if (more) { el.addEventListener("contextmenu", (e) => { const r = rowOf(e); if (r && r.more !== false) { e.preventDefault(); if (!held) more(r, e); } });
    el.addEventListener("pointerdown", (e) => { held = false; const r = rowOf(e); if (!r || r.more === false || e.pointerType === "mouse") return; const x = e.clientX, y = e.clientY; clearTimeout(long); long = setTimeout(() => { held = true; navigator.vibrate?.(10); more(r, e); }, 450);
      const off = (m) => { if (m.type === "pointermove" && Math.hypot(m.clientX - x, m.clientY - y) < 9) return; clearTimeout(long); for (const n of ["pointermove", "pointerup", "pointercancel"]) removeEventListener(n, off); }; for (const n of ["pointermove", "pointerup", "pointercancel"]) addEventListener(n, off); }); }
  el.addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; const n = e.target.closest(".row"); if (n && Number(n.dataset.i) !== at) { node(at)?.removeAttribute("data-on"); at = Number(n.dataset.i); n.setAttribute("data-on", ""); } });
  el.addEventListener("focusin", (e) => { const n = e.target.closest(".row"); if (n) { node(at)?.removeAttribute("data-on"); at = Number(n.dataset.i); n.setAttribute("data-on", ""); } });
  return {
    set(rows, { after = "" } = {}) { all = rows; foot = after; draw(); }, get rows() { return shown; }, get chosen() { return shown[at] || null; },
    find(q) { q = q.trim(); if (q === text) return shown.length; text = q; draw(); if (!q) el.closest("[data-scroll]")?.scrollTo(0, 0); return shown.length; },
    key(e) {
      const n = shown.length, page = Math.max(1, Math.floor(innerHeight / 60)), step = { ArrowDown: 1, ArrowUp: -1, PageDown: page, PageUp: -page, Home: -1e6, End: 1e6 }[e.key];
      if (step && n) { mark(Math.min(n - 1, Math.max(0, at < 0 ? (step < 0 ? 0 : Math.min(step - 1, n - 1)) : at + step)), !text); return true; }
      if (e.key === "Enter" && shown[at] && !e.target.closest?.(".row-more, .word")) { if (e.shiftKey && more) more(shown[at], e); else { const a = node(at).querySelector("a.row-main"); if (a) a.click(); else open(shown[at], e); } return true; }
      return false;
    },
  };
}

/** The keyboard of the phone pushes the page up. While he types in Find, --push says how far: a list starts there (type.css),
 *  not above the screen, and without its heading: the little that is left belongs to what he looks for. */
export function keyboard(input, win = window) {
  const strip = win.visualViewport, html = input.ownerDocument.documentElement; if (!strip) return;
  const tell = () => { const n = html.ownerDocument.activeElement === input ? Math.max(0, strip.offsetTop, -html.getBoundingClientRect().top) : 0; html.style.setProperty("--push", `${Math.round(n)}px`); html.classList.toggle("pushed", n > 40); };
  for (const n of ["resize", "scroll"]) strip.addEventListener(n, tell); input.addEventListener("blur", tell);
}
