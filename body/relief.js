// Small lit reliefs without WebGL: a height field in px, lit like the skin (a long lamp from the upper left, a dim one from below). Drawn once, no frames.
const T = new Float32Array(4096); { let s = 1234567; for (let i = 0; i < 4096; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; T[i] = s / 4294967296; } }
export const ease = (v) => { const u = v <= 0 ? 0 : v >= 1 ? 1 : v; return u * u * (3 - 2 * u); };
/** soft noise 0..1 along a line, and over an area. s = which one */
export function noise(x, s) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f), a = T[(i + s * 157) & 4095], b = T[(i + 1 + s * 157) & 4095]; return a + (b - a) * u; }
export function noise2(x, y, s) { const j = Math.floor(y), f = y - j, u = f * f * (3 - 2 * f), a = noise(x, s + j * 5.0), b = noise(x, s + (j + 1) * 5.0); return a + (b - a) * u; }
/** the canvas in real pixels: [W, H, k] */
export function sized(canvas) { const box = canvas.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2), W = Math.max(60, Math.round(box.width * k)), H = Math.max(30, Math.round(box.height * k)); canvas.width = W; canvas.height = H; return [W, H, k]; }
/** heights (px) -> a picture. warm(i) = light from inside, through(i) = 0 closed .. 1 open, cover(i) = how black it lies over what is under it, edge = how much of the rim runs out into black */
export function lit(h, W, H, k, { out, warm = null, through = null, edge = [0.06, 0.2], steep = 0.9, bright = 1, cover = null }) {
  const px = out;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, q = x / k, nx = (h[x ? i - 1 : i] - h[x < W - 1 ? i + 1 : i]) * steep * 0.5, ny = (h[y ? i - W : i] - h[y < H - 1 ? i + W : i]) * steep, l = Math.sqrt(nx * nx + ny * ny + 1), X = nx / l, Y = ny / l, Z = 1 / l;
    const a = Math.max(0, X * -0.24 + Y * -0.52 + Z * 0.82), b = Math.max(0, X * 0.3 + Y * 0.74 + Z * 0.6), pores = noise2(q / 1.9, y / k / 1.9, 14), lamp = 0.22 + 0.9 * noise(q / 150, 9), slope = Math.sqrt(nx * nx + ny * ny), a2 = a * a, a8 = a2 * a2 * a2 * a2, a32 = a8 * a8 * a8 * a8, b2 = b * b, b16 = (b2 * b2) ** 4;
    const wet = (a32 * a32 * (0.5 + 0.7 * pores) + a8 * a8 * 0.085) * lamp * bright * ease((slope - 0.12) * 3.2), low = b16 * 0.085 * ease(slope * 2), flat = 0.013 * lamp * (0.55 + 0.9 * pores) * Math.max(0, Z - Y * 0.6), w = warm ? warm[i] * (0.75 + 0.4 * pores) : 0, j = i * 4;
    px[j] = 5 + 250 * Math.min(1, 0.92 * wet + low + flat + w); px[j + 1] = 6 + 249 * Math.min(1, 0.95 * wet + low + flat + w * 0.31); px[j + 2] = 7 + 248 * Math.min(1, wet + low * 1.08 + flat * 1.1 + w * 0.06);
    px[j + 3] = 255 * ease(Math.min(y, H - 1 - y) / (H * edge[1])) * ease(Math.min(x, W - 1 - x) / (W * edge[0])) * (through ? 1 - through[i] : cover ? Math.max(cover[i], Math.min(1, (wet + low + w) * 2.2)) : 1);
  }
}
/** rounds a height field: three box blurs, r px */
export function round(h, W, H, r) {
  let a = h, b = new Float32Array(h.length); r = Math.max(1, Math.round(r)); const n = r * 2 + 1;
  const pass = (from, to, len, lines, step, jump) => { for (let l = 0; l < lines; l++) { const o = l * jump; let sum = 0; for (let i = -r; i <= r; i++) sum += from[o + Math.min(len - 1, Math.max(0, i)) * step]; for (let i = 0; i < len; i++) { to[o + i * step] = sum / n; sum += from[o + Math.min(len - 1, i + r + 1) * step] - from[o + Math.max(0, i - r) * step]; } } };
  for (let k = 0; k < 3; k++) { pass(a, b, W, H, 1, W); if (a === h) a = new Float32Array(h.length); pass(b, a, H, W, W, 1); } return a;
}
