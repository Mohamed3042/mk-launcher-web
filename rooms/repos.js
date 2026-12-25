// His projects on GitHub. On the skin: the flank of something huge, one plate for each project. One place down is the next one, one column to the left ten further. He draws the hide along;
// the plate that comes to the place opens like a hatch, and beside it stand its name, what was done there, its page and its code. A glow under an edge = how much was done in 30 days. As a list: everything at once. #/repos/<name>/days = day by day.
import { dense } from "../body/room.js";
import { appOfRepo, lineOf } from "../body/store.js";
import { ago, count, dayKey, dayName, clock, date, repoWords } from "../body/words.js";
import { monthOf, waysOf } from "../sheets-rules.js";
import { some, SORTS, FILTERS, lineUp, fits, seen, stateLine, facts, daysOf } from "./repos-rules.js";

const MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export default {
  async matter(stage, room) { room.waiting(); let m = null, act = null; try { const [{ mount }, { default: flank }] = await Promise.all([import("../matter/host.js"), import("../matter/flank.js")]); act = flank(); const free = act.free; act.free = (S) => { free.call(act, S); room.left(); }; m = await mount(stage, act, { el: room.hold, room }); } catch (e) { console.error(e); } room.joined(m && act, stage); return m; },
  open(ctx) {
    const { el, store, s, act, parts, go } = ctx, { word, choice, says } = parts, esc = ctx.words.esc;
    let sort = ctx.device.get("repos.sort", "recent"), filter = "all", text = "", row = [], pick = 0, id = "", listed = false, open = "", day = "", month = false, skin = null, stage = null, bare = false, was = "", shown = {}, live = null;
    if (!SORTS.some(([k]) => k === sort)) sort = "recent";
    const plain = dense(ctx, { title: "Repos", needs: "github", kind: "repo", rows, open: () => "link", more: (r) => go({ place: "repos", sub: [r.id, "days"], list: true }), moreWord: "Changes", empty: "No repos here.", top: () => orders() });
    el.insertAdjacentHTML("afterbegin", `<h1 class="unseen" tabindex="-1">Repos</h1><div class="hold"><input class="unseen" type="range" min="0" max="0" value="0" step="1" aria-label="Which repo" aria-orientation="vertical"><div class="beside"><div class="one"></div><div class="orders"></div></div></div><div class="scroll days" data-scroll hidden></div>`);
    const [title, hold, days] = el.children, range = hold.querySelector("input"), one = hold.querySelector(".one"), order = hold.querySelector(".orders"), put = (node, key, html) => { if (shown[key] === html) return false; shown[key] = html; node.innerHTML = html; return true; };
    const all = () => s.github?.repos || [], byName = (n) => all().find((r) => r.name === n), siteOf = (r) => r.pages || r.homepage || "";

    // ---- what both forms say
    function orders() { return store.missing("github") ? "" : `${choice("sort", SORTS, sort, "In which order")}${choice("filter", FILTERS, filter, "Which ones")}<p class="state">${esc(stateLine(s.github))}${listed && all().length >= 100 ? " The 100 last touched." : ""} ${word("Ask GitHub again", { act: "refresh", cls: "small", off: ctx.backup ? "This needs your PC" : "" })}</p>`; }
    function ways(r, more = true) {
      const app = appOfRepo(s, r), out = waysOf({ ...r, pages: siteOf(r) }, app).map((w, i) => (w.to === "site" ? word("Open the site", { href: w.url, out: true, cls: i ? "" : "main" }) : w.to === "app" ? word("Open the app", { act: "app", cls: i ? "" : "main", data: { app: w.app.id } }) : word("Code", { href: w.url, out: true, cls: i ? "" : "main" })));
      return out.join("") + (more ? word("All changes", { href: ctx.write("repos", [r.name, "days"], listed) }) : app ? word("About the app", { href: ctx.write("thing", [app.id]) }) : "");
    }

    // ---- as a list
    function rows() { return lineUp(all(), { sort, filter }).map(({ repo: r, group }) => ({ id: r.name, name: repoWords(r.name), note: lineOf(seen(r)[0] || {}) || r.description || "", end: sort === "busy" ? (r.commits_30d ? count(r.commits_30d, "change") : "quiet") : ago(r.pushed), href: siteOf(r) || r.url, out: true, group, quiet: r.archived || !(r.commits_30d || dayKey(r.pushed) === dayKey(Date.now())), search: `${r.name} ${r.description || ""} ${r.language || ""} ${seen(r).slice(0, 3).map(lineOf).join(" ")}` })); }

    // ---- the one under the finger
    function beside(how = "") {
      const r = row[pick], why = store.missing("github"); id = r?.name || "";
      if (!r) { put(one, "one", why ? says(why, why === "wait" || why === "offline" ? "" : store.error("github")?.message || "") : `<h2>Nothing here</h2><p class="facts">${text ? "No repo like that." : filter === "all" ? "No repos yet." : "None of your repos is like that."}</p>`); return; }
      const lines = some(r), when = lines.length ? dayName(dayKey(lines[0].date)) : "", name = repoWords(r.name), long = Math.max(...name.split(" ").map((w) => w.length));
      const other = put(one, "one", `<h2 dir="auto"${long > 11 ? ` class="long"` : ""}>${esc(name)}</h2>${lines.length ? `<p class="day-of">${esc(when)}</p><ul>${lines.map((c) => `<li dir="auto">${esc(lineOf(c))}</li>`).join("")}</ul>` : r.description ? `<p class="day-of" dir="auto">${esc(r.description)}</p>` : ""}<p class="facts">${facts(r).map((f) => `<span>${esc(f)}</span>`).join(" ")}</p><div class="do start">${ways(r)}</div>`);
      range.max = 0; range.min = String(1 - row.length); range.value = String(-pick); range.setAttribute("aria-valuetext", `${name}. ${lines[0] ? lineOf(lines[0]) : ""}`);
      if (other && how && !ctx.less()) { live?.cancel(); live = one.firstChild.animate([{ fontStretch: "72%", opacity: 0.35 }, { fontStretch: "134%", opacity: 1, offset: 0.55 }, { fontStretch: "122%" }], { duration: 340, easing: "cubic-bezier(.2,.8,.2,1)" }); }
    }
    function line(keep = true) { // his repos in the order he wants, on the flank
      row = lineUp(all(), { sort, filter }).map((x) => x.repo); if (text) row = row.map((r) => [r, fits(r, text)]).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]).map((x) => x[0]);
      const at = keep && id ? row.findIndex((r) => r.name === id) : 0; pick = Math.max(0, at);
      const list = row.map((r) => ({ id: r.name, work: r.commits_30d || 0 })), sig = JSON.stringify([list, pick]); if (skin && sig !== was) { was = sig; skin.set(list, pick); } beside();
    }
    function choose(i) { i = Math.max(0, Math.min(row.length - 1, i)); if (i === pick) return; if (skin) skin.go(i); else { pick = i; beside("step"); } }

    // ---- day by day
    function daily() {
      const r = byName(open); if (!r) { put(days, "days", store.missing("github") ? says(store.missing("github")) : `<h2 class="date">Gone</h2><p>This repo is not in the list any more.</p>${word("All repos", { href: ctx.write("repos", [], listed), cls: "start" })}`); return; }
      const list = daysOf(r), at = Math.max(0, list.findIndex((d) => d.key === day)), d = list[at], name = repoWords(r.name); if (!d) { put(days, "days", `<p class="who" dir="auto">${esc(name)}</p><h2 class="date">Nothing yet</h2><div class="do start">${ways(r, false)}</div>`); return; }
      day = d.key; const [y, m] = d.key.split("-").map(Number), have = new Set(list.map((x) => x.key)), now = dayKey(Date.now()), grid = monthOf(d.key, r.days || {}), top = Math.max(4, ...grid.map((c) => c?.work || 0));
      const cells = !month ? "" : grid.map((c) => (!c ? "<i></i>" : c.key > now ? `<span class="none">${c.n}</span>` : have.has(c.key) ? `<button type="button" data-do="day" data-v="${c.key}" style="--n:${Math.min(1, 0.35 + (0.65 * c.work) / top).toFixed(2)}" aria-pressed="${c.key === d.key}" aria-label="${esc(date(`${c.key}T12:00`))}, ${c.work ? count(c.work, "change") : "some changes"}">${c.n}</button>` : `<span${c.work ? ` class="did" title="${count(c.work, "change")}"` : ""}>${c.n}</span>`)).join("");
      const out = (r.releases || []).map((x) => `<li><a href="${esc(x.url)}" target="_blank" rel="noopener" dir="auto">${esc(x.name || x.tag)}</a> <small>${esc(ago(x.date))}</small></li>`).join("");
      const lines = d.lines.map((c) => `<li><a href="${esc(c.url || r.url)}" target="_blank" rel="noopener" dir="auto">${esc(lineOf(c))}</a> <small class="num">${c.times > 1 ? `${c.times} times, last ` : ""}${esc(clock(c.date))}</small></li>`).join(""), hid = d.quiet ? `${count(d.quiet, d.lines.length ? "more change" : "change")} you would not notice.` : "", far = d.more ? `${count(d.more, d.lines.length || d.quiet ? "more change" : "change")} of this day ${d.more === 1 ? "is" : "are"} on GitHub only.` : "";
      put(days, "days", `<div class="page"><p class="who" dir="auto">${esc(name)}</p><h2 class="date">${esc(dayName(d.key))}</h2><div class="steps start">${word("Newer", { act: "newer", off: at > 0 ? "" : "This is the newest day" })}${word("Older", { act: "older", off: at < list.length - 1 ? "" : "This is the oldest day" })}${list.length > 1 ? word("Another day", { act: "month", cls: month ? "here" : "" }) : ""}</div>${month ? `<div class="month"><h3>${MONTH[m - 1]} ${y}</h3><div class="grid num"><b>S</b><b>M</b><b>T</b><b>W</b><b>T</b><b>F</b><b>S</b>${cells}</div></div>` : ""}${lines ? `<ol>${lines}</ol>` : ""}${hid || far || !lines ? `<p class="hid">${esc([hid, far].filter(Boolean).join(" ") || `Touched ${ago(r.pushed)}. Nothing to tell.`)}</p>` : ""}</div>`
        + `<div class="about">${r.description ? `<p dir="auto">${esc(r.description)}</p>` : ""}<p class="facts">${facts(r).map((f) => `<span>${esc(f)}</span>`).join(" ")}</p>${out ? `<h3>Released</h3><ol>${out}</ol>` : ""}<div class="do start">${ways(r, false)}${word("All changes", { href: `${r.url}/commits`, out: true })}</div></div>`);
    }
    function turnDay(step) { const list = daysOf(byName(open)), at = list.findIndex((d) => d.key === day), next = list[at + step]; if (!next) return false; day = next.key; daily(); if (!ctx.less()) days.querySelector(".page").animate([{ transform: `translateX(${step * 26}px)`, opacity: 0.2 }, { transform: "none", opacity: 1 }], { duration: 260, easing: "cubic-bezier(.16,1,.3,1)" }); return true; }
    let from = null; days.addEventListener("pointerdown", (e) => { from = e.pointerType === "mouse" ? null : [e.clientX, e.clientY]; }, { passive: true }); days.addEventListener("pointerup", (e) => { if (!from) return; const x = e.clientX - from[0], y = e.clientY - from[1]; from = null; if (Math.abs(x) > 80 && Math.abs(x) > 2 * Math.abs(y)) turnDay(x < 0 ? 1 : -1); }, { passive: true }); days.addEventListener("pointercancel", () => { from = null; });

    // ---- which of the three stands there
    function stand() {
      const list = listed || bare; el.classList.toggle("bare", bare && !listed); days.hidden = !open; plain.show(list && !open); hold.hidden = list || !!open; if (list && !open) title.remove(); else if (!title.isConnected) el.prepend(title);
      title.textContent = open ? repoWords(open) : "Repos"; if (stage) { const away = !!open && ctx.phone(); stage.canvas.style.setProperty("--dim", open ? (away ? "0" : ".8") : "1"); if (skin) { skin.far = away; if (!away) skin.wake(); } }
    }
    function draw() { put(order, "order", orders()); if (open) daily(); else if (listed || bare) plain.draw(); line(); }
    const again = (first) => { shown.order = null; put(order, "order", orders()); if (listed || bare) plain.draw(); line(!first); };
    parts.on(el, { sort: (n) => { sort = n.dataset.v; ctx.device.set("repos.sort", sort); again(true); }, filter: (n) => { filter = n.dataset.v; again(false); }, refresh: (n) => { if (n.getAttribute("aria-disabled")) ctx.say(`${n.title}.`); else act.repos(); }, app: (n) => act.press(n.dataset.app), month: () => { month = !month; daily(); if (month) days.querySelector(".grid button[aria-pressed=true]")?.focus({ preventScroll: true }); }, day: (n) => { day = n.dataset.v; daily(); }, newer: () => turnDay(-1), older: () => turnDay(1) });
    range.addEventListener("input", () => choose(-Number(range.value)));
    const best = () => { const r = row[pick]; if (!r) return false; const w = waysOf({ ...r, pages: siteOf(r) }, appOfRepo(s, r))[0]; if (w.to === "app") act.press(w.app.id); else act.tab(w.url); return true; };
    const STEP = { ArrowDown: 1, ArrowUp: -1, ArrowLeft: 10, ArrowRight: -10, PageDown: 10, PageUp: -10, Home: -1e6, End: 1e6 }; // as the plates lie

    return {
      hold,
      waiting() { el.classList.add("waiting"); }, left() { if (skin) this.joined(null, stage); },
      joined(a, st) { el.classList.remove("waiting"); stage = st; skin = a || null; bare = !a; was = ""; if (skin) { skin.onpick = (i) => { pick = i; beside("step"); if (st.hand.touch) navigator.vibrate?.(4); }; skin.onopen = () => { if (row[pick]) go({ place: "repos", sub: [row[pick].name, "days"] }); }; } stand(); line(); if (bare) plain.draw(); },
      enter({ sub, list }) { const next = sub[1] === "days" ? sub[0] : ""; if (next !== open) { day = ""; month = false; days.scrollTop = 0; } open = next; listed = !!list; if (sub[0] && sub[0] !== id) { id = sub[0]; if (!byName(id) ? false : !lineUp(all(), { sort, filter }).some((x) => x.repo.name === id)) filter = "all"; } stand(); draw(); document.title = `${open ? repoWords(open) : "Repos"} · MK Launcher`;
        if (sub[0] && !open && listed) { const n = [...plain.el.querySelectorAll(".row")].find((x) => plain.list.rows[Number(x.dataset.i)]?.id === sub[0]); n?.scrollIntoView({ block: "center" }); n?.querySelector(".row-main").focus({ preventScroll: true }); } },
      update(news) { if (["github", "apps", "online"].some((n) => news.has(n))) draw(); },
      find(q) { if (open) { if (q) go({ place: "repos", sub: [], list: listed }, { swap: true }); else return { n: 0, kind: "repo" }; } if (listed || bare) return plain.find(q); const had = text; text = q.trim(); if (text !== had) { if (!text) { const keep = id; line(true); id = keep; } else line(false); } return { n: row.length, kind: "repo" }; },
      pick: (e) => (listed || bare ? plain.pick(e) : best()),
      key(e) {
        if (e.key === "Escape") return false; const step = STEP[e.key];
        if (open) { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { turnDay(e.key === "ArrowRight" ? 1 : -1); return true; } return false; }
        if (listed || bare) return plain.key(e); if (step) { choose(skin && Math.abs(step) < 99 ? skin.on(step) : pick + step); return true; }
        if (e.key === "Enter" && !document.activeElement?.closest?.("a, button, input:not([type=range]), summary") || e.key === "Enter" && e.target.closest?.("#seek")) { if (e.shiftKey && row[pick]) go({ place: "repos", sub: [row[pick].name, "days"] }); else best(); return true; } return false;
      },
      leave() { if (text) { text = ""; line(true); } },
    };
  },
};
