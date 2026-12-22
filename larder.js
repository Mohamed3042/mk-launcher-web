import * as L from "./larder-rules.js";
import { createSim } from "./larder-sim.js";
import { Tar } from "./tar-draw.js";
import { createCorner } from "./larder-corner.js";
const FOLD = new URL("./art/tar-folds.webp", import.meta.url).href, REST_PC = 90_000, REST_PHONE = 5_000;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, ease = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
const DEPTH = [1, 0.8, 0.3], DIM = [0, 0.05, 0.25];
const MATTER = {
  full: { dry: 0, full: 1, lit: 1 }, calm: { dry: 0.12, full: 0.96, lit: 0 }, pump: { dry: 0.35, full: 0.9, lit: 0.5 },
  dry: { dry: 1, full: 0.84, lit: 0 }, cracked: { dry: 0.7, full: 0.92, lit: 0 },
};
const NONE = [0, 0, 0], BONE = [2.6, 2.5, 2.3];
export function rgb(hex) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex || ""); if (!m) return [0.3, 0.33, 0.36];
  const n = parseInt(m[1], 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((x) => x / 255), top = Math.max(...c, 0.2);
  return c.map((x) => (x / top) * 0.72 + 0.03);
}
export function createLarder(d) {
  const sim = createSim(), nodes = new Map(), away = new Set(), root = document.createElement("section");
  root.className = "larder"; root.setAttribute("aria-label", "Apps");
  root.innerHTML = `<canvas class="larder-tar" aria-hidden="true"></canvas><div class="larder-corner" aria-hidden="true"></div>
    <header class="larder-title desk-only"><h1>${d.esc(d.title)}</h1><div class="summary"></div></header><div class="larder-web"></div><div class="larder-words" aria-hidden="true"></div>`;
  const canvas = root.querySelector("canvas"), web = root.querySelector(".larder-web"), words = root.querySelector(".larder-words"), sum = root.querySelector(".summary"), cornerBox = root.querySelector(".larder-corner");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let model = { apps: [], byId: {}, pins: [], groups: [] }, plan = null, key = "", wall = [], shift = {}, q = "", found = [];
  let tar = null, tarState = "", live = false, raf = 0, last = 0, awake = 0, clock = 0, dirty = true, view = { y: 0, h: 0 };
  let look = [0, 0], lookTo = [0, 0], hover = null, open = null, freed = null, was = null, backTimer = 0;
  const corner = d.corner ? createCorner(cornerBox, { wake: () => wake(400) }) : null, body = (id) => sim.drops.get(id);
  function groupsNow() {
    const pinned = new Set(model.pins), runs = (g) => model.apps.some((a) => a.group === g.id && a.type === "app");
    const of = (want) => model.groups.filter(want).map((g) => ({ id: g.id, name: g.name, ids: model.apps.filter((a) => a.group === g.id && !pinned.has(a.id)).map((a) => a.id) })).filter((g) => g.ids.length);
    return { groups: of(runs), deep: of((g) => !runs(g)) };
  }
  function measure() {
    const phone = d.phone(), w = root.clientWidth || innerWidth, hw = !corner ? 0 : Math.round(phone ? clamp(w * 0.29, 96, 150) : clamp(w * 0.185, 150, 290));
    return { w, h: phone && plan?.phone && plan.w === w ? plan.h : innerHeight, phone,
      corner: { w: hw, h: phone ? 0 : Math.round(hw * 1.367) }, top: d.top(phone), bottom: d.bottom(phone) };
  }
  function lay() {
    const m = measure(), { groups, deep } = groupsNow(), pins = model.pins.filter((id) => model.byId[id]), next = JSON.stringify([m, pins, groups, deep]);
    if (next === key) return false; key = next;
    const old = new Map([...sim.drops].map(([id, b]) => [id, b.x])), first = !plan, keep = document.activeElement?.closest?.(".drop")?.dataset.id;
    plan = { ...L.layout({ ...m, pins, groups, deep }), ...m }; sim.clear(); shift = {}; nodes.clear(); web.textContent = words.textContent = "";
    root.style.height = `${Math.round(plan.height)}px`; root.style.setProperty("--k", clamp(plan.k, 1, 1.25).toFixed(3)); cornerBox.style.width = `${m.corner.w}px`; cornerBox.style.height = `${Math.round(m.corner.w * 1.367)}px`; corner?.size(m.corner.w, Math.round(m.corner.w * 1.367));
    for (const l of plan.lanes) {
      sim.cord(l.id, l.pts); shift[l.id] = { x: 0, v: 0, held: false, min: Math.min(0, l.x1 - l.wide) };
      const el = document.createElement("div"); el.className = `lane layer-${l.layer}`;
      if (l.name) { el.setAttribute("role", "group"); el.setAttribute("aria-label", `${l.name}, ${l.group === "pins" ? pins.length : l.count}`); }
      if (l.name && l.label) { const n = document.createElement("h2"); n.className = "lane-name"; n.textContent = l.name; n.style.transform = `translate(${l.label.x}px, ${l.label.y}px)`; el.append(n); }
      web.append(el);
      for (const p of plan.drops) {
        if (p.lane !== l.id) continue;
        const b = sim.drop(p.id, { cord: l.id, at: p.at, len: p.len, r: p.a * 1.16, layer: p.layer, mass: l.layer ? 0.5 : 1 }); b.p = p;
        nodes.set(p.id, { el: null, say: null, slot: el, sig: "", a: p.a, matter: "", m: { ...MATTER.calm }, s: 1, sTo: 1, gone: 0, goneTo: 0, holding: null, turn: 0, first: 0, fresh: false, color: NONE, phase: L.seed(p.id) * 6.3, at: "", tilt: "" });
        paint(p.id);
        if (!first && !reduced.matches && old.has(p.id)) sim.kick(p.id, clamp((p.x - old.get(p.id)) * 0.6, -160, 160));
      }
    }
    wall = threads(); if (keep) nodes.get(keep)?.el.focus({ preventScroll: true }); if (q) search(q, found); dirty = true; return true;
  }
  function paint(id) {
    const n = nodes.get(id), a = model.byId[id], b = body(id); if (!n || !a) return false;
    const p = b.p, state = d.state(a), how = d.how(a), edit = !!model.edit && p.lane.startsWith("pins"), fresh = !!model.fresh?.has(id), matter = L.matterOf({ state, type: a.type, online: d.online() });
    const word = edit ? "Remove" : how === "start" ? "Start" : ["down", "starting"].includes(state) ? d.word(a) : "", sig = JSON.stringify([matter, how, word, fresh, a.name, a.url, a.color, edit]);
    if (sig === n.sig) return false;
    if (n.matter && matter !== n.matter) {
      if (matter === "full" && n.matter === "pump") { n.first = 1; sim.kick(id, 60, -420); corner?.act("glad"); }
      if (matter === "cracked") corner?.act("warn");
    } else if (!n.matter) n.m = { ...MATTER[matter] };
    n.matter = matter; n.fresh = fresh; n.sig = sig; n.color = rgb(a.color);
    const link = !edit && how === "open", el = document.createElement(link ? "a" : "button"), focus = n.el && document.activeElement === n.el;
    el.className = `drop tile ${matter} layer-${p.layer}`; el.dataset.id = id; el.draggable = false;
    if (link) { el.href = a.url; el.target = "_blank"; el.rel = "noopener"; el.dataset.open = id; }
    else { el.type = "button"; el.dataset.act = edit ? "unpin" : how === "start" ? "start" : "needs-pc"; if (!edit && how === "grey") { el.dataset.why = "open"; el.setAttribute("aria-disabled", "true"); el.classList.add("needs-pc"); } }
    const verb = edit ? "Remove " : how === "start" ? "Start " : "", tail = [d.word(a), fresh ? "changed since your last visit" : ""].filter(Boolean).join(", ");
    el.setAttribute("aria-label", `${verb}${a.name}${tail && !edit ? `, ${tail}` : ""}`);
    el.style.setProperty("--w", `${Math.round(p.w)}px`); el.style.setProperty("--a", `${(p.a * 1.6).toFixed(1)}px`);
    const kind = matter === "cracked" ? "cracked" : state, mark = word ? `<span class="mark ${kind}">${d.esc(word)}</span>` : fresh ? `<span class="mark new">New</span>` : "";
    el.innerHTML = `<span class="drop-icon">${d.icon(a)}</span>`;
    const say = document.createElement("span"); say.className = `drop-words layer-${p.layer} ${matter}`; say.style.cssText = el.style.cssText; say.innerHTML = `<span class="name${state === "up" ? " on" : ""}" dir="auto">${d.esc(a.name)}</span>${mark}`;
    if (n.el) { n.el.replaceWith(el); n.say.replaceWith(say); } else { n.slot.append(el); words.append(say); } n.say = say;
    n.el = el; n.at = n.tilt = ""; hide(n); place(id, n); if (focus) el.focus({ preventScroll: true }); return true;
  }
  function hide(n) { if (n.goneTo) { n.el.tabIndex = -1; n.el.setAttribute("aria-hidden", "true"); } else { n.el.removeAttribute("tabindex"); n.el.removeAttribute("aria-hidden"); } }
  function place(id, n) {
    const b = body(id), k = DEPTH[b.layer], at = `translate(${(b.x + look[0] * k).toFixed(1)}px,${(b.y + look[1] * k).toFixed(1)}px)${Math.abs(n.s - 1) > 0.002 ? ` scale(${n.s.toFixed(3)})` : ""}`;
    if (at !== n.at) { n.at = at; n.el.style.transform = at; n.say.style.transform = at.split(" scale")[0]; n.say.style.setProperty("--s", n.s.toFixed(3)); }
    const o = n.gone > 0.97 ? "0" : n.gone < 0.02 ? "" : (1 - n.gone).toFixed(2); if (n.el.style.opacity !== o) for (const e of [n.el, n.say]) { e.style.opacity = o; e.style.visibility = o === "0" ? "hidden" : ""; }
    const tilt = Math.abs(n.turn) < 0.003 ? "" : `rotate(${n.turn.toFixed(3)}rad)`; if (n.tilt !== tilt) { n.tilt = tilt; n.el.firstElementChild.style.transform = tilt; }
  }
  function threads() {
    const out = [], back = plan.lanes.filter((l) => l.layer === 2 || l.id === "pins-0"), n = plan.phone ? 5 : 9;
    back.forEach((l, i) => {
      const up = back[i - 1]; for (let j = 0; j < n; j++) {
        const s = L.seed(l.id, j + 3), t = L.seed(l.id, j + 40), u = (j + 0.15 + 0.7 * s) / n, r = L.seed(l.id, j + 80);
        if (up && t < 0.72 && Math.abs(up.y - l.y) < 160 * plan.k) out.push({ a: l.id, u, b: up.id, v: clamp(u + (t - 0.36) * 0.16, 0.02, 0.98), r: 0.9 + 2.2 * r * r, sag: 4 + 12 * s });
        else if (!up) out.push({ a: l.id, u, b: null, v: (t - 0.5) * 120, r: 1.2 + 2.6 * r, sag: 3 });
      }
    });
    return out;
  }
  const A = [0, 0], B = [0, 0], beatOf = (t) => { const x = ((t % 1) + 1) % 1; return Math.exp(-(((x - 0.12) / 0.05) ** 2)) + 0.6 * Math.exp(-(((x - 0.3) / 0.06) ** 2)); };
  const mat = (unit, dry, far, lit = 0, color = NONE) => { const l = tar.look; l.unit = unit; l.dry = dry; l.far = far; l.beat = lit; l.color = color; };
  function drawWeb() {
    const T = tar, k = plan.k, pushed = q ? 0.35 : 0; T.begin(); T.slide = [0, -view.y]; T.beat = 0.5 + 0.5 * Math.sin(clock * 2.1);
    const lanes = new Map(plan.lanes.map((l) => [l.id, l])), off = (layer) => [look[0] * DEPTH[layer], look[1] * DEPTH[layer] - view.y];
    for (const w of wall) {
      const c = sim.cords.get(w.a), [ox, oy] = off(lanes.get(w.a).layer); sim.on(c, w.u, A); if (w.b) sim.on(sim.cords.get(w.b), w.v, B); else { B[0] = A[0] + w.v * k; B[1] = -30; }
      const mx = (A[0] + B[0]) / 2 + w.sag * 0.4, my = (A[1] + B[1]) / 2 + w.sag; mat(0.5 * k, 0.3, 0.42 + pushed * 0.5);
      T.strand(A[0] + ox, A[1] + oy, w.r * k * 1.5, mx + ox, my + oy, w.r * k * 0.6); T.strand(mx + ox, my + oy, w.r * k * 0.6, B[0] + ox, B[1] + oy, w.r * k * 1.4);
    }
    for (const l of plan.lanes) {
      const c = sim.cords.get(l.id), [ox, oy] = off(l.layer), near = l.layer < 2, r = (near ? 8.2 : 5.6) * k, X = (i) => c.rest[i][0] + c.d[i][0] + c.shift + ox, Y = (i) => c.rest[i][1] + c.d[i][1] + oy;
      mat((near ? 0.8 : 0.55) * k, near ? 0.12 : 0.3, DIM[l.layer] + pushed);
      for (let i = 0; i + 1 < c.rest.length; i++) { const s = L.seed(l.id, i), e = L.seed(l.id, i + 1); T.strand(X(i), Y(i), r * (0.65 + 0.8 * s), X(i + 1), Y(i + 1), r * (0.65 + 0.8 * e)); if (s > 0.55) T.body(X(i), Y(i) + r * 0.4, r * 0.55); }
    }
    for (const [id, n] of nodes) { const b = body(id), o = off(b.layer); if (n.gone < 0.97 && b.y + o[1] > -160 && b.y + o[1] < view.h + 160) drawDrop(id, n, b, o); }
  }
  function drawDrop(id, n, b, [ox, oy]) {
    const T = tar, k = plan.k, m = n.m, a = n.a * n.s, u = clamp(a / 46, 0.34, 1.5), far = DIM[b.layer] * (1 - clamp((n.s - 1) * 2, 0, 1)), x = b.x + ox, y = b.y + oy, ax = b.ax + ox, ay = b.ay + oy, pump = n.matter === "pump";
    const pulse = m.lit > 0.01 ? beatOf(clock * 0.9 + n.phase) : 0, R = a * (m.full * (1 + 0.022 * pulse * m.lit) + (pump ? 0.03 * Math.sin(clock * 7 + n.phase) : 0)), cs = Math.cos(n.turn), sn = Math.sin(n.turn);
    const at = (X, Y) => [x + (X * cs - Y * sn) * R, y + (X * sn + Y * cs) * R], [tx, ty] = at(0, -1.28), vx = clamp((b.x - b.px) * 9, -26, 26), slack = m.dry * 9 * k * (L.seed(id, 9) - 0.5);
    mat(u * 0.9, m.dry * 0.8, far); let px = ax, py = ay, pr = 5.6 * u; if (b.free) T.strand(ax, ay, pr, ax, ay + 15 * u, 1.2 * u);
    for (let i = 1; i <= 4 && !b.free; i++) { const t = i / 4, bow = Math.sin(Math.PI * t), X = mix(ax, tx, t) + (slack - vx) * bow, Y = mix(ay, ty, t), wave = pump ? 1 + 0.9 * Math.exp(-40 * (((clock * 1.6 + n.phase) % 1.3) - t) ** 2) : 1, r = u * (1.9 + 9.5 * Math.abs(t - 0.45) ** 1.5) * wave; T.strand(px, py, pr, X, Y, r); px = X; py = Y; pr = r; }
    T.body(ax, ay, 0.8 * u);
    if (pump) for (const s of [-1, 1]) { const X = mix(ax, tx, 0.55) + s * 10 * u, Y = mix(ay, ty, 0.55); T.strand(ax + s * 9 * u, ay, 1.6 * u, X, Y, 0.9 * u); T.strand(X, Y, 0.9 * u, tx + s * 5 * u, ty + 6 * u, 1.8 * u); }
    if (n.fresh) {
      const s = 6.5 * u, X = mix(ax, x, 0.5) + s - vx * 0.7, Y = mix(ay, ty, 0.5), run = (clock * 0.22 + n.phase) % 1; mat(u * 0.5, 0, 0, 1, BONE);
      T.strand(ax + s, ay, 1.1 * u, X, Y, 0.75 * u); T.strand(X, Y, 0.75 * u, x + s * 1.2, ty + 4 * u, 1.2 * u); T.strand(mix(ax, x, run) + s, mix(ay, ty, run), 2.2 * u, mix(ax, x, run) + s, mix(ay, ty, run) + 3 * u, 2.6 * u);
    }
    mat(u, m.dry, far, m.lit * (0.42 + 0.75 * pulse) * (1 + 2 * n.first), n.color);
    const c = (x0, y0, r0, x1 = x0, y1 = y0, r1 = r0) => T.body(...at(x0, y0), r0 * R, ...at(x1, y1), r1 * R);
    const s1 = L.seed(id, 5) - 0.5, s2 = L.seed(id, 6) - 0.5; c(-0.46, -0.34, 0.54 + 0.08 * s1, 0.46, -0.3, 0.52 - 0.08 * s1); c(-0.44 + 0.1 * s2, 0.4, 0.56 - 0.06 * s2, 0.44, 0.42, 0.55 + 0.08 * s2); c(0.1 * s1, -0.7, 0.44, 0, -1.34, 0.06); if (m.dry < 0.6) c(0.5 * s2, 0.86, 0.2, 0.5 * s2, 1.12, 0.03);
    if (n.matter === "cracked") c(0.1, -0.78, 0.3); if (n.matter === "cracked" || id === model.needs) sinew(id, [ax, ay], at(0.44, -0.8), u);
    const half = a * 0.8 * (n.matter === "dry" ? 0.86 : 1); T.hole(x, y, half - 1.5 * u, half * 0.48, n.turn);
  }
  function sinew(id, [ax, ay], [x, y], u) {
    const T = tar, X = ax + 13 * u, short = y - ay < 34 * u, gap = Math.max(16 * u, y - ay), f = clamp(gap / (62 * u), 0.42, 1), sway = 1.4 * Math.sin(clock * 0.9 + L.seed(id) * 6) * u, red = (x0, y0, r0, x1, y1, r1) => { T.strand(x0, y0, r0 * f, x1, y1, r1 * f); T.crack(x0, y0, x1, y1, Math.max(0.3, Math.min(r0, r1) * 0.7 * f)); };
    mat(u * 0.4, 0.2, 0); let px = X, py = ay, pr = 2 * u; const down = gap * 0.52, end = [X + 1.5 * u + sway, ay + down];
    for (let i = 1; i <= 3; i++) { const t = i / 3, qx = mix(X, end[0], t) + (i === 2 ? 1.6 * u : 0), qy = ay + down * t, qr = u * mix(1.7, 0.95, t); red(px, py, pr, qx, qy, qr); px = qx; py = qy; pr = qr; }
    for (const [dx, dy] of short ? [[0.5, 5]] : [[-2.6, 6.5], [0.7, 9], [3, 5]]) red(px, py, 0.8 * u, px + dx * u * f + sway * 0.6, py + dy * u * f, 0.3 * u);
    if (short) { red(x, y + 2 * u, 0.9 * u, x + 0.6 * u, y - 2 * u, 0.3 * u); return; }
    const v = u * f; red(x, y + 3 * v, 2.2 * u, x + 1.2 * v, y - 5 * v, 1.1 * u); red(x + 1.2 * v, y - 5 * v, 0.8 * u, x - 0.6 * v, y - 9 * v, 0.3 * u); red(x + 1.2 * v, y - 5 * v, 0.8 * u, x + 3.4 * v, y - 8 * v, 0.3 * u);
  }
  const band = () => { canvas.style.cssText = `width:${plan.w}px;height:${view.h}px;transform:translateY(${view.y}px)`; };
  function fit(force) {
    if (!tar || !plan || open) return; force ||= !view.h; const y = scrollY - root.offsetTop, full = root.offsetHeight + 60, M = plan.phone ? 150 : 110;
    if (!force && (y > full || (y >= view.y && (y + innerHeight <= view.y + view.h || view.y + view.h >= full)))) return;
    const h = Math.min(innerHeight + 2 * M, full), top = clamp(y - M, 0, Math.max(0, full - h)); if (!force && top === view.y && h === view.h) return;
    view = { y: top, h }; band(); tar.resize(plan.w, h, Math.min(devicePixelRatio || 1, 2, Math.sqrt(5.2e6 / (plan.w * h)))); dirty = true;
  }
  async function pour() {
    if (tarState || !live) return; tarState = "loading";
    try {
      const bmp = await createImageBitmap(await (await fetch(FOLD)).blob(), { colorSpaceConversion: "none" }); tar = new Tar(canvas, bmp);
      for (let i = 0; i < 500 && !tar.ready; i++) await new Promise((r) => setTimeout(r, 12));
      tarState = "ready"; fit(true); if (live) frame(0); root.classList.add("wet"); wake(600);
    } catch (e) { console.warn("larder:", e.message); tar = null; tarState = "none"; }
  }
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); root.classList.remove("wet"); tar = null; tarState = "lost"; if (open) shut(); });
  canvas.addEventListener("webglcontextrestored", () => { tarState = ""; pour(); });
  function wake(ms = 0) { awake = Math.max(awake, performance.now() + ms); if (!raf && live && !document.hidden) { last = 0; raf = requestAnimationFrame(tick); } }
  function busy() {
    if (!sim.quiet || open || dirty || Math.hypot(look[0] - lookTo[0], look[1] - lookTo[1]) > 0.15 || Object.values(shift).some((s) => s.v && !s.held)) return true;
    for (const n of nodes.values()) if (n.first || n.matter === "pump" || Math.abs(n.gone - n.goneTo) > 0.01 || Math.abs(n.s - n.sTo) > 0.004 || Math.abs(n.m.dry - MATTER[n.matter].dry) > 0.01) return true;
    return false;
  }
  function tick(t) {
    raf = 0; if (!live) return; const moving = busy(), him1 = !!corner?.moving; if (!moving && !him1 && t > awake) return;
    raf = requestAnimationFrame(tick); if (!moving && !him1 && last && t - last < 31) return;
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60; last = t; frame(dt);
  }
  function frame(dt) {
    if (!plan) return; if (open) { flood(); return; } const still = reduced.matches; if (tar && !tar.lost) fit(false); corner?.step(dt, still);
    clock += still ? 0 : dt; if (tar) tar.time = clock;
    for (let i = 0; i < 2; i++) look[i] = still ? 0 : ease(look[i], lookTo[i], 5, dt);
    for (const [id, s] of Object.entries(shift)) {
      if (!s.held && s.v) { s.x += s.v * dt; s.v *= Math.exp(-3.2 * dt); if (s.x > 0 || s.x < s.min) { s.x = clamp(s.x, s.min, 0); sim.pull(id, s.v * 0.2, 80); s.v = 0; } if (Math.abs(s.v) < 4) s.v = 0; }
      const c = sim.cords.get(id); if (c.shift !== s.x) { c.shift = s.x; sim.wake(); }
    }
    for (const [id, n] of nodes) {
      const to = MATTER[n.matter], b = body(id); for (const k of ["dry", "full", "lit"]) n.m[k] = still ? to[k] : ease(n.m[k], to[k], n.matter === "full" ? 5 : 2.4, dt);
      n.gone = still ? n.goneTo : ease(n.gone, n.goneTo, 9, dt); n.s = still ? n.sTo : ease(n.s, n.sTo, 9, dt); n.first = n.first < 0.02 ? 0 : ease(n.first, 0, 2, dt);
      const h = n.holding; if (h) { const was = h.k; h.k = still ? h.to : ease(h.k, h.to, 8.5, dt); if (Math.abs(h.to - h.k) < 0.002) h.k = h.to; b.hold = h; b.len = mix(b.p.len, h.len, h.k); if (!h.to && !h.k) { b.hold = n.holding = null; b.len = b.p.len; } if (was !== h.k) sim.wake(); }
      const lean = clamp((b.x - b.ax) / Math.max(30, b.len), -0.7, 0.7) * -0.55 + n.m.dry * (n.matter === "dry" ? (L.seed(id, 2) > 0.5 ? 0.17 : -0.17) : n.matter === "cracked" ? -0.1 : 0); n.turn = still ? lean : ease(n.turn, lean, 14, dt);
    }
    if (still) for (const b of sim.drops.values()) sim.settle(b); else sim.step(dt);
    for (const [id, n] of nodes) place(id, n);
    if (tar && !tar.lost) { drawWeb(); tar.draw(1); }
    dirty = false;
  }
  const app = () => document.getElementById("host"), cut = (v) => { const h = app(); if (h && h.dataset.cut !== v) { h.dataset.cut = v; h.style.maskImage = h.style.webkitMaskImage = v; } };
  function flood() {
    const o = open, s = L.openingAt(performance.now() - o.t), w = innerWidth, h = innerHeight, m = Math.sqrt(w * h), sx = m / w, sy = m / h, ragged = mix(4, 26, s.hole);
    const cx = mix(o.x, w / 2, s.hole), cy = mix(o.y, h / 2, s.hole), hole = mix(o.a * 0.7, m * 0.53, s.hole) + s.back * m * 0.36, front = mix(o.a * 1.5, Math.hypot(w, h) * 1.06, s.front);
    tar.begin(); tar.slide = [0, 0]; tar.flood = { kind: 2, x: o.x - o.ox, y: o.y - o.oy, at: front, seed: 0.77, fingers: mix(10, 80, s.front), hx: cx - o.ox, hy: cy - o.oy, hole, ragged, sx, sy, box: [-o.ox, -o.oy, w - o.ox, h - o.oy] };
    cut(s.clear ? "" : `radial-gradient(${((hole + ragged * 1.6) / sx).toFixed(1)}px ${((hole + ragged * 1.6) / sy).toFixed(1)}px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px, #000 99%, transparent)`);
    tar.draw(1); if (s.done) shut();
  }
  function shut() { if (!open) return; open = null; cut(""); document.documentElement.classList.remove("larder-opening"); canvas.classList.remove("over"); band(); dirty = true; wake(100); }
  function openInside(id) {
    const b = body(id), n = nodes.get(id); if (!tar || tar.lost || !live || reduced.matches || document.hidden || !b || open) return false;
    const r = n.el.firstElementChild.getBoundingClientRect(); const p = root.getBoundingClientRect(); let ox = p.left, oy = p.top + view.y; canvas.classList.add("over");
    if (ox < 1 && oy < 1 && ox + plan.w > innerWidth - 1 && oy + view.h > innerHeight - 1) canvas.style.cssText = `inset:0 auto auto 0;width:${plan.w}px;height:${view.h}px;transform:translate(${ox}px,${oy}px)`;
    else { ox = oy = 0; view = { y: 0, h: 0 }; canvas.style.cssText = ""; tar.resize(innerWidth, innerHeight, Math.min(devicePixelRatio || 1, 1.5)); }
    document.documentElement.classList.add("larder-opening"); open = { id, t: performance.now(), ox, oy, x: r.left + r.width / 2, y: r.top + r.height / 2, a: n.a * n.s }; away.add(id); corner?.act("leave"); cut("linear-gradient(transparent, transparent)"); wake(L.OPEN_MS + 60);
    setTimeout(() => { if (open?.id === id) cut(""); }, L.CLEAR_MS + 10); setTimeout(() => { if (open?.id === id) shut(); }, L.OPEN_MS + 60); return true;
  }
  function leave(id) {
    const b = body(id); if (!b || reduced.matches || b.free) return; corner?.act("leave"); b.free = true; sim.kick(id, 60 * (L.seed(id) - 0.5), 260); away.add(id); wake(1600);
    clearTimeout(backTimer); backTimer = setTimeout(comeBack, 1300);
  }
  function comeBack() {
    for (const id of away) { const b = body(id); if (!b) continue; b.free = false; sim.settle(b); if (reduced.matches) continue; b.y = b.py = b.ay + b.len * 0.35; sim.kick(id, L.seed(id, 4) > 0.5 ? 420 : -420, 160); sim.pull(b.cord, 0, 260, b.at); corner?.act("comeBack"); }
    if (away.size) wake(3000); away.clear();
  }
  root.addEventListener("pointermove", (e) => {
    if (!plan) return; const r = root.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, touch = e.pointerType === "touch";
    if (!touch && !plan.phone && !reduced.matches) lookTo = [clamp((e.clientX / innerWidth - 0.5) * -16, -8, 8), clamp((e.clientY / innerHeight - 0.5) * -9, -5, 5)];
    if (was && !touch && !reduced.matches) {
      const dt = Math.max(0.006, (e.timeStamp - was.t) / 1000), vx = (x - was.x) / dt, vy = (y - was.y) / dt;
      if (Math.hypot(vx, vy) > 120) for (const [id, n] of nodes) {
        const b = body(id); if (n.gone > 0.2 || b.free) continue;
        if (Math.hypot(b.x - x, b.y - y) < n.a * 1.25) sim.kick(id, clamp(vx * 0.05, -70, 70), clamp(vy * 0.02, -30, 30));
        else if (Math.abs(x - (b.ax + b.x) / 2) < 9 && y > b.ay && y < b.y - n.a) sim.kick(id, clamp(vx * 0.07, -90, 90));
      }
    }
    was = { x, y, t: e.timeStamp }; corner?.look(e.clientX, e.clientY); if (hand.held) drag(e); wake(reduced.matches ? 300 : plan.phone ? REST_PHONE : REST_PC);
  }, { passive: true });
  root.addEventListener("pointerdown", (e) => {
    if (e.button > 0 || !plan) return; const r = root.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let lane = null, best = 1e9;
    for (const l of plan.lanes) {
      const c = sim.cords.get(l.id), u = clamp((x - c.shift - l.pts[0][0]) / (l.pts.at(-1)[0] - l.pts[0][0]), 0, 1), dy = y - sim.on(c, u)[1], deep = plan.drops.reduce((m, p) => (p.lane === l.id ? Math.max(m, p.len + p.a + 30) : m), 40);
      if (dy > -14 && dy < deep && dy < best) { best = dy; lane = { l, u }; }
    }
    hand.take({ id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, lt: e.timeStamp, lane: lane?.l, u: lane?.u, start: lane ? shift[lane.l.id].x : 0, moved: false }, e.timeStamp); corner?.look(e.clientX, e.clientY); wake(REST_PHONE);
  }, { passive: true });
  function drag(e) {
    const h = hand.held, dx = e.clientX - h.x; if (!h.lane || h.id !== e.pointerId) return;
    if (!h.moved) { if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(e.clientY - h.y)) return; h.moved = true; root.dataset.dragged = "1"; try { root.setPointerCapture(e.pointerId); } catch {  } d.dragged?.(); }
    const s = shift[h.lane.id], v = clamp((e.clientX - h.lx) / Math.max(0.006, (e.timeStamp - h.lt) / 1000), -2600, 2600); h.lx = e.clientX; h.lt = e.timeStamp;
    if (h.lane.scroll) { const want = h.start + dx, in0 = clamp(want, s.min, 0); s.held = true; s.x = in0 + (want - in0) * 0.22; s.v = mix(s.v, v, 0.5); for (const p of plan.drops) if (p.lane === h.lane.id) sim.kick(p.id, -v * 0.012); }
    else sim.pull(h.lane.id, clamp(v * 0.16, -160, 160), clamp((e.clientY - h.y) * 5, -160, 260), h.u);
  }
  const hand = L.oneHand((h, t) => {
    const s = h.lane && shift[h.lane.id]; if (!h.moved) return;
    if (s) { s.held = false; if (t - h.lt > 90) s.v = 0; const in0 = clamp(s.x, s.min, 0); if (in0 !== s.x) { s.x = in0; s.v = 0; sim.pull(h.lane.id, 0, 160); } }
    setTimeout(() => { delete root.dataset.dragged; }, 60); wake(plan?.phone ? REST_PHONE : 2000);
  });
  for (const n of ["pointerup", "pointercancel"]) addEventListener(n, (e) => hand.drop(e.pointerId, e.timeStamp), { passive: true });
  root.addEventListener("click", (e) => { if (root.dataset.dragged) { e.preventDefault(); e.stopPropagation(); } }, true);
  root.addEventListener("dragstart", (e) => e.preventDefault());
  root.addEventListener("pointerover", (e) => { const id = e.target.closest?.(".drop")?.dataset.id || null; if (id === hover) return; nodes.get(hover)?.say.classList.remove("hot"); hover = id; const n = id && nodes.get(id); if (n) n.say.classList.add("hot"); corner?.watch(!!n, n?.matter === "cracked" || n?.matter === "dry"); }, { passive: true });
  root.addEventListener("pointerleave", () => { nodes.get(hover)?.say.classList.remove("hot"); hover = was = null; lookTo = [0, 0]; corner?.watch(false); corner?.look(null); wake(600); });
  root.addEventListener("focusin", (e) => {
    const id = e.target.closest?.(".drop")?.dataset.id, b = id && body(id); if (!b || !e.target.matches(":focus-visible")) return; nodes.get(id).say.classList.add("focus"); const s = shift[b.cord], l = plan.lanes.find((x) => x.id === b.cord);
    if (l?.scroll && !b.hold && (b.p.x + s.x < 40 || b.p.x + s.x > l.x1 - 40)) { s.x = clamp(l.x1 / 2 - b.p.x, s.min, 0); s.v = 0; }
    const r = e.target.getBoundingClientRect(); corner?.look(r.left + r.width / 2, r.top); if (!reduced.matches) sim.kick(id, 70); wake(1200);
  });
  root.addEventListener("focusout", () => { for (const n of nodes.values()) n.say.classList.remove("focus"); });
  let lastY = scrollY, lastT = 0; addEventListener("scroll", () => {
    if (!live || !plan) return; const t = performance.now(), v = clamp(((scrollY - lastY) / Math.max(8, t - lastT)) * 1000, -2400, 2400); lastY = scrollY; lastT = t;
    if (!reduced.matches && scrollY < plan.height) for (const l of plan.lanes) sim.pull(l.id, 0, -v * 0.012); fit(false); wake(700);
  }, { passive: true });
  if (typeof DeviceOrientationEvent !== "undefined" && !DeviceOrientationEvent.requestPermission) {
    let g = null; addEventListener("deviceorientation", (e) => {
      if (!live || e.gamma == null || !plan?.phone || reduced.matches) return; g ??= [e.gamma, e.beta]; g[0] += (e.gamma - g[0]) * 0.01; g[1] += (e.beta - g[1]) * 0.01;
      const to = [clamp((e.gamma - g[0]) * 0.5, -8, 8), clamp((e.beta - g[1]) * 0.35, -5, 5)]; if (Math.hypot(to[0] - lookTo[0], to[1] - lookTo[1]) > 0.8) { lookTo = to; wake(300); }
    }, { passive: true });
  }
  let sized = 0; const again = () => { cancelAnimationFrame(sized); sized = requestAnimationFrame(() => { if (live && lay()) { fit(true); wake(600); } }); };
  new ResizeObserver(again).observe(root); addEventListener("resize", again);
  document.addEventListener("visibilitychange", () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (live) { if (!document.documentElement.classList.contains("host-on")) comeBack(); wake(1500); } });
  reduced.addEventListener?.("change", () => { dirty = true; wake(100); });
  function search(text, ids) {
    ids ||= []; const same = !!plan && text === q && String(ids) === String(found); q = text; found = ids; if (same && text === "") return 0; root.classList.toggle("searching", !!q); if (!plan) return 0;
    if (!q) { for (const n of nodes.values()) { n.goneTo = 0; n.sTo = 1; if (n.holding) n.holding.to = 0; n.say.style.setProperty("--w", n.el.style.getPropertyValue("--w")); n.el.classList.remove("first"); n.say.classList.remove("first"); hide(n); } root.style.height = `${Math.round(plan.height)}px`; wake(1500); return plan.height; }
    const list = found.filter((id) => nodes.has(id)), r = L.searchPlaces({ ids: list, w: plan.w, phone: plan.phone, k: plan.k, top: plan.phone ? plan.top : plan.top + 10, corner: plan.corner });
    for (const [id, n] of nodes) {
      const p = r.places.get(id), b = body(id), h = n.holding || (n.holding = { k: 0, to: 1, x: b.ax, y: b.ay, len: b.p.len }); h.to = 1;
      if (p) { const len = p.a + 30 * plan.k; Object.assign(h, { x: p.x, y: p.y - len, len }); n.sTo = p.a / n.a; n.goneTo = 0; } else { Object.assign(h, { x: b.p.x, y: -260 - 120 * L.seed(id), len: b.p.len }); n.sTo = 0.7; n.goneTo = 1; }
      if (p) n.say.style.setProperty("--w", `${Math.round(p.w)}px`);
      hide(n); n.el.classList.toggle("first", id === list[0]); n.say.classList.toggle("first", id === list[0]);
    }
    root.style.height = `${Math.round(list.length ? r.height + 24 : plan.top + 40)}px`; if (scrollY) scrollTo(0, 0); view.h = 0; fit(true); wake(1500); return r.height;
  }
  return {
    root, sim, search, openInside,
    mark(id) { for (const [k, n] of nodes) { n.el.classList.toggle("first", k === id); n.say.classList.toggle("first", k === id); } },
    leave, comeBack, frame, get plan() { return plan; }, get corner() { return corner; }, get tar() { return tar; },
    set(next) {
      model = next; sum.innerHTML = d.summary(); if (!root.isConnected) return;
      if (lay()) { fit(true); wake(800); } else { let any = false; for (const id of nodes.keys()) any = paint(id) || any; if (any) { dirty = true; wake(400); } }
      corner?.need(model.needs ? () => nodes.get(model.needs)?.el.getBoundingClientRect() : null);
    },
    mount(slot) {
      const f = root.contains(document.activeElement) ? document.activeElement : null; slot.replaceWith(root); f?.focus({ preventScroll: true }); const was0 = live; live = true; freed?.restoreContext(); freed = null;
      if (plan && (lay() || !was0)) fit(true); if (!tarState) (globalThis.requestIdleCallback || setTimeout)(() => pour()); corner?.on(true); if (!was0 && !d.busy?.()) comeBack(); wake(d.phone() ? REST_PHONE : REST_PC);
    },
    unmount() { if (!live) return; live = false; cancelAnimationFrame(raf); raf = 0; corner?.on(false); if (open) shut(); },
    free() { this.unmount(); if (tar && !tar.lost) freed = tar.dispose(); },
    stats: () => ({ tar: tarState, quiet: sim.quiet, running: !!raf, caps: tar?.n || 0, drops: nodes.size, clock, awake: Math.max(0, awake - performance.now()) }),
  };
}
