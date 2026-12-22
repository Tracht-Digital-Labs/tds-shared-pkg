/**
 * The hidden figures (2026-12-22, asked for: figures hidden everywhere, so a
 * visitor wants to search the site). A site marks its hiding places with
 * `data-season-find="<id>"` (and `data-season-find-edge="tl|tr|bl|br"`,
 * default `tr`) on an element that is not itself a link or a button; in a
 * season the script puts one of the site's two figures there
 * ({@link FIND_FIGURES}), peeking over that edge. A click finds it: it hops
 * away and stays found for the tab session (no consent needed, nothing
 * leaves the browser). When every place of the site is found, the flurry
 * plays twice as long as the magic word's. No words are shown; the button
 * has an accessible name only. Rendered by the script alone, so a cached page
 * stays the same for everyone.
 */
import { translations } from "../i18n";
import { isSeason } from "./calendar";
import { FLURRY_MS } from "./eggs";
import { FIGURES, FIND_FIGURES, type FindSite } from "./figures";

export { FIGURES, FIND_FIGURES, FIND_SITES, type FindSite } from "./figures";

export const FINDS_KEY = "tds-season-finds";
/** How long the hop takes before the figure is gone (`--tds-season-tip`). */
export const FOUND_MS = 700;
const EDGES = ["tl", "tr", "bl", "br"];

export interface SeasonFindsOptions {
  site: FindSite;
  /** Every hiding place of the site, on all its pages: the ids, in a fixed order. */
  spots: readonly string[];
  root?: HTMLElement;
}

const storageKey = (site: FindSite, season: string) => `${FINDS_KEY}:${site}:${season}`;

function readFound(key: string): Set<string> {
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(key) ?? "[]");
    return new Set(Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : []);
  } catch {
    return new Set();
  }
}

function writeFound(key: string, found: Set<string>): void {
  try {
    sessionStorage.setItem(key, JSON.stringify([...found]));
  } catch {
    // Storage off: the find still counts for this page view.
  }
}

/** The figure for the place at `index`: the site's two take turns. */
export function findFigure(site: FindSite, season: keyof typeof FIGURES, index: number): string {
  const name = FIND_FIGURES[site][season][index % 2]!;
  return FIGURES[season][name]!;
}

/** Puts the season's figures into the page's hiding places. Returns the cleanup. */
export function mountSeasonFinds({ site, spots, root = document.documentElement }: SeasonFindsOptions): () => void {
  const season = root.dataset.season;
  if (!isSeason(season)) return () => {};
  const doc = root.ownerDocument;
  const key = storageKey(site, season);
  const found = readFound(key);
  const label = translations[root.lang.startsWith("en") ? "en" : "de"].season.find;
  const added: HTMLButtonElement[] = [];
  const timers: number[] = [];

  const celebrate = () => {
    root.setAttribute("data-season-flurry", "");
    timers.push(window.setTimeout(() => root.removeAttribute("data-season-flurry"), FLURRY_MS * 2));
  };

  for (const host of doc.querySelectorAll<HTMLElement>("[data-season-find]")) {
    const id = host.dataset.seasonFind ?? "";
    const index = spots.indexOf(id);
    if (index < 0 || found.has(id)) continue;
    const edge = host.dataset.seasonFindEdge ?? "tr";
    const button = doc.createElement("button");
    button.type = "button";
    button.className = "tds-season-find";
    button.dataset.edge = EDGES.includes(edge) ? edge : "tr";
    button.setAttribute("aria-label", label);
    button.innerHTML = findFigure(site, season, index);
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      found.add(id);
      writeFound(key, found);
      button.setAttribute("data-found", "");
      button.disabled = true;
      timers.push(window.setTimeout(() => button.remove(), FOUND_MS));
      if (spots.every((spot) => found.has(spot))) celebrate();
    });
    host.append(button);
    added.push(button);
  }

  return () => {
    for (const button of added) button.remove();
    for (const timer of timers) clearTimeout(timer);
  };
}
