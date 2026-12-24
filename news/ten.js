// The first page: one headline at a time, pressed out of the skin from behind in letters as tall as they can be. Ten that matter, then it is quiet and says so.
// Rubbed back in = gone, never again on this device. Pressed = the whole story. A flick, the wheel, an arrow = the next one, this one stays.
// The letters are the page's own (h2, real text). The skin is pressed by them; without it they simply stand there.
import { extra, said, stands } from "./pick.js";
import { block, pieces, capital, WIDTHS, WEIGHT, AIR, CAP, GAP } from "./block.js";
import { view, ago, sourceLabel } from "./story.js";
import { readingMs } from "./reels-prefs.js";
import { story } from "./where.js";

const FACE = new URL("../fonts/anybody-wdth.woff2", import.meta.url).href;
let faces = null; const letters = () => (faces ||= Promise.all(WIDTHS.map(async (k) => { const f = new FontFace(`Press${k}`, `url(${FACE})`, { weight: String(WEIGHT), stretch: `${k}%` }); document.fonts.add(await f.load()); })).then(() => true, () => false));

/** where a thing stands in a room at rest, also while the room still grows into its place */
export function flat(room, thing) { const e = room.getBoundingClientRect(), z = e.width / room.offsetWidth || 1, r = thing.getBoundingClientRect(), x = (v) => (v - e.left) / z + room.offsetLeft, y = (v) => (v - e.top) / z + room.offsetTop; return { left: x(r.left), right: x(r.right), top: y(r.top), bottom: y(r.bottom), width: r.width / z, height: r.height / z }; }
export function createTen(ctx, el) {
  const { D, S, esc, word } = ctx; let at = null, over = false, skin = null, stage = null, clock = 0, seen = 0, undo = null, undone = 0, shape = null, first = true, busy = false, late = "", hold = false, on = false;
  el.innerHTML = `<header><h1 class="unseen" tabindex="-1">News</h1><p class="of num" role="status"></p></header><h2 class="said" dir="auto"></h2><footer><div class="from"></div><div class="do start"></div></footer>`;
  const h2 = el.querySelector(".said"), of = el.querySelector(".of"), from = el.querySelector(".from"), does = el.querySelector(".do"), pen = document.createElement("canvas").getContext("2d");
  const measure = (t, k) => { pen.font = `${WEIGHT} 100px Press${k}, Anybody, sans-serif`; pen.letterSpacing = `${AIR * 100}px`; const w = pen.measureText([...t].map(capital).join("")).width; return (pen.letterSpacing ? w : w + [...t].length * AIR * 100) / 100; };

  // ---- the words as a block of letters, and where each of them stands (for the skin)
  function lay(text) {
    h2.textContent = ""; shape = null; if (!text) return; const box = flat(el, h2), W = box.width, H = box.height, b = block(text, W, H, measure), tall = innerHeight > innerWidth; let y = (H - b.tall) * (tall ? .3 : .5); const spans = [];
    b.lines.forEach((l, i) => { const e = b.em[i], sp = document.createElement("span"); sp.textContent = l + (i < b.lines.length - 1 ? " " : ""); sp.style.font = `${WEIGHT} ${e}px/1 Press${b.k}, Anybody, sans-serif`; pen.font = `${WEIGHT} ${e}px Press${b.k}, Anybody, sans-serif`; const m = pen.measureText("H"), up = m.fontBoundingBoxAscent, down = m.fontBoundingBoxDescent, base = y + e * CAP; sp.style.transform = `translate(0,${base - up + (up + down - e) / 2}px)`; h2.append(sp); spans.push([sp, l, base + box.top, e]); y = base + GAP * b.mean; });
    const r = document.createRange(), items = []; let words = 0;
    for (const [sp, l, base, e] of spans) { for (const p of pieces(l)) { r.setStart(sp.firstChild, p.from); r.setEnd(sp.firstChild, p.to); const q = flat(el, r); if (q.width) items.push({ t: [...p.t].map(capital).join(""), x: q.left, y: base, word: words + p.word, font: `${WEIGHT} ${e}px Press${b.k}, Anybody, sans-serif`, box: { left: q.left, right: q.right, top: q.top, bottom: q.bottom } }); } words += l.split(/\s+/).length; }
    shape = { em: b.mean, items, top: box.top, end: box.bottom };
  }

  const list = () => D.ten(), waiting = () => !S.items.length && !S.asked;
  function words(it) {
    const more = extra(it), v = view(it), last = undo && Date.now() < undone; from.innerHTML = `<p><span class="nth num">${list().findIndex((x) => x.id === it.id) + 1 || ""} of ${list().length}</span><b dir="auto">${esc(sourceLabel(it))}</b>, ${esc(ago(it.published))}${more ? `, ${esc(more)}` : ""}</p>${v.why ? `<p class="why" dir="auto">${esc(v.why)}</p>` : ""}`;
    does.innerHTML = `${last ? word("Take it back", { act: "back", cls: "here" }) : ""}${word("Never again", { act: "gone", label: "Never show this story again" })}${word(ctx.phone() ? "Read on" : "The whole story", { href: story(it.id), label: "The whole story" })}${word("Ask Claude", { href: story(it.id, "ask") })}${word("Next", { act: "next" })}`;
  }
  const count = () => { const l = list(), i = l.findIndex((x) => x.id === at); of.textContent = over ? "" : i < 0 ? "" : `${i + 1} of ${l.length} that matter`; };
  function quiet() {
    const none = !list().length && !S.items.length, last = undo && Date.now() < undone; el.classList.add("quiet"); of.textContent = "";
    if (none) { const [head, body] = ctx.nothing(); from.innerHTML = `<p>${esc(body)}</p>`; does.innerHTML = waiting() ? "" : word("Look for news", { act: "refresh" }); lay(waiting() ? "" : head); }
    else { from.innerHTML = `<p><b>That was all that matters.</b> ${esc(ctx.updated())}</p>`; does.innerHTML = `${last ? word("Take it back", { act: "back", cls: "here" }) : ""}${list().length ? word("The ten again", { act: "again" }) : ""}${word("Every story", { href: "#/topics" })}${word("Short videos", { href: "#/reels" })}${word(S.status?.refreshing || S.checking ? "Looking for news" : "Look for news", { act: "refresh", off: S.status?.refreshing || S.checking ? "It is looking now" : "" })}`; lay("Quiet"); }
  }
  /** show one of them (an id), or the quiet */
  async function show(id, { wait } = {}) {
    clearTimeout(clock); clearTimeout(seen); const it = id && S.items.find((i) => i.id === id); at = it?.id || null; over = !it; busy = true; if (!(await letters())) el.classList.add("plainface"); if ((it?.id || null) !== at) return; el.classList.toggle("quiet", over);
    if (it) { words(it); lay(said(it)); h2.dataset.id = it.id; count(); } else quiet(); skin?.write({ wait: wait ?? (first ? .15 : .9) }); first = false; busy = false; arm(); if (late) { const w = late; late = ""; update(w); }
  }
  /** it holds as long as reading takes, then sinks back and the next one comes. Never under the hand or the keyboard, never with less motion */
  function arm() {
    clearTimeout(clock); clearTimeout(seen); if (over || !on || !at || document.hidden) return; const it = S.items.find((i) => i.id === at); if (!it) return; const id = at; seen = setTimeout(() => { if (at === id) D.tell(id); }, 3000);
    if (ctx.less() || !skin || hold || el.querySelector("footer :focus-visible") || ctx.busy()) return; clock = setTimeout(() => step(1, true), 2600 + readingMs({ title: said(it), why: it.why || "" }, "normal"));
  }
  function step(by, alone = false) {
    const l = list(); if (alone && at) D.tell(at); if (over) { if (by < 0 && l.length) show(l[l.length - 1].id); else if (l.length && !alone) { D.untell(); show(l[0].id); } return; }
    const i = l.findIndex((x) => x.id === at), next = l[i + by]; if (at && by > 0) D.tell(at); if (next) show(next.id); else if (by > 0) show(null); else ctx.say("This is the first one.");
  }
  function gone() { // the words went back under the skin: never again
    if (!at || busy) return; const id = at, l = list(), i = l.findIndex((x) => x.id === id), next = l[i + 1] || null; navigator.vibrate?.(12); D.wipe(id); undo = id; undone = Date.now() + 9000; setTimeout(() => { if (Date.now() >= undone - 50) { undo = null; does.querySelector('[data-do="back"]')?.remove(); } }, 9050); ctx.say("Gone. It never comes again."); show(next?.id || null, { wait: .5 });
  }
  function back() { if (!undo) return; const id = undo; undo = null; D.back(id); ctx.say(""); show(id); }

  ctx.parts.on(el, { next: () => step(1), gone, back, again: () => { D.untell(); show(list()[0]?.id || null); }, refresh: (n) => { if (!n.getAttribute("aria-disabled")) ctx.refresh(); } });
  h2.addEventListener("click", () => { if (!skin && at) ctx.go(story(at)); }); // with the skin the hand on it decides (below)
  for (const [n, v] of [["pointerenter", true], ["pointerleave", false]]) el.querySelector("footer").addEventListener(n, (e) => { if (e.pointerType !== "mouse") return; hold = v; arm(); }); el.addEventListener("focusin", arm); document.addEventListener("visibilitychange", () => { if (on) arm(); });
  let wide = 0; addEventListener("resize", () => { clearTimeout(wide); wide = setTimeout(() => { if (!on) { shape = null; return; } relay(); }, 60); }); const relay = () => { const it = S.items.find((i) => i.id === at); if (it) lay(said(it)); else quiet(); };

  /** something came while the words were being set: it is looked at again afterwards */
  function update(what) {
    if (busy) { if (!["feed", "fresh", "all"].includes(late)) late = what; return; } const l = list(); // new stories are not forgotten over the prices that came after them
    if (["feed", "fresh", "all"].includes(what)) { if (over || !at || !l.some((i) => i.id === at)) { const next = l.find((i) => !S.told.has(i.id)); if (next) show(next.id); else if (over) { quiet(); skin?.write({ wait: .1 }); } } else count(); } else if (over && what === "status") { const f = document.activeElement?.dataset?.do; const was = h2.textContent; quiet(); if (was !== h2.textContent) skin?.write({ wait: .1 }); if (f) does.querySelector(`[data-do="${f}"]`)?.focus(); }
  }

  const room = { sheet: () => shape, wiped: gone, pressed() { if (at) ctx.go(story(at)); }, turned: (by) => step(by) };
  return {
    el, async matter(st) { const [{ mount }, { default: act }] = await Promise.all([import("../matter/host.js"), import("../matter/news.js")]), a = act(room); await letters(); const m = await mount(st, a, { el, room }); stage = st; skin = m && a; el.classList.toggle("alive", !!m); if (on) arm(); return m; },
    /** it begins at the first one he has not seen: what he read, or passed with Next, is behind him. From Find he comes back to the one he was reading (same) */
    enter(_, how, old, same) { on = true; const next = stands(list().map((i) => i.id), S.told, at, same); if (next && next === at) { relay(); skin?.write({ wait: .1 }); arm(); } else show(next); },
    leave() { on = false; clearTimeout(clock); clearTimeout(seen); hold = false; },
    update,
    key(e) {
      if (["ArrowRight", "ArrowDown", "PageDown"].includes(e.key)) step(1); else if (["ArrowLeft", "ArrowUp", "PageUp"].includes(e.key)) step(-1); else if (["Delete", "Backspace"].includes(e.key)) gone(); else if (e.key === "Enter" && at && !e.target.closest?.("a, button")) ctx.go(story(at)); else return false; return true;
    }, undo: back,
  };
}
