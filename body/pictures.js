// Is a picture of an app worth showing? A screen that is nearly one colour (black, empty, a lone sign-in box) is not. Measured on small copies, kept for this visit.
const known = new Map(), missed = new Set(), tones = new Map(), LIMIT = 0.86; // share of the most common colour; found on his real pictures (December 2026): from here on they are empty, black or a sign-in
/** the share of the most common colour in RGBA pixels, 0 to 1 */
export function flat(px) {
  const n = px.length / 4, count = new Map(); let top = 0, most = 0; for (let i = 0; i < px.length; i += 4) { const k = ((px[i] >> 3) << 10) | ((px[i + 1] >> 3) << 5) | (px[i + 2] >> 3), c = (count.get(k) || 0) + 1; count.set(k, c); if (c > most) { most = c; top = k; } }
  const m = [(top >> 10) * 8 + 4, ((top >> 5) & 31) * 8 + 4, (top & 31) * 8 + 4]; let near = 0; for (let i = 0; i < px.length; i += 4) if (Math.max(Math.abs(px[i] - m[0]), Math.abs(px[i + 1] - m[1]), Math.abs(px[i + 2] - m[2])) <= 12) near++; return near / n;
}
/** good(shot) -> Promise<boolean>. shot = { thumb, src }. A picture that did not come at all (the PC was away) is asked for again the next time */
export function good(shot) {
  const src = shot.thumb || shot.src; if (known.has(src)) return known.get(src);
  const job = new Promise((done) => { const img = new Image(); img.onerror = () => { known.delete(src); missed.add(src); done(false); }; img.onload = () => { missed.delete(src); try { const c = document.createElement("canvas"); c.width = 64; c.height = 48; const g = c.getContext("2d", { willReadFrequently: true }); g.imageSmoothingQuality = "high"; g.drawImage(img, 0, 0, 64, 48); const px = g.getImageData(0, 0, 64, 48).data; let m = 0; for (let i = 0; i < px.length; i += 4) m += px[i] * 0.3 + px[i + 1] * 0.6 + px[i + 2] * 0.1; tones.set(src, m / (px.length / 4) / 255); done(flat(px) < LIMIT); } catch { done(true); } }; img.src = src; });
  known.set(src, job); return job;
}
/** how much of its light a picture keeps behind the skin: never more than a third, a white page less */
export const dark = (shot) => 0.34 - 0.17 * Math.min(1, (tones.get(shot.thumb || shot.src) ?? 0.5) / 0.8);
/** only the ones worth showing, in the same order */
export const goodOnes = async (shots) => { const ok = await Promise.all(shots.map(good)); return shots.filter((_, i) => ok[i]); };
/** the ones that did not come are tried again after 30 s, 1, 2 and 4 minutes while he looks (one that is gone for good is not asked for all day), and at look() (the PC is back). got(shots) hears which came and are worth showing */
export function later(got, wait = 30e3) {
  const late = new Map(); let t = 0, n = 0; const plan = () => { clearTimeout(t); t = late.size && n < 4 ? setTimeout(look, wait * 2 ** n, true) : 0; };
  async function look(again) { if (!late.size) return; if (!again) n = 0; if (document.visibilityState !== "visible") { plan(); return; } n++; const ok = await goodOnes([...late.values()]); for (const k of [...late.keys()]) if (!missed.has(k)) late.delete(k); plan(); if (ok.length) got(ok); }
  return { add(shots) { for (const x of shots) { const k = x.thumb || x.src; if (missed.has(k)) late.set(k, x); } if (!t) { n = 0; plan(); } }, look: () => look(), end() { late.clear(); plan(); } };
}
