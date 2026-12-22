/**
 * The magic word: typing the season's word anywhere on the page (never in a
 * form field) sets `html[data-season-flurry]` for a few seconds; the
 * particles grow and the hat and a site's figures hop
 * (`styles/seasons/flurry.css`). A note in the browser console names the
 * word. Both run only in the browser and only in a season, so a cached page
 * stays the same for everyone.
 */
import { translations, type Language } from "../i18n";
import { isSeason, type Season } from "./calendar";
import { mountSeasonAway } from "./away";
import { mountSeasonEnd } from "./end";
import { mountSeasonMidnight } from "./midnight";

/** The words, German and English on every site; lower case, letters only. */
export const SEASON_WORDS: Readonly<Record<Season, readonly string[]>> = {
  christmas: ["schnee", "snow"],
  newyear: ["prost", "cheers"],
  easter: ["hase", "bunny"],
  halloween: ["buh", "boo"],
};

/** How long the flurry lasts. */
export const FLURRY_MS = 6000;

/** The longest word, so the typed buffer never grows past it. */
const WORD_BUFFER = Math.max(...Object.values(SEASON_WORDS).flat().map((w) => w.length));

/** Whether the last letters typed spell one of the season's words. */
export function endsWithSeasonWord(typed: string, season: Season): boolean {
  const text = typed.toLowerCase();
  return SEASON_WORDS[season].some((word) => text.endsWith(word));
}

/** The console note, naming the word of the page's own language. */
export function seasonConsoleNote(lang: Language, season: Season): string {
  return translations[lang].season.note[season];
}

/**
 * Every egg of the season on the page: the magic word, the tab's title
 * (`away.ts`), the footer's trick at the page's end (`end.ts`) and New
 * Year's midnight (`midnight.ts`); selected text is CSS only
 * (`selection.css`). Does nothing outside a season. Keys typed into a form
 * field, a select or an editable area never count. Returns the cleanup.
 * Pages with a sign-in or payment form should not mount it at all.
 */
export function mountSeasonEggs(root: HTMLElement = document.documentElement): () => void {
  const season = root.dataset.season;
  if (!isSeason(season)) return () => {};
  console.info(seasonConsoleNote(root.lang.startsWith("en") ? "en" : "de", season));
  let typed = "";
  let timer = 0;
  /** The flurry: particles grow, the hat and the figures hop, for `ms`. */
  const flurry = (ms: number) => {
    root.setAttribute("data-season-flurry", "");
    clearTimeout(timer);
    timer = window.setTimeout(() => root.removeAttribute("data-season-flurry"), ms);
  };
  const onKey = (event: KeyboardEvent) => {
    const target = event.target as HTMLElement | null;
    if (target?.closest?.("input, textarea, select, [contenteditable]")) return;
    if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey) return;
    typed = (typed + event.key.toLowerCase()).slice(-WORD_BUFFER);
    if (!endsWithSeasonWord(typed, season)) return;
    typed = "";
    flurry(FLURRY_MS);
  };
  window.addEventListener("keydown", onKey);
  const others = [
    mountSeasonAway(season, root.ownerDocument),
    mountSeasonEnd(root),
    mountSeasonMidnight(season, () => flurry(FLURRY_MS * 2)),
  ];
  return () => {
    for (const cleanup of others) cleanup();
    window.removeEventListener("keydown", onKey);
    clearTimeout(timer);
    root.removeAttribute("data-season-flurry");
  };
}
