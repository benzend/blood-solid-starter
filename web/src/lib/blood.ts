// The two bits of mess: a drop that falls into the vial, and a splatter. Both are decoration, so
// screen readers skip them and reduced motion turns them off.

const DROP = "M0 -11C-3 -5 -7 -1 -7 4a7 7 0 0 0 14 0C7 -1 3 -5 0 -11Z";
const SVG = "http://www.w3.org/2000/svg";

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A drop shape on top of the page, at a point in the window. */
function drop(x: number, y: number, scale: number): SVGSVGElement {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("class", "drop");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("viewBox", "-12 -12 24 24");
  const path = document.createElementNS(SVG, "path");
  path.setAttribute("d", DROP);
  svg.append(path);
  svg.style.left = `${x - 12}px`;
  svg.style.top = `${y - 12}px`;
  svg.style.scale = String(scale);
  document.body.append(svg);
  return svg;
}

function middle(el: Element) {
  const box = el.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}

/** Sends a drop from `from` over the lip of the vial and down to `surface`. */
export function dripInto(from: Element, mouth: Element, surface: Element) {
  if (still()) return;
  const a = middle(from);
  const b = middle(mouth);
  const c = middle(surface);
  const el = drop(a.x, a.y, 1);
  const rise = Math.min(a.y, b.y) - 36;
  el.animate(
    [
      { transform: "translate(0, 0)", easing: "cubic-bezier(.2,.7,.5,1)" },
      {
        transform: `translate(${b.x - a.x}px, ${rise - a.y}px)`,
        offset: 0.5,
        easing: "cubic-bezier(.6,0,.9,.4)",
      },
      { transform: `translate(${b.x - a.x}px, ${c.y - a.y}px)` },
    ],
    { duration: 620 },
  ).onfinish = () => el.remove();
}

/** Bursts at `from`: drops fly out, stick, then fade. */
export function splatter(from: Element) {
  if (still()) return;
  const { x, y } = middle(from);
  for (let i = 0; i < 14; i++) {
    const angle = Math.random() * Math.PI * 2;
    const reach = 18 + Math.random() * 74;
    const el = drop(x, y, 1);
    // Point each drop's tail back at the middle, as real spatter does.
    const turn = `rotate(${angle + Math.PI / 2 + Math.PI}rad)`;
    const size = 0.25 + Math.random() * 0.75;
    const there = `translate(${Math.cos(angle) * reach}px, ${Math.sin(angle) * reach}px) ${turn}`;
    el.animate(
      [
        { transform: `${turn} scale(${size})`, opacity: 1, easing: "cubic-bezier(.1,.9,.3,1)" },
        { transform: `${there} scale(${size}, ${size * 1.5})`, opacity: 1, offset: 0.25 },
        { transform: `${there} scale(${size}, ${size * 1.7})`, opacity: 1, offset: 0.6 },
        { transform: `${there} scale(${size}, ${size * 1.9})`, opacity: 0 },
      ],
      { duration: 1100 },
    ).onfinish = () => el.remove();
  }
}
