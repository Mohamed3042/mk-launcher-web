// The rules of Portfolio without a page: which works he sees, where a moved one lands, and what the strip at the bottom says.
import { clock, end, plain } from "../body/words.js";
export { clock };

export const KINDS = [["", "All"], ["film", "Films"], ["app", "Apps"], ["game", "Games"], ["site", "Sites"], ["tool", "Tools"], ["out", "Taken out"]];
const ONE = { film: "Film", app: "App", game: "Game", site: "Site", tool: "Tool", idea: "Idea" };
export const kindOf = (w) => ONE[w.kind] || "";

/** the works of the wall: what is private stands under Add until he opens it. Only kinds that hold something are offered */
export const onWall = (works) => (works || []).filter((w) => !w.private);
export const fits = (w, kind) => !kind || (kind === "out" ? !w.show : w.kind === kind);
export const kindsOf = (works) => KINDS.filter(([k]) => !k || onWall(works).some((w) => fits(w, k)));
export function found(works, kind, text = "") {
  const q = plain(text).split(/\s+/).filter(Boolean);
  return onWall(works).filter((w) => fits(w, kind) && q.every((x) => plain(`${w.name.en} ${w.name.ar} ${w.line.en} ${kindOf(w)}`).includes(x)));
}

/** order = every id, seen = the ids he sees without the one he moves, at = the place among them. Gives the id it has to stand before, null = the end */
export function beforeOf(order, seen, id, at) {
  if (at < seen.length) return seen[Math.max(0, at)];
  const rest = order.filter((x) => x !== id), last = seen[seen.length - 1]; return last ? rest[rest.indexOf(last) + 1] ?? null : rest[0] ?? null;
}
/** one step earlier (-1) or later (1) among what he sees. undefined = it cannot go further */
export function stepOf(order, seen, id, d) { const at = seen.indexOf(id), rest = seen.filter((x) => x !== id), to = at + d; return at < 0 || to < 0 || to > rest.length ? undefined : beforeOf(order, rest, id, to); }
export const frontOf = (order, id) => (order[0] === id ? undefined : order[0]);
/** the order as it will be: seen at once, before the PC has said yes */
export function movedTo(works, id, before) { const w = works.find((x) => x.id === id), rest = works.filter((x) => x.id !== id), at = before ? rest.findIndex((x) => x.id === before) : rest.length; return w && at >= 0 ? [...rest.slice(0, at), w, ...rest.slice(at)] : works; }

/** where a work lands that is held at x, y: boxes = the others as they stand, in their order, from = how many stand before it now. The one under the hand gives its place: what came from behind goes before it, what came from the front goes behind it. own = where it stands: over that it stays, -1 */
export function landing(boxes, x, y, own = null, from = boxes.length) {
  if (own && x >= own.left && x <= own.right && y >= own.top && y <= own.bottom) return -1;
  let best = 0, least = Infinity; boxes.forEach((b, i) => { const dx = (x - (b.left + b.width / 2)) / b.width, dy = (y - (b.top + b.height / 2)) / b.height, d = dx * dx + dy * dy * 1.6; if (d < least) { least = d; best = i; } });
  return boxes.length ? best + (best >= from ? 1 : 0) : 0;
}
/** how fast the page goes under the hand at its edges, px a picture */
export const pull = (y, top, bottom, zone = 90) => (y < top + zone ? -Math.min(1, (top + zone - y) / zone) * 15 : y > bottom - zone ? Math.min(1, (y - bottom + zone) / zone) * 15 : 0);

/** each opening hangs a little differently, and always the same way */
export function hang(id) { let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; const a = (h % 97) / 97, b = ((h >>> 8) % 89) / 89, c = ((h >>> 16) % 83) / 83; return { turn: (a - 0.5) * 5, down: (b - 0.5) * 22, size: 0.94 + c * 0.12 }; }

/** in how many ms the PC is worth asking again: it publishes, it makes a picture, it reads the list. 0 = not by itself */
export const soon = (d) => (d.job?.running ? 1200 : Object.values(d.making || {}).some((m) => m.state !== "failed") || d.refreshing || d.first ? 2500 : 0);
/** the PC's answer to one of his presses. The store sets its clock only after a question of its own: what is still being made is asked for once from here, then it goes on by itself */
export function take(store, d) { store.put("portfolio", d); const t = soon(d); if (t) store.soon("portfolio", t); }

