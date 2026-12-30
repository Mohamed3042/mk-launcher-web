// Portfolio. His public page, run from here without typing. Every work is a torn opening in the skin: open and lit = visitors see it, shut and dark = taken out. A tap opens or shuts it, a hold lifts it
// and it lands where he lets go. Nothing here touches the page: the strip at the bottom says what is different from it, one press publishes, one throws it away (and brings it back).
// #/portfolio/add = what lies ready and his phone, /versions = which page visitors see, /before = the last ten times, /<id> = one work and its words. As a list: every work with its state.
import { dense } from "../body/room.js";
import { drawSlit } from "../body/slit.js";
import * as R from "./portfolio-rules.js";

const PAGES = ["add", "versions", "before"], S = 1000;
let lips = null; // the two torn edges, drawn once for all openings

/** the edge of an opening as a picture: wide and tall */
function edges(box) {
  return (lips ||= Promise.all([[420, 280, true], [280, 420, false]].map(async ([w, h, wide]) => {
    const c = document.createElement("canvas"); c.className = "lip-made"; c.style.width = `${w}px`; c.style.height = `${h}px`; box.append(c);
    try { await drawSlit(c, wide); return URL.createObjectURL(await new Promise((done, no) => c.toBlob((b) => (b ? done(b) : no(new Error("no picture"))), "image/png"))); } finally { c.remove(); }
  })).catch((e) => { lips = null; throw e; }));
}

