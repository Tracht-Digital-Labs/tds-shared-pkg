// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { translations } from "../i18n";
import {
  AWAY_MARK,
  SEASONS,
  SEASON_WORDS,
  easterSunday,
  endsWithSeasonWord,
  isSeason,
  PRESS_PARTICLES,
  mountSeasonAway,
  mountSeasonEggs,
  mountSeasonEnd,
  mountSeasonMidnight,
  mountSeasonPress,
  msToMidnight,
  seasonBootScript,
  seasonConsoleNote,
  seasonEdgeMarkup,
  seasonGreetingMarkup,
  seasonHatMarkup,
  seasonOn,
  seasonPressBurst,
  seasonSceneMarkup,
  seasonWishMarkup,
  seasonWindows,
} from "../seasons";
import { readStylesheet } from "./stylesheet";

const stripComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const css = stripComments(readStylesheet("seasons.css"));

describe("Easter", () => {
  it("falls on the dates the calendar gives", () => {
    expect(easterSunday(2025)).toEqual({ month: 4, day: 20 });
    expect(easterSunday(2026)).toEqual({ month: 4, day: 5 });
    expect(easterSunday(2027)).toEqual({ month: 3, day: 28 });
    expect(easterSunday(2038)).toEqual({ month: 4, day: 25 });
  });

  it("runs from Good Friday to Easter Monday, across a month's end", () => {
    const easter = seasonWindows(2027).find((w) => w.season === "easter")!;
    expect([easter.from, easter.to]).toEqual(["2027-03-26", "2027-03-29"]);
  });
});

describe("the season on a day", () => {
  const windows = [2026, 2027].flatMap(seasonWindows);

  it("starts and ends on the windows' first and last days", () => {
    expect(seasonOn("2026-11-30", windows)).toBeNull();
    expect(seasonOn("2026-12-01", windows)).toBe("christmas");
    expect(seasonOn("2026-12-26", windows)).toBe("christmas");
    expect(seasonOn("2026-12-27", windows)).toBe("newyear");
    expect(seasonOn("2027-01-06", windows)).toBe("newyear");
    expect(seasonOn("2027-01-07", windows)).toBeNull();
    expect(seasonOn("2026-10-24", windows)).toBe("halloween");
    expect(seasonOn("2026-11-01", windows)).toBeNull();
    expect(seasonOn("2026-04-03", windows)).toBe("easter");
    expect(seasonOn("2026-04-07", windows)).toBeNull();
  });

  it("never overlaps two seasons", () => {
    for (const year of [2025, 2026, 2027, 2028]) {
      const sorted = seasonWindows(year).sort((a, b) => a.from.localeCompare(b.from));
      for (let i = 1; i < sorted.length; i++) expect(sorted[i]!.from > sorted[i - 1]!.to).toBe(true);
    }
  });
});

describe("the boot script", () => {
  /** Runs the inline script against a fake clock and address; returns `data-season`. */
  const run = (today: string, search = "") => {
    const attributes: Record<string, string> = {};
    const RealDate = Date;
    const [y, m, d] = today.split("-").map(Number) as [number, number, number];
    class FakeDate extends RealDate {
      constructor() {
        super(y, m - 1, d, 12);
      }
    }
    new Function("document", "location", "Date", seasonBootScript(new RealDate(y, m - 1, d)))(
      { documentElement: { setAttribute: (k: string, v: string) => (attributes[k] = v) } },
      { search },
      FakeDate,
    );
    return attributes["data-season"] ?? null;
  };

  it("sets the season of the visitor's day", () => {
    expect(run("2026-12-22")).toBe("christmas");
    expect(run("2027-01-02")).toBe("newyear");
    expect(run("2026-10-31")).toBe("halloween");
    expect(run("2026-07-01")).toBeNull();
  });

  it("shows any theme for a preview, and none for ?season=aus", () => {
    expect(run("2026-07-01", "?season=ostern")).toBe("easter");
    expect(run("2026-07-01", "?season=Halloween")).toBe("halloween");
    expect(run("2026-12-22", "?season=aus")).toBeNull();
    expect(run("2026-12-22", "?season=nonsense")).toBe("christmas");
  });
});

