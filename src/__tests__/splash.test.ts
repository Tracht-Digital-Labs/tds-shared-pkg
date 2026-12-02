// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SPLASH_FADE_MS, SPLASH_MAX_MS, SPLASH_MIN_MS, SPLASH_SESSION_KEY, splashScript } from "../astro";

const root = () => document.documentElement;
const layer = () => document.getElementById("tds-splash");

function run({ reduce = false } = {}) {
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: reduce && q.includes("reduce") }));
  // eslint-disable-next-line no-new-func
  new Function(splashScript)();
}

beforeEach(() => {
  vi.useFakeTimers();
  sessionStorage.clear();
  layer()?.remove();
  root().classList.remove("tds-splash-lock");
  for (const a of ["data-no-splash", "data-a11y-motion"]) root().removeAttribute(a);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("splashScript (2026-12-02)", () => {
  it("covers the first load of a tab session with the wordmark, on top of the page", () => {
    run();
    expect(layer()?.parentElement).toBe(root());
    expect(layer()?.getAttribute("aria-hidden")).toBe("true");
    expect(layer()?.textContent).toBe("Tracht Digital Solutions");
    expect(layer()?.querySelector("img")).toBeNull();
    expect(sessionStorage.getItem(SPLASH_SESSION_KEY)).toBe("1");
  });

  it("shows once per tab session, also when the first load is a reload", () => {
    run();
    layer()?.remove();
    run();
    expect(layer()).toBeNull();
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

  it("stays at least the minimum, leaves by the maximum and removes itself", async () => {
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
