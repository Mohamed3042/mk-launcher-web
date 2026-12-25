// What the news decides without a page: how a headline is said in letters, which ten matter, what a topic or a word finds, which prices moved.
// Pure functions over the feed (story.js says what one story means). Tested in tests/web/news-pick.test.mjs.
import { plain, ago, count } from "../body/words.js";
import { TOPICS, TOPIC, PROVIDER, metaExtra, view, cleanModel, incidentOpen, money, toMs, byNewest, flagshipPrices } from "./story.js";

export const MOST = 10;
const HOUR = 36e5, hours = (it, now) => Math.max(0, (now - toMs(it.published)) / HOUR);
/** "Claude Opus 5.6 (batch)" and "Claude Opus 5.6" are one thing */
const plainModel = (name) => cleanModel(name).replace(/\s*\((?:batch|free|beta|extended|tee|preview)\)\s*/gi, " ").trim();
const variant = (it) => /:(batch|free|beta|extended|tee)\b/i.test(it.metrics?.model || "") || /\((batch|free|beta|extended|tee)\)/i.test(it.title || "");

/** what else is known of it, in words */
export const extra = (it) => metaExtra(it).replace(/^▲\s*(\d+)$/, (m, n) => `${n} ${n === "1" ? "reader likes" : "readers like"} it`);

/** the change of a price in per cent of what it was (the dearer side counts), + up, - down; null when nothing to compare */
export function moved(m = {}) {
  const part = (now, was) => (Number.isFinite(now) && Number.isFinite(was) && was > 0 ? ((now - was) / was) * 100 : 0), out = part(m.completion, m.previous_completion), inn = part(m.prompt, m.previous_prompt);
  return m.previous_prompt == null && m.previous_completion == null ? null : Math.abs(out) >= Math.abs(inn) ? out : inn;
}
/** a fact as it is said: "Input per 1M: $0.3 → $0.21" is "Input for a million $0.21", and it was $0.30 */
export const factOf = (f) => { const cents = (s) => s.trim().replace(/^\$0\.(\d)$/, "$0.$10").replace(/^\$(\d+)\.(\d)$/, "$$$1.$20"), [a, b] = String(f.value).split("→"); return { label: String(f.label).replace(/ per 1M$/, " for a million"), now: cents(b ?? a), was: b == null ? "" : cents(a) }; };
export const priceWords = (m) => [m.prompt != null ? `${money(m.prompt)} in` : "", m.completion != null ? `${money(m.completion)} out` : ""].filter(Boolean).join(", ");

/** which of the ten stands there when he comes in: the one he left when he has not read it yet or only looked for something meanwhile (same), else the first he has not seen; null = all are behind him */
export const stands = (ids, told, at, same = false) => (at && ids.includes(at) && (same || !told.has(at)) ? at : ids.find((id) => !told.has(id)) || null);
/** the headline as it is said: words instead of arrows and signs, one breath long */
export function said(it) {
  let t = view(it).title || it.title || "";
  if (it.kind === "price") { const by = moved(it.metrics), name = plainModel(String(it.metrics?.name || it.title).replace(/^Price change:\s*/i, "").replace(/\s+(?:input|output)\s+\$.*$/i, "")); if (by != null && name) t = `${name} costs ${by > 0 ? "more" : "less"}: ${priceWords(it.metrics)}`; }
  if (it.kind === "model") t = `New model: ${plainModel(t.replace(/^New model:\s*/i, ""))}`;
  return tidy(t);
}
export function tidy(text, most = 132) {
  let t = String(text || "").replace(/\s*(?:→|⟶|➜|->|=>)\s*/g, " to ").replace(/[\p{Extended_Pictographic}\u200d\ufe0f\u20e3]/gu, "").replace(/[\u0000-\u001f\u2028\u2029]+/g, " ").replace(/\s+/g, " ").trim();
  if ([...t].length > most) { t = [...t].slice(0, most).join(""); t = `${t.slice(0, Math.max(most * 0.6, t.lastIndexOf(" "))).replace(/[\s,;:.–—-]+$/, "")}…`; }
  return t;
}

