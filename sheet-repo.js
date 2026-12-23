// The repo sheet: a tear-off calendar. Each page is a day on which something changed, with what changed in large letters. Tear the
// page off and the day before lies under it. Under the pad: the site first, then the code.
import * as R from "./sheets-rules.js";
import { keyOf } from "./scenes-rules.js";

export function createRepoSheet(d) {
  const { $, esc, g, S } = d;
  let repo = null, pages = [], at = 0;

  const date = (key) => new Date(`${key}T12:00:00`);
  function page(i, cls) {
    const p = pages[i]; if (!p) return "";
    const t = date(p.key), says = p.lines.length ? p.lines : [{ plain: repo.description || "Nothing you can see changed", url: "" }];
    const today = keyOf(Date.now());
    const month = R.monthOf(p.key, repo.days).map((c) => {
      if (!c) return "<i></i>";
      const to = pages.findIndex((x) => x.key === c.key), cls = `${c.work || to >= 0 ? "work" : ""}${c.key === p.key ? " now" : ""}${c.key === today ? " today" : ""}`;
      return to >= 0 && to !== i ? `<button type="button" class="${cls}" data-act="cal-day" data-v="${to}" data-vk-dip="none" aria-label="${esc(d.dayLabel(c.key))}">${c.n}</button>` : `<i class="${cls}">${c.n}</i>`;
    }).join("");
    return `<article class="cal-page ${cls}"${cls === "top" ? "" : " aria-hidden=\"true\" inert"}>
      <header><b class="num">${t.getDate()}</b><span><em>${esc(d.dayLabel(p.key).split(/[\s,]+/)[0])}</em>${t.toLocaleDateString("en-GB", { month: "long" })}</span></header>
      <ul>${says.map((c, n) => { const text = d.lineText(c), fs = R.lineSize(text, n ? 22 : 38, n ? 17 : 24); return `<li style="--fs:${fs}px" dir="auto">${c.url ? `<a href="${esc(c.url)}" target="_blank" rel="noopener" draggable="false">${esc(text)}</a>` : esc(text)}</li>`; }).join("")}</ul><div class="cal-week" aria-hidden="true">${[..."SMTWTFS"].map((x) => `<i>${x}</i>`).join("")}</div><div class="cal-month" role="group" aria-label="Days with work in ${t.toLocaleDateString("en-GB", { month: "long" })}">${month}</div></article>`;
  }
  const pad = () => `${page(at + 1, "under")}${page(at, "top")}`;
  const steps = () => `<button type="button" class="btn" data-act="cal-back"${at ? "" : " disabled"}>${g("chevron-left")}Newer</button><span class="num">${at + 1} of ${pages.length}</span><button type="button" class="btn" data-act="cal-tear"${at < pages.length - 1 ? "" : " disabled"}>Tear off${g("chevron-right")}</button>`;
  function doors() {
    return R.waysOf(repo, d.repoApp(repo.name)).map((w, i) => {
      const cls = `btn ${i ? "" : "primary"}`;
      if (w.to === "site") return `<a class="${cls}" href="${esc(w.url)}" target="_blank" rel="noopener">${g("globe")}Open the site</a>`;
      if (w.to === "app") return d.openLink(w.app, cls, `${i ? "" : "Open "}${esc(w.app.name)}`);
      return `<a class="${cls}" href="${esc(w.url)}" target="_blank" rel="noopener">${g("github")}${i ? "Code" : "Open the code"}</a>`;
    }).join("");
  }
  function open(name) {
    repo = (S.github?.repos || []).find((r) => r.name === name); if (!repo) return;
    pages = R.pagesOf(repo); at = 0;
    d.openPanel(`<div class="cal enter"><div class="cal-top"><h2 style="--n:${Math.max(8, repo.name.length)}">${esc(repo.name)}</h2>${repo.private ? `<span class="cal-lock" title="Private">${g("lock")}<span class="sr">private</span></span>` : ""}${d.closeBtn()}</div>
      <div class="cal-pad"><div class="cal-bind" aria-hidden="true"></div><div class="cal-stack">${pages.length ? pad() : ""}</div></div>
      ${pages.length > 1 ? `<div class="cal-steps">${steps()}</div>` : ""}<div class="cal-do">${doors()}</div></div>`, "repo");
    wire();
  }
  function go(to, fly = 0) {
    if (to < 0 || to >= pages.length || to === at) return;
    const stack = $("#panel .cal-stack"), old = $(".cal-page.top", stack), on = to > at, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    at = to;
    stack.innerHTML = pad();
    if (!calm && on && old) { // the torn page leaves; the day before was already lying there
      old.classList.replace("top", "torn"); old.inert = true; old.style.setProperty("--to", fly > 0 ? 1 : -1); stack.append(old);
      const end = () => old.remove(); old.addEventListener("animationend", end); setTimeout(end, 700);
    } else if (!calm) $(".cal-page.top", stack).classList.add("back");
    const s = $("#panel .cal-steps"), act = s?.contains(document.activeElement) ? document.activeElement.dataset.act : "";
    if (s) s.innerHTML = steps();
    if (act) ($(`[data-act="${act}"]:not([disabled])`, s) || $("button:not([disabled])", s))?.focus({ preventScroll: true });
    wire();
  }
  // tear: the page follows the finger sideways and comes off when it has gone far enough
  function wire() {
    const top = $("#panel .cal-page.top"); if (!top) return;
    let x = 0, dx = 0, on = false, far = false;
    top.addEventListener("pointerdown", (e) => { if (e.button) return; on = true; far = false; x = e.clientX; dx = 0; });
    top.addEventListener("pointermove", (e) => {
      if (!on) return;
      dx = e.clientX - x;
      if (!far && Math.abs(dx) > 8) { far = true; try { top.setPointerCapture(e.pointerId); } catch { /* gone */ } }
      if (far) { const pull = at < pages.length - 1 ? dx : dx / 5; top.style.transform = `translateX(${pull}px) rotate(${pull / 28}deg)`; top.classList.add("drag"); }
    });
    const up = () => { if (!on) return; on = false; top.classList.remove("drag"); if (Math.abs(dx) > 80 && at < pages.length - 1) go(at + 1, dx); else top.style.transform = ""; };
    top.addEventListener("pointerup", up); top.addEventListener("pointercancel", () => { dx = 0; up(); });
    top.addEventListener("click", (e) => { if (far) { e.preventDefault(); e.stopPropagation(); } }, true);
  }
  function act(name, el) {
    if (name === "cal-tear") go(at + 1, -1);
    if (name === "cal-back") go(at - 1);
    if (name === "cal-day") { go(Number(el.dataset.v), -1); $("#panel .cal-page.top .cal-month button")?.focus({ preventScroll: true }); }
  }
  return { open, act, key(e) { if (e.target.closest(".cal") && !e.target.closest(".cal-month") && ["ArrowRight", "ArrowLeft"].includes(e.key)) { go(at + (e.key === "ArrowRight" ? 1 : -1), -1); return true; } return false; }, close() { repo = null; } };
}