const STEPS = { check: "Trying every link, picture and word", save: "Saving it", send: "Sending it", wait: "Waiting until the page shows it", live: "Live" };
/** what the strip says: { state, text, can } can = "publish" "throw" "undo" "see" "seen" "again" */
export function stripOf(d, { gone = 0 } = {}) {
  if (!d?.available) return null; const j = d.job || {}, n = d.changes?.n || 0, practice = d.mode !== "live", unread = d.set_up === false; // unread: the ink page that is online does not know this list yet
  if (j.running) return { state: "runs", text: `${STEPS[j.step] || "Working"}…`, can: [] };
  if (j.ended && j.started !== gone) {
    if (j.ok && !n) {
      const page = (p) => ({ ink: "Tar", windows: "Windows", inside: "Inside", press: "Press", world: "World" })[p] || p, late = (j.later || []).map(page), text = j.wish ? "Wish kept." : practice ? "It went to the practice page. Visitors see no change." : unread ? "Sent. Visitors see it only after the first set-up." : `Live since ${clock(j.live_at || j.ended)}${late.length ? ` ${late.join(" and ")} follow${late.length > 1 ? "" : "s"} later.` : ""}`, waits = j.kept && d.undo;
      return { state: waits ? "kept" : practice || !unread ? "live" : "sent", text: waits ? `${end(text)} What you had not sent waits.` : text, can: [...(waits ? ["undo"] : []), ...(practice || unread ? [] : ["see"]), "seen"] };
    }
    if (j.ok === false) return { state: j.changed ? "moved" : "failed", text: `${j.error || "It did not go out."}${j.changed && n ? ` Now: ${end(d.words)}` : ""}`, can: n ? ["publish", "throw", "seen"] : ["seen"] };
  }
  if (d.first_time && !n) return { state: "first", text: "The page does not follow this list yet.", can: ["publish"] };
  if (n) return { state: "changed", text: `${d.words}.`, can: ["publish", "throw"] };
  if (d.lost) return { state: "lost", text: "Your front page leads somewhere else again. Publish puts it back.", can: ["publish"] };
  const now = unread ? "Visitors see this list only after the first set-up." : `This is the live page${d.undo ? " again" : ""}.`;
  return d.undo ? { state: "thrown", text: `Thrown away. ${now}`, can: ["undo"] } : { state: "same", text: now, can: [] };
}
/** what the check said about single works: what stops it, else the dead addresses of works that are online already, as long as they are shown */
export function notes(d, gone = 0) {
  const j = d?.job || {}, open = j.ended && !j.running && j.started !== gone, bad = !!open && j.ok === false && !!j.faults?.length;
  return { bad, list: !open ? [] : bad ? j.faults : (j.warnings || []).filter((f) => (d.works || []).find((w) => w.id === f.id)?.show) };
}
/** what lies ready under Add: his films, his projects, and what only he sees, wherever it comes from */
export function readyOf(works, offers) {
  const all = offers || [], held = (works || []).filter((w) => w.private);
  return { films: all.filter((o) => o.from === "cinema" && !o.private), hub: all.filter((o) => o.from !== "cinema"), shut: [...held, ...all.filter((o) => o.private && !held.some((w) => w.id === o.id)).map((o) => ({ ...o.work, id: o.id, poster: o.poster }))] };
}
/** what a version of the page is doing */
export const versionWords = (v, front) => (!v.online ? "Not online yet" : v.id === front.want ? (front.now === front.want ? "Visitors see this one" : "In front once you publish") : v.id === front.now ? "Visitors still see this one" : "");

/** the same as rows: what is on the page first */
export const rowsOf = (works, making = {}, dead = []) => onWall(works).map((w) => ({ id: w.id, name: w.name.en, note: w.line.en, end: making[w.id]?.why ? "No picture" : making[w.id] ? "Being made" : !w.show ? "Out" : dead.includes(w.id) ? "Does not open" : kindOf(w), quiet: !w.show, search: `${w.name.ar} ${w.line.en} ${kindOf(w)}`, group: w.show ? "On the page" : "Taken out" })).sort((a, b) => (a.group === b.group ? 0 : a.group === "On the page" ? -1 : 1));
