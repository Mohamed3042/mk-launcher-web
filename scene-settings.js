// Settings: a box of small working models. Each one shows what it does by doing it; press a model and it works the other way.
// No sentence explains anything: a name, the word it stands on, and the model itself.
import * as R from "./sheets-rules.js";
import * as source from "./source.js";
import { NAMES } from "./skin-rules.js";

const card = (n = 1) => `<i class="mdl-card c${n}"></i>`;
export const MODELS = { // what is inside each small phone; `on` and `off` differ in what happens, not only in colour
  auto: () => `<span class="mdl-phone"><span class="mdl-feed">${card(1)}${card(2)}${card(3)}${card(1)}</span></span>`,
  resume: () => `<span class="mdl-phone"><span class="mdl-feed">${card(1)}${card(2)}${card(3)}</span><b class="mdl-mark"></b></span>`,
  read: () => `<span class="mdl-phone"><span class="mdl-feed">${card(2)}</span></span><span class="mdl-waves"><i></i><i></i><i></i></span>`,
  clips: () => `<span class="mdl-phone"><span class="mdl-feed mix">${card(1)}<i class="mdl-card clip"><u></u></i><i class="mdl-card clip b"><u></u></i>${card(3)}</span></span>`,
  inside: () => `<span class="mdl-phone framed"><i class="mdl-bar"></i><i class="mdl-app"></i></span>`,
};

