// The dense form of a place: a title, a field-less list that Find filters, the words for nothing there. A room uses it whole until it has its matter, and as its plain form after.
import { list as makeList, says } from "./parts.js";
import { esc } from "./words.js";

/** dense(ctx, { title, needs: "github", rows(s) -> rows, open(row, e), more(row), moreWord, empty, kind, top() -> html }) */
export function dense(ctx, { title, needs, rows, open, more = null, moreWord, empty = "Nothing here.", kind = "", top = () => "", absent = "", box = ctx.el }) {
  const { store } = ctx, el = document.createElement("div"); el.className = "scroll"; el.dataset.scroll = ""; el.innerHTML = `<div class="top"><h1 tabindex="-1">${esc(title)}</h1><div class="aside"></div></div><div class="rows"></div>`; box.append(el);
  const aside = el.querySelector(".aside"), holder = el.querySelector(".rows"), list = makeList(holder, { open, more, moreWord, empty, label: title }); let was = "", extra = null;
  function draw() {
    const why = store.missing(needs), a = top(); if (a !== extra) { extra = a; aside.innerHTML = a; } if (why) { was = ""; holder.innerHTML = says(why, why === "wait" ? "" : absent || store.error(needs)?.message || ""); return; }
    const next = rows(store.s), sig = JSON.stringify(next.map(({ id, name, note, end, group }) => [id, name, note, end, group])); if (sig !== was) { was = sig; list.set(next); }
  }
  return { el, list, draw, show(on) { el.hidden = !on; if (on) draw(); }, enter: draw, update: draw, find: (q) => ({ n: list.find(q), kind }), pick: (e) => list.key(e), key: (e) => e.key !== "Escape" && list.key(e) };
}
