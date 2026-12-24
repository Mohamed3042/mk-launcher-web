// Addresses inside the news, #/<place>...; every address it ever had still leads somewhere. Pure, tested.
import { TOPIC } from "./story.js";
export const PLACES = ["ten", "s", "topics", "prices", "repos", "reels", "saved", "settings", "invite"];
const OLD = { "": "ten", home: "ten", foryou: "ten", discover: "topics", models: "prices" }, has = (o, k) => Object.prototype.hasOwnProperty.call(o, k), plain = (x) => { try { return decodeURIComponent(x); } catch { return x; } };

/** "#/discover/models?p=openai" -> { place: "prices", id: "", more: "", topic: "", maker: "openai" } */
export function read(hash) {
  const [path, qs = ""] = String(hash || "").replace(/^#\/?/, "").split("?"), q = new URLSearchParams(qs), parts = path.split("/").filter(Boolean).map(plain); let place = has(OLD, parts[0] ?? "") ? OLD[parts[0] ?? ""] : parts[0], id = parts[1] || "";
  if (parts[0] === "discover" && ["models", "repos"].includes(id)) { place = id === "models" ? "prices" : "repos"; id = ""; }
  if (!PLACES.includes(place) || (place === "s" && !id)) { place = "ten"; id = ""; }
  return { place, id, more: parts[2] || "", topic: place === "topics" && has(TOPIC, q.get("t")) ? q.get("t") : "", maker: place === "prices" ? q.get("p") || "" : "" };
}
export const story = (id, more = "") => `#/s/${encodeURIComponent(id)}${more ? `/${more}` : ""}`;
export const topic = (id) => (id ? `#/topics?t=${encodeURIComponent(id)}` : "#/topics");
