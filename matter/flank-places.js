// Which plate of the flank is which project, without a page, so Node can test it. One place further down a column is the next one, one column to the left is ten further.
// A place is [column, row]. The columns are staggered by half a row. The same project has many names for its place ([0, 12] = [1, 2]); near the finger only one of them is ever in the picture.
export const TEN = 10;
/** from so many on the hide closes to a ring: above the first lies the last. With fewer the same one would be seen twice, so beyond the ends the plates sleep: dark, closed, nobody's */
export const RING = 60;
/** the project at a place, or -1 where a plate sleeps */
export const which = (a, b, count) => { const i = a * TEN + b; return count >= RING ? ((i % count) + count) % count : i >= 0 && i < count ? i : -1; };
/** how far down a column a row lies, in rows */
export const row = (a, b) => b + (a & 1) * 0.5;
/** where the finger's place goes when project i is chosen: from [a, b] the shortest way over the hide */
export function step([a, b], i, count = 0) {
  const at = a * TEN + b, ways = count >= RING ? [-1, 0, 1].map((k) => i + (Math.round((at - i) / count) + k) * count - at) : [i - at];
  return ways.map((by) => [Math.round(by / TEN), by]).map(([side, by]) => [a + side, b + by - side * TEN, Math.hypot(side, by - side * TEN)]).sort((x, y) => x[2] - y[2])[0].slice(0, 2);
}
/** every place in sight round the middle of the picture (column and row may be broken numbers while it slides): [[a, b, i]], i = -1 where one sleeps */
export function inSight([a, b], count, { left = 5, right = 3, up = 6, down = 5 } = {}) {
  const out = []; for (let x = Math.ceil(a - right); x <= a + left; x++) for (let y = Math.ceil(b - up - 0.5); y <= b + down; y++) out.push([x, y, which(x, y, count)]); return out;
}
/** heat of a plate: what was done there in 30 days. nothing 0, one 0.1, ten 0.3, a hundred 0.6, a thousand 0.9 */
export const heat = (work) => (work > 0 ? Math.min(1, Math.log10(1 + work) / 3.3) : 0);
