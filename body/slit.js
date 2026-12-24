// A slit in the skin: what lies behind it is seen dark, through an opening with a rolled wet lip. The opening is art/relief/wound.webp (black = through, white = the lip,
// grey = flat skin). It is drawn once; the picture behind is an ordinary img under this canvas.
import { ease, sized, lit, round } from "./relief.js";
let map = null;
export const wound = (src = "art/relief/wound.webp") => (map ||= new Promise((done, no) => { const i = new Image(); i.onerror = () => { map = null; no(new Error("no wound")); }; i.onload = () => { const n = 512, c = document.createElement("canvas"); c.width = c.height = n; const g = c.getContext("2d", { willReadFrequently: true }); g.imageSmoothingQuality = "high"; g.drawImage(i, 0, 0, n, n); const d = g.getImageData(0, 0, n, n).data, m = new Float32Array(n * n); for (let k = 0; k < m.length; k++) m[k] = d[k * 4] / 255; done({ m, n }); }; i.src = src; }));
/** the map laid over W x H, wide = turned on its side. Gives heights in px and how open each place is */
export function carve({ m, n }, W, H, k, wide) {
  const long = 0.64, thin = wide ? 0.56 : 0.44, h = new Float32Array(W * H), open = new Float32Array(W * H), A = 46 * k; // so much of the map is seen along the slit and across it
  const at = (u, v) => { const x = Math.min(n - 1.001, Math.max(0, u * n - 0.5)), y = Math.min(n - 1.001, Math.max(0, v * n - 0.5)), i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, p = j * n + i; return (m[p] * (1 - a) + m[p + 1] * a) * (1 - b) + (m[p + n] * (1 - a) + m[p + n + 1] * a) * b; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const sx = x / W - 0.5, sy = y / H - 0.5, u = 0.497 + (wide ? sy * thin : sx * thin), v = 0.517 + (wide ? sx * long : sy * long), t = at(u, v), i = y * W + x; h[i] = (0.6 + (t - 0.6) * 0.8) * A; open[i] = 1 - ease((t - 0.12) / 0.3); }
  const soft = round(h, W, H, 2.4 * k), wideLip = round(h, W, H, 8 * k); for (let i = 0; i < h.length; i++) h[i] = soft[i] * 0.45 + wideLip[i] * 0.85; // a lip as thick as a finger, and its fine edge
  return { h, open };
}
export async function drawSlit(canvas, wide) {
  const M = await wound(), [W, H, k] = sized(canvas), g = canvas.getContext("2d"), img = g.createImageData(W, H), { h, open } = carve(M, W, H, k, wide); lit(h, W, H, k, { out: img.data, through: open, edge: [0.1, 0.1], steep: 0.8 }); g.putImageData(img, 0, 0);
}