describe("the copy", () => {
  it("has a short greeting and a note for every season in both languages, in the Sie form", () => {
    for (const lang of ["de", "en"] as const) {
      for (const season of SEASONS) {
        const greeting = translations[lang].season.greeting[season];
        expect(greeting.length, `${lang} ${season}`).toBeLessThanOrEqual(48);
        expect(greeting).not.toMatch(/\b(du|dir|dein|euch)\b/i);
        expect(seasonConsoleNote(lang, season)).not.toMatch(/\b(du|dir|dein|euch)\b/i);
        // The wish reads on from the logo: "Tracht Digital Solutions wünscht Ihnen …".
        const wish = translations[lang].season.wish[season];
        expect(wish).toMatch(lang === "de" ? /^wünscht Ihnen / : /^wishes you /);
        expect(wish.length, `${lang} ${season}`).toBeLessThanOrEqual(48);
      }
    }
  });

  it("names in each note the word of the page's language", () => {
    for (const season of SEASONS) {
      const [de, en] = SEASON_WORDS[season];
      expect(seasonConsoleNote("de", season)).toContain(`„${de}“`);
      expect(seasonConsoleNote("en", season)).toContain(`“${en}”`);
    }
  });
});

describe("the magic word", () => {
  afterEach(() => {
    document.documentElement.removeAttribute("data-season");
    document.documentElement.removeAttribute("data-season-flurry");
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  const type = (word: string, target: EventTarget = document.body) => {
    for (const key of word) target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  };

  it("knows the seasons and nothing else", () => {
    expect(isSeason("christmas")).toBe(true);
    expect(isSeason("off")).toBe(false);
    expect(isSeason(undefined)).toBe(false);
  });

  it("matches a season's word only at the end of what was typed", () => {
    expect(endsWithSeasonWord("abcschnee", "christmas")).toBe(true);
    expect(endsWithSeasonWord("SNOW", "christmas")).toBe(true);
    expect(endsWithSeasonWord("schneex", "christmas")).toBe(false);
    expect(endsWithSeasonWord("schnee", "easter")).toBe(false);
  });

  it("listens only in a season", () => {
    const listen = vi.spyOn(window, "addEventListener");
    mountSeasonEggs()();
    expect(listen).not.toHaveBeenCalled();
  });

  it("starts the flurry on the word, never from a form field, and cleans up", () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    document.documentElement.setAttribute("data-season", "christmas");
    document.body.innerHTML = "<input>";
    const stop = mountSeasonEggs();
    type("schnee", document.querySelector("input")!);
    expect(document.documentElement.hasAttribute("data-season-flurry")).toBe(false);
    type("schnee");
    expect(document.documentElement.hasAttribute("data-season-flurry")).toBe(true);
    stop();
    expect(document.documentElement.hasAttribute("data-season-flurry")).toBe(false);
  });
});

describe("the markup", () => {
  it("hides every piece from assistive technology except the greeting", () => {
    for (const markup of [seasonSceneMarkup({ sky: true }), seasonHatMarkup(), seasonEdgeMarkup()]) {
      expect(markup).toMatch(/^<[a-z]+ class="tds-season-[a-z]+[^"]*" aria-hidden="true">/);
    }
  });

  it("draws one hat, one edge and one sky for every season", () => {
    const sky = seasonSceneMarkup({ sky: true });
    for (const season of SEASONS) {
      expect(seasonHatMarkup()).toContain(`tds-season-hat__art--${season}`);
      expect(seasonEdgeMarkup()).toContain(`tds-season-edge__art--${season}`);
      expect(sky).toContain(`tds-season-sky__art--${season}`);
    }
  });

  it("renders the same scene on every call, local or fixed", () => {
    expect(seasonSceneMarkup()).toBe(seasonSceneMarkup());
    expect(seasonSceneMarkup({ local: true })).toContain('class="tds-season-scene tds-season-scene--local"');
    expect(seasonSceneMarkup().match(/tds-season-scene__p/g)).toHaveLength(32);
  });

  it("marks the tab's title while the visitor is away, and gives it back", () => {
    document.title = "Startseite";
    let state: DocumentVisibilityState = "visible";
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => state });
    const cleanup = mountSeasonAway("christmas", document);
    state = "hidden";
    document.dispatchEvent(new Event("visibilitychange"));
    expect(document.title).toBe(`${AWAY_MARK.christmas} Startseite`);
    state = "visible";
    document.dispatchEvent(new Event("visibilitychange"));
    expect(document.title).toBe("Startseite");
    cleanup();
  });

  it("plays the footer's trick once at the page's end, never on a page that does not scroll", async () => {
    const root = document.documentElement;
    Object.defineProperty(root, "scrollHeight", { configurable: true, value: 3000 });
    Object.defineProperty(window, "innerHeight", { configurable: true, value: 800 });
    const cleanup = mountSeasonEnd(root);
    Object.defineProperty(window, "scrollY", { configurable: true, value: 1000 });
    window.dispatchEvent(new Event("scroll"));
    await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
    expect(root.hasAttribute("data-season-end")).toBe(false);
    Object.defineProperty(window, "scrollY", { configurable: true, value: 2200 });
    window.dispatchEvent(new Event("scroll"));
    await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
    expect(root.hasAttribute("data-season-end")).toBe(true);
    cleanup();
    expect(root.hasAttribute("data-season-end")).toBe(false);
    // A short page: the bottom is always "reached", so nothing plays.
    Object.defineProperty(root, "scrollHeight", { configurable: true, value: 800 });
    const short = mountSeasonEnd(root);
    window.dispatchEvent(new Event("scroll"));
    await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
    expect(root.hasAttribute("data-season-end")).toBe(false);
    short();
  });

  it("waits for New Year's midnight by the visitor's clock, only when it is near", () => {
    expect(msToMidnight(new Date(2026, 11, 31, 23, 59, 0))).toBe(60_000);
    expect(msToMidnight(new Date(2027, 0, 1, 0, 5, 0))).toBe(0);
    expect(msToMidnight(new Date(2027, 0, 1, 0, 30, 0))).toBeNull();
    expect(msToMidnight(new Date(2026, 11, 28, 12, 0, 0))).toBeNull();
    // Only in the New Year season.
    let calls = 0;
    mountSeasonMidnight("christmas", () => calls++, new Date(2027, 0, 1, 0, 1, 0))();
    expect(calls).toBe(0);
  });

  it("colours selected text in each season, and the page's end plays only by its attribute", () => {
    const css = readStylesheet("seasons/selection.css");
    for (const season of SEASONS) expect(css).toContain(`html[data-season="${season}"] ::selection`);
    const end = readStylesheet("seasons/end.css");
    expect(end).toMatch(/html\[data-season-end\]:not\(\[data-a11y-motion\]\)/);
  });

  it("keeps the wish beside the logo in attributes, hidden from assistive technology", () => {
    const host = document.createElement("div");
    host.innerHTML = seasonWishMarkup("de");
    const wish = host.firstElementChild!;
    expect(host.textContent).toBe("");
    expect(wish.getAttribute("aria-hidden")).toBe("true");
    for (const season of SEASONS) {
      expect(wish.getAttribute(`data-${season}`)).toBe(translations.de.season.wish[season]);
    }
  });

  it("keeps the greeting's words out of the text, in attributes only", () => {
    const markup = seasonGreetingMarkup("de");
    const host = document.createElement("div");
    host.innerHTML = markup;
    expect(host.textContent).toBe("");
    for (const season of SEASONS) {
      expect(host.firstElementChild!.getAttribute(`data-${season}`)).toBe(translations.de.season.greeting[season]);
    }
  });
});

