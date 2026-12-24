// The body: one membrane under tension, things pressing from behind, water on it, one lamp. Knows nothing about apps.
import { makeGL } from "./gl.js";
import * as S from "./shaders.js";

export const MATTER = { // every knob of the look; ?k.name=value in the address tries another value
  cell: 3, c2: 0.45, k: 0.005, damp: 0.988, breath: 0.0012, // membrane: grid px, tension, pull back to flat, loss, own breath
  gain: 1.1, fold: 10, reach: 5, micro: 0.75, // relief sharpness, crease height px, crease step px, grain
  film: 0.08, rough: 0.28, key: 2.6, sheen: 0.45, key2: 0.95, glow: 0.9, skin: 0.03, bloom: 0.03, expo: 1, // light
  eyeZ: 2400, lampZ: 150, lampR: 16, ambient: 1,
};
export const FLOATS = 24; // per thing, see THING_VS
// The one tube, upper left, only its end in the picture, and a far dim one on the other side that draws edges. px of the window
export const EMBER = innerWidth < 700 ? 0.62 : 0.36; // what is left of the lamp while the PC is off: dark, never a black picture
export function tube(W, H, S, phone, ex = 0, ey = 0, sway = 0) {
  const sx = ex * 0.12, sy = ey * 0.06;
  return phone ? { a: [(-7 + sway * 0.3) * S, (25 + sway * 0.3) * S], b: [120 * S, -152 * S], fill: [W * 1.5, H * 0.3, W * 1.4, H * 1.1], reach: 128 * S, r: 0.56, power: 0.5, far: 0.5 } // on a phone the lens is the light, not the lamp
    : { a: [W * 0.03 + sx + sway, H * 0.1 + sy], b: [W * 0.2 + sx - sway, H * -0.24 + sy], fill: [W * 1.22, H * 0.05, W * 1.16, H * 1.1], reach: 340 * S };
}
// Sharpness follows the measured pace. sharp(q) sets it. Slow = straight to what should fit, then once more. If the least sharpness brings nothing
// and the pace is that of a 30 Hz screen (a phone that saves power), it was never the picture: back to full.
export function pacer(sharp, q = 1, least = 0.5) {
  let pace = [], skip = 40, from = 0, settled = false; const top = q;
  return (gap) => {
    if (skip > 0) { skip--; return; } pace.push(gap); if (pace.length < 30) return; pace.sort((a, b) => a - b); const p = pace[20]; pace = []; if (settled || p <= 19) return;
    if (q > least) { from ||= p; q = Math.max(least, Math.min(q - 0.08, q * Math.sqrt(14 / p))); sharp(q); skip = 12; return; }
    settled = true; if (p > from * 0.92 && p > 31 && p < 36) sharp((q = top));
  };
}
const ITER = 600; // membrane steps per second

