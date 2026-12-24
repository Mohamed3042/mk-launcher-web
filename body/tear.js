// The skin tears where he pressed; what he opened lies under it. Closing goes the same way back. Only over a place that has a skin; a list just gives way.
const rgb = { warm: [1, 0.62, 0.28], bone: [1, 0.9, 0.78] };

export function createOpening({ less, base = "art/" }) {
  const canvas = document.createElement("canvas"); canvas.id = "tear"; canvas.hidden = true; canvas.setAttribute("aria-hidden", "true"); document.body.append(canvas); let made = null, turn = 0;
  const ready = () => (made ||= import("../matter/tear.js").then((m) => m.createTear(canvas, { base })).catch((e) => { console.error(e); return null; }));
  /** way "open" | "heal"; skin = the canvas he looked at; colour = light from behind. Gives true when it ran, false when there was nothing to tear. */
  async function run(way, at, { skin, colour } = {}) {
    if (!at || !skin || less() || !made) { ready(); return false; } const mine = ++turn, t = await made; if (!t || mine !== turn) return false;
    canvas.hidden = false; await t[way](at.x, at.y, { skin, colour: colour || rgb.bone }); if (way === "heal" && mine === turn) canvas.hidden = true; else setTimeout(() => { if (mine === turn) canvas.hidden = true; }, 340); return mine === turn; // the last threads outlive the opening
  }
  return { ready, run, made: () => !!made };
}
