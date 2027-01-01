// What he is trying on right now, for one app: which world, letters, colours, light, size, words. Pure rules, no page (tests/web/looks-draft.test.mjs).
// Every change is one step he can take back. "Surprise me" goes through the good sets one after the other and ends at the app as it is today.
const first = (world) => ({ letters: world.letters[0].id, colour: world.colours[0].id, light: null, size: 1 });
const has = (list, id) => list.some((one) => one.id === id);
const STEPS = 60;

export const worldOf = (app, id) => app.worlds.find((w) => w.id === id) ?? app.worlds[0];
/** only what the app can really wear: a draft may be older than the list */
export function whole(app, draft) {
  const world = worldOf(app, draft?.world), base = first(world), low = world.size?.[0] ?? .85, high = world.size?.[1] ?? 1.3;
  return { world: world.id, letters: has(world.letters, draft?.letters) ? draft.letters : base.letters, colour: has(world.colours, draft?.colour) ? draft.colour : base.colour,
    light: typeof draft?.light === "number" && world.light ? ((Math.round(draft.light) % 360) + 360) % 360 : null, size: typeof draft?.size === "number" ? Math.min(high, Math.max(low, draft.size)) : 1,
    words: Array.isArray(draft?.words) ? draft.words.filter((w) => w?.old && typeof w.new === "string" && w.new && w.new !== w.old) : [] };
}
export const start = (app, look = null) => ({ look: whole(app, look), back: [], at: -1 });
const KEYS = ["world", "letters", "colour", "light", "size"];
export const same = (a, b) => KEYS.every((k) => a[k] === b[k]) && JSON.stringify(plain(a.words)) === JSON.stringify(plain(b.words));
const plain = (words = []) => words.map((w) => [w.language, w.old, w.new]).sort((a, b) => (a.join("\n") < b.join("\n") ? -1 : 1));

/** one change; `step: false` while his finger still draws a slider (the step was taken when it began) */
export function change(app, state, more, { step = true } = {}) {
  let next = { ...state.look, ...more };
  if (more.world && more.world !== state.look.world) next = { ...first(worldOf(app, more.world)), world: more.world, words: state.look.words, ...more }; // another world has its own letters and colours
  else if (more.colour && !("light" in more)) next.light = null; // a set of colours comes whole, with its own light
  next = whole(app, next); if (same(next, state.look) && step) return state;
  return { ...state, look: next, back: step ? [...state.back, state.look].slice(-STEPS) : state.back };
}
export const mark = (state) => ({ ...state, back: [...state.back, state.look].slice(-STEPS) });
export function undo(state) { const back = [...state.back]; let last = back.pop(); while (last && same(last, state.look)) last = back.pop(); return last ? { ...state, look: last, back } : { ...state, back }; }
export const canUndo = (state) => state.back.some((one) => !same(one, state.look));

/** the good sets that can be worn on this PC (a world may not be there yet), and today at the end */
export const setsOf = (app) => (app.sets ?? []).filter((s) => app.worlds.some((w) => w.id === s.world && has(w.letters, s.letters) && has(w.colours, s.colour)));
export function surprise(app, state) {
  const sets = setsOf(app), world = app.worlds[0]; let at = state.at + 1; if (at > sets.length) at = 0;
  const { name, ...set } = sets[at] ?? { name: "Today", world: world.id, ...first(world) };
  const next = change(app, state, set); return { state: { ...next, at }, name, at, of: sets.length };
}
/** what a look is called: the name of its set, or only what is not as it is today */
export function nameOf(app, look) {
  const world = worldOf(app, look.world), set = setsOf(app).find((s) => KEYS.every((k) => (s[k] ?? null) === (look[k] ?? null))); if (set) return set.name;
  const other = (list, id) => (id === list[0].id ? "" : list.find((x) => x.id === id)?.name ?? ""); // the first of every list is today's
  return [world === app.worlds[0] ? "" : world.name, other(world.letters, look.letters), other(world.colours, look.colour)].filter(Boolean).join(", ") || (look.size > 1 ? "Larger" : look.size < 1 ? "Smaller" : typeof look.light === "number" ? "Another light" : look.words?.length ? "New words" : "Today");
}

/** the most letters his PC keeps in one sentence (core/looks.py says the same) */
export const LONG = 600;
const cut = (text) => (text.length <= LONG ? text : text.slice(0, LONG).replace(/[\ud800-\udbff]$/, "").trim());
/** the parts of the room's address; one that cannot be read stays as it is written */
export const parts = (hash) => String(hash ?? "").replace(/^#\/?/, "").split("/").map((one) => { try { return decodeURIComponent(one); } catch { return one; } });

/** another sentence in place of one, in one language; the old words again when it is empty or the same */
export function say(words, { language, room, old, text }) {
  const rest = words.filter((w) => !(w.language === language && w.old === old)), next = cut(String(text ?? "").replace(/\s+/g, " ").trim());
  return next && next !== old ? [...rest, { room, language, old, new: next }] : rest;
}
export const saidOf = (words, language, old) => words.find((w) => w.language === language && w.old === old)?.new ?? "";

/** the room of the app an address belongs to: the longest one that fits */
export function roomOf(world, hash) {
  const clean = String(hash ?? "").replace(/^#?\/?/, ""), fits = world.rooms.filter((r) => { const own = r.hash.replace(/^#?\/?/, ""); return !r.door && own && (clean === own || clean.startsWith(`${own}/`) || clean.startsWith(`${own}?`)); });
  return fits.sort((a, b) => b.hash.length - a.hash.length)[0]?.id ?? "";
}
export const WHY = { wide: "Too long for this line.", cut: "The end gets cut off.", over: "It lies on other words.", lines: "It takes more lines now." };
