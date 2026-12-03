/**
 * The first-load splash of every TDS frontend (2026-12-02). Re-exported from
 * `./astro`.
 */

/** The `sessionStorage` key that marks "this tab session has seen it". */
export const SPLASH_SESSION_KEY = "tds-splash";
/** Never shorter: long enough for the wordmark and its brand bar to land. */
export const SPLASH_MIN_MS = 1200;
/** Never longer: a slow image cannot hold the page. */
export const SPLASH_MAX_MS = 2000;
/** Length of the fade-out; the layer is removed after it. */
export const SPLASH_FADE_MS = 360;

const CSS = [
  "#tds-splash{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;",
  "background:var(--color-surface-navy,#050f68);color:#fff;opacity:1;",
  `transition:opacity ${SPLASH_FADE_MS}ms cubic-bezier(.2,.7,.2,1)}`,
  "#tds-splash.is-out{opacity:0;pointer-events:none}",
  // The mark's size follows the screen (2026-12-03): 24px on a phone, ~47px
  // on Full HD (with the root scale of base/viewport-scale.css). The bar is
  // in em of it, so it keeps its proportion: 4.8em × .22em, three segments.
  "#tds-splash>span{display:grid;justify-items:center;gap:.6em;padding-inline:1.5rem;text-align:center;",
  "font-size:clamp(1.5rem,1rem + 1.5vw,2.5rem)}",
  '#tds-splash b{font:700 1em/1.15 var(--font-display,"Lato","Helvetica Neue",Arial,sans-serif);letter-spacing:-.015em}',
  "#tds-splash i{display:block;width:4.8em;height:.22em;border-radius:999px;background-repeat:no-repeat;",
  "background-image:linear-gradient(#a4153f,#a4153f),linear-gradient(#ff7a9c,#ff7a9c),linear-gradient(#e9b455,#e9b455);",
  "background-size:2.35em 100%,1.1em 100%,.68em 100%;background-position:0 0,2.68em 0,4.12em 0;",
  "animation:tds-splash-draw 900ms cubic-bezier(.2,.7,.2,1) both}",
  "@keyframes tds-splash-draw{from{clip-path:inset(0 100% 0 0 round 999px)}to{clip-path:inset(0 0 0 0 round 999px)}}",
  "html.tds-splash-lock{overflow:hidden}",
].join("");

/**
 * The first-load splash: on the first page a browser tab loads from a TDS
 * site — also when that first load is a reload — a navy layer with the
 * wordmark and the brand bar covers the page while fonts and the images in
 * the first screen arrive, at least {@link SPLASH_MIN_MS} and at most
 * {@link SPLASH_MAX_MS}, then fades.
 *
 * Inline in `<head>` with `set:html`, after {@link themeBootstrapScript}:
 * `<script is:inline set:html={splashScript} />`. It brings its own style and
 * layer, so a consumer needs nothing else. The layer is appended to `<html>`
 * before `<body>` parses, so it covers the page from the first paint; it is
 * a layer ON TOP, nothing underneath is hidden, so the page's own LCP element
 * and what crawlers read stay the same.
 *
 * Once per tab session: `sessionStorage["tds-splash"]` (gone when the tab
 * closes, never sent anywhere; decided by Julian on 2026-12-02). Each site is
 * its own origin, so each shows it once per session. Never without JS, without
 * `sessionStorage`, under `prefers-reduced-motion` or the site's motion switch
 * (`html[data-a11y-motion]`), or where `<html>` carries `data-no-splash`.
 */
export const splashScript: string = `(function () {
  try {
    var d = document, r = d.documentElement, ss;
    try { ss = window.sessionStorage; } catch (e) { return; }
    if (!ss || ss.getItem(${JSON.stringify(SPLASH_SESSION_KEY)})) return;
    ss.setItem(${JSON.stringify(SPLASH_SESSION_KEY)}, "1");
    if (r.hasAttribute("data-no-splash") || r.hasAttribute("data-a11y-motion")) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    var style = d.createElement("style");
    style.textContent = ${JSON.stringify(CSS)};
    var layer = d.createElement("div");
    layer.id = "tds-splash";
    layer.setAttribute("aria-hidden", "true");
    var mark = d.createElement("span");
    var name = d.createElement("b");
    name.textContent = "Tracht Digital Solutions";
    mark.appendChild(name);
    mark.appendChild(d.createElement("i"));
    layer.appendChild(mark);
    (d.head || r).appendChild(style);
    r.appendChild(layer);
    r.classList.add("tds-splash-lock");

    var t0 = Date.now(), done = false;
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
      }, Math.max(0, ${SPLASH_MIN_MS} - (Date.now() - t0)));
    }
    setTimeout(leave, ${SPLASH_MAX_MS});
    function ready() {
      var h = window.innerHeight, waits = [];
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
