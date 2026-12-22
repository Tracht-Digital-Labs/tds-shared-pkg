/**
 * The seasonal decoration as markup strings, for `set:html` in Astro or any
 * server template. Every piece renders the same in every season and is
 * hidden until `html[data-season]` is set; CSS (`styles/seasons.css`) shows
 * the season's part. All of it is `aria-hidden` and takes no pointer, except
 * the greeting, whose words a screen reader reads as shown.
 */
import { translations, type Language } from "../i18n";
import { SEASONS } from "./calendar";

const COUNT = 32;
const PHI = 0.618033988749895;
const frac = (n: number) => n - Math.floor(n);
const round = (n: number, places = 2) => Math.round(n * 10 ** places) / 10 ** places;

/**
 * The particles: positions, depths and timings spread by the golden ratio,
 * the same on every render. Every particle has a depth (0 far, 1 near): near
 * ones are larger, faster and opaque, far ones small, slow and pale.
 */
function particles(): string {
  return Array.from({ length: COUNT }, (_, i) => {
    const a = frac((i + 1) * PHI);
    const depth = frac((i + 1) * PHI * PHI);
    const style = [
      `--x: ${round(a * 100, 1)}%`,
      `--y: ${round(frac((i + 1) * 0.381966 + 0.13) * 100, 1)}%`,
      `--z: ${round(depth)}`,
      `--fall: ${round(26 - depth * 12, 1)}s`,
      `--sway: ${round(3.2 + a * 2.6, 1)}s`,
      // A sequence of its own (the plastic number), so start and place never
      // line up into a diagonal.
      `--delay: ${-round(frac((i + 1) * 0.7548776662) * 26, 1)}s`,
    ].join("; ");
    return `<span class="tds-season-scene__p" style="${style}"></span>`;
  }).join("");
}

export interface SeasonSceneOptions {
  /**
   * Inside a host with its own ground (a hero, an artwork panel), behind the
   * host's content; the host needs `position: relative` and `isolation`.
   * Without it the layer is fixed under every section of the page.
   */
  local?: boolean;
  /** A visitor crossing the sky about every 40 seconds. */
  sky?: boolean;
}

export function seasonSceneMarkup({ local = false, sky = false }: SeasonSceneOptions = {}): string {
  const cls = local ? "tds-season-scene tds-season-scene--local" : "tds-season-scene";
  return `<div class="${cls}" aria-hidden="true">${particles()}${sky ? seasonSkyMarkup() : ""}</div>`;
}

/** Sleigh with reindeer, shooting star, butterfly, witch on a broom. */
export function seasonSkyMarkup(): string {
  return `<div class="tds-season-sky">\
<svg class="tds-season-sky__art tds-season-sky__art--christmas" viewBox="0 0 120 40"><path d="M34 23 80 19" class="tds-season-sky__rein"/><g class="tds-season-sky__deer"><g fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path class="tds-season-sky__leg tds-season-sky__leg--back tds-season-sky__leg--far" d="M83 22l-2 6 1 6" stroke="#4e3520"/><path class="tds-season-sky__leg tds-season-sky__leg--front tds-season-sky__leg--far" d="M97 21l2 6-1 6" stroke="#4e3520"/><path class="tds-season-sky__leg tds-season-sky__leg--back" d="M79 22l-2 6 1 6" stroke="#6b4a2b"/><path class="tds-season-sky__leg tds-season-sky__leg--front" d="M93 22l2 6-1 6" stroke="#6b4a2b"/></g><ellipse cx="88" cy="19" rx="12" ry="5.5" fill="#6b4a2b"/><path d="M77 16l-4-3" stroke="#6b4a2b" stroke-width="2.6" stroke-linecap="round"/><g class="tds-season-sky__head"><path d="M96 17l5-6" stroke="#6b4a2b" stroke-width="4.5" stroke-linecap="round"/><ellipse cx="104" cy="10" rx="5.2" ry="3.3" fill="#6b4a2b"/><path d="M102 7l-2-5M100.5 4l-4-1M105 7l2-5M106.5 3.5l4-1" stroke="#6b4a2b" stroke-width="1.6" stroke-linecap="round" fill="none"/><circle cx="109" cy="10.5" r="2" fill="#d7263d"/></g></g><g class="tds-season-sky__sleigh"><path d="M4 22h32l-4 10H10z" fill="#d7263d"/><path d="M2 34h38" stroke="#f2b84b" stroke-width="2.4" stroke-linecap="round"/><rect x="12" y="14" width="16" height="9" rx="3" fill="#4fbf7b"/></g></svg>\
<svg class="tds-season-sky__art tds-season-sky__art--newyear" viewBox="0 0 120 40"><path d="M6 30 96 12" stroke="#f2b84b" stroke-width="2" stroke-linecap="round" opacity="0.6"/><path d="M100 4l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#f2b84b"/></svg>\
<svg class="tds-season-sky__art tds-season-sky__art--easter" viewBox="0 0 120 40"><g class="tds-season-sky__wing"><path d="M60 20C48 4 36 8 40 18c-8 2-6 14 6 10 4-2 10-6 14-8z" fill="#ffc2d1"/><path d="M60 20c12-16 24-12 20-2 8 2 6 14-6 10-4-2-10-6-14-8z" fill="#ffc2d1"/></g><path d="M60 12v18" stroke="#2a2140" stroke-width="2.4" stroke-linecap="round"/></svg>\
<svg class="tds-season-sky__art tds-season-sky__art--halloween" viewBox="0 0 120 40"><path d="M22 30 110 24" stroke="#6b4a2b" stroke-width="3" stroke-linecap="round"/><path d="M24 30c-6-4-14-5-20-1 6 3 14 5 20 1z" fill="#c9a26b"/><path d="M44 28c-2-8 2-14 8-16l4 14z" fill="#2a2140"/><circle cx="54" cy="10" r="4.5" fill="#9fd48a"/><path d="M47 8l9-10 3 10z" fill="#2a2140"/><path d="M44 8h18" stroke="#2a2140" stroke-width="2.4" stroke-linecap="round"/></svg>\
</div>`;
}