export function createSettingsScene(d) {
  const { esc, g, ago } = d;
  let woke = false;

  /** `m` is everything Settings knows: { s, topics, total, seen, dev, voices, canSpeak, look, theme, inside, insideApps, health, clips, backup... } */
  function render(m) {
    const known = !!m.s, s = m.s || { auto_advance: true, pace: "normal", resume: true, topics_off: [], channels: [] }, enter = !woke; woke = true;
    const lock = m.backup, act = (name) => (lock ? 'data-act="needs-pc" data-why="settings" aria-disabled="true"' : `data-act="${name}"`);
    const model = (kind, title, on, attrs, dim = "") => `<button type="button" class="mdl ${kind} ${on ? "on" : "off"}${lock && attrs.includes("needs-pc") ? " needs-pc" : ""}${dim}" role="switch" aria-checked="${!!on}" data-vk-dip="none" ${attrs}><span class="mdl-stage" aria-hidden="true">${MODELS[kind]()}</span><b>${title}</b><em>${on ? "On" : "Off"}</em></button>`;
    const room = (group, v, label, on, inner) => `<button type="button" class="mdl-room ${v}" data-act="set-${group}" data-v="${v}" aria-pressed="${on}" data-vk-dip="none"><span class="mdl-view" aria-hidden="true">${inner}</span><b>${esc(label)}</b></button>`;
    const looks = `<section class="box wide-box" aria-label="Look"><div class="mdl-rooms">${room("look", "classic", NAMES.classic, m.look === "classic", "<i></i><u></u>")}${room("look", "ink", NAMES.ink, m.look === "ink", '<i></i><u></u>')}${room("look", "tar", NAMES.tar, m.look === "tar", '<svg viewBox="0 0 100 70" preserveAspectRatio="none"><path d="M0 8Q50 40 100 4M8 0Q30 44 20 70M92 0Q66 40 84 70M0 50Q50 30 100 56M50 24V70"/></svg><i></i><u></u>')}</div>
      ${m.look === "classic" ? `<div class="mdl-rooms skies">${room("theme", "light", "Light", m.theme === "light", "<i></i>")}${room("theme", "dark", "Dark", m.theme === "dark", "<i></i>")}${room("theme", "auto", "Auto", m.theme === "auto", "<i></i><u></u>")}</div>` : ""}</section>`;

    let reels = "", lists = "";
    {
      const pace = `<div class="mdl pace${s.auto_advance ? "" : " rest"}" role="group" aria-label="Speed"><span class="mdl-lanes">${[["relaxed", "Slow"], ["normal", "Normal"], ["fast", "Fast"]].map(([v, l]) => `<button type="button" ${act("set-pace")} data-v="${v}" aria-pressed="${s.pace === v}" data-vk-dip="none"${s.auto_advance ? "" : " disabled"}><i aria-hidden="true"><u></u></i><span>${l}</span></button>`).join("")}</span><b>Speed</b></div>`;
      const at = m.voices.find((v) => v.voiceURI === m.dev.voice), name = at ? at.name.replace(/\s*\(.*\)$/, "") : "This device's voice";
      const voice = m.canSpeak ? `<div class="mdl voice"><div class="mdl-voice"><button type="button" class="icon-btn" data-act="set-voice-step" data-v="-1" aria-label="Voice before"${m.voices.length ? "" : " disabled"}>${g("chevron-left")}</button>
        <button type="button" class="mdl-say" data-act="set-sample" data-vk-dip="none" aria-label="Hear ${esc(name)}">${g("volume")}</button>
        <button type="button" class="icon-btn" data-act="set-voice-step" data-v="1" aria-label="Next voice"${m.voices.length ? "" : " disabled"}>${g("chevron-right")}</button></div><b dir="auto">${esc(name)}</b><em>Voice</em></div>` : "";
      const part = m.total ? Math.round((m.seen / m.total) * 100) : 0;
      const seen = `<button type="button" class="mdl seen" data-vk-dip="none" ${m.seen ? 'data-act="set-clear-seen"' : "disabled"} aria-label="${m.seen} of ${m.total} seen. Start over"><span class="mdl-stage"><i class="mdl-ring" style="--p:${part}"><u class="num">${m.seen}<small>of ${m.total}</small></u></i></span><b>Seen</b><em>${m.seen ? "Start over" : "None yet"}</em></button>`;
      reels = `<section class="box${known ? "" : " unknown"}" aria-labelledby="box-reels"${known ? "" : " inert"}><h2 id="box-reels">Reels</h2><div class="mdl-grid">
        ${model("auto", "Auto-play", s.auto_advance, act("set-auto"), ` ${s.pace}`)}${pace}
        ${model("resume", "Start where I stopped", s.resume, act("set-resume"))}${model("clips", "Video clips", s.clips !== false, act("set-clips"))}
        ${model("read", "Read to me", m.dev.readAloud, 'data-act="set-read"')}${voice}${seen}</div></section>`;
      const off = new Set(s.topics_off || []), most = Math.max(1, ...m.topics.map((t) => t.count));
      if (m.topics.length) lists += `<section class="box wide-box" aria-labelledby="box-topics"><h2 id="box-topics">Topics</h2><div class="mdl-topics">${m.topics.map((t) => `<button type="button" ${act("set-topic")} data-v="${esc(t.id)}" aria-pressed="${!off.has(t.id)}" data-vk-dip="none" style="--fs:${R.topicSize(t.count, most)}px">${g(off.has(t.id) ? "plus" : "check")}<span>${esc(t.label)}</span></button>`).join("")}</div></section>`;
      if (known) lists += channels(m, act);
    }
    const inside = m.hasInside ? model("inside", "Open apps in here", m.inside, 'data-act="set-inside"') : "";
    // the lists come last: when they arrive late, nothing above them moves
    return `<div class="settings box-room${enter ? " enter" : ""}">${looks}${reels}<section class="box" aria-labelledby="box-pc"><h2 id="box-pc">This launcher</h2><div class="mdl-grid">${inside}${copyModel(m)}${versionModel(m)}</div>${links(m)}</section>${lists}</div>`;
  }

  function channels(m, act) {
    const { s } = m, found = m.clips?.channels || {};
    const list = (s.channels || []).map((h) => {
      const f = found[h], name = f?.name || h.replace(/^@/, "");
      return `<li class="${f?.error ? "bad" : ""}"><span class="mdl-face" aria-hidden="true">${esc((name.match(/[\p{L}\p{N}]/u) || ["•"])[0].toUpperCase())}</span><b dir="auto">${esc(name)}</b><em>${f?.error ? "Not found" : f ? `${f.found} clips` : ""}</em><button type="button" class="icon-btn" data-vk-dip="none" ${act("set-chan-del")} data-v="${esc(h)}" aria-label="Remove ${esc(name)}">${g("x")}</button></li>`;
    }).join("");
    return `<section class="box wide-box${s.clips === false ? " rest" : ""}" aria-labelledby="box-chan"><h2 id="box-chan">Channels</h2><ul class="mdl-chans">${list}${m.backup ? "" : `<li class="new"><form data-form="chan-add"><label class="sr" for="chan-new">YouTube channel</label><input id="chan-new" type="text" placeholder="@channel" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" maxlength="80" data-vk-dip="none"><button class="icon-btn" type="submit" data-vk-dip="none" data-act="set-chan-add" aria-label="Add channel">${g("plus")}</button></form></li>`}</ul></section>`;
  }
  // The PC on the left, its copy on the right, and what runs between them.
  function copyModel(m) {
    const b = m.health?.backup, s = b?.snapshot;
    const bad = s && ["error", "refused"].includes(s.state), good = s && ["pushed", "current", "working"].includes(s.state), t = m.backup ? m.snapAt : s?.pushed_at;
    const word = m.backup ? "You are on it" : bad ? "Stuck" : good ? "Safe" : s ? (s.state === "off" ? "Off" : "Soon") : "";
    const inner = `<span class="mdl-stage" aria-hidden="true"><span class="mdl-copy ${bad ? "bad" : good || m.backup ? "good" : ""}">${g("monitor")}<i><u></u></i>${g("github")}</span></span><b>Backup</b><em>${[word, t ? esc(ago(t)) : ""].filter(Boolean).join(", ") || "&nbsp;"}</em>`;
    return m.backup ? `<div class="mdl copy">${inner}</div>` : `<a class="mdl copy" href="${esc(b?.url || source.BACKUP_URL)}" target="_blank" rel="noopener" data-vk-dip="none" aria-label="Open the backup">${inner}</a>`;
  }
  function versionModel(m) {
    if (m.backup) return "";
    const u = m.health?.update, word = { current: "Up to date", updated: "Restarting", blocked: "Waiting for you", error: "Couldn't check", waiting: "Checks soon", off: "By hand" }[u?.state] || "";
    return `<div class="mdl version ${u?.state === "current" ? "good" : ["error", "blocked"].includes(u?.state) ? "bad" : ""}"><span class="mdl-stage"><span class="num">${esc(m.health?.version || "")}</span></span><b>Version</b><em>${word || "&nbsp;"}</em></div>`;
  }
  function links(m) {
    return `<div class="mdl-links">${m.backup ? "" : `<button type="button" class="btn" data-act="copy" data-text="${esc(m.health?.backup?.url || source.BACKUP_URL)}">${g("copy")}Copy backup link</button>`}<button type="button" class="btn" data-act="phone">${g("phone")}Put it on my phone</button><a class="btn" href="news/">${g("news")}MK News</a>
      ${m.backup ? `${m.liveOrigin ? `<a class="btn" href="${esc(m.liveOrigin)}/">${g("monitor")}The live one</a>` : ""}<button type="button" class="btn" data-act="forget-key">${g("x")}Forget my key</button>` : m.selfRepo ? `<a class="btn" href="https://github.com/${esc(m.owner)}/${esc(m.selfRepo)}" target="_blank" rel="noopener">${g("github")}Launcher code</a>` : ""}</div>`;
  }
  return { render, leave() { woke = false; } };
}
