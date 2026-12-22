export const STEP = 1 / 120;
const G = 2600, AIR = 1.5, STIFF = 260, SLACK = 9, PASS = 5200, PULL = 0.32, QUIET = 1.2, REST_S = 0.35;
export function createSim() {
  const cords = new Map(), drops = new Map();
  let left = 0, calm = REST_S, list = [];
  const S = {
    cords, drops, time: 0,
    cord(id, pts) { const n = pts.length; cords.set(id, { id, rest: pts.map((p) => [...p]), d: Array.from({ length: n }, () => [0, 0]), v: Array.from({ length: n }, () => [0, 0]), shift: 0 }); return cords.get(id); },
    drop(id, { cord, at, len, r, layer = 0, mass = 1 }) { const b = { id, cord, at, len, r, layer, mass, x: 0, y: 0, px: 0, py: 0, ax: 0, ay: 0, hold: null, free: false }; drops.set(id, b); list = [...drops.values()]; S.settle(b); return b; },
    remove(id) { drops.delete(id); list = [...drops.values()]; },
    clear() { cords.clear(); drops.clear(); list = []; calm = REST_S; left = 0; },
    on(c, u, out = [0, 0]) { const n = c.rest.length - 1, f = Math.max(0, Math.min(n - 1e-6, u * n)), i = Math.floor(f), k = f - i; for (let j = 0; j < 2; j++) out[j] = (c.rest[i][j] + c.d[i][j]) * (1 - k) + (c.rest[i + 1][j] + c.d[i + 1][j]) * k; out[0] += c.shift; return out; },
    anchor(b) { const c = cords.get(b.cord), p = c ? S.on(c, b.at, tmp) : tmp; if (b.hold) { const h = b.hold; b.ax = p[0] + (h.x - p[0]) * h.k; b.ay = p[1] + (h.y - p[1]) * h.k; } else { b.ax = p[0]; b.ay = p[1]; } },
    settle(b) { S.anchor(b); b.x = b.px = b.ax; b.y = b.py = b.ay + b.len; },
    kick(id, vx, vy = 0) { const b = drops.get(id); if (!b) return; b.px -= vx * STEP; b.py -= vy * STEP; calm = 0; },
    pull(id, vx, vy = 0, u = null) { const c = cords.get(id); if (!c) return; const n = c.v.length - 1; for (let i = 1; i < n; i++) { const w = u == null ? Math.sin((Math.PI * i) / n) : Math.exp(-(((i / n - u) / 0.14) ** 2)); c.v[i][0] += vx * w; c.v[i][1] += vy * w; } calm = 0; },
    wake() { calm = 0; },
    get quiet() { return calm >= REST_S; },
    step(dt) { if (S.quiet) return 0; left = Math.min(left + dt, 0.1); let n = 0; while (left >= STEP - 1e-9) { left -= STEP; one(); n++; } return n; },
  };
  const tmp = [0, 0];
  function one() {
    S.time += STEP; let fast = 0;
    for (const c of cords.values()) {
      const n = c.d.length - 1;
      for (let i = 1; i < n; i++) for (let j = 0; j < 2; j++) c.v[i][j] += STEP * (PASS * (c.d[i - 1][j] + c.d[i + 1][j] - 2 * c.d[i][j]) - STIFF * c.d[i][j]);
      const f = Math.exp(-SLACK * STEP);
      for (let i = 1; i < n; i++) for (let j = 0; j < 2; j++) { c.v[i][j] = Math.max(-1600, Math.min(1600, c.v[i][j] * f)); c.d[i][j] += c.v[i][j] * STEP; fast = Math.max(fast, Math.abs(c.v[i][j]), Math.abs(c.d[i][j]) * 6); }
    }
    const open = Math.exp(-AIR * STEP), g = G * STEP * STEP;
    for (const b of list) {
      const h = b.hold ? b.hold.k : 0, air = h ? Math.exp(-(AIR + 13 * h) * STEP) : open;
      S.anchor(b); const vx = (b.x - b.px) * air, vy = (b.y - b.py) * air; b.px = b.x; b.py = b.y; b.x += vx; b.y += vy + g; if (h) { const to = (b.ax - b.x) * h * 0.09; const up = (b.ay + b.len - b.y) * h * 0.09; b.x += to; b.px += to; b.y += up; b.py += up; }
      if (!b.free) hold(b, true);
    }
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j]; if (a.layer !== b.layer || a.free || b.free || a.hold || b.hold) continue; const m = a.r + b.r, dx = b.x - a.x; if (dx > m || dx < -m) continue; const dy = b.y - a.y; if (dy > m || dy < -m) continue;
      const d = Math.hypot(dx, dy); if (d >= m || d < 1e-6) continue; const k = (m - d) / d, w = b.mass / (a.mass + b.mass); a.x -= dx * k * w; a.y -= dy * k * w; b.x += dx * k * (1 - w); b.y += dy * k * (1 - w);
    }
    for (const b of list) { if (!b.free) hold(b, false); fast = Math.max(fast, Math.hypot(b.x - b.px, b.y - b.py) / STEP, b.free ? 99 : Math.abs(b.x - b.ax) * 6); }
    calm = fast < QUIET ? calm + STEP : 0;
    if (S.quiet) { for (const c of cords.values()) for (let i = 0; i < c.d.length; i++) { c.d[i][0] = c.d[i][1] = c.v[i][0] = c.v[i][1] = 0; } for (const b of list) if (!b.free) S.settle(b); }
  }
  function hold(b, pulls) {
    const dx = b.x - b.ax, dy = b.y - b.ay, d = Math.hypot(dx, dy) || 1e-6, k = (b.len - d) / d, cx = dx * k, cy = dy * k; b.x += cx; b.y += cy;
    const c = cords.get(b.cord); if (!pulls || !c || (b.hold && b.hold.k > 0.02)) return;
    const n = c.v.length - 1, i = Math.max(1, Math.min(n - 1, Math.round(b.at * n))), g = G * STEP * STEP, s = (PULL * b.mass) / STEP / 3; c.v[i][0] -= cx * s; c.v[i][1] -= (cy + g) * s;
  }
  return S;
}
