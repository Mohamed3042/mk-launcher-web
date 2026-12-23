// The app sheet: the app is a device in his hand. Its screen shows the app as it looks now: lit when it runs, black when it is
// off. One big button does what that state asks for. Everything else is on the back: turn it over.
import * as R from "./sheets-rules.js";

export function createAppSheet(d) {
  const { $, $$, esc, g, ago, S, backup } = d;
  let at = "", back = false, was = "", bars = null, sig = "";

  function look(app) {
    const st = d.stateOf(app), away = d.pcOnly(app), fell = R.fellAt(S.changes, app.id), fresh = R.newLook(S.shots.changes, S.recents, app.id);
    return { st, fell, fresh, face: R.faceOf({ app, state: st, canStart: !!S.canStart[app.id], online: S.online || !S.loaded, backup, away, fell, fresh }) };
  }
  function line(app, { st, fell, face }) {
    const since = S.status[app.id]?.since, long = since ? ago(since).replace(" ago", "").replace("just now", "a moment") : "";
    return { page: "", on: st === "up" ? `<i class="shd-dot"></i>On${long && !backup ? ` for ${esc(long)}` : ""}` : "", new: `<i class="shd-dot"></i>New since you last opened it`,
      off: `Off${S.canStart[app.id] ? "" : ". Start it on your PC"}`, starting: "Starting", away: "Back when your PC is", unseen: "Can't see your PC",
      mute: fell ? `Stopped by itself ${esc(ago(fell))}` : "Not answering" }[face.kind];
  }

  function glass(app, m, wide) {
    const shots = S.shots.latest[app.id] || {}, shot = shots[wide ? "desktop" : "phone"], id = esc(app.id), k = m.face.kind;
    // the app's own sign lies under its picture: a picture that cannot come leaves no black hole
    const pic = `<span class="shd-art">${g(app.icon || "grid")}</span>${shot ? `<img src="${esc(shot.thumb)}" alt="" draggable="false">${shot.src !== shot.thumb ? `<img src="${esc(shot.src)}" alt="" draggable="false">` : ""}` : ""}`;
    const over = { off: `<b class="shd-sign">${g("power")}</b>`, mute: `<b class="shd-sign">${g("alert")}</b>`, unseen: `<b class="shd-sign">${g("offline")}</b>`, away: `<b class="shd-sign">${g("lock")}</b>`, starting: `<span class="shd-rise"></span>`,
      new: `<b class="shd-new">New</b><b class="shd-in">Open${g("arrow-right")}</b>` }[k] || "";
    const inner = `${pic}${over}<i class="shd-shine" aria-hidden="true"></i>`, cls = 'class="shd-glass" data-vk-dip="none"';
    if (["on", "new", "page"].includes(k)) return `<a ${cls} href="${esc(app.url)}" target="_blank" rel="noopener" data-open="${id}" aria-label="Open ${esc(app.name)}">${inner}</a>`;
    if (k === "away") return `<button type="button" ${cls} data-act="needs-pc" data-why="open" aria-disabled="true" aria-label="${esc(app.name)} runs on your PC">${inner}</button>`;
    if (m.face.main?.do === "start") return `<button type="button" ${cls} data-act="start" data-id="${id}" aria-label="Start ${esc(app.name)}">${inner}</button>`;
    return `<div class="shd-glass">${inner}</div>`;
  }
  function main(app, m) {
    const f = m.face.main, id = esc(app.id);
    if (m.face.kind === "starting") return `<button type="button" class="btn primary shd-go" disabled>Starting</button>`;
    if (!f) {
      const alt = (app.alt || [])[0];
      return alt ? `<a class="btn primary shd-go" href="${esc(alt.url)}" target="_blank" rel="noopener">${esc(alt.label)}</a>`
        : `<button type="button" class="btn shd-go needs-pc" data-act="needs-pc" data-why="open" aria-disabled="true">Needs your PC</button>`;
    }
    if (f.do === "open") return `<a class="btn primary shd-go" href="${esc(app.url)}" target="_blank" rel="noopener" data-open="${id}">Open${g("arrow-right")}</a>`;
    if (f.do === "start") return `<button type="button" class="btn primary shd-go" data-act="start" data-id="${id}">${g("power")}${f.label}</button>`;
    if (f.do === "news") return `<button type="button" class="btn primary shd-go" data-act="compare" data-app="${id}" data-before="${m.fresh.before.id}" data-after="${m.fresh.id}">${f.label}</button>`;
    return `<button type="button" class="btn primary shd-go" data-act="shd-look">${g("refresh")}${f.label}</button>`;
  }
  function rear(app) {
    const id = esc(app.id), pinned = S.pins.includes(app.id), repo = d.repoFor(app), shots = S.shots.latest[app.id];
    const key = (tag, attrs, icon, label) => `<${tag} class="shd-key" data-vk-dip="none" ${tag === "button" ? 'type="button"' : 'target="_blank" rel="noopener"'} ${attrs}>${g(icon)}<span dir="auto">${esc(label)}</span></${tag}>`;
    const grey = (why, icon, label) => key("button", `data-act="needs-pc" data-why="${why}" aria-disabled="true"`, icon, label);
    const keys = [
      d.openMode(app) === "inside" ? key("a", `href="${esc(app.url)}"`, "globe", "In the browser") : "",
      ...(app.alt || []).map((l) => key("a", `href="${esc(l.url)}"`, "external", l.label)),
      repo ? key("button", `data-act="repo" data-repo="${esc(repo.name)}"`, "history", "Changes and code") : app.repo ? key("a", `href="${esc(app.repo)}"`, "github", "Code") : "",
      shots ? key("button", `data-act="compare" data-app="${id}"`, "eye", "Before and now") : "",
      backup ? grey("pins", pinned ? "pin-off" : "pin", pinned ? "Unpin" : "Pin") : key("button", `data-act="${pinned ? "unpin" : "pin"}" data-id="${id}"`, pinned ? "pin-off" : "pin", pinned ? "Unpin" : "Pin"),
      !backup && pinned && S.pins[0] !== app.id ? key("button", `data-act="make-main" data-id="${id}"`, "star", "Make it my main app") : "",
      app.type === "page" ? "" : backup ? grey("snap", "camera", "New picture") : key("button", `data-act="snap" data-id="${id}"`, "camera", "New picture"),
      key("button", `data-act="copy" data-text="${esc(app.url)}"`, "copy", "Copy link"),
    ].filter(Boolean).join("");
    const up = S.overview[app.id]?.d1, pct = typeof up === "number" ? `On ${Math.round(up * 100)}% of the last 24 hours` : "";
    const strip = app.type === "page" ? "" : `<div class="shd-day" role="img" aria-label="${pct || "The last day"}"><span>${(bars || Array(48).fill(null)).map((v) => `<i${v == null ? ' class="no"' : ` style="--v:${v.toFixed(2)}"`}></i>`).join("")}</span><em>${pct}</em></div>`;
    return `<div class="shd-keys">${keys}</div>${strip}`;
  }

  function html(app, enter) {
    const m = look(app), shots = S.shots.latest[app.id] || {}, wide = innerWidth >= 760 ? !!shots.desktop || !shots.phone : !shots.phone && !!shots.desktop;
    const woke = was === "starting" && ["on", "new"].includes(m.face.kind); was = m.face.kind;
    const mine = m.face.kind === "mute" && m.fell && !backup ? `<button type="button" class="link-btn" data-vk-dip="none" data-act="shd-mine" data-id="${esc(app.id)}">I stopped it</button>` : "";
    return `<div class="shd ${m.face.kind} ${wide ? "wide" : "tall"}${enter ? " enter" : ""}${woke ? " woke" : ""}${back ? " over" : ""}" style="--c:${esc(app.color || "var(--icon-default)")}">
      <div class="shd-top"><h2 dir="auto" style="--n:${Math.max(7, app.name.length)}">${esc(app.name)}</h2>${d.closeBtn()}</div>
      <div class="shd-stage"><div class="shd-body">
        <div class="shd-face front"${back ? " inert" : ""}>${glass(app, m, wide)}</div>
        <div class="shd-face rear"${back ? "" : " inert"}>${rear(app)}</div></div></div>
      <p class="shd-line" role="status">${line(app, m) || "&nbsp;"}${mine}</p>
      <div class="shd-do">${main(app, m)}<button type="button" class="btn shd-turn" data-act="shd-turn" aria-pressed="${back}">${g(back ? "back" : "more")}<span>${back ? "Back" : "More"}</span></button></div></div>`;
  }

  function open(id) {
    const app = S.byId[id]; if (!app) return;
    at = id; back = false; was = ""; bars = null;
    d.openPanel(html(app, true), "app");
    sig = html(app, false);
    if (!backup && app.type !== "page") d.api(`/api/history?app=${encodeURIComponent(id)}&range=24h`).then((h) => { if (at === id) { bars = R.dayBars(h.points); paint(); } }).catch(() => {});
  }
  /** fresh news: only what changed is drawn again, the keyboard stays where it was and the device does not turn */
  function paint() {
    const app = S.byId[at], root = $("#panel .shd"); if (!app || !root) return;
    const next = html(app, false); if (next === sig) return;
    sig = next;
    const a = document.activeElement, act = root.contains(a) ? a.dataset.act || (a.dataset.open ? "open" : "") : "";
    const t = document.createElement("template"); t.innerHTML = next;
    const fresh = t.content.firstElementChild;
    for (const s of [".front", ".rear", ".shd-line", ".shd-do"]) { const o = $(s, root), n = $(s, fresh); if (o && n && o.innerHTML !== n.innerHTML) o.innerHTML = n.innerHTML; }
    root.className = fresh.className;
    if (act && !root.contains(document.activeElement)) ($$(act === "open" ? "[data-open]" : `[data-act="${act}"]`, root).pop() || $(".shd-go", root))?.focus({ preventScroll: true });
  }
  function turn() {
    back = !back;
    const root = $("#panel .shd"); if (!root) return;
    sig = "";
    $(".front", root).inert = back; $(".rear", root).inert = !back;
    root.classList.remove("enter"); root.classList.toggle("over", back);
    const b = $(".shd-turn", root); b.setAttribute("aria-pressed", String(back));
    b.querySelector("span:not(.vk-dip)").textContent = back ? "Back" : "More";
    b.querySelector("svg").outerHTML = g(back ? "back" : "more");
  }
  /** it was he who stopped it: silent from now on */
  function mine(id) {
    const c = [...S.changes].filter((x) => x.app === id && x.state === "down").sort((a, b) => b.t - a.t)[0];
    if (c) c.by = "you";
    d.post("/api/stopped", { id }).catch(() => {});
    paint();
    $("#panel .shd-go")?.focus({ preventScroll: true });
  }
  return { open, paint, turn, mine, close() { at = ""; } };
}
