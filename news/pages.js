// The pages that are read: one story whole, every story, the repos, what he saved. Words on black; the only light is the story's own picture.
import { TOPICS, TOPIC, KIND_LABEL, view, ago, compact, minutes, money, sourceLabel, releaseChanges, cleanSummary, thumbOf, promptFor, claudeUrl, toMs } from "./story.js";
import { extra, said, searched, topicsOf, priceWords, moved, tidy } from "./pick.js";
import { dayKey, dayName } from "../body/words.js";
import { story, topic } from "./where.js";

const web = (u) => (/^https?:\/\//i.test(String(u || "")) ? String(u) : ""); // links come from the feed: only ever web addresses
const rowOf = (it, seen) => { const v = view(it); return { id: it.id, quiet: seen === true, name: it.kind === "price" ? said(it) : v.title, note: `${seen === true ? "Seen. " : ""}${sourceLabel(it)}${v.why ? `. ${v.why}` : v.line ? `. ${v.line}` : ""}`, end: v.state ? (v.state.cls === "bad" ? "Now" : "Over") : ago(it.published), href: story(it.id), need: v.state?.cls === "bad", day: dayName(dayKey(it.published)) }; };
/** a picture that comes late or never: it is only there once it is loaded */
export function picture(it, cls = "") { const t = thumbOf(it); return t.kind === "photo" ? `<img class="pic ${t.card ? "sheet" : ""} ${cls}" src="${t.src.replace(/"/g, "%22")}" alt="" decoding="async" referrerpolicy="no-referrer">` : ""; }
document.addEventListener("load", (e) => { if (e.target.classList?.contains("pic")) e.target.classList.add("on"); }, true);
document.addEventListener("error", (e) => { if (e.target.classList?.contains("pic")) e.target.remove(); }, true);

// ---------- one story, and asking Claude about it
export function createStory(ctx, el) {
  const { D, S, esc, word, parts } = ctx; let it = null, id = "", asking = false, mode = "help", idea = "", drawn = "", pressed = 0, lost = "";
  el.innerHTML = `<div class="scroll one" data-scroll></div>`; const box = el.firstChild;
  const prompt = () => promptFor(it, mode, mode === "idea" ? idea : "", ctx.isGuest());
  const points = () => { if (it.kind === "release") return releaseChanges(it.summary); const s = cleanSummary(it); return it.kind === "price" ? [] : s ? [s] : []; };
  function facts() {
    const m = it.metrics || {}, out = []; if (it.kind === "price") { out.push(["Now", priceWords(m)], ["Before", priceWords({ prompt: m.previous_prompt, completion: m.previous_completion })]); const by = moved(m); if (by != null) out.push([by > 0 ? "It rose by" : "It fell by", `${Math.abs(Math.round(by))} %`]); } else if (m.prompt != null) out.push(["It costs", `${priceWords(m)} for a million tokens`]);
    if (m.context) out.push(["It reads", `${compact(m.context)} tokens at once`]); if (it.kind === "status") { if (m.minutes) out.push(["It took", minutes(m.minutes)]); if (m.impact && m.impact !== "none") out.push(["Weight", m.impact]); } if (it.kind === "repo") { if (m.stars) out.push(["Stars", compact(m.stars)]); if (m.stars_period) out.push(["New stars", `+${compact(m.stars_period)}`]); if (m.language) out.push(["Written in", m.language]); }
    return out.length ? `<dl>${out.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd class="num">${esc(b)}</dd></div>`).join("")}</dl>` : "";
  }
  function draw() {
    it = S.byId.get(id) || null; if (!it) { const wait = !S.asked, away = S.offline; html(`<h1 tabindex="-1">${wait ? "One moment" : away ? "Not here now" : "This one is gone"}</h1><p class="says">${wait ? "The story is on its way." : away ? esc(ctx.nothing()[1]) : "The news keeps a story for thirty days."}</p>${word("Every story", { href: "#/topics", cls: "start" })}`); return; }
    const v = view(it), saved = D.savedPlain(it.id), url = web(it.url), more = extra(it), ten = D.ten(), i = ten.findIndex((x) => x.id === it.id), next = ten[i + 1], off = S.gone.has(it.id), pts = points(), label = it.kind === "article" ? "" : KIND_LABEL[it.kind] || "";
    html(`<article>${picture(it)}<header><p class="from"><b dir="auto">${esc(sourceLabel(it))}</b>, ${esc(ago(it.published))}${label ? `, ${esc(label.toLowerCase())}` : ""}${more ? `, ${esc(more)}` : ""}</p><h1 tabindex="-1" dir="auto">${esc(it.kind === "price" ? said(it) : v.title)}</h1>${v.state ? `<p class="now${v.state.cls === "bad" ? " need" : ""}">${v.state.cls === "bad" ? "It is still going on" : "It is over"}</p>` : ""}</header>
      ${v.why ? `<p class="why" dir="auto">${esc(v.why)}</p>` : ""}${pts.length > 1 ? `<ul>${pts.map((p) => `<li dir="auto">${esc(p)}</li>`).join("")}</ul>` : pts[0] ? `<p class="text" dir="auto">${esc(pts[0])}</p>` : ""}${facts()}
      <div class="do start">${url ? word(it.kind === "repo" ? "Open it on GitHub" : it.kind === "clip" ? "Watch it there" : "Read it there", { href: url, out: true, cls: "big" }) : ""}</div><div class="do start">${word("Ask Claude", { act: "ask", cls: asking ? "here" : "" })}${ctx.isGuest() ? "" : word(saved ? "Saved, let it go" : "Save it", { act: "save", cls: saved ? "here" : "" })}${url ? word("Copy the link", { act: "link" }) : ""}${word(off ? "Let it come again" : "Never again", { act: "gone" })}</div>
      ${asking ? ask() : ""}${next && i >= 0 ? `<p class="next"><small>Next of the ten</small><a href="${esc(story(next.id))}" dir="auto">${esc(said(next))}</a></p>` : ""}</article>`);
  }
  const html = (h) => { if (h === drawn) return; drawn = h; const y = box.scrollTop, f = document.activeElement?.closest?.(".one [data-do]")?.dataset, field = document.activeElement?.id === "idea"; box.innerHTML = h; box.scrollTop = y; if (field) box.querySelector("#idea")?.focus({ preventScroll: true }); else if (f) box.querySelector(`[data-do="${f.do}"]${f.v ? `[data-v="${f.v}"]` : ""}`)?.focus({ preventScroll: true }); };
  const ask = () => `<section class="ask" aria-label="Ask Claude"><h2 tabindex="-1">Ask Claude</h2>${parts.choice("mode", [["help", ctx.isGuest() ? "Explain it to me" : "Does it help me?"], ["idea", "I have an idea"]], mode, "What do you want to know")}
      ${mode === "idea" ? `<label class="unseen" for="idea">Your idea</label><textarea id="idea" rows="3" dir="auto" placeholder="Say your idea. One sentence is enough.">${esc(idea)}</textarea>` : ""}<div class="do start">${word("Open Claude", { act: "claude", href: claudeUrl(prompt()), out: true, cls: "big" })}</div><div class="do start">${word("Copy the prompt", { act: "copyask" })}</div>
      <details><summary>See what Claude gets</summary><pre dir="auto">${esc(prompt())}</pre></details>${ctx.isGuest() ? "" : `<p class="fine">${ctx.source.BACKUP ? "Keeping it in Saved needs your PC." : lost ? esc(lost) : "It is kept in Saved too, here and on your PC."}</p>`}</section>`;
  async function keep(m, text) { if (ctx.isGuest() || ctx.source.BACKUP) return; try { await D.post("/api/news/save", { item: raw(it), mode: m, idea: text }); } catch (e) { return e; } await D.loadSaved(); return true; }
  /** what he asks Claude is kept too; when it is not, he hears it, and the page goes on saying it */
  async function asked() { const r = await keep(mode, mode === "idea" ? idea : ""); lost = r?.message ? `It is not in Saved. ${r.message}` : ""; if (lost) ctx.say(lost); draw(); }
  box.addEventListener("input", (e) => { if (e.target.id !== "idea") return; idea = e.target.value; box.querySelector('[data-do="claude"]').href = claudeUrl(prompt()); box.querySelector(".ask pre").textContent = prompt(); drawn = ""; });
  parts.on(el, {
    ask() { asking = !asking; draw(); if (asking) { const s = box.querySelector(".ask"); s.scrollIntoView({ block: "center", behavior: ctx.less() ? "auto" : "smooth" }); } }, mode(n) { mode = n.dataset.v; draw(); if (mode === "idea") box.querySelector("#idea")?.focus({ preventScroll: true }); },
    claude() { asked(); }, async copyask() { await ctx.copy(prompt(), "Copied. Put it into Claude."); asked(); }, link: () => ctx.copy(it.url, "The link is copied."),
    async save(n) { if (Date.now() - pressed < 600) return; pressed = Date.now(); if (ctx.source.BACKUP) { ctx.say(ctx.source.REASON.save); return; } n.setAttribute("aria-busy", "true"); const had = D.savedPlain(it.id); if (had) { try { await D.post("/api/news/unsave", { key: had.key }); await D.loadSaved(); ctx.say("It is no longer saved."); } catch (e) { ctx.say(e.message); } } else { const r = await keep("help", ""); ctx.say(r === true ? "Saved, for later and for Claude." : r?.message || ""); } draw(); },
    gone() { if (S.gone.has(it.id)) { D.back(it.id); ctx.say("It may come again."); } else { D.wipe(it.id); navigator.vibrate?.(12); ctx.say("Gone. It never comes again."); } draw(); },
  });
  return { el, enter(at) { if (at.id !== id) { asking = false; mode = "help"; idea = lost = ""; drawn = ""; } id = at.id; if (at.more === "ask") asking = true; draw(); if (at.more === "ask") requestAnimationFrame(() => box.querySelector(".ask")?.scrollIntoView({ block: "center" })); const n = S.byId.get(id); if (n) D.tell(id); document.title = `${n ? tidy(view(n).title, 60) : "Story"} · MK News`; },
    update() { if (document.activeElement?.id !== "idea") draw(); }, key(e) { if (e.key === "Escape") { ctx.back(); return true; } const l = D.ten(), i = l.findIndex((x) => x.id === id), to = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (to && i >= 0 && l[i + to]) { ctx.go(story(l[i + to].id)); return true; } if (e.key === "Delete") { box.querySelector('[data-do="gone"]')?.click(); return true; } return false; } };
}
const raw = (r) => ({ id: r.id, title: r.title, url: r.url, source_name: r.source_name, published: r.published, summary: r.summary || "", kind: r.kind });

// ---------- every story, by topic, found by typing. Beside the list (PC) the picture of the story under the hand
export function createTopics(ctx, el) {
  const { D, S, esc, word, parts, count } = ctx; let t = "", q = "", sig = "", shown = "";
  el.innerHTML = `<div class="scroll all" data-scroll><header><h1 tabindex="-1"></h1><p class="sum"></p><nav class="topics start" aria-label="Topics"></nav></header><div class="body"><div class="list"></div><aside class="peek" aria-hidden="true"></aside></div><footer class="week"></footer></div>`;
  const box = el.firstChild, h1 = el.querySelector("h1"), sum = el.querySelector(".sum"), nav = el.querySelector(".topics"), peek = el.querySelector(".peek"), week = el.querySelector(".week");
  const list = parts.list(el.querySelector(".list"), { open: () => "link", more: (r) => { if (r.group === "prices") ctx.go(topic("prices")); else ctx.go(story(r.id, "ask")); }, moreWord: "Ask", label: "Stories", score: () => 1, empty: "No story here." });
  /** newest first, a line for each day; the many small steps of prices are one row a day until he asks for them */
  function rows(items) {
    const out = []; let day = "", at = null; for (const it of [...items].sort((a, b) => toMs(b.published) - toMs(a.published))) { const r = rowOf(it, S.told.has(it.id)); if (r.day !== day) { day = r.day; at = null; }
      if (it.kind === "price" && !q && t !== "prices") { if (at) { at.n++; at.names.push(said(it).replace(/ costs .*$/, "")); continue; } at = { id: `prices-${day}`, n: 1, names: [said(it).replace(/ costs .*$/, "")], group: day, href: topic("prices"), more: false }; out.push(at); continue; } out.push({ ...r, group: day }); }
    for (const r of out) if (r.names) { r.name = `${count(r.n, "price")} changed`; r.note = [...new Set(r.names)].slice(0, 5).join(", "); r.end = ""; } return out;
  }
  function draw() {
    const items = searched(S.items, { topic: t, query: q }).filter((i) => q || !S.gone.has(i.id)), T = topicsOf(S.items), away = !q ? S.items.filter((i) => S.gone.has(i.id) && (!t || TOPIC[t].test(i))).length : 0;
    h1.textContent = q ? "Found" : t ? TOPIC[t].label : "Every story"; sum.innerHTML = S.items.length ? `${esc(count(items.length, "story", "stories"))}${q && t ? ` in ${esc(TOPIC[t].label)}` : ""} of the last thirty days. ${away ? `${away} you sent away. ` : ""}${esc(ctx.updated())} ${word(S.status?.refreshing || S.checking ? "Looking" : "Look now", { act: "refresh", cls: "small" })}` : "";
    nav.innerHTML = `${word("All", { href: topic(""), cls: t ? "" : "here" })}${T.map((x) => word(x.label, { href: topic(x.id), cls: x.id === t ? "here" : "", label: `${x.label}, ${x.n}` })).join("")}${ctx.isGuest() ? "" : word(`Saved${S.saved.length ? ` ${S.saved.length}` : ""}`, { href: "#/saved" })}`; nav.querySelector(".here")?.setAttribute("aria-current", "page");
    const next = `${t}|${q}|${S.told.size}|${S.items.length ? "" : ctx.nothing()[1]}|${S.feedAt}|${items.length}|${S.items.length}`; if (next !== sig) { sig = next; if (!S.items.length) { const [, body] = ctx.nothing(); list.set([]); el.querySelector(".list").innerHTML = `<p class="says">${esc(body)}</p>`; } else { list.set(rows(items)); look(); } }
    const c = S.charts, src = Object.entries(c?.sources || {}).filter(([k]) => k !== "github").sort((a, b) => b[1] - a[1]); week.innerHTML = src.length && !q ? `<h2>This week</h2><p>${src.slice(0, 9).map(([k, n]) => `<span><b class="num">${n}</b> ${esc(k.replace(/-/g, " "))}</span>`).join(" ")}</p><p class="fine">Public sources only: the labs' own pages, status pages, release notes, papers, forums and open code.</p>` : "";
  }
  const look = () => { if (ctx.phone()) return; const r = list.chosen || list.rows.find((x) => thumbOf(S.byId.get(x.id) || {}).kind === "photo") || list.rows[0], it = r && S.byId.get(r.id); if ((r?.id || "") === shown) return; shown = r?.id || ""; peek.innerHTML = it ? `${picture(it)}<p dir="auto">${esc(view(it).why || view(it).line).slice(0, 320)}</p>` : ""; };
  el.addEventListener("pointermove", look, { passive: true }); el.addEventListener("focusin", look); parts.on(el, { refresh: () => ctx.refresh() });
  return { el, enter(at, how) { if (t !== at.topic) { t = at.topic; if (how !== "find") box.scrollTo(0, 0); } if (how !== "back" && how !== "find") q = ""; draw(); }, update() { sig = sig.replace(/\|\d+\|(\d+\|\d+)$/, (m, x) => `|${S.feedAt}|${x}`); draw(); },
    find(text) { q = text; box.scrollTo(0, 0); draw(); list.find(text); look(); return { n: list.rows.length }; }, pick: (e) => list.key(e), key: (e) => { const used = e.key !== "Escape" && list.key(e); if (used) look(); return used; } };
}

