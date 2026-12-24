// What home looks like, kept on this device for the next first paint (read by first.js).
export function keepFace(root, device, phone) {
  const pane = root.querySelector(".pane"), deep = root.querySelector(".deep"); if (!pane) return false;
  const copy = pane.cloneNode(true); for (const el of copy.querySelectorAll(".says")) el.classList.remove("says");
  return device.set(`face.${phone ? "phone" : "pc"}`, { w: innerWidth, h: innerHeight, top: root.scrollTop, html: copy.outerHTML + (deep?.outerHTML || "") });
}
