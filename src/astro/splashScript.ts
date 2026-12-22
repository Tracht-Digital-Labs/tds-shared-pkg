/**
 * The first-load splash of every TDS frontend (2026-12-02). Re-exported from
 * `./astro`.
 */
import { CONSENT_VERSION } from "../consent/categories.js";
import { CONSENT_EVENT, CONSENT_KEY } from "../consent/store.js";

/** The storage key that marks "this browser has seen it" (session or local). */
export const SPLASH_SESSION_KEY = "tds-splash";
/**
 * How long a browser with "Komfort" consent remembers the splash (2026-12-07):
 * about as long as it keeps the site's files cached, so the splash comes back
 * roughly when a load is a cold one again.
 */
export const SPLASH_REMEMBER_DAYS = 30;
/** Never shorter: long enough for the words and the brand bar to land. */
export const SPLASH_MIN_MS = 1400;
/** Never longer: a slow image cannot hold the page. */
export const SPLASH_MAX_MS = 2400;
/** Length of the exit (the curtain lifting); the layer is removed after it. */
export const SPLASH_FADE_MS = 800;

const EASE_OUT = "cubic-bezier(.16,1,.3,1)";
const EASE_CURTAIN = "cubic-bezier(.7,0,.2,1)";

/**
 * The season on the splash (2026-12-22, asked for): particles on the navy
 * pane and the trailing pane in the season's colour. Only CSS keyed off
 * `html[data-season]`, so it does not matter whether the season boot script
 * runs before or after this one, and a frontend without seasons shows the
 * plain splash. The particles are three tiled layers of uneven sizes on the
 * navy pane (`u`), so no grid shows: under the words, and lifted away with
 * the pane by the curtain. No words.
 */
interface SplashSeason {
  /** Colour and radius (px) of the dot in each of the three layers. */
  dots: readonly [string, number][];
  /** Movement per loop as a share of each tile: x, y (negative y rises). */
  dir: readonly [number, number];
  ms: number;
  /** The trailing pane's colour, where it is not the brand's bordeaux. */
  trail?: string;
}
/** Tile sizes, deliberately not multiples of each other. */
const TILES = [
  [173, 151],
  [251, 233],
  [331, 307],
] as const;
/** Where each layer's dot sits in its tile. */
const SPOTS = ["31% 23%", "72% 61%", "13% 83%"] as const;

const SPLASH_SEASONS: Record<string, SplashSeason> = {
  // Snow falling.
  christmas: { dots: [["#fff", 2.2], ["rgba(255,255,255,.85)", 3.4], ["rgba(255,255,255,.7)", 4.6]], dir: [0.1, 1], ms: 6000 },
  // Gold and pink sparks rising.
  newyear: { dots: [["#e9b455", 2.6], ["#ff7a9c", 3.2], ["#fff3c4", 2]], dir: [0, -1], ms: 4600, trail: "#c99a3c" },
  // Pastel blossoms drifting down and across.
  easter: { dots: [["#f9c6d3", 3.6], ["#cfe8b0", 4.2], ["#fde7a0", 3.4]], dir: [0.35, 1], ms: 7600, trail: "#5f8f45" },
  // Embers rising.
  halloween: { dots: [["#ff9a3c", 2.6], ["#b07cd8", 3.2], ["#ffc06b", 2]], dir: [-0.1, -1], ms: 5200, trail: "#d9661f" },
};

const layers = (season: SplashSeason): string =>
  season.dots
    .map(([colour, r], i) => `radial-gradient(circle at ${SPOTS[i]},${colour} 0 ${r}px,transparent ${r + 0.6}px)`)
    .join(",");
/** One whole tile per loop in each layer, so the loop has no seam. */
const drift = (season: SplashSeason): string =>
  TILES.map(([w, h]) => `${Math.round(season.dir[0] * w)}px ${Math.round(season.dir[1] * h)}px`).join(",");

const SEASON_CSS: string[] = [
  "#tds-splash>u::before{content:\"\";position:absolute;inset:0;pointer-events:none;display:none;",
  `background-size:${TILES.map(([w, h]) => `${w}px ${h}px`).join(",")}}`,
  "html[data-season] #tds-splash>u::before{display:block}",
  ...Object.entries(SPLASH_SEASONS).flatMap(([name, season]) => [
    `html[data-season=${name}] #tds-splash>u::before{background-image:${layers(season)};`,
    `animation:tds-splash-${name} ${season.ms}ms linear infinite}`,
    `@keyframes tds-splash-${name}{from{background-position:0 0,0 0,0 0}to{background-position:${drift(season)}}}`,
    ...(season.trail ? [`html[data-season=${name}] #tds-splash>s{background:${season.trail}}`] : []),
  ]),
];

