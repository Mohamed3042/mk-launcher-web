// Sets a headline in large open letters, all of one size, few in a line: he reads it in one look. As many lines as make the letters largest; a narrow cut of the type only when a long headline needs it,
// because its holes close. The page shows these letters itself (no skin, less motion, a screen reader); the skin is pressed by the same ones.
export const WIDTHS = [56, 64, 72, 80, 88, 96, 104, 114], WEIGHT = 560, AIR = 0.055; // of the letter: how wide, in per cent, how heavy, the air after each one
export const CAP = 0.675, GAP = 0.25; // how tall a capital is; the air between two lines (both in letter sizes)

/** measure(line, width) = how wide the line is at letter size 1. Gives { lines, em: [size of each line], k: width, tall, mean } */
export function block(text, W, H, measure, gap = GAP) {
  const words = text.split(/\s+/).filter(Boolean); let best = null;
  for (let n = 1; n <= Math.min(words.length, 11); n++) {
    const lines = even(words, n), broad = Object.fromEntries(WIDTHS.map((k) => [k, lines.map((l) => measure(l, k))]));
    for (const k of WIDTHS) { const mean = Math.min(H * 0.42, H / (n * CAP + (n - 1) * gap), ...broad[k].map((w) => W / Math.max(w, 1e-6))), em = lines.map(() => mean), tall = mean * (n * CAP + (n - 1) * gap);
      const score = mean * (1 - Math.max(0, 92 - k) * 0.0085 - Math.max(0, k - 100) * 0.004); if (!best || score > best.score) best = { score, lines, em, k, tall, mean }; }
  }
  if (best) return best; // else: nothing fits, not even narrow: small and whole is better than cut
  const lines = even(words, Math.min(words.length, 11)), k = WIDTHS[0], em = lines.map((l) => W / Math.max(measure(l, k), 1e-6)), full = em.reduce((a, e) => a + e * CAP, 0) + gap * (lines.length - 1) * (em.reduce((a, b) => a + b, 0) / lines.length), f = Math.min(1, H / full);
  return { lines, em: em.map((e) => e * f), k, tall: full * f, mean: (em.reduce((a, b) => a + b, 0) / lines.length) * f };
}
/** the most even way to break the words into n lines */
function even(words, n) {
  const len = words.map((w) => [...w].length + 1), memo = new Map();
  const cut = (i, k) => { if (k === 1) return { most: sum(i, words.length), least: sum(i, words.length), lines: [words.slice(i).join(" ")] }; const key = i * 100 + k; if (memo.has(key)) return memo.get(key); let top = null;
    for (let j = i + 1; j <= words.length - k + 1; j++) { const s = sum(i, j), r = cut(j, k - 1), most = Math.max(s, r.most), least = Math.min(s, r.least); if (!top || most / least < top.most / top.least) top = { most, least, lines: [words.slice(i, j).join(" "), ...r.lines] }; } memo.set(key, top); return top; };
  const sum = (a, b) => { let t = 0; for (let i = a; i < b; i++) t += len[i]; return t; };
  return cut(0, n).lines;
}
/** letters that join (Arabic, Devanagari) go as whole words, all others one by one: [{ t, from, to, word }] */
export function pieces(line) {
  const joined = /[\u0590-\u08ff\u0900-\u0dff\ufb1d-\ufdff\ufe70-\ufeff]/.test(line), out = []; let word = 0;
  for (const m of line.matchAll(joined ? /\S+/gu : /\S/gu)) { word = line.slice(0, m.index).split(/\s+/).filter(Boolean).length - (m.index && !/\s/.test(line[m.index - 1]) ? 1 : 0); out.push({ t: m[0], from: m.index, to: m.index + m[0].length, word }); }
  return out;
}
/** capitals, letter for letter (a letter that would become two stays as it is, so that places in the text do not move) */
export const capital = (c) => { const u = c.toLocaleUpperCase("en"); return u.length === c.length ? u : c; };
