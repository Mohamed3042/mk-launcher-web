// Settings: the choices he decides. Every control changes behaviour: Reels topics, auto-advance, "start where I
// left off", video clips and their channel list are shared by his devices (server); voice and read-aloud stay on
// this device. The launcher (#/settings) and MK News (news/#/settings) run this same module: in MK News (d.place
// "news") it shows Saved stories, his Guests, Reels, Video clips and the way back, in the Newsreel look. A guest
// (MK News opened from his invite link, d.guest) gets Sharing, Reels on their own device and About: nothing of his.
import { devicePrefs } from "./reels-prefs.js";
import * as source from "./source.js";
import { NAMES } from "./skin-rules.js";
import { createSettingsScene } from "./scene-settings.js";
import { nextVoice } from "./sheets-rules.js";
import { OWNER, REPO_OWNER, TOKENS_PAGE, keyName } from "./news/invite.js";

const LOOKS = {
  classic: `${NAMES.classic}: the launcher's glass look.`,
  ink: `${NAMES.ink}: black liquid behind the launcher.`,
  tar: `${NAMES.tar}: every app hangs in a web of black tar.`,
};
const BACKUP_WORDS = {
  pushed: "Pushed", current: "Up to date", working: "Pushing…", waiting: "First push soon", error: "Couldn't push",
  refused: "Refused by the leak check", published: "Published", off: "Off",
};

const UPDATE_WORDS = {
  current: "Up to date", updated: "Updated, restarting", blocked: "Paused", error: "Couldn't check",
  waiting: "First check soon", off: "Off",
};

