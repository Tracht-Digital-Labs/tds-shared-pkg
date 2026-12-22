/**
 * Seasonal themes for the public sites (Christmas, New Year, Easter,
 * Halloween): the date logic and boot script, the decoration as markup
 * strings, and the magic word. Pair with `styles/seasons.css`. No side
 * effects on import; `mountSeasonEggs()` is the only listener.
 */
export * from "./calendar";
export * from "./markup";
export { SEASON_WORDS, FLURRY_MS, endsWithSeasonWord, seasonConsoleNote, mountSeasonEggs } from "./eggs";
