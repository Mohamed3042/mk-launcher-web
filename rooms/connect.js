// Backup only: the one key that lets this device read the snapshot. The key itself is kept by source.js.
import { esc } from "../body/words.js";

export default { still: "skin", open(ctx) {
  const { el, source, parts } = ctx; let busy = false, error = "", cinema = null;
  try { error = sessionStorage.getItem("key.ended") || ""; sessionStorage.removeItem("key.ended"); } catch { /* blocked */ }
  const draw = () => { const typed = el.querySelector("#key")?.value || ""; el.innerHTML = `<div class="scroll"><form class="connect" autocomplete="off"><h1 tabindex="-1">${source.token() ? "The key" : "The backup"}</h1><p>When your PC is off, this shows what was last true. It needs a read-only GitHub key, once.</p>
      ${cinema ? parts.word("Use Cinema's key", { act: "cinema", cls: "big" }) : ""}
      <label><span>Key</span><input id="key" type="password" autocapitalize="none" spellcheck="false" required aria-describedby="said"${error ? ` aria-invalid="true"` : ""}></label><p id="said" role="alert">${esc(error)}</p>
      <button type="submit" class="word big" data-t="${busy ? "Checking" : "Connect"}"${busy ? " disabled" : ""}><span>${busy ? "Checking" : "Connect"}</span></button>
      <ol><li><a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer">Make a new token</a> on GitHub.</li><li>Only select repositories: ${esc(source.REPO_NAME)}.</li><li>Contents: read-only. Copy it, paste it here. It stays in this browser.</li></ol>${source.token() ? parts.word("Home", { href: "#/home", cls: "start out" }) : ""}</form></div>`; el.querySelector("#key").value = typed; };
  async function use(value, from) {
    if (busy) return; busy = true; error = ""; draw(); const r = await source.tryKey(from === "mkc" ? source.cinemaToken() : value);
    try { if (!r.ok) throw new Error(r.message); source.saveToken(value, from); if (source.guest() && !source.guest().left) await source.leaveGuest(); } catch (e) { busy = false; error = `${e.message}.`; draw(); el.querySelector("#key").focus(); return; }
    busy = false; draw(); ctx.go("#/home", { swap: true }); ctx.refresh(true);
  }
  el.addEventListener("submit", (e) => { e.preventDefault(); use(el.querySelector("#key").value, "own"); }); parts.on(el, { cinema: () => use("", "mkc") });
  const mkc = source.cinemaToken(); if (mkc && source.tokenFrom() !== "mkc") source.tryKey(mkc).then((r) => { if (r.ok) { cinema = true; draw(); } });
  return { enter: draw };
} };