describe("the reindeer", () => {
  const sky = seasonSceneMarkup({ sky: true });

  it("has four jointed legs, two front and two back, a head and a sleigh of its own", () => {
    expect(sky.match(/tds-season-sky__leg--front/g)).toHaveLength(2);
    expect(sky.match(/tds-season-sky__leg--back/g)).toHaveLength(2);
    // Each leg bends at the knee: hip, knee, hoof.
    for (const leg of sky.matchAll(/class="tds-season-sky__leg[^"]*" d="(M[^"]+)"/g)) {
      expect(leg[1]!.match(/-?\d+(\.\d+)?/g)).toHaveLength(6);
    }
    expect(sky).toContain("tds-season-sky__head");
    expect(sky).toContain("tds-season-sky__sleigh");
  });

  it("gallops: the front pair swings against the back pair, the body bounds", () => {
    expect(css).toMatch(/\.tds-season-sky__leg--front\s*\{[^}]*animation:\s*tds-season-gallop-front var\(--tds-season-gallop\)/);
    expect(css).toMatch(/\.tds-season-sky__leg--back\s*\{[^}]*animation:\s*tds-season-gallop-back var\(--tds-season-gallop\)/);
    expect(css).toMatch(/\.tds-season-sky__deer\s*\{[^}]*animation:\s*tds-season-bound/);
    const reach = (name: string) => css.match(new RegExp(`@keyframes ${name}\\s*\\{\\s*0%,\\s*100%\\s*\\{\\s*rotate:\\s*(-?\\d+)deg`))![1]!;
    expect(Math.sign(Number(reach("tds-season-gallop-front")))).toBe(-Math.sign(Number(reach("tds-season-gallop-back"))));
  });
});

describe("the press burst", () => {
  const press = (target: Element, init: MouseEventInit = { detail: 1, clientX: 40, clientY: 30 }) =>
    target.dispatchEvent(new MouseEvent("click", { bubbles: true, ...init }));
  const bursts = () => document.querySelectorAll(".tds-season-press");

  it("spreads its particles around the point, the same on every call", () => {
    const burst = seasonPressBurst(10, 20);
    expect(burst.getAttribute("aria-hidden")).toBe("true");
    expect(burst.style.getPropertyValue("--x")).toBe("10px");
    expect(burst.children).toHaveLength(PRESS_PARTICLES);
    expect(burst.outerHTML).toBe(seasonPressBurst(10, 20).outerHTML);
    const dx = [...burst.children].map((p) => parseFloat((p as HTMLElement).style.getPropertyValue("--dx")));
    expect(dx.some((v) => v > 0) && dx.some((v) => v < 0)).toBe(true);
  });

  it("answers a button press in a season, and nothing else", () => {
    document.body.innerHTML = `<button id="b"><span>Go</span></button><button id="off" disabled></button><p id="t">text</p><input type="submit" id="i">`;
    const stop = mountSeasonPress();
    press(document.getElementById("b")!.firstElementChild!);
    expect(bursts()).toHaveLength(0);
    document.documentElement.setAttribute("data-season", "easter");
    press(document.getElementById("t")!);
    press(document.getElementById("off")!);
    press(document.getElementById("i")!);
    expect(bursts()).toHaveLength(0);
    press(document.getElementById("b")!.firstElementChild!);
    expect(bursts()).toHaveLength(1);
    expect((bursts()[0] as HTMLElement).style.getPropertyValue("--y")).toBe("30px");
    // Inside the button, behind its label: text stays in front.
    expect(document.getElementById("b")!.firstElementChild!.className).toBe("tds-season-press");
    expect(document.getElementById("b")!.classList.contains("tds-season-press-host--anchor")).toBe(true);
    stop();
    press(document.getElementById("b")!);
    expect(bursts()).toHaveLength(1);
  });

  it("leaves a keyboard press from the control's middle and clears itself", () => {
    document.documentElement.setAttribute("data-season", "christmas");
    document.body.innerHTML = `<a class="btn" href="#x">Go</a>`;
    const link = document.querySelector("a")!;
    vi.spyOn(link, "getBoundingClientRect").mockReturnValue({ left: 100, top: 50, width: 80, height: 40 } as DOMRect);
    const stop = mountSeasonPress();
    press(link, { detail: 0 });
    const burst = bursts()[0] as HTMLElement;
    expect(burst.style.getPropertyValue("--x")).toBe("40px");
    expect(burst.style.getPropertyValue("--y")).toBe("20px");
    burst.firstElementChild!.dispatchEvent(new Event("animationend", { bubbles: true }));
    expect(bursts()).toHaveLength(0);
    expect(link.className).toBe("btn");
    stop();
  });

  it("takes a site's own button classes", () => {
    document.documentElement.setAttribute("data-season", "newyear");
    document.body.innerHTML = `<a class="hero-cta" href="#x">Go</a><a class="other" href="#y">No</a>`;
    const stop = mountSeasonPress({ also: ".hero-cta" });
    press(document.querySelector(".other")!);
    expect(bursts()).toHaveLength(0);
    press(document.querySelector(".hero-cta")!);
    expect(bursts()).toHaveLength(1);
    stop();
  });

  it("stays still under the motion switch and reduced motion", () => {
    document.documentElement.setAttribute("data-season", "halloween");
    document.body.innerHTML = `<button>Go</button>`;
    const stop = mountSeasonPress();
    document.documentElement.setAttribute("data-a11y-motion", "");
    press(document.querySelector("button")!);
    document.documentElement.removeAttribute("data-a11y-motion");
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("reduce") }));
    press(document.querySelector("button")!);
    expect(bursts()).toHaveLength(0);
    vi.unstubAllGlobals();
    stop();
  });
});

