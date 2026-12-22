export const STATES = ["up", "down", "starting", "broken", "unknown", "none"];
export function matterOf({ state = "unknown", type = "app", online = true } = {}) {
  if (type === "page") return "calm";
  if (state === "starting") return "pump";
  if (state === "down") return type === "site" || !online ? "cracked" : "dry";
  if (state === "up") return online ? "full" : "calm";
  return "calm";
}
export const AWAY_MS = 30 * 60e3;
export function visit(saved, now) {
  const cur = Number(saved?.cur) || 0, last = Number(saved?.last) || 0;
  if (!cur || cur > now) return { last: now - 24 * 3600e3, cur: now };
  return now - cur > AWAY_MS ? { last: cur, cur: now } : { last: last || now - 24 * 3600e3, cur: now };
}
export const visitIn = (store, now) => { const v = visit(store.get(), now); store.set(v); return v; };
export const visitOut = (store, v, now) => store.set({ ...v, cur: now });
export function oneHand(release) {
  let held = null; const end = (t) => { const h = held; held = null; if (h) release(h, t); };
  return { get held() { return held; }, take(next, t) { end(t); held = next; }, drop(id, t) { if (held?.id === id) end(t); } };
}
const time = (t) => (typeof t === "number" ? (t < 2e10 ? t * 1000 : t) : Date.parse(t) || 0);
export function freshSince({ apps = [], repos = [], shots = [], since = 0 } = {}) {
  const key = (u) => String(u || "").replace(/\/$/, "").toLowerCase(), by = new Map(repos.map((r) => [key(r.url), r])), out = new Set();
  for (const a of apps) { const r = a.repo && by.get(key(a.repo)); if (r && (r.recent || []).some((c) => c.visible !== false && time(c.date) > since)) out.add(a.id); }
  for (const s of shots) if (time(s.t ?? s.after?.t) > since) out.add(s.app);
  return out;
}
export function needsOwner({ pins = [], apps = [], states = {}, changes = [], now = 0 } = {}) {
  const bad = (id) => states[id] === "down", known = new Set(apps.map((a) => a.id));
  const pin = pins.find((id) => known.has(id) && bad(id)); if (pin) return pin;
  const c = [...changes].filter((x) => x.state === "down" && known.has(x.app) && bad(x.app) && now - time(x.t) < 24 * 3600e3).sort((a, b) => time(b.t) - time(a.t))[0];
  return c ? c.app : null;
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function seed(text, n = 0) { let h = 2166136261 ^ n; for (const ch of String(text)) h = Math.imul(h ^ ch.codePointAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; }
function cordOf(id, x0, x1, y, sag, tilt, n = 15) {
  const pts = []; for (let i = 0; i < n; i++) { const u = i / (n - 1); pts.push([x0 + (x1 - x0) * u, y + sag * 4 * u * (1 - u) + tilt * (u - 0.5) + 2.5 * Math.sin(u * 9 + 7 * seed(id))]); } return pts;
}
const yOn = (pts, u) => { const n = pts.length - 1, f = clamp(u * n, 0, n - 1e-6), i = Math.floor(f), k = f - i; return pts[i][1] * (1 - k) + pts[i + 1][1] * k; };
export function layout({ w, h, phone = false, top = 0, bottom = 0, pins = [], groups = [], deep = [], corner = { w: 0, h: 0 } }) {
  const lanes = [], drops = [], k = phone ? clamp(w / 390, 0.9, 1.25) : clamp(Math.min(w / 1100, h / 800), 0.86, 1.5);
  const side = phone ? 10 : 26 * k, a = (phone ? 17 : 19) * k, row0 = (phone ? 97 : 113) * k, pitch = (phone ? 73 : 76) * k, name = (phone ? 0 : 70) * k; let row = row0;
  let y = top;
  const far = (g, y, layer) => {
    const free = y < corner.h ? corner.w : 0, x0 = 0, x1 = w - free, room = x1 - side * (free ? 0.4 : 1) - side - name, cap = Math.max(1, Math.floor(room / pitch)), n = Math.ceil(g.ids.length / cap), per = Math.ceil(g.ids.length / n), rows = phone ? [g.ids] : Array.from({ length: n }, (_, i) => g.ids.slice(i * per, i * per + per));
    rows.forEach((ids, r) => {
      const id = `${g.id}${r ? `-${r}` : ""}`, need = ids.length * pitch, wide = phone ? Math.max(x1, need + side * 2) : x1, tilt = (seed(id) - 0.5) * 18 * k, end = w, pts = cordOf(id, x0 - 24, (phone ? wide : end) + 24, y + r * row, (phone ? 7 : 13) * k, tilt), step = phone ? pitch : Math.min(room / (rows[0].length || 1), 150 * k);
      lanes.push({ id, group: g.id, name: r ? "" : g.name, count: g.ids.length, layer, x0, x1, y: y + r * row, pts, wide, scroll: phone && wide > x1 + 1, label: { x: side, y: y + r * row } });
      ids.forEach((d, i) => { const x = side + name + step * (i + 0.5), at = (x - pts[0][0]) / (pts.at(-1)[0] - pts[0][0]), len = (phone ? 27 : 38) * k + (phone ? 6 : 9) * k * seed(d); drops.push({ id: d, lane: id, at, len, a, x, y: yOn(pts, at) + len, w: step - 4, layer }); });
    });
    return rows.length * row;
  };
  if (phone && pins.length) { const cols = clamp(Math.floor((w - side * 2) / (84 * k)), 3, 6), want = Math.ceil(pins.length / cols) * (2 * Math.min(28 * k, ((w - side * 2) / cols) * 0.36) + 58 * k) + 24 * k; groups = groups.filter((g) => g.ids.length); while (groups.length > 1 && top + groups.length * row + want > h - bottom) { deep = [groups.at(-1), ...deep]; groups = groups.slice(0, -1); }
    if (groups.length) row = clamp((h - bottom - want - top) / groups.length, row0, 114 * k); }
  y += (phone ? 10 : 8) * k; for (const g of groups) if (g.ids.length) y += far(g, y, 2);
  const near = pins.length; let fold = y;
  if (near) {
    const inner = w - side * 2; y += (phone ? 4 : 6) * k;
    if (phone) {
      const cols = clamp(Math.floor(inner / (84 * k)), 3, 6), A = Math.min(28 * k, (inner / cols) * 0.36), rows = Math.ceil(near / cols), high = clamp((h - bottom - y - 10 * k) / rows, 2 * A + 58 * k, 2 * A + 68 * k), low = h - bottom - rows * high - 10 * k; if (low > y) y = Math.min(low, y + 46 * k);
      for (let r = 0; r < rows; r++) { const ids = pins.slice(r * cols, r * cols + cols), id = `pins-${r}`, pts = cordOf(id, -24, w + 24, y + r * high, 6 * k, (r % 2 ? -10 : 10) * k); lanes.push({ id, group: "pins", name: r ? "" : "Pinned", layer: 0, x0: 0, x1: w, y: y + r * high, pts, wide: w, scroll: false, label: null });
        ids.forEach((d, i) => { const x = side + (inner / cols) * (i + 0.5 + (cols - ids.length) / 2), at = (x + 24) / (w + 48), len = A + (9 + 5 * ((i + r) % 2)) * k; drops.push({ id: d, lane: id, at, len, a: A, x, y: yOn(pts, at) + len, w: inner / cols - 6, layer: 0 }); }); }
      y += rows * high + 10 * k;
    } else {
      const per = Math.max(2, Math.floor(inner / (84 * k))), rows = Math.ceil(near / per);
      for (let r = 0; r < rows; r++) { const ids = pins.slice(r * per, r * per + per), id = `pins-${r}`, step = Math.min(inner / ids.length, 150 * k), x0 = (w - step * ids.length) / 2, A = Math.min(45 * k, step * 0.46), pts = cordOf(id, -24, w + 24, y, 17 * k, -12 * k), gap = 2 * A + 60 * k;
        lanes.push({ id, group: "pins", name: r ? "" : "Pinned", layer: 0, x0: 0, x1: w, y, pts, wide: w, scroll: false, label: { x: side, y } });
        ids.forEach((d, i) => { const x = x0 + step * (i + 0.5), at = (x + 24) / (w + 48), long = i % 2 === 1, len = A + 24 * k + (long ? gap : 0) + 14 * k * (seed(d) - 0.5); drops.push({ id: d, lane: id, at, len, a: A, x, y: yOn(pts, at) + len, w: Math.min(step * 2 - 14, 170 * k), layer: long ? 0 : 1 }); });
        y += A + 24 * k + 20 * k + (ids.length > 1 ? gap : 0) + A + 44 * k; }
    }
    fold = y;
  }
  return { k, height: y, fold, lanes, drops, deepFrom: y, ...below() };
  function below() { if (!deep.length) return { height: y }; let z = Math.max(y, h - bottom) + 26 * k; const from = z; for (const g of deep) if (g.ids.length) z += far(g, z, 2); return { height: z + 8 * k, deepFrom: from }; }
}
export function searchPlaces({ ids, w, phone = false, k = 1, top = 0, corner = { w: 0, h: 0 }, max = 0 }) {
  const side = phone ? 10 : 26 * k, A = (phone ? 30 : 42) * k, high = 2 * A + (phone ? 66 : 62) * k, want = (phone ? 90 : 132) * k, out = new Map(); let y = top + A + 20 * k, i = 0; const list = max ? ids.slice(0, max) : ids;
  while (i < list.length) { const free = y - A < corner.h ? corner.w : 0, inner = w - free - side * 2, cols = Math.max(1, Math.floor(inner / want)); for (let c = 0; c < cols && i < list.length; c++, i++) out.set(list[i], { x: side + want * (c + 0.5), y, a: A, w: want - 8 }); y += high; }
  return { places: out, height: list.length ? y - A + 10 : top };
}
export const OPEN_MS = 350, CLEAR_MS = 120;
export function openingAt(ms) {
  const s = (a, b) => clamp((ms - a) / (b - a), 0, 1), out = (t) => 1 - (1 - t) * (1 - t);
  return { front: out(s(0, CLEAR_MS * 0.8)), hole: out(s(0, CLEAR_MS)), back: s(CLEAR_MS, OPEN_MS) ** 1.6, clear: ms >= CLEAR_MS, done: ms >= OPEN_MS };
}
