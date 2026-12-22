/**
 * Seasonal themes for the public sites (Christmas, New Year, Easter,
 * Halloween): the date logic and boot script, the decoration as markup
 * strings, the magic word and the press burst. Pair with `styles/seasons.css`. No side
 * effects on import; `mountSeasonEggs()` and `mountSeasonPress()` are the only listeners.
 */
export * from "./calendar";
export * from "./markup";
export { SEASON_WORDS, FLURRY_MS, endsWithSeasonWord, seasonConsoleNote, mountSeasonEggs } from "./eggs";
export { PRESS_SELECTOR, PRESS_PARTICLES, seasonPressBurst, mountSeasonPress } from "./press";
