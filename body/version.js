// Which version of the launcher this page is, and what it does when the next one is in charge. Its files keep coming from its own version (sw.js),
// so nothing is urgent: it loads itself again when he looks away, and never while a field holds something he has not sent.

/** text he typed and did not send: in any field of the page, also in a place he left */
export const unsent = (doc = document) => [...doc.querySelectorAll("input, textarea, [data-unsent]")].some((f) => f.hasAttribute("data-unsent") || (!["range", "checkbox", "radio", "button", "submit", "hidden"].includes(f.type) && !!f.value.trim() && f.value !== f.defaultValue));

/** free() = may this page load itself again now? leave() does it. */
export function createVersion({ doc = document, sw = navigator.serviceWorker, url = "sw.js", free = () => true, leave = () => location.reload(), kept = null } = {}) {
  const mine = doc.querySelector('meta[name="mkl-version"]')?.content || "", hello = () => sw.controller?.postMessage({ page: mine });
  let changed = false, other = false;
  const due = () => { if (other && doc.visibilityState !== "visible" && free() && !unsent(doc)) leave(); };
  if (sw) {
    sw.addEventListener("message", (e) => { if (!e.data?.version) return; other = changed && e.data.version !== mine; due(); }); // the first worker of a device is no change
    sw.addEventListener("controllerchange", () => { changed = true; hello(); }); doc.addEventListener("visibilitychange", due);
    hello(); sw.register(url).catch(() => {});
  }
  return {
    /** a part of this page did not load. After a change of version loading again cures it: once, and not over what he typed. true = it is on its way */
    failed() { if (!other || unsent(doc)) return false; try { const k = kept || sessionStorage; if (k.getItem("mkl.again") === mine) return false; k.setItem("mkl.again", mine); } catch { return false; } leave(); return true; },
  };
}
