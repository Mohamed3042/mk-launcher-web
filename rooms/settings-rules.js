// What the settings say, without a page: every choice by the thing it switches, what it is now and what else it could be, and the words for the launcher's own state.
import { ago, count } from "../body/words.js";

export const PACES = ["fast", "normal", "relaxed"], SPEED = ["fast", "normal", "slow"]; // short to long: one, two, three parts of the cord laced
const on = (v) => (v ? 1 : 0), SWITCH = ["on", "off"];

/** the choices in the order he sees them. name: what it switches. states: [text, to], all he can choose, the one of now is `now`. shared = the PC's answer for the short videos (null: not here yet), device = this device's own.
 *  each: { id, group, name, states, now, note, to 0..1, steps, locked } */
export function choicesOf({ shared = null, topics = [], clips = null, reads = false, inside = null, locked = "", canRead = true }) {
  const out = [], G = "Short videos", s = shared, off = new Set(s?.topics_off || []);
  const add = (id, group, name, yes, texts = SWITCH, more = {}) => out.push({ id, group, name, to: on(yes), now: texts[yes ? 0 : 1], states: texts.map((x, i) => [x, 1 - i]), note: "", locked, ...more });
  if (s) {
    add("auto", G, "Next short video", s.auto_advance, ["plays by itself", "waits for you"]);
    const k = Math.max(0, PACES.indexOf(s.pace)); add("pace", G, "Reading speed", true, SPEED, { to: (k + 1) / 3, now: SPEED[k], states: SPEED.map((x, i) => [x, (i + 1) / 3]), steps: PACES, note: s.auto_advance ? "" : "Only when the next one plays by itself" });
    add("resume", G, "Short videos start", s.resume, ["where you stopped", "at the top"]);
    add("clips", G, "Video clips", s.clips !== false, SWITCH, { note: clipsWords(clips, s) });
  }
  if (canRead) add("reads", G, "Read aloud", reads, SWITCH, { locked: "", note: "This device only" });
  if (inside !== null) add("inside", "This device", "Apps open", inside, ["in here", "in the browser"], { locked: "", note: "This device only" });
  for (const t of topics) add(`topic:${t.id}`, "Topics", t.label, !off.has(t.id), SWITCH, { note: off.has(t.id) ? "" : count(t.count ?? 0, "story", "stories") });
  for (const h of s?.channels || []) { const f = clips?.channels?.[h]; add(`from:${h}`, "Channels", f?.name || h, true, SWITCH, { note: !f ? (clips?.at ? "Looking soon" : "Not looked at yet") : f.error || `${count(f.found || 0, "clip")} found`, bad: !!f?.error }); }
  return out;
}
/** the row under a choice's name: all its states, the one of now bright. A press on another one takes that one */
export const statesOf = (c, esc) => `<span class="states">${c.states.map(([x, to]) => `<i${x === c.now ? ` class="on"` : ""} data-to="${to}">${esc(x)}</i>`).join(" ")}</span>`;
/** what one press makes of it: the state under the hand, or the next one */
export const nextOf = (c, target = null) => { const v = target?.closest?.("[data-to]"); if (v && !v.classList.contains("on")) return Number(v.dataset.to); const i = c.states.findIndex(([x]) => x === c.now); return c.states[(i + 1) % c.states.length][1]; };
/** how it is read out: a switch says on and off itself, everything else says what it is now */
export const labelOf = (c, esc) => (c.states.length === 2 && c.states[0][0] === "on" ? `role="switch" aria-checked="${c.to > 0}" aria-label="${esc(c.name)}"` : `aria-label="${esc(`${c.name}: ${c.now}. Press for ${c.states[(c.states.findIndex(([x]) => x === c.now) + 1) % c.states.length][0]}`)}"`);
function clipsWords(c, s) {
  if (!c || s.clips === false) return ""; if (!c.available) return "Your PC cannot look for clips: the downloader is missing"; if (c.refreshing) return "Looking for clips now";
  return c.at ? `${count(c.count || 0, "clip")}, looked ${ago(c.at)}` : "The first look runs soon";
}
/** what the PC is sent when one choice changes. to: the wanted step (0..1) */
export function changeOf(id, to, s) {
  if (id === "auto") return { auto_advance: to > 0 }; if (id === "resume") return { resume: to > 0 }; if (id === "clips") return { clips: to > 0 }; if (id === "pace") return { pace: PACES[Math.max(0, Math.round(to * 3) - 1)] };
  if (id.startsWith("topic:")) { const t = id.slice(6), off = new Set(s.topics_off || []); if (to > 0) off.delete(t); else off.add(t); return { topics_off: [...off] }; }
  if (id.startsWith("from:")) { const h = id.slice(5), rest = (s.channels || []).filter((x) => x !== h); return { channels: to > 0 ? [...rest, h] : rest }; }
  return null;
}
/** "@name", a link to a channel or a bare name -> "@name"; "" when there is nothing in it */
export function handleOf(raw) { const t = String(raw || "").trim(); if (!t) return ""; const h = t.match(/@[A-Za-z0-9._-]+/)?.[0] || `@${t.replace(/\/+$/, "").replace(/^.*\//, "").replace(/^@+/, "")}`; return h === "@" ? "" : h; }

const UPDATE = { current: "the newest", updated: "a newer one is starting", blocked: "waiting", error: "could not look for a newer one", waiting: "looks for a newer one soon", off: "does not look for newer ones" };
export function versionWords(h) { const u = h?.update || {}; return `${h?.version ? `Version ${h.version}` : "Version unknown"}, ${UPDATE[u.state] || "not checked"}.${u.detail ? ` ${u.detail}` : ""}`; }
const COPY = { pushed: "went out", current: "went out", working: "is going out now", waiting: "goes out soon", error: "could not go out", refused: "was held back by the leak check", published: "went out", off: "is off" };
/** the three things that live on the web: the copy of the data, the page, the news for guests. need = it does not work */
export function backupLines(h) {
  const b = h?.backup || {}, line = (name, p, at) => { const bad = ["error", "refused"].includes(p?.state), when = bad ? p.checked_at : at; return !p?.state ? null : { need: bad, text: `${name} ${COPY[p.state] || "is unknown"}${when && !["working", "off", "waiting"].includes(p.state) ? ` ${ago(when)}` : ""}.${bad && at ? ` It last went out ${ago(at)}.` : ""}${p.detail ? ` ${p.detail}` : ""}` }; };
  const news = line("The news for guests", b.news, b.news?.pushed_at); if (news && b.news.held) news.text += ` ${count(b.news.held, "story", "stories")} held back.`;
  return [line("The backup copy", b.snapshot, b.snapshot?.pushed_at), line("Its page", b.web, b.web?.published_at), news].filter(Boolean);
}
/** where the launcher's own code can be read (a link, nothing is fetched from there) */
export const codeAt = (owner, repo) => ["https:", "", "github.com", owner, repo].join("/");
