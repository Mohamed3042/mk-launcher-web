// The settings: the inside of the coat. Every choice is one waxed cord: laced tight = on, hanging loose = off, half laced = in between. One sentence beside each says what is true now.
// A press does it; the cord can also be pulled along its row. Below them: the channels, what was seen, the launcher itself. As a list: the same in rows, found by typing.
import { dense } from "../body/room.js";
import { readPref, writePref } from "../host-rules.js";
import { devicePrefs } from "../body/voice.js";
import { nextVoice } from "../sheets-rules.js";
import { ago } from "../body/words.js";
import { choicesOf, changeOf, handleOf, versionWords, backupLines, codeAt, statesOf, nextOf, labelOf } from "./settings-rules.js";

export default {
  async matter(stage, room) { const [{ mount }, { default: lacing }] = await Promise.all([import("../matter/host.js"), import("../matter/settings.js")]), act = lacing(room), m = await mount(stage, act, { el: room.scroll, room }); room.joined(m && act, stage); return m; },
  open(ctx) {
    const { el, store, s, act, parts, source } = ctx, { word } = parts, esc = ctx.words.esc, mine = devicePrefs(globalThis.localStorage), synth = globalThis.speechSynthesis;
    let listed = false, seeking = false, bare = false, skin = null, stage = null, end = null, sent = {}, queued = {}, job = null, voices = [], gone = new Set(), drawn = {}, tops = [], error = "";
    store.add("reels", { path: "/api/reels", key: "reelsAll", fresh: 60e3, pick: (d) => ({ settings: d.settings || {}, topics: d.topics || [], seen: d.seen?.length ?? 0, total: d.items?.length ?? d.total ?? 0, clips: d.clips || null }), put(st, d) { st.reels = d; } });
    const shared = () => (s.reels ? { ...s.reels.settings, ...sent, ...queued } : null), inside = () => readPref(localStorage) ?? ctx.touch();
    const choices = () => { const list = choicesOf({ shared: shared(), topics: s.reels?.topics, clips: s.reels?.clips, reads: mine.get().readAloud, canRead: !!synth, inside: ctx.backup ? null : inside(), locked: ctx.backup ? source.REASON.settings : "" });
      for (const h of gone) if (!list.some((c) => c.id === `from:${h}`)) list.push({ id: `from:${h}`, group: "Channels", name: h, now: "off", states: [["on", 1], ["off", 0]], note: "", to: 0, locked: "" }); return list; };

    // ---- the page
    el.innerHTML = `<div class="scroll coat" data-scroll><h1 tabindex="-1">Settings</h1><div class="cords"></div><div class="rest"></div></div>`;
    const scroll = el.firstChild, cords = scroll.querySelector(".cords"), rest = scroll.querySelector(".rest"), put = (node, key, html) => { if (drawn[key] === html) return false; drawn[key] = html; node.innerHTML = html; return true; };
    const plain = dense(ctx, { title: "Settings", needs: "health", kind: "setting", rows: listRows, open: (r) => { if (r.href) return "link"; if (r.go) r.go(); else press(r.id); }, empty: "No setting like that." });
    plain.el.classList.add("plain"); plain.show(false);
    const why = () => { const m = store.missing("reels"); return m && m !== "wait" ? `<p class="says">The choices for the short videos did not come. ${esc(m === "offline" ? "Your PC is not answering." : store.error("reels")?.message || "")}</p>` : ""; };
    function drawCords() {
      const list = choices(); let group = "", html = why();
      for (const c of list) { const head = c.group !== group && group !== "" ? `<h2>${esc(c.group)}</h2>` : ""; group = c.group;
        html += `${head}<div class="cord" data-id="${esc(c.id)}" data-laced="${Math.round(c.to * 3)}"><button type="button" data-do="cord" ${labelOf(c, esc)}${c.locked ? ` aria-disabled="true"` : ""}><b dir="auto">${esc(c.name)}</b>${statesOf(c, esc)}${c.note ? `<small dir="auto"${c.bad ? ` class="bad"` : ""}>${esc(c.note)}</small>` : ""}</button>${c.id === "reads" && c.to && voices.length ? `<div class="voice start">${word("Hear it", { act: "sample", cls: "small" })}${word("Another voice", { act: "voice", cls: "small" })}<small dir="auto">${esc(voices.find((v) => v.voiceURI === mine.get().voice)?.name || "The voice of this device")}</small></div>` : ""}</div>`; }
      const at = document.activeElement?.closest?.(".cord")?.dataset.id; if (put(cords, "cords", html)) { if (at) cords.querySelector(`[data-id="${CSS.escape(at)}"] button`)?.focus({ preventScroll: true }); measure(); } stage?.ask();
    }
    function drawRest() {
      const h = s.health, st = shared(), typed = rest.querySelector("#from")?.value || "", focus = document.activeElement?.id === "from", b = h?.backup || {}, url = b.url || s.backupUrl || source.BACKUP_URL, here = ctx.backup ? url : s.origin || location.origin;
      const lines = ctx.backup ? [{ text: s.snapAt ? `Your PC made this copy ${source.whenWords(s.snapAt)}.` : "No copy has come yet." }, { text: source.tokenFrom() === "mkc" ? "It uses the MK Cinema key." : "Its key is kept in this browser only." }] : backupLines(h);
      const html = `${st && !ctx.backup ? `<form class="add"><label for="from">Another channel</label><input id="from" type="text" placeholder="@name or a link" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" maxlength="80"><button type="submit" class="word" data-t="Add it"><span>Add it</span></button><p role="alert">${esc(error)}</p></form>` : ""}
        ${s.reels ? `<section><h2>Seen</h2><p>${s.reels.seen} of ${s.reels.total} short videos.</p>${word("Start over", { act: "reset", cls: "start", off: s.reels.seen ? "" : "You have not seen any" })}</section>` : ""}
        <section><h2>The backup</h2>${lines.length ? lines.map((l) => `<p${l.need ? ` class="need"` : ""}>${esc(l.text)}</p>`).join("") : `<p>${esc(store.missing("health") === "wait" ? "Asking your PC." : "Nothing known about it now.")}</p>`}<div class="start">${ctx.backup ? `${source.liveOrigin() ? word("Open the launcher", { href: `${source.liveOrigin()}/`, out: true }) : ""}${word("Another key", { href: "#/connect" })}${word("Forget the key", { act: "forget" })}` : `${word("Open it", { href: url, out: true })}${word("Copy the link", { act: "copy", data: { text: url } })}`}</div></section>
        <section><h2>This launcher</h2><p>${esc(ctx.backup ? `Version ${s.version || h?.version || "unknown"}. The backup copy.` : versionWords(h))}</p>${h?.update?.at && !ctx.backup ? `<p class="num">Checked ${esc(ago(h.update.at))}${h.update.head ? `, at ${esc(h.update.head)}` : ""}.</p>` : ""}<div class="start">${s.selfRepo && !ctx.backup ? word("Code", { href: codeAt(source.OWNER, s.selfRepo), out: true }) : ""}${word("News", { href: "news/" })}</div></section>
        <section><h2>On your phone</h2><p>Open <span class="addr" dir="ltr">${esc(here.replace(/^https?:\/\//, ""))}</span> there, then Share, then Add to Home Screen.</p>${word("Copy the address", { act: "copy", data: { text: here }, cls: "start" })}</section>`;
      if (put(rest, "rest", html)) { const i = rest.querySelector("#from"); if (i) { i.value = typed; if (focus) i.focus({ preventScroll: true }); } measure(); }
    }
    function listRows() {
      const h = s.health, info = (id, name, note, more = {}) => ({ id, group: "This launcher", name, note, end: "", ...more }), url = h?.backup?.url || s.backupUrl || source.BACKUP_URL;
      return [...choices().map((c) => ({ id: c.id, group: c.group, name: c.name, note: [c.states[0][0] === "on" ? "" : `Or ${c.states.filter(([x]) => x !== c.now).map(([x]) => x).join(", ")}`, c.note].filter(Boolean).join(". "), end: c.now, quiet: !c.to, search: `${c.name} ${c.note} ${c.group}` })),
        ...(shared() && !ctx.backup ? [{ id: "add", group: "Channels", name: "Add a channel", note: "@name or a link", end: "", go: () => { show(false); rest.querySelector("#from")?.focus(); } }] : []),
        ...(s.reels ? [info("reset", "Start the short videos over", `${s.reels.seen} of ${s.reels.total} seen`, { go: reset })] : []),
        info("version", "Version", versionWords(h), { end: h?.update?.at ? ago(h.update.at) : "", go: () => ctx.say(versionWords(h)) }), ...(ctx.backup ? [info("forget", "Forget the key", "It is kept in this browser only", { go: forget }), info("key", "Another key", "", { href: "#/connect" })] : [info("backup", "Backup", backupLines(h).map((l) => l.text).join(" ") || "Nothing known about it now", { href: url, out: true, need: backupLines(h).some((l) => l.need) }), info("link", "Copy the link of the backup", url, { go: () => act.copy(url) })]),
        ...(s.selfRepo && !ctx.backup ? [info("code", "The launcher's code", "", { href: codeAt(source.OWNER, s.selfRepo), out: true })] : [])];
    }
    const measure = () => { tops = [...cords.querySelectorAll(".cord")].map((n) => ({ id: n.dataset.id, y: n.offsetTop + (ctx.phone() ? 34 : n.firstElementChild.offsetHeight / 2) })); };
    const draw = () => { if (listed || bare || seeking) plain.draw(); drawCords(); drawRest(); };

    // ---- changing something: it shows at once; what comes while the PC still saves goes out next; when it fails, it goes back and says why
    function save(changes) { Object.assign(queued, changes); draw(); return (job ||= (async () => {
      let ok = true; while (Object.keys(queued).length) { sent = queued; queued = {}; const what = sent;
        try { const r = await act.post("/api/settings", { reels: what }); sent = {}; store.put("reels", { ...s.reels, settings: r.reels || { ...s.reels.settings, ...what }, clips: r.clips || s.reels.clips }); if ("topics_off" in what || "channels" in what || "clips" in what) store.load("reels"); }
        catch (e) { sent = {}; queued = {}; ok = false; ctx.say(e.code === "offline" ? "Not saved. Your PC is not answering." : e.message); } }
      job = null; draw(); return ok; })()); }
    function set(id, to) {
      const c = choices().find((x) => x.id === id); if (!c) return; if (c.locked) { ctx.say(c.locked); stage?.ask(); return; }
      if (id === "reads") { if (!mine.set({ readAloud: to > 0 })) ctx.say("This browser does not keep choices."); else if (to > 0) voice(0); draw(); return; }
      if (id === "inside") { if (!writePref(localStorage, to > 0)) ctx.say("This browser does not keep choices."); draw(); return; }
      if (id.startsWith("from:")) { const h = id.slice(5); if (to > 0) gone.delete(h); else gone.add(h); save(changeOf(id, to, shared())).then((ok) => { if (!ok) { if (to > 0) gone.add(h); else gone.delete(h); draw(); } }); return; }
      save(changeOf(id, to, shared()));
    }
    const press = (id, on = null) => { const c = choices().find((x) => x.id === id); if (!c) return; navigator.vibrate?.(6); set(id, nextOf(c, on)); };
    async function reset() { if (await act.tried(() => act.post("/api/reels/reset"), "They start from the top again.")) store.put("reels", { ...s.reels, seen: 0 }); }
    async function forget() { await source.forget(); history.replaceState(null, "", "#/connect"); location.reload(); } // a new page: this one still has everything in its memory
    function voice(step) { if (!synth) return; if (step) mine.set({ voice: nextVoice(voices, mine.get().voice, step) }); synth.cancel(); const u = new SpeechSynthesisUtterance("This is how it sounds."), v = voices.find((x) => x.voiceURI === mine.get().voice); if (v) { u.voice = v; u.lang = v.lang; } synth.speak(u); drawCords(); }
    const findVoices = () => { const lang = (navigator.language || "en").slice(0, 2); voices = [...(synth?.getVoices?.() || [])].sort((a, b) => b.lang.startsWith(lang) - a.lang.startsWith(lang) || b.lang.startsWith("en") - a.lang.startsWith("en") || a.name.localeCompare(b.name)); if (mine.get().readAloud) drawCords(); };
    synth?.addEventListener?.("voiceschanged", findVoices); findVoices();
    el.addEventListener("submit", async (e) => { e.preventDefault(); const i = rest.querySelector("#from"), raw = i.value, h = handleOf(raw), have = shared().channels || []; error = "";
      if (!h) { i.focus(); return; } if (have.some((x) => x.toLowerCase() === h.toLowerCase())) error = `${h} is there already.`; else if (have.length >= 30) error = "Thirty is the most. Let one go first."; if (error) { drawRest(); return; }
      i.value = ""; gone.delete(h); const ok = await save({ channels: [...have, h] }); if (ok) ctx.say(`${h} is in. Your PC looks for its clips now.`); else { const n = rest.querySelector("#from"); if (n && !n.value) n.value = raw; } });
    parts.on(el, { cord: (n, e) => { if (dragged) { dragged = false; return; } press(n.closest(".cord").dataset.id, e.target); }, sample: () => voice(0), voice: () => voice(1), reset: (n) => { if (!n.getAttribute("aria-disabled")) reset(); }, forget, copy: (n) => act.copy(n.dataset.text) });

    // ---- the hand on a cord: along the row to the left it is laced, back to the right it runs out
    let hand = null, dragged = false;
    cords.addEventListener("pointerdown", (e) => { const n = e.target.closest(".cord"); dragged = false; if (!n || e.button || !skin) return; const c = choices().find((x) => x.id === n.dataset.id); if (!c || c.locked) return; hand = { id: c.id, c, x: e.clientX, y: e.clientY, f: c.to, far: false, p: e.pointerId, n, wide: ctx.phone() ? innerWidth * .74 : innerWidth * .3 }; });
    cords.addEventListener("pointermove", (e) => { if (!hand || e.pointerId !== hand.p) return; const dx = e.clientX - hand.x; if (!hand.far && Math.abs(dx) > 9 && Math.abs(dx) > 1.6 * Math.abs(e.clientY - hand.y)) { hand.far = true; hand.n.setPointerCapture?.(e.pointerId); } if (hand.far) { hand.f = Math.max(0, Math.min(1, hand.c.to - dx / hand.wide)); skin.drag(hand.id, hand.f); stage.ask(); } });
    for (const t of ["pointerup", "pointercancel"]) cords.addEventListener(t, (e) => { const a = hand; hand = null; if (!a?.far) return; dragged = t === "pointerup"; skin.drag(a.id, null); stage.ask(); if (t === "pointercancel") return; const lean = a.f + Math.sign(a.f - a.c.to) * .18, to = a.c.steps ? Math.max(1, Math.min(3, Math.round(lean * 3))) / 3 : lean > .5 ? 1 : 0; if (Math.abs(to - a.c.to) > .01) set(a.id, to); setTimeout(() => { dragged = false; }, 60); });
    scroll.addEventListener("scroll", () => stage?.ask(), { passive: true }); addEventListener("resize", measure); document.fonts?.ready.then(measure);

    function show(list) { listed = list; const l = list || seeking; plain.show(l); scroll.hidden = l; stage?.canvas.style.setProperty("--dim", l ? 0 : 1); if (l) plain.draw(); else measure(); }
    return {
      scroll, shift: () => scroll.scrollTop,
      rows() { const y = scroll.scrollTop, to = new Map(choices().map((c) => [c.id, c.to])); return tops.map((t) => ({ id: t.id, y: t.y - y, to: to.get(t.id) ?? 0 })); },
      joined(a, st) { stage = st; skin = a || null; bare = !a; el.classList.toggle("bare", bare); measure(); },
      enter({ list }) { end ||= store.need("reels"); gone = new Set(); show(!!list); draw(); },
      update(news) { if (["reels", "health", "apps", "online"].some((n) => news.has(n))) draw(); },
      find(q) { const was = seeking; seeking = !!q.trim(); if (was !== seeking) show(listed); return seeking || listed ? plain.find(q) : (plain.find(""), { n: 1, kind: "setting" }); },
      pick: (e) => plain.pick(e),
      key(e) { if (listed || seeking) return plain.key(e); const step = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!step) return false; const all = [...cords.querySelectorAll(".cord > button")], i = all.indexOf(document.activeElement), n = all[Math.max(0, Math.min(all.length - 1, i < 0 ? 0 : i + step))]; n?.focus({ preventScroll: true }); n?.scrollIntoView({ block: "center", behavior: ctx.less() ? "auto" : "smooth" }); return true; },
      leave() { end?.(); end = null; if (synth?.speaking) synth.cancel(); }, free() { removeEventListener("resize", measure); synth?.removeEventListener?.("voiceschanged", findVoices); },
    };
  },
};
