import { isSeason } from "./calendar";

/**
 * What counts as a press: buttons and the controls that act like one. An
 * `<input>` button holds no children, so it gets no burst.
 */
export const PRESS_SELECTOR = 'button, [role="button"], .btn';
/** Particles in one burst. */
export const PRESS_PARTICLES = 10;
/** Removal if no animation ends (the burst's own time is `--tds-season-burst`). */
const FALLBACK_MS = 2000;
const PHI = 0.618033988749895;

const round = (n: number) => Math.round(n * 10) / 10;

/**
 * One burst at a point of its control (coordinates inside the control's box): `PRESS_PARTICLES` particles spread evenly around
 * it, each with its own reach and spin (`--dx`, `--dy`, `--spin`), the same
 * on every call. `styles/seasons/press.css` gives them the season's shape.
 */
export function seasonPressBurst(x: number, y: number, doc: Document = document): HTMLElement {
  const burst = doc.createElement("span");
  burst.className = "tds-season-press";
  burst.setAttribute("aria-hidden", "true");
  burst.style.setProperty("--x", `${round(x)}px`);
  burst.style.setProperty("--y", `${round(y)}px`);
  for (let i = 0; i < PRESS_PARTICLES; i++) {
    const turn = (i + ((i * PHI) % 1) * 0.5) / PRESS_PARTICLES;
    const reach = 14 + ((i * PHI * 7) % 1) * 16;
    const p = doc.createElement("span");
    p.className = "tds-season-press__p";
    p.style.setProperty("--dx", `${round(Math.cos(turn * 2 * Math.PI) * reach)}px`);
    // A little lift: the burst rises before it falls away.
    p.style.setProperty("--dy", `${round(Math.sin(turn * 2 * Math.PI) * reach - 6)}px`);
    p.style.setProperty("--spin", `${Math.round((i % 2 ? 1 : -1) * (90 + i * 23))}deg`);
    burst.append(p);
  }
  return burst;
}

function motionWelcome(root: HTMLElement): boolean {
  if (root.hasAttribute("data-a11y-motion")) return false;
  return !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/**
 * A seasonal answer to every press: in a season, a click on a button (by
 * pointer or keyboard) sends a small burst of the season's particles out of
 * it, behind its label so text stays in front. Read at the moment of the press, so a preview or a switched motion
 * setting applies at once; never under reduced motion or the site's motion
 * switch, never on a disabled control. Decoration only: it never stops or
 * delays the press. A site adds its own button classes with `also` (a
 * selector). Returns the cleanup.
 */
export function mountSeasonPress({
  also,
  root = document.documentElement,
}: { also?: string; root?: HTMLElement } = {}): () => void {
  const selector = also ? `${PRESS_SELECTOR}, ${also}` : PRESS_SELECTOR;
  const onPress = (event: MouseEvent) => {
    if (!isSeason(root.dataset.season) || !motionWelcome(root)) return;
    const control = (event.target as Element | null)?.closest?.(selector);
    if (!control || control.matches(":disabled, [aria-disabled='true']")) return;
    const box = control.getBoundingClientRect();
    // A keyboard press has no pointer: the burst leaves the control's middle.
    const [x, y] =
      event.detail === 0 ? [box.width / 2, box.height / 2] : [event.clientX - box.left, event.clientY - box.top];
    const burst = seasonPressBurst(x, y, root.ownerDocument);
    const anchor = getComputedStyle(control).position === "static";
    control.classList.add("tds-season-press-host");
    if (anchor) control.classList.add("tds-season-press-host--anchor");
    const remove = () => {
      burst.remove();
      if (control.querySelector(".tds-season-press")) return;
      control.classList.remove("tds-season-press-host", "tds-season-press-host--anchor");
    };
    burst.addEventListener("animationend", remove, { once: true });
    window.setTimeout(remove, FALLBACK_MS);
    control.prepend(burst);
  };
  root.ownerDocument.addEventListener("click", onPress, { capture: true, passive: true });
  return () => root.ownerDocument.removeEventListener("click", onPress, { capture: true });
}
