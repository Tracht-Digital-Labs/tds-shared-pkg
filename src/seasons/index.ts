/**
 * Seasonal themes for the public sites (Christmas, New Year, Easter,
 * Halloween): the date logic and boot script, the decoration as markup
 * strings, the eggs (magic word, tab title, page end, New Year's midnight) and the press
 * burst. Pair with `styles/seasons.css`. No side effects on import; `mountSeasonEggs()`
 * and `mountSeasonPress()` are the only listeners.
 */
export * from "./calendar";
export * from "./markup";
export { SEASON_WORDS, FLURRY_MS, endsWithSeasonWord, seasonConsoleNote, mountSeasonEggs } from "./eggs";
export { AWAY_MARK, mountSeasonAway } from "./away";
export { END_MS, mountSeasonEnd } from "./end";
export { MIDNIGHT_GRACE_MS, msToMidnight, mountSeasonMidnight } from "./midnight";
export { PRESS_SELECTOR, PRESS_PARTICLES, seasonPressBurst, mountSeasonPress } from "./press";
