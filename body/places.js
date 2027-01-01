// The register of places. A room is one file in rooms/, loaded when he goes there. key = Alt + this key (the same everywhere).
// word = it stands in the line at the lower edge; more = it stands behind "More"; needs = what the store keeps fresh while it is open.
// plain: it has no matter yet, only its plain list (take the word away when the matter is there). only: it has one form, not two.
// tall: its skin needs 480 px of height; lower than that it stands as a list.
export const PLACES = {
  home: { name: "Home", key: "KeyH", word: true, needs: ["apps", "status", "overview", "shots", "history"], file: () => import("../rooms/home.js") },
  changed: { name: "Changed", key: "KeyC", word: true, needs: ["apps", "github", "shots"], file: () => import("../rooms/changed.js") },
  films: { name: "Films", key: "KeyF", word: true, needs: ["cinema"], file: () => import("../rooms/films.js") },
  news: { name: "News", key: "KeyN", word: true, needs: [], page: "news/" }, // a page of its own until its room is built
  repos: { name: "Repos", key: "KeyR", word: true, tall: true, needs: ["github", "apps"], file: () => import("../rooms/repos.js") },
  pc: { name: "PC", key: "KeyP", word: true, tall: true, needs: ["pc", "apps", "status", "history"], file: () => import("../rooms/pc.js") },
  plans: { name: "Plans", key: "KeyL", more: true, needs: ["plans"], file: () => import("../rooms/plans.js") },
  portfolio: { name: "Portfolio", key: "KeyO", more: true, needs: [], file: () => import("../rooms/portfolio.js") }, // it asks the PC itself: nobody else needs its list
  looks: { name: "Looks", key: "KeyK", more: true, needs: [], page: "looks/" }, // his own apps, to try letters and colours on: a page of its own
  settings: { name: "Settings", key: "KeyS", more: true, needs: ["health", "apps"], file: () => import("../rooms/settings.js") },
  thing: { name: "", needs: ["apps", "status", "overview", "shots", "history", "github"], file: () => import("../rooms/thing.js"), under: "home" },
  connect: { name: "Connect", needs: [], only: true, file: () => import("../rooms/connect.js"), backup: true },
};
export const KNOWN = Object.keys(PLACES);
export const words = Object.entries(PLACES).filter(([, p]) => p.word).map(([id, p]) => ({ id, name: p.name }));
export const more = Object.entries(PLACES).filter(([, p]) => p.more).map(([id, p]) => ({ id, name: p.name }));
export const byKey = (code) => KNOWN.find((id) => PLACES[id].key === code) || "";
/** where the finger of the line stands: "One thing" belongs to Home */
export const wordOf = (id) => PLACES[id]?.under || id;
