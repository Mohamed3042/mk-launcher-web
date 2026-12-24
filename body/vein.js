// A vein under the skin, drawn from numbers: 1 = it ran (raised, wet, warm inside), 0 = away (the skin has sunk in: a groove), null = nobody looked (only skin).
// Where one becomes the other there is a knot.
import { noise, ease, sized, lit } from "./relief.js";
/** the numbers along the picture, run into one another like something soft */
export function along(places, W, soft = 0.012) {
  const n = places.length, raw = new Float32Array(W), out = new Float32Array(W), s = Math.max(1, soft * W), N = Math.ceil(s * 2), g = Array.from({ length: N * 2 + 1 }, (_, i) => Math.exp(-(((i - N) / s) ** 2) * 1.2)), sum = g.reduce((a, b) => a + b);
  for (let x = 0; x < W; x++) raw[x] = places[Math.min(n - 1, Math.floor((x / W) * n))] ?? 0;
  for (let x = 0; x < W; x++) { let v = 0; for (let i = 0; i < g.length; i++) v += raw[Math.min(W - 1, Math.max(0, x + i - N))] * g[i]; out[x] = v / sum; } return out;
}
const bump = (d) => (d > -2.2 && d < 2.2 ? Math.exp(-d * d * 1.3) : 0);
const FORKS = [[0.22, 0.2, -1, 0.4], [0.42, 0.15, 1, 0.34], [0.63, 0.19, -1, 0.38], [0.84, 0.14, 1, 0.4]]; // small ones that leave it: where along, how long, up or down, how thick
export function drawVein(canvas, places) {
  const [W, H, k] = sized(canvas), g = canvas.getContext("2d"), img = g.createImageData(W, H), h = new Float32Array(W * H), warm = new Float32Array(W * H), cover = new Float32Array(W * H), full = along(places, W), seen = along(places.map((v) => (v == null ? 0 : 1)), W), R = Math.min(12 * k, H * 0.1), step = Math.max(2, Math.round(W * 0.006)), knots = [];
  for (let x = step, last = -1e9; x < W - step; x++) { const d = Math.abs(full[x + step] - full[x - step]); if (d > 0.16 && x - last > W * 0.03 && d >= Math.abs(full[Math.min(W - 1, x + 1 + step)] - full[x + 1 - step])) { knots.push([x, 0.6 + 0.5 * noise(x / k, 21)]); last = x; } }
  const mid = Float32Array.from({ length: W }, (_, x) => { const q = x / k; return H * 0.52 + (noise(q / 210, 1) - 0.5) * H * 0.3 + (noise(q / 70, 2) - 0.5) * H * 0.12 + (noise(q / 27, 4) - 0.5) * H * 0.035; });
  for (let x = 0; x < W; x++) {
    const q = x / k, f = full[x], c = mid[x], tilt = Math.sqrt(1 + (mid[Math.min(W - 1, x + 2)] - mid[Math.max(0, x - 2)]) ** 2 / 16), r = R * (0.45 + 0.55 * f) * (0.84 + 0.34 * noise(q / 40, 3)), up = f * seen[x], down = (1 - f) * seen[x], ember = Math.max(0, noise(q / 58, 13) - 0.34) ** 1.4 * 1.5; let knot = 0; for (const [at, big] of knots) knot += big * bump((x - at) / (R * 0.95));
    const small = []; for (const [from, long, way, thick] of FORKS) { const u = (x / W - from) / long; if (u > 0 && u < 1) small.push([c + way * H * 0.29 * u ** 0.75 + (noise(q / 21, 30 + Math.round(from * 10)) - 0.5) * 11 * k * u, R * thick * (0.4 + 0.6 * (1 - u) ** 0.7), ease(u * 7) * (1 - u) ** 0.5 * (0.25 + 0.75 * f) * seen[x]]); }
    for (let y = 0; y < H; y++) {
      const d = (y - c) / (r * tilt); let v = up * r * 1.55 * bump(d) + knot * R * 0.95 * bump((y - c - R * 0.15) / R) - down * R * 0.5 * bump(d * 2.2) + down * R * 0.17 * (bump((d - 1.2) * 2) + bump((d + 1.2) * 2)); for (const [yy, rr, on] of small) if (on > 0) v = Math.max(v, rr * 1.15 * on * bump((y - yy) / rr));
      const i = y * W + x; h[i] = v; cover[i] = 0.92 * seen[x] * Math.min(1, bump(d * 0.62) * 1.5); warm[i] = up * ember * 0.32 * Math.max(0, bump(d * 0.75) - 0.25);
    }
  }
  lit(h, W, H, k, { out: img.data, warm, cover, bright: 1.7 }); g.putImageData(img, 0, 0);
}
