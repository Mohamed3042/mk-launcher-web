// Changes: one big picture of an app as it looks now. Hold it and you see how it looked before. The strip under it holds
// the other apps that changed; the days under that show who changed as icons, and one tap says what, in words.
import * as R from "./scenes-rules.js";

export function createChangesScene(d) {
  const { $, $$, esc, g, ago, greyBtn, backup, S } = d;
  let at = "", picked = "";

  const list = () => (S.shots.changes || []).filter((c) => c.before && S.byId[c.app]).slice(0, 24);
  const now = () => { const l = list(); return l.find((c) => String(c.id) === at) || l[0] || null; };
  function pic(shot, c, cls, alt) {
    const crop = d.cropFor(c, innerWidth < 760 ? 1 : 0.56);
    const place = crop ? ` style="width:${100 / crop.bw}%;left:${(-crop.x0 / crop.bw) * 100}%;top:${(-crop.y0 / crop.bh) * 100}%"` : "";
    // the small copy is there at once; the sharp one lies over it when it has come
    return `<div class="${cls}"><img src="${esc(shot.thumb)}" alt="${esc(alt)}"${place} draggable="false">${shot.src !== shot.thumb ? `<img src="${esc(shot.src)}" alt=""${place} draggable="false">` : ""}${cls === "chg-now" && !R.allNew(c.boxes) ? d.rings(c.boxes, crop) : ""}</div>`;
  }
  function stage() {
    const c = now();
    if (!c && !S.shotsReady && (backup || S.online)) return `<div class="chg-none" role="status">${g("camera")}<h2 class="sr">Looking for pictures</h2></div>`;
    if (!c) {
      const snap = backup || !S.online ? "" : `<button type="button" class="btn primary" data-act="snap-all">${g("camera")}Take pictures</button>`;
      return `<div class="chg-none">${g("camera")}<h2>No new pictures</h2>${snap}</div>`;
    }
    const app = S.byId[c.app], whole = R.allNew(c.boxes);
    return `<section class="chg-stage${whole ? " whole" : ""}" aria-label="${esc(app.name)}, before and now">
      <div class="chg-pic" data-hold>${pic(c.before, c, "chg-was", `${app.name} before`)}${pic(c, c, "chg-now", `${app.name} now`)}<b class="chg-flag" aria-hidden="true"><span>${whole ? "All new" : "Now"}</span><span>Before</span></b></div>
      <div class="chg-say">${d.appIcon(app, "sm")}<div class="main"><h2 dir="auto">${esc(app.name)}</h2><p dir="auto">${esc(d.visualReason(c) || "Looks different")}</p></div><time class="num">${esc(ago(c.t))}</time></div>
      <div class="chg-do"><button type="button" class="btn primary chg-hold" data-hold aria-pressed="false">${g("eye")}<span>Hold to see before</span></button>
        <button type="button" class="icon-btn" data-act="compare" data-app="${esc(c.app)}" data-before="${c.before.id}" data-after="${c.id}" aria-label="Compare any two dates" title="Compare any two dates">${g("split")}</button></div></section>`;
  }
  function strip() {
    const l = list(), c = now();
    if (l.length < 2) return "";
    return `<div class="chg-strip" role="group" aria-label="Apps that look different">${l.map((x) => `<button type="button" class="chg-frame ${x.size === "phone" ? "tall" : ""}" data-act="chg-pick" data-id="${x.id}" data-vk-dip="none" aria-pressed="${x === c}" aria-label="${esc(S.byId[x.app].name)}, ${esc(ago(x.t))}"><img src="${esc(x.thumb)}" alt="" loading="lazy"><b dir="auto">${esc(S.byId[x.app].name)}</b></button>`).join("")}</div>`;
  }
  function days() {
    const all = R.daysOf(S.github?.repos);
    if (!all.length) return S.github ? "" : `<div class="chg-day ghost" aria-hidden="true"></div>`;
    const first = all.find((x) => x.marks.length);
    const chosen = all.some((x) => x.marks.some((m) => `${x.key}|${m.repo}` === picked)) || picked === "none" ? picked : first ? `${first.key}|${first.marks[0].repo}` : "";
    return `<section class="chg-days"><h2 class="sr">What changed, day by day</h2>${R.isStale(S.github) ? `<p class="chg-asof">As of ${esc(d.when(S.github.fetched))}</p>` : ""}${all.map((day) => {
      const words = d.dayLabel(day.key).split(/[\s,]+/).filter(Boolean), label = words.length > 1 ? `<b>${esc(words[0].slice(0, 3))}</b><span>${esc(words.slice(1).join(" "))}</span>` : `<b>${esc(words[0])}</b>`;
      const on = day.marks.find((m) => `${day.key}|${m.repo}` === chosen);
      const marks = day.marks.map((m) => `<button type="button" class="chg-mark" style="--k:${Math.min(5, m.lines.length)}" data-act="chg-mark" data-id="${esc(`${day.key}|${m.repo}`)}" data-vk-dip="none" aria-expanded="${m === on}" aria-label="${esc(d.repoName(m.repo))}, ${m.lines.length}" title="${esc(d.repoName(m.repo))}">${d.repoIcon(m.repo)}${m.lines.length > 1 ? `<i class="num" aria-hidden="true">${m.lines.length}</i>` : ""}</button>`).join("");
      const lines = on ? `<div class="chg-lines"><h3 dir="auto">${esc(d.repoName(on.repo))}</h3><ul>${on.lines.slice(0, 5).map((c) => `<li><a href="${esc(c.url)}" target="_blank" rel="noopener" dir="auto">${esc(d.lineText(c))}</a></li>`).join("")}</ul>${on.lines.length > 5 ? `<button type="button" class="link-btn" data-act="repo" data-repo="${esc(on.repo)}">${on.lines.length - 5} more</button>` : ""}</div>` : "";
      return `<div class="chg-day"><h3>${label}</h3><div class="chg-marks">${marks || `<span class="chg-quiet">nothing you can see</span>`}</div>${lines}</div>`;
    }).join("")}</section>`;
  }
  function render(enter) {
    const stats = S.changesView === "stats", can = !!now() && (backup || S.online); // the empty page has its own big button
    const tools = `<div class="chg-tools"><span class="grow"></span>${!can ? "" : backup ? greyBtn("snap", g("camera"), "icon-btn", "New pictures") : `<button type="button" class="icon-btn" data-act="snap-all" aria-label="Take new pictures of every app" title="New pictures of every app">${g("camera")}</button>`}
      <button type="button" class="btn sm" data-act="changes-view" data-v="${stats ? "timeline" : "stats"}">${g(stats ? "back" : "chart")}${stats ? "Pictures" : "Numbers"}</button></div>`;
    if (stats) return `${d.offlineBar()}<div class="chg">${tools}${d.stats()}</div>`;
    return `${d.offlineBar()}<div class="chg${enter ? " enter" : ""}">${stage()}${strip()}${tools}${days()}</div>`;
  }

  // Hold: finger, mouse, Space or Enter. A screen reader's click has no hold, so it turns the picture over and back.
  function mount() {
    const st = $(".chg-stage"); if (!st) return;
    const btn = $(".chg-hold", st);
    let by = 0;
    const set = (on) => { st.classList.toggle("was", on); btn.setAttribute("aria-pressed", String(on)); btn.querySelector("span:not(.vk-dip)").textContent = on ? "This was before" : "Hold to see before"; };
    for (const el of $$("[data-hold]", st)) {
      el.addEventListener("pointerdown", (e) => { if (e.button) return; by = Date.now(); set(true); try { el.setPointerCapture(e.pointerId); } catch { /* the pointer has gone */ } });
      for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) el.addEventListener(ev, () => set(false));
      el.addEventListener("contextmenu", (e) => e.preventDefault());
    }
    btn.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); by = Date.now(); set(true); } });
    btn.addEventListener("keyup", () => set(false));
    btn.addEventListener("blur", () => set(false));
    btn.addEventListener("click", (e) => { if (!e.detail && Date.now() - by > 600) set(!st.classList.contains("was")); });
    const f = $('.chg-frame[aria-pressed="true"]'), s = f?.parentElement;
    if (s) s.scrollLeft = f.offsetLeft - (s.clientWidth - f.clientWidth) / 2;
  }
  return { render, mount, pick(id) { at = String(id); }, mark(id) { picked = $(`.chg-mark[data-id="${CSS.escape(id)}"]`)?.getAttribute("aria-expanded") === "true" ? "none" : id; } };
}
