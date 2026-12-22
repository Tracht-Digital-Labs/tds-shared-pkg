// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { translations } from "../i18n";
import {
  SEASONS,
  SEASON_WORDS,
  easterSunday,
  endsWithSeasonWord,
  isSeason,
  mountSeasonEggs,
  seasonBootScript,
  seasonConsoleNote,
  seasonEdgeMarkup,
  seasonGreetingMarkup,
  seasonHatMarkup,
  seasonOn,
  seasonSceneMarkup,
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

describe("seasons.css", () => {
  it("shows nothing without a season", () => {
    for (const block of ["scene", "hat", "edge", "greeting", "sky"]) {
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
