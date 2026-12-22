// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  SPLASH_FADE_MS,
  SPLASH_MAX_MS,
  SPLASH_MIN_MS,
  SPLASH_REMEMBER_DAYS,
  SPLASH_SESSION_KEY,
  splashScript,
} from "../astro";
import { CONSENT_VERSION } from "../consent/categories";
import { CONSENT_EVENT, CONSENT_KEY } from "../consent/store";

const root = () => document.documentElement;
const layer = () => document.getElementById("tds-splash");
const DAY = 864e5;

function run({ reduce = false } = {}) {
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: reduce && q.includes("reduce") }));
  // eslint-disable-next-line no-new-func
  new Function(splashScript)();
}

/** A new tab: the session is gone, the browser's localStorage stays. */
function newTab() {
  sessionStorage.clear();
  layer()?.remove();
}

function consent(functional: boolean) {
  localStorage.setItem(
    CONSENT_KEY,
    JSON.stringify({
      v: CONSENT_VERSION,
      ts: "2026-12-07T10:00:00.000Z",
      lang: "de",
      choices: { necessary: true, functional, analytics: false, marketing: false },
    }),
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  sessionStorage.clear();
  localStorage.clear();
  layer()?.remove();
  root().classList.remove("tds-splash-lock");
  for (const a of ["data-no-splash", "data-a11y-motion"]) root().removeAttribute(a);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("splashScript (2026-12-02)", () => {
  it("covers the first load with the wordmark and the three-segment bar, on top of the page", () => {
    run();
    expect(layer()?.parentElement).toBe(root());
    expect(layer()?.getAttribute("aria-hidden")).toBe("true");
    expect(layer()?.textContent).toBe("Tracht Digital Solutions");
    expect(layer()?.querySelectorAll("b > span")).toHaveLength(3);
    expect(layer()?.querySelectorAll("i > i")).toHaveLength(3);
    expect(layer()?.querySelector("img")).toBeNull();
    expect(sessionStorage.getItem(SPLASH_SESSION_KEY)).toBe("1");
  });

  it("wears the season on the navy pane, under the words, and only in a season", () => {
    const css = splashScript;
    for (const season of ["christmas", "newyear", "easter", "halloween"]) {
      expect(css, season).toContain(`html[data-season=${season}] #tds-splash>u::before{background-image:`);
      expect(css, season).toContain(`@keyframes tds-splash-${season}`);
    }
    // On the pane the curtain lifts, never over the words, and off without a season.
    expect(css).toContain("#tds-splash>u::before{content:");
    expect(css).toMatch(/#tds-splash>u::before\{[^}]*display:none/);
    expect(css).toContain("html[data-season] #tds-splash>u::before{display:block}");
    // No greeting on the splash: the wish stands by the logo only.
    expect(css).not.toMatch(/data-christmas|Weihnachten|Christmas/);
  });

  it("does not come back on a reload in the same tab", () => {
    run();
    layer()?.remove();
    run();
    expect(layer()).toBeNull();
  });

  it("without Komfort consent remembers nothing beyond the tab session", () => {
    consent(false);
    run();
    expect(localStorage.getItem(SPLASH_SESSION_KEY)).toBeNull();
    newTab();
    run();
    expect(layer()).not.toBeNull();
  });

  it(`with Komfort consent stays away in new tabs for ${SPLASH_REMEMBER_DAYS} days`, () => {
    consent(true);
    run();
    expect(Number(localStorage.getItem(SPLASH_SESSION_KEY))).toBe(Date.now());
    newTab();
    vi.setSystemTime(Date.now() + (SPLASH_REMEMBER_DAYS - 1) * DAY);
    run();
    expect(layer()).toBeNull();
    newTab();
    vi.setSystemTime(Date.now() + 2 * DAY);
    run();
    expect(layer()).not.toBeNull();
  });

  it("starts remembering when consent arrives after the splash was shown in the tab", () => {
    run();
    layer()?.remove();
    consent(true);
    run();
    expect(layer()).toBeNull();
    expect(localStorage.getItem(SPLASH_SESSION_KEY)).not.toBeNull();
    newTab();
    run();
    expect(layer()).toBeNull();
  });

  it("remembers at once when Komfort is granted on the page that showed it", () => {
    run();
    consent(true);
    window.dispatchEvent(
      new CustomEvent(CONSENT_EVENT, { detail: JSON.parse(localStorage.getItem(CONSENT_KEY) ?? "null") }),
    );
    expect(localStorage.getItem(SPLASH_SESSION_KEY)).not.toBeNull();
    newTab();
    run();
    expect(layer()).toBeNull();
  });

  it("deletes the remembered time once Komfort consent is withdrawn", () => {
    consent(true);
    run();
    newTab();
    consent(false);
    run();
    expect(localStorage.getItem(SPLASH_SESSION_KEY)).toBeNull();
    expect(layer()).not.toBeNull();
  });

  it("stays away under reduced motion, the site's motion switch and data-no-splash", () => {
    run({ reduce: true });
    expect(layer()).toBeNull();
    for (const attr of ["data-a11y-motion", "data-no-splash"]) {
      sessionStorage.clear();
      root().setAttribute(attr, "");
      run();
      expect(layer(), attr).toBeNull();
      root().removeAttribute(attr);
    }
  });

  it("stays at least the minimum, leaves by the maximum and removes itself after the curtain", async () => {
    run();
    // jsdom has finished parsing: fonts and images count as ready at once.
    await vi.advanceTimersByTimeAsync(SPLASH_MIN_MS - 1);
    expect(layer()?.classList.contains("is-out")).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(layer()?.classList.contains("is-out")).toBe(true);
    expect(root().classList.contains("tds-splash-lock")).toBe(false);
    await vi.advanceTimersByTimeAsync(SPLASH_FADE_MS);
    expect(layer()).toBeNull();
    expect(SPLASH_MAX_MS).toBeGreaterThan(SPLASH_MIN_MS);
  });
});
