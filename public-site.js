// What his public site shows now, read from the site itself. Only for the copy without the PC; no key goes with it.
import { fetchPublicLive, portfolioBase } from "./cinema-rules.js";
export const publicSite = (site) => fetchPublicLive((url, how) => fetch(url, how), portfolioBase(site));
