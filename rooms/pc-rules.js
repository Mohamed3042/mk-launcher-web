// What the PC room decides without a page, so Node can test it: where the pockets of the coat lie, whose they are, how a file can be shown.
import { ms, count } from "../body/words.js";

// The coat is one picture (art/coat-*.webp); here stands where its pockets are, in its own points. box: what is pressed and lit. at: the middle of the name and how wide it may get. mouth: the edge the thing comes out of
const COAT = {
  pc: { w: 1720, h: 960, pockets: [
    { box: [300, 205, 535, 545], at: [415, 512, 200], mouth: 290 }, { box: [540, 480, 795, 855], at: [665, 725, 220], mouth: 606 }, { box: [900, 45, 1170, 400], at: [1030, 292, 215], mouth: 168 }, { box: [805, 565, 1050, 885], at: [930, 785, 205], mouth: 690 },
    { box: [1055, 520, 1195, 915], at: [1117, 775, 122], mouth: 632 }, { box: [5, 480, 250, 850], at: [122, 728, 200], mouth: 620 }, { box: [1240, 210, 1430, 440], at: [1352, 388, 150], mouth: 305 }, { box: [255, 630, 530, 905], at: [300, 872, 190], mouth: 850 },
    { box: [1230, 425, 1630, 955], at: [1455, 862, 330], mouth: 640 }] },
  phone: { w: 900, h: 1612, pockets: [
    { box: [225, 275, 430, 505], at: [330, 482, 190], mouth: 312 }, { box: [185, 565, 395, 880], at: [288, 765, 190], mouth: 662 }, { box: [470, 305, 665, 580], at: [560, 512, 180], mouth: 412 }, { box: [470, 812, 670, 1065], at: [570, 985, 180], mouth: 895 },
    { box: [105, 950, 287, 1270], at: [200, 1122, 150], mouth: 1040 }, { box: [289, 950, 432, 1280], at: [364, 1212, 142], mouth: 1055 }, { box: [505, 640, 735, 784], at: [664, 742, 130], mouth: 650 }, { box: [686, 785, 835, 1120], at: [760, 1085, 150], mouth: 1040 },
    { box: [420, 1115, 740, 1500], at: [580, 1418, 280], mouth: 1280 }] },
};
export const tall = (aspect) => aspect < 0.85;
/** how the picture hangs in the window: y up, the window is 1 high, 0 in the middle: { x: left, y: top, w, h }. A narrow window makes it smaller and at most an eighth longer */
export function hang(aspect) {
  if (tall(aspect)) { const w = Math.min(0.575, aspect * 1.07), h = Math.min(1.03, (w / 0.5583) * 1.12); return { x: -w / 2, y: 0.405 + 0.177 * h, w, h }; }
  const w = Math.min(1.729, aspect), h = Math.min(0.965, (w / 1.7917) * 1.12); return { x: -w / 2, y: Math.min(0.5, h * 0.5 + 0.045), w, h };
}
/** where the pockets lie: [x, y, half width, half height, x and y of the name, how wide it may be, the mouth]. Eight for folders, the last is the deep one for the programs */
export function layout(aspect) {
  const c = COAT[tall(aspect) ? "phone" : "pc"], f = hang(aspect), X = (x) => f.x + (x / c.w) * f.w, Y = (y) => f.y - (y / c.h) * f.h;
  return c.pockets.map(({ box: [a, b, d, e], at, mouth }) => [X((a + d) / 2), Y((b + e) / 2), ((d - a) / 2 / c.w) * f.w, ((e - b) / 2 / c.h) * f.h, X(at[0]), Y(at[1]), (at[2] / c.w) * f.w, Y(mouth)]);
}
/** the wall fits between the line above it and the words at the foot: head and foot = the parts of the window they take (0..1). It is looked at from further away then: { z: how far (1 = as it is), y: where the eye is } */
export function fit(aspect, head = 0, foot = 0) {
  const [top, end] = aspect < 0.85 ? [0.095, 0.895] : [0.10, 0.865], from = Math.max(top, head), to = Math.min(end, 1 - foot); if (from === top && to === end) return { z: 1, y: 0 };
  const s = Math.max(0.4, to - from) / (end - top); return { z: 1 / s, y: 0.5 - top - (0.5 - from) / s };
}
export const DEEP = 8;
// 0 keys, 1 a book, 2 a parcel, 3 a reel, 4 a wrench, 5 a cable, 6 a watch, 7 rolled drawings
const THINGS = [[/desk/, 0], [/doc|paper/, 1], [/down/, 2], [/vid|film|movie|cinema/, 3], [/pic|photo|image|draw|design/, 7], [/code|src|source|dev|work/, 4], [/code|src|source|dev|work/, 5]];
/** which pocket is whose: by what the folder is and what lies in the pocket, each one once. The others stay shut */
export function lots(roots) {
  const used = new Set(), out = roots.map((r) => { const hit = THINGS.find(([re, c]) => !used.has(c) && re.test(`${r.id} ${r.name}`.toLowerCase())); if (hit) used.add(hit[1]); return hit ? hit[1] : -1; });
  return out.map((c) => { if (c >= 0) return c; const free = [1, 2, 0, 3, 5, 6, 4, 7].find((x) => !used.has(x)) ?? 7; used.add(free); return free; });
}

