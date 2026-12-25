// One thing. On the skin: the object itself close up, its name, what it is doing, one press, the rarer words; under it its vein (health), a slit through which its
// screen is seen, one line of what changed. As a list: the same and everything else, each time it was away, before and after, all lines, releases.
import { THING, thingsOf } from "../body/things.js";
import { ago, ms, date, clock, long, repoWords } from "../body/words.js";
import { RANGES, healthWords, healthAt, veinOf, quick } from "../body/health.js";
import { drawVein } from "../body/vein.js";
import { drawSlit } from "../body/slit.js";
import { repoOfApp, lineOf } from "../body/store.js";
import { momentsOf, pairOf } from "../sheets-rules.js";
import { goodOnes, dark, later } from "../body/pictures.js";
import { needsPc } from "../backup-rules.js";
import { CUT } from "../body/act.js";

const MATTER = { up: "up", waking: "starting", fallen: "fallen", sleep: "down" }; // THING's words -> what the skin does

export default { still: "skin", async matter(stage, room) { const { mountThing } = await import("../matter/thing.js"); return room.mount(stage, mountThing); }, open(ctx) {
  const { el, store, s, act, parts, go } = ctx, { word, choice, says } = parts, esc = ctx.words.esc; let id = "", asked = "", range = ctx.device.get("vein", "7d"), size = "", pair = null, shots = null, failed = "", seen = {}, turn = 0, listed = false, side = "after", skin = null, stage = null; const health = new Map();
  el.innerHTML = `<div class="scroll thing" data-scroll><div class="screen"><header></header><section class="vein"></section></div><section class="slit"></section><section class="peel"></section><section class="told-by"></section></div>`;
  const scroll = el.firstChild, [head, peel, slit, vein, log] = ["header", ".peel", ".slit", ".vein", ".told-by"].map((q) => scroll.querySelector(q)), app = () => s.byId[id], put = (node, key, html) => { if (seen[key] === html) return false; seen[key] = html; node.innerHTML = html; return true; };
  const away = () => { const a = app(); return !!a && (ctx.backup ? needsPc(a) : s.online === false && a.type === "app"); };

  const span = (t) => { const x = t ? ago(t) : ""; return !x || x === "just now" ? "" : x.endsWith(" ago") ? ` for ${x.slice(0, -4)}` : ` since ${x.replace(/^on /, "")}`; }; // "Running for 5 min", "Running since yesterday", "Running since 3 Dec"
  function sentence(a, t, st) {
    const m = s.status[a.id]?.ms; if (away()) return ctx.backup ? "It runs on your PC." : "Your PC is not answering."; if (a.type === "page") return "A page. It is always there."; if (st === "waking") return "Starting."; if (s.status[a.id]?.state === "unreachable") return CUT;
    if (st === "up") return `${t.site ? "It answers" : "Running"}${span(t.since)}.${m > 2000 ? ` Slow: it took ${quick(m).replace(" ", "\u00a0")} to answer.` : ""}`; if (st === "fallen") return `It fell by itself ${ago(t.since)}.`;
    if (st === "sleep") return t.site ? `It does not answer${t.code ? ` (${t.code})` : ""}.` : `Asleep${span(t.since)}.`; return "Not checked yet.";
  }
  function top() {
    const a = app(); if (!a) { put(head, "head", store.missing("apps") ? `<h1 tabindex="-1">&nbsp;</h1>${says(store.missing("apps"))}` : `<h1 tabindex="-1">Gone</h1><p>This is not one of your things any more.</p>${word("Home", { href: "#/home", cls: "big" })}`); return; }
    const t = thingsOf(s, ctx).find((x) => x.id === id), st = THING(t), off = away(), kept = t.pin != null, inside = act.mode(a) === "inside", live = !ctx.backup && s.online !== false, small = [], main = off ? "" : st === "waking" ? word("Starting", { cls: "big", off: "It is on its way" }) : !t.site && t.state === "down" ? (t.start ? word(st === "fallen" ? "Start again" : "Start", { act: "wake", cls: "big" }) : "") : word("Open", { act: "open", cls: "big", href: a.url });
    if (!off && !inside && a.open === "inside" && t.state !== "down") small.push(word("Open inside", { act: "inside" })); if (!off && inside && t.state !== "down") small.push(word("New tab", { act: "outside", href: a.url, out: true }));
    for (const w of a.alt || []) small.push(word(`Open ${w.label}`, { href: w.url, out: true })); if (a.repo) small.push(word("Code", { href: a.repo, out: true }));
    if (live) { small.push(word(kept ? "Unpin" : "Pin", { act: "keep" })); if (kept && t.pin > 0) small.push(word("Put first", { act: "first" })); if (st === "fallen" || (t.state === "down" && !t.site && t.by !== "you" && t.since && Date.now() / 1000 - t.since < 86400)) small.push(word("It was me, not a crash", { act: "me" })); if (t.state === "down") small.push(word("Check again", { act: "look" })); small.push(word("Take a picture", { act: "picture" })); }
    small.push(word("Copy the link", { act: "copy" })); el.dataset.state = st;
    put(head, "head", `<h1 tabindex="-1" dir="auto" style="--n:${Math.max(...a.name.split(/\s+/).map((x) => x.length), a.name.length > 22 ? 14 : 0)}">${esc(a.name)}</h1><p class="how${st === "fallen" ? " need" : ""}">${esc(sentence(a, t, st))}</p>${a.about ? `<p class="about">${esc(a.about)}</p>` : ""}${!off && !t.site && t.state === "down" && !t.start ? `<p class="about">Only your PC itself can start it.</p>` : ""}<div class="do start">${main}</div>${listed && !off && t.start && t.state === "down" && s.staysOff[id] ? `<p class="about">Starts it now. It stays off when your PC starts.</p>` : ""}<div class="more start">${small.join("")}</div>${live && !t.site && st === "up" ? `<p class="about">Only your PC itself can stop it.</p>` : ""}`);
  }

  // ---- before and after: the new picture is peeled off the old one
  const SIZES = { desktop: "PC", phone: "Phone", tablet: "Tablet" }, when = (t) => `${date(t)}, ${clock(t)}`;
  function pictures() { if (listed) { put(slit, "slit", ""); peeled(); } else { put(peel, "peel", ""); behind(); } }
  function behind() { // his program seen through a slit: dark, never a bright rectangle. Moving over it looks around in it; a press opens it
    const have = Object.keys(SIZES).filter((k) => momentsOf(shots, k).length), kind = have.includes(ctx.phone() ? "phone" : "desktop") ? (ctx.phone() ? "phone" : "desktop") : have[0], list = kind ? momentsOf(shots, kind) : []; if (!list.length) { put(slit, "slit", ""); return; }
    const { a, b } = pairOf(list, null, asked) || pairOf(list), two = a !== b, show = two && side === "before" ? list[a] : list[b], wide = kind !== "phone";
    if (put(slit, "slit", `<h2 class="unseen">Its screen</h2><button type="button" class="gap ${wide ? "wide" : "tall"}" data-do="open" aria-label="Open ${esc(app()?.name || "")}"><img alt="" decoding="async"><canvas aria-hidden="true"></canvas></button><div class="under">${two ? choice("side", [["before", "Before"], ["after", "After"]], "", "Which picture") : ""}<p class="when"></p></div>`)) drawSlit(slit.querySelector("canvas"), wide).catch(() => {});
    slit.querySelector(".when").textContent = when(show.t); for (const w of slit.querySelectorAll("[data-v]")) w.setAttribute("aria-pressed", w.dataset.v === (show === list[a] ? "before" : "after"));
    const img = slit.querySelector("img"), gap = img.parentNode; if (img.dataset.src === show.src) return; const first = !img.dataset.src, swap = () => { img.src = show.src; img.style.filter = `brightness(${dark(show).toFixed(2)})`; }; img.dataset.src = show.src;
    if (first || ctx.less()) swap(); else { gap.animate([{ transform: "none" }, { transform: "scaleY(.03)", offset: 0.45 }, { transform: "none" }], { duration: 460, easing: "cubic-bezier(.6,0,.3,1)" }); setTimeout(swap, 205); } // the slit closes and opens again on the other picture
  }
  slit.addEventListener("pointermove", (e) => { const g = e.target.closest(".gap"); if (!g) return; const b = g.getBoundingClientRect(); g.style.setProperty("--x", `${Math.round(((e.clientX - b.left) / b.width) * 100)}%`); g.style.setProperty("--y", `${Math.round(Math.max(0, (e.clientY - b.top) / b.height - 0.2) * 125)}%`); }, { passive: true });
  function peeled() {
    const have = Object.keys(SIZES).filter((k) => momentsOf(shots, k).length), want = shots?.find((x) => String(x.id) === asked)?.size; if (want && asked) { size = want; } if (!have.includes(size)) size = have.find((k) => momentsOf(shots, k).some((m) => m.changed)) || (ctx.phone() && have.includes("phone") ? "phone" : have[0]) || "";
    const list = momentsOf(shots, size); if (!list.length) { put(peel, "peel", shots ? "" : failed ? says("error", failed) : ""); return; } if (!pair) pair = asked ? pairOf(list, null, asked) : pairOf(list); asked = "";
    const { a, b } = pair, A = list[a], B = list[b], one = a === b || list.length < 2, pick = have.length > 1 ? choice("size", have.map((k) => [k, SIZES[k]]), size, "Which screen") : "";
    const steps = list.length > 2 ? `<span class="steps">${word("Older", { act: "older", off: a > 0 ? "" : "This is the oldest" })}${word("Newer", { act: "newer", off: b < list.length - 1 ? "" : "This is the newest" })}</span>` : "";
    put(peel, "peel", one ? `<h2>Picture</h2><figure class="${size}"><div class="pics"><img src="${esc(B.src)}" alt="${esc(app()?.name || "")}, ${esc(when(B.t))}" decoding="async"></div><figcaption>${esc(when(B.t))}${pick}</figcaption></figure>`
      : `<h2>Before and after</h2><figure class="${size}"><div class="pics"><img src="${esc(A.src)}" alt="Before, ${esc(when(A.t))}" decoding="async" draggable="false"><img class="new" src="${esc(B.src)}" alt="After, ${esc(when(B.t))}" decoding="async" draggable="false"><i class="curl"></i><input type="range" min="0" max="100" value="58" aria-label="Peel the new picture off the old one"></div><figcaption><span>${esc(when(A.t))}</span>${steps}${pick}<span>${esc(when(B.t))}</span></figcaption></figure>`);
  }
  peel.addEventListener("input", (e) => { if (e.target.type === "range") e.target.closest(".pics").style.setProperty("--p", `${e.target.value}%`); });
  const again = later(() => face(++turn));
  async function face(mine) { shots = null; again.end(); failed = ""; try { const d = await ctx.ask(`/api/shots?app=${encodeURIComponent(id)}`); if (mine !== turn) return; const all = d.shots || [], ok = new Set(await goodOnes(all)); if (mine !== turn) return; again.add(all); shots = all.filter((x) => ok.has(x) || String(x.id) === asked); } catch (e) { if (mine !== turn) return; failed = shots ? "" : e.message; const l = s.shots.latest[id]; shots = l ? await goodOnes(Object.values(l)) : null; if (mine !== turn) return; again.add(Object.values(l || {})); if (shots) failed = ""; } pictures(); }

  // ---- the vein
  let drawn = "";
  function flow() {
    const a = app(), got = health.get(id + range); if (!a || a.type === "page") { put(vein, "vein", ""); return; }
    const w = got?.data ? healthWords(got.data, range, Date.now(), s.status[id]?.state === "down") : null, falls = w?.falls || [], fell = listed ? falls : [], body = w ? `<p class="line">${esc(w.line)}${!listed && falls.length ? ` ${esc(falls.length === 1 ? "Away once" : `Away ${falls.length} times`)}.` : ""}</p>${w.answer ? `<p>${esc(w.answer)}</p>` : ""}<p class="point num" aria-hidden="true"></p>` : got?.error ? says("offline", got.error) : says("wait", "Reading its health.");
    if (put(vein, "vein", `<h2 class="unseen">Its health</h2><canvas aria-hidden="true"></canvas><div class="under">${choice("range", RANGES, range, "How far back")}<div>${body}</div></div>${fell.length ? `<details><summary><span class="word start" data-t="${esc(ctx.words.count(fell.length, "time", "times"))} away"><span>${esc(ctx.words.count(fell.length, "time", "times"))} away</span></span></summary><ol>${fell.map((f) => `<li><span class="num">${esc(f.when)}</span> <span>${esc(f.long)}</span></li>`).join("")}</ol></details>` : ""}`)) drawn = "";
    const c = vein.querySelector("canvas"), key = `${id}${range}${got?.at || 0}${innerWidth}`; if (c && drawn !== key && c.clientWidth) { drawn = key; drawVein(c, got?.data ? veinOf(got.data, range, 240) : Array(240).fill(null)); }
  }
  async function pulse() { const key = id + range, old = health.get(key); flow(); if (old?.data && Date.now() - old.at < 60e3) return; try { health.set(key, { data: await ctx.ask(`/api/history?app=${encodeURIComponent(id)}&range=${range}`), at: Date.now() }); } catch (e) { if (!old?.data) health.set(key, { error: e.message, at: 0 }); } if (key === id + range) flow(); }
  vein.addEventListener("pointermove", (e) => { if (e.target.tagName !== "CANVAS") return; const p = vein.querySelector(".point"), got = health.get(id + range)?.data, r = e.target.getBoundingClientRect(); if (p && got) p.textContent = healthAt(got, range, Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))); });
  vein.addEventListener("pointerleave", () => { const p = vein.querySelector(".point"); if (p) p.textContent = ""; }, true);

  // ---- what changed in it: the lines he can see, and its releases
  function changed() {
    const a = app(), repo = a && repoOfApp(s, a); if (!repo) { put(log, "log", ""); return; } if (!listed) { const c = (repo.recent || []).find((x) => x.visible !== false); put(log, "log", c ? `<p class="line" dir="auto">${esc(lineOf(c))}</p><p>${esc(ago(c.date))} ${word("Changes", { href: ctx.write("changed", [id]) })}</p>` : ""); return; }
    const lines = (repo.recent || []).filter((c) => c.visible !== false).slice(0, 7), out = (repo.releases || []).slice(0, 5);
    put(log, "log", (lines.length ? `<h2>What changed</h2><ol>${lines.map((c) => `<li><span dir="auto">${esc(lineOf(c))}</span> <small>${esc(ago(c.date))}</small></li>`).join("")}</ol>` : "") + (out.length ? `<h2>Released</h2><ol>${out.map((r) => `<li><a href="${esc(r.url)}" target="_blank" rel="noopener" dir="auto">${esc(r.name || r.tag)}</a> <small>${esc(ago(r.date))}</small></li>`).join("")}</ol>` : "") + (lines.length || out.length ? word(`All of ${repoWords(repo.name)}`, { cls: "start out", href: ctx.write("repos", [repo.name]) }) : ""));
  }

  const place = (n) => { const r = n.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  parts.on(el, {
    open: (n, e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); act.press(id, { from: skin && !stage?.far ? skin.where() : place(n) }); }, wake: () => act.start(id, { open: true }), inside: (n) => ctx.host.open(app(), skin && !stage?.far ? skin.where() : place(n)), outside: () => act.opened(id),
    keep: () => act.keep(id, !s.pins.includes(id)), first: () => act.first(id), me: () => act.stopped(id), look: () => { store.load("status", { query: "?fresh=1" }); store.soon("status", 2500); ctx.say("Looking."); }, picture: () => act.picture(id), copy: () => act.copy(app().url),
    side: (n) => { side = n.dataset.v; pictures(); }, range: (n) => { range = n.dataset.v; ctx.device.set("vein", range); pulse(); }, size: (n) => { size = n.dataset.v; pair = null; pictures(); }, older: () => { if (pair.a > 0) { pair = { a: pair.a - 1, b: pair.b - 1 }; pictures(); } }, newer: () => { if (pair.b < momentsOf(shots, size).length - 1) { pair = { a: pair.a + 1, b: pair.b + 1 }; pictures(); } },
  });
  let wait = 0; const resize = () => { clearTimeout(wait); wait = setTimeout(() => { flow(); skin?.set(now()); delete seen.slit; pictures(); }, 120); }; addEventListener("resize", resize);
  const now = () => { const a = app(), t = a && thingsOf(s, ctx).find((x) => x.id === id); return { id, state: !a ? "none" : a.type === "page" ? "up" : MATTER[THING(t)] || "none", away: away(), free: ctx.phone() ? Math.max(0, Math.round((head.querySelector("h1")?.getBoundingClientRect().top || 0) + scroll.scrollTop)) : 0 }; }; // free: the height above his name
  const dim = () => { if (!stage) return; const o = 1 - 0.94 * Math.min(1, Math.max(0, scroll.scrollTop / (innerHeight * 0.55) - 0.12)); stage.canvas.style.setProperty("--dim", o.toFixed(2)); if (o < 0.08) skin?.stop(); else if (stage.far) skin?.go(); stage.far = o < 0.08; }; // what he reads lies on black
  scroll.addEventListener("scroll", dim, { passive: true });
  const all = () => { top(); changed(); flow(); skin?.set(now()); };
  return {
    async mount(st, mountThing) { stage = st; skin = await mountThing({ canvas: st.canvas, base: "art/", ...now(), less: st.less() }); dim(); skin?.set(now()); return skin; }, shot: () => (stage?.far ? null : skin?.shot()), where: () => skin?.where(),
    enter({ sub, list }) { if (listed !== !!list) { listed = !!list; seen = {}; drawn = ""; scroll.scrollTop = 0; } scroll.classList.toggle("listed", listed); const next = sub[0] || ""; asked = sub[1] || ""; if (next !== id) { id = next; seen = {}; pair = null; size = ""; side = "after"; shots = null; turn++; scroll.scrollTop = 0; dim(); all(); pictures(); face(turn); } else { if (asked) pair = null; all(); pictures(); } pulse(); document.title = `${app()?.name || "One thing"} · MK Launcher`; if (sub[1]) (listed ? peel : slit).scrollIntoView({ block: "center" }); },
    update(news) { all(); if (news.has("shots") || (news.has("online") && s.online)) face(++turn); if (news.has("apps") && app()) { document.title = `${app().name} · MK Launcher`; } }, get id() { return id; }, state: () => { const t = thingsOf(s, ctx).find((x) => x.id === id); return t && { ...t, is: THING(t) }; },
    key(e) { if (e.key === "Enter" && !document.activeElement?.closest?.("a, button, input, summary")) { act.press(id); return true; } return false; }, free() { again.end(); removeEventListener("resize", resize); },
  };
} };
