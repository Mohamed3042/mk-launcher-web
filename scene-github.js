// GitHub: layers of ground. The repo he pushed last lies on top in the biggest letters; the longer one rests, the deeper
// and smaller it lies. Behind each name stand its last 30 days of commits. A tap opens the ground: the site and the code.
import * as R from "./scenes-rules.js";

export function createGithubScene(d) {
  const { esc, g, ago, greyBtn, backup, S } = d;
  let open = "", filter = "all";

  function band(r, i, layer) {
    const on = open === r.name, bars = R.pulse(r.days);
    const busy = bars.some(Boolean) ? `<span class="gh-pulse" aria-hidden="true">${bars.map((v) => `<i style="--v:${v.toFixed(2)}"></i>`).join("")}</span>` : "";
    const line = (r.recent || []).find((c) => c.visible !== false), rel = (r.releases || [])[0];
    const age = ago(r.pushed).replace(" ago", "").replace(" min", "m").replace(" h", "h").replace(" d", "d").replace("just now", "now");
    const body = on ? `<div class="gh-open" id="gh-open"><p dir="auto">${esc(line ? d.lineText(line) : r.description || "Nothing new here")}</p>
      <div class="btns">${r.pages ? `<a class="btn primary" href="${esc(r.pages)}" target="_blank" rel="noopener">${g("globe")}Open the site</a>` : ""}
      <a class="btn ${r.pages ? "" : "primary"}" href="${esc(r.url)}" target="_blank" rel="noopener">${g("github")}Code</a>
      <button type="button" class="btn ghost" data-act="repo" data-repo="${esc(r.name)}">${g("history")}All changes</button></div>
      <span class="gh-facts">${[r.commits_30d ? `<b class="num">${r.commits_30d}</b> this month` : "", rel ? esc(rel.tag || rel.name) : "", esc(r.language || ""), r.archived ? "archived" : ""].filter(Boolean).map((x) => `<span>${x}</span>`).join("")}</span></div>` : "";
    return `<li class="gh-band${on ? " on" : ""}" style="--n:${Math.max(6, r.name.length)};--i:${Math.min(i, 9)};--fs:${R.depthSize(i)}px">
      <button type="button" class="gh-name" data-act="gh-open" data-repo="${esc(r.name)}" data-vk-dip="none" aria-expanded="${on}"${on ? ' aria-controls="gh-open"' : ""}>${busy}<b dir="auto">${esc(r.name)}</b>
        <span class="gh-marks">${r.pages ? `${g("globe")}<span class="sr">has a site</span>` : ""}${r.private ? `${g("lock")}<span class="sr">private</span>` : ""}<time class="num" datetime="${esc(r.pushed || "")}">${esc(age)}</time></span></button>${body}</li>`;
  }

  function render(enter) {
    const gh = S.github, wrap = (html) => `${d.offlineBar()}<div class="gh${enter ? " enter" : ""}">${html}</div>`;
    if (!gh) {
      return wrap(!S.online && !backup && S.loaded ? `<div class="gh-top"><h2>No copy here yet</h2></div>`
        : `<div class="gh-top" role="status"><h2 class="sr">Reading your repos</h2></div>${R.LAYERS.map(([id]) => `<section class="gh-layer ${id} ghost" aria-hidden="true"></section>`).join("")}`);
    }
    const repos = gh.repos || [], layers = R.layersOf(repos, Date.now(), filter);
    const top = R.layersOf(repos)[0], n = top?.id === "today" ? top.repos.length : 0, stale = R.isStale(gh);
    const count = { all: repos.length, live: repos.filter((r) => r.pages).length, private: repos.filter((r) => r.private).length };
    const seg = [["all", "All"], ["live", "Sites"], ["private", "Private"]].map(([v, l]) => `<button type="button" data-act="gh-layer" data-v="${v}" aria-pressed="${filter === v}">${l}<span class="count num">${count[v]}</span></button>`).join("");
    const fresh = backup ? greyBtn("refresh", g("refresh"), "icon-btn", "Refresh")
      : `<button type="button" class="icon-btn" data-act="gh-refresh" aria-label="Refresh, last read ${esc(ago(gh.fetched))}" title="Read ${esc(ago(gh.fetched))}">${g("refresh")}</button>`;
    let i = 0;
    const ground = layers.map((l) => `<section class="gh-layer ${l.id}" aria-label="${l.label}"><h3>${l.label}<span class="num">${l.repos.length}</span></h3><ul>${l.repos.map((r) => band(r, i++, l)).join("")}</ul></section>`).join("");
    return wrap(`<div class="gh-top"><h2>${!repos.length ? "Nothing here yet" : stale ? `As of ${esc(d.when(gh.fetched))}` : n ? `${n} updated today` : "Quiet today"}</h2><span class="grow"></span>${fresh}</div>
      ${repos.length ? `<div class="seg gh-seg" role="group" aria-label="Show">${seg}</div>` : ""}${stale && gh.source === "public" ? `<p class="gh-none">Only your public repos. The rest come back with the next reading.</p>` : ""}${stale && gh.why ? `<p class="gh-none">${esc(gh.why)}</p>` : ""}${ground || (repos.length ? `<p class="gh-none">None of these.</p>` : "")}`);
  }
  return { render, toggle(name) { open = open === name ? "" : name; }, filter(v) { filter = v; open = ""; } };
}
