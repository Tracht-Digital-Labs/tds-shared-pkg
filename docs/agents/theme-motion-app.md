# Theme, preferences, motion and the phone app shell

## `themeBootstrapScript` (`src/astro`): the one no-flash theme script

- **Inject with `set:html`:** `<script is:inline set:html={themeBootstrapScript} />`. As a template body
  (`{themeBootstrapScript}`) the braces leak into `dist/` and the script never parses. Check `dist/`: the
  `"tds-theme"` quotes and `&&` must come out unescaped.
- **Keep `is:inline` and keep it in `<head>`** (otherwise it's hoisted and the theme lands after first paint). In the
  panel host it stays before the pre-paint gate.
- **A `ClientRouter` host also needs its `astro:before-swap` half**: the bootstrap writes the preference onto
  `event.newDocument.documentElement` before the swap. Don't move this listener into the host.
- `THEME_STORAGE_KEY` / `THEME_ATTRIBUTE` (`./design`) are the contract between bootstrap, `ThemeToggle` and `base.css`.
  Import them; don't retype `"tds-theme"`.

## `errorBounceScript` (`src/astro`): errors shake (0.49.5)

Inline next to the theme bootstrap in every layout: `<script is:inline set:html={errorBounceScript} />`. It shakes
(`BOUNCE_KEYFRAMES`, `translate` with `composite: "add"`) a field refused by the browser (`invalid`), a field whose
`aria-invalid` turns `"true"`, any `[role="alert"]` / `.form-alert` / `.tds-toast--error` / `.tds-alert--danger` /
`[data-error]` that appears or changes text, and the button pressed (or form submitter) within 4 s before. Parsed
markup is ignored (until `DOMContentLoaded`, and across an Astro swap); `[inert]`, the theme preview and
`[data-bounce="off"]` never shake; reduced motion turns it off. The same failure twice changes no markup: call
`bounce(el)` from `./motion` there. Tests: `errorBounce.test.ts`.

## `offscreenAnimationScript` (`src/astro`): endless animations rest off screen (0.54)

Inline beside `errorBounceScript` in every layout: `<script is:inline set:html={offscreenAnimationScript} />`.
It finds every animation with infinite iterations (`document.getAnimations()`, `animationstart`, rescans after
load, DOM changes and `astro:page-load`) and watches its target with one IntersectionObserver (128 px margin).
Off screen, CSS animations pause through `[data-tds-offscreen]` in `base.css` (one that starts there is paused
from its first frame); Web Animations get `pause()`/`play()`, and only those the script paused are resumed.
It cannot reach JavaScript loops (rAF, Motion's frame loop for springs/independent transforms): those gate
themselves with an IntersectionObserver. Tests: `offscreenAnimation.test.ts`.

## `hoverTipScript` (`src/astro`): a tip on a control the mouse rests on (0.58)

Inline beside the other bootstrap scripts in every public layout: `<script is:inline set:html={hoverTipScript} />`.
After 700 ms on a button, `summary`, `.btn`-like link or `[data-tip]` (mouse only, `(hover: hover) and (pointer:
fine)`), one navy `.tds-hover-tip` (base.css; a manual popover, so above dialogs) shows above it, flipped below
at the top edge and clamped to the viewport; the next control within 400 ms shows at once. Text: `data-tip` →
`title` (moved into `data-tip` so the native tooltip stays away; an icon-only control keeps it as `aria-label`) →
an `aria-label` that says more than the visible text → for links, where they lead when it isn't obvious (other
host, new tab, mailto, tel, download) → open/close for `summary`. A control whose text says everything gets
none. `data-tip=""` or an ancestor's `data-no-tip` opt out. `aria-hidden`: it only repeats the accessible name.
Hidden on press, key, wheel, scroll and `astro:before-swap`. Tests: `hoverTip.test.ts`.

## `splashScript` (`src/astro`): the first-load splash (2026-12-02)

Inline in `<head>` after the theme bootstrap in every layout: `<script is:inline set:html={splashScript} />`.
It appends its own `<style>` and a `#tds-splash` layer (wordmark and brand bar, `aria-hidden`, no image) to
`<html>` before `<body>` parses and holds it 1.4 s to 2.4 s while fonts and first-screen images load. The words
rise one after the other and the bar's three segments draw in; on the way out the navy pane lifts like a curtain
with a bordeaux pane trailing it, then both are removed. **When** (2026-12-07): without "Komfort" consent
(`functional`) once per tab session (`sessionStorage["tds-splash"]`, a reload never shows it again); with it once
per 30 days per browser (`localStorage["tds-splash"]`, the time it was shown; deleted on the next load after the
consent is withdrawn). A site that wants the 30 days must offer `functional` in its banner. A
layer on top: nothing underneath is hidden. Off under reduced motion, `html[data-a11y-motion]` and
`html[data-no-splash]` (set it on embeds and previews). **In a season** (2026-12-22, asked for): CSS keyed off
`html[data-season]` only, so the order against `seasonBootScript` does not matter: three tiled particle layers of
uneven sizes on the navy pane (snow falling, gold and pink sparks rising, pastel blossoms drifting, embers rising),
under the words and lifted with the pane; the trailing pane in the season's colour (gold, green, orange; bordeaux at
Christmas). No greeting on the splash. Tests: `splash.test.ts`.

