// The row of places at the lower edge: the same words at the same spots in every room, in the launcher and in its news.
// "More" stays where it is and lights up; what lies behind it stands in a row of its own right above.
import { words, more, wordOf } from "./places.js";
import { word } from "./parts.js";

/** line: the <nav>. href(id): where a place is from here. over: puts it on the pile of the page (Back and Esc close it). view(): the other form of this place */
export function createRow({ line, href, over = null, view = null }) {
  let at = "", list = false, both = false, open = false, end = null; const doc = line.ownerDocument;
  const links = (all) => all.map((w) => word(w.name, { href: href(w.id), data: { to: w.id }, cls: wordOf(at) === w.id ? "here" : "" })).join("");
  const page = (box) => box.querySelector("a.here")?.setAttribute("aria-current", "page");
  function light() { // only the word and what is behind it change: the row itself is never drawn anew for this, so nothing moves and the key stays on the word
    const b = line.querySelector("[data-do=turn]"), rest = line.querySelector(".rest"); b.classList.toggle("here", open || more.some((m) => m.id === at)); b.setAttribute("aria-expanded", open);
    rest.hidden = !open; rest.innerHTML = open ? links(more) + (both ? word(list ? "As a skin" : "As a list", { act: "view" }) : "") : ""; page(rest);
  }
  function draw() { line.innerHTML = `${links(words)}${word("More", { act: "turn", label: "More places" })}<div class="rest"></div>`; page(line); light(); }
  const shut = () => { open = false; end = null; light(); };
  function turn(on = !open) { if (on === open) return; if (on) { open = true; end = over?.("more", shut) || null; light(); } else { const e = end; shut(); e?.(); } }
  line.addEventListener("click", (e) => { const b = e.target.closest("[data-do]"); if (!b) { if (e.target.closest("a")) turn(false); return; } if (b.dataset.do === "turn") turn(); else { turn(false); view?.(); } });
  doc.addEventListener("pointerdown", (e) => { if (open && !line.contains(e.target)) turn(false); }, true); // a press anywhere else puts it away
  return { draw, turn, get open() { return open; }, set(place, asList = false, canBoth = false) { const e = end; at = place; list = asList; both = canBoth; open = false; end = null; draw(); e?.(); } };
}