describe("seasons.css", () => {
  it("keeps text in front: hat, edge and burst lie behind their host's content", () => {
    for (const [host, piece] of [
      ["hat-host--text", "hat-host--text \\.tds-season-hat"],
      ["edge-host", "edge"],
      ["press-host", "press"],
    ]) {
      expect(css).toMatch(new RegExp(`\\.tds-season-${host}\\s*\\{[^}]*isolation:\\s*isolate`));
      expect(css).toMatch(new RegExp(`\\.tds-season-${piece}\\s*\\{[^}]*z-index:\\s*-1`));
    }
    // A burst never leaves its button, so it never covers the lines around it.
    expect(css).toMatch(/\.tds-season-press\s*\{[^}]*overflow:\s*clip/);
  });

  it("shows nothing without a season", () => {
    for (const block of ["scene", "hat", "edge", "greeting", "sky", "wish"]) {
      expect(css).toMatch(new RegExp(`\\.tds-season-${block}\\s*\\{[^}]*display:\\s*none`));
    }
  });

  it("takes every duration and easing from a token", () => {
    for (const decl of css.matchAll(/(?:transition|animation):\s*([^;}]*)[;}]/g)) {
      expect(decl[1], `hard-coded duration: ${decl[1]}`).not.toMatch(/\b\d+(\.\d+)?m?s\b/);
      expect(decl[1], `bare easing keyword: ${decl[1]}`).not.toMatch(/(^|[\s,])ease(-in|-out|-in-out)?(?=[\s,;]|$)/);
    }
  });

  it("moves only where motion is welcome", () => {
    // Every animation sits inside a no-preference block and off the motion switch.
    const outside = css.replace(/@media \(prefers-reduced-motion: no-preference\)\s*\{(?:[^{}]*\{[^}]*\})*[^{}]*\}/g, "");
    expect(outside).not.toMatch(/animation:/);
    for (const block of css.matchAll(/@media \(prefers-reduced-motion: no-preference\)\s*\{((?:[^{}]*\{[^}]*\})*)[^{}]*\}/g)) {
      for (const selector of block[1]!.matchAll(/([^{}]+)\{[^}]*animation/g)) {
        expect(selector[1], selector[1]).toContain(":not([data-a11y-motion])");
      }
    }
  });

  it("never transitions box-shadow and ships nothing at opacity 0 outside a keyframe", () => {
    expect(css).not.toMatch(/transition:[^;]*box-shadow/);
    const outsideKeyframes = css.replace(/@keyframes[^{]*\{(?:[^{}]*\{[^}]*\})*[^{}]*\}/g, "");
    expect(outsideKeyframes).not.toMatch(/opacity:\s*0\s*[;}]/);
  });
});