// ---------- what others build: ten lists
const LISTS = [["today", "Today"], ["week", "This week"], ["rising", "New and rising"], ["mcp", "MCP"], ["claude-code", "Claude Code"], ["ai-agents", "Agents"], ["text-to-speech", "Voice"], ["video-generation", "Video"], ["remotion", "Remotion"], ["llm-tools", "Model tools"]];
export function createRepos(ctx, el) {
  const { D, S, esc, parts, word } = ctx; let which = "today", sig = "";
  el.innerHTML = `<div class="scroll all" data-scroll><header><h1 tabindex="-1">What others build</h1><p class="sum"></p><div class="topics"></div></header><div class="list"></div></div>`; const sum = el.querySelector(".sum"), pickers = el.querySelector(".topics"), node = el.querySelector(".list");
  const list = parts.list(node, { open: () => "link", more: (r) => ctx.go(story(r.id, "ask")), moreWord: "Ask", label: "Repos", empty: "Nothing in this list now." });
  function draw() {
    if (S.repos[which] === undefined) D.loadRepos(which); const items = S.repos[which], lang = S.charts?.trending_languages || [], when = { today: "today", week: "this week" }[which] || "";
    sum.innerHTML = which === "today" && lang.length ? `Written in ${lang.slice(0, 5).map((l) => `${esc(l.language)} <b class="num">${l.count}</b>`).join(", ")}.` : ""; pickers.innerHTML = parts.choice("which", LISTS, which, "Which list");
    const next = `${which}|${items ? items.map((i) => i.id).join() : items}`; if (next === sig) return; sig = next; if (!items) { list.set([]); node.innerHTML = items === false ? `<p class="says">${esc(S.offline ? ctx.nothing()[1] : "The list did not come. Try again in a while.")}</p>` : `<p class="says wait">The list is on its way.</p>`; return; }
    list.set(items.map((r) => { const m = r.metrics || {}, [owner, ...name] = r.title.split("/"); return { id: r.id, name: name.join("/") || owner, note: r.summary || owner, end: m.stars_period ? `+${compact(m.stars_period)}${when ? ` ${when}` : ""}` : m.stars ? `${compact(m.stars)} stars` : "", href: story(r.id), search: `${r.title} ${r.summary || ""} ${m.language || ""}` }; }));
  }
  parts.on(el, { which(n) { which = n.dataset.v; draw(); pickers.querySelector(`[data-v="${CSS.escape(which)}"]`)?.focus({ preventScroll: true }); } });
  return { el, enter: draw, update: (w) => { if (["repos", "charts", "fresh", "all"].includes(w)) draw(); }, key: (e) => e.key !== "Escape" && list.key(e) };
}

