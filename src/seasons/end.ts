/**
 * The page's end (2026-12-22, asked for: more eggs in more places): whoever
 * scrolls to the very bottom sees the footer's edge play its trick once on
 * its own: the lights flash, the streamers wave, the chick hatches, the
 * spider drops (`styles/seasons/end.css`). Once per page view, for
 * {@link END_MS}; a page that does not scroll never sets it.
 */

/** How long the trick plays. */
export const END_MS = 5000;
/** Slack at the bottom, for rounding of fractional scroll positions. */
const END_SLACK = 4;

/** Sets `html[data-season-end]` once, when the bottom is reached. Returns the cleanup. */
export function mountSeasonEnd(root: HTMLElement = document.documentElement): () => void {
  let timer = 0;
  let frame = 0;
  const atEnd = () => {
    const scrollable = root.scrollHeight > window.innerHeight + END_SLACK;
    return scrollable && window.scrollY + window.innerHeight >= root.scrollHeight - END_SLACK;
  };
  const onScroll = () => {
    // Measured in the event, written in the next frame.
    const reached = atEnd();
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (!reached) return;
      window.removeEventListener("scroll", onScroll);
      root.setAttribute("data-season-end", "");
      timer = window.setTimeout(() => root.removeAttribute("data-season-end"), END_MS);
    });
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  return () => {
    window.removeEventListener("scroll", onScroll);
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    root.removeAttribute("data-season-end");
  };
}
