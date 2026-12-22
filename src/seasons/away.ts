/**
 * The browser tab (2026-12-22, asked for: more eggs in more places): while
 * the visitor is in another tab, the page's title carries the season's mark;
 * back on the page, the title is its own again. Only the browser's copy of
 * the title changes, never the served HTML.
 */
import type { Season } from "./calendar";

export const AWAY_MARK: Readonly<Record<Season, string>> = {
  christmas: "🎄",
  newyear: "🥂",
  easter: "🐣",
  halloween: "🎃",
};

/** Marks the title while the tab is hidden. Returns the cleanup. */
export function mountSeasonAway(season: Season, doc: Document = document): () => void {
  let own: string | null = null;
  const onChange = () => {
    if (doc.visibilityState === "hidden") {
      if (own !== null) return;
      own = doc.title;
      doc.title = `${AWAY_MARK[season]} ${own}`;
    } else if (own !== null) {
      doc.title = own;
      own = null;
    }
  };
  doc.addEventListener("visibilitychange", onChange);
  return () => {
    doc.removeEventListener("visibilitychange", onChange);
    if (own !== null) doc.title = own;
  };
}