/**
 * The logo's hat: Santa hat, party hat, rabbit ears, witch's hat. Goes
 * inside the logo link, which gets `tds-season-hat-host`.
 */
export function seasonHatMarkup(): string {
  return `<span class="tds-season-hat" aria-hidden="true">\
<svg class="tds-season-hat__art tds-season-hat__art--christmas" viewBox="0 0 32 28"><path d="M4 22C8 10 16 3 26 6l-4 6c2 3 2 6 1 10z" fill="#d7263d"/><rect x="2" y="20" width="23" height="6" rx="3" fill="#fff"/><circle cx="26" cy="7" r="3.6" fill="#fff"/></svg>\
<svg class="tds-season-hat__art tds-season-hat__art--newyear" viewBox="0 0 32 28"><path d="M6 25 16 3l10 22z" fill="#8f9cff"/><path d="m8.8 19 3.4-7.6 7.6 3.8 2.4 5.4zM14 7.4l2-4.4 2.3 5z" fill="#f2b84b"/><rect x="4" y="23" width="24" height="3" rx="1.5" fill="#ff6f9c"/><circle cx="16" cy="3" r="2.6" fill="#ff6f9c"/></svg>\
<svg class="tds-season-hat__art tds-season-hat__art--easter" viewBox="0 0 32 28"><ellipse cx="10" cy="13" rx="4.5" ry="12" fill="#efe6da" transform="rotate(-14 10 13)"/><ellipse cx="10" cy="14" rx="2.2" ry="8.5" fill="#ffc2d1" transform="rotate(-14 10 14)"/><ellipse cx="22" cy="13" rx="4.5" ry="12" fill="#efe6da" transform="rotate(12 22 13)"/><ellipse cx="22" cy="14" rx="2.2" ry="8.5" fill="#ffc2d1" transform="rotate(12 22 14)"/></svg>\
<svg class="tds-season-hat__art tds-season-hat__art--halloween" viewBox="0 0 32 28"><path d="M9 21 15 4c3-2 7-2 9 1-3 0-5 1-6 4l4 12z" fill="#2a2140"/><rect x="1" y="20" width="30" height="5" rx="2.5" fill="#2a2140"/><rect x="10" y="17" width="12.5" height="3.2" fill="#ff8a2a"/></svg>\
</span>`;
}

const BULBS = 18;
const STREAMERS = [6, 19, 33, 52, 67, 81, 94];

/**
 * Along a dark footer's top edge: lights, streamers, an egg in the grass, a
 * cobweb with a spider. First child of the footer, which gets
 * `tds-season-edge-host`.
 */
