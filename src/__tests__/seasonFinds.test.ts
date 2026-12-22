// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FIGURES, FIND_FIGURES, FIND_SITES, FINDS_KEY, FOUND_MS, SEASONS, mountSeasonFinds } from "../seasons";

const root = document.documentElement;
const page = (spots: string[]) => {
  document.body.innerHTML = spots.map((id) => `<div data-season-find="${id}"><p>Text</p></div>`).join("");
};
/** A figure as the browser writes it back. */
const parsed = (markup: string) => Object.assign(document.createElement("div"), { innerHTML: markup }).innerHTML;
const figures = () => [...document.querySelectorAll<HTMLButtonElement>(".tds-season-find")];

describe("hidden figures", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    sessionStorage.clear();
    root.lang = "de";
    root.dataset.season = "easter";
  });
  afterEach(() => {
    vi.useRealTimers();
    delete root.dataset.season;
    root.removeAttribute("data-season-flurry");
    document.body.innerHTML = "";
  });

  it("gives every site two figures of its own per season, none shared between sites", () => {
    for (const season of SEASONS) {
      const names = FIND_SITES.flatMap((site) => FIND_FIGURES[site][season]);
      expect(new Set(names).size).toBe(names.length);
      for (const name of names) expect(FIGURES[season][name]).toMatch(/^<svg [^>]*aria-hidden="true"/);
    }
  });

  it("hides nothing outside a season", () => {
    delete root.dataset.season;
    page(["a"]);
    mountSeasonFinds({ site: "landing", spots: ["a"] });
    expect(figures()).toHaveLength(0);
  });

  it("puts a named button into each known place, and the site's two figures take turns", () => {
    page(["a", "b", "unknown"]);
    mountSeasonFinds({ site: "blog", spots: ["a", "b"] });
    const [first, second] = figures();
    expect(figures()).toHaveLength(2);
    expect(first!.getAttribute("aria-label")).toBe("Versteckte Figur");
    expect(first!.innerHTML).toBe(parsed(FIGURES.easter[FIND_FIGURES.blog.easter[0]]!));
    expect(second!.innerHTML).toBe(parsed(FIGURES.easter[FIND_FIGURES.blog.easter[1]]!));
    expect(first!.textContent).toBe("");
  });

  it("keeps a find for the tab session, per site and season, so it stays found on the next page", () => {
    page(["a", "b"]);
    mountSeasonFinds({ site: "tools", spots: ["a", "b"] });
    figures()[0]!.click();
    vi.advanceTimersByTime(FOUND_MS);
    expect(figures()).toHaveLength(1);
    expect(JSON.parse(sessionStorage.getItem(`${FINDS_KEY}:tools:easter`)!)).toEqual(["a"]);
    page(["a", "b"]);
    mountSeasonFinds({ site: "tools", spots: ["a", "b"] });
    expect(figures()).toHaveLength(1);
  });

  it("plays the flurry once every place of the site is found, across pages", () => {
    sessionStorage.setItem(`${FINDS_KEY}:landing:easter`, JSON.stringify(["elsewhere"]));
    page(["here"]);
    mountSeasonFinds({ site: "landing", spots: ["elsewhere", "here"] });
    figures()[0]!.click();
    expect(root.hasAttribute("data-season-flurry")).toBe(true);
  });

  it("peeks over an edge, never sits in the host's text, and never ships invisible", () => {
    const css = readFileSync("styles/seasons/finds.css", "utf8");
    expect(css).toMatch(/\[data-edge="tr"\] \{ top: -1\.1rem/);
    expect(css).toMatch(/:where\(html\[data-season\] \[data-season-find\]\)/);
    expect(css).not.toMatch(/opacity:\s*0[;\s]/);
    expect(readFileSync("styles/seasons.css", "utf8")).toContain('@import "./seasons/finds.css";');
  });
});
