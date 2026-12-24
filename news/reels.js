// The short videos. They lie inside a coat that is shut: he spreads it with two fingers, or pulls one side away, or presses Enter, and the film is there. Up or down = it falls shut and opens on the next one.
// One thing at a time: a short video (the privacy-enhanced player, without sound until he asks), else the story's own picture. Beside it the words. Only the one he sees has a player, and none while it is shut.
// What he has seen, where it goes on, how long one stays, the topics: shared with the PC (/api/reels). The voice belongs to this device.
import { KIND_LABEL, TOPIC, ago, artUrl, setMyWork, view } from "./story.js";
import { PLAYER_ORIGIN, cssUrl, devicePrefs, openIndex, playerSrc, readingMs, speechTimeoutMs, ytCommand } from "./reels-prefs.js";
import { hems, outline, polygon } from "./hems.js";
import { factOf, said } from "./pick.js";
import { story } from "./where.js";

const CACHE = "mkl.reels.cache", SEEN_AFTER = 3000, SLIT = 0.055, FACT = { release: "Release", repo: "Repo" };
export const isClip = (r) => r?.kind === "clip" && /^[A-Za-z0-9_-]{11}$/.test(r.video || "");
/** what lies inside: "film" its own video, "photo" its picture, "logo" the sign of its source, "art" the news' own picture */
export const inside = (r) => (isClip(r) ? "film" : r?.image ? "photo" : r?.logo ? "logo" : "art");