const CSS = [
  "#tds-splash{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;color:#fff}",
  "#tds-splash.is-out{pointer-events:none}",
  // Two panes, bordeaux under navy. On the way out the navy lifts first and
  // the bordeaux follows a moment later, so a band of the brand's second
  // colour runs up the screen ahead of the page.
  "#tds-splash>s,#tds-splash>u{position:absolute;inset:0;clip-path:inset(0 0 0 0);",
  `transition:clip-path 620ms ${EASE_CURTAIN}}`,
  "#tds-splash>s{background:#a4153f}",
  "#tds-splash>u{background:var(--color-surface-navy,#050f68)}",
  "#tds-splash.is-out>u{clip-path:inset(0 0 100% 0);transition-delay:80ms}",
  "#tds-splash.is-out>s{clip-path:inset(0 0 100% 0);transition-delay:150ms}",
  // The mark's size follows the screen (2026-12-03): 24px on a phone, ~47px
  // on Full HD (with the root scale of base/viewport-scale.css). The bar is
  // in em of it, so it keeps its proportion.
  "#tds-splash>span{position:relative;display:grid;justify-items:center;gap:.6em;padding-inline:1.5rem;",
  "text-align:center;font-size:clamp(1.5rem,1rem + 1.5vw,2.5rem);",
  "transition:transform 300ms cubic-bezier(.4,0,1,1),opacity 300ms linear}",
  "#tds-splash.is-out>span{transform:translateY(-.5em);opacity:0}",
  '#tds-splash b{font:700 1em/1.15 var(--font-display,"Lato","Helvetica Neue",Arial,sans-serif);letter-spacing:-.015em}',
  // Each word rises out of its own mask, one after the other.
  "#tds-splash b>span{display:inline-block;overflow:hidden;vertical-align:top;padding-bottom:.08em}",
  `#tds-splash b>span>span{display:inline-block;animation:tds-splash-rise 700ms ${EASE_OUT} both}`,
  "#tds-splash b>span:nth-of-type(2)>span{animation-delay:90ms}",
  "#tds-splash b>span:nth-of-type(3)>span{animation-delay:180ms}",
  "@keyframes tds-splash-rise{from{transform:translateY(110%)}to{transform:none}}",
  // The brand bar: three segments drawn left to right, one after the other.
  "#tds-splash>span>i{display:flex;gap:.33em;height:.22em}",
  `#tds-splash>span>i>i{border-radius:999px;transform-origin:left;animation:tds-splash-draw 520ms ${EASE_OUT} both}`,
  "#tds-splash>span>i>i:nth-child(1){width:2.35em;background:#a4153f;animation-delay:480ms}",
  "#tds-splash>span>i>i:nth-child(2){width:1.1em;background:#ff7a9c;animation-delay:600ms}",
  "#tds-splash>span>i>i:nth-child(3){width:.68em;background:#e9b455;animation-delay:700ms}",
  "@keyframes tds-splash-draw{from{transform:scaleX(0)}to{transform:none}}",
  "html.tds-splash-lock{overflow:hidden}",
  ...SEASON_CSS,
].join("");

/**
 * The first-load splash: a navy layer with the wordmark and the brand bar
 * covers the page while fonts and the images in the first screen arrive, at
 * least {@link SPLASH_MIN_MS} and at most {@link SPLASH_MAX_MS}, then lifts
 * away like a curtain.
 *
 * Inline in `<head>` with `set:html`, after {@link themeBootstrapScript}:
 * `<script is:inline set:html={splashScript} />`. It brings its own style and
 * layer, so a consumer needs nothing else. The layer is appended to `<html>`
 * before `<body>` parses, so it covers the page from the first paint; it is
 * a layer ON TOP, nothing underneath is hidden, so the page's own LCP element
 * and what crawlers read stay the same.
 *
 * When it shows (2026-12-07, decided by Julian):
 * - Without "Komfort" consent (`functional` in the consent record): once per
 *   tab session, `sessionStorage["tds-splash"]`, as before. A reload in the
 *   same tab does not show it again.
 * - With it: once per {@link SPLASH_REMEMBER_DAYS} days per browser,
 *   `localStorage["tds-splash"]` holding the time it was shown. Withdrawing
 *   the consent deletes that entry on the next load.
 * Each site is its own origin and decides on its own. Never without JS,
 * without storage, under `prefers-reduced-motion` or the site's motion
 * switch (`html[data-a11y-motion]`), or where `<html>` carries `data-no-splash`.
 */