// ---------- what he keeps for Claude
export function createSaved(ctx, el) {
  const { D, S, esc, word, parts } = ctx; el.innerHTML = `<div class="scroll all" data-scroll></div>`; const box = el.firstChild;
  function draw() {
    if (ctx.isGuest()) { ctx.go("#/settings", { swap: true }); return; }
    box.innerHTML = `<header><h1 tabindex="-1">Saved</h1><p class="sum">${S.saved.length ? "What you kept for later and what you asked Claude. Any Claude or Codex session on your PC can read it too, in the file <b>for-claude.md</b>." : !S.looked ? S.offline ? "Your PC is not answering. What you saved is there." : "Asking your PC." : "Nothing is saved yet. On any story: Save it, or Ask Claude, and it waits here."}</p></header>
      <div class="kept">${S.saved.map((e, i) => `<article data-key="${esc(e.key)}"><h2 dir="auto"><a href="${esc(S.byId.has(e.item?.id) ? story(e.item.id) : web(e.item?.url) || "#/saved")}">${esc(tidy(e.item?.title, 200))}</a></h2><p>${esc(e.item?.source_name || "")}, saved ${esc(ago(e.at))}${e.mode === "idea" ? ", with an idea" : ""}</p>${e.idea ? `<p class="idea" dir="auto">${esc(e.idea)}</p>` : ""}<div class="do start">${word("Open Claude", { href: claudeUrl(promptFor(e.item, e.mode, e.idea)), out: true })}${word("Copy the prompt", { act: "copy", data: { i } })}${word("Let it go", { act: "drop", off: ctx.source.BACKUP ? ctx.source.REASON.save : "" })}</div></article>`).join("")}</div>`;
  }
  parts.on(el, { copy: (n) => { const e = S.saved[Number(n.dataset.i)]; if (e) ctx.copy(promptFor(e.item, e.mode, e.idea), "Copied. Put it into Claude."); }, async drop(n) { if (n.getAttribute("aria-disabled")) { ctx.say(ctx.source.REASON.save); return; } const a = n.closest("article"); a.classList.add("goes"); try { await D.post("/api/news/unsave", { key: a.dataset.key }); await D.loadSaved(); } catch (e) { a.classList.remove("goes"); ctx.say(e.message); } } });
  return { el, enter() { draw(); D.loadSaved(); }, update: (w) => { if (["saved", "feed", "fresh", "all"].includes(w)) draw(); }, key(e) { if (e.key === "Escape") { ctx.back(); return true; } return false; } };
}
export { rowOf, web };
