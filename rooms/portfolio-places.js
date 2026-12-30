// The parts of Portfolio that say what stands where: the tabs over the wall, one trick with its sliders, who takes a seat in the World, and a wish. The room (portfolio.js) owns the state; here it only gets its form.
import * as P from "./portfolio-places-rules.js";

/** a torn opening with a picture, and over it the film as soon as it is seen */
export const gap = (esc, poster, film = "") => `<span class="gap"><img alt="" loading="lazy" decoding="async" draggable="false"${poster ? ` src="${esc(poster)}"` : ""}>${film ? `<video muted loop playsinline preload="none" data-src="${esc(film)}"></video>` : ""}<i class="lip"></i></span>`;

/** films play only while he sees them. less() = he wants less motion: then the picture stands */
export function watcher(less) {
  const eye = new IntersectionObserver((all) => { for (const { target: v, isIntersecting: on } of all) { if (on && !less()) { if (!v.src) v.src = v.dataset.src; v.muted = true; v.play().then(() => v.classList.add("runs"), () => {}); } else v.pause(); } }, { rootMargin: "60px" }), seen = new WeakSet();
  return { look(root) { for (const v of root.querySelectorAll("video[data-src]")) if (!seen.has(v)) { seen.add(v); eye.observe(v); } }, off: () => eye.disconnect() };
}

/** the row over the wall: each page as it moves, the chosen one is open. A small point: here something is not as everywhere */
export function tabs({ esc, d, works, stands, tab }) {
  const looks = new Map(d.front.all.map((v) => [v.id, v.look])), first = (page) => { const id = !page ? "" : page === "world" ? stands.world.wall.ids[0] : stands.pages[page].order.find((x) => !stands.pages[page].out.includes(x)); return (works.find((w) => (id ? w.id === id : w.show && !w.private)) || {}).poster || ""; };
  return `<div class="tabs" role="group" aria-label="Where">${P.TABS.map(([t, name, page]) => { const n = page ? P.apart(stands, page).n + (page === "ink" && stands.own ? 1 : 0) : 0; return `<button type="button" class="hole tab${n ? " own" : ""}" data-do="tab" data-v="${t}" aria-pressed="${t === tab}" aria-label="${name}${n ? ", not as everywhere" : ""}">${gap(esc, first(page), page === "world" ? stands.look : looks.get(page) || "")}<b>${name}</b></button>`; }).join("")}</div>`;
}

/** the line under the tabs: what is different here, and the one word that takes it back */
export function line({ word, choice, d, stands, tab, view, undone, knows }) {
  if (!tab || !stands) return ""; const page = P.pageOf(tab), works = tab !== "world" && (tab !== "tar" || view === "works"), a = works ? P.apart(stands, page) : { n: 0, words: [] }, says = (x) => `<span class="note">${x}</span>`;
  return (tab === "tar" ? choice("view", [["", "Tricks"], ["works", "Works"]], view, "What of it") + (view ? "" : word("Wish a trick", { act: "wish", cls: "main" })) : "") + a.words.map(says).join("") + (a.n ? word("As Everywhere", { act: "same", cls: "main" }) : "")
    + (undone ? word("Bring it back", { act: "unsame", cls: "main" }) : "") + (d.stands.follows.includes(page) ? "" : says("Page follows later")) + (knows ? "" : `<p class="hints"><span>${tab === "world" ? "Tap: choose" : "Tap: on, off"}</span><span>Hold: move</span></p>`);
}

