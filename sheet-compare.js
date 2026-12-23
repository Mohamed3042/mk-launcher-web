// The compare sheet: two moments of one app that take turns by themselves, on the same spot, so what changed jumps at him with
// no hand on the glass. What stayed the same is dimmed. His thumb slides over the days under it to choose the moments.
import * as R from "./sheets-rules.js";

const BEAT = 950; // ms for each moment: slow enough to be calm, quick enough that the eye keeps the last picture

export function createCompareSheet(d) {
  const { $, $$, esc, g, S } = d;
  let app = null, shots = [], size = "", pair = null, turn = 0, timer = 0, held = false, whole = false, diff = null, wait = false, run = 0;
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const list = () => R.momentsOf(shots, size);
  const sizes = () => ["phone", "desktop"].filter((z) => shots.some((s) => s.size === z));
  const ratioOf = (z) => (z === "phone" ? 844 / 390 : 900 / 1440);
  const day = (t) => new Date(t * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const clock = (t) => new Date(t * 1000).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  const same = (a, b) => day(a) === day(b);

  /** everything this device already knows about the app's pictures, before the PC has said a word */
  function known(id) {
    const all = [...Object.values(S.shots.latest[id] || {}), ...(S.shots.changes || []).filter((c) => c.app === id).flatMap((c) => [c, c.before].filter(Boolean))];
    return [...new Map(all.map((s) => [s.id, s])).values()];
  }
  function lines() {
    const l = list(), repo = d.repoFor(app); if (!pair || !repo) return "";
    const from = l[pair.a].t, to = l[pair.b].t, seen = (repo.recent || []).filter((c) => { const t = Date.parse(c.date) / 1000; return t > from && t <= to && c.visible !== false; });
    if (!seen.length) return "";
    return `<ul>${seen.slice(0, 3).map((c) => `<li dir="auto">${esc(d.lineText(c))}</li>`).join("")}</ul>${seen.length > 3 ? `<button type="button" class="link-btn" data-vk-dip="none" data-act="repo" data-repo="${esc(repo.name)}">${seen.length - 3} more</button>` : ""}`;
  }
  const lamp = (who, s, other) => `<button type="button" class="blk-lamp ${who}" data-act="blk-lamp" data-v="${who}" data-vk-dip="none"><b>${day(s.t)}</b><span>${same(s.t, other.t) ? clock(s.t) : who === "b" && s === list().at(-1) ? "newest" : clock(s.t)}</span></button>`;
  function rule(l) {
    if (l.length < 2) return "";
    const n = l.length - 1, at = (i) => `${(i / n) * 100}%`;
    return `<div class="blk-rule" style="--a:${at(pair.a)};--b:${at(pair.b)}"><div class="blk-ticks" aria-hidden="true">${l.map((s, i) => `<i class="${s.changed ? "big" : ""}" style="left:${at(i)}"></i>`).join("")}</div><i class="blk-span" aria-hidden="true"></i>
      ${["a", "b"].map((w) => `<button type="button" class="blk-pin ${w}" role="slider" data-pin="${w}" data-vk-dip="none" aria-label="${w === "a" ? "The older picture" : "The newer picture"}" aria-valuemin="1" aria-valuemax="${l.length}" aria-valuenow="${pair[w] + 1}" aria-valuetext="${day(l[pair[w]].t)}, ${clock(l[pair[w]].t)}"></button>`).join("")}</div>`;
  }
  const pics = (s, cls) => `<div class="${cls}"><img src="${esc(s.thumb)}" alt="" draggable="false">${s.src !== s.thumb ? `<img src="${esc(s.src)}" alt="" draggable="false">` : ""}</div>`;
  function html(enter) {
    const l = list(), a = pair && l[pair.a], b = pair && l[pair.b], two = !!pair && pair.a !== pair.b;
    const z = sizes();
    return `<div class="blk ${size}${enter ? " enter" : ""}" style="--c:${esc(app.color || "var(--icon-default)")}">
      <div class="blk-top"><h2 dir="auto">${esc(app.name)}</h2>${z.length > 1 ? `<div class="blk-size" role="group" aria-label="Which screen">${z.map((v) => `<button type="button" class="icon-btn" data-act="blk-size" data-v="${v}" aria-pressed="${v === size}" aria-label="${v === "phone" ? "Phone" : "Computer"}">${g(v === "phone" ? "phone" : "laptop")}</button>`).join("")}</div>` : ""}${d.closeBtn()}</div>
      <div class="blk-main"><div class="blk-pic" style="--r:${ratioOf(size)}">${b ? `<button type="button" class="blk-hit" data-act="blk-hold" data-vk-dip="none" aria-label="${two ? "Stop or go on" : esc(app.name)}"></button><span class="shd-art">${g(app.icon || "grid")}</span><div class="blk-zoom">${two ? pics(a, "blk-a") : ""}${pics(b, "blk-b")}<i class="blk-spot" aria-hidden="true"></i></div>
        <span class="blk-word" role="status"></span>${two ? `<button type="button" class="blk-pause" data-act="blk-hold" data-vk-dip="none" aria-label="Stop or go on">${g("pause")}</button><button type="button" class="blk-whole" data-act="blk-whole" data-vk-dip="none" hidden>${whole ? "Close up" : "Whole page"}</button>` : ""}` : `<span class="blk-none">${g("camera")}</span>`}</div>
      <div class="blk-side">${two ? `<div class="blk-lamps">${lamp("a", a, b)}${lamp("b", b, a)}</div>` : b ? `<p class="blk-one">${wait ? "" : "Only this picture so far"}</p>` : `<p class="blk-one">${wait ? "" : "No pictures yet"}</p>`}
      <div class="blk-slot">${pair ? rule(l) : ""}</div><div class="blk-say">${two ? lines() : ""}</div>
      ${d.pcOnly(app) || (app.type === "app" && S.loaded && !S.online && !d.backup) ? "" : `<a class="btn blk-open" href="${esc(app.url)}" target="_blank" rel="noopener" data-open="${esc(app.id)}">Open${g("arrow-right")}</a>`}</div></div></div>`;
  }

  // ---------- the blinking ----------
  function show(who) {
    const root = $("#panel .blk"); if (!root) return;
    turn = who === "b" ? 1 : 0;
    root.classList.toggle("on-a", who === "a"); root.classList.toggle("held", held); const pb = $(".blk-pause", root), icon = held || calm() ? "play" : "pause"; if (pb && pb.dataset.i !== icon) { pb.dataset.i = icon; pb.innerHTML = g(icon); }
    for (const l of $$(".blk-lamp", root)) l.setAttribute("aria-pressed", String(l.dataset.v === who));
  }
  function beat() {
    clearInterval(timer);
    if (!pair || pair.a === pair.b || held || calm()) return;
    timer = setInterval(() => { if (!$("#panel .blk")) { clearInterval(timer); return; } if (!document.hidden) show(turn ? "a" : "b"); }, BEAT);
  }
  function frame() {
    const pic = $("#panel .blk-pic"), zoom = $("#panel .blk-zoom"); if (!pic || !zoom) return;
    const r = pic.getBoundingClientRect(), ratio = ratioOf(size);
    if (!r.width) return;
    const box = !whole && diff && diff.share < 0.4 ? diff.box : null, tall = r.height / r.width;
    if (whole || !box) { // the whole page, as large as it fits
      const w = Math.min(1, tall / ratio);
      zoom.style.cssText = whole || size === "phone" ? `width:${w * 100}%;left:${(1 - w) * 50}%;top:${Math.max(0, (r.height - r.width * w * ratio) / 2)}px` : `width:100%;left:0;top:${Math.max(0, (r.height - r.width * ratio) / 2)}px`;
      return;
    }
    const c = R.closeUp(box, ratio, tall);
    zoom.style.cssText = `width:${100 / c.w}%;left:${(-c.x / c.w) * 100}%;top:${(-c.y / c.h) * r.height}px`;
  }
  async function measure() {
    const mine = ++run, l = list(), pic = $("#panel .blk-pic");
    diff = null;
    if (!pair || pair.a === pair.b || !pic) { frame(); return; }
    const w = size === "phone" ? 30 : 48, h = Math.round(w * ratioOf(size));
    const read = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(i, 0, 0, w, h); try { ok(x.getImageData(0, 0, w, h).data); } catch (e) { no(e); } }; i.onerror = no; i.src = src; });
    try {
      const [A, B] = await Promise.all([read(l[pair.a].thumb), read(l[pair.b].thumb)]);
      if (mine !== run) return;
      diff = R.differ(A, B, w, h);
    } catch { if (mine !== run) return; }
    const root = $("#panel .blk"), spot = $("#panel .blk-spot"); if (!root || !spot) return;
    const few = diff && diff.share > 0 && diff.share < 0.4;
    if (few) { // one clean frame round what changed, the rest is dimmed
      const [x, y, bw, bh] = diff.box, px = 0.024, py = px / ratioOf(size);
      const x0 = Math.max(0.004, x - px), y0 = Math.max(0.004, y - py), x1 = Math.min(0.996, x + bw + px), y1 = Math.min(0.996, y + bh + py);
      spot.style.cssText = `left:${x0 * 100}%;top:${y0 * 100}%;width:${(x1 - x0) * 100}%;height:${(y1 - y0) * 100}%`;
    }
    root.classList.toggle("few", !!few); const wb = $(".blk-whole", root); if (wb) wb.hidden = !few && !whole; // nothing to come close to: it is the whole page already
    const word = $(".blk-word", root); word.textContent = diff && !diff.share ? "Looks the same" : diff && diff.share > 0.5 ? "All new" : "";
    frame();
  }
  function start() { show(calm() ? "b" : "a"); measure(); beat(); wire(); }

  // ---------- the thumb on the days ----------
  function wire() {
    const rule = $("#panel .blk-rule"); if (!rule) return;
    let who = "";
    const at = (e) => { const r = rule.getBoundingClientRect(), n = list().length; return Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left) / r.width) * (n - 1)))); };
    const go = (i, hold) => { const l = list(), next = R.slide(pair, i, l.length, hold); if (next.a !== pair.a || next.b !== pair.b) { pair = { a: next.a, b: next.b }; moved(next.who); } return next.who; };
    rule.addEventListener("pointerdown", (e) => { if (e.button) return; const pin = e.target.closest("[data-pin]"); try { rule.setPointerCapture(e.pointerId); } catch { /* gone */ } who = pin ? pin.dataset.pin : go(at(e)); rule.dataset.on = who; clearInterval(timer); show(who); e.preventDefault(); $(`[data-pin="${who}"]`, rule)?.focus({ preventScroll: true }); });
    rule.addEventListener("pointermove", (e) => { if (who) go(at(e), who); });
    for (const ev of ["pointerup", "pointercancel"]) rule.addEventListener(ev, () => { if (!who) return; who = ""; delete rule.dataset.on; beat(); });
    rule.addEventListener("keydown", (e) => {
      const pin = e.target.closest("[data-pin]"), n = list().length, w = pin?.dataset.pin; if (!w) return;
      const i = { ArrowLeft: pair[w] - 1, ArrowDown: pair[w] - 1, ArrowRight: pair[w] + 1, ArrowUp: pair[w] + 1, Home: 0, End: n - 1 }[e.key];
      if (i == null) return;
      e.preventDefault(); go(i, w); beat();
    });
  }
  /** a moment moved: its picture, its lamp and the words change in place, under the finger */
  function moved(who) {
    const root = $("#panel .blk"), l = list(), n = l.length - 1; if (!root) return;
    const rule = $(".blk-rule", root); rule.style.setProperty("--a", `${(pair.a / n) * 100}%`); rule.style.setProperty("--b", `${(pair.b / n) * 100}%`);
    for (const w of ["a", "b"]) {
      const s = l[pair[w]], pin = $(`[data-pin="${w}"]`, rule);
      pin.setAttribute("aria-valuenow", String(pair[w] + 1)); pin.setAttribute("aria-valuetext", `${day(s.t)}, ${clock(s.t)}`);
      const t = document.createElement("template"); t.innerHTML = lamp(w, s, l[pair[w === "a" ? "b" : "a"]]); $(`.blk-lamp.${w}`, root).innerHTML = t.content.firstElementChild.innerHTML;
    }
    const box = $(`.blk-${who}`, root), t = document.createElement("template"); t.innerHTML = pics(l[pair[who]], `blk-${who}`); box.innerHTML = t.content.firstElementChild.innerHTML;
    $(".blk-say", root).innerHTML = lines();
    show(who); measure();
  }

  async function open(id, before, after) {
    app = S.byId[id]; if (!app) return;
    held = false; whole = false; diff = null; wait = true;
    shots = known(id);
    const first = shots.find((s) => s.id === Number(after)) || (S.shots.changes || []).find((c) => c.app === id) || shots.find((s) => s.size === (innerWidth < 760 ? "phone" : "desktop")) || shots[0];
    size = first?.size || "desktop"; pair = R.pairOf(list(), before, after ?? first?.id);
    const mine = app, ids = pair && [list()[pair.a].id, list()[pair.b].id];
    d.openPanel(html(true), "compare"); start();
    let got = null;
    try { got = (await d.api(`/api/shots?app=${encodeURIComponent(id)}`)).shots; } catch { /* what the device knows stays */ }
    if (app !== mine || !$("#panel .blk")) return;
    wait = false;
    const now = pair && [list()[pair.a].id, list()[pair.b].id];
    if (got?.length) shots = [...new Map([...shots, ...got].map((s) => [s.id, { ...s, changed: s.changed || got.some((x) => x.id === s.id && x.changed) }])).values()];
    if (!size || !list().length) size = shots[0]?.size || "desktop";
    pair = now && now[0] !== now[1] ? R.pairOf(list(), ...now) : R.pairOf(list(), before, after ?? ids?.[1]);
    repaint(!!now && now[0] !== now[1]);
  }
  /** draw again; with `keep` the pictures stay as they are (only the days under them have grown) */
  function repaint(keep) {
    const root = $("#panel .blk"); if (!root) return;
    if (keep) { $(".blk-slot", root).innerHTML = rule(list()); $(".blk-say", root).innerHTML = lines(); wire(); if (sizes().length > 1 && !$(".blk-size", root)) { const t = document.createElement("template"); t.innerHTML = html(false); $("h2", root).after($(".blk-size", t.content)); } return; }
    root.outerHTML = html(false); start();
  }
  function act(name, el) {
    if (name === "blk-hold") { held = !held; if (calm()) show(turn ? "a" : "b"); else show(turn ? "b" : "a"); beat(); }
    if (name === "blk-lamp") { held = true; show(el.dataset.v); beat(); }
    if (name === "blk-whole") { whole = !whole; el.textContent = whole ? "Close up" : "Whole page"; $("#panel .blk").classList.toggle("whole", whole); frame(); }
    if (name === "blk-size" && el.dataset.v !== size) { size = el.dataset.v; pair = R.pairOf(list()); held = false; repaint(false); $(`[data-act="blk-size"][data-v="${size}"]`)?.focus({ preventScroll: true }); }
  }
  return { open, act, close() { clearInterval(timer); app = null; run++; }, resize: frame };
}