export function createSkin(canvas, opt = {}) {
  const K = { ...MATTER, ...opt.k }, G = makeGL(canvas); if (!G) return null;
  const { gl, program, target, full, use, to, flock } = G, half = !G.f32 || !!opt.half, simFmt = half ? "rgba16f" : "rg32f";
  const T4 = ["a", "b", "c", "d", "e", "f"], P = {
    obst: program("obst", S.OBST, S.THING_VS, T4), sim: program("sim", S.SIM(half)), slope: program("slope", S.SLOPE(half)), deband: program("deband", S.DEBAND), micro: program("micro", S.MICRO), detail: program("detail", S.DETAIL, S.THING_VS, T4),
    pad: program("pad", S.PAD, S.PAD_VS, ["a"]), drop: program("drop", S.DROP, S.DROP_VS, ["a", "b"]), run: program("run", S.RUN, S.RUN_VS, ["a", "b"]), folds: program("folds", S.FOLDS), compose: program("compose", S.COMPOSE), shadow: program("shadow", S.SHADOW), down: program("down", S.DOWN), up: program("up", S.UP), shade: program("shade", S.SHADE), finish: program("finish", S.FINISH) };
  const things = flock(6), words = flock(1), drops = flock(2), runs = flock(2), scars = flock(2); let scarred = 0, ember = 0;
  let rel, relSize = 0, micro, world = [0, 0, 1, 1], A, B, O, F, V = null, W = 1, H = 1, scale = 1, owed = 0;

  async function relief(url, cols, count, size) { // url or the promise of its blob
    const [blob] = await Promise.all([typeof url === "string" ? fetch(url).then((r) => r.blob()) : url, G.built()]); // atlas of 8 bit heights -> smooth half-float layers
    const bmp = await createImageBitmap(blob, { colorSpaceConversion: "none", premultiplyAlpha: "none" });
    const src = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, src); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const layers = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.log2(size) + 1, gl.R16F, size, size, count); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, w, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); return t; };
    const one = layers(), two = layers(), cell = document.createElement("canvas"); cell.width = cell.height = size; const cx = cell.getContext("2d", { willReadFrequently: true });
    const fb = gl.createFramebuffer(), pass = (tex, i, uni) => { gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, tex, 0, i); full(P.deband, { fb, w: size, h: size }, uni); };
    for (let i = 0; i < count; i++) { cx.drawImage(bmp, (i % cols) * size, Math.floor(i / cols) * size, size, size, 0, 0, size, size); gl.bindTexture(gl.TEXTURE_2D, src); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cell); pass(one, i, { a: src, rel: [two], layer: i, first: 1, dir: [1 / size, 0] }); }
    for (let i = 0; i < count; i++) pass(two, i, { a: src, rel: [one], layer: i, first: 0, dir: [0, 1 / size] });
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, two); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.deleteTexture(one); gl.deleteTexture(src); gl.deleteFramebuffer(fb); rel = two; relSize = size; bmp.close?.();
    micro = target(1024, 1024, "rgba16f", { mips: 11, wrap: gl.REPEAT }); full(P.micro, micro, { size: 512 }); micro.mip();
  }
  function setWorld(x, y, w, h, cell = MATTER.cell) { K.k = (opt.k?.k ?? MATTER.k) * (cell / MATTER.cell) ** 2; K.cell = cell; world = [x, y, w, h]; for (const t of [A, B, O, F]) t?.free(); const cw = Math.ceil(w / K.cell), ch = Math.ceil(h / K.cell); world[2] = cw * K.cell; world[3] = ch * K.cell; A = target(cw, ch, simFmt, { linear: false }); B = target(cw, ch, simFmt, { linear: false }); O = target(cw, ch, "rgba16f", { linear: false }); F = target(cw, ch, "rgba16f"); for (const t of [A, B]) { to(t); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } }
  function resize(w, h, dpr, q) { W = w; H = h; scale = dpr * q; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); if (V) for (const k in V) [].concat(V[k]).forEach((t) => t.free?.());
    const f = Math.min(Math.max(scale * 0.8, 0.75), 1.6), fw = Math.round(w * f), fh = Math.round(h * f), sw = Math.round(w * scale), sh = Math.round(h * scale), chain = (cw, ch, n) => Array.from({ length: n }, (_, i) => target(Math.ceil(cw / 2 ** (i + 1)), Math.ceil(ch / 2 ** (i + 1)), "rgba16f"));
    V = { D: target(fw, fh, ["rgba16f", "rgba16f", "rgba8"]), WT: target(fw, fh, "rgba16f"), L0: target(fw / 2, fh / 2, "rgba16f"), L: target(fw / 2, fh / 2, "rgba16f"), G: target(fw, fh, "rgba16f", { mips: 8 }), SH: target(fw / 2, fh / 2, "rgba16f"), E: chain(fw, fh, 6), EU: chain(fw, fh, 6), C: target(sw, sh, "rgba16f"), BL: chain(sw, sh, 6), BU: chain(sw, sh, 6) }; V.f = f; }

  const relU = () => ({ rel: [rel], relSize, cell: K.cell });
  function membrane(t, seconds, fing, settle = 0, fold = [0, 0, 0, 0]) {
    to(O); gl.clearColor(-999, -999, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE); things.draw(P.obst, { frame: world, grow: 1.7, ...relU() }); gl.disable(gl.BLEND);
    owed = Math.min(owed + seconds * ITER, 20); let n = settle || Math.floor(owed); owed = settle ? 0 : owed - n;
    for (; n > 0; n--) { full(P.sim, B, { S: A.tex, O: O.tex, c2: K.c2, k: K.k, damp: settle ? 0.972 : K.damp, time: t, breath: settle ? 0 : K.breath, cell: K.cell, world, fing, fold: [fold[0], fold[1], fold[2], fold[3] * (K.cell / MATTER.cell) ** 2] }); [A, B] = [B, A]; }
    full(P.slope, F, { S: A.tex, cell: K.cell });
  }
  function draw(s) { // s: view [x,y], eye [x,y] offset, lamp {a,b,on}, t
    const view = [s.view[0], s.view[1], W, H], eye = [view[0] + W / 2 + s.eye[0], view[1] + H / 2 + s.eye[1], K.eyeZ], f = V.f, up3 = (p, z) => [eye[0] + (p[0] + view[0] - eye[0]) * (K.eyeZ - z) / K.eyeZ, eye[1] + (p[1] + view[1] - eye[1]) * (K.eyeZ - z) / K.eyeZ, z];
    const lampA = up3(s.lamp.a, K.lampZ * s.size), lampB = up3(s.lamp.b, K.lampZ * s.size), l2 = s.lamp.fill || [W * 1.12, H * 0.15, W * 1.02, H * 1.15];
    to(V.D); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE);
    things.draw(P.detail, { frame: view, grow: 1.4, F: F.tex, world, px: 1 / f, t: s.t, gain: K.gain, ...relU() }); words.draw(P.pad, { frame: view }); to(V.WT); gl.clear(gl.COLOR_BUFFER_BIT); gl.blendEquation(gl.MAX); runs.draw(P.run, { frame: view, t: s.t, fade: 1, ember: 0 }); if (scarred > 0.01) scars.draw(P.run, { frame: view, t: s.t, fade: scarred, ember }); drops.draw(P.drop, { frame: view, t: s.t }); gl.disable(gl.BLEND);
    const reach = K.reach * Math.min(s.size, 1), steps = Math.min(32, Math.round(20 * Math.max(1, s.size))); full(P.folds, V.L0, { F: F.tex, prev: V.E[0].tex, view, world, amp: 0, reach: reach * 0.45, steps, second: 0, size: s.size }); full(P.folds, V.L, { F: F.tex, prev: V.L0.tex, view, world, amp: K.fold, reach, steps, second: 1, size: s.size }); full(P.compose, V.G, { F: F.tex, D: V.D.tex, L: V.L.tex, WT: V.WT.tex, view, world }); V.G.mip();
    full(P.shadow, V.SH, { G: V.G.tex, view, lampA, lampB });
    const chain = (first, dn, up, mix, knee) => { let a = first; dn.forEach((t, i) => { full(P.down, t, { a, knee: i ? 0 : knee }); a = t.tex; }); for (let i = dn.length - 2; i >= 0; i--) { full(P.up, up[i], { a: i === dn.length - 2 ? dn[i + 1].tex : up[i + 1].tex, b: dn[i].tex, mixin: mix }); } };
    chain(V.D.t[1], V.E, V.EU, 0.5, 0);
    full(P.shade, V.C, { G: V.G.tex, WT: V.WT.tex, LF: V.L.tex, fine: s.fine || 1, E: V.D.t[1], M: V.D.t[2], E2: V.EU[1].tex, E4: V.EU[3].tex, SH: V.SH.tex, MI: micro.tex, view, eye, lampA, lampB, lamp2A: up3([l2[0], l2[1]], 130), lamp2B: up3([l2[2], l2[3]], 130), scrA: s.lamp.a, scrB: s.lamp.b, lampR: K.lampR * (s.lamp.r || 1), reach: s.lamp.reach || 420, skin: K.skin, key: K.key * (s.lamp.power ?? 1), key2: K.key2 * (s.lamp.far ?? 1), sheen: K.sheen * (s.lamp.power ?? 1), power: s.lamp.power ?? 1, film: K.film, rough: K.rough, glowAmp: K.glow, micro: K.micro, dbg: K.dbg || 0, on: s.lamp.on });
    chain(V.C.tex, V.BL, V.BU, 0.62, 0.55); full(P.finish, null, { a: V.C.tex, b: V.BU[0].tex, seed: s.still ? 1 : (s.t * 61) % 97, bloom: K.bloom * 6, expo: K.expo });
  }
  return { K, half, gl, relief, setWorld, resize, membrane, draw, things: (a, n) => things.fill(a, n), pads: (a, n) => words.fill(a, n), drops: (a, n) => drops.fill(a, n), runs: (a, n) => runs.fill(a, n), scars: (a, n) => scars.fill(a, n), scar(v, e = 0) { scarred = v; ember = e; }, free() { gl.getExtension("WEBGL_lose_context")?.loseContext(); }, get scale() { return scale; }, warm() { for (const k in P) P[k].ready(); } };
}