## `applyThemePreference` (`./theme`): the only write path

It raises `tds:theme-change`, which the account sync listens to; a hand-rolled write stays per browser.

- **`"system"` is the absence of a stored value**; applying it removes the key.
- **Pass `{ announce: false }` for values that came from the server.**
- **`startSystemThemeSync()` is required if you offer "System".**

## Visitor preferences (`./prefs`)

The `tds_prefs` cookie on `.tracht-digital.de` holds theme, locale and the blog's reader settings (`PREF_VALUES`, mirrored
by `PreferenceWhitelist.php` in `tds-core-frontend-api`). `themeBootstrapScript` reads it before first paint and
publishes `window.__tdsPrefs` for other pre-paint scripts; `applyThemePreference` writes it. `startAccountPrefsSync()`
reconciles with `/me/preferences` for signed-in visitors (apply server values with `announce: false`).

## Motion

**CSS for pages, `./motion/react` for islands.** CSS covers page transitions (`styles/page-transitions.css`), scroll
reveal (`.tds-reveal`), `<details>` (`.tds-disclosure`) and the dropdown. Motion is for what CSS can't do: a node
leaving the DOM, siblings reflowing, shared-element glides (`layoutId`).

1. **Never ship SSR content hidden.** Every primitive mounts with `initial={false}`; `motionReact.test.tsx` renders each
   to a string and rejects `opacity:0`. Never put `.tds-reveal` on a hero.
2. **A leaving element is inert at once** (`useIsPresent` → `aria-hidden` + `inert`).
3. **Branch on the pointer, not the width** (`useCoarsePointer`); swipe to dismiss is touch-only.
4. **`motion` is pinned exactly** and is a dependency here (not a peer). Bump deliberately and re-verify in a browser.

- Motion clocks with `performance.now()`, which fake timers don't move; test the accessible state.
- **`./motion/dom`** is the vanilla runtime (`animate`, `inView`, `hover`, `press`, `scroll`, `stagger`, presets,
  `pointerSpring`, `prefersReducedMotion()`, `hasFinePointer()`) for server-rendered pages. Consumers `import()` it after
  first paint and never import `motion` themselves; start states are set from JS, off screen only.
- `cssEase` + `durations` from `./motion` serve JS-driven animation.

### Durations and reduced motion

- **Every duration and easing comes from a token.** Loops have their own scale (`--tds-dur-spin`, `--tds-dur-pulse`,
  `--tds-ease-spin`).
- **Reduced motion resets end states, not just durations.** The global clamp shortens time with `!important`, but a
  clamped transition still arrives; `base.css` resets the offending transforms, reverts `scroll-behavior` and flattens
  the spinner to an even ring.

## Holiday seasons (`./seasons` + `styles/seasons.css`, opt-in, 2026-12-22)

Four seasons by the visitor's own date: Christmas 1–26 Dec, New Year 27 Dec–6 Jan, Easter Good Friday–Easter Monday
(computed per year), Halloween 24–31 Oct. Promoted from the landing page when the blog, the tools site and the login
page asked for the same.

- **Decided in the browser, never on the server.** `seasonBootScript()` goes inline in `<head>` and sets
  `html[data-season]`; a page cache keeps one page for days, so a season rendered on the server would outlive its
  dates. The script carries the windows of last, this and next year. Under a strict CSP it needs its hash.
  Preview: `?season=weihnachten|jahreswechsel|ostern|halloween`, `?season=aus` for none.
