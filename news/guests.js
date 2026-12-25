// Guests: what someone sees who opens his invite (a welcome, then the news), what they see when a link is broken, ended or left, the place to paste the link
// (the iPhone's home screen keeps its own storage, so the key kept in Safari is missing there), and his own page to invite someone.
// A guest never reads the word GitHub, nor anything about his PC. The key is only ever kept by source.js on this device; here it passes from the field to the check and is gone.
import * as invite from "./invite.js";
import { ENDED } from "./data.js";
import { said } from "./pick.js";
import { sourceLabel, view } from "./story.js";

const { OWNER, REPO } = invite;
const WRONG = {
  empty: (n) => `Paste the key GitHub made for ${n}.`, own: (n) => `This is your own key. Make a new one for ${n} in step 2.`, classic: () => "This is a classic key: it can open all your repositories. Make a fine-grained one in step 2.", "not-a-key": () => "This does not look like a key from GitHub. Copy it again.",
  token: () => "GitHub refused this key. Copy it again, or make a new one in step 2.", access: () => `This key cannot see ${REPO}. On GitHub, set Repository access to Only select repositories, then ${REPO}.`, "too-wide": (n, what) => `This key can also open your ${what}. Delete it on GitHub and make one for ${REPO} only.`,
  write: () => "This key can change files. Delete it on GitHub and make one with Contents: Read-only.", "rate-limit": () => "GitHub needs a pause. Try again in a few minutes.", offline: () => "No connection. Connect, then try again.", "github-unreachable": () => "GitHub did not answer. Try again in a moment.", invalid: () => `The key works, but ${REPO} has no news to read yet. Try again in a few minutes.`,
};
const until = (iso) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
export const standalone = () => globalThis.matchMedia?.("(display-mode: standalone)").matches || globalThis.navigator?.standalone === true;

/** the words of each screen: [head, [sentences], [[act, word, big]], extra html] */
export function words(kind, { name = "", canRead = false, own = false, home = false } = {}) {
  switch (kind) {
    case "welcome": return [`Hi ${name}`, [`${OWNER} shares his news with you: the AI news he follows, whenever you like.`], [["enter", "Start reading", 1]], `Keep the link. A press on it always opens ${OWNER}'s news.`];
    case "ended": return ["This invite has ended", [`Ask ${OWNER} for a new link.`], [["retry", "Try again", 1], ["forget", "Forget this invite"]]];
    case "bad": return ["This link is not whole", [`Ask ${OWNER} to send it again, then open the whole link.`], [canRead ? ["open", "Open the news", 1] : own ? ["mine", "Open my news", 1] : ["paste", "Paste the link instead", 1]]];
    case "dead": return ["This link does not open", ["Your news is as it was."], [["open", "Open the news", 1]]];
    case "left": return [`You left ${OWNER}'s news`, ["Open his link again to come back."], [["paste", "Paste his link", 1]]];
    case "owner": return ["This device opens your own news", [`This link is the invite of ${name}. Keep your own key, or switch this device to it. Switching forgets your key here.`], [["mine", "Keep my key", 1], ["switch", `Switch to the invite of ${name}`]]];
    case "paste": return ["Paste your invite", [home ? `The home screen keeps its own storage, so it needs ${OWNER}'s link once more. Copy the link, then press Paste.` : `Open the link ${OWNER} sent you, or copy it and press Paste.`], [["fromclip", "Paste", 1]]];
    default: return ["", [], []];
  }
}