/** The ten that matter: his own tools first, what is open or new, never three of one kind. Wiped ones never. A guest's copy has no "why"; an old one has no score. */
export function tenOf(items, { gone = new Set(), now = Date.now(), most = MOST } = {}) {
  const worth = (it) => { const h = hours(it, now), mine = TOPIC.claude.test({ tags: [], ...it }) || ["anthropic", "claude-code"].includes(it.source);
    let s = (Number.isFinite(it.score) ? it.score : 10) + (it.why ? 2 : 0) + (mine ? 2 : 0) - h / 18; if (it.kind === "status") s += 30; if (it.kind === "price") s += Math.min(4, Math.abs(moved(it.metrics) || 0) / 12) - 3 + (PROVIDER[it.metrics?.provider] ? 1 : 0); return s; };
  const fit = items.filter((it) => it && it.id && !gone.has(it.id) && !(it.kind === "status" && !incidentOpen(it)) && !(it.kind === "price" && (variant(it) || Math.abs(moved(it.metrics) ?? 0) < 8)));
  const all = fit.map((it) => [it, worth(it)]).sort((a, b) => b[1] - a[1] || byNewest(a[0], b[0])).map((x) => x[0]);
  const cap = { article: 6, release: 2, model: 2, paper: 1, price: 2, status: 2 }, words = (t) => new Set(t.toLowerCase().split(/[^\p{L}\p{N}.]+/u).filter((w) => w.length > 2)), out = [], had = [];
  const same = (a, b) => { let n = 0; for (const w of a) if (b.has(w)) n++; return n / Math.max(1, Math.min(a.size, b.size)) > 0.7; }, base = (m) => String(m || "").replace(/:.*$/, "");
  for (const strict of [true, false]) for (const it of all) { if (out.length >= most) break; if (out.includes(it)) continue; const w = words(it.kind === "price" ? said(it).replace(/ costs .*$/, "") : said(it));
    if (had.some((x) => same(w, x)) || (it.kind === "price" && out.some((o) => o.kind === "price" && base(o.metrics?.model) === base(it.metrics?.model))) || (it.kind === "release" && out.some((o) => o.kind === "release" && o.source_name === it.source_name))) continue; // the same thing said twice
    if (strict && (hours(it, now) > 24 * 8 || out.filter((o) => o.kind === it.kind).length >= (cap[it.kind] ?? 2))) continue; out.push(it); had.push(w); }
  return out.sort((a, b) => worth(b) - worth(a)); // what filled a gap still stands in its own rank
}
/** every story of a topic that holds every word */
export function searched(items, { topic = "", query = "" } = {}) {
  const t = TOPIC[topic], words = plain(query).split(/\s+/).filter(Boolean); let list = t ? items.filter(t.test) : items;
  if (words.length) list = list.filter((i) => { const hay = plain(`${view(i).title} ${i.title} ${i.summary || ""} ${i.source_name || ""} ${(i.tags || []).join(" ")} ${i.kind}`); return words.every((w) => hay.includes(w)); });
  return list;
}
export const topicsOf = (items) => TOPICS.map((t) => ({ id: t.id, label: t.label, n: items.filter(t.test).length })).filter((t) => t.n);

/** The flagship models as spikes, the longest first: as long as a million tokens in and a million out cost together, on a straight scale (k: 0 .. 1 of the longest), and how long it was before its last change. */
export function spikesOf(charts, most = 12) {
  const hist = charts?.price_history || {}, sum = (p) => (p.prompt || 0) + (p.completion || 0), all = flagshipPrices((charts?.prices || []).filter((p) => !/:tee\b/i.test(p.model))).slice(0, most).map((p) => ({ p, c: lastChange(hist[p.model]) })), top = Math.max(1e-9, ...all.map(({ p, c }) => Math.max(sum(p), c ? sum(c.was) : 0)));
  return all.map(({ p, c }) => ({ id: p.model, name: plainModel(p.name || p.model), provider: p.provider, prompt: p.prompt, completion: p.completion, context: p.context, k: sum(p) / top, from: c ? sum(c.was) / top : null, change: c })).sort((a, b) => b.k - a.k);
}
/** the last day a price was another one: { day, was, now } or null */
export function lastChange(hist) {
  for (let i = (hist?.length || 0) - 1; i > 0; i--) { const now = hist[i], was = hist[i - 1]; if (Math.abs(now.prompt - was.prompt) > 1e-9 || Math.abs(now.completion - was.completion) > 1e-9) return { day: now.day, was, now }; }
  return null;
}
export const changes = (hist) => (hist || []).filter((d, i) => !i || Math.abs(d.prompt - hist[i - 1].prompt) > 1e-9 || Math.abs(d.completion - hist[i - 1].completion) > 1e-9);
export const providersOf = (charts) => { const order = Object.keys(PROVIDER), seen = [...new Set((charts?.prices || []).map((p) => p.provider))]; return seen.sort((a, b) => (order.indexOf(a) + 99) % 99 - (order.indexOf(b) + 99) % 99).map((id) => ({ id, label: PROVIDER[id] || id })); };

/** Today's ten stay the same ten the whole day, wiped or not, so that there is an end to them; only something that came later joins in. prev = { at, ids } or null */
export function edition(prev, items, { gone = new Set(), now = Date.now(), long = 14 * HOUR } = {}) {
  const have = new Set(items.map((i) => i.id)), born = (i) => Math.max(toMs(i.published) || 0, toMs(i.first_seen) || 0), kept = prev && now - prev.at < long ? prev.ids.filter((id) => have.has(id)) : [];
  if (!kept.length) return { at: now, ids: tenOf(items, { gone, now }).map((i) => i.id), seen: now };
  const fresh = tenOf(items, { gone, now }).filter((i) => !kept.includes(i.id) && born(i) > (prev.seen || prev.at)); if (!fresh.length) return prev; // the same object of facts: nothing to write
  return { at: prev.at, ids: [...fresh.map((i) => i.id), ...kept].slice(0, MOST + 5), seen: now };
}
/** what the last look brought: "12 sources, looked 5 min ago.", or that nobody answered and how old the news is */
export function lookedWords(last, now = Date.now()) {
  if (!last?.at) return ""; const n = Object.keys(last.counts || {}).length;
  if (last.of && last.failed === last.of) return `No source answered ${ago(last.at, now)}.${last.good_at ? ` The news is from ${ago(last.good_at, now)}.` : ""}`;
  return `${n ? `${count(n, "source")}, looked` : "Looked"} ${ago(last.at, now)}.`;
}