/** one trick: it plays above, its sliders lie below it. Built once; after that only what changed moves, so that the film does not begin again with every answer of the PC */
export function trick(side, env) {
  const { esc, word, d, stands, id, works, undone } = env, t = d.tricks.find((x) => x.id === id), w = works.find((x) => x.id === t?.work); if (!t) { side.innerHTML = `${env.up}<header><h1 tabindex="-1">No such trick.</h1></header>`; side.dataset.trick = ""; return; }
  if (side.dataset.trick !== id) {
    side.dataset.trick = id;
    side.innerHTML = `${env.up}<div class="alone play"><div class="stage" style="--still:url('${esc(t.still || w?.poster || "")}');--tall:url('${esc(t.tall || t.still || w?.poster || "")}')">${d.try ? `<iframe title="${esc(t.name)}, live" src="${esc(P.tryOf(d.try, id, t.knobs, stands))}" sandbox="allow-scripts allow-same-origin" allow="autoplay" referrerpolicy="no-referrer"></iframe>` : ""}</div><div><header><h1 tabindex="-1" dir="auto">${esc(t.name || w?.name.en || id)}</h1><p class="note">${esc([t.gesture, t.what].filter(Boolean).join(". "))}</p></header>
      ${t.knobs.map((k) => `<label class="knob"><span>${esc(k.name)}</span><input type="range" data-knob="${esc(k.id)}" min="${k.min}" max="${k.max}" step="${k.step}"><i style="--at:${P.share(k, k.is)}"></i></label>`).join("")}${d.try && t.knobs.length ? "" : `<p class="note">${d.try ? "Nothing to tune." : "Not online yet."}</p>`}<div class="do start"></div></div></div>`;
  }
  for (const n of side.querySelectorAll("[data-knob]")) { const k = t.knobs.find((x) => x.id === n.dataset.knob), v = P.valueOf(stands, id, k); if (document.activeElement !== n || !n.matches(":active")) n.value = v; slid(n, k); }
  const on = stands.journey.includes(id), html = word(on ? "Take out" : "Put in", { act: "play", cls: on ? "" : "main" }) + (Object.keys(stands.tune[id] || {}).length ? word("Standard", { act: "asmade", cls: "main" }) : "") + (undone ? word("Bring it back", { act: "unsame", cls: "main" }) : ""), box = side.querySelector(".play .do"); if (box.innerHTML !== html && box.dataset.was !== html) { box.dataset.was = html; box.innerHTML = html; }
}
export const slid = (n, k) => n.style.setProperty("--v", P.share(k, +n.value));
/** the sliders stand elsewhere: the trick plays again with them. replace: each change would otherwise be a step for "back" */
export function again(side, d, stands, id) { const f = side.querySelector("iframe"), t = d.tricks.find((x) => x.id === id); if (!f || !t) return; const to = P.tryOf(d.try, id, t.knobs, stands); if ((f.dataset.now || f.getAttribute("src")) !== to) { f.dataset.now = to; f.contentWindow.location.replace(new URL(to, location.href).href); } }

const lying = (esc, w, { act, on = null, note = "", off = false }) => `<li><button type="button" class="hole${w.tall ? " tall" : ""}" data-do="${act}" data-v="${esc(w.id)}"${on === null ? "" : ` aria-pressed="${on}"`}${off ? ` aria-disabled="true"` : ""}>${gap(esc, w.poster)}<b dir="auto">${esc(w.name.en)}</b>${note ? `<small>${esc(note)}</small>` : ""}</button></li>`;
const pile = (name, list) => (list.length ? `<h2>${name}</h2><ul class="holes ready">${list.join("")}</ul>` : "");

/** who takes this seat */
export function seat({ esc, d, stands, works, row, at }) {
  const r = stands.world[row], name = P.ROWS.find(([x]) => x === row)?.[1]; if (!r || !(at >= 0 && at < r.most)) return `<header><h1 tabindex="-1">No such seat.</h1></header>`;
  const { ready, make, none } = P.sitters(works, { ...d, stands }), here = r.ids[at], note = (w) => { const n = r.ids.indexOf(w.id); return n === at ? "Sits here" : n >= 0 ? `Seat ${n + 1}` : ""; }, tile = (w) => lying(esc, w, { act: "sit", on: w.id === here, note: note(w) });
  return `<header><h1 tabindex="-1">${name}, seat ${at + 1}</h1></header>${pile("Has a clip", ready.map(tile))}${pile("Needs a clip", make.map((w) => lying(esc, w, { act: "sit", on: false, note: note(w) || "No clip yet" })))}${pile("No film", none.map((w) => lying(esc, w, { act: "none", on: false, off: true })))}`;
}

/** first the work, then what it should do. Nothing said = a surprise */
export function wish({ esc, word, d, works, one, words }) {
  const w = works.find((x) => x.id === one), old = (d.wishes || []).find((x) => x.work === one);
  if (w) return `<header><h1 tabindex="-1">Wish a trick</h1></header><div class="alone"><span class="hole" aria-hidden="true">${gap(esc, w.poster)}<b dir="auto">${esc(w.name.en)}</b></span><div>${old?.state === "building" ? `<p class="note">Being built.</p>` : `<label class="field tellit"><span>What happens?</span><textarea data-k="wish" data-unsent rows="3" maxlength="400" dir="auto" enterkeyhint="done" placeholder="Say or type">${esc(words)}</textarea></label><div class="do start">${word(words.trim() ? "Wish it" : "Surprise me", { act: "wished", cls: "main" })}${old ? word("Take it back", { act: "unwish" }) : ""}</div>`}</div></div>`;
  const { fresh, more } = P.wishable(works, d), wished = new Set((d.wishes || []).map((x) => x.work)), tile = (x) => lying(esc, x, { act: "wishfor", note: wished.has(x.id) ? "Wished" : "" });
  return `<header><h1 tabindex="-1">Wish a trick</h1><p class="note">For which work?</p></header>${pile("No trick yet", fresh.map(tile))}${pile("Another trick", more.map(tile))}`;
}