export function createGuests(ctx) {
  const { D, S, esc, word, parts, source } = ctx, host = document.getElementById("rooms"); let el = null, kind = "", info = {}, load = null, busy = false;

  function show(k, more = {}) {
    kind = k; info = more; ctx.screen(true); if (!el) { el = document.createElement("section"); el.className = "room"; el.dataset.place = "n-guest"; host.append(el); parts.on(el, does); el.addEventListener("submit", (e) => { e.preventDefault(); pasted(el.querySelector("#paste").value); }); }
    const [head, lines, acts, tip] = words(k, { ...more, home: standalone() }); document.title = "MK News"; el.hidden = false; el.dataset.kind = k;
    el.innerHTML = `<div class="scroll" data-scroll><div class="greet"><p class="from">${k === "welcome" ? `An invite from ${esc(OWNER)}` : "MK News"}</p><h1 tabindex="-1" dir="auto">${esc(head)}</h1>${lines.map((l) => `<p dir="auto">${esc(l)}</p>`).join("")}
      <div class="do start">${acts.map(([act, text, big]) => word(text, { act, cls: big ? "big" : "" })).join("")}</div>${k === "paste" ? `<form novalidate><label for="paste">Or put it here</label><input id="paste" type="text" inputmode="url" placeholder="The link" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" aria-describedby="wrong"><button type="submit" class="word" data-t="Open"><span>Open</span></button></form><p id="wrong" role="alert"></p><p>Not a guest? ${word("Connect your key", { href: "../#/connect", cls: "small" })}</p>` : ""}${tip ? `<p class="fine">${esc(tip)}</p>` : ""}</div>${k === "welcome" ? `<div class="first" aria-hidden="true"></div>` : ""}</div>`;
    el.querySelector("h1").focus({ preventScroll: true });
  }
  function close() { kind = ""; info = {}; if (el) { el.hidden = true; el.textContent = ""; } ctx.screen(false); }
  const wrong = (text) => { const p = el?.querySelector("#wrong"); if (p) p.textContent = text; el?.querySelector("#paste")?.setAttribute("aria-invalid", "true"); };

  async function open(arrived) {
    if (arrived.bad) { show("bad", { canRead: ctx.isGuest(), own: !ctx.isGuest() && !!source.token() }); return; }
    if (ctx.isGuest() && source.guestToken() === arrived.token) { if (source.guest()?.name !== arrived.name) await source.becomeGuest(arrived); ctx.startGuest(); return; } // the same link, opened again
    if (source.token() && !ctx.isGuest()) { show("owner", { name: arrived.name, invite: arrived }); return; } await accept(arrived);
  }
  async function accept(arrived) { // the news loads behind the welcome: Start reading opens at once, and a dead key says so
    if (!(await source.changeGuest(arrived))) { show("dead"); return; } D.reset(); show("welcome", { name: arrived.name }); const mine = source.fetchNews(); load = mine;
    mine.then((doc) => { if (kind !== "welcome" || load !== mine) return; const top = [...(doc?.news.feed || [])].slice(0, 3), box = el.querySelector(".first"); if (box) box.innerHTML = top.map((it) => `<p><b dir="auto">${esc(it.kind === "price" ? said(it) : view(it).title)}</b><small>${esc(sourceLabel(it))}</small></p>`).join(""); }, (e) => { if (load === mine && ENDED.includes(e.code)) show("ended"); });
  }
  async function leave() { await source.leaveGuest(); D.reset(); show("left"); }
  async function pasted(text) { const got = invite.parseInvite(text); if (!got) { wrong("Paste the link first."); return; } if (got.bad) { wrong(`This link is not whole. Ask ${OWNER} to send it again.`); return; } await open(got); }

  const once = (fn) => async (n) => { if (busy) return; busy = true; n.setAttribute("aria-busy", "true"); try { await fn(n); } finally { busy = false; n.removeAttribute("aria-busy"); } };
  const does = {
    enter: once(async () => { let failed = null; try { await load; } catch (e) { failed = e; } if (kind !== "welcome" || (failed && ENDED.includes(failed.code))) return; await ctx.startGuest(); }),
    retry: once(async () => { try { await source.fetchNews(); } catch (e) { ctx.say(ENDED.includes(e.code) ? `It still does not open. Ask ${OWNER} for a new link.` : "No connection now. Try again in a while."); return; } await ctx.startGuest(); }),
    open: () => ctx.startGuest(), mine: () => ctx.start(), forget: once(leave), switch: once(async () => { if (info.invite) await accept(info.invite); }), paste: () => show("paste"),
    fromclip: once(async () => { let text = ""; try { text = await navigator.clipboard.readText(); } catch { wrong("This browser does not paste here. Put the link in the field below."); el.querySelector("#paste")?.focus(); return; } await pasted(text); }),
  };

  // ---------- his own page: a link for one person
  function invitePage(room) {
    let made = null; // the link just made: only here, gone when he leaves the page
    const name = () => invite.cleanName(room.querySelector("#who")?.value);
    function draw() {
      made = null; if (source.BACKUP || ctx.isGuest()) { room.innerHTML = `<div class="scroll all" data-scroll><header><h1 tabindex="-1">Invite someone</h1></header><p class="says">${esc(source.REASON.invite || "This waits for your PC.")}</p>${word("Settings", { href: "#/settings", cls: "start" })}</div>`; return; }
      room.innerHTML = `<div class="scroll all sets" data-scroll><header><h1 tabindex="-1">Invite someone</h1><p class="sum">Each one gets a key of their own, so you can stop one without touching the others. The link works also when your PC is off.</p></header>
        <ol class="steps"><li><h2>Who is it for?</h2><label class="unseen" for="who">Their name</label><input id="who" type="text" maxlength="${invite.NAME_MAX}" placeholder="Mom" autocomplete="off" enterkeyhint="next" dir="auto"></li>
        <li><h2>Make <span class="whose">their</span> key</h2>${word("Type a name first", { act: "github", href: "#/invite", out: true, cls: "start make" })}<p>The name, ninety days and <b>Contents: Read-only</b> are filled in for you. Under Repository access choose <b>Only select repositories</b>, then <b>${REPO}</b>. Press <b>Generate token</b> and copy it.</p></li>
        <li><h2>Paste the new key</h2><form novalidate><label class="unseen" for="key">The new key from GitHub</label><input id="key" type="password" placeholder="The key" autocomplete="off" autocapitalize="off" spellcheck="false" aria-describedby="how"><button type="submit" class="word" data-t="Check it and make the link"><span>Check it and make the link</span></button><p id="how" role="status"></p></form></li></ol></div>`; sync();
    }
    function sync() { const n = name(), a = room.querySelector(".make"), text = n ? `Make the key of ${n} on GitHub` : "Type a name first"; if (!a) return; if (n) { a.href = invite.tokenPageURL(n); a.removeAttribute("aria-disabled"); } else { a.removeAttribute("href"); a.setAttribute("aria-disabled", "true"); } a.dataset.t = text; a.firstElementChild.textContent = text; room.querySelector(".whose").textContent = n ? `${n}'s` : "their"; }
    async function make() {
      const who = room.querySelector("#who"), field = room.querySelector("#key"), how = room.querySelector("#how"), button = room.querySelector("form button"), n = name(), key = field.value.trim(); for (const f of [who, field]) f.removeAttribute("aria-invalid"); how.className = ""; const fail = (text, f = field) => { how.textContent = text; how.className = "bad"; f.setAttribute("aria-invalid", "true"); f.focus(); };
      if (!n) { fail("Type the name first.", who); return; } button.disabled = true; how.textContent = "Asking GitHub what this key can open.";
      try { const { expires } = await invite.checkKey(key, { own: [source.token(), source.cinemaToken(), source.guestToken()] }); made = { name: n, link: invite.inviteLink({ name: n, token: key }) }; field.value = ""; let entry = null; try { entry = (await D.post("/api/news/invites", { name: n, last4: key.slice(-4), ...(expires ? { expires } : {}) })).entry; } catch { /* the link works, only the list misses it */ } ready(entry?.expires || expires, entry ? entry.expires_known : !!expires, !!entry); }
      catch (e) { button.disabled = false; fail((WRONG[e.code] || WRONG["github-unreachable"])(n, e.what)); }
    }
    function ready(expires, known, listed) {
      const share = typeof navigator.share === "function", ends = `${known ? "" : "about "}${until(expires || Date.now() + invite.INVITE_DAYS * 864e5)}`;
      room.innerHTML = `<div class="scroll all sets" data-scroll><header><h1 tabindex="-1" dir="auto">${esc(made.name)} can read</h1><p class="sum">Whoever has this link can read your news, so send it to ${esc(made.name)} only. It works until ${esc(ends)}, also when your PC is off.</p></header><div class="do start">${share ? word("Send the link", { act: "share", cls: "big" }) : ""}${word("Copy the link", { act: "copy", cls: share ? "" : "big" })}</div><p class="how" role="status"></p><p class="fine">Checked: this key reads your news and nothing else, and it can change nothing.${listed ? "" : " It could not be put in your list of guests."}</p><div class="do start">${word("Invite someone else", { act: "again" })}${word("Settings", { href: "#/settings" })}</div></div>`; room.querySelector("h1").focus({ preventScroll: true });
    }
    const note = (t) => { const p = room.querySelector(".how"); if (p) p.textContent = t; }, copy = async () => { if (made && (await ctx.copy(made.link, "The link is copied."))) note(`Copied. Put it into a message to ${made.name}.`); };
    parts.on(room, { github(n, e) { if (!name()) { e.preventDefault(); room.querySelector("#who").focus(); } }, copy, again: () => { draw(); room.querySelector("#who").focus(); }, async share() { if (!made) return; try { await navigator.share({ title: "MK News", text: `${OWNER} shares his news with you.`, url: made.link }); note(`Sent. ${made.name} can open it on any phone or computer.`); } catch (e) { if (e?.name === "AbortError") note("Not sent yet."); else await copy(); } } });
    room.addEventListener("input", (e) => { if (e.target.id === "who") sync(); }); room.addEventListener("submit", (e) => { e.preventDefault(); make(); });
    return { el: room, enter: () => draw(), leave() { made = null; room.textContent = ""; }, key: () => false };
  }
  return { show, close, open, leave, invitePage, get kind() { return kind; } };
}
