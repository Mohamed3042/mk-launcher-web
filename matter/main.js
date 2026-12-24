// The home. The page (links and names) is the truth, the matter under it follows. One to three things come forward, the rest is landscape.
//   const home = await mountHome({ canvas, root, things, now, base, on, less })
// It never asks the network for anything but its own atlas and never knows where a thing leads: on.open (any press) and on.more decide that.
import { stateOf, wanted, order, forward, wear, ago, say, match, commonWords, key, whole, wheel, asking, lowest } from "./home.js";
import { THINGS, SPARE, LIGHT } from "./things.js";
import { PC, PHONE } from "./places.js";
import { createSkin, tube, pacer, FLOATS, EMBER } from "./skin.js";
import { water } from "./water.js";

const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const soft = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const near = (dt, rate) => 1 - Math.exp(-dt * rate); // share of the way in this frame
const keep = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window */ } } };

// ---- how it behaves (the look has its own numbers in skin.js)
const PUSH = { first: 0.60, front: 0.62, deep: 0.20, near: 0.38 }; // how far a thing stands out, in its half sizes: deep + near * its place's nearness
const TIGHT = { up: 1, waking: 1, sleep: 0.78, blank: 0.62, fallen: -0.9 }; // what its state does to that
const CRISP = { up: 1, waking: 1, sleep: 0.85, blank: 0.25, fallen: 0.8 }; // how clearly the thing shows through
export const WARM = [1, 0.47, 0.13], LEAK = 0.5, LAMP = 0.52; // a running thing: one thin warm line where the skin over it is stretched thinnest
const STRETCH = { up: 112.5, waking: 125, sleep: 87.5, blank: 87.5, fallen: 75 }, ROOM = 125; // a name is stretched as much as the skin over it; its place is kept for the widest, so a thing that wakes never grows into another name
const LAYOUT = {
  pc: { first: 205, front: 126, name: 86, small: 27, widest: 680, wide: 300, gap: 14, eye: 0.42, foot: 90, most: 3, names: 7 },
  phone: { first: 108, front: 62, name: 48, small: 18, widest: 350, wide: 150, gap: 6, eye: 0.545, foot: 100, most: 3, names: 6 },
};
const AIR = 20; // px a name on the phone keeps from both edges
const FOOT = 1.05, FOOT_BIG = 0.98; // where a name begins under its thing
const NEAR = 250; // px: how near the hand must be for a whole name
const RISE = 4.2, IDLE = 25, HOLD = 450; // s a thing needs to wake up; s until the skin holds still; ms of a long press
// Every thing has ONE place that burns when the light comes on: [x, y] in half sizes from its middle, and how narrow the light is
export const BURNS = {
  camera: [-0.62, 0.2, 11], microscope: [-0.14, 0.08, 26], armillary: [0, -0.17, 22], butcher: [0, -0.2, 14], mould: [0, -0.62, 20], sickle: [-0.22, 0.36, 30], brand: [-0.55, 0.62, 18], siren: [-0.3, -0.05, 22], beak: [0.12, -0.1, 20], register: [0, -0.5, 18],
  churchbell: [0, 0.7, 14], knight: [0.16, -0.45, 40], hub: [0, 0, 14], razor: [0.45, -0.25, 40], telegraph: [0.05, 0, 30], sextant: [0.6, -0.55, 22], candlestick: [0.1, -0.6, 22], plumb: [0, 0.2, 14], lantern: [0, 0.05, 12], knocker: [0, -0.6, 20], diver: [0, -0.2, 16], gauge: [0, -0.1, 12],
  anvil: [0.02, -0.12, 14], vise: [-0.2, -0.3, 24], tongs: [0.35, -0.35, 30], grinder: [-0.5, -0.3, 24], splicer: [0.35, 0.2, 24], mic: [0, -0.45, 16], hook: [0, -0.38, 24], scales: [0, -0.52, 24], key: [0, -0.62, 24], nib: [0, -0.2, 3.2], ram: [0, -0.1, 16], fork: [0, 0.2, 30], helmet: [0, -0.05, 14], snake: [0, -0.62, 30], hammer: [-0.5, -0.45, 24],
  gears: [-0.28, -0.05, 20], chest: [0.2, 0.1, 24], caliper: [0.3, -0.3, 26], tome: [0.4, 0.1, 24], knife: [0.1, 0.3, 24], mirror: [0, -0.26, 12], anchor: [0, -0.62, 30], lock: [0, 0.36, 24], windkey: [0, -0.2, 26],
};

// a heart: lub, dub
export const beat = (s) => { const p = (s % 1.05) / 1.05, one = (c, w) => Math.exp(-((p - c) ** 2) / w); return one(0.12, 0.0022) + 0.62 * one(0.36, 0.004); };