export function seasonEdgeMarkup(): string {
  const w = 1000 / BULBS;
  const wire = Array.from({ length: BULBS }, (_, i) => `Q${round((i + 0.5) * w)} 26 ${round((i + 1) * w)} 4`).join(" ");
  const bulbs = Array.from(
    { length: BULBS },
    (_, i) => `<span class="tds-season-edge__bulb" style="--x: ${round(((i + 0.5) / BULBS) * 100, 1)}%"></span>`,
  ).join("");
  const streamers = STREAMERS.map(
    (x) =>
      `<svg class="tds-season-edge__streamer" style="--x: ${x}%" viewBox="0 0 16 64"><path d="M8 0c-8 6 8 10 0 16s8 10 0 16 8 10 0 16 8 10 0 16"/></svg>`,
  ).join("");
  return `<div class="tds-season-edge" aria-hidden="true">\
<div class="tds-season-edge__art tds-season-edge__art--christmas"><svg class="tds-season-edge__wire" viewBox="0 0 1000 30" preserveAspectRatio="none"><path d="M0 4 ${wire}"/></svg>${bulbs}</div>\
<div class="tds-season-edge__art tds-season-edge__art--newyear">${streamers}</div>\
<div class="tds-season-edge__art tds-season-edge__art--easter"><svg class="tds-season-edge__nest" viewBox="0 0 64 40"><rect class="tds-season-hit" x="14" y="0" width="40" height="40"/><g class="tds-season-edge__chick"><circle cx="34" cy="18" r="7" fill="#ffd84d"/><circle cx="31.5" cy="16.5" r="1.1" fill="#2a2140"/><circle cx="36.5" cy="16.5" r="1.1" fill="#2a2140"/><path d="m32.5 19.5 1.5 2 1.5-2z" fill="#ff8a2a"/></g><path d="M23 22q0 16 11 16t11-16l-3.5 3-3.7-3-3.8 3-3.8-3-3.7 3z" fill="#ffd3de"/><g class="tds-season-edge__shell"><path d="M23 22c0-9 5-12 11-12s11 3 11 12l-3.5 3-3.7-3-3.8 3-3.8-3-3.7 3z" fill="#ffd3de"/><path d="M24.5 17h19v3.6h-19z" fill="#ff8fab"/><circle cx="29" cy="14" r="1.6" fill="#fff"/><circle cx="38" cy="13" r="1.6" fill="#fff"/></g><path d="M0 40V28l5-10 4 12 5-14 5 14 6-11 4 11 6-13 5 13 6-10 5 10 5-12 4 12 4-9v18z" fill="#4fbf7b"/></svg></div>\
<div class="tds-season-edge__art tds-season-edge__art--halloween"><svg class="tds-season-edge__web" viewBox="0 0 80 80"><path d="M0 0l78 22M0 0l60 60M0 0l22 78M0 18q9 -4 12 -14M0 36q19 -9 26 -28M0 54q28 -14 38 -40M8 64q20 -20 44 -24M30 70q8 -24 34 -30"/></svg><svg class="tds-season-edge__eyes" viewBox="0 0 30 10"><ellipse cx="6" cy="5" rx="3.2" ry="3.6" fill="#ff9b3d"/><ellipse cx="22" cy="5" rx="3.2" ry="3.6" fill="#ff9b3d"/></svg><span class="tds-season-edge__spider"><svg viewBox="0 0 24 40"><path d="M12 -80v102" class="tds-season-edge__thread"/><path d="M5 22l-4-3M5 26l-5 0M5 30l-4 3M19 22l4-3M19 26l5 0M19 30l4 3" class="tds-season-edge__legs"/><ellipse cx="12" cy="27" rx="6.5" ry="7.5" fill="#9d8fd6"/><circle cx="10" cy="25" r="1.4" fill="#ff8a2a"/><circle cx="14" cy="25" r="1.4" fill="#ff8a2a"/></svg></span></div>\
</div>`;
}

const MARKS: Record<(typeof SEASONS)[number], string> = {
  christmas: `<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 2.5v19M3.8 7.2l16.4 9.6M3.8 16.8l16.4-9.6"/><path d="m9.5 4.5 2.5 2.5 2.5-2.5M9.5 19.5l2.5-2.5 2.5 2.5M4 10.5l3.4-.9-.9-3.4M20 13.5l-3.4.9.9 3.4M4 13.5l3.4.9-.9 3.4M20 10.5l-3.4-.9.9-3.4"/></g>`,
  newyear: `<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 3v5M12 16v5M3 12h5M16 12h5M5.6 5.6l3.2 3.2M15.2 15.2l3.2 3.2M18.4 5.6l-3.2 3.2M8.8 15.2l-3.2 3.2"/></g>`,
  easter: `<ellipse cx="12" cy="13" rx="7" ry="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m5.6 12 2.1 2 2.1-2 2.2 2 2.1-2 2.1 2 2.2-2" fill="none" stroke="currentColor" stroke-width="1.6"/>`,
  halloween: `<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 6.5c1-2 2.4-3 4-3.2" stroke-linecap="round"/><ellipse cx="12" cy="14" rx="8.5" ry="7"/><path d="M12 7v14"/></g>`,
};

const escapeAttr = (text: string) => text.replace(/&/g, "&amp;").replace(/"/g, "&quot;");

/**
 * The wish beside the logo, read with it: "[Logo] wünscht Ihnen frohe
 * Weihnachten". Words as data attributes shown as generated content, like
 * the greeting; `aria-hidden`, since the greeting already says it.
 */
export function seasonWishMarkup(lang: Language): string {
  const words = translations[lang].season.wish;
  const data = SEASONS.map((s) => `data-${s}="${escapeAttr(words[s])}"`).join(" ");
  return `<span class="tds-season-wish" aria-hidden="true" ${data}></span>`;
}

/**
 * The greeting line with the season's mark. `tag` is the element; inside a
 * heading use `span` (it is set as a block). The words are data attributes
 * shown as generated content, never text in the HTML.
 */
export function seasonGreetingMarkup(lang: Language, tag: "span" | "p" = "span"): string {
  const words = translations[lang].season.greeting;
  const data = SEASONS.map((s) => `data-${s}="${escapeAttr(words[s])}"`).join(" ");
  const marks = SEASONS.map(
    (s) =>
      `<svg class="tds-season-greeting__mark tds-season-greeting__mark--${s}" viewBox="0 0 24 24" aria-hidden="true">${MARKS[s]}</svg>`,
  ).join("");
  return `<${tag} class="tds-season-greeting" ${data}>${marks}</${tag}>`;
}