export const splashScript: string = `(function () {
  try {
    var d = document, r = d.documentElement, w = window, KEY = ${JSON.stringify(SPLASH_SESSION_KEY)};
    var ss, ls = null;
    try { ss = w.sessionStorage; } catch (e) { return; }
    if (!ss) return;
    try { ls = w.localStorage; } catch (e) { ls = null; }

    var comfort = false;
    if (ls) {
      try {
        var c = JSON.parse(ls.getItem(${JSON.stringify(CONSENT_KEY)}) || "null");
        comfort = !!(c && c.v === ${CONSENT_VERSION} && c.choices && c.choices.functional === true);
      } catch (e) { comfort = false; }
      if (!comfort) ls.removeItem(KEY);
    }

    var now = Date.now(), seen = !!ss.getItem(KEY);
    if (comfort) {
      var at = Number(ls.getItem(KEY));
      if (at > 0 && now - at < ${SPLASH_REMEMBER_DAYS} * 864e5) seen = true;
      else ls.setItem(KEY, String(now));
    }
    ss.setItem(KEY, "1");
    // A decision made on this page counts at once: granted, the splash this
    // tab has shown is remembered; withdrawn, the remembered time goes.
    if (ls) w.addEventListener(${JSON.stringify(CONSENT_EVENT)}, function (e) {
      try {
        var granted = !!(e.detail && e.detail.choices && e.detail.choices.functional === true);
        if (granted) { if (!ls.getItem(KEY)) ls.setItem(KEY, String(Date.now())); }
        else ls.removeItem(KEY);
      } catch (err) { /* storage refused: nothing to remember */ }
    });
    if (seen) return;
    if (r.hasAttribute("data-no-splash") || r.hasAttribute("data-a11y-motion")) return;
    if (w.matchMedia && w.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    var style = d.createElement("style");
    style.textContent = ${JSON.stringify(CSS)};
    var layer = d.createElement("div");
    layer.id = "tds-splash";
    layer.setAttribute("aria-hidden", "true");
    layer.appendChild(d.createElement("s"));
    layer.appendChild(d.createElement("u"));
    var mark = d.createElement("span");
    var name = d.createElement("b");
    ["Tracht", "Digital", "Solutions"].forEach(function (word, i) {
      if (i) name.appendChild(d.createTextNode(" "));
      var mask = d.createElement("span"), inner = d.createElement("span");
      inner.textContent = word;
      mask.appendChild(inner);
      name.appendChild(mask);
    });
    var bar = d.createElement("i");
    for (var k = 0; k < 3; k++) bar.appendChild(d.createElement("i"));
    mark.appendChild(name);
    mark.appendChild(bar);
    layer.appendChild(mark);
    (d.head || r).appendChild(style);
    r.appendChild(layer);
    r.classList.add("tds-splash-lock");

    var done = false;
    function leave() {
      if (done) return;
      done = true;
      setTimeout(function () {
        layer.classList.add("is-out");
        r.classList.remove("tds-splash-lock");
        setTimeout(function () {
          if (layer.parentNode) layer.parentNode.removeChild(layer);
          if (style.parentNode) style.parentNode.removeChild(style);
        }, ${SPLASH_FADE_MS});
      }, Math.max(0, ${SPLASH_MIN_MS} - (Date.now() - now)));
    }
    setTimeout(leave, ${SPLASH_MAX_MS});
    function ready() {
      var h = w.innerHeight, waits = [];
      d.querySelectorAll("img").forEach(function (img) {
        var b = img.getBoundingClientRect();
        if (b.bottom > 0 && b.top < h && b.width > 0 && !img.complete) {
          waits.push(new Promise(function (f) {
            img.addEventListener("load", f, { once: true });
            img.addEventListener("error", f, { once: true });
          }));
        }
      });
      if (d.fonts && d.fonts.ready) waits.push(d.fonts.ready);
      Promise.all(waits).then(leave, leave);
    }
    if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", ready, { once: true });
    else ready();
  } catch (e) { /* a splash must never break a page */ }
})();`;
