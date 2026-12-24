// Opening apps inside the launcher: the pure rules (no DOM), so node can test them.
// An app opens "inside" (a full-screen layer with Back at the lower edge) only when the registry marks it
// framable (`open: "inside"`) and the launcher runs live on the PC; everything else keeps the browser sheet.

const PREF = "mkl.openInside";

// "inside" | "sheet". `phone` is a touch-first screen; on a computer it is an opt-in (`pref` true).
export function openMode(app, { backup = false, phone = false, pref = null } = {}) {
  if (!app || backup || app.open !== "inside") return "sheet";
  const on = typeof pref === "boolean" ? pref : phone;
  return on ? "inside" : "sheet";
}

// The per-device switch: null = the default (on for phones, off for computers).
export function readPref(storage) {
  try {
    const v = storage?.getItem(PREF);
    return v === "true" ? true : v === "false" ? false : null;
  } catch { return null; }
}
export function writePref(storage, on) {
  try { storage.setItem(PREF, on ? "true" : "false"); return true; } catch { return false; }
}

// "Open in Safari" from a home-screen app: iOS 17+ hands x-safari-https:// links to Safari itself.
export function safariUrl(url, { ios = false } = {}) {
  if (!ios || !/^https?:\/\//i.test(url)) return url;
  return `x-safari-${url}`;
}

// One app layer at a time; the last app stays loaded (warm) after Back, so going back to it is instant.
export function createLayer() {
  const s = { open: false, id: null, url: null };
  return {
    get state() { return { ...s }; },
    // what the page must do to show `app`: load a fresh frame, or just show the warm one
    open(app) {
      const warm = s.id === app.id && s.url === app.url;
      s.open = true; s.id = app.id; s.url = app.url;
      return { load: !warm, url: app.url, id: app.id };
    },
    // Back: hide the layer, keep the app warm
    close() {
      const was = s.open;
      s.open = false;
      return { hide: was };
    },
    // Close app: hide and unload it (stops its audio, frees memory)
    drop() {
      const had = s.id;
      s.open = false; s.id = null; s.url = null;
      return { unload: !!had };
    },
  };
}
