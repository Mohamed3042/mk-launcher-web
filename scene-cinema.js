// Cinema: a dark room with one screen. The strip under it holds every film, the best ones standing tallest; spin it and
// the first film in view is on the screen. The button takes that film to its cuts and on to the portfolio.
import * as R from "./cinema-rules.js";
import { standing, nearest } from "./scenes-rules.js";

const LEAD = 16; // px of strip before the film that is on the screen

export function createCinemaScene(d) {
  const { $, $$, esc, g, greyBtn, backup, C, localSet } = d;
  let key = "", moved = false, lit = false, raf = 0;

  const list = () => R.sortChoices(R.filterChoices(C.choices, C.product), C.sort);
  const onNow = (c) => ["en", "ar"].filter((l) => c.members.some((m) => m.id === R.leadInfo(l, C.data)?.id));
  // the backup has no library pictures; for the film on the site the site's own card will do
  const full = (c) => (c.main?.poster ? `${c.main.poster}&size=full` : onNow(c).length ? R.leadInfo(onNow(c)[0], C.data)?.item?.card || "" : "");
  function current(l = list()) { return l.find((c) => c.key === key) || l.find((c) => onNow(c).length) || l[0] || null; }

  function words(c) {
    const on = onNow(c), info = on.length ? R.leadInfo(on[0], C.data) : null;
    const where = on.length === 1 ? (on[0] === "en" ? ", English" : ", Arabic") : "";
    const wait = info?.pending && !backup ? `<p class="cins-wait">${g("clock")}Next: ${esc(d.filmName(info.picked))}</p>` : "";
    const facts = [R.clock(c.seconds), c.product, c.en && c.ar ? "EN + AR" : c.ar ? "Arabic" : ""].filter(Boolean);
    return `<div class="cins-words">${on.length ? `<span class="cins-on"><i></i>On your site${where}</span>` : ""}
      <h2 dir="auto">${esc(R.publicName(c.title))}</h2><p class="cins-facts">${facts.map((f) => `<span>${esc(f)}</span>`).join("")}</p>${wait}
      <button type="button" class="btn primary cins-go" data-act="cin-open" data-key="${esc(c.key)}">${g(c.ranked || backup ? "scissors" : "sparkles")}${c.ranked || backup ? (on.length ? backup ? "Open" : "Change its cuts" : "Put it on my site") : "Find its best cuts"}</button></div>
      <div class="cins-score" role="img" aria-label="${c.best == null ? "Not ranked yet" : `Best cuts ${c.best} out of 100`}"><b class="num">${c.best ?? "–"}</b>${c.best == null ? "" : "<span>of 100</span>"}</div>`;
  }
  const picture = (c) => (full(c) ? `<img src="${esc(full(c))}" alt="" decoding="async">` : `<span class="cins-blank">${g("film")}</span>`);

  function render(job) {
    const l = list(), c = current(l), prods = R.productsOf(C.choices), films = C.data.films || [];
    if (c) key = c.key;
    const unranked = films.filter((f) => !f.cuts.ranked).length;
    const rank = backup ? "" : C.data.tools?.rank ? `<button type="button" class="btn sm" data-act="cin-rank-all"${C.job?.running ? " disabled" : ""}>${g("sparkles")}${unranked ? `Rank ${unranked} new` : "Rank all again"}</button>` : "";
    const frames = l.map((x) => `<button type="button" class="cins-frame" data-act="cin-pick" data-key="${esc(x.key)}" data-vk-dip="none" style="--s:${standing(x.best)}" aria-pressed="${x === c}" aria-label="${esc(R.publicName(x.title))}${x.best == null ? ", not ranked" : `, ${x.best} out of 100`}">
      <span class="cins-thumb"><em dir="auto">${esc(R.publicName(x.title))}</em>${x.main.poster ? `<img src="${esc(x.main.poster)}" alt="" loading="lazy" decoding="async">` : ""}</span><b class="num">${onNow(x).length ? "<i></i>" : ""}${x.best ?? "–"}</b></button>`).join("");
    const worlds = (C.data.worlds || []).map((w) => {
      const id = w.id.replace(/^site:/, ""), on = ["en", "ar"].every((x) => R.leadInfo(x, C.data)?.id === id);
      return `<button type="button" class="chip" data-act="${backup ? "cin-gh-world" : "cin-world"}" data-v="${esc(w.id)}" aria-pressed="${on}"${on || C.job?.running ? " disabled" : ""}>${esc(w.name)}</button>`;
    }).join("");
    const enter = !lit; lit = true;
    return `<div class="cins${enter ? " enter" : ""}"><div class="cin-jobslot" aria-live="polite">${job}</div>
      ${c ? `<section class="cins-room" aria-label="On the screen"><div class="cins-screen">${picture(c)}</div><div class="cins-front">${words(c)}</div></section>
      <div class="cins-strip" role="group" aria-label="Films" tabindex="-1">${frames}</div>` : d.note("film", "No films here.")}
      <div class="cins-tools"><div class="seg" role="group" aria-label="Order"><button type="button" data-act="cin-sort" data-v="best" aria-pressed="${C.sort === "best"}">Best</button><button type="button" data-act="cin-sort" data-v="new" aria-pressed="${C.sort === "new"}">Newest</button></div>
        <select class="cins-of" aria-label="Which films"><option value="all">All ${C.choices.length} films</option>${prods.map((p) => `<option value="${esc(p.name)}"${C.product === p.name ? " selected" : ""}>${esc(p.name)} (${p.count})</option>`).join("")}</select>${rank}
        ${C.data.site ? `<a class="btn sm ghost" href="${esc(C.data.site)}" target="_blank" rel="noopener">${g("external")}My site</a>` : ""}</div>
      ${worlds ? `<div class="cins-worlds"><span>Or no film:</span>${worlds}${backup ? `<div class="cin-ghslot" aria-live="polite">${d.ghNote("worlds")}</div>` : ""}</div>` : ""}</div>`;
  }

  /** no film to show: the room stays dark and says why */
  const dark = (words, glyph = "film") => `<div class="cins"><div class="cins-dark" role="status">${g(glyph)}<h2${words ? "" : ' class="sr"'}>${esc(words || "Looking for your films")}</h2></div></div>`;

  function show(k) {
    const c = list().find((x) => x.key === k);
    if (!c || k === key) return;
    key = k;
    const screen = $(".cins-screen"), front = $(".cins-front");
    if (!screen || !front) return;
    screen.innerHTML = picture(c);
    front.innerHTML = words(c);
    for (const f of $$(".cins-frame")) f.setAttribute("aria-pressed", String(f.dataset.key === k));
    light(c);
  }
  function light() { document.documentElement.style.setProperty("--glow", "#6b4a2a"); }
  const middle = (el, strip, smooth) => strip.scrollTo({ left: el.offsetLeft - LEAD, behavior: smooth && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "auto" });
  function pick(k) {
    const el = $(`.cins-frame[data-key="${CSS.escape(k)}"]`), strip = $(".cins-strip");
    moved = false; // the scroll that follows is ours: it must not choose the films it passes
    show(k);
    if (el && strip) middle(el, strip, true);
  }
  function mount() {
    const strip = $(".cins-strip"); if (!strip) return;
    const el = $('.cins-frame[aria-pressed="true"]', strip);
    if (el) middle(el, strip, false);
    moved = false;
    for (const ev of ["pointerdown", "touchstart", "wheel"]) strip.addEventListener(ev, () => { moved = true; }, { passive: true });
    strip.addEventListener("scroll", () => {
      if (!moved || raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const f = $$(".cins-frame", strip);
        if (f.length) show(f[nearest(f.map((x) => x.offsetLeft), strip.scrollLeft + LEAD)].dataset.key);
      });
    }, { passive: true });
    strip.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      const f = $$(".cins-frame", strip), next = f[f.findIndex((x) => x.dataset.key === key) + (e.key === "ArrowRight" ? 1 : -1)];
      e.preventDefault();
      if (next) { pick(next.dataset.key); next.focus({ preventScroll: true }); }
    });
    $(".cins-of")?.addEventListener("change", (e) => { C.product = e.target.value; localSet("cinemaProduct", C.product); key = ""; d.redraw(); });
  }
  return { render, dark, mount, pick, light, leave() { lit = false; } };
}
