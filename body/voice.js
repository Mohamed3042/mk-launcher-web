// What this one device remembers about the short videos: which voice reads, and whether it reads aloud. The settings and MK News share it.
const KEY = "mkl.reels.device";
const DEFAULTS = { voice: "", readAloud: false };

export function devicePrefs(storage) {
  const get = () => {
    try {
      const raw = JSON.parse(storage?.getItem(KEY) || "{}");
      return {
        voice: typeof raw.voice === "string" ? raw.voice.slice(0, 200) : DEFAULTS.voice,
        readAloud: typeof raw.readAloud === "boolean" ? raw.readAloud : DEFAULTS.readAloud,
      };
    } catch { return { ...DEFAULTS }; } // private mode, a full disk or a broken value never breaks the page
  };
  const set = (changes) => {
    const next = { ...get() };
    if (typeof changes.voice === "string") next.voice = changes.voice.slice(0, 200);
    if (typeof changes.readAloud === "boolean") next.readAloud = changes.readAloud;
    try { storage.setItem(KEY, JSON.stringify(next)); return true; } catch { return false; }
  };
  return { get, set };
}