export async function mountHome({ canvas, root, things: list, now, base = "", on = {}, less = matchMedia("(prefers-reduced-motion: reduce)").matches, first: wish, look = {} }) {
  const doc = root.ownerDocument, off = new AbortController(), sig = { signal: off.signal, passive: true };
  const touches = keep.get("skin.touch", {}), extra = keep.get("skin.places", {});
  let common = commonWords(list), things = [], by = new Map(), front = [], first = null, layerOf = {}, skin = null, ready = false;

  // ---- the page: one real link for each thing
  root.classList.add("skin");
  const make = (tag, cls, into) => { const e = doc.createElement(tag); if (cls) e.className = cls; into?.append(e); return e; };
  const pane = root.querySelector(".pane") || make("div", "pane", root), nav = pane.querySelector("nav") || make("nav", "things", pane), deep = root.querySelector(".deep") || make("div", "deep", root);
  nav.className = "things"; if (!nav.hasAttribute("aria-label")) nav.setAttribute("aria-label", "Your things");
  function take(a) {
    let t = by.get(a.id);
    if (!t) {
      const el = nav.querySelector(`[data-id="${CSS.escape(a.id)}"]`) || make("a", "", nav); el.dataset.id = a.id; el.draggable = false;
      const name = el.querySelector(".name") || make("span", "name", el), when = el.querySelector(".when") || make("span", "when", el), known = THINGS[key(a.id)], [relief, light] = known || [SPARE[parseInt(key(a.id), 36) % SPARE.length], "bone"];
      t = { a, el, name, when, relief, known: !!known, own: LIGHT[light], seed: (things.length * 2.399) % 6.283, hover: 0, wake: 0, press: 0, find: 1, hit: 0, push: 0, speed: 0, lit: 0, crisp: 0, seen: -1, since: 0, rank: 9, x: 0, y: 0, nx: 0, r: 60 };
      by.set(a.id, t); things.push(t);
    }
    const was = t.a.state; t.a = a; t.kept = a.pin != null; t.worn = wear(a, now, touches[key(a.id)]); t.name.textContent = a.name; if (a.url) t.el.href = a.url;
    if (a.state === "starting" && was !== "starting") t.since = T; return t;
  }
  const waking = { has: (id) => by.get(id)?.a.state === "starting" };
  function choose() { // who comes forward is decided when he arrives, never while he is looking
    const opt = { work: list[0]?.group }, line = wish != null ? [order(list, now, opt)[wish]] : forward(list, now, opt); front = line.slice(0, LAYOUT[innerWidth < 700 ? "phone" : "pc"].most).map((a) => by.get(a.id)); first = front[0];
    for (const t of things) { t.rank = 9; t.named = false; } front.forEach((t, i) => (t.rank = i));
    let few = LAYOUT[innerWidth < 700 ? "phone" : "pc"].names - things.filter((t) => t.rank < 3 || t.kept).length; for (const a of order(list, now, opt)) { const t = by.get(a.id); if (few > 0 && t && t.rank > 2 && !t.kept) { t.named = true; few--; } } // he sees a few of his things by name, not a heap of shapes
    nav.prepend(...front.map((t) => t.el)); // Tab comes to them first
  }

  // ---- where everything is. A place is fixed for ever; only what lies under a thing that came forward gives way
  let W = 0, HH = 0, phone = false, S = 1, C = LAYOUT.pc, view = [0, 0], rest = [0, 0], span = [0, 0, 1, 1], pan = [0, 0], crowd = () => [];
  let latest = null;
  const told = (t) => t.rank < 3 || t.kept || t.named || t === latest || t.st === "waking" || t.st === "fallen"; // says its name also at rest; everything that glows does
  const foot = (t) => t.r * (t.rank < 3 ? FOOT_BIG : FOOT), tail = (t) => (t.rank < 3 ? 26 * S : t === latest ? 18 : 0);
  const lamp = { a: [0, 0], b: [0, 0], on: 1 }, hand = { x: -1e4, y: -1e4, down: 0, depth: 0, in: false }, eye = [0, 0], fing = new Float32Array(8);
  const underLamp = (t) => { // px between a name and the tube
    const ax = lamp.b[0] - lamp.a[0], ay = lamp.b[1] - lamp.a[1], px = t.x + t.nx - view[0] - lamp.a[0], py = t.y + foot(t) + t.nh / 2 - view[1] - lamp.a[1]; let d = 1e9;
    for (const k of [-0.5, -0.25, 0, 0.25, 0.5]) { const x = px + k * t.w, u = clamp((x * ax + py * ay) / (ax * ax + ay * ay || 1), 0, 1); d = Math.min(d, Math.hypot(x - ax * u, py - ay * u) - t.nh / 2 - 14); }
    return d;
  };
  const overWords = (t) => HH - C.foot - (t.y + foot(t) + t.nh - view[1]); // px between a name and the line of words at the lower edge
  function layout() {
    W = root.clientWidth || innerWidth; HH = root.clientHeight || innerHeight; phone = W < 700; C = LAYOUT[phone ? "phone" : "pc"]; S = phone ? W / 390 : clamp(Math.min(W / 1707, HH / 987), 0.44, 1.6);
    const table = phone ? PHONE : PC, mode = phone ? "phone" : "pc", lost = [];
    for (const t of things) {
      let p = table[key(t.a.id)] || extra[mode]?.[key(t.a.id)];
      if (!p) { lost.push(t); const kin = things.filter((o) => o.a.group === t.a.group && table[key(o.a.id)]).map((o) => table[key(o.a.id)]); p = kin.length ? [0, 1].map((i) => kin.reduce((s, k) => s + k[i], 0) / kin.length).concat(kin[0][2]) : phone ? [195, 1400, 44] : [600, 500, 70]; p = [p[0], p[1], p[2]]; } p = whole(p);
      t.x = t.hx = p[0] * S; t.y = t.hy = p[1] * S; t.r = p[2] * S; t.near = p[3]; t.turn = t.base = p[4] * (t.relief === "nib" ? 0 : 1); /* tilted and half in the dark a nib looks like a hand: it hangs straight */ t.out = p[5]; t.nx = 0; t.el.classList.toggle("first", t === first); t.el.classList.toggle("front", t.rank > 0 && t.rank < 3);
    }
    nav.style.setProperty("--s", Math.max(1, S).toFixed(3)); nav.classList.add("measure"); // no change of a name may still be running while it is measured
    for (const t of things) {
      if (t.rank > 2) { t.name.style.setProperty("--w", ROOM + "%"); t.w = t.name.offsetWidth; t.nh = t.name.offsetHeight; t.name.style.setProperty("--w", STRETCH[t.st] + "%"); continue; }
      const big = t === first, max = big ? Math.min(C.widest * S, W - 2 * AIR) : Math.max(C.wide * S, phone ? 0 : 230); let size = Math.max(big ? 40 : 17, (big ? C.name : C.small) * S), wide = big ? 150 : 125; t.r = (big ? C.first : C.front) * S;
      const set = () => { t.name.style.setProperty("--w", wide + "%"); t.el.style.setProperty("--fs", size.toFixed(1) + "px"); return t.name.offsetWidth; };
      let w = set(); while (w > max && wide > 90) { wide -= 5; w = set(); } if (w > max) { size *= max / w; w = set(); } t.w = w; t.nh = t.name.offsetHeight;
    }
    nav.offsetWidth; nav.classList.remove("measure");
    // Names never touch names. A name that always shows never lies on another thing. Things may lean on each other, but not on one that came forward.
    // In the order of what matters each takes its own place, or, when that is not free, the nearest free one. The first one never gives way.
    const side = (t) => { t.nx = 0; const x = t.x - rest[0], h = t.w / 2 + (phone ? AIR : 8); if (phone || (told(t) && t !== first && x + h > 0 && x - h < W && inRow(t))) t.nx = clamp(x, h, W - h) - x; }, inRow = (t) => { const y = t.y + foot(t) - rest[1]; return y + t.nh > 0 && y < HH; }, // no name is cut by the edge of the picture
      cutTop = (t) => { const y = t.y + foot(t) - rest[1]; return y < 6 && y + t.nh > 0; }, gap = C.gap * S, shows = (t) => told(t) || phone,
      cut = (t) => { const k = t.r * 0.98 + 12 * S, x = t.x - rest[0], y = t.y - rest[1], w = Math.max(k, t.w / 2 + 12), low = foot(t) + t.nh; if (x + w <= 0 || x - w >= W || y + low <= 0 || y - k >= HH) return false; return y - k < 0 || (!phone && (x - w < 0 || x + w > W)); }; // half a thing at an edge says nothing
    const part = (t) => { const k = t.r * (t.rank < 3 ? 0.86 : 0.78), h = (t.nh + tail(t)) / 2; return { t, body: [t.x, t.y, k, k], name: [t.x + t.nx, t.y + foot(t) + h, t.w / 2, h] }; };
    const over = (a, b, g) => Math.abs(a[0] - b[0]) < a[2] + b[2] + g && Math.abs(a[1] - b[1]) < a[3] + b[3] + g;
    const touch = (p, q, g) => over(p.name, q.name, g) || (shows(p.t) && over(p.name, q.body, g * 0.5)) || (shows(q.t) && over(q.name, p.body, g * 0.5)) || over(p.body, q.body, p.t.rank < 3 || q.t.rank < 3 ? 0 : told(p.t) || told(q.t) ? 6 * S : -p.t.r * 0.12);
    const eyeY = Math.min(HH * C.eye, HH - C.foot - foot(first) - first.nh - tail(first)); // its middle, and its name stays above the line of words
    if (phone) { first.x = clamp(first.x, first.r + 6, W - first.r - 6); const top = Math.min(...things.map((t) => t.hy - t.r * 0.4)); for (const t of things) t.y = t.hy -= Math.min(top, first.y - eyeY); } // the skin begins at the highest thing
    rest = [phone ? 0 : first.x - W / 2, first.y - eyeY]; side(first); view = [...rest]; light();
    const far = (t) => Math.hypot(t.hx - first.x, t.hy - first.y), line = things.filter((t) => t !== first).sort((a, b) => lost.includes(a) - lost.includes(b) || Math.min(a.rank, 3) - Math.min(b.rank, 3) || b.kept - a.kept || far(a) - far(b)), lying = [part(first)];
    const free = (t) => { if (phone && t.y < t.r * 0.3) return false; if (told(t) && cut(t)) return false; if (shows(t) && (underLamp(t) < 7 || (!phone && cutTop(t)))) return false; const o = overWords(t); if (shows(t) && o < 0 && o > -C.foot - t.nh) return false; const p = part(t); return lying.some((q) => touch(p, q, gap)) ? false : p; };
    const reach = new Map(), many = lost.length > 40; // new things of one kind begin at the same place. When there are many, the next one begins to look where the last one had to go, in wider steps (else 200 of them hold the page for half a minute)
    for (const t of line) {
      const from = many && lost.includes(t) ? `${t.hx} ${t.hy}` : "", at = reach.get(from) || 0, fine = at ? 28 : 7;
      for (let d = Math.max(0, at - 28), done = false; d < Math.max(6000, at + 2000) && !done; d += fine) for (let n = Math.max(1, Math.round((6.283 * d) / (fine * 1.57))), i = 0; i < n && !done; i++) {
        const a = (i / n) * 6.283 + 0.7; t.x = t.hx + Math.cos(a) * d; t.y = t.hy + Math.sin(a) * d * 0.8; const x = t.x; side(t); if (phone && Math.abs(t.x - x) > d * 0.5 + 40) continue;
        const p = free(t); if (p) { lying.push(p); done = true; if (from) reach.set(from, d); }
      }
    }
    if (lost.length) { extra[mode] = { ...extra[mode] }; for (const t of lost) extra[mode][key(t.a.id)] = [t.x / S, t.y / S, t.r / S].map(Math.round); keep.set("skin.places", extra); }
    crowd = () => { // must be empty: the lab asks at every size
      const out = []; things.forEach((t, i) => { const n = t.name.getBoundingClientRect(), seen = Number(t.name.style.opacity) > 0.05; if (phone && (n.left < 0 || n.right > W)) out.push(["cut", i]); if (seen && underLamp(t) < 2) out.push(["lamp", i]); if (seen && n.bottom > HH - C.foot + 1 && n.top < HH) out.push(["words", i]);
        for (let j = i + 1; j < things.length; j++) { const m = things[j].name.getBoundingClientRect(); if (n.left < m.right - 1 && m.left < n.right - 1 && n.top < m.bottom - 1 && m.top < n.bottom - 1) out.push(["names", i, j]); if (touch(part(t), part(things[j]), -2)) out.push(["blocks", i, j]); } }); return out;
    };
    const xs = things.map((t) => t.x), ys = things.map((t) => t.y), edge = 110 * S; span = [Math.min(...xs) - edge, Math.min(...ys) - edge, Math.max(...xs) + edge, lowest(things, edge, foot) + C.foot];
    deep.style.height = phone ? Math.max(0, span[3] - HH) + "px" : "0"; if (phone) root.scrollTop = rest[1];
    for (const t of things) { const top = foot(t); t.el.style.transform = `translate3d(${t.x.toFixed(1)}px,${t.y.toFixed(1)}px,0)`; t.el.style.setProperty("--r", t.r.toFixed(1) + "px"); t.name.style.left = t.nx + "px"; t.name.style.top = top + "px"; t.when.style.top = top + t.nh + (t.rank < 3 ? 7 * S : 2) + "px"; } for (const t of things) beneath(t);
    if (!ready) return;
    const pad = 60, x0 = (phone ? 0 : Math.min(rest[0], span[0])) - pad, y0 = Math.min(rest[1], phone ? 0 : span[1]) - pad, x1 = (phone ? W : Math.max(rest[0] + W, span[2])) + pad, y1 = Math.max(rest[1] + HH, span[3]) + pad;
    skin.setWorld(x0, y0, x1 - x0, y1 - y0, phone ? 2 : 3);
    const wet = water({ x: x0, y: y0, w: x1 - x0, h: y1 - y0 }, things.filter((t) => t.st !== "fallen").map((t) => ({ x: t.x, y: t.y, r: t.r, wet: !!t.a.changed, over: t === first })), { runs: phone ? 1.5 : 1 }); skin.drops(wet.drops, wet.nd); skin.runs(wet.runs, wet.nr);
  }

  // ---- words
  function beneath(t) { t.sh = t.when.textContent ? t.when.offsetHeight + 4 : 0; if (t.sh && t.rank > 2 && !t.lw) t.when.style.top = foot(t) + t.name.offsetHeight + 2 + "px"; const h = t.when.offsetWidth / 2 + AIR; t.when.style.left = (phone && h > AIR ? clamp(t.x + t.nx, h, W - h) - t.x : t.nx) + "px"; } // the line under a name stays inside the picture by itself
  function words() {
    latest = things.reduce((a, t) => (t.a.last && t.a.last > (a?.a.last || 0) ? t : a), null); // what he opened last says when
    for (const t of things) {
      const st = stateOf(t.a, now, waking), big = t.rank < 3; t.st = st; t.el.dataset.state = st; t.el.setAttribute("aria-label", say(t.a, now, st)); if (!big) t.name.style.setProperty("--w", STRETCH[st] + "%");
      if (!t.says) t.when.textContent = st === "waking" ? "Starting" : big && st === "sleep" ? (t.a.away ? "Needs your PC" : "Asleep") : big && st === "fallen" ? "Fallen" : (t === first || t === latest) && t.a.last ? "Opened " + ago(now, t.a.last) : ""; if (!t.says) beneath(t);
    }
  }

  // ---- every frame
  const fold = [0, 0, 0, 0]; let scarAt = -99; let turner = null, turnAt = 9;
  const aim = () => Math.min(HH * 0.44, HH - 200 - (goal.lw ? goal.ltop + goal.lh + (goal.sh || 0) : foot(goal) + goal.nh + tail(goal))); // where the view puts what he looks for: its name stands above the words, on a phone on its side too
  const asks = asking(); let buf = new Float32Array(0), pads = new Float32Array(0), T = 0, life = 1, sunk = 0, sink = 0, goal = null;
  function tune(dt) {
    const still = !(dt > 0), away = asks.step(dt, Math.hypot(phone ? 0 : view[0] - rest[0], view[1] + brow - rest[1])), n = things.length; let np = 0, up_ = 0; if (buf.length !== n * FLOATS) { buf = new Float32Array(n * FLOATS); pads = new Float32Array(n * 4); }
    things.forEach((t, i) => {
      const st = t.st, big = t.rank < 3, cold = t.a.away, alive = st === "up" && !cold, breath = Math.sin(T * 1.05 + t.seed) * life; let push = (t.rank === 0 ? PUSH.first : big ? PUSH.front : PUSH.deep + PUSH.near * t.near + 0.07 * t.worn) * TIGHT[st], lit = 0, flash = 0, crisp = big ? 1 : CRISP[st], red = 0, wet = 0, leak = 0;
      if (alive) { push *= 1 + (t.rank === 0 ? 0.03 : 0.07) * breath; wet = 0.45; if (t.rank === 0) lit = LAMP * (1 + 0.12 * breath); else if (!t.a.site) { leak = LEAK * (0.75 + 0.45 * breath); if (big && t.relief === "nib") lit = 0.17 * (1 + 0.1 * breath); } } // a nib is lit from inside, so its hole and its slit are seen: with one edge in the light it looks like a hand
      if (st === "waking") { const s = Math.max(0, T - t.since), b = beat(s), up = clamp(s / RISE, 0, 1); push = mix(0.3, 0.72, up * up) + b * mix(0.18, 0.34, up); lit = 0.02 + up * 0.25 + b * (0.35 + up * 0.5); flash = b * 0.5; }
      if (st === "fallen") red = 0.8 + 0.2 * Math.sin(T * 1.7) * life;
      if (t.a.changed) { wet = 1; push += Math.sin(T * 11 + t.seed) * Math.max(0, Math.sin(T * 0.8 + t.seed)) ** 8 * 0.06 * life; } // restless: a shiver now and then
      push += t.heave || 0; push *= t.r; const up = Math.max(t.hover, t.hit); if (up && push > 0) { push = push * mix(1, 1.12, up) + (t.rank === 0 ? 0.05 : 0.24) * t.r * up + (t.rank === 0 ? 0 : 0.16) * t.r * t.hit; push *= t.grow || 1; crisp = Math.max(crisp, up); }
      if (t.press) push *= 0.5; if (t.no > T) push += Math.sin(T * 38) * 9 * (t.no - T);
      t.shown = still ? (told(t) ? 1 : Math.max(0, t.seen, away)) : (t.shown ?? 0) + ((told(t) ? 1 : Math.max(0, t.seen, away, t.says ? 1 : 0)) - (t.shown ?? 0)) * near(dt, 6); // what does not say its name lies so deep that nobody sees it; it comes up under the hand
      const here = t.find * (1 - sunk) * t.shown; push = mix(1, push, here); leak *= here; lit *= here; crisp *= here; red *= here;
      if (still) { t.push = push; t.speed = 0; t.lit = lit; t.crisp = crisp; t.wake = up; }
      else { const h = dt / 3; for (let k = 0; k < 3; k++) { t.speed += ((push - t.push) * 210 - t.speed * 21) * h; t.push += t.speed * h; } t.lit += (lit - t.lit) * near(dt, st === "waking" ? 30 : 7); t.crisp += (crisp - t.crisp) * near(dt, 6); t.wake += (up - t.wake) * near(dt, up > t.wake ? 9 : 2.2); } // its own colour wakes fast and dies slowly
      const dust = st === "blank" ? 1 : clamp(0.9 - t.worn * 1.5, 0, 0.8) * (t.hover ? 0.5 : 1);
      const glow = t.rank === 0 ? t.lit : Math.max(t.lit, cold ? 0 : t.wake * here * (alive && !t.a.site ? 0.7 : 0.26)), hue = t.rank === 0 && !t.known ? 0 : t.rank === 0 || st === "waking" ? 1 : alive ? clamp(t.wake * 2, 0, 1) : 0, c = [0, 1, 2].map((k) => mix(WARM[k], t.own[k], hue));
      t.grow = still ? t.grown || 1 : (t.grow || 1) + ((t.grown || 1) - (t.grow || 1)) * near(dt, 9); if (t.shown > 0.01 || Math.abs(t.push) > 0.4 || glow > 0.004) buf.set([t.x, t.y, t.r * t.grow, t.turn, t.push, layerOf[t.relief] ?? 0, t.crisp, glow, ...c, t.seed, dust, wet, red, (t.rank === 0 ? 2 : 0) + Math.min(flash, 0.99), ...(BURNS[t.relief] || [0, 0, 20]), t.rank < 3 ? 0 : t.out, leak, 0, 0, 0], up_++ * FLOATS); // what lies too deep to be seen costs nothing
      // A name shows for what came forward, what he keeps close, what the hand is near and what was found. The others wait until he asks for more: then every one is there, with its name
      let seen = told(t) ? 1 : clamp(t.hit * 2 - 0.1, 0, 1); if (seen < 1) { const d = hand.in ? Math.hypot(hand.x + view[0] - t.x, hand.y + view[1] - t.y - 10) : 1e9; seen = Math.max(seen, t.hover, t.focus ? 1 : 0, soft(NEAR * S, NEAR * 0.82 * S, d), away); }
      seen *= t.find * (1 - sunk) * soft(2, 26, underLamp(t)) * soft(-14, 2, overWords(t)); if (t.says) seen = 1; if (t.quiet || seen < 0.02) seen = 0;
      if (Math.abs(seen - t.seen) > 0.015 || (seen !== t.seen && (seen === 0 || seen === 1))) { t.seen = seen; t.name.style.opacity = t.when.style.opacity = seen.toFixed(2); }
      if (seen > 0.02) pads.set(t.lw ? [t.x + t.lx, t.y + t.ltop + t.lh / 2, t.lw / 2 + 12, (t.lh / 2) * seen] : [t.x + t.nx, t.y + foot(t) + t.nh / 2, t.w / 2 + (big ? 14 : 6), (t.nh / 2) * seen], np++ * 4);
    });
    skin.things(buf, up_); skin.pads(pads, np);
  }
  function live(dt) { // at rest: one slow fold wanders through the skin, and once a minute one deep thing turns over
    const p = T * 0.021; fold[0] = view[0] + W * (0.27 + 0.2 * Math.sin(p * 2.6 - 0.6)); fold[1] = view[1] + HH * (0.34 + 0.24 * Math.sin(p * 1.9)); fold[2] = 0.5 + p; // where the lamp shines: a fold is only seen as a reflection that travels
    fold[3] = 0.32 * life * (phone ? 0.6 : 1) * (1 - sunk);
    if (!turner && T > turnAt) { const deep = things.filter((t) => t.rank > 2 && t.st === "sleep" && t.x > view[0] && t.x < view[0] + W && t.y > view[1] && t.y < view[1] + HH); deep.sort((a, b) => b.r - a.r); turner = deep[Math.floor(T * 7.3) % (Math.min(4, deep.length) || 1)] || null; // one of the larger ones, so it is seen
      turnAt = T + 60; if (turner) { turner.at = T; turner.old = turner.turn; turner.to = turner.turn + (turner.turn > turner.base ? -0.7 : 0.7); } }
    if (turner) { const s = clamp((T - turner.at) / 5, 0, 1); turner.turn = mix(turner.old, turner.to, s * s * (3 - 2 * s)); turner.heave = Math.sin(s * Math.PI) * 0.16; if (s === 1) { turner.heave = 0; turner = null; } }
  }
  const light = () => Object.assign(lamp, tube(W, HH, S, phone, eye[0], eye[1], Math.sin(T * 0.31) * 6 * life));
  let brow = 0, browOf = 0; const bowed = () => (goal || searching || !first ? 0 : clamp(browOf, 0, Math.max(0, HH - C.foot - (first.y - rest[1] + foot(first) + first.nh + tail(first))))); // a sentence stands at the upper edge: all goes down under it, as far as the largest name has room
  const slide = () => (nav.style.transform = `translate3d(${(-view[0]).toFixed(2)}px,${(-view[1]).toFixed(2)}px,0)`);
  const paint = () => { skin.scar(1 - soft(2.8, 6.5, T - scarAt), 1 - soft(0, 2.4, T - scarAt)); skin.draw({ view, eye, lamp, t: T, fine: phone ? 1.6 : 1 / S, size: phone ? 0.6 : S }); };
  let homing = null; // where the skin goes back to by itself: the place it had before he typed, or its first view. A hand on it ends that
  let lift = 0, floor = 0, floorAt = 0, edge = 0; const strip = globalThis.visualViewport; // lift = px the skin goes further than the page can, so that also the last thing comes up
  /** phone: where the page must stand so that what he looks for is free: its name over the rows of Find, itself in the strip Safari leaves above the keyboard */
  function seat() {
    const at = performance.now(); if (at - floorAt > 200) { floorAt = at; edge = root.getBoundingClientRect().top; const rows = searching && on.floor?.(); floor = rows ? rows - edge : HH - C.foot; } // the keyboard may push the whole page up: all is counted from the skin's own edge
    const up = Math.max(strip?.offsetTop || 0, -edge); // Safari tells the same push twice
    return goal.y - Math.min(Math.max(HH * 0.42, up + goal.r + 12), floor - 14 - (goal.lw ? goal.ltop + goal.lh + (goal.sh || 0) : foot(goal) + goal.nh + tail(goal)));
  }
  function ride(k) { if (!root.clientHeight) return; /* put away: its last picture stays where it was */ const want = goal ? seat() : homing ?? root.scrollTop, to = clamp(want, 0, Math.max(0, root.scrollHeight - HH)), way = to - root.scrollTop; if (goal || homing !== null) { root.scrollTop += k < 1 && Math.abs(way) > 1 ? Math.sign(way) * Math.max(1, Math.abs(way) * k) : way; if (!goal && Math.abs(way) <= 1) homing = null; } lift += (want - to - lift) * k; if (Math.abs(lift) < 0.3) lift = 0; view[1] = root.scrollTop + lift - brow; }
  /** how far a wide skin goes from its first view: left, right, up, down */
  const room = () => [Math.max(0, rest[0] - span[0]), Math.max(0, span[2] - rest[0] - W), Math.max(0, rest[1] - span[1]), Math.max(0, span[3] - rest[1] - HH)];
  function tick(dt) {
    const k = near(dt, 5);
    brow += (bowed() - brow) * k; if (phone) ride(k);
    else { // the skin is wider than the window. It moves by the wheel, by a drag and to what was found, never because the mouse comes near its edge: a name stays where it was read
      const nx = hand.in ? (hand.x / W) * 2 - 1 : 0, ny = hand.in ? (hand.y / HH) * 2 - 1 : 0, far = room();
      pan[0] = clamp(pan[0], -far[0], far[1]); pan[1] = clamp(pan[1], -far[2], far[3]);
      let tx = rest[0] + pan[0], ty = rest[1] + pan[1] - brow; if (goal) { tx = goal.x - W / 2; ty = goal.y - aim(); }
      const s = hand.drag ? 1 : k * 0.7; view[0] += (tx - view[0]) * s; view[1] += (ty - view[1]) * s; eye[0] += (nx * 160 - eye[0]) * k; eye[1] += (ny * 90 - eye[1]) * k;
    }
    for (const t of things) { t.find += ((t.sunk ? 0 : 1) - t.find) * near(dt, 9); t.hit += ((t.found || 0) - t.hit) * near(dt, 9); }
    sunk += (sink - sunk) * near(dt, 11); lamp.on += ((things.some((t) => t.a.away) ? EMBER : 1) - lamp.on) * near(dt, 1.5);
    hand.depth += ((hand.down ? 34 : hand.in && !phone ? 6 : 0) - hand.depth) * near(dt, 12); fing.set([hand.x + view[0], hand.y + view[1], hand.down ? 120 : 240, hand.depth > 0.3 ? hand.depth : 0]);
    slide(); live(dt); tune(dt); light(); skin.membrane(T, dt, fing, 0, fold); paint();
  }
  function still() { // the designed still: also what somebody sees who wants less motion
    if (!ready) return; life = 0; sunk = sink; lamp.on = things.some((t) => t.a.away) ? EMBER : 1; brow = bowed(); if (phone) ride(1); else view = goal ? [goal.x - W / 2, goal.y - aim()] : [rest[0] + pan[0], rest[1] + pan[1] - brow];
    for (const t of things) { t.find = t.sunk ? 0 : 1; t.hit = t.found || 0; } slide(); tune(0); light(); skin.membrane(T, 0, fing, 700); paint();
  }
  let raf = 0, last = 0, spared = 0, dream = 0, going = 0, quiet = 0, halted = false, settled = false;
  function frame(ms) {
    raf = 0; if (doc.hidden || halted || !ready) { last = 0; return; } const fold = canvas.parentNode.classList; if (last && fold.contains("sparing") && ++spared % 3) return ask(); const gap = last ? ms - last : 16, dt = Math.min(0.05, gap / 1000); last = ms; T += dt; quiet += dt;
    if (less) { T = Math.max(T, 1); still(); last = 0; if (!settled) { settled = true; on.settled?.(canvas); } return; }
    const busy = quiet < IDLE || things.some((t) => t.st === "waking"); life += ((busy ? 1 : 0) - life) * near(dt, 1.6); tick(dt); if (!fold.contains("folding")) govern(gap); if (!settled && T > 2.2 && !hand.in && !browOf && !asks.on) { settled = true; on.settled?.(canvas); } if (busy || life > 0.01 || turner) ask(); else { last = 0; clearTimeout(dream); dream = setTimeout(() => { if (halted || doc.hidden) return; turnAt = 0; ask(); }, 55000); } // asleep: no frame at all, once a minute something turns over
  }
  const ask = () => { if (!raf && ready && !halted && !doc.hidden) raf = requestAnimationFrame(frame); }, stir = () => { quiet = 0; if (bare()) flat(); else ask(); };
  const bare = () => root.classList.contains("no-matter");
  function flat() { // no WebGL, or it is lost for the moment: the words alone, over the still picture. All of them, and they still find, slide and open
    brow = bowed(); if (phone) ride(1); else view = goal ? [goal.x - W / 2, goal.y - aim()] : [rest[0] + clamp(pan[0], span[0] - rest[0], span[2] - rest[0] - W), rest[1] + clamp(pan[1], span[1] - rest[1], span[3] - rest[1] - HH) - brow];
    slide(); for (const t of things) { t.seen = -1; t.name.style.opacity = t.when.style.opacity = t.quiet || t.sunk || (!t.says && overWords(t) < -6) ? 0 : 1; }
  }

  let q = look.q || 1; const dpr = () => Math.min(devicePixelRatio || 1, 2);
  let govern = () => {};

  // ---- the hand
  let holding = 0, held = false, from = null;
  const under = (e) => by.get(e.target.closest?.("a[data-id]")?.dataset.id), hover = (t) => { for (const o of things) o.hover = o === t ? 1 : 0; };
  const at = (e) => { const b = root.getBoundingClientRect(); hand.x = e.clientX - b.left; hand.y = e.clientY - b.top; };
  const letGo = () => { clearTimeout(holding); hand.down = 0; hand.drag = false; from = null; for (const o of things) o.press = 0; };
  root.addEventListener("pointermove", (e) => {
    at(e); if (e.pointerType === "mouse") { hand.in = true; if (goal && !searching) goal = null; hover(under(e)); }
    if (from && !phone) { const dx = hand.x - from.x, dy = hand.y - from.y; if (Math.hypot(dx, dy) > 9) { hand.drag = held = true; asks.more(); clearTimeout(holding); pan = [from.pan[0] - dx, from.pan[1] - dy]; } } // a finger, or the mouse held down, pulls a wide skin along
    stir();
  }, sig); root.addEventListener("dragstart", (e) => e.preventDefault(), sig);
  root.addEventListener("pointerleave", () => { hand.in = false; hover(null); letGo(); stir(); }, sig);
  root.addEventListener("pointerdown", (e) => {
    at(e); if (e.button) return; hand.down = 1; hand.in = true; held = false; homing = null; from = { x: hand.x, y: hand.y, pan: [...pan] }; if (!searching) goal = null; const t = under(e);
    if (t) { t.press = 1; hover(t); holding = setTimeout(() => { held = true; letGo(); on.more?.(t.a.id, t.el); stir(); }, HOLD); } stir();
  }, sig);
  root.addEventListener("pointerup", (e) => { letGo(); if (e.pointerType !== "mouse") { hand.in = false; hover(null); } stir(); }, sig);
  root.addEventListener("pointercancel", () => { letGo(); hand.in = false; hover(null); stir(); }, sig);
  root.addEventListener("wheel", (e) => { if (!e.ctrlKey) asks.more(); stir(); if (phone) return; pan = wheel(pan, e.deltaX, e.deltaY * (e.deltaMode ? 30 : 1), room()); goal = searching ? goal : null; stir(); }, sig);
  let put = null; root.addEventListener("touchstart", (e) => { put = e.touches[0]; }, sig); root.addEventListener("touchmove", (e) => { const t = e.touches[0]; if (put && Math.hypot(t.clientX - put.clientX, t.clientY - put.clientY) > 9) asks.more(); stir(); }, sig); // the page scrolls by itself under a finger, so the swipe is read here
  root.addEventListener("scroll", () => { clearTimeout(holding); stir(); }, sig);
  nav.addEventListener("contextmenu", (e) => { const t = under(e); if (t && on.more) { e.preventDefault(); letGo(); if (!held) on.more(t.a.id, t.el); held = true; } }, { signal: off.signal });
  nav.addEventListener("click", (e) => { const t = under(e); if (!t || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); if (!held) act(t, e); held = false; }, { signal: off.signal });
  nav.addEventListener("focusin", (e) => { const t = under(e); if (!t) return; t.focus = 1; if (e.target.matches(":focus-visible")) { hover(t); goal = t; } stir(); }, sig);
  nav.addEventListener("focusout", (e) => { const t = under(e); if (t) t.focus = t.hover = 0; if (!searching) goal = null; stir(); }, sig);
  nav.addEventListener("keydown", (e) => { // arrows go to the nearest thing on that side
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], t = under(e); if (!d || !t) return; asks.more(); let to = null, cost = 1e9;
    for (const o of things) { const dx = o.x - t.x, dy = o.y - t.y, along = dx * d[0] + dy * d[1], across = Math.abs(dx * d[1]) + Math.abs(dy * d[0]); if (o === t || o.sunk || along < 20) continue; const c = along + across * 2.2; if (c < cost) { cost = c; to = o; } }
    if (to) { e.preventDefault(); to.el.focus({ preventScroll: true }); }
  }, { signal: off.signal });
  doc.addEventListener("visibilitychange", stir, sig); addEventListener("resize", () => start(), sig); if (phone) for (const n of ["resize", "scroll"]) strip?.addEventListener(n, () => { if (goal) stir(); }, sig);
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); root.classList.add("no-matter"); ready = false; skin = null; stir(); }, { signal: off.signal });

  // ---- a press: what runs opens, what sleeps wakes, what cannot be woken from here says so
  function act(t, event) {
    const k = key(t.a.id); touches[k] = (touches[k] || 0) + 1; keep.set("skin.touch", touches); t.worn = wear(t.a, now, touches[k]); 
    if (on.open?.(t.a.id, t.el, event) === false) t.no = T + 0.7; stir(); // one press means the same everywhere, and whoever does it says why not
  }
  function tell(id, text) { const t = by.get(id); if (!t) return; t.says = !!text; t.when.textContent = text || ""; t.el.classList.toggle("says", !!text); beneath(t); clearTimeout(t.hush); if (text) t.hush = setTimeout(() => tell(id, ""), 3200); else words(); stir(); }

  // ---- a word: what matches comes out, the rest sinks. Gives back the ids, the best one first
  let searching = false, best = null, stood = null;
  function loud(t) { // the best one says its name larger; whatever name it would lie on keeps quiet as long
    if (best && best !== t) { best.el.classList.remove("best"); best.lw = 0; best.name.style.left = best.nx + "px"; best.name.style.top = foot(best) + "px"; best.when.style.top = foot(best) + best.nh + 2 + "px"; best.grown = 1; } best = t; for (const o of things) o.quiet = false; if (!t || t.rank < 3) return;
    nav.classList.add("measure"); t.el.classList.add("best"); t.lw = t.name.offsetWidth; t.lh = t.name.offsetHeight; nav.classList.remove("measure"); t.lx = phone ? clamp(t.x, t.lw / 2 + AIR, W - t.lw / 2 - AIR) - t.x : 0; t.name.style.left = t.lx + "px"; t.grown = Math.max(1, (C.front * S * 1.25) / t.r); t.ltop = t.r * t.grown * FOOT; t.name.style.top = t.ltop + "px"; t.when.style.top = t.ltop + t.lh + 4 + "px"; // it has the room now: the rest has sunk
    const y = t.y + t.ltop + t.lh / 2; for (const o of things) if (o !== t) o.quiet = Math.abs(o.x + o.nx - t.x - t.lx) < (o.w + t.lw) / 2 + 8 && Math.abs(o.y + foot(o) + o.nh / 2 - y) < (o.nh + t.lh) / 2 + 6 || (Math.abs(o.x + o.nx - t.x) < o.w / 2 + t.r * t.grown * 0.9 && Math.abs(o.y + foot(o) + o.nh / 2 - t.y) < o.nh / 2 + t.r * t.grown * 0.9);
  }
  function find(text = "") {
    const s = text.trim(), opt = { work: list[0]?.group }; if (s && !searching) stood = { y: homing ?? root.scrollTop, pan: [...pan] }; else if (!s && searching && stood) { if (phone) homing = stood.y; pan = stood.pan; stood = null; } searching = !!s;
    const got = things.map((t) => [t, s ? match(t.a, s, common) : 0]).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1] || wanted(b[0].a, now, opt) - wanted(a[0].a, now, opt)), top = got[0]?.[1] || 0, good = got.filter((x) => x[1] >= Math.min(0.8, top)).map((x) => x[0]);
    for (const t of things) { t.sunk = searching && !good.includes(t); t.found = searching && good.includes(t) ? (t === good[0] ? 1 : 0.6) : 0; t.el.classList.toggle("sunk", t.sunk); } goal = good[0] || null; loud(goal); stir(); return good.map((t) => t.a.id);
  }

  /** found, but he cannot read it while the view stands on the best one: past an edge, under the word he types, or its name keeps quiet. Best first */
  function unseen() {
    if (!searching || !goal) return []; const up = (phone && strip?.offsetTop) || 0, low = up + ((phone && strip?.height) || HH) - (phone ? 150 : 190), x0 = phone ? 0 : goal.x - W / 2, y0 = phone ? seat() : goal.y - aim();
    return things.filter((t) => { const x = t.x + t.nx - x0, y = t.y - y0, under = y + foot(t) + t.nh > low; if (!t.found || t === goal) return false; if (under) t.quiet = true; return t.quiet || x < t.w / 2 || x > W - t.w / 2 || y < up; }).sort((a, b) => wanted(b.a, now, {}) - wanted(a.a, now, {})).map((t) => t.a.id);
  }

  // ---- start
  function start() {
    words(); layout(); if (!ready) { slide(); if (bare()) flat(); else for (const t of things) t.name.style.opacity = told(t) ? 1 : 0; return; }
    skin.resize(W, HH, dpr(), q); tune(0); skin.membrane(0, 0, fing, less ? 1200 : 360); // the rest relaxes while he looks
    light(); slide(); paint(); root.classList.add("alive"); if (!less) for (const t of things) t.push *= 0.72; // everything is a little further in and presses out as he looks
    stir();
  }
  function update(next, at = now) { now = at; list = next; common = commonWords(list); const n = things.length; for (const a of next) take(a); const gone = things.filter((t) => !next.includes(t.a)); for (const t of gone) { t.el.remove(); by.delete(t.a.id); } things = things.filter((t) => !gone.includes(t)); if (!front.length || gone.some((t) => t.rank < 3)) choose(); words(); if (things.length !== n || gone.length) start(); stir(); }
  const home = {
    update, find, unseen, tell, still, crowd: () => crowd(), things: () => things,
    /** the first arrow */ focus(id) { const t = by.get(id); if (t) { asks.more(); goal = t; t.el.focus({ preventScroll: true }); stir(); } },
    enter() { clearTimeout(going); halted = false; sink = 0; sunk = 1; stir(); }, // the things press out of the skin
    leave() { sink = 1; stir(); return new Promise((done) => { clearTimeout(going); going = setTimeout(() => { home.stop(); done(); }, less ? 0 : 260); }); }, // the skin goes flat
    stop() { halted = true; cancelAnimationFrame(raf); raf = 0; last = 0; }, go() { halted = false; stir(); },
    shot() { if (ready) paint(); return canvas; }, // draws now, so the picture can be copied in the same moment
    scar(x, y) { // where the skin closed again: one wet seam with a few knots, gone after some seconds
      const a = [], X = x + view[0], Y = y + view[1], n = 22, at = (i) => { const u = i / n - 0.5; return [X + 9 * S * Math.sin(u * 9 + X) + 5 * S * Math.sin(u * 23), Y + u * 235 * S]; }, w = (i) => S * (1.2 + 6.5 * Math.sin((Math.PI * i) / n));
      for (let i = 0; i < n; i++) { a.push(...at(i), ...at(i + 1), w(i), 0.9, w(i + 1), -1); if (i % 4 === 2) { const p = at(i), k = (15 + 8 * Math.sin(i * 7)) * S; a.push(p[0] - k, p[1] - 4 * S, p[0] + k, p[1] + 5 * S, 2.6 * S, 1, 1.6 * S, -1); } }
      skin.scars(new Float32Array(a), a.length / 8); scarAt = T; stir();
    },
    /** px of a sentence at the upper edge, 0 = none */ brow(px) { if (px === browOf) return; browOf = px; stir(); },
    top() { asks.rest(); goal = null; pan = [0, 0]; if (phone) homing = rest[1]; stir(); }, // the first view
    where(id) { const t = by.get(id); return t && { x: t.x - view[0], y: t.y - view[1], r: t.r, light: t.own, relief: t.relief }; },
    free() { clearTimeout(dream); home.stop(); off.abort(); skin?.free(); }, tick, skin: () => skin, sharp: () => q, get time() { return T; }, set time(v) { T = v; },
  };
  for (const a of list) take(a); choose(); start();
  const size = phone ? 256 : 512, sheet = fetch(`${base}relief/things-${size}.webp`).then((r) => r.blob()), list1 = fetch(base + "relief/things.json").then((r) => r.json()); // all at once: pictures, programs, type
  const bring = async () => { skin = createSkin(canvas, look); root.classList.toggle("no-matter", !skin); if (!skin) return start(); const names = await list1; if (!skin || off.signal.aborted) return; names.forEach((n, i) => (layerOf[n] = i)); try { await Promise.all([skin.relief(sheet, 8, names.length, size), doc.fonts.load("300 80px Anybody")]); } catch (e) { if (skin && !off.signal.aborted) throw e; } if (!skin || off.signal.aborted) return; ready = true; start(); }; // he may have gone on, or the system taken the graphics, while it was built
  canvas.addEventListener("webglcontextrestored", async () => { await bring(); stir(); }, { signal: off.signal }); // a phone takes the picture memory away in the background and gives it back
  if (!look.q) { if (phone) q = 0.8; govern = pacer((v) => { q = v; skin?.resize(W, HH, dpr(), q); }, q); } await bring(); return home;
}
