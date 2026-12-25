// His things as the rooms want them: everything the PC says about one app in one plain object, and its state in one word.
import { newLook } from "../sheets-rules.js";
import { stateOf, STATE_WORDS } from "../matter/home.js";
import { ago, ms } from "./words.js";

const sec = (t) => (t ? ms(t) / 1000 : null);
/** { id, name, about, group, color, url, site, start, state, code, since, by, week, last, pin, changed, away } for every app. away: it needs the PC, and the PC does not answer. */
export function thingsOf(s, { backup = false } = {}) {
  const last = new Map(s.recents.map((r) => [r.id, r.at])), by = new Map(); for (const c of [...s.history].sort((a, b) => ms(a.t) - ms(b.t))) by.set(c.app, c.by || null);
  const pc = !backup && s.online !== false, now = Date.now();
  return s.apps.map((a) => { const st = s.status[a.id], pin = s.pins.indexOf(a.id), site = a.type !== "app";
    return { id: a.id, name: a.name, name_ar: a.name_ar || "", about: a.about || "", group: a.group, color: a.color, url: a.url, site, start: pc && !!s.canStart[a.id], state: st?.state === "unreachable" ? null : st?.state || (a.type === "page" ? "up" : null), code: st?.code ?? null, since: sec(st?.since),
      by: by.get(a.id) || null, week: s.overview[a.id]?.d7 ?? 0, last: sec(last.get(a.id)), pin: pin < 0 ? null : pin, changed: sec(newLook(s.shots.changes, s.recents, a.id, now)?.t), away: !pc && !site }; });
}
const waking = (a) => ({ has: () => a.state === "starting" });
/** up, sleep, waking, fallen, blank */
export const THING = (a, now = Date.now() / 1000) => stateOf(a, now, waking(a));
/** the end of a row: only what is worth a word */
export function wordsOf(a, st = THING(a), now = Date.now() / 1000) {
  if (a.away) return "on your PC"; if (st === "fallen") return `fell ${ago(a.since, now * 1000)}`; if (st === "waking") return "starting"; if (a.changed) return `changed ${ago(a.changed, now * 1000)}`; if (st === "sleep") return a.site ? "does not answer" : STATE_WORDS.sleep; return a.last ? `opened ${ago(a.last, now * 1000)}` : "";
}
