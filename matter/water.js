// Water on the skin: beads that sit, and runs that find their way down around the things. Pure numbers, no GPU.
export function water({ x, y, w, h }, things, { beads = 1, runs = 1, seed = 11, floor = Infinity } = {}) { // floor: no run goes below it (words stand there)
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646, D = [], R = [];
  const n = Math.round((w * h) / 7200 * beads); const big = things.find((t) => t.over), clear = (px, py) => !big || Math.hypot(px - big.x, py - big.y) > big.r; // no bead on the big one: it would look like an eye
  for (let i = 0; i < n; i++) { const r = 0.8 + 3.6 * Math.pow(rnd(), 5), long = r > 2.6 ? 1 + rnd() * 0.9 : 1; const bx = x + rnd() * w, by = y + rnd() * h; if (clear(bx, by)) D.push(bx, by, r, r * long, (rnd() - 0.5) * 0.4, 0.34 + rnd() * 0.25, rnd() * 9, -1); }
  const run = (px, py, len, width, born, speed) => { let vx = 0, s = 0, wob = rnd() * 99; const step = 8; let was = 0;
    while (s < len && py < floor) { const k = 1 - s / len; let ax = Math.sin(wob + s * 0.045) * 0.22 + Math.sin(wob * 2 + s * 0.13) * 0.20 + (rnd() - 0.5) * 0.7;
      for (const t of things) { if (t.over) continue; const dx = px - t.x, dy = py - t.y, d = Math.hypot(dx, dy), R0 = t.r * 1.02; if (d < R0 && dy < t.r * 0.4) ax += (dx >= 0 ? 1 : -1) * (1 - d / R0) * 2.4; }
      vx = Math.max(-0.85, Math.min(0.85, vx * 0.74 + ax * 0.34)); const nx = px + vx * step * 0.7, ny = py + step * 0.9, wd = width * (0.9 + 0.22 * Math.sin(wob + s * 0.071) + 0.14 * Math.sin(wob * 3 + s * 0.19)) * (0.5 + 0.5 * Math.min(1, s / 60)) * (0.72 + 0.28 * k); R.push(px, py, nx, ny, was || wd, 0.8, wd, born < 0 ? -1 : born + s / speed); was = wd; px = nx; py = ny; s += step;
      if (rnd() < 0.05 && clear(px, py)) D.push(px + (rnd() - 0.5) * 5, py, width * (0.8 + rnd() * 0.7), width * (1 + rnd()), 0, 0.8, rnd() * 9, born < 0 ? -1 : born + s / speed); }
    if (s) D.push(px, py + width, width * 1.7, width * 2.5, 0, 0.95, rnd() * 9, born < 0 ? -1 : born + s / speed); };
  const m = Math.round((w / 190) * runs); for (let i = 0; i < m; i++) { const px = x + ((i + rnd()) / m) * w, py = y + rnd() * h * 0.8, len = 160 + rnd() * rnd() * 700, width = 1.9 + rnd() * rnd() * 2.6, live = rnd() < 0.3; run(px, py, len, width, live ? 1 + rnd() * 22 : -1, 26 + rnd() * 40); if (rnd() < 0.3) run(px + 14 + rnd() * 20, py - 40, len * 0.5, width * 0.6, -1, 30); }
  for (const t of things) if (t.over) for (const [dx, up, len, w] of [[0.24, 1.6, 2.75, 2.3], [0.80, 1.2, 2.3, 2.1]]) run(t.x + dx * t.r, t.y - up * t.r, len * t.r, w, -1, 30); // a few cross the big one
  for (const t of things) if (t.wet) for (let i = 0; i < 3; i++) run(t.x + (i - 1) * t.r * 0.45, t.y + t.r * (0.55 + 0.2 * rnd()), 90 + rnd() * 160, 1.8 + rnd() * 1.4, i ? 2 + i * 5 : -1, 34);
  return { drops: new Float32Array(D), nd: D.length / 8, runs: new Float32Array(R), nr: R.length / 8 };
}