export function createReels(ctx, el) {
  const { D, S, esc, word, source, parts } = ctx, guest = ctx.isGuest, device = devicePrefs(globalThis.localStorage), synth = globalThis.speechSynthesis;
  const read = () => { try { return JSON.parse(localStorage.getItem(CACHE) || "null"); } catch { return null; } }, write = (p) => { try { localStorage.setItem(CACHE, JSON.stringify(p)); } catch { /* full or private */ } };
  let i = -1, id = null, spread = false, wide = false, turning = false, paused = false, sound = false, moved = false, on = false, playing = false, want = SLIT, held = false, unit = 1, skin = null, stage = null, timer = 0, left = 0, since = 0, seenAt = 0, queue = new Set(), flushAt = 0, polls = 0, pollAt = 0, utter = null, speechAt = 0, drawn = "", O = { mid: 0, end: 0 }, wheelAt = 0, first = true, hem = null;
  el.innerHTML = `<h1 class="unseen" tabindex="-1">Short videos</h1><div class="within" aria-hidden="true"><div class="frame"><div class="film"></div></div><canvas class="hemshade" width="90" height="160"></canvas></div><div class="reach"></div><div class="beside" dir="auto"></div><p class="unseen" aria-live="polite"></p>`;
  const within = el.querySelector(".within"), frame = el.querySelector(".frame"), film = el.querySelector(".film"), shade = el.querySelector(".hemshade"), pen = shade.getContext("2d"), spill = Object.assign(document.createElement("div"), { className: "spill" }), beside = el.querySelector(".beside"), live = el.lastElementChild; document.getElementById("world").append(spill); // over the skin: it gives the light on the leather the colour of what lies inside
  const items = () => S.reels?.items || [], settings = () => S.reels?.settings || { auto_advance: true, pace: "normal", resume: true, topics_off: [] }, cur = () => items()[i] || null, titleOf = (r) => (r.kind === "price" && r.metrics?.completion != null ? said(r) : view(r).title || r.title || "");

  // ---- where the opening is. For a video: at its widest where these videos carry their own words (the lower half), and quickly shut below, like a coat held open at the hips. For a picture: broad, open from the upper edge, shut below; never an opening with two ends. "wide" = the whole window
  function geo(mid) {
    const W = innerWidth, H = innerHeight, kind = inside(cur()), more = Math.min(1, Math.max(0, mid - 1)), hips = (cx, from, to, up, dn, w2) => ({ cx: W * cx, cy: (H * (from + to)) / 2, f: (H * (to - from)) / 2, up: H * up, dn: H * dn, w2 }); let g;
    if (ctx.phone()) g = kind === "film" ? hips(.5, .43, .75, .70, .055, W * .492) : kind === "logo" ? hips(.5, 0, .28, .6, .20, W * .33) : hips(.5, 0, .34, .6, .20, W * .485);
    else if (H < 520) g = kind === "film" ? hips(.26, .36, .95, .62, .3, H * .29) : hips(.26, 0, .66, .6, .28, Math.min(W * .22, 220));
    else g = kind === "film" ? hips(.29, .42, .93, .72, .2, Math.min(W * .19, H * .285)) : kind === "logo" ? hips(.29, 0, .46, .7, .34, Math.min(W * .13, H * .23)) : hips(.29, 0, .50, .7, .34, Math.min(W * .225, H * .44));
    if (mid < .6) { // before he spreads it the coat stands open at the collar only: broad at the upper edge of the window, shut long before the words. Never a slit with two ends
      const k = 1 - ajar(mid), half = Math.min(W * .17, 118), collar = { cy: 0, f: 1, up: H, dn: H * (ctx.phone() ? .56 : .72), w2: mid <= SLIT ? half / SLIT : (half + (g.w2 * mid - half) * k) / mid }; for (const n of ["cy", "f", "up", "dn"]) g[n] = collar[n] + (g[n] - collar[n]) * k; g.w2 = collar.w2;
    }
    const to = { cx: W * .5, cy: H * .5, f: H * .5, up: H * 1.7, dn: H * 1.7, w2: W * .62 }; for (const k of Object.keys(g)) g[k] += (to[k] - g[k]) * more; return g;
  }
  /** 1 while only the collar is open .. 0 when he has spread it */
  function ajar(mid) { const t = Math.min(1, Math.max(0, (mid - SLIT) / (.6 - SLIT))); return 1 - t * t * (3 - 2 * t); }
  /** the picture's own place inside: it covers what is seen of the opening, wide it is whole */
  function place(g, mid) {
    const W = innerWidth, H = innerHeight, kind = inside(cur()), k = ajar(mid), a = kind === "film" ? 9 / 16 : kind === "photo" ? 1.6 : 1.5, base = geo(1), more = Math.min(1, Math.max(0, mid - 1)), top = Math.max(0, base.cy - base.f - base.up * .93), low = Math.min(H, base.cy + base.f + base.dn * .93), h = Math.max((low - top) * (kind === "film" ? 1.01 : .8), (base.w2 * 2 + 14) / a), w = h * a, whole = Math.min(W / w, H / h) * (kind === "film" ? 1 : .94), deep = H * (ctx.phone() ? .56 : .72), s = (1 + (whole - 1) * more) * (1 - k) + (kind === "logo" ? 1 : (deep * (kind === "film" ? 1.05 : .84)) / h) * k, cy = (g.cy + ((top + low) / 2 - base.cy) * (1 - more)) * (1 - k) + deep * (kind === "film" ? .5 : .41) * k; // while only the collar is open the picture stands where that shows it
    frame.style.width = `${w.toFixed(1)}px`; frame.style.height = `${h.toFixed(1)}px`; frame.style.transform = `translate(${(g.cx - w / 2).toFixed(1)}px,${(cy - h / 2).toFixed(1)}px) scale(${s.toFixed(4)})`;
  }
  function shape(g, o, u = 1) { // told by the skin each time the hems move; without it the page asks itself
    O = { mid: o.mid, end: o.end }; unit = u; const s = outline(g, o, innerHeight, u); within.style.clipPath = polygon(s); place(g, o.mid); drawHems(s); const W = innerWidth, H = innerHeight, c = shade, kx = c.width / W, ky = c.height / H; pen.clearRect(0, 0, c.width, c.height); if (!s || o.mid > 1.9) return;
    pen.save(); pen.shadowColor = "#000"; pen.shadowBlur = 5; pen.shadowOffsetX = 1.5; pen.shadowOffsetY = 1; pen.fillStyle = "#000"; pen.beginPath(); pen.rect(-40, -40, c.width + 80, c.height + 80); [...s.left, ...[...s.right].reverse()].forEach(([x, y], k) => pen[k ? "lineTo" : "moveTo"](x * kx, y * ky)); pen.closePath(); pen.fill("evenodd"); pen.restore(); // the hems throw their shadow on what lies inside
  }
  /** no skin: the page draws the two hems itself, a turned edge that takes the light and a row of stitches */
  function drawHems(s) {
    if (skin || !s) { hem?.replaceChildren(); return; } hem ||= el.insertBefore(Object.assign(document.createElementNS("http://www.w3.org/2000/svg", "svg"), { ariaHidden: "true" }), el.querySelector(".reach")); hem.setAttribute("class", "hem");
    hem.replaceChildren(...[[s.left, -1], [s.right, 1]].flatMap(([pts, side]) => [["turned", 7], ["edge", 1], ["stitch", 11]].map(([name, off]) => { const p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("class", name); p.setAttribute("d", pts.map(([x, y], k) => `${k ? "L" : "M"}${(x + side * off).toFixed(1)} ${y.toFixed(1)}`).join("")); return p; })));
  }
  const settle = () => { if (skin && stage) { stage.ask(); return; } const o = { mid: want, end: want }; shape(geo(want), o); };
  const aim = (v, hold = false) => { want = v; held = hold; settle(); };
  const lit = () => (cur() ? (spread ? (inside(cur()) === "logo" ? .5 : 1) : .55) : .25);

  // ---- what lies inside
  const web = (u) => (/^https:\/\//i.test(u || "") ? u : "");
  function fill() {
    stopFilm(); const r = cur(), kind = inside(r); film.className = `film ${kind}`; film.textContent = ""; spill.classList.remove("on"); if (!r) return; const src = web(r.image) || web(r.logo) || artUrl(r.art || "default"), pic = new Image(); pic.alt = ""; pic.decoding = "async"; pic.referrerPolicy = "no-referrer"; pic.className = "poster";
    pic.onerror = () => { pic.onerror = null; if (kind === "film") { pic.remove(); return; } film.className = "film art"; pic.src = artUrl(r.art || "default"); }; pic.src = src; film.append(pic); if (kind !== "logo") pic.onload = () => { if (cur()?.id !== r.id) return; const at = geo(1); spill.style.setProperty("--x", `${Math.round(at.cx)}px`); spill.style.setProperty("--y", `${Math.round(at.cy)}px`); spill.style.setProperty("--r", `${Math.round(at.w2 * 2.3)}px`); spill.style.backgroundImage = cssUrl(pic.src); spill.classList.add("on"); };
    const next = items()[i + 1], ahead = next && web(next.image || next.logo); if (ahead) { const p = new Image(); p.referrerPolicy = "no-referrer"; p.src = ahead; }
  }
  const player = () => film.querySelector("iframe"), send = (fn, args = []) => { try { player()?.contentWindow?.postMessage(ytCommand(fn, args), PLAYER_ORIGIN); } catch { /* gone */ } };
  function stopFilm() { film.classList.remove("plays"); player()?.remove(); } // shut or away: no player at all, so nothing plays or loads
  function playFilm() {
    const r = cur(); if (!isClip(r) || player() || !spread || document.hidden) return; const src = playerSrc(r.video, location.origin); if (!src) return; const f = document.createElement("iframe"); f.src = src; f.title = "Video"; f.allow = "autoplay; encrypted-media; picture-in-picture"; f.referrerPolicy = "strict-origin-when-cross-origin"; f.tabIndex = -1;
    f.addEventListener("load", () => { try { f.contentWindow.postMessage(JSON.stringify({ event: "listening", id: r.video }), PLAYER_ORIGIN); } catch { /* gone */ } send("addEventListener", ["onStateChange"]); if (sound) { send("unMute"); send("setVolume", [100]); } if (paused || document.hidden) send("pauseVideo"); }); film.append(f);
  }
  function onPlayer(e) { // it says when it really plays: only then the picture gives way, never a black frame
    if (e.origin !== PLAYER_ORIGIN) return; let m; try { m = typeof e.data === "string" ? JSON.parse(e.data) : e.data; } catch { return; } const state = m?.event === "onStateChange" ? m.info : m?.event === "infoDelivery" ? m.info?.playerState : undefined; if (typeof state !== "number") return;
    const f = player(); if (!f || e.source !== f.contentWindow) return; if (state === 1) film.classList.add("plays");
  }

  // ---- the words beside it
  const kindOf = (r) => { if (r.kind === "clip") return "video"; if (r.kind !== "article") return (FACT[r.kind] || KIND_LABEL[r.kind] || "").toLowerCase(); const t = (r.tags || []).find((x) => TOPIC[x]); return t ? TOPIC[t].label : ""; };
  const from = (r) => (r.kind === "repo" ? "GitHub" : r.kind === "release" && String(r.source_name).includes("/") ? String(r.source_name).split("/")[0] : r.source_name || "");
  function words() {
    const r = cur(), n = items().length, saved = r && D.savedPlain(r.id), clip = isClip(r); let h;
    if (r) { const k = kindOf(r), url = /^https?:\/\//i.test(r.url || "") ? r.url : "", open = !spread && !turning ? `<div class="do start">${word("Open it", { act: "open", cls: "big", label: `Open it: ${titleOf(r)}` })}</div><p class="how">${ctx.phone() ? "Spread it with two fingers, or press." : "Pull it apart, or press Enter."}</p>` : "";
      h = `<p class="from"><b dir="auto">${esc(from(r))}</b>${[r.published ? ago(r.published) : "", k].filter(Boolean).map((x) => `, ${esc(x)}`).join("")}<span class="num of">${i + 1} of ${n}</span></p><h2 dir="auto" class="${titleOf(r).length > 80 ? "long" : ""}">${esc(titleOf(r))}</h2>${r.why ? `<p class="why" dir="auto">${esc(r.why)}</p>` : ""}${r.gist?.length && !ctx.phone() ? `<ul>${r.gist.slice(0, 3).map((p) => `<li dir="auto">${esc(p)}</li>`).join("")}</ul>` : ""}${r.facts?.length ? `<p class="facts">${r.facts.map((x) => { const f = factOf(x); return `${esc(f.label)} <b class="num">${esc(f.now)}</b>${f.was ? `, was <span class="num">${esc(f.was)}</span>` : ""}`; }).join(", ")}</p>` : ""}${open}
        <div class="do start">${clip ? word(sound ? "Sound off" : "Sound on", { act: "sound", cls: sound ? "here" : "" }) : word(utter ? "Be quiet" : "Listen", { act: "listen", cls: utter ? "here" : "" })}${spread ? word(paused ? "Go on" : "Hold", { act: "rest", cls: paused ? "here" : "" }) : ""}${word("Next", { act: "next" })}${guest() ? "" : word(saved ? "Saved" : "Save it", { act: "save", cls: saved ? "here" : "", off: source.BACKUP ? source.REASON.save : "" })}${spread && ctx.phone() ? "" : word("Ask Claude", { href: story(r.id, "ask") })}${ctx.phone() ? word("More", { href: story(r.id), act: "there", label: "The whole story" }) : `${clip && url ? word("Watch it there", { href: url, out: true, act: "there" }) : word("The whole story", { href: story(r.id), act: "there" })}${url ? word("Copy the link", { act: "link" }) : ""}`}</div><p class="state">${paused && spread ? "It holds." : utter ? "Reading it to you." : ""}</p>`; }
    else if (!S.reels) h = `<h2>${S.offline ? "Not here now" : "One moment"}</h2><p class="why">${S.offline ? (guest() ? "No connection. They stay on this device once they have come." : "Your PC is not answering. They stay on this device once they have come.") : "The videos are on their way."}</p>`;
    else if (!n) h = `<h2>Nothing to watch</h2><p class="why">${esc(guest() ? "New ones come through the day." : S.reels.news === false ? (source.BACKUP ? "The last copy from your PC had none." : "The news is not running on your PC.") : (settings().topics_off || []).length ? "Nothing in the topics you have on." : "New ones come every half hour.")}</p><div class="do start">${word("Look for news", { act: "refresh", off: source.BACKUP && !guest() ? source.REASON.news || "It waits for your PC" : "" })}${word("The ten", { href: "#/ten" })}${guest() ? "" : word("Settings", { href: "#/settings" })}</div>`;
    else h = `<h2>That was all</h2><p class="why">Every video and every story, for now. New ones come through the day.</p><div class="do start">${word("Start over", { act: "restart" })}${word("The ten", { href: "#/ten" })}${guest() ? "" : word("Choose the topics", { href: "#/settings" })}</div>`;
    spill.classList.toggle("shut", !spread); if (h === drawn) return; drawn = h; const f = beside.contains(document.activeElement) ? document.activeElement.dataset.do : ""; beside.innerHTML = h; if (f) beside.querySelector(`[data-do="${f}"]`)?.focus({ preventScroll: true });
  }

  // ---- one after the other
  const start = () => openIndex({ items: items(), seen: S.reels?.seen || [], resume: settings().resume, activeId: id, moved });
  function become(n) { i = Math.max(0, Math.min(items().length, n)); id = cur()?.id || null; paused = false; fill(); el.classList.toggle("film", isClip(cur())); el.classList.toggle("none", !cur()); }
  async function go(n) { // it falls shut, opens on the other one
    n = Math.max(0, Math.min(items().length, n)); if (n === i || turning) return; hush(); hold(); clearTimeout(seenAt); const was = spread; turning = true; el.classList.add("turning"); stopFilm(); const all = wide; if (was && !ctx.less()) { aim(0); await new Promise((r) => setTimeout(r, skin ? 330 : 0)); } become(n); turning = false; el.classList.remove("turning"); spread = was && !!cur(); mark(); words(); tell(); if (spread) whole(all); else { if (all) whole(false); aim(cur() ? SLIT : 0); } watch();
  }
  const step = (by) => { moved = true; const to = (i < 0 ? 0 : i) + by; if (to < 0) { ctx.say("This is the first one."); return; } go(to); };
  function tell() { const r = cur(); live.textContent = r ? `${i + 1} of ${items().length}: ${titleOf(r)}` : "That was all"; }
  function open() { if (!cur() || turning) return; spread = true; mark(); navigator.vibrate?.(8); aim(1); words(); watch(); }
  function shut() { spread = false; wide = false; el.classList.remove("wide"); mark(); html(false); stopFilm(); hush(); hold(); aim(cur() ? SLIT : 0); words(); watch(); }
  function whole(to) { wide = to; el.classList.toggle("wide", to); html(to); aim(to ? 2 : 1); }
  const mark = () => { el.classList.toggle("spread", spread); document.documentElement.classList.toggle("opened", spread && on); }; // open: on a phone the words need the room of "Find"
  const html = (v) => document.documentElement.classList.toggle("whole", v);
  /** his words are on screen, whether the coat is open or shut: they count as seen after a moment, and it goes on after its reading time. A film moves on only when it plays */
  function watch() { const r = cur(); if (!r || !on) return; if (spread) playFilm(); clearTimeout(seenAt); seenAt = setTimeout(() => { if (id === r.id) seen(r.id); }, SEEN_AFTER); left = readingMs(r, settings().pace); run(); if (spread && device.get().readAloud && !isClip(r)) speak(r, true); }
  /** it goes on by itself after its own time; never while he holds it, listens, or is away */
  function run() { clearTimeout(timer); timer = 0; if (!settings().auto_advance || paused || utter || !cur() || !spread && isClip(cur()) || document.hidden || !on || ctx.busy() || beside.querySelector(":focus-visible")) return; since = performance.now(); timer = setTimeout(() => step(1), left); }
  function hold() { if (!timer) return; clearTimeout(timer); timer = 0; left = Math.max(800, left - (performance.now() - since)); }
  function pause(to = !paused) { if (!cur() || !spread) return; paused = to; if (paused) { hold(); if (utter) synth.pause(); send("pauseVideo"); } else { if (utter) synth.resume(); send("playVideo"); run(); } words(); }

  // ---- reading aloud
  function speak(r, alone = false) {
    if (!synth || typeof SpeechSynthesisUtterance === "undefined") { if (!alone) ctx.say("This browser cannot read aloud."); return; } synth.cancel(); const u = new SpeechSynthesisUtterance([titleOf(r), r.why || "", ...(r.gist || [])].filter(Boolean).join(". ").replace(/\.\./g, ".")), v = (synth.getVoices?.() || []).find((x) => x.voiceURI === device.get().voice); if (v) { u.voice = v; u.lang = v.lang; }
    const done = (ok) => { if (utter !== u) return; clearTimeout(speechAt); utter = null; words(); if (ok && settings().auto_advance && !paused && on && spread) { left = 900; run(); } else run(); }; u.onend = () => done(true); u.onerror = () => done(false); clearTimeout(speechAt); speechAt = setTimeout(() => { if (utter === u) { try { synth.cancel(); } catch { /* none */ } done(false); } }, speechTimeoutMs(r, settings().pace)); // some never say that they ended
    utter = u; hold(); words(); synth.speak(u); if (!alone) seen(r.id);
  }
  function hush() { clearTimeout(speechAt); if (!utter) return; utter = null; try { synth.cancel(); } catch { /* none */ } words(); }

  // ---- what he has seen, shared with his other devices
  function seen(x) { if (!x || !S.reels || (S.reels.seen || []).includes(x)) return; S.reels.seen = [...(S.reels.seen || []), x]; queue.add(x); clearTimeout(flushAt); flushAt = setTimeout(flush, 1200); }
  function flush() { clearTimeout(flushAt); if (!queue.size) return; const ids = [...queue]; queue.clear(); D.api("/api/reels/seen", { method: "POST", keepalive: true, body: JSON.stringify({ ids }) }).catch(() => {}); write(S.reels); }
  async function load() {
    let p; try { p = await D.api("/api/reels"); } catch { if (!S.reels) { S.offline = true; words(); } return; } const before = items().map((r) => r.id).join(); setMyWork(p.my_work); S.reels = p; D.index(); write(p); if (!on) return;
    const now = p.items.map((r) => r.id).join(); if (before !== now || i < 0) { const at = p.items.findIndex((r) => r.id === id); if (at >= 0 && (moved || spread)) { i = at; words(); } else if (!turning) { become(start()); words(); tell(); aim(cur() ? (spread ? 1 : SLIT) : 0); watch(); } } else { if (!moved && !spread && !(S.reels.seen || []).includes(id)) { const at = start(); if (at !== i) { become(at); tell(); settle(); watch(); } } words(); }
    clearTimeout(pollAt); if (p.lines?.pending && polls < 12) { polls++; pollAt = setTimeout(load, 20000); } // the lines are still being written
  }

  // ---- the hand: two fingers spread it (further = the whole window), one pulls a side away; up or down = the next; a press opens it, one more shows the whole video, one more goes back; a finger that rests on it holds it as long as it lies there
  const hands = new Map(); let grip = null; const spanOf = () => { const [a, b] = [...hands.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  const inIt = (e) => { const [l, r] = hems(e.clientY, geo(O.mid), O, unit); return e.clientX > l && e.clientX < r; };
  const mine = (e) => !e.target.closest("a, button, input, summary, [data-own]");
  el.addEventListener("pointerdown", (e) => { if (e.button || !mine(e) || !cur()) return; hands.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { el.setPointerCapture(e.pointerId); } catch { /* gone */ } const now = want; if (hands.size === 1) grip = { x: e.clientX, y: e.clientY, t: e.timeStamp, way: "", from: now, far: 0, wait: setTimeout(() => { if (grip && !grip.way && hands.size === 1 && spread && !paused) { grip.rest = true; pause(true); } }, 380) }; else if (hands.size === 2) { grip = { ...grip, way: "spread", from: now, span: spanOf(), far: 99 }; hold(); } });
  el.addEventListener("pointermove", (e) => {
    const p = hands.get(e.pointerId); if (!p || !grip || turning) return; p.x = e.clientX; p.y = e.clientY; const w = geo(1).w2; if (grip.way === "spread") { if (hands.size > 1) aim(Math.max(0, Math.min(2.05, grip.from + (spanOf() - grip.span) / (w * 1.5))), true); return; }
    const dx = e.clientX - grip.x, dy = e.clientY - grip.y; grip.far = Math.max(grip.far, Math.hypot(dx, dy)); if (!grip.way && grip.far > 12) { grip.way = Math.abs(dy) > Math.abs(dx) * 1.15 ? "turn" : "pull"; grip.side = Math.sign(grip.x - geo(want).cx) || 1; hold(); } if (grip.way === "pull") aim(Math.max(0, Math.min(2.05, grip.from + (dx * grip.side) / w)), true); else if (grip.way === "turn") aim(Math.max(.02, grip.from * (1 - Math.min(.8, Math.abs(dy) / 420))), true);
  });
  const end = (e) => {
    if (!hands.delete(e.pointerId) || !grip) return; if (hands.size) return; const q = grip; grip = null; held = false; clearTimeout(q.wait); if (q.rest) { pause(false); if (!q.way) return; } if (e.type === "pointercancel") { aim(spread ? (wide ? 2 : 1) : SLIT); run(); return; } if (!q.way) { if (!spread) open(); else if (wide || inIt(e)) { whole(!wide); run(); } return; }
    if (q.way === "turn") { const dy = e.clientY - q.y, fast = Math.abs(dy) / Math.max(1, e.timeStamp - q.t) > .45; if (Math.abs(dy) > 90 || (fast && Math.abs(dy) > 36)) { step(dy < 0 ? 1 : -1); if (!turning) aim(spread ? (wide ? 2 : 1) : SLIT); } else { aim(spread ? (wide ? 2 : 1) : SLIT); run(); } return; }
    if (want > 1.32) { if (!spread) open(); whole(true); run(); } else if (want > .34 && !(spread && want < .62)) { if (!spread) open(); else { whole(false); run(); } } else shut();
  };
  el.addEventListener("pointerup", end); el.addEventListener("pointercancel", end);
  el.addEventListener("wheel", (e) => { if (e.ctrlKey) { e.preventDefault(); if (!cur()) return; const to = Math.max(0, Math.min(2, want - e.deltaY * .012)); aim(to); clearTimeout(wheelAt.t); wheelAt = { t: setTimeout(() => { if (want > 1.32) { if (!spread) open(); whole(true); } else if (want > .34) { if (!spread) open(); else whole(false); } else shut(); }, 160), at: 0 }; return; } e.preventDefault(); if (Math.abs(e.deltaY) < 8 || performance.now() - (wheelAt.at || 0) < 620) return; wheelAt = { at: performance.now() }; step(e.deltaY > 0 ? 1 : -1); }, { passive: false }); // two fingers on a touchpad come as a wheel with ctrl

  let pressed = 0;
  async function save() { if (Date.now() - pressed < 600) return; pressed = Date.now(); const r = cur(), had = D.savedPlain(r.id); try { if (had) { await D.post("/api/news/unsave", { key: had.key }); ctx.say("It is no longer saved."); } else { await D.post("/api/news/save", { item: { id: r.id, title: r.title, url: r.url, source_name: r.source_name, published: r.published, summary: r.summary || "", kind: r.kind }, mode: "help", idea: "" }); ctx.say("Saved, for later and for Claude."); } await D.loadSaved(); } catch (e) { ctx.say(e.message); } words(); }
  parts.on(el, {
    open, rest: () => pause(), next: () => step(1), there: () => { const r = cur(); if (r) seen(r.id); pause(true); }, sound() { sound = !sound; if (sound) { send("unMute"); send("setVolume", [100]); send("playVideo"); if (paused) pause(false); if (!spread) open(); } else send("mute"); words(); },
    listen() { const r = cur(); if (!r) return; if (utter) { hush(); run(); } else { if (!spread) open(); clearTimeout(timer); timer = 0; speak(r); } }, save(n) { if (n.getAttribute("aria-disabled")) { ctx.say(source.REASON.save); return; } save(); }, link() { const r = cur(); ctx.copy(r.url, "The link is copied."); seen(r.id); },
    async restart() { try { await D.post("/api/reels/reset"); } catch (e) { ctx.say(e.message); return; } S.reels.seen = []; write(S.reels); id = null; moved = true; await go(0); if (!spread) open(); }, async refresh(n) { if (n.getAttribute("aria-disabled")) return; await ctx.refresh(); setTimeout(() => { if (on) load(); }, 15000); },
  });
  beside.addEventListener("focusin", () => { if (beside.querySelector(":focus-visible")) hold(); }); beside.addEventListener("focusout", () => setTimeout(() => { if (on && !timer) run(); }, 0));
  document.addEventListener("visibilitychange", () => { if (!on) return; if (document.hidden) { hold(); flush(); send("pauseVideo"); } else if (!paused) { if (spread) playFilm(); send("playVideo"); run(); } });
  let again = 0; addEventListener("resize", () => { cancelAnimationFrame(again); again = requestAnimationFrame(() => { if (on) { drawn = ""; words(); settle(); if (!skin) return; shape(geo(O.mid), O); } }); });

  const room = { now: () => ({ want, held, lit: lit() }), geo, shape };
  if (!S.reels) { S.reels = guest() ? null : read(); setMyWork(S.reels?.my_work); }
  return { el, async matter(st) { const [{ mount }, { default: act }] = await Promise.all([import("../matter/host.js"), import("../matter/coat.js")]), a = act(room), m = await mount(st, a, { room }); stage = st; skin = m && a; el.classList.toggle("alive", !!m); settle(); return m; },
    enter() { on = true; if (first) { first = false; polls = 0; } window.addEventListener("message", onPlayer); if (!S.reels && !guest()) S.reels = read(); if (i < 0 || !cur() || cur().id !== id) { if (S.reels) become(start()); } drawn = ""; words(); aim(cur() ? (spread ? 1 : SLIT) : 0); mark(); watch(); load(); },
    leave() { on = false; window.removeEventListener("message", onPlayer); hush(); clearTimeout(timer); timer = 0; clearTimeout(seenAt); clearTimeout(pollAt); stopFilm(); flush(); html(false); document.documentElement.classList.remove("opened"); if (wide) { wide = false; el.classList.remove("wide"); want = 1; } moved = false; },
    update(what) { if (["saved", "status", "feed", "all"].includes(what)) words(); if (what === "fresh") load(); },
    key(e) { if (!cur() && !["ArrowUp", "k", "Home", "Escape"].includes(e.key)) return false; const off = !e.target.closest?.("a, button"); if (["ArrowDown", "PageDown", "j"].includes(e.key)) step(1); else if (["ArrowUp", "PageUp", "k"].includes(e.key)) step(-1); else if (e.key === "Home") { moved = true; go(0); } else if (e.key === "End") { moved = true; go(items().length); } else if (e.key === "Enter" && off) { if (!spread) open(); else whole(!wide); } else if ((e.key === " " && off) || e.key === "p") { if (!spread) open(); else pause(); } else if (e.key === "l") el.querySelector('[data-do="listen"]')?.click(); else if (e.key === "m") el.querySelector('[data-do="sound"]')?.click(); else if (e.key === "Escape" && wide) whole(false); else if (e.key === "Escape" && spread) shut(); else return false; return true; } };
}