const KINDS = { image: ["png", "jpg", "jpeg", "gif", "webp", "avif", "bmp", "ico"], video: ["mp4", "webm", "mov", "m4v", "mkv"], audio: ["mp3", "wav", "m4a", "ogg", "flac", "aac", "opus"], pdf: ["pdf"], text: ["txt", "md", "json", "csv", "log", "py", "js", "mjs", "ts", "tsx", "jsx", "css", "yml", "yaml", "toml", "ini", "ps1", "bat", "cmd", "sh", "xml", "srt", "vtt", "sql", "rs", "go", "c", "h", "cpp", "java", "kt", "swift", "glsl"] };
export const endOf = (name) => (/\.([^.]+)$/.exec(String(name).toLowerCase()) || [])[1] || "";
/** how it can be shown here: image, video, audio, pdf, text, or "" (then it can only be taken or opened on the PC). A page (html, svg) is never shown: it could run something */
export const kindOf = (name) => Object.keys(KINDS).find((k) => KINDS[k].includes(endOf(name))) || "";
/** folders first, then the newest */
export const sorted = (entries) => [...(entries || [])].sort((a, b) => (b.dir ? 1 : 0) - (a.dir ? 1 : 0) || ms(b.mtime) - ms(a.mtime) || a.name.localeCompare(b.name, "en", { numeric: true }));
/** the address of a folder or file: the parts of the path under its root */
export const steps = (path) => String(path || "").split(/[\\/]+/).filter(Boolean);
export const inside = (d) => { const e = d?.entries || [], dirs = e.filter((x) => x.dir).length, files = e.length - dirs; return !e.length ? "Empty." : [dirs ? count(dirs, "folder") : "", files ? count(files, "file") : ""].filter(Boolean).join(", ") + (d.truncated ? ". Only the newest are here." : "."); };
/** the apps of the PC in the deep pocket: what fell first, then what runs, then what can be woken, then the rest */
export function machines(apps, status, changes, now = Date.now()) {
  const last = new Map(); for (const c of [...(changes || [])].sort((a, b) => ms(a.t) - ms(b.t))) last.set(c.app, c);
  return (apps || []).filter((a) => a.type === "app").map((a) => { const st = status[a.id]?.state || "", c = last.get(a.id), fell = st === "down" && c?.state === "down" && c.by !== "you" && now - ms(c.t) < 86400e3 ? ms(c.t) : 0; return { app: a, state: st, fell }; }).sort((a, b) => !!b.fell - !!a.fell || rank(b) - rank(a) || a.app.name.localeCompare(b.app.name));
}
const rank = (m) => ({ up: 3, starting: 2, down: 1 }[m.state] || 0);