- **Markup strings, CSS keyed to the attribute.** `seasonSceneMarkup({ local, sky })` (32 particles with a depth;
  fixed under every section, or `local` inside a host with its own ground), `seasonHatMarkup()` (in the logo link,
  which gets `tds-season-hat-host`; placed with `--tds-season-hat-x/-y/-size`), `seasonEdgeMarkup()` (a dark
  footer's top edge; host `tds-season-edge-host`), `seasonGreetingMarkup(lang)` (words as generated content from data
  attributes, so the served HTML carries no season; `--tds-season-greeting-size/-color`, the host owns the contrast),
  `seasonWishMarkup(lang)` (beside the logo, read on from it: „wünscht Ihnen frohe Weihnachten“; `aria-hidden`;
  `--tds-season-wish-size/-color`, the host places it and hides it where the bar is tight).
  Everything but the greeting is `aria-hidden` and takes no pointer; without a season nothing shows.
- **Motion only where welcome:** every animation sits under `prefers-reduced-motion: no-preference` and
  `:not([data-a11y-motion])`; loop times are `--tds-season-*` tokens. `seasons.test.ts` pins both.
- **`mountSeasonEggs()`** listens for the season's word (`schnee`/`snow`, `prost`/`cheers`, `hase`/`bunny`,
  `buh`/`boo`) outside form fields and sets `html[data-season-flurry]` for 6 s; a site's own figures join the hop
  with `tds-season-hops`. Not on pages with a sign-in or payment form.
- **More eggs** (2026-12-22, asked for: more of them in more places), mounted by `mountSeasonEggs()`: the tab's
  title carries the season's mark (🎄 🥂 🐣 🎃) while the visitor is in another tab (`away.ts`); reaching the very
  bottom of a scrolling page sets `html[data-season-end]` for 5 s, once, and the footer's edge plays its trick on its
  own (`end.ts`, `end.css`); in the New Year season a page open at 1 January 00:00 local time, or opened in the first
  15 minutes, starts the flurry for 12 s (`midnight.ts`). Selected text takes the season's colours at 4.5:1 or more
  (`selection.css`, CSS only).
- **Hidden figures** (2026-12-22, asked for: figures hidden everywhere, different per site): `mountSeasonFinds({ site,
  spots })` puts a figure into every `[data-season-find="<id>"]` whose id is in the site's `spots` list, peeking over
  the edge `data-season-find-edge` names (`tl|tr|bl|br`). Hosts are never links or buttons (a button in a link is
  invalid), and that edge, inside and out, has no text near it. `FIND_FIGURES` gives each site two of the season's six, none shared.
  Found ones stay found for the tab session; all `spots` found plays the flurry twice as long. Calm: no wiggle, a find
  disappears at once.
- **Text stays in front** (asked for, 2026-12-22): no particle, hat, edge or burst ever covers a line, a link or a
  field. The fixed scene lies under every section; a `local` scene comes **first** in its host, before every piece
  of content (a carousel, a card), which must follow it in the markup. The edge host is a stacking context
  (`isolation: isolate`) with the edge at `z-index: -1`, behind the footer's text; a wordmark set in type adds
  `tds-season-hat-host--text` and its hat goes behind the letters (on a picture logo it stays on top).
  `seasons.test.ts` pins it.
- **`mountSeasonPress()`** (2026-12-22, asked for: themed animations on a press): in a season, a click on a
  `button`, `[role="button"]` or `.btn` (pointer or keyboard) sends ten of the season's particles out of it for
  `--tds-season-burst`, on the button's own face behind its label and clipped to its shape; never under reduced motion or the motion switch,
  never on a disabled control, nothing at all for an `<input>` button. A site names its own button classes with
  `mountSeasonPress({ also: ".hero-cta" })`. Safe on a sign-in page (it reads no keys).
- **The reindeer gallops** (asked for: it should run): jointed legs swing from the hip, front pair against back pair,
  the far legs a sixth of a stride behind; the body bounds, the head nods, the sleigh rocks
  (`--tds-season-gallop`).

## The phone app shell (`./app` + `styles/app-shell.css`, opt-in)

- **`.tds-tabbar` publishes `--tds-tabbar-lane`**; every bottom-fixed element adds it (`prefs.test.ts`), and the cookie
  notice rides on the bar.
