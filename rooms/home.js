// Home: the skin with his things under it (matter/main.js draws it), and the same things as a plain list.
import { THING, thingsOf, wordsOf } from "../body/things.js";
import { match, commonWords, order } from "../matter/home.js";
import { keepFace } from "../body/face.js";

export default {
  still: true, // its last picture is kept on the device for the next first paint
  async matter(stage, room) { const { mountHome } = await import("../matter/main.js"); await room.ready; return room.mount(stage, mountHome); },
  open(ctx) {
    const { el, store, s, act, parts } = ctx; let skin = null, listed = false, list = null, ids = [], text = "", come, seen = "";
    el.insertAdjacentHTML("afterbegin", `<h1 class="unseen" tabindex="-1">Home</h1>`); if (!el.querySelector(".skin")) el.insertAdjacentHTML("beforeend", `<div class="skin"></div>`);
    const root = el.querySelector(".skin"); el.insertAdjacentHTML("beforeend", `<div class="scroll" data-scroll hidden><div class="rows"></div></div><div class="nothing" hidden></div>`);
    const scroll = el.querySelector(".scroll"), nothing = el.querySelector(".nothing"), ready = new Promise((r) => (come = r)), now = () => Date.now() / 1000, things = () => thingsOf(s, ctx);
    const stageLess = ctx.less, from = (node, e) => { const b = node.getBoundingClientRect(); return e?.clientX ? { x: e.clientX, y: e.clientY } : { x: b.left, y: b.top }; }, details = (id) => ctx.go({ place: "thing", sub: [id], list: !!ctx.device.get("list.thing") });

    function rows() { // kept close first, then his own groups; the best first in each
      const all = order(things(), now()), kept = s.pins.map((id) => all.find((a) => a.id === id)).filter(Boolean), rest = all.filter((a) => a.pin == null), out = [];
      const row = (group) => (a) => { const st = THING(a, now()); out.push({ id: a.id, name: a.name, note: a.about, end: wordsOf(a, st, now()), href: a.url, group, need: st === "fallen", quiet: st === "sleep" || a.away, a }); };
      kept.forEach(row("Pinned")); for (const g of s.groups) rest.filter((a) => a.group === g.id).forEach(row(g.name)); rest.filter((a) => !s.groups.some((g) => g.id === a.group)).forEach(row("Others")); return out;
    }
    const common = () => commonWords(s.apps);
    function draw() {
      const none = !s.apps.length, why = store.missing("apps"); nothing.hidden = !none; if (none) { nothing.innerHTML = parts.says(why || "empty", why === "error" ? store.error("apps").message : why ? "" : "No things yet."); return; } come();
      if (listed) { if (!list) { const c = common(); list = parts.list(scroll.firstChild, { label: "Your things", moreWord: "Details", open: (r, e) => { act.press(r.id, { from: e.clientX ? { x: e.clientX, y: e.clientY } : null }); }, more: (r) => details(r.id), score: (r, q) => match(r.a, q, c) || match({ name: r.a.name_ar || "" }, q) }); }
        const next = rows(), sig = JSON.stringify(next.map((r) => [r.id, r.end, r.group])); if (sig !== seen) { seen = sig; list.set(next); } } else skin?.update(things(), now());
    }
    return {
      ready,
      async mount(stage, mountHome) {
        const kept = root.classList.contains("first") ? root.scrollTop : 0; root.classList.remove("first");
        skin = await mountHome({ canvas: stage.canvas, root, things: things(), now: now(), base: "art/", less: stage.less(), on: {
          open: (id, node, e) => act.press(id, { from: from(node, e) }), more: details, settled: () => { stage.settled(); keepFace(root, ctx.device, ctx.phone()); }, floor: ctx.floor } });
        skin.brow(ctx.brow()); if (kept && ctx.phone()) root.scrollTop = kept; if (text) ids = skin.find(text); return skin;
      },
      enter({ list: asList }) { listed = asList; root.hidden = asList; scroll.hidden = !asList; draw(); },
      update(news) { if (["apps", "status", "overview", "shots", "history", "pins", "recents", "online"].some((n) => news.has(n))) draw(); },
      find(q) { text = q; if (listed) return { n: list?.find(q) || 0, kind: "app" }; const c = common(); ids = skin ? skin.find(q) : !q ? [] : s.apps.map((a) => [a.id, match(a, q, c)]).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]).map((x) => x[0]); return { n: ids.length, kind: "app", none: "Nothing like that. Files are searched in PC, inside a folder.", aside: skin?.unseen?.() || [] }; },
      pick(e) { if (listed) return !!list?.key(e); if (!ids.length) return false; if (e.shiftKey) details(ids[0]); else { act.press(ids[0], { from: skin?.where(ids[0]) }); } return true; },
      key(e) {
        if (listed) return e.key !== "Escape" && !!list?.key(e); const on = document.activeElement?.closest?.("a[data-id]");
        if (on && e.key === "Enter" && e.shiftKey) { details(on.dataset.id); return true; }
        if (!on && e.key.startsWith("Arrow") && !text) { const first = root.querySelector("a.first") || root.querySelector("a[data-id]"); if (first) skin?.focus(first.dataset.id); return true; } return false;
      },
      top() { if (listed || !skin) return false; skin.top(); return true; }, brow: (px) => skin?.brow(px),
      tell(id, words) { if (listed || !skin) return false; skin.tell(id, words); return true; },
      where: (id) => skin?.where(id), shot: () => (listed || !skin ? null : skin.shot()), scar: (at) => { skin?.scar(at.x, at.y); if (!stageLess()) root.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: "ease-out" }); },
    };
  },
};
