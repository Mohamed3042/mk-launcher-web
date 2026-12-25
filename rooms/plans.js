// His plans: a black leather flask that fills with light with everything that is done. What waits for his hand is a seal on it, the next one glows. He holds it until it breaks, then it is done.
// Beside it the plan's name, how much is done, the next step in one line; below, the whole plan to read. One part, one stop, one layer have addresses of their own. As a list: every part in one row.
import { dense } from "../body/room.js";
import * as R from "../plans-rules.js";
import { edits, stuck, seals, nextNow, share, doneOps } from "./plans-edits.js";
import { tongue, whole, one, nothing } from "./plans-page.js";

const HOLD = 950, LANG = "plansLang";
export default {
  async matter(stage, room) { const [{ mount }, { default: flask }] = await Promise.all([import("../matter/host.js"), import("../matter/plans.js")]), act = flask(room), m = await mount(stage, act, { el: room.hold, room }); room.joined(m && act, stage); return m; },
  open(ctx) {
    const { el, store, s, act, parts, source, device } = ctx, esc = ctx.words.esc;
    let sub = [], listed = false, seeking = false, bare = false, skin = null, stage = null, lang = R.langOf(store_get(), navigator.language), t = tongue(lang), aim = "", clots = [], marks_ = [], broken = [], full = 0, filter = "", editing = false, making = false, made = "", sure = "", wrong = "", undo = null, drawn = "", kept = 0, was = "", baseline = new Set(), looked = null, press = null, unhold = null;
    function store_get() { try { return localStorage.getItem(`mkl.${LANG}`); } catch { return null; } }

    el.innerHTML = `<div class="scroll plan" data-scroll><div class="hold"></div><section class="front"><h1 tabindex="-1" dir="auto"></h1><p class="of num"></p><div class="step"><small></small><h2><a data-key="step"></a></h2><p dir="auto"></p><div class="start"><button type="button" class="word push"><span></span></button><span class="done" role="status"></span></div></div></section><div class="all"></div></div>`;
    const scroll = el.firstChild, hold = scroll.querySelector(".hold"), front = scroll.querySelector(".front"), all = scroll.querySelector(".all"), push = front.querySelector(".push"), f = (q) => front.querySelector(q), text = (n, x) => { if (n.textContent !== x) n.textContent = x; };
    const E = edits({ send: (id, ops) => act.post("/api/plans/edit", { id, ops }), get: () => s.plans, put: (d) => { store.put("plans", d); device?.set?.("plansAll", d); }, changed: () => draw(), failed: (w, again) => { if (!again) undo = null; ctx.say(t(again ? "savesLater" : "couldntSave", { why: w })); }, t: (k, x) => t(k, x), load: () => store.load("plans"), keep: { get: () => device?.get?.("plansWaiting", null), set: (v) => (v ? device?.set?.("plansWaiting", v) : device?.del?.("plansWaiting")) },
      away: (id, ops) => { try { fetch("/api/plans/edit", { method: "POST", keepalive: true, headers: { "X-MKL": "1", "Content-Type": "application/json" }, body: JSON.stringify({ id, ops }) }).catch(() => {}); } catch { /* the page is gone */ } } });
    const data = () => E.data(), entries = () => data()?.plans || [], now = () => R.pick(entries(), sub[0]), can = () => !!now()?.plan && !now().problem && s.online !== false && R.canEdit(data(), { backup: ctx.backup }), node = () => (sub[1] === R.VIEW ? R.mapNode(sub[2]) : { kind: "plan", id: "" }), partOf = (id) => R.findPart(now()?.plan, id)?.part || null;
    const view = () => { const sync = data()?.sync, live = !ctx.backup && !!sync && sync.source !== "off"; return { e: now(), t, lang, w: R.words(data(), lang), can: can(), filter, editing, making, made, sure, wrong, sync, live, local: sync?.source === "local", stuck: clots, many: entries().length > 1, make: !ctx.backup && !!data()?.template && sync?.source === "github" && !!sync?.url }; };

    // ---- the plain list
    const plain = dense(ctx, { title: "Plans", needs: "plans", kind: "plan", rows: listRows, open: (r) => { if (r.href) return "link"; }, more: (r) => { const p = partOf(r.part); if (!can()) ctx.say(t("readOnly")); else if (p) E.do(now().id, p.status === "live" ? { do: "part-done", part: p.id, done: false } : { do: "part-done", part: p.id, done: true }); }, moreWord: "Tick", absent: ctx.backup ? t("privateText") : "", empty: t("noPlans") });
    plain.el.classList.add("plain"); plain.show(false);
    function listRows() {
      const e = now(), w = R.words(data(), lang); if (!e?.plan) return entries().map((x) => ({ id: x.id, name: x.plan?.title || x.id, note: x.plan ? `${t("libStops", { a: x.derived?.stops?.done ?? 0, b: x.plan.stops?.length ?? 0 })}. ${(x.derived?.needs_you || []).length ? t(x.derived.needs_you.length === 1 ? "needsYouShort" : "needYouShort", { n: x.derived.needs_you.length }) : t("nothingNeedsYou")}` : t("hasProblem", { line: x.problem?.lines?.[0] || "" }), end: x.changed_at ? R.since(x.changed_at, Date.now(), lang) : "", href: `${R.href(x.id)}`, need: !x.plan, more: false }));
      const L = "?list", p = e.plan, at = (kind, key) => R.mapHref(e.id, kind, key);
      return [...(p.layers || []).flatMap((l) => (l.parts || []).map((x) => ({ id: `p.${x.id}`, part: x.id, group: l.name, name: x.title, note: x.status === "needs-you" ? x.ask || x.summary : x.summary, end: w.status[x.status] || x.status, need: x.status === "needs-you", quiet: x.status === "live", href: at("part", x.id), search: `${x.summary} ${x.ask || ""} ${l.name} ${w.status[x.status]} ${(x.steps || []).map((q) => q.text).join(" ")} ${(x.missing || []).join(" ")}` }))),
        ...(p.stops || []).map((x) => ({ id: `s.${x.n}`, group: t("launchLine"), name: x.title, note: x.note || "", end: w.stop[x.state] || x.state, need: x.state === "you", quiet: x.state === "done", href: at("stop", x.n), more: false })),
        ...(p.decisions || []).map((x) => ({ id: `d.${x.id}`, group: t("eye_decisions"), name: x.title, note: x.pick || x.context || "", end: w.decision[x.state] || x.state, href: R.href(e.id, "decisions"), more: false })),
        ...(entries().length > 1 ? entries().filter((x) => x !== e).map((x) => ({ id: `o.${x.id}`, group: t("allPlans"), name: x.plan?.title || x.id, note: x.plan?.summary || "", end: "", href: `${R.href(x.id)}${L}`, more: false })) : [])];
    }

    // ---- the page
    function draw() {
      const e = now(), why = store.missing("plans"), n = node(); clots = e?.plan ? stuck(e) : []; if (aim && !clots.some((c) => c.part === aim)) aim = ""; if (n.kind === "part" && clots.some((c) => c.part === n.id)) aim = n.id; full = e?.plan ? share(e).full : 0; for (const c of clots) c.burn = aim ? c.part === aim : !!c.next; marks_ = e?.plan ? seals(e, clots, broken) : [];
      if (listed || seeking) plain.draw(); el.lang = lang; scroll.dir = lang === "ar" ? "rtl" : "ltr"; let html = "", first = false;
      if (why) html = parts.says(why, why === "wait" ? "" : ctx.backup ? t("privateText") : `${t("didntLoad")}. ${store.error("plans")?.message || ""}`) + (ctx.backup && why !== "wait" && source.liveOrigin() ? parts.word(t("tryLive"), { href: `${source.liveOrigin()}/#/plans`, cls: "start" }) : "");
      else if (!entries().length) html = nothing(view(), "none"); else if (!e) html = sub[0] && sub[0] !== R.LIBRARY ? nothing(view(), "gone", sub[0]) : library(); else if (!e.plan) html = nothing(view(), "broken");
      else if (n.kind !== "plan") html = one(view(), n) || nothing(view(), "gone", n.id); else { first = true; html = `${e.problem ? `<p class="need">${esc(t("problemHead"))} ${esc(t("problemRest"))} <span dir="ltr">${esc(e.problem.lines?.[0] || "")}</span>${e.file_url ? ` <a href="${esc(e.file_url)}" target="_blank" rel="noopener">${esc(t("openFile"))}</a>` : ""}</p>` : ""}${whole(view())}`; }
      el.classList.toggle("inside", !first); front.hidden = !first; paint(html); if (first) head(e); marks(e); stage?.ask();
    }
    const library = () => `<h1 tabindex="-1">${esc(t("libTitle"))}</h1><p class="quiet">${esc(t("libSub"))}</p>${listRowsOfPlans()}`, listRowsOfPlans = () => entries().map((x) => `<a class="ln${x.plan ? "" : " need"}" href="${esc(R.href(x.id))}"><b dir="auto">${esc(x.plan?.title || x.id)}</b><small dir="auto">${esc(x.plan?.summary || x.problem?.lines?.[0] || "")}</small><span class="end">${esc(x.plan ? `${t("libStops", { a: x.derived?.stops?.done ?? 0, b: x.plan.stops?.length ?? 0 })}` : t("brokenHead"))}</span></a>`).join("");
    function head(e) { // the first words: whose plan, how much is done, what comes next (or what his hand is on)
      const h = share(e), c = clots.find((x) => x.part === aim), next = nextNow(e), one_ = c && !(next?.part === c.part) ? { small: [c.layer, c.stop != null ? t("stopShort", { n: c.stop }) : ""].filter(Boolean).join(" · "), name: c.title, note: c.ask, part: c.part } : next ? { small: t("nextForYou"), name: next.text, note: next.note, part: next.part } : null;
      text(f("h1"), e.plan.title); const of = h.total ? t("stepsDoneOf", { a: `\u0001${h.done}\u0002`, b: h.total }) : ""; const html = esc(of).replace("\u0001", "<b>").replace("\u0002", "</b>"); if (f(".of").innerHTML !== html) f(".of").innerHTML = html;
      text(f(".step small"), one_ ? one_.small : ""); const a = f(".step a"); text(a, one_ ? one_.name : t("nothingWaits")); if (one_?.part) a.href = R.mapHref(e.id, "part", one_.part); else a.removeAttribute("href"); a.dir = "auto"; text(f(".step p"), one_?.note || "");
      const on = !!one_?.part && can() && clots.some((x) => x.part === one_.part); push.hidden = !on; push.dataset.part = one_?.part || ""; if (push.dataset.t !== t("press")) { push.dataset.t = t("press"); push.firstChild.textContent = t("press"); }
      const st = E.state(), say = undo ? `${esc(t("broke", { what: undo.title }))} ${parts.word(t("undo"), { act: "undo", cls: "small" })}` : st === "waiting" ? `${esc(t("notSaved"))} ${parts.word(t("tryAgain"), { act: "resend", cls: "small" })}` : st === "busy" ? esc(t("saving")) : st === "bad" ? esc(t("notSaved")) : ""; if (f(".done").innerHTML !== say) f(".done").innerHTML = say;
    }
    function paint(html) { // what he types and where he is stays, whatever comes from the PC
      if (html === drawn) return; const a = document.activeElement, key = all.contains(a) ? a.closest("[data-key]")?.dataset.key : "", sel = a?.selectionStart, typed = [...all.querySelectorAll("input")].filter((i) => i.value !== i.defaultValue).map((i) => [i.dataset.key, i.value]); unhold?.(); unhold = null;
      drawn = html; all.innerHTML = html; for (const [k, v] of typed) { const i = all.querySelector(`input[data-key="${CSS.escape(k)}"]`); if (i) i.value = v; } if (key) { const n = all.querySelector(`[data-key="${CSS.escape(key)}"]`); n?.focus({ preventScroll: true }); if (sel != null && n?.setSelectionRange) try { n.setSelectionRange(sel, sel); } catch { /* not a text field */ } }
      const b = all.querySelector("[data-hold]"); if (b) unhold = parts.hold(b, { ms: HOLD, progress: (p) => bend(node().id, p), done: () => broke(node().id) });
    }
    /** the first look at a plan is the one later changes are measured from; changes count as seen when he says so, or leaves after they were on the screen */
    function marks(e) { if (ctx.backup || s.online === false || !e?.plan || !e.sig || E.busy()) return; if (e.changes === null) { if (!baseline.has(e.id)) { baseline.add(e.id); seen(e.id, e.sig).then((ok) => { if (!ok) baseline.delete(e.id); }); } return; } if (e.changes?.length && node().kind === "plan" && !listed) looked = { id: e.id, sig: e.sig }; }
    async function seen(id, sig) { looked = null; try { await act.post("/api/plans/seen", { id, sig }); } catch { return false; } const x = (s.plans?.plans || []).find((p) => p.id === id); if (x && x.sig === sig) { x.changes = []; x.seen_at = Date.now() / 1000; store.tell?.("plans"); draw(); } return true; }

    // ---- the hand
    const bend = (id, p) => { skin?.press(id, p); front.style.setProperty("--press", p.toFixed(3)); stage?.ask(); };
    function broke(id) { const p = partOf(id); if (!p || p.status === "live") return; if (!can()) { ctx.say(t("readOnly")); return; } const o = doneOps(p); navigator.vibrate?.([14, 40, 26]); skin?.burst(id); bend(id, 0); aim = ""; broken.push(id); if (E.do(now().id, ...o.go)) { undo = { id: now().id, title: p.title, back: o.back }; clearTimeout(undo.timer); const mine = undo; setTimeout(() => { if (undo === mine) { undo = null; draw(); } }, 9000); draw(); if (node().kind !== "plan") ctx.say(t("broke", { what: p.title })); } }
    function start(id) { if (press) stop(); if (!can()) { ctx.say(t("readOnly")); return; } press = { id, t0: performance.now(), raf: 0 }; const go = (at) => { if (!press) return; const p = Math.min(1, (at - press.t0) / HOLD); if (p > 0) bend(id, p); if (p < 1) { press.raf = requestAnimationFrame(go); return; } press = null; broke(id); }; press.raf = requestAnimationFrame(go); }
    function stop() { if (!press) return; cancelAnimationFrame(press.raf); bend(press.id, 0); press = null; }
    const under = (e) => { if (!skin) return null; let best = null, d0 = 1e9; for (const c of clots) { const w = skin.where(c.part); if (!w) continue; const d = Math.hypot(e.clientX - w.x, e.clientY - w.y) - w.r; if (d < d0) { d0 = d; best = c.part; } } return d0 < 10 ? best : null; };
    const choose = (id) => { if (!id || id === aim) return; aim = id; draw(); };
    let from = null;
    hold.addEventListener("pointermove", (e) => { if (press) { if (from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 26) stop(); return; } if (e.pointerType === "mouse") { const id = under(e); hold.style.cursor = id ? "pointer" : ""; choose(id); } });
    hold.addEventListener("pointerdown", (e) => { if (e.button) return; const id = under(e); if (!id) return; from = [e.clientX, e.clientY]; choose(id); hold.setPointerCapture?.(e.pointerId); start(id); });
    for (const x of ["pointerup", "pointercancel", "lostpointercapture"]) hold.addEventListener(x, stop); hold.addEventListener("contextmenu", (e) => e.preventDefault());
    all.addEventListener("pointerover", (e) => { if (e.pointerType === "mouse" && node().kind !== "part") { const id = e.target.closest("[data-part]")?.dataset.part; if (id && clots.some((c) => c.part === id) && id !== aim) { aim = id; for (const c of clots) c.burn = c.part === aim; stage?.ask(); } } });
    parts.hold(push, { ms: HOLD, progress: (p) => bend(push.dataset.part, p), done: () => broke(push.dataset.part) });
    const up = (e) => { if (e.code === "Space") stop(); }; addEventListener("keyup", up); addEventListener("blur", stop);

    // ---- the words that do something
    const subject = () => { const n = node(), p = now()?.plan; if (n.kind === "layer") { const layer = (p?.layers || []).find((l) => l.id === n.id); return layer && { kind: "layer", layer }; } const h = R.findPart(p, n.id); return h && { kind: "part", ...h }; }, rowOf = (key) => { const q = subject(); return q && R.checklist(q).find((r) => r.key === key); };
    const op = (what, r, to) => { const q = subject(); return q.kind === "layer" ? { tick: { do: "part-done", part: r?.id, done: !r?.done }, edit: { do: "part-edit", part: r?.id, to }, remove: { do: "part-remove", part: r?.id }, add: { do: "part-add", layer: q.layer.id, to, id: R.partSlug(R.cleanText(to), new Set(now().plan.layers.flatMap((l) => l.parts.map((x) => x.id)))) } }[what]
      : { tick: { do: "step-done", part: q.part.id, i: r?.i, text: r?.text, done: !r?.done }, edit: { do: "step-edit", part: q.part.id, i: r?.i, text: r?.text, to }, remove: { do: "step-remove", part: q.part.id, i: r?.i, text: r?.text }, add: { do: "step-add", part: q.part.id, to } }[what]; };
    const change = (what, r, to) => { if (!can()) { ctx.say(t("readOnly")); return false; } return E.do(now().id, op(what, r, to)); };
    parts.on(el, {
      tick: (n) => { const r = rowOf(n.closest("[data-row]").dataset.row); if (r && change("tick", r)) navigator.vibrate?.(8); }, editing() { editing = !editing; sure = ""; draw(); },
      remove: (n) => { const k = n.closest("[data-row]").dataset.row; if (sure !== k) { sure = k; draw(); all.querySelector(`[data-row="${CSS.escape(k)}"] .word`)?.focus({ preventScroll: true }); setTimeout(() => { if (sure === k) { sure = ""; draw(); } }, 4000); return; } sure = ""; const r = rowOf(k); if (r) change("remove", r); },
      resend: () => E.again(), undo() { const u = undo; undo = null; if (u) E.do(u.id, ...u.back); draw(); }, "open-again": () => { const p = partOf(node().id); if (p && can()) E.do(now().id, { do: "part-done", part: p.id, done: false }); }, done: () => broke(node().id),
      filter: (n) => { filter = n.dataset.v; draw(); }, seen: () => { const e = now(); if (e) seen(e.id, e.sig); }, make() { making = !making; made = ""; draw(); all.querySelector("#plan-name")?.focus(); },
      async sync() { if (await act.tried(() => act.post("/api/plans/sync"), t(data()?.sync?.source === "local" ? "readingToast" : "syncingToast"))) store.soon("plans", 2500, 9000); },
      lang() { lang = lang === "ar" ? "en" : "ar"; t = tongue(lang); try { localStorage.setItem(`mkl.${LANG}`, lang); } catch { /* it stays for this visit */ } draw(); },
    });
    all.addEventListener("change", (e) => { const i = e.target; if (!i.matches("[data-edit]")) return; const r = rowOf(i.closest("[data-row]").dataset.row); if (r && !change("edit", r, i.value)) i.value = r.text; });
    all.addEventListener("submit", (e) => { e.preventDefault(); const i = e.target.querySelector("input"); if (e.target.dataset.form === "add") { if (!R.cleanText(i.value)) { i.focus(); return; } const v = i.value; i.value = ""; if (!change("add", null, v)) i.value = v; all.querySelector('[data-key="add"]')?.focus({ preventScroll: true }); return; }
      const r = R.newPlan(data().sync.url, data().template, i.value, new Date().toLocaleDateString("en-CA"), entries().map((x) => x.id)); if (r.problem) { made = t(r.problem); draw(); all.querySelector("#plan-name")?.focus(); return; } act.tab(r.url); made = ""; making = false; draw(); });
    const gone = () => E.leave(); addEventListener("pagehide", gone);
    const back = (e) => { if (e.persisted) E.back(); }; addEventListener("pageshow", back); if (!ctx.backup) setTimeout(() => E.wake());
    let faded = -1; const fade = () => { const p = node().kind !== "plan" || !now()?.plan ? 1 : Math.min(1, scroll.scrollTop / (innerHeight * .42)), v = scroll.hidden ? 0 : ctx.phone() ? 1 - .88 * p : 1 - .35 * p; if (stage && Math.abs(v - faded) > .004) { faded = v; stage.canvas.style.setProperty("--dim", v.toFixed(3)); } };
    scroll.addEventListener("scroll", fade, { passive: true });

    function show(list) { listed = list; const l = list || seeking; plain.show(l); scroll.hidden = l; if (l) plain.draw(); fade(); }
    return {
      hold, seals: () => { const burn = clots.find((c) => c.burn)?.part; return marks_.map((x) => ({ ...x, next: x.id === burn })); }, full: () => full,
      joined(a, st) { stage = st; skin = a || null; bare = !a; el.classList.toggle("bare", bare); faded = -1; fade(); },
      enter({ sub: to, list }) { const inside = sub[1] === R.VIEW, to_ = to.join("/"); if (to_ !== was) { if (!inside && !listed) kept = scroll.scrollTop; editing = false; sure = ""; aim = ""; if (looked && looked.id !== R.pick(entries(), to[0])?.id) seen(looked.id, looked.sig); } sub = to; show(!!list); draw();
        if (to_ !== was) { const sec = R.TABS.includes(to[1]) ? all.querySelector(`[data-sec="${to[1]}"]`) : null; scroll.scrollTop = sec && to[1] !== "overview" ? sec.offsetTop - 60 : inside && to[1] !== R.VIEW ? kept : 0; } was = to_; fade(); },
      update(news) { if (["plans", "online"].some((n) => news.has(n))) draw(); if (news.has("online") && s.online && E.state() === "waiting") E.again(); },
      find(q) { const old = seeking; seeking = !!q.trim(); if (old !== seeking) show(listed); return seeking || listed ? plain.find(q) : (plain.find(""), { n: 1, kind: "plan" }); }, pick: (e) => plain.pick(e),
      key(e) { if (listed || seeking) return plain.key(e); if (node().kind !== "plan" || !clots.length || scroll.scrollTop > innerHeight * .5) return false; const at = document.activeElement; if (e.code === "Space" && (at === document.body || at === f("h1"))) { if (!e.repeat && !press) start(aim || clots.find((c) => c.next)?.part || clots[0].part); return true; }
        const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!step) return false; const i = clots.findIndex((c) => (aim ? c.part === aim : c.next)); aim = clots[(i + step + clots.length) % clots.length].part; draw(); return true; },
      leave() { stop(); if (looked) seen(looked.id, looked.sig); }, free() { E.leave(); removeEventListener("pagehide", gone); removeEventListener("pageshow", back); removeEventListener("keyup", up); removeEventListener("blur", stop); },
    };
  },
};