- **Sheets** are modal `<dialog class="tds-sheet">` with the counted scroll lock. Pointer capture starts only after a few
  pixels of drag, or the close button in the grab area stops receiving clicks. Sheets swipe in from their tab's side
  (`data-from`).
- **No top bar on a phone:** below 64rem `.tds-app .tds-app-header` is the page's first line (static, transparent).
- A tab or the language switch hands the next page's slide direction via `sessionStorage["tds-nav-dir"]` to
  `pageDirectionScript`; the theme segmented control swipes (`swipeTransition`).
- **Tab pages instead of sheets** (`mountTabPages(bar)`, `src/app/tabPages.ts`): a tab with `data-tab-page` opens a
  full-screen `.tds-tabpage` above content and below the bar, sliding in from its side; a horizontal swipe moves to the
  neighbouring tab (a link tab navigates); Back closes (one pushed entry, replaced while switching). The rest of the body
  is `inert`, **not the bar**; never a modal `<dialog>` (the bar would die). An in-page `#` link closes the page by
  rewriting the entry.
- `mountLiveFilter` is the Discover pattern (present while empty, search while typing, diacritics folded).
- Classes: `.tds-linkgroup` (joined button row), `.tds-segmented--icons`, `.tds-tile`, `.tds-searchfield`.
- Sitemap helpers: `renderSectionedSitemapIndex`, `newestDay`.

## PWA (`./pwa`)

Pages are network-first; only `/_astro/` is cache-first (a cache-first page would hide a broken deploy). Serve `/sw.js`
and `/manifest.webmanifest` from **prerendered** endpoints so the worker version changes per build.

## Theme hover preview (`src/theme/toggle.ts`)

The toggle clones `<body>`'s children into `.tds-theme-preview__page[data-theme=<target>]` for one hover.

- Running CSS transitions are not pinned (the copy renders their end state); running time-based finite animations are pinned at
  their last keyframe; endless and scroll-driven (`animation-timeline`) ones at their current value.
- While open, a MutationObserver mirrors attribute changes from the page onto the copy (`data-revealed`,
  `data-scrolled` …): the toggle sits in fixed chrome, so the page can scroll under a parked pointer.
- A dark rule written as `:root[data-theme="dark"] X` never reaches a dark copy, and keeps applying inside a
  light copy on a dark page. Write it as
  `:is(:root, .tds-theme-preview__page)[data-theme="dark"] X:not(:where([data-theme="dark"] [data-theme="light"] *))`
  (same specificity as the `:root` form; the nearest `data-theme` wins).

## Quality-of-life motion (0.65, `primitives.css`)

Zero-specificity (`:where`) defaults that answer the visitor's own action, on every site and panel, all inside
`prefers-reduced-motion: no-preference`:

- **Press:** non-`.btn` buttons, `[role=button|tab]`, `summary`, `.tds-tile`, `.tds-dropdown__item` dip to `scale: 0.97`
  while held. The independent `scale` property composes with a control's own `transform`; `data-press="off"` opts out.
- **Every `<details>`** grows open like `.tds-disclosure`; `data-snap` opts out (menus with positioned content).
- **Links** ease colour and underline colour.
- **Arrival:** a `:target` heading (or `[data-target-flash]`) flashes an accent tint once (`tds-target-flash`).

## Microinteractions (0.66, `primitives.css` + `./motion/dom`)

Same contract as the 0.65 batch (zero specificity, reduced motion off, nothing hidden, only after an action):

- **Focus:** `:focus-visible` rings settle in from a wider offset (`tds-focus-in`, a single `from` keyframe, so each
  control keeps its own ring). A component that declares its own `animation` wins and simply skips it.
- **Fields** ease border and background colour; **checkboxes/radios** dip to `scale: 0.9` while pressed.
- **Confirm:** `data-copied` / `data-done` pulse a control once in the success ink (`tds-confirm`). Set them with
  `flagConfirmed(el, "copied" | "done")` from `./motion/dom` (restarts on repeat, returns a clear function).
- **`countUp(el)`** (`./motion/dom`): counts the first number in an element's text up from 0 when it scrolls in. The
  SSR text keeps the final value; under reduced motion or when already on screen nothing changes. Not for years.
  Tests: `microinteractions.test.ts`.
