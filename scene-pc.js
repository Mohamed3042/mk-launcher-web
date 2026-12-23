// PC: the building at night. Every app on the PC is one window, always in the same place. A lit window runs (tap: open it),
// a dark one is off, mostly on purpose (tap: turn it on). A blind that hangs down is the part of the day it was off. The programs he
// opened last are the doors on the street, the shared folders are the drawers in the cellar.
import * as R from "./scenes-rules.js";

const fit = (name, esc) => ({ html: R.nameParts(name).map(esc).join("<wbr>"), n: Math.max(6, R.longestPiece(name)) });

export function createPcScene(d) {
  const { esc, g, greyBtn, backup, S } = d;
  let allDoors = false;

  function win(w, i, known) {
    const { app, state } = w, id = esc(app.id), name = fit(app.name, esc);
    const word = known ? d.statusWord(app) : "Checking…";
    const up = S.overview[app.id]?.d1;
    const day = state === "up" && typeof up === "number" ? `, on ${Math.round(up * 1000) / 10}% of the day` : "";
    const inner = `<i class="pcb-blind" aria-hidden="true"></i>${g(app.icon || "grid")}<b dir="auto" style="--n:${name.n}">${name.html}</b>${state === "up" ? "" : `<em>${w.start ? `${g("power")}Start` : state === "down" && !backup ? "Off" : esc(word)}</em>`}`;
    const attrs = `class="pcb-win ${known ? state : "unknown"}" data-detail="${id}" data-vk-dip="none" style="--c:${esc(app.color || "var(--icon-default)")};--blind:${w.blind};--i:${i % 7}"`;
    if (d.pcOnly(app)) return `<button type="button" ${attrs} data-act="needs-pc" data-why="${w.start ? "start" : "open"}" aria-label="${esc(app.name)}, ${esc(word)}">${inner}</button>`;
    if (state === "up") return `<a ${attrs} href="${esc(app.url)}" target="_blank" rel="noopener" data-open="${id}" aria-label="${esc(app.name)}, ${esc(word)}${day}">${inner}</a>`;
    if (w.start) return `<button type="button" ${attrs} data-act="start" data-id="${id}" aria-label="Start ${esc(app.name)}">${inner}</button>`;
    return `<button type="button" ${attrs} data-act="app-detail" data-id="${id}" aria-label="${esc(app.name)}, ${esc(word)}, details">${inner}</button>`;
  }

  function street() {
    if (backup) return `<button class="pcb-shut needs-pc" type="button" data-act="needs-pc" data-why="pc" aria-disabled="true">${g("lock")}<b>Programs and folders</b><span>Back when your PC is</span></button>`;
    const p = S.pc;
    if (!p) return S.online ? `<div class="pcb-doors" aria-hidden="true">${"<span class=\"pcb-door ghost\"></span>".repeat(6)}</div>` : "";
    const list = allDoors ? p.shortcuts : R.lastOpened(p.shortcuts, d.opened());
    const doors = list.map((s) => { const n = fit(s.name, esc); return `<button type="button" class="pcb-door" data-act="pc-open" data-id="${esc(s.id)}" data-vk-dip="none" aria-label="Open ${esc(s.name)} on the PC"><b dir="auto" style="--n:${n.n}">${n.html}</b></button>`; }).join("");
    const more = p.shortcuts.length > list.length || allDoors ? `<button type="button" class="btn sm" data-act="pcb-doors" aria-expanded="${allDoors}">${allDoors ? "Fewer" : `All ${p.shortcuts.length}`}</button>` : "";
    const drawers = p.roots.map((r) => `<button type="button" class="pcb-drawer" data-act="files" data-root="${esc(r.id)}" data-vk-dip="none"><b dir="auto">${esc(r.name)}</b><i aria-hidden="true"></i></button>`).join("");
    return `${p.shortcuts.length ? `<div class="pcb-head"><h3>Programs</h3>${S.client.pc ? "" : "<span>open on the PC</span>"}${more}</div>${doors ? `<div class="pcb-doors${allDoors ? " all" : ""}">${doors}</div>` : ""}` : ""}
      ${drawers ? `<div class="pcb-head"><h3>Folders</h3></div><div class="pcb-drawers">${drawers}</div>` : ""}`;
  }

  function render(enter) {
    const apps = S.apps.filter((a) => a.type === "app" && d.onPc(a));
    const known = backup || S.online && (S.loaded || Object.keys(S.status).length > 0); // what this device saw last stands until the PC answers
    const windows = R.windowsOf(apps, { stateOf: d.stateOf, canStart: S.canStart, uptime: S.overview });
    const line = R.lightsLine(windows, S.changes), off = !backup && !S.online;
    const head = off ? "Can't see your PC" : !known ? "Checking…" : backup && line.up ? `${line.up} were on` : line.text;
    const fell = off || !known || backup ? "" : line.stopped.length === 1 ? `<button type="button" class="pcb-fell" data-act="app-detail" data-id="${esc(line.stopped[0].app.id)}"><i aria-hidden="true"></i><span><b dir="auto">${esc(line.stopped[0].app.name)}</b> stopped ${esc(d.ago(line.stopped[0].t))}</span></button>`
      : line.stopped.length ? `<button type="button" class="pcb-fell" data-act="activity-all"><i aria-hidden="true"></i><span><b>${line.stopped.length}</b> stopped since yesterday</span></button>` : "";
    const snap = backup || off ? "" : `<button type="button" class="icon-btn pcb-snap" data-act="snap-all" aria-label="Take new pictures of every app" title="New pictures of every app">${g("camera")}</button>`;
    return `${d.offlineBar()}<div class="pcb${enter ? " enter" : ""}${off ? " dead" : ""}">
      <div class="pcb-sky"><h2 aria-live="polite">${esc(head)}</h2>${known && !off && !S.loaded && !backup ? `<p>checking…</p>` : ""}<span class="grow"></span>${snap}</div>${fell}
      <div class="pcb-house"><div class="pcb-roof" aria-hidden="true"><i></i></div>
        <div class="pcb-wall">${windows.map((w, i) => win(w, i, known && !off)).join("") || `<span class="pcb-win unknown"></span>`.repeat(12)}</div></div>
      <div class="pcb-street">${street()}</div></div>`;
  }
  return { render, toggleDoors() { allDoors = !allDoors; } };
}
