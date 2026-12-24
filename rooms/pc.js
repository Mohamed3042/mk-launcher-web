// His PC. The inside of his own black coat: a folder in each pocket, and one deep one for what can be started; hardly any light, and it goes where his hand is. Reach in, and he looks down
// into the pocket: its rim above, his files on black. #/pc/<folder>/<path...> = a folder or a file, #/pc/programs = the deep one. Files are only read here. As a list: everything at once, no wall.
import { list as makeList } from "../body/parts.js";
import { player } from "../body/player.js";
import { lastOpened } from "../scenes-rules.js";
import { ago, ms, date, size } from "../body/words.js";
import { layout, hang, fit, lots, sorted, steps, kindOf, inside, machines, DEEP } from "./pc-rules.js";

export default {
  async matter(stage, room) { if (room.closed) return room.joined(null, stage), null; room.waiting(); let m = null, act = null; try { const [{ mount }, { default: wall }] = await Promise.all([import("../matter/host.js"), import("../matter/pc.js")]); act = wall(); act.free = () => room.left(); m = await mount(stage, act, { el: room.wall, room }); } catch (e) { console.error(e); } room.joined(m && act, stage); return m; },
  open(ctx) {
    const { el, store, s, act, parts, go } = ctx, { word, says } = parts, esc = ctx.words.esc, write = (sub) => ctx.write("pc", sub, listed), closed = ctx.backup;
    let places = [], sub = [], listed = false, text = "", skin = null, stage = null, bare = false, turn = 0, shown = {}, now = null, went = ""; const had = new Map(); // folder -> what lay in it
    el.innerHTML = `<h1 class="unseen" tabindex="-1">PC</h1><div class="wall"><nav aria-label="Pockets"></nav><div class="fell"></div></div><div class="scroll in" data-scroll hidden><div class="way"></div><div class="rows"></div><div class="look"></div></div>`;
    const [title, wall, box] = el.children, nav = wall.firstChild, fell = wall.lastChild, [way, holder, look] = box.children, put = (node, key, html) => { if (shown[key] === html) return false; if (key === "look") still(); shown[key] = html; node.innerHTML = html; return true; };
    let playing = null, loud = true; const still = () => { playing?.free(); playing = null; }; // the one sound or film that is open
    const rows = makeList(holder, { label: "What lies in it", empty: "Empty.", nothing: () => (sub.length && sub[0] !== "programs" ? "Nothing like that in this folder." : "No program like that. Files are searched inside a folder."), open: (r, e) => (r.go ? "link" : r.app ? act.press(r.app, { from: e.clientX ? { x: e.clientX, y: e.clientY } : null }) : act.program(r.program)), more: (r) => (r.app ? go({ place: "thing", sub: [r.app] }) : r.file && act.file(...r.file)), moreWord: "Details" });
    const roots = () => (s.pc?.roots || []).slice(0, DEEP), pocketOf = (id) => (id === "programs" ? DEEP : lots(roots())[Math.max(0, roots().findIndex((r) => r.id === id))] ?? 0), rootOf = (id) => (s.pc?.roots || []).find((r) => r.id === id), nameOf = (id) => (id === "programs" ? "Programs" : rootOf(id)?.name || "This folder"), here = () => (text && !sub.length ? ["programs"] : sub), onPc = () => !!s.client.pc;

    // ---- the wall
    let eye = { z: 1, y: 0 }; // from where he looks at it: further away when a line stands above it
    function pockets() {
      const why = store.missing("pc"), all = roots(), H = innerHeight, W = innerWidth, spot = layout(W / H), pic = hang(W / H), px = (x) => W / 2 + x / eye.z * H, py = (y) => (0.5 - (y - eye.y) / eye.z) * H; places = lots(all);
      const one = (i, id, name) => { const [x, y, w, h, nx, ny, nw] = spot[i], left = Math.round(px(x - w)), top = Math.round(py(y + h)), wide = Math.round(nw / eye.z * H), letter = W < 700 ? 8.1 : Math.min(13, Math.max(9.2, W * 0.0073)), long = i !== DEEP && (Math.max(...name.split(/\s+/).map((t) => t.length)) * letter > wide * 1.12 || name.length * letter > wide * 2); // the name lies on the cloth, as wide as the pocket allows
        return `<a class="pocket${i === DEEP ? " deep" : ""}" data-n="${i}" href="${esc(write([id]))}" style="left:${left}px;top:${top}px;width:${Math.round(w * 2 / eye.z * H)}px;height:${Math.round(h * 2 / eye.z * H)}px;--bx:${Math.round(px(pic.x)) - left}px;--by:${Math.round(py(pic.y)) - top}px"><span dir="auto"${long ? ` class="long"` : ""} style="left:${Math.round(px(nx)) - left}px;top:${Math.round(py(ny)) - top}px;max-width:${Math.round(wide * 1.12)}px">${esc(name)}</span></a>`; };
      const down = machines(s.apps, s.status, s.history).filter((m) => m.fell), a = down[0];
      put(fell, "fell", closed ? `<h2>Shut</h2><p>Programs and folders live on your PC.</p>` : why && !all.length ? says(why, why === "wait" || why === "offline" ? "" : store.error("pc")?.message || "") : a ? `<p><b dir="auto">${esc(a.app.name)}</b> fell by itself ${esc(ago(a.fell))}.${down.length > 1 ? ` ${down.length - 1} more fell.` : ""}</p>${s.canStart[a.app.id] ? word("Start again", { act: "wake", data: { app: a.app.id }, cls: "small" }) : word("Look at it", { href: ctx.write("thing", [a.app.id]), cls: "small" })}` : "");
      if (!wall.hidden) { const r = fell.getBoundingClientRect(), beside = W / H >= 0.85 && r.right < W * 0.24 && r.bottom < H * 0.15, foot = document.getElementById("foot")?.getBoundingClientRect(); eye = fit(W / H, r.height && !beside ? (r.bottom + 16) / H : 0, foot?.height ? (H - foot.top) / H : 0); /* on a wide window the line stands in the black beside the shoulder */ for (const [k, v] of [["--hx", px(pic.x)], ["--hy", py(pic.y)], ["--hw", pic.w / eye.z * H], ["--hh", pic.h / eye.z * H]]) el.style.setProperty(k, `${Math.round(v)}px`); }
      put(nav, "nav", closed ? "" : all.map((r, i) => one(places[i], r.id, r.name)).join("") + (s.pc ? one(DEEP, "programs", "Programs") : ""));
      skin?.fit(eye); skin?.set(closed || !s.pc ? [] : [...places, DEEP]); // without its name a pocket is shut, the deep one too
    }
    const hot = (n) => skin?.hot(n); for (const [n, on] of [["pointerover", 1], ["focusin", 1], ["pointerout", 0], ["focusout", 0]]) nav.addEventListener(n, (e) => { const m = e.target.closest(".pocket"); if (!m) return; if (on) hot(Number(m.dataset.n)); else if (!m.contains(e.relatedTarget)) hot(-1); });
    nav.addEventListener("pointerdown", (e) => { const m = e.target.closest(".pocket"); if (m) hot(Number(m.dataset.n)); }, { passive: true });
    function reach(key) { // arrows on the wall: the next pocket in that direction
      const all = [...nav.children], from = all.indexOf(document.activeElement), d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[key]; if (!d || !all.length) return false; if (from < 0) { all[0].focus(); return true; }
      const mid = (n) => { const r = n.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [x, y] = mid(all[from]), hit = all.map((n) => { const [a, b] = mid(n), u = (a - x) * d[0] + (b - y) * d[1], v = Math.abs((a - x) * d[1]) + Math.abs((b - y) * d[0]); return [n, u > 12 ? u + v * 2.2 : 1e9]; }).sort((a, b) => a[1] - b[1])[0]; if (hit[1] < 1e9) hit[0].focus(); return true;
    }

    // ---- the deep one: the apps of this PC, then its programs
    const SAY = { up: "Running", starting: "Starting", down: "Asleep" };
    function programs() {
      const all = s.pc?.shortcuts || [], last = lastOpened(all, ctx.device.get("pcOpened", []), 12), row = (group) => (p) => ({ id: p.id, program: p.id, name: p.name, note: "", end: p.kind === "script" ? "script" : "", group, more: false, search: p.name });
      const mine = machines(s.apps, s.status, s.history).map((m) => ({ id: `app ${m.app.id}`, app: m.app.id, name: m.app.name, note: m.fell ? `Fell ${ago(m.fell)}` : m.app.about || "", end: SAY[m.state] || "", need: !!m.fell, quiet: m.state !== "up", group: m.fell ? "Fell by itself" : "Apps", search: `${m.app.name} ${m.app.about || ""}` }));
      return [...mine.filter((m) => m.need), ...last.map(row("Lately")), ...mine.filter((m) => !m.need), ...["Launchers", "Desktop", "Start menu"].flatMap((w) => all.filter((p) => p.where === w && !last.includes(p)).map(row(w))), ...all.filter((p) => !["Launchers", "Desktop", "Start menu"].includes(p.where) && !last.includes(p)).map(row("More"))];
    }

    // ---- a folder, a file
    const keyOf = (p) => p.join("/"), raw = (p, more = "") => `/api/files/raw?root=${encodeURIComponent(p[0])}&path=${encodeURIComponent(p.slice(1).join("/"))}${more}`;
    async function read(p) { const k = keyOf(p), mine = ++turn; try { const d = await ctx.ask(`/api/files?root=${encodeURIComponent(p[0])}&path=${encodeURIComponent(p.slice(1).join("/"))}`); had.set(k, { d, at: Date.now() }); } catch (e) { const old = had.get(k); had.set(k, { d: old?.d || null, at: 0, error: e }); } if (mine === turn && !el.hidden) stand(); }
    const known = (p) => { const up = had.get(keyOf(p.slice(0, -1)))?.d, name = p[p.length - 1]; return p.length < 2 ? null : up?.entries?.find((x) => x.name === name) || null; };
    /** what stands at this address: { dir: listing } or { file: entry } or { wait } or { error } */
    function lies(p) {
      const me = had.get(keyOf(p)); if (p.length < 2) return me?.d ? { dir: me.d, error: me.error } : me?.error ? { error: me.error } : { wait: p };
      const it = known(p); if (it && !it.dir) return { file: it }; if (me?.d) return { dir: me.d, error: me.error }; if (me?.error) return { error: me.error }; const up = had.get(keyOf(p.slice(0, -1))); if (!up) return { wait: p.slice(0, -1) }; if (up.error && !up.d) return { error: up.error }; if (up.d && !it && !up.d.truncated) return { gone: true }; return { wait: p };
    }
    function trail(p, name) { const parts_ = [word("PC", { href: write([]) }), ...p.slice(0, -1).map((x, i) => word(i ? x : nameOf(x), { href: write(p.slice(0, i + 1)) }))]; return `<div class="trail start">${parts_.join("")}</div><h2 dir="auto">${esc(name)}</h2>`; }
    function folder(p, d, error) {
      const list = sorted(d.entries); now = { p, files: list.filter((e) => !e.dir) }; put(way, "way", `${trail(p, p.length > 1 ? p[p.length - 1] : nameOf(p[0]))}<p class="state">${esc(inside(d))}${error ? ` <span class="need">${esc(error.message)} This is how it was.</span> ${word("Try again", { act: "again", cls: "small" })}` : ""}</p>`); put(look, "look", "");
      holder.hidden = false; const next = list.map((e) => ({ id: e.name, go: true, name: e.name, note: "", end: `${e.size} ${when(e.mtime)}`, ends: [e.dir ? "folder" : size(e.size), when(e.mtime)], href: write([...p, e.name]), quiet: false, dirs: e.dir, file: e.dir ? null : [p[0], [...p.slice(1), e.name].join("/")], more: !e.dir, moreWord: onPc() ? "Open" : "Open on PC" }));
      const sig = JSON.stringify([p, next.map((r) => [r.id, r.end])]); if (shown.rows !== sig) { shown.rows = sig; rows.set(next, { after: d.truncated ? `<p class="says">The rest is on your PC.</p>` : "" }); }
    }
    const when = (t) => (Date.now() - ms(t) < 6 * 86400e3 ? ago(t) : `${date(t)}${new Date(ms(t)).getFullYear() === new Date().getFullYear() ? "" : ` ${new Date(ms(t)).getFullYear()}`}`);
    function file(p, e) {
      const kind = kindOf(e.name), url = raw(p), list = now?.p && keyOf(now.p) === keyOf(p.slice(0, -1)) ? now.files : sorted(had.get(keyOf(p.slice(0, -1)))?.d?.entries).filter((x) => !x.dir), i = list.findIndex((x) => x.name === e.name), next = list[i + 1], prev = list[i - 1], to = (x) => write([...p.slice(0, -1), x.name]);
      holder.hidden = true; shown.rows = ""; put(way, "way", `${trail(p, e.name)}<p class="state">${esc(size(e.size))}, ${esc(when(e.mtime))}.</p><div class="do start">${word(onPc() ? "Open" : "Open on PC", { act: "open" })}${word("Download", { href: raw(p, "&download=1") })}${kind ? word("New tab", { href: url, out: true }) : ""}${prev ? word("Previous", { href: to(prev), data: { step: -1 } }) : ""}${next ? word("Next", { href: to(next), data: { step: 1 } }) : ""}</div>`);
      const alt = esc(e.name), html = kind === "image" ? `<img src="${esc(url)}" alt="${alt}" decoding="async">` : kind === "video" || kind === "audio" ? `<div class="plays"><${kind} src="${esc(url)}${kind === "video" ? "#t=0.001" : ""}" playsinline preload="metadata" aria-label="${alt}"></${kind}></div>` : kind === "pdf" ? says("wait", "Reading it.") : kind === "text" ? `<pre dir="auto" tabindex="0" aria-label="${alt}">${says("wait", "Reading it.")}</pre>` : `<p class="says">It can't be shown here. Open it on your PC, or download it.</p>`;
      if (!put(look, "look", `${html}<!-- ${esc(keyOf(p))} -->`)) return; if (kind === "text") words(url, e, p); if (kind === "pdf") paper(url, p, e.name); const plays = look.querySelector(".plays"); if (plays) { playing = player(plays.firstChild, { name: e.name, loud, onloud: (on) => { loud = on; }, whole: kind === "video" ? plays : null }); plays.append(playing.el); }
      look.querySelector("img, video, audio")?.addEventListener("error", () => { const at = look.firstElementChild; still(); taste(url).then(() => { at.outerHTML = `<p class="says">It can't be shown here. Open it on your PC, or download it.</p>`; }, (y) => { at.outerHTML = why(y, p); }); }, { once: true });
    }
    /** why it can not be shown: gone = a way back to where it lay, and that folder is read anew */
    function why(x, p) { if (x.status !== 404) return says(x.code === "offline" ? "offline" : "error", x.code === "offline" ? s.online === false ? "Your PC is not answering." : x.message : `It could not be shown. ${x.message}`); const list = had.get(keyOf(p.slice(0, -1))); if (list) list.at = 0; return gone(p); }
    function gone(p) { const up = p.length > 2 ? p[p.length - 2] : p.length > 1 ? nameOf(p[0]) : "PC"; return says("empty", `This ${/\.\w{1,5}$/.test(p[p.length - 1]) ? "file" : "folder"} is gone.`, ` ${word(`Back to ${up}`, { href: write(p.slice(0, -1)), cls: "small" })}`); }
    const taste = (url) => ctx.ask(url, { text: true, headers: { Range: "bytes=0-15" } }); // its first letters: is it there at all
    async function words(url, e, p) { const pre = look.querySelector("pre"); try { const t = await ctx.ask(url, { text: true, headers: { Range: "bytes=0-199999" } }); if (!t) { pre.outerHTML = says("empty", "This file is empty."); return; } pre.textContent = t; if (e.size > 200e3) pre.insertAdjacentHTML("afterend", `<p class="says">This is its beginning, ${size(200e3)} of ${size(e.size)}.</p>`); } catch (x) { pre.outerHTML = why(x, p); } }
    async function paper(url, p, name) { const at = look.firstElementChild; try { await taste(url); at.outerHTML = `<iframe src="${esc(url)}#toolbar=0&amp;navpanes=0&amp;view=FitH" title="${esc(name)}"></iframe>`; } catch (x) { at.outerHTML = why(x, p); } }

    // ---- which of them stands there
    function stand() {
      if (closed) listed = false; const p = here(), open = p.length > 0 && !closed, plain = listed; el.classList.toggle("bare", bare); el.classList.toggle("reached", open); wall.hidden = plain || open; pockets(); box.hidden = !(open || plain) || closed;
      const key = keyOf(p); if (skin) { const i = !open ? -1 : pocketOf(p[0]); if (went !== key && went && open && skin.inside === i) skin.gulp(); skin.open(i); } if (went !== key) { went = key; box.scrollTop = 0; if (!ctx.less() && open) for (const n of [way, holder, look]) n.animate([{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }], { duration: 300, delay: skin ? 90 : 0, easing: "cubic-bezier(.16,1,.3,1)", fill: "backwards" }); }
      box.classList.toggle("opened", !plain); if (closed || (!open && !plain)) return;
      if (!open || p[0] === "programs") { // as a list the first page has the folders on top
        const why = store.missing("pc"); put(look, "look", ""); holder.hidden = false; now = null;
        put(way, "way", `${open && !text ? `<div class="trail start">${word("PC", { href: write([]) })}</div>` : ""}<h2>${open ? "Programs" : "PC"}</h2><p class="state">${onPc() ? "" : "They open on your PC, not here. "}${word("Take pictures", { act: "pictures", cls: "small" })}</p>${shown.fell && !open ? `<div class="fell">${fell.innerHTML}</div>` : ""}`);
        const next = [...(open ? [] : (s.pc?.roots || []).map((r) => ({ id: `root ${r.id}`, go: true, name: r.name, end: "folder", href: write([r.id]), group: "Folders", more: false }))), ...programs()], sig = JSON.stringify([open, listed, next.map((r) => [r.id, r.end, r.note])]);
        if (shown.rows !== sig) { shown.rows = sig; if (next.length) rows.set(next); else { rows.set([]); holder.innerHTML = says(why || "empty", why && why !== "wait" && why !== "offline" ? store.error("pc")?.message || "" : ""); } } return;
      }
      const it = lies(p), name = p.length > 1 ? p[p.length - 1] : nameOf(p[0]); if (it.dir) return folder(p, it.dir, it.error); if (it.file) return file(p, it.file);
      holder.hidden = true; shown.rows = ""; now = null; put(way, "way", trail(p, name)); if (it.wait) { put(look, "look", says("wait", "Reaching in.")); if (keyOf(it.wait) !== asking) { asking = keyOf(it.wait); read(it.wait).finally(() => { asking = ""; }); } return; }
      put(look, "look", it.gone || it.error.status === 404 ? gone(p) : says(it.error.code === "offline" ? "offline" : "error", `It could not be read. ${it.error.message}`, ` ${word("Try again", { act: "again", cls: "small" })}`));
    }
    let asking = "";
    parts.on(el, { wake: (n) => act.press(n.dataset.app), pictures: () => act.picture(), open: () => act.file(sub[0], sub.slice(1).join("/")), again: () => { const p = sub; had.delete(keyOf(p)); if (p.length > 1 && !known(p)) had.delete(keyOf(p.slice(0, -1))); shown = { nav: shown.nav, fell: shown.fell }; stand(); if (had.size && lies(p).dir) read(p); } });
    let wait = 0; const resize = () => { clearTimeout(wait); wait = setTimeout(pockets, 90); }; addEventListener("resize", resize);

    return {
      wall, closed,
      waiting() { el.classList.add("waiting"); }, left() { if (skin) this.joined(null, stage); },
      joined(a, st) { el.classList.remove("waiting"); stage = st; skin = a || null; bare = !a; if (skin && here().length) skin.open(pocketOf(here()[0]), true); stand(); },
      enter(to) { sub = to.sub.flatMap((x) => steps(x)); listed = !!to.list; text = ""; const p = sub; if (p.length && p[0] !== "programs" && !closed) { const it = lies(p); if (it.dir && Date.now() - (had.get(keyOf(p))?.at || 0) > 8e3) read(p); } stand(); title.textContent = p.length ? (p.length > 1 ? p[p.length - 1] : nameOf(p[0])) : "PC"; document.title = `${title.textContent} · MK Launcher`; },
      update(news) { if (["pc", "apps", "status", "history", "online"].some((n) => news.has(n))) { if (news.has("online") && s.online && sub.length && sub[0] !== "programs") { const it = lies(sub); if (it.error) had.delete(keyOf(sub)); } stand(); } },
      find(q) { if (closed) return { n: 0, kind: "program" }; const was = !!text; text = q.trim(); if (now === null && sub.length && sub[0] !== "programs" && !holder.hidden) return { n: rows.find(q) }; if (was !== !!text || !sub.length) stand(); if (holder.hidden) return { n: 0, kind: "program" }; return { n: rows.find(q), kind: "program" }; },
      pick: (e) => (box.hidden || holder.hidden ? false : rows.key(e)),
      key(e) {
        if (e.key === "Escape") return false; const on = document.activeElement?.closest?.("a, button, input, video, audio, pre, summary");
        if (!wall.hidden) return reach(e.key); if (box.hidden) return false;
        if (holder.hidden) { if (playing?.key(e, false)) return true; const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key], a = step && way.querySelector(`[data-step="${step}"]`); if (a) { go(a.getAttribute("href"), { swap: true }); return true; } return false; }
        if (e.key === "Backspace" && sub.length) { go({ place: "pc", sub: sub.slice(0, -1), list: listed }); return true; } if (e.key === "Enter" && on && !on.closest(".row")) return false; return rows.key(e);
      },
      leave() { text = ""; playing?.pause(); }, free() { removeEventListener("resize", resize); },
    };
  },
};
