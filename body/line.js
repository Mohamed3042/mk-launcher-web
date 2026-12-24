// The lower edge, the same everywhere: Find, and the places as plain words (row.js).
import { keyboard } from "./parts.js";
import { write } from "./address.js";
import { createRow } from "./row.js";
import { esc } from "./words.js";

export function createLine({ foot, listed, go, toggle, over, seek }) {
  const box = foot.querySelector("#seek"), input = box.querySelector("input"), also = foot.querySelector("#also");
  let found = [], sent = null; const row = createRow({ line: foot.querySelector("#line"), href: (id) => write(id, [], listed(id)), over, view: toggle });
  // ---- Find: the word he types becomes large, the rest of the line is away meanwhile
  let open = null;
  function say(got) { // got: { n, none } from the room (none: what to say when nothing fits; a room that says it itself leaves it out), also: what lies elsewhere
    const text = input.value.trim(); found = got.also || [];
    also.innerHTML = !text ? "" : found.map((f, i) => `<button type="button" class="word" data-n="${i}" data-t="${esc(f.name)}"><span dir="auto">${esc(f.name)}</span>${f.word ? `<small>${esc(f.word)}</small>` : ""}</button>`).join("") || (got.n || got.wait || !got.none ? "" : `<p>${esc(got.none)}</p>`);
  }
  function typed() {
    const text = input.value; document.documentElement.classList.toggle("finding", !!text.trim()); input.classList.toggle("long", text.length > 9);
    if (text.trim() && !open) open = over("find", () => { open = null; clear(); }, { step: true }); else if (!text.trim() && open) { open(); open = null; }
    if (text.trim() !== sent) { sent = text.trim(); say(seek.find(text.trim())); }
  }
  function clear() { input.value = ""; input.blur(); typed(); }
  foot.querySelector("#shut").addEventListener("click", clear); input.addEventListener("input", typed); keyboard(input);
  input.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); clear(); return; }
    if (e.key === "Enter") { e.preventDefault(); if (!input.value.trim()) return; if (!seek.pick(e) && found[0]) seek.take(found[0], e); return; }
    if (["ArrowDown", "ArrowUp", "PageDown", "PageUp"].includes(e.key) && seek.key(e)) e.preventDefault();
    e.stopPropagation();
  });
  also.addEventListener("click", (e) => { const b = e.target.closest("[data-n]"); if (b) seek.take(found[Number(b.dataset.n)], e); });

  return {
    clear, set: row.set,
    /** a letter typed anywhere: it goes into the field */
    type() { input.focus(); }, focus() { input.focus(); input.select(); },
    /** ask again: the room under the word changed (or another room gets the word: text) */
    again(text = "") { if (text) { input.value = text; input.focus(); } if (input.value.trim()) { sent = null; typed(); } },
    /** the upper edge of what Find shows at the bottom: the rows, or the word he types */
    get top() { return (also.firstElementChild ? also : input).getBoundingClientRect().top; },
    get text() { return input.value.trim(); }, get busy() { return document.activeElement === input; },
  };
}