export function createSettings(d, reels) {
  const { $, esc, g, api, post, toast, ago, theme, setTheme, look, setLook, phonePanel, inside } = d;
  const inNews = d.place === "news";
  const device = devicePrefs(globalThis.localStorage);
  const S = { reels: null, health: null, voices: [], busy: false, insideApps: [], saved: null, clips: null, invites: null };
  const insideOn = () => { const v = inside?.get(); return typeof v === "boolean" ? v : !!inside?.phone(); };
  const box = createSettingsScene({ esc, g, ago });
  const scene = () => !inNews && !!d.scene?.(); // the box of models: the launcher's own Settings, in every look but the third
  let drawn = "", next = null;
  const guestNow = () => (inNews && d.guest ? d.guest() : null);
  const pcOnly = () => source.BACKUP && !guestNow(); // a guest's Reels choices are their own, on their device

  const shared = () => S.reels?.settings || reels.data?.settings || null;
  const scope = (where) => `<span class="scope">${g(where === "device" ? "phone" : "refresh")}${where === "device" ? "This device" : "All your devices"}</span>`;
  const sw = (act, on, label) => pcOnly() && act !== "set-read"
    ? `<button class="switch needs-pc" type="button" role="switch" aria-checked="${on}" aria-disabled="true" data-act="needs-pc" data-why="settings" aria-label="${esc(label)}"><i></i></button>`
    : `<button class="switch" type="button" role="switch" aria-checked="${on}" data-act="${act}" aria-label="${esc(label)}"><i></i></button>`;
  const shareAct = (act) => (pcOnly() ? `data-act="needs-pc" data-why="settings" aria-disabled="true"` : `data-act="${act}"`);
  const day = (iso) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  function row(title, text, control, where, extra = "") {
    return `<div class="set-row${extra}"><div class="set-text"><b>${title}</b>${text ? `<span>${text}</span>` : ""}${where ? scope(where) : ""}</div>
      <div class="set-ctl">${control}</div></div>`;
  }

  const paceSeg = (s) => `<div class="seg" role="group" aria-label="Auto-advance speed">${["relaxed", "normal", "fast"].map((p) => `<button type="button" ${shareAct("set-pace")} data-v="${p}" aria-pressed="${s.pace === p}" ${s.auto_advance ? "" : "disabled"}>${p[0].toUpperCase() + p.slice(1)}</button>`).join("")}</div>`;
  function voiceCtl(dev) {
    const voices = S.voices.length
      ? `<select id="set-voice" aria-label="Voice"><option value="">Device default</option>${S.voices.map((v) => `<option value="${esc(v.voiceURI)}" ${v.voiceURI === dev.voice ? "selected" : ""}>${esc(v.name)}${v.lang ? ` · ${esc(v.lang)}` : ""}</option>`).join("")}</select>`
      : `<span class="muted">${globalThis.speechSynthesis ? "Loading voices…" : "This browser can't read aloud"}</span>`;
    return `${voices}<button class="btn sm ghost" type="button" data-act="set-sample" ${globalThis.speechSynthesis ? "" : "disabled"}>${g("volume")}Try it</button>`;
  }

  // A guest's Settings: who shared it, their Reels choices on this device, About. Never his lists or his apps.
  function guestHtml(gu, s, dev) {
    const reelsCard = !s ? `<div class="skeleton" style="height:260px;border-radius:18px"></div>` : `<div class="set-card">
        ${row("Auto-advance", "Moves on after a calm reading time. Tap a reel to pause it.", sw("set-auto", s.auto_advance, "Auto-advance"), "device")}
        ${row("Speed", "How long each reel stays.", paceSeg(s), "", s.auto_advance ? " sub wrap" : " sub wrap off")}
        ${row("Read aloud automatically", "Each reel reads itself out when it comes up.", sw("set-read", dev.readAloud, "Read aloud automatically"), "device")}
        ${row("Voice", "The voice for Listen and read aloud.", voiceCtl(dev), "device", " wrap")}
      </div>`;
    return `<div class="settings news-settings guest-settings">
      <section class="section"><div class="section-head"><h2>Sharing</h2></div><div class="set-card">
        ${row("Shared by", "", `<span class="set-val">${esc(OWNER)}</span>`)}
        ${row("Invite for", "", `<span class="set-val" dir="auto">${esc(gu.name)}</span>`)}
        <button class="set-link danger" type="button" data-act="set-leave">${g("x")}<span><b>Leave</b><span>Forgets this invite on this device. ${esc(OWNER)}'s news stays as it is.</span></span></button></div></section>
      <section class="section"><div class="section-head"><h2>Reels</h2></div>${reelsCard}</section>
      <section class="section"><div class="section-head"><h2>About</h2></div><div class="set-card pad">
        <p class="about-line"><b>MK News</b> is the AI news ${esc(OWNER)} follows: lab blogs, status pages, release notes, papers, Hacker News and GitHub. New stories land through the day.</p></div></section>
    </div>`;
  }

  // His guests: everyone with an invite link, and the way to make another. Inviting happens on the PC's own copy.
  function guestsCard() {
    if (source.BACKUP) return `<div class="set-card pad"><p class="sub needs-pc-line">${g("monitor")}${esc(source.REASON.invite)}</p></div>`;
    const now = Date.now();
    const rows = (S.invites || []).map((e) => {
      const ended = Date.parse(e.expires) <= now;
      const when = `Made ${day(e.made)} · ${ended ? "ended" : "ends"} ${e.expires_known ? "" : "about "}${day(e.expires)}`;
      return `<div class="set-row col invite-item" data-invite="${esc(e.id)}">
        <div class="invite-line"><b dir="auto">${esc(e.name)}</b><span class="invite-key" aria-label="Key ending ${esc(String(e.last4).split("").join(" "))}">${g("lock")}…${esc(e.last4)}</span></div>
        <span class="invite-when${ended ? " ended" : ""}">${esc(when)}</span>
        <div class="btns"><a class="btn sm ghost" href="${TOKENS_PAGE}" target="_blank" rel="noopener noreferrer" data-stop="${esc(e.id)}" aria-describedby="stop-${esc(e.id)}">${g("external")}Stop access</a>
          <button class="btn sm ghost" type="button" data-act="set-invite-remove" data-id="${esc(e.id)}" aria-label="Remove ${esc(e.name)} from the list">Remove from list</button></div>
        <p class="invite-stop" id="stop-${esc(e.id)}" hidden>On GitHub, open “${esc(keyName(e.name))}” and press Delete. ${esc(e.name)}'s link stops working at once.</p></div>`;
    }).join("");
    return `<div class="set-card">
      <a class="set-link" href="#/invite">${g("user")}<span><b>Invite someone</b><span>A link for family or friends, with a key of their own. It works even when your PC is off.</span></span>${g("chevron-right")}</a>
      ${S.invites == null ? `<div class="set-row"><span class="muted">Loading your guests…</span></div>` : rows}</div>`;
  }

  function render() {
    const s = shared();
    const dev = device.get();
    const gu = guestNow();
    if (gu) return guestHtml(gu, s, dev);
    if (scene()) {
      const kept = !S.reels && !reels.data && !source.BACKUP ? d.localGet("settings", null) : null; // what this device saw last
      const from = S.reels || reels.data || kept?.reels;
      return box.render({ s: s || kept?.reels?.settings || null, topics: from?.topics || [], total: from?.items?.length ?? from?.total ?? 0, seen: from?.seen?.length ?? 0, dev, voices: S.voices, canSpeak: !!globalThis.speechSynthesis,
        look: look(), theme: theme(), hasInside: !!inside && !source.BACKUP, inside: insideOn(), health: S.health || kept?.health || null, clips: S.clips || from?.clips || null,
        backup: source.BACKUP, snapAt: S.snapAt, liveOrigin: S.liveOrigin, selfRepo: S.selfRepo || d.selfRepo?.() || "", owner: REPO_OWNER });
    }
    const topics = S.reels?.topics || reels.data?.topics || [];
    const off = new Set(s?.topics_off || []);
    let reelsCard;
    if (!s) {
      reelsCard = `<div class="skeleton" style="height:320px;border-radius:18px"></div>`;
    } else {
      const chips = topics.map((t) => `<button class="chip${source.BACKUP ? " needs-pc" : ""}" type="button" ${shareAct("set-topic")} data-v="${esc(t.id)}" aria-pressed="${!off.has(t.id)}">${g(off.has(t.id) ? "plus" : "check")}${esc(t.label)}<span class="count">${t.count}</span></button>`).join("");
      const total = S.reels?.items?.length ?? reels.data?.items?.length ?? 0;
      const seen = S.reels?.seen?.length ?? reels.data?.seen?.length ?? 0;
      reelsCard = `<div class="set-card">
        <div class="set-row col"><div class="set-text"><b>Topics</b><span>Reels show stories from the topics that are on. A story stays if any of its topics is on.</span>${scope("shared")}</div>
          <div class="chips wrap" role="group" aria-label="Topics">${chips || `<span class="muted">Topics appear once MK News has stories.</span>`}</div></div>
        ${row("Auto-advance", "Moves on after a calm reading time. Tap a reel to pause it.", sw("set-auto", s.auto_advance, "Auto-advance"), "shared")}
        ${row("Speed", "How long each reel stays.", paceSeg(s), "", s.auto_advance ? " sub wrap" : " sub wrap off")}
        ${row("Start where I left off", "Open Reels at the first story you haven't seen.", sw("set-resume", s.resume, "Start where I left off"), "shared")}
        ${row("Read aloud automatically", "Each reel reads itself out when it comes up.", sw("set-read", dev.readAloud, "Read aloud automatically"), "device")}
        ${row("Voice", "The voice for Listen and read aloud.", voiceCtl(dev), "device", " wrap")}
        ${row("Seen reels", `${seen} of ${total} seen`, `<button class="btn sm ghost" type="button" data-act="set-clear-seen" ${seen ? "" : "disabled"}>${g("rotate-ccw")}Start over</button>`, source.BACKUP ? "device" : "shared")}
      </div>${source.BACKUP ? `<p class="sub needs-pc-line">${g("monitor")}${esc(source.REASON.settings)}</p>` : ""}`;
    }
    const clipsCard = s ? clipsHtml(s) : "";
    const t = theme();
    const themeSeg = [["auto", "Auto", "sun-moon"], ["dark", "Dark", "moon"], ["light", "Light", "sun"]]
      .map(([v, l, i]) => `<button type="button" data-act="set-theme" data-v="${v}" aria-pressed="${t === v}">${g(i)}${l}</button>`).join("");
    const k = look ? look() : "classic"; // MK News shares this file and has no look switch
    const lookSeg = [["classic", NAMES.classic, "layers"], ["ink", NAMES.ink, "droplet"], ["tar", NAMES.tar, "web"]]
      .map(([v, l, i]) => `<button type="button" data-act="set-look" data-v="${v}" aria-pressed="${k === v}">${g(i)}${l}</button>`).join("");
    const appearance = `<section class="section"><div class="section-head"><h2>Appearance</h2></div><div class="set-card">
        ${row("Look", LOOKS[k] || "", `<div class="seg" role="group" aria-label="Look">${lookSeg}</div>`, "device", " wrap")}
        ${k === "classic" ? row("Theme", "Auto follows your device.", `<div class="seg" role="group" aria-label="Theme">${themeSeg}</div>`, "device", " wrap") : ""}</div></section>`;
    const h = S.health;
    const up = h?.update || {};
    const word = UPDATE_WORDS[up.state] || (h ? "Unknown" : "Checking…");
    const mark = up.state === "current" ? "up" : ["error", "blocked"].includes(up.state) ? "down" : "";
    const bk = h?.backup || {};
    const bWord = (part) => BACKUP_WORDS[part?.state] || (h ? "Unknown" : "Checking…");
    const bMark = (part) => (["pushed", "current", "published"].includes(part?.state) ? "up" : ["error", "refused"].includes(part?.state) ? "down" : "");
    const backupCard = source.BACKUP ? `<div class="set-card pad"><dl class="kv set-kv">
        <dt>Snapshot</dt><dd>${S.snapAt ? esc(source.whenWords(S.snapAt)) : "none yet"}</dd>
        <dt>Key</dt><dd>${source.tokenFrom() === "mkc" ? "Your MK Cinema key" : source.tokenFrom() ? "Saved in this browser" : "Not connected"}</dd>
        <dt>Repo</dt><dd><span class="mono">${esc(source.REPO_NAME)}</span> (private)</dd></dl>
        <p class="sub">The PC pushes a snapshot every 10 minutes when something changed. This copy reads it with your read-only key.</p>
        <div class="btns" style="margin-top:12px">${S.liveOrigin ? `<a class="btn sm" href="${esc(S.liveOrigin)}/">${g("monitor")}Open the live launcher</a>` : ""}
        <button class="btn sm ghost" type="button" data-act="forget-key">${g("x")}Forget key</button></div></div>`
      : `<div class="set-card pad"><dl class="kv set-kv">
        <dt>Backup</dt><dd><a href="${esc(bk.url || source.BACKUP_URL)}" target="_blank" rel="noopener">${esc((bk.url || source.BACKUP_URL).replace(/^https:\/\//, ""))}</a></dd>
        <dt>Snapshot</dt><dd><span class="st ${bMark(bk.snapshot)}"><i></i>${esc(bWord(bk.snapshot))}</span>${bk.snapshot?.pushed_at ? ` <span class="muted">· last pushed ${esc(ago(bk.snapshot.pushed_at))}</span>` : ""}${bk.snapshot?.detail ? ` <span class="muted">· ${esc(bk.snapshot.detail)}</span>` : ""}</dd>
        <dt>App shell</dt><dd><span class="st ${bMark(bk.web)}"><i></i>${esc(bWord(bk.web))}</span>${bk.web?.published_at ? ` <span class="muted">· ${esc(ago(bk.web.published_at))}</span>` : ""}${bk.web?.detail ? ` <span class="muted">· ${esc(bk.web.detail)}</span>` : ""}</dd>
        <dt>Guest news</dt><dd><span class="st ${bMark(bk.news)}"><i></i>${esc(bWord(bk.news))}</span>${bk.news?.pushed_at ? ` <span class="muted">· last pushed ${esc(ago(bk.news.pushed_at))}</span>` : ""}${bk.news?.held ? ` <span class="muted">· ${bk.news.held} ${bk.news.held === 1 ? "story" : "stories"} held back by the privacy check</span>` : ""}${bk.news?.detail ? ` <span class="muted">· ${esc(bk.news.detail)}</span>` : ""}</dd></dl>
        <p class="sub">If the PC goes down, open the backup: it shows what was last true and greys out what needs the PC. It asks once for a read-only key to <b>${esc(bk.repo ? bk.repo.split("/").pop() : source.REPO_NAME)}</b>.</p>
        <div class="btns" style="margin-top:12px"><button class="btn sm" type="button" data-act="copy" data-text="${esc(bk.url || source.BACKUP_URL)}">${g("copy")}Copy backup link</button></div></div>`;
    const updates = `<dl class="kv set-kv">
      <dt>Version</dt><dd class="num">${esc(h?.version || "…")}</dd>
      <dt>Updates</dt><dd><span class="st ${mark}"><i></i>${esc(word)}</span>${up.detail ? ` <span class="muted">· ${esc(up.detail)}</span>` : ""}</dd>
      <dt>Commit</dt><dd><span class="mono">${esc(up.head || "–")}</span></dd>
      <dt>Last check</dt><dd>${up.at ? esc(ago(up.at)) : "not yet"}</dd></dl>
      <p class="sub">The PC copy checks GitHub every few minutes and restarts itself on new code.</p>`;
    if (inNews) {
      const n = S.saved?.length;
      return `<div class="settings news-settings">
      <section class="section"><div class="section-head"><h2>Saved stories</h2></div><div class="set-card">
        <a class="set-link" href="#/saved">${g("bookmark")}<span><b>Saved for Claude</b><span>${n == null ? "Loading…" : n ? `${n} ${n === 1 ? "story" : "stories"}, ready to open in Claude` : "Nothing saved yet. Tap Save on any story."}</span></span>${n ? `<span class="count num">${n}</span>` : ""}${g("chevron-right")}</a></div></section>
      <section class="section"><div class="section-head"><h2>Guests</h2></div>${guestsCard()}</section>
      <section class="section"><div class="section-head"><h2>Reels</h2></div>${reelsCard}</section>
      <section class="section"><div class="section-head"><h2>Video clips</h2></div>${clipsCard}</section>
      <section class="section"><div class="section-head"><h2>About</h2></div><div class="set-card">
        <a class="set-link" href="../">${g("back")}<span><b>MK Launcher</b><span>All your apps, sites and changes</span></span>${g("chevron-right")}</a>
        <a class="set-link" href="../#/settings">${g("settings")}<span><b>Launcher settings</b><span>Theme, backup and updates</span></span>${g("chevron-right")}</a></div></section>
    </div>`;
    }
    return `<div class="settings">
      ${appearance}
      <section class="section"><div class="section-head"><h2>Reels</h2></div>${reelsCard}</section>
      <section class="section"><div class="section-head"><h2>Video clips</h2></div>${clipsCard}</section>
      ${source.BACKUP || !inside ? "" : `<section class="section"><div class="section-head"><h2>Apps</h2></div><div class="set-card">
        ${row("Open apps inside the Launcher", `Full screen, no browser bars, with a Back to Launcher button you can drag to any corner. Only apps that allow it${S.insideApps.length ? ` (${esc(S.insideApps.join(", "))})` : ""}; the rest open in the browser.`, sw("set-inside", insideOn(), "Open apps inside the Launcher"), "device")}</div></section>`}
      <section class="section"><div class="section-head"><h2>Backup on GitHub</h2></div>${backupCard}</section>
      ${source.BACKUP ? "" : `<section class="section"><div class="section-head"><h2>Updates</h2></div><div class="set-card pad">${updates}</div></section>`}
      <section class="section"><div class="section-head"><h2>About</h2></div><div class="set-card">
        <a class="set-link" href="news/">${g("news")}<span><b>MK News</b><span>Your AI news, filtered to your work</span></span>${g("chevron-right")}</a>
        ${!source.BACKUP && S.selfRepo ? `<a class="set-link" href="https://github.com/${esc(S.owner)}/${esc(S.selfRepo)}" target="_blank" rel="noopener">${g("github")}<span><b>MK Launcher on GitHub</b><span>The code, private repo</span></span>${g("external")}</a>` : ""}
        <button class="set-link" type="button" data-act="phone">${g("phone")}<span><b>Put it on your phone</b><span>${source.BACKUP ? "Add the backup to your Home Screen" : "Add to Home Screen over Tailscale"}</span></span>${g("chevron-right")}</button>
      </div></section>
    </div>`;
  }

  // Real clips: the switch, where they come from, and the channel list he edits (add a handle, remove one).
  function clipsHtml(s) {
    const st = S.clips || S.reels?.clips || reels.data?.clips || null;
    const found = st?.channels || {};
    const chans = (s.channels || []).map((h) => {
      const f = found[h];
      const note = !f ? (st?.at ? "Looking soon" : "Not looked at yet") : f.error ? f.error : `${f.found} Shorts`;
      return `<li class="chan${f?.error ? " bad" : ""}"><span class="chan-name"><b dir="auto">${esc(f?.name || h)}</b><span>${esc(h)} · ${esc(note)}</span></span>
        <button class="icon-btn" type="button" ${shareAct("set-chan-del")} data-v="${esc(h)}" aria-label="Remove ${esc(h)}">${g("x")}</button></li>`;
    }).join("");
    const when = !st ? "" : !st.available ? "yt-dlp is not installed on the PC, so no clips can be found." :
      st.refreshing ? "Looking for clips now…" : st.at ? `Last looked ${ago(st.at)} · ${st.count} ${st.count === 1 ? "clip" : "clips"} found` : "The first look runs a minute after the PC starts.";
    return `<div class="set-card">
      ${row("Video clips", "Real short videos about your topics, mixed into Reels: about two clips for every story. Muted until you tap for sound.", sw("set-clips", s.clips !== false, "Video clips"), "shared")}
      <div class="set-row col${s.clips === false ? " off" : ""}"><div class="set-text"><b>Channels</b><span>Clips come from these channels' Shorts and from searches for your topics. Only clips from the last 30 days, 90 seconds or less.</span>${when ? `<span class="clip-state">${esc(when)}</span>` : ""}${scope("shared")}</div>
        <ul class="chans" aria-label="Channels">${chans || `<li class="muted">No channels. Clips come from topic searches only.</li>`}</ul>
        ${source.BACKUP ? "" : `<form class="chan-add" data-form="chan-add"><label class="sr" for="chan-new">YouTube channel handle</label>
          <input id="chan-new" type="text" placeholder="Add a channel, like @Fireship" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" maxlength="80">
          <button class="btn sm" type="submit" data-act="set-chan-add">${g("plus")}Add</button></form>`}</div>
    </div>`;
  }

  function paint() {
    if (!$(".settings")) return;
    if (scene()) return paintBox();
    const y = window.scrollY;
    $("#view").innerHTML = d.frame ? d.frame(render()) : `<h1 class="page-title">Settings</h1>` + render();
    window.scrollTo(0, y);
    bindVoice();
  }
  /** only what is different is drawn again: the other models keep working, the keyboard and what he is typing stay */
  function paintBox() {
    const html = render(), root = $(".box-room");
    if (html === drawn && root) return;
    drawn = html;
    const t = document.createElement("template"); t.innerHTML = html;
    const fresh = t.content.firstElementChild, a = document.activeElement, was = root?.contains(a) ? [a.dataset.act, a.dataset.v, a.id] : null;
    if (!root) { $("#view").innerHTML = `<h1 class="page-title">Settings</h1>` + html; bindVoice(); return; }
    const patch = (o, n) => {
      if (o.isEqualNode(n)) return;
      const deep = o.children.length === n.children.length && o.tagName === n.tagName && o.matches(".box-room, .box, .mdl-grid, .mdl-rooms, .mdl-topics");
      if (!deep) { if (o.querySelector?.("#chan-new")?.value) { drawn = ""; return; } o.replaceWith(n.cloneNode(true)); return; }
      if (!o.matches(".box-room")) o.className = n.className;
      [...o.children].forEach((c, i) => patch(c, n.children[i]));
    };
    patch(root, fresh);
    bindVoice();
    if (was && !$(".box-room").contains(document.activeElement)) (was[2] ? $(`#${was[2]}`) : $(`.box-room [data-act="${was[0]}"]${was[1] ? `[data-v="${CSS.escape(was[1])}"]` : ""}`))?.focus({ preventScroll: true });
  }
  function keep() { if (scene() && !source.BACKUP && S.reels) d.localSet("settings", { reels: { settings: S.reels.settings, topics: S.reels.topics, total: S.reels.items?.length ?? S.reels.total, seen: S.reels.seen, clips: S.clips }, health: S.health }); }
  function bindVoice() {
    $('[data-form="chan-add"]')?.addEventListener("submit", (e) => { e.preventDefault(); act("set-chan-add"); }); // Enter adds it
    $("#set-voice")?.addEventListener("change", (e) => {
      if (!device.set({ voice: e.target.value })) toast("This browser won't save settings (private mode?)");
      else toast("Voice saved on this device");
    });
  }
  function loadVoices() {
    const synth = globalThis.speechSynthesis;
    if (!synth) return;
    const pick = () => {
      const all = synth.getVoices() || [];
      // the device's own language first, then English, then the rest
      const lang = (navigator.language || "en").slice(0, 2);
      S.voices = [...all].sort((a, b) => (b.lang.startsWith(lang) - a.lang.startsWith(lang)) || (b.lang.startsWith("en") - a.lang.startsWith("en")) || a.name.localeCompare(b.name));
      paint();
    };
    pick();
    synth.addEventListener?.("voiceschanged", pick, { once: true });
  }

  async function mount() {
    bindVoice();
    loadVoices();
    const gu = guestNow(), his = inNews && !gu;
    const none = Promise.resolve(null);
    if (scene()) { // each answer is drawn when it comes: a slow one holds up no other
      S.snapAt = source.BACKUP ? source.snapshotAt() : 0;
      const got = (path, fn) => api(path).then((v) => { fn(v); keep(); if ($(".box-room")) paint(); }).catch(() => {});
      got("/api/reels", (v) => { if (S.busy) v = { ...v, settings: S.reels.settings }; S.reels = v; reels.data = v; S.clips = v.clips || null; });
      got("/api/health", (v) => { S.health = v; });
      if (source.BACKUP) got("/api/apps", (v) => { S.liveOrigin = v.public_origin || ""; });
      return;
    }
    const [r, h, a, sv, iv] = await Promise.allSettled([api("/api/reels"), gu ? none : api("/api/health"), inNews ? none : api("/api/apps"),
      his ? api("/api/news/saved") : none, his && !source.BACKUP ? api("/api/news/invites") : none]);
    if (r.status === "fulfilled") { S.reels = r.value; reels.data = r.value; S.clips = r.value.clips || null; }
    if (sv.status === "fulfilled" && sv.value) S.saved = sv.value.items || [];
    else if (inNews) S.saved = [];
    if (his && !source.BACKUP) S.invites = iv.status === "fulfilled" && iv.value ? iv.value.items || [] : [];
    if (h.status === "fulfilled") S.health = h.value;
    if (a.status === "fulfilled" && a.value) S.insideApps = (a.value.apps || []).filter((x) => x.open === "inside").map((x) => x.name);
    if (a.status === "fulfilled" && a.value) { S.selfRepo = a.value.self_repo || ""; S.owner = "Mohamed3042"; S.liveOrigin = a.value.public_origin || ""; }
    S.snapAt = source.BACKUP ? source.snapshotAt() : 0;
    paint();
  }

  async function saveShared(changes, done) {
    const before = shared() || (scene() ? d.localGet("settings", null)?.reels?.settings : null);
    if (!before) return false;
    if (S.busy) { // a slow PC is still saving the last press: show this one and send it next
      if (!scene()) return false;
      S.reels = { ...S.reels, settings: { ...S.reels.settings, ...changes } };
      next = { changes: { ...next?.changes, ...changes }, done: done || next?.done, tell: next?.tell || [] };
      paint();
      return new Promise((ok) => next.tell.push(ok));
    }
    let saved = false;
    S.busy = true;
    S.reels = { ...(S.reels || reels.data), settings: { ...before, ...changes } }; // show it at once
    paint();
    try {
      const res = await post("/api/settings", { reels: changes });
      S.reels.settings = { ...res.reels, ...next?.changes };
      if (res.clips) S.clips = res.clips;
      reels.invalidate();
      if (changes.topics_off || changes.channels || "clips" in changes) {
        const fresh = await api("/api/reels");
        if (next) fresh.settings = { ...fresh.settings, ...next.changes };
        S.reels = fresh; reels.data = fresh;
        if (fresh.clips) S.clips = fresh.clips;
      } else if (reels.data) reels.data = { ...reels.data, settings: res.reels };
      saved = true;
      if (done) toast(done);
    } catch (e) {
      S.reels = { ...S.reels, settings: before };
      toast(scene() ? "Couldn't save that. Is your PC on?" : `Couldn't save: ${e.message}`);
      next?.tell.forEach((ok) => ok(false));
      next = null;
    }
    S.busy = false;
    keep();
    paint();
    if (next) { const n = next; next = null; const ok = await saveShared(n.changes, n.done); n.tell.forEach((f) => f(ok)); }
    return saved;
  }

  async function act(name, el) {
    const s = shared() || (scene() ? d.localGet("settings", null)?.reels?.settings : null);
    switch (name) {
      case "set-topic": {
        const off = new Set(s.topics_off);
        off.has(el.dataset.v) ? off.delete(el.dataset.v) : off.add(el.dataset.v);
        await saveShared({ topics_off: [...off] });
        $(`[data-act="set-topic"][data-v="${CSS.escape(el.dataset.v)}"]`)?.focus();
        break;
      }
      case "set-auto": await saveShared({ auto_advance: !s.auto_advance }); $('[data-act="set-auto"]')?.focus(); break;
      case "set-pace": await saveShared({ pace: el.dataset.v }); $(`[data-act="set-pace"][data-v="${el.dataset.v}"]`)?.focus(); break;
      case "set-resume": await saveShared({ resume: !s.resume }); $('[data-act="set-resume"]')?.focus(); break;
      case "set-read": {
        const on = !device.get().readAloud;
        if (!device.set({ readAloud: on })) toast("This browser won't save settings (private mode?)");
        paint();
        $('[data-act="set-read"]')?.focus();
        break;
      }
      case "set-voice-step": {
        if (!device.set({ voice: nextVoice(S.voices, device.get().voice, Number(el.dataset.v)) })) toast("This browser won't save settings (private mode?)");
        paint();
        await act("set-sample", el); // a voice is chosen by ear
        break;
      }
      case "set-sample": {
        const synth = globalThis.speechSynthesis;
        if (!synth) break;
        synth.cancel();
        const u = new SpeechSynthesisUtterance("This is how your reels will sound.");
        const v = (synth.getVoices() || []).find((x) => x.voiceURI === device.get().voice);
        if (v) { u.voice = v; u.lang = v.lang; }
        synth.speak(u);
        break;
      }
      case "set-clear-seen": {
        try {
          await post("/api/reels/reset");
          S.reels = { ...S.reels, seen: [] };
          if (reels.data) reels.data = { ...reels.data, seen: [] };
          reels.invalidate();
          toast("Reels start from the top again");
        } catch (e) { toast(e.message); }
        paint();
        break;
      }
      case "set-inside": {
        if (!inside.set(!insideOn())) toast("This browser won't save settings (private mode?)");
        else toast(insideOn() ? "Apps open inside the Launcher on this device" : "Apps open in the browser on this device");
        paint();
        $('[data-act="set-inside"]')?.focus();
        break;
      }
      case "set-clips": await saveShared({ clips: s.clips === false }, s.clips === false ? "Clips are on" : "Clips are off"); $('[data-act="set-clips"]')?.focus(); break;
      case "set-chan-add": {
        const input = $("#chan-new");
        const raw = (input?.value || "").trim();
        const handle = raw ? (raw.match(/@[A-Za-z0-9._-]+/)?.[0] || `@${raw.replace(/^.*\/(?=[^/]+\/?$)/, "").replace(/\/$/, "")}`) : "";
        if (!handle || handle === "@") { input?.focus(); break; }
        if ((s.channels || []).some((h) => h.toLowerCase() === handle.toLowerCase())) { toast(`${handle} is already on the list`); break; }
        input.value = ""; // the list is drawn again only when nothing is being typed
        const kept = await saveShared({ channels: [...(s.channels || []), handle] }, `Added ${handle}. Looking for its clips now.`);
        if (!kept && scene() && $("#chan-new") && !$("#chan-new").value) $("#chan-new").value = raw;
        $("#chan-new")?.focus();
        break;
      }
      case "set-chan-del": {
        const left = (s.channels || []).filter((h) => h !== el.dataset.v);
        await saveShared({ channels: left }, `Removed ${el.dataset.v}`);
        break;
      }
      case "set-theme": setTheme(el.dataset.v); paint(); $(`[data-act="set-theme"][data-v="${el.dataset.v}"]`)?.focus(); break;
      case "set-look": setLook(el.dataset.v); paint(); $(`[data-act="set-look"][data-v="${el.dataset.v}"]`)?.focus(); break;
      case "set-leave": d.leave?.(); break;
      case "set-invite-remove": {
        try {
          S.invites = (await post("/api/news/invites/remove", { id: el.dataset.id })).items || [];
          toast("Removed from the list. The link still works until you stop it on GitHub.");
        } catch (e) { toast(e.message); }
        paint();
        $('a[href="#/invite"]')?.focus();
        break;
      }
      default: break;
    }
  }

  return { render: () => (drawn = render()), mount, act, paint, unmount() { box.leave(); } };
}
