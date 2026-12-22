/**
 * New Year's midnight (2026-12-22, asked for: more eggs in more places): a
 * page open when the visitor's clock turns to 1 January starts the flurry on
 * its own, twice as long as the magic word's. A page opened in the first
 * {@link MIDNIGHT_GRACE_MS} of the year starts it at once. Only in the New
 * Year season, and only by the visitor's own clock.
 */
import type { Season } from "./calendar";

/** How long after midnight a fresh page still celebrates. */
export const MIDNIGHT_GRACE_MS = 15 * 60_000;
/** Never wait on a timer longer than a day. */
const DAY_MS = 24 * 60 * 60_000;

/**
 * Milliseconds until the next 1 January, 00:00 local time; 0 within the grace
 * after it; null when it is more than a day away.
 */
export function msToMidnight(now: Date): number | null {
  const year = now.getMonth() === 0 && now.getDate() === 1 ? now.getFullYear() : now.getFullYear() + 1;
  const midnight = new Date(year, 0, 1, 0, 0, 0, 0).getTime();
  const left = midnight - now.getTime();
  if (left <= 0) return -left <= MIDNIGHT_GRACE_MS ? 0 : null;
  return left <= DAY_MS ? left : null;
}

/** Calls `celebrate` at midnight in the New Year season. Returns the cleanup. */
export function mountSeasonMidnight(season: Season, celebrate: () => void, now: Date = new Date()): () => void {
  if (season !== "newyear") return () => {};
  const wait = msToMidnight(now);
  if (wait === null) return () => {};
  const timer = window.setTimeout(celebrate, wait);
  return () => clearTimeout(timer);
}
