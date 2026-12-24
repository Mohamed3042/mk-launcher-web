// What a typed word finds outside the room he is in. Pure: only the store's state goes in. Order: his things, programs, repos, films, plans.
const plain = (s) => String(s || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
const spaced = (s) => String(s || "").replace(/(\p{Ll})(\p{Lu})/gu, "$1 $2"); // "SomeName" is found by "name"
/** 0 = no; 1 = a word of the name begins with it */
export function fits(name, q) {
  const n = plain(spaced(name)), all = plain(name), words = n.split(/[^\p{L}\p{N}]+/u).filter(Boolean); let s = 1;
  for (const w of plain(q).split(/\s+/).filter(Boolean)) s = Math.min(s, all.startsWith(w) || n.startsWith(w) ? 1 : words.some((x) => x.startsWith(w)) ? 0.9 : w.length > 2 && all.includes(w) ? 0.6 : 0);
  return s;
}
/** [{ kind, word, name, to | app | program }] best first, at most `max`. skip = the kind the room itself shows */
export function elsewhere(s, q, { skip = "", max = 4 } = {}) {
  if (!q.trim()) return [];
  const pools = [
    ["app", "", s.apps.map((a) => ({ name: a.name, app: a.id }))],
    ["program", "PC", (s.pc?.shortcuts || []).map((p) => ({ name: p.name, program: p.id }))],
    ["repo", "Repo", (s.github?.repos || []).map((r) => ({ name: r.name, to: { place: "repos", sub: [r.name] } }))],
    ["film", "Film", (s.cinema?.films || []).map((f) => ({ name: f.title || f.name || f.id, to: { place: "films", sub: [f.id] } }))],
    ["plan", "Plan", (s.plans?.plans || []).map((p) => ({ name: p.plan?.title || p.id, to: { place: "plans", sub: [p.id] } }))],
  ];
  const got = pools.flatMap(([kind, word, list], k) => (kind === skip ? [] : list.map((x) => ({ kind, word, ...x, score: fits(x.name, q) - k * 0.02 })))).filter((x) => x.score > 0.3);
  return got.sort((a, b) => b.score - a.score || a.name.length - b.name.length).slice(0, max);
}