export default {
  open(ctx) {
    const { el, store, s, act, parts, go, backup } = ctx, { word, choice, says } = parts, { esc, ago } = ctx.words, dev = ctx.device, shown = new Map(), put = (node, html) => { if (shown.get(node) === html) return false; shown.set(node, html); node.innerHTML = html; return true; };
    let data = null, works = [], kind = "", text = "", page = "", one = "", listed = false, here = false, needs = null, chosen = "", gone = dev.get("portfolio.gone", 0), waits = 0, line_ = Promise.resolve(), ready = false, sure = "", sent = null, was = null; const nodes = new Map(), more = new Map();
    store.add("portfolio", { path: "/api/portfolio", key: "portfolioAll", fresh: 20 * S, again: R.soon, put(st, d) { st.portfolio = d; } });
    store.add("portfolioOffers", { path: "/api/portfolio/offers", key: "portfolioOffers", fresh: 60 * S, again: (d) => (d.refreshing ? 3000 : 0), put(st, d) { st.portfolioOffers = d; } });
    const plain = dense(ctx, { title: "Portfolio", needs: "portfolio", kind: "work", rows: () => R.rowsOf(works, data?.making, dead()), open: (r) => tap(r.id), more: (r) => go({ place: "portfolio", sub: [r.id] }), moreWord: "Words", empty: "No works here.", top: () => `<div class="also start">${ways()}</div>` });
    el.insertAdjacentHTML("afterbegin", `<div class="scroll wall" data-scroll><div class="head"><h1 tabindex="-1">Portfolio</h1><div class="also start"></div><div class="kinds"></div></div><div class="wrong"></div><ul class="holes"></ul><p class="none says" hidden></p></div><div class="scroll page" data-scroll data-own hidden></div><div class="strip" data-own><div class="of"></div><div class="now" role="status"></div></div>`);
    const [wall, side, strip] = el.children, tall = new ResizeObserver(([e]) => document.documentElement.style.setProperty("--strip", `${Math.ceil(e.contentRect.height)}px`)); tall.observe(strip); // the short line stands on top of the strip's words
    const [head, wrong, holes, none] = wall.children, [, also, kinds] = head.children, [of, now] = strip.children;
    const workOf = (id) => works.find((w) => w.id === id), order = () => works.map((w) => w.id), seen = () => R.found(works, kind, text), off = () => backup || s.online === false;
    const ways = () => word("Add", { href: ctx.write("portfolio", ["add"]) }) + word("Versions", { href: ctx.write("portfolio", ["versions"]) }) + word("Before", { href: ctx.write("portfolio", ["before"]) }) + (data?.site ? word("See it", { href: data.site, out: true, label: "See it: the page" }) : "");

    const dead = () => R.notes(data, gone).list.map((f) => f.id);

    // ---- one opening. Its picture is asked for when it comes near the window
    const inside = (w) => `<span class="gap"><img alt="" loading="lazy" decoding="async" draggable="false"${w.poster ? ` src="${esc(w.poster)}"` : ""}><i class="lip"></i></span><b dir="auto">${esc(w.name.en)}</b>`;
    function hole(w) {
      let li = nodes.get(w.id); const look = JSON.stringify([w.poster, w.name.en, !!w.tall]);
      if (!li) { li = document.createElement("li"); const h = R.hang(w.id); li.style.setProperty("--turn", `${h.turn}deg`); li.style.setProperty("--down", `${h.down}px`); li.style.setProperty("--size", h.size); nodes.set(w.id, li); }
      if (li.dataset.look !== look) { li.dataset.look = look; li.innerHTML = `<button type="button" class="hole${w.tall ? " tall" : ""}" data-id="${esc(w.id)}">${inside(w)}</button>`; }
      const b = li.firstChild, m = data.making?.[w.id]; b.setAttribute("aria-pressed", w.show); b.setAttribute("aria-label", `${w.name.en}, ${w.show ? "on the page" : "taken out"}${m ? m.why ? ", it has no picture" : ", its picture is being made" : ""}`);
      b.classList.toggle("here", w.id === chosen); b.classList.toggle("makes", !!m && !m.why); b.classList.toggle("need", !!m?.why || dead().includes(w.id)); return li;
    }
    function draw() {
      data = s.portfolio; if (data?.available && !waits) works = data.works; const why = store.missing("portfolio");
      if (listed && !page) plain.draw(); put(also, ways());
      if (why || !data?.available) { put(kinds, ""); put(wrong, ""); holes.replaceChildren(); none.hidden = false; none.textContent = why === "offline" || off() ? "Your page is run from your PC, and your PC is not answering." : why === "error" ? store.error("portfolio")?.message || "That did not come." : data?.reason || "Your PC reads the page's list. The first time takes a few minutes."; put(of, ""); put(now, ""); strip.hidden = true; if (page) sheet(); return; }
      strip.hidden = false; const list = seen(), ks = R.kindsOf(works); if (!ks.some(([k]) => k === kind)) kind = "";
      put(kinds, choice("kind", ks, kind, "Which works")); none.hidden = !!list.length; none.textContent = text ? "No work like that." : "Nothing here.";
      if (!drag) { const next = list.map(hole); if (next.length !== holes.children.length || next.some((n, i) => holes.children[i] !== n)) flow(() => holes.replaceChildren(...next)); }
      faults(); bar(); if (page) sheet();
    }
    /** the others make room: each goes from where it was to where it is now */
    function flow(change) {
      if (ctx.less() || !here || page || listed) { change(); return; } const from = new Map([...holes.children].slice(0, 200).map((n) => [n, n.getBoundingClientRect()])); change();
      for (const [n, a] of from) { if (!n.isConnected || n === drag?.li) continue; const b = n.getBoundingClientRect(), x = a.left - b.left, y = a.top - b.top; if ((x || y) && b.top < innerHeight + 200 && b.bottom > -200 && Math.hypot(x, y) < 1600) n.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.16, 1, .3, 1)" }); }
    }

    // ---- his presses go to the PC one after the other; what he sees changes at once
    function send(path, body, then) {
      waits++; const go_ = line_.then(() => act.tried(() => act.post(`/api/portfolio/${path}`, body))); line_ = go_.then(() => {});
      return go_.then((r) => { waits--; if (r?.available) { if (!waits) R.take(store, r); then?.(r); } else if (!waits) store.load("portfolio"); if (!waits) draw(); return r; });
    }
    function tap(id) {
      const w = workOf(id); if (!w) return; if (off()) { ctx.say("Your PC is not answering."); return; } if (data.job?.running) { ctx.say("It is being published right now."); return; }
      chosen = id; w.show = !w.show; navigator.vibrate?.(5); send("change", { show: { [id]: w.show } }, (r) => { if (!w.show && !R.onWall(r.works).some((x) => x.id === id)) ctx.say("Only you see it again."); }); const b = nodes.get(id)?.firstChild; b?.setAttribute("aria-pressed", w.show); for (const n of holes.querySelectorAll(".hole.here")) n.classList.toggle("here", n === b); b?.classList.add("here"); if (listed) plain.draw(); bar(); if (b && !page && !listed) { const r = b.getBoundingClientRect(), t = strip.getBoundingClientRect().top + 24; if (r.bottom > t) wall.scrollBy({ top: Math.min(r.bottom - t, r.top - 8), behavior: ctx.less() ? "auto" : "smooth" }); } // the strip never lies on what he just touched
    }
    function move(id, before) { if (before === undefined) { ctx.say("It cannot go further."); return; } if (off()) { ctx.say("Your PC is not answering."); return; } chosen = id; works = R.movedTo(works, id, before); send("change", { move: { id, before } }); draw(); }
    const step = (id, d) => move(id, R.stepOf(order(), seen().map((w) => w.id), id, d)), front = (id) => { move(id, R.frontOf(order(), id)); wall.scrollTo({ top: 0, behavior: ctx.less() ? "auto" : "smooth" }); };

    // ---- held, it comes off the skin and goes with the hand
    let drag = null, long = 0, swallow = false;
    const lift = (e, li) => {
      const id = li.firstChild.dataset.id; if (off() || data.job?.running) { ctx.say(off() ? "Your PC is not answering." : "It is being published right now."); return; }
      const b = li.getBoundingClientRect(), ghost = li.firstChild.cloneNode(true); ghost.className += " ghost"; ghost.style.width = `${b.width}px`; ghost.removeAttribute("data-id"); el.append(ghost); li.classList.add("empty"); navigator.vibrate?.(14);
      drag = { id, li, ghost, dx: e.clientX - b.left, dy: e.clientY - b.top, x: e.clientX, y: e.clientY, from: [e.clientX, e.clientY], far: false, raf: 0, at: -1 }; el.classList.add("moving"); swallow = true; carry();
    };
    function carry() { // the opening follows the hand, the page runs along at its edges, the others make room
      if (!drag) return; const d = drag, box = wall.getBoundingClientRect(); d.far ||= Math.hypot(d.x - d.from[0], d.y - d.from[1]) > 12; const v = d.far ? R.pull(d.y, box.top, strip.getBoundingClientRect().top) : 0; if (v) wall.scrollTop += v; // until the hand moves nothing moves
      d.ghost.style.transform = `translate(${d.x - d.dx}px, ${d.y - d.dy}px) scale(1.06)`; const all = [...holes.children], others = all.filter((n) => n !== d.li), at = d.far ? R.landing(others.map((n) => n.getBoundingClientRect()), d.x, d.y, d.li.getBoundingClientRect(), all.indexOf(d.li)) : -1;
      if (at >= 0 && at !== d.at && !holes.getAnimations({ subtree: true }).some((a) => a.playState === "running" && a.effect?.target?.parentNode === holes)) { d.at = at; if (others[at] !== d.li.nextElementSibling || at === others.length && d.li.nextElementSibling) flow(() => holes.insertBefore(d.li, others[at] || null)); }
      d.raf = requestAnimationFrame(carry);
    }
    function drop(yes) { clearTimeout(long); if (!drag) return; const d = drag; drag = null; cancelAnimationFrame(d.raf); d.ghost.remove(); d.li.classList.remove("empty"); el.classList.remove("moving"); const list = [...holes.children], at = list.indexOf(d.li), ids = list.filter((n) => n !== d.li).map((n) => n.firstChild.dataset.id); const before = R.beforeOf(order(), ids, d.id, at), stood = order()[order().indexOf(d.id) + 1] ?? null; if (yes && before !== stood) move(d.id, before); else { chosen = d.id; draw(); } }
    holes.addEventListener("pointerdown", (e) => {
      const li = e.target.closest("li"); swallow = false; if (!li || e.button || !e.isPrimary) return; const x = e.clientX, y = e.clientY, mouse = e.pointerType === "mouse"; clearTimeout(long); let last = e; long = setTimeout(() => lift(last, li), mouse ? 260 : 340);
      const moved = (m) => { last = m; if (drag) { drag.x = m.clientX; drag.y = m.clientY; return; } if (Math.hypot(m.clientX - x, m.clientY - y) > 9) { clearTimeout(long); if (mouse && m.buttons & 1) lift(e, li); else done(m); } }, done = (m) => { for (const n of ["pointermove", "pointerup", "pointercancel"]) removeEventListener(n, n === "pointermove" ? moved : done); const short = m.type === "pointerup" && drag && !drag.far && m.timeStamp - e.timeStamp < (mouse ? 260 : 340); if (short) swallow = false; drop(m.type === "pointerup" && !short); }; // a slow device lifted it although he only tapped: then it is a tap
      addEventListener("pointermove", moved); addEventListener("pointerup", done); addEventListener("pointercancel", done);
    });
    holes.addEventListener("touchmove", (e) => { if (drag) e.preventDefault(); }, { passive: false }); holes.addEventListener("contextmenu", (e) => e.preventDefault()); // while it is held the page does not scroll under it
    holes.addEventListener("click", (e) => { const b = e.target.closest(".hole"); if (!b) return; if (swallow) { swallow = false; return; } tap(b.dataset.id); });

    // ---- the strip: the work he touched last, and what is different from the live page
    function bar() {
      const w = !page && chosen && R.onWall(works).find((x) => x.id === chosen), m = w && data.making?.[w.id], st = R.stripOf(data, { gone }), can = { publish: word(data.mode === "live" ? "Publish" : "Publish (practice)", { act: "publish", cls: "main" }), throw: word("Throw away", { act: "throw" }), undo: word("Bring it back", { act: "undo", cls: "main" }), see: word("See it", { href: data.site, out: true, cls: "main" }), seen: word("All right", { act: "seen" }) };
      of.hidden = !w; if (w) put(of, `${m ? `<p><small dir="auto">${esc(m.why || "Its picture is being made.")}</small></p>` : ""}<div class="do start">${word(w.name.en, { href: ctx.write("portfolio", [w.id]), cls: "its", label: `${w.name.en}, its words` })}${word(w.show ? "Take out" : "Put back", { act: "tap" })}${word("First", { act: "front", label: "First on the page" })}${word("Earlier", { act: "earlier" })}${word("Later", { act: "later" })}${m?.why ? word("Try again", { act: "again" }) : ""}</div>`);
      if (st) put(now, `<p class="${st.state}">${esc(st.text)}</p>${st.can.length ? `<div class="do start">${st.can.map((c) => can[c]).join("")}</div>` : ""}`); strip.classList.toggle("same", !w && (!st || st.state === "same"));
    }
    function faults() { // the check said no: which work, why, and what helps. Or it went out, and an old address is dead
      const { bad, list } = R.notes(data, gone), many = list.length > 1;
      put(wrong, list.length ? `<h2>${bad ? `${many ? `These ${list.length} are` : "This is"} not right yet` : `${many ? `These ${list.length} do` : "This one does"} not open any more`}</h2><ul>${list.map((f) => { const w = workOf(f.id); return `<li>${w ? `<span class="hole small" aria-hidden="true">${inside(w)}</span>` : ""}<p><b dir="auto">${esc(f.name || w?.name.en || "The page")}</b> ${esc(f.why)}</p>${w?.show ? word("Take it out", { act: "out", data: { v: w.id } }) : ""}${w ? word("Change its words", { href: ctx.write("portfolio", [w.id]) }) : ""}</li>`; }).join("")}</ul>` : "");
    }

    // ---- the other pages
    const offers = () => (s.portfolioOffers?.offers || []).concat([...more.values()].filter((o) => !s.portfolioOffers?.offers.some((x) => x.id === o.id)));
    const lying = (w, name, on, note = "") => `<li><button type="button" class="hole${w.tall ? " tall" : ""}" data-do="${name}" data-v="${esc(w.id)}" aria-pressed="${on}" aria-label="${esc(w.name.en)}. ${esc(w.line.en)}">${inside(w)}<small dir="auto">${esc(note || (on ? "It stands at the front." : w.line.en))}</small></button></li>`;
    const asks = () => el.classList.toggle("asks", page === "add" && !!sent?.file); // a film waits for its words: one question at a time, so the strip steps back
    function sheet() {
      asks();
      if (side.contains(document.activeElement) && document.activeElement.matches("input[type=text], textarea")) return; // he types: nothing moves under it
      const top = side.scrollTop, title = (t, note = "") => `<header><h1 tabindex="-1">${esc(t)}</h1>${note ? `<p class="note">${note}</p>` : ""}</header>`, why = store.missing("portfolio"); let html = "";
      if (why || !data?.available) html = title({ add: "Add", versions: "Versions", before: "Before" }[page] || "Portfolio") + says(why || "wait", none.textContent);
      else if (page === "add") {
        const list = offers(), { films, hub, shut } = R.readyOf(works, list), row = (l) => `<ul class="holes ready">${l.map((o) => lying({ ...o.work, id: o.id, poster: o.poster }, "add", !!workOf(o.id)?.show)).join("")}</ul>`;
        html = `${title("Add", sent?.file ? "" : "A tap puts it at the front of your page. A second tap takes it off again.")}<section class="phone">${phoneWords()}</section>${films.length ? `<h2>Your films</h2>${row(films)}` : ""}${hub.length ? `<h2>Your projects</h2>${row(hub)}` : ""}${!list.length ? says(store.missing("portfolioOffers") || (s.portfolioOffers?.refreshing ? "wait" : "empty"), s.portfolioOffers?.refreshing ? "Your PC looks for what is not on the page yet." : "Everything you have is on the page.") : ""}${shut.length ? `<h2>Only you see these</h2><p class="note">Two taps put one on the page for everyone.</p><ul class="holes ready">${shut.map((w) => lying(w, "open", !!R.onWall(works).find((x) => x.id === w.id)?.show, sure === w.id ? "Tap again: everyone will see it." : "")).join("")}</ul>` : ""}`;
      } else if (page === "versions") {
        html = `${title("Versions", "A tap chooses which page visitors see. Publish makes it so. Each one keeps its own address.")}<ul class="looks">${data.front.all.map((v) => `<li><button type="button" class="hole tall" data-do="version" data-v="${v.id}" aria-pressed="${v.id === data.front.want}"${v.online ? "" : ` aria-disabled="true"`}><span class="gap">${v.look ? `<video muted loop playsinline autoplay preload="auto" src="${esc(v.look)}"></video>` : ""}<i class="lip"></i></span><b>${esc(v.name)}</b><small>${esc(R.versionWords(v, data.front))}</small></button>${v.online ? `<div class="do">${word("Copy link", { act: "link", data: { v: v.url }, label: `Copy the link to ${v.name}` })}${word("Arabic", { act: "link", data: { v: v.arabic }, label: `Copy the link to the Arabic page of ${v.name}` })}${word("Open", { href: v.url, out: true, label: `Open ${v.name}` })}</div>` : ""}</li>`).join("")}</ul>`;
      } else if (page === "before") {
        html = `${title("Before", data.before.length ? "Your page as it stood before each of these times." : "Nothing has been published from here yet. After each time you can go back from here, ten times deep.")}<ol class="times">${data.before.map((b) => `<li><p><b>${esc(ago(b.at))}</b> <small>${esc(R.clock(b.at))}</small> <span>${esc(b.words)}</span></p>${data.job?.running ? "" : word(sure === b.id ? "Yes, go back" : "Back to before", { act: "back", data: { v: b.id }, cls: sure === b.id ? "main" : "", label: `Back to the page before ${b.words}, ${ago(b.at)}` })}</li>`).join("")}</ol>`;
      } else {
        const w = workOf(one), field = (k, l, name) => `<label class="field"><span>${name}</span><input type="text" data-k="${k}" data-l="${l}" maxlength="${k === "name" ? 60 : 160}" dir="auto" autocomplete="off" enterkeyhint="done" value="${esc(w[k][l])}"></label>`;
        html = w ? `<div class="alone"><button type="button" class="hole${w.tall ? " tall" : ""}" data-do="tap" aria-pressed="${w.show}" aria-label="${esc(w.name.en)}">${inside(w).replace(/<b .*/, "")}</button><div><header><h1 tabindex="-1" dir="auto">${esc(w.name.en)}</h1><p class="note">${esc([R.kindOf(w), w.length, w.private ? "only you see it" : w.show ? "on the page" : "taken out"].filter(Boolean).join(", "))}</p></header><div class="do start">${w.private ? "" : word(w.show ? "Take it out" : "Put it back", { act: "tap", cls: "main" })}${w.link || w.film ? word("Open", { href: w.link || w.film, out: true }) : ""}${w.new ? word("Remove it", { act: "drop" }) : ""}</div>${field("name", "en", "Name")}${field("line", "en", "Line")}${field("name", "ar", "Arabic name")}${field("line", "ar", "Arabic line")}<p class="note">A line has twelve words at most. No company, no place, no number to call.</p></div></div>` : title("That work is not here any more.");
      }
      if (put(side, html)) { side.scrollTop = top; for (const v of side.querySelectorAll("video")) { v.muted = true; if (ctx.less()) v.pause(); else v.play().catch(() => {}); } }
    }

    // ---- a picture or a film from his phone: the PC does the rest, he says in a few words what it is
    const phoneWords = () => (sent?.file ? `<div class="alone"><span class="hole" aria-hidden="true"><span class="gap"><img alt="" src="${esc(sent.still)}"><i class="lip"></i></span></span><div><label class="field tellit"><span>What is it? A few words, or press the microphone of your keyboard.</span><textarea data-k="words" data-unsent rows="2" maxlength="300" dir="auto" enterkeyhint="done">${esc(sent.words || "")}</textarea></label>${choice("what", [["film", "Film"], ["app", "App"], ["game", "Game"], ["site", "Site"], ["tool", "Tool"], ["idea", "Idea"]], sent.kind, "What it is")}<div class="do start">${word("Put it on the page", { act: "make", cls: "main" })}${word("Not this one", { act: "forget" })}</div></div></div>`
      : sent ? `<p class="${sent.error ? "need" : "goes"}" role="status">${esc(sent.error || (sent.part < 1 ? `It goes to your PC: ${Math.round(sent.part * 100)} %` : "Your PC looks at it."))}</p>` : "") + (sent && !sent.error ? "" : `<label class="word big pick"><span>From this ${ctx.touch() ? "phone" : "device"}</span><input class="unseen" type="file" data-k="file" accept="image/jpeg,image/png,image/webp,video/*"></label><p class="note">A picture or a film. Your PC makes its size, its still and its short loop.</p>`);
    async function upload(file) {
      if (off()) { ctx.say("Your PC is not answering."); return; } sent = { part: 0 }; sheet(); let at = 0;
      try { const r = await act.upload("/api/portfolio/upload", file, (p) => { if (p - at > 0.02 || p === 1) { at = p; sent.part = p; if (page === "add") sheet(); } }); sent = { ...r, kind: r.film ? "film" : "idea", words: "" }; } catch (e) { sent = { error: e.message }; }
      if (page === "add") { sheet(); side.querySelector("textarea")?.focus({ preventScroll: true }); }
    }

    // ---- what the words do
    const publish = async () => { if (sure === "sending") return; sure = "sending"; await line_; const r = await act.tried(() => act.post("/api/portfolio/publish", { stamp: data?.stamp })); sure = ""; if (r) chosen = ""; store.load("portfolio"); }; // it carries the number of what the strip shows: anything else is not sent
    parts.on(el, {
      kind: (n) => { kind = n.dataset.v; draw(); wall.scrollTop = 0; }, tap: () => { const id = page ? one : chosen; if (id) { tap(id); if (page) sheet(); } }, front: () => front(chosen), earlier: () => step(chosen, -1), later: () => step(chosen, 1), again: () => send("again", { id: chosen }), out: (n) => { const w = workOf(n.dataset.v); if (w?.show) tap(w.id); },
      publish, throw: () => { chosen = ""; send("throw", {}); }, undo: () => send("undo", {}), seen: () => { gone = data.job?.started || 0; dev.set("portfolio.gone", gone); draw(); },
      add: (n) => { const id = n.dataset.v, w = workOf(id), o = offers().find((x) => x.id === id); if (o) more.set(id, o); n.setAttribute("aria-pressed", !w?.show); navigator.vibrate?.(5); if (w?.new) send("change", { drop: id }); else if (w) tap(id); else send("add", { id }); },
      open: (n) => { const id = n.dataset.v, w = R.onWall(works).find((x) => x.id === id), o = offers().find((x) => x.id === id); if (o) more.set(id, o); if (w) { if (w.new) send("change", { drop: id }, () => ctx.say("Only you see it again.")); else tap(id); return; } if (sure !== id) { sure = id; sheet(); return; } sure = ""; send("open", { id }, () => ctx.say("It goes on the page when you publish.")); },
      version: (n) => { const v = data.front.all.find((x) => x.id === n.dataset.v); if (!v.online) { ctx.say(`${v.name} is not online yet.`); return; } if (data.job?.running) { ctx.say("It is being published right now."); return; } data.front.want = v.id; sheet(); send("change", { front: v.id }); }, link: (n) => act.copy(n.dataset.v, "Link copied."),
      back: async (n) => { const id = n.dataset.v; if (sure !== id) { sure = id; sheet(); side.querySelector(`[data-v="${CSS.escape(id)}"]`)?.focus({ preventScroll: true }); return; } sure = ""; if (await act.tried(() => act.post("/api/portfolio/back", { id }))) store.load("portfolio"); sheet(); },
      drop: () => { const id = one; send("change", { drop: id }).then((r) => { if (r) { chosen = ""; go("#/portfolio"); } }); }, what: (n) => { sent.words = side.querySelector("textarea").value; sent.kind = n.dataset.v; shown.delete(side); side.querySelector("textarea").blur(); sheet(); }, forget: () => { sent = null; sheet(); },
      make: () => { const t = side.querySelector("textarea"), words = t.value.trim(); if (!words) { ctx.say("Say in a few words what it is."); t.focus(); return; } const body = { file: sent.file, words, kind: sent.kind }, kept = sent; sent = { part: 1 }; t.blur(); shown.delete(side); sheet(); send("new", body, (r) => { chosen = r.added; }).then((r) => { sent = r ? null : { ...kept, words }; shown.delete(side); if (r && here) go("#/portfolio"); else sheet(); }); },
    });
    side.addEventListener("change", (e) => { const n = e.target, w = workOf(one); if (n.dataset.k === "file" && n.files[0]) { upload(n.files[0]); return; } if (n.dataset.l && w && n.value.trim() && n.value.trim() !== w[n.dataset.k][n.dataset.l]) { chosen = one; send("change", { say: { id: one, [n.dataset.k]: { [n.dataset.l]: n.value } } }, () => ctx.say("Kept. It goes out when you publish.")); } });
    side.addEventListener("input", (e) => { if (e.target.dataset.k === "words" && sent) sent.words = e.target.value; }); side.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.matches("input[type=text]")) e.target.blur(); }); side.addEventListener("focusout", () => setTimeout(() => { if (here && page) sheet(); }, 0));

    function stand() { const l = listed && !page; plain.show(l); wall.hidden = l || !!page; side.hidden = !page; el.classList.toggle("on-page", !!page); asks(); if (page !== "versions") for (const v of side.querySelectorAll("video")) v.pause(); }
    return {
      enter({ sub, list: l }) {
        here = true; const to = sub[0] || "", next = PAGES.includes(to) ? to : to ? "one" : "", turned = next !== page || to !== (page === "one" ? one : page); page = next; one = next === "one" ? to : ""; listed = !!l; sure = ""; needs ||= store.need("portfolio"); if (page === "add") { more.clear(); needs.also ||= store.need("portfolioOffers"); }
        if (turned) { shown.delete(side); side.scrollTop = 0; } if (page === "versions" && !off()) act.post("/api/portfolio/looks").catch(() => {}); stand(); draw(); if (!ready) { ready = true; edges(el).then(([a, b]) => { el.style.setProperty("--wide", `url(${a})`); el.style.setProperty("--tall", `url(${b})`); el.classList.add("torn"); }, () => el.classList.add("torn")); }
        document.title = `${{ add: "Add", versions: "Versions", before: "Before", one: workOf(one)?.name.en || "Portfolio" }[page] || "Portfolio"} · MK Launcher`;
      },
      update(news) { if (!["portfolio", "portfolioOffers", "online"].some((n) => news.has(n))) return; const j = s.portfolio?.job; draw(); if (was?.running && j && !j.running && here) { if (R.notes(data, gone).list.length) { if (page) go("#/portfolio"); wall.scrollTo({ top: 0, behavior: "auto" }); } navigator.vibrate?.(j.ok ? 20 : [30, 60, 30]); if (page === "add") store.load("portfolioOffers"); } was = j; },
      find(q) { const next = q.trim(); if (page && next) go("#/portfolio"); if (listed && !page) return plain.find(q); if (next !== text) { text = next; if (data?.available) { draw(); wall.scrollTop = 0; } } return { n: data?.available ? seen().length : 0, kind: "work" }; },
      pick(e) { if (listed && !page) return plain.pick(e); const w = text && seen()[0]; if (!w) return false; go({ place: "portfolio", sub: [w.id] }); return true; },
      key(e) {
        if (e.key === "Escape") { if (drag) { drop(false); return true; } return false; } if (listed && !page) return plain.key(e); if (page) return false; const b = e.target.closest?.(".hole[data-id]"), all = [...holes.querySelectorAll(".hole")], at = all.indexOf(b), across = all.length > 1 ? Math.max(1, all.findIndex((n, i) => i > 1 && n.getBoundingClientRect().left <= all[1].getBoundingClientRect().left - 8 || i > 1 && n.getBoundingClientRect().top > all[1].getBoundingClientRect().bottom - 30)) : 1;
        const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -across, ArrowDown: across, Home: -1e4, End: 1e4 }[e.key]; if (!d) return false; if (at < 0) { all[0]?.focus(); return !!all.length; }
        if (e.shiftKey && Math.abs(d) === 1) { const id = b.dataset.id; step(id, d); nodes.get(id)?.firstChild.focus({ preventScroll: true }); nodes.get(id)?.scrollIntoView({ block: "nearest" }); return true; } const n = all[Math.min(all.length - 1, Math.max(0, at + d))]; n?.focus({ preventScroll: true }); n?.scrollIntoView({ block: "center", behavior: ctx.less() ? "auto" : "smooth" }); return true;
      },
      leave() { here = false; drop(false); needs?.also?.(); needs?.(); needs = null; for (const v of side.querySelectorAll("video")) v.pause(); text = ""; },
      free() { tall.disconnect(); drop(false); needs?.also?.(); needs?.(); needs = null; nodes.clear(); },
    };
  },
};
