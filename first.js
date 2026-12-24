// Runs before the first paint, waits for nothing: home as he left it on this device (every name a real link, the last picture under it).
// The rest of the page comes over it a moment later. Everything here was written by body/face.js.
(() => {
  if (navigator.standalone === true) document.documentElement.classList.add("ios-app"); // see type.css
  const get = (k) => { try { return JSON.parse(localStorage.getItem("mkl." + k)); } catch { return null; } };
  const has = (k) => { try { return !!localStorage.getItem(k); } catch { return false; } };
  const kind = innerWidth < 700 ? "phone" : "pc", img = document.querySelector("#world img"), [place, more] = location.hash.replace(/^#\/?/, "").split("?");
  img.src = "art/still-" + kind + ".webp";
  if (document.querySelector('meta[name="mkl-mode"]') && !has("mkl.token") && !has("mkl.tokenFrom")) return; // the backup without its key shows no name
  if (!["", "home", "waiting"].includes(place) || /(^|&)list\b/.test(more || "") || get("list.home")) return;
  const face = get("face." + kind), still = get("still.home." + kind);
  if (!face || Math.abs(face.w - innerWidth) > 2 || Math.abs(face.h - innerHeight) > 90) return; // another window: its places would be wrong
  if (still && still.src) img.src = still.src;
  const room = document.createElement("section"); room.className = "room"; room.dataset.place = "home"; room.innerHTML = '<div class="skin first">' + face.html + "</div>";
  document.getElementById("rooms").append(room); room.firstChild.scrollTop = face.top || 0;
})();
