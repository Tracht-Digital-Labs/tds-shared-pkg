/**
 * The hidden figures (2026-12-22, asked for: every site hides its own
 * figures in a season). Six per season, flat colours, 32 × 32; each site
 * takes two of its own, so no two sites share a figure ({@link FIND_FIGURES}).
 */
import type { Season } from "./calendar";

/** The sites that hide figures. Sign-in and payment pages hide none. */
export const FIND_SITES = ["landing", "blog", "tools"] as const;
export type FindSite = (typeof FIND_SITES)[number];

const svg = (body: string) =>
  `<svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true" focusable="false">${body}</svg>`;

/** Every figure, by season and name. */
export const FIGURES: Readonly<Record<Season, Readonly<Record<string, string>>>> = {
  christmas: {
    snowman: svg(
      '<circle cx="16" cy="22" r="8" fill="#fff" stroke="#9fb3d1"/><circle cx="16" cy="11" r="5.5" fill="#fff" stroke="#9fb3d1"/>' +
        '<rect x="11" y="3" width="10" height="3" fill="#1d2a52"/><rect x="13" y="0" width="6" height="4" fill="#1d2a52"/>' +
        '<path d="M16 12l4 1-4 1z" fill="#f08a24"/><circle cx="14" cy="10" r="0.9" fill="#1d2a52"/><circle cx="18" cy="10" r="0.9" fill="#1d2a52"/>',
    ),
    bauble: svg(
      '<path d="M16 1v5" stroke="#c9a227" stroke-width="1.5"/><rect x="13" y="5" width="6" height="4" rx="1" fill="#c9a227"/>' +
        '<circle cx="16" cy="19" r="11" fill="#c8102e"/><path d="M6 17q10 5 20 0" stroke="#fff" stroke-width="2" fill="none"/>',
    ),
    gingerbread: svg(
      '<circle cx="16" cy="8" r="6" fill="#b5651d"/><path d="M8 14h16l4 5-4 1-1 3 3 8h-6l-4-6-4 6H6l3-8-1-3-4-1z" fill="#b5651d"/>' +
        '<path d="M13 7h.1M19 7h.1" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M13 10q3 2 6 0" stroke="#fff" fill="none"/>' +
        '<circle cx="16" cy="17" r="1" fill="#fff"/><circle cx="16" cy="21" r="1" fill="#fff"/>',
    ),
    candycane: svg(
      '<path d="M12 30V11a6 6 0 0 1 12 0v3" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>' +
        '<path d="M12 30V11a6 6 0 0 1 12 0v3" stroke="#c8102e" stroke-width="5" fill="none" stroke-linecap="round" stroke-dasharray="3 3"/>',
    ),
    penguin: svg(
      '<ellipse cx="16" cy="18" rx="9" ry="12" fill="#1d2a52"/><ellipse cx="16" cy="20" rx="6" ry="9" fill="#fff"/>' +
        '<circle cx="13.5" cy="11" r="1" fill="#fff"/><circle cx="18.5" cy="11" r="1" fill="#fff"/><path d="M14 14h4l-2 2z" fill="#f08a24"/>' +
        '<path d="M11 30h4M17 30h4" stroke="#f08a24" stroke-width="2" stroke-linecap="round"/>',
    ),
    star: svg('<path d="M16 2l4.2 8.6 9.4 1.4-6.8 6.6 1.6 9.4L16 23.6 7.6 28l1.6-9.4L2.4 12l9.4-1.4z" fill="#f2c230" stroke="#c9a227"/>'),
  },
  newyear: {
    clover: svg(
      '<circle cx="11" cy="11" r="5.5" fill="#2e9e4f"/><circle cx="21" cy="11" r="5.5" fill="#2e9e4f"/>' +
        '<circle cx="11" cy="21" r="5.5" fill="#2e9e4f"/><circle cx="21" cy="21" r="5.5" fill="#2e9e4f"/><path d="M16 16q4 8 9 14" stroke="#1e7a3a" stroke-width="2" fill="none"/>',
    ),
    pig: svg(
      '<circle cx="16" cy="18" r="11" fill="#f4a6b7"/><path d="M7 10l2-7 5 5zM25 10l-2-7-5 5z" fill="#e57f98"/>' +
        '<ellipse cx="16" cy="21" rx="5" ry="3.5" fill="#e57f98"/><circle cx="14.2" cy="21" r="1" fill="#8a3049"/><circle cx="17.8" cy="21" r="1" fill="#8a3049"/>' +
        '<circle cx="12" cy="14" r="1" fill="#3b1f2a"/><circle cx="20" cy="14" r="1" fill="#3b1f2a"/>',
    ),
    horseshoe: svg(
      '<path d="M8 28V15a8 8 0 0 1 16 0v13" stroke="#8a8f99" stroke-width="5" fill="none" stroke-linecap="round"/>' +
        '<circle cx="8" cy="18" r="1" fill="#3a3f48"/><circle cx="24" cy="18" r="1" fill="#3a3f48"/><circle cx="10" cy="11" r="1" fill="#3a3f48"/><circle cx="22" cy="11" r="1" fill="#3a3f48"/>',
    ),
    partyhat: svg(
      '<path d="M16 2L6 29h20z" fill="#7b4bd6"/><path d="M11 16l9 4M8.6 23l13 5M13.5 9l5 2.5" stroke="#f2c230" stroke-width="2.4"/>' +
        '<circle cx="16" cy="3" r="2.6" fill="#ec5e8f"/>',
    ),
    clock: svg(
      '<circle cx="16" cy="16" r="13" fill="#fff" stroke="#1d2a52" stroke-width="2"/><path d="M16 16V6M16 16l1 0" stroke="#1d2a52" stroke-width="2.2" stroke-linecap="round"/>' +
        '<path d="M16 4.5v2M27.5 16h-2M16 27.5v-2M4.5 16h2" stroke="#1d2a52" stroke-width="1.5"/><circle cx="16" cy="16" r="1.6" fill="#c8102e"/>',
    ),
    sparkler: svg(
      '<path d="M6 30L18 14" stroke="#8a8f99" stroke-width="2" stroke-linecap="round"/>' +
        '<path d="M20 12l-4-6M20 12l6-4M20 12l7 2M20 12l2 8M20 12l-7 0M20 12l1-9" stroke="#f2c230" stroke-width="1.6" stroke-linecap="round"/><circle cx="20" cy="12" r="2.4" fill="#fff4c2"/>',
    ),
  },
  easter: {
    bunny: svg(
      '<ellipse cx="12" cy="7" rx="2.6" ry="7" fill="#f5f0ea" stroke="#c9bfb4"/><ellipse cx="20" cy="7" rx="2.6" ry="7" fill="#f5f0ea" stroke="#c9bfb4"/>' +
        '<circle cx="16" cy="20" r="9" fill="#f5f0ea" stroke="#c9bfb4"/><circle cx="13" cy="18" r="1" fill="#3b2f2a"/><circle cx="19" cy="18" r="1" fill="#3b2f2a"/>' +
        '<path d="M15 21h2l-1 1.2z" fill="#ec8fa8"/>',
    ),
    chick: svg(
      '<circle cx="16" cy="18" r="10" fill="#f7d33c"/><path d="M14 4q2-3 3 1" stroke="#e0a800" fill="none" stroke-width="1.5"/>' +
        '<circle cx="13" cy="15" r="1.1" fill="#3b2f2a"/><circle cx="19" cy="15" r="1.1" fill="#3b2f2a"/><path d="M14.5 18h3l-1.5 2z" fill="#f08a24"/>',
    ),
    egg: svg(
      '<path d="M16 2c6 0 11 9 11 17a11 11 0 0 1-22 0C5 11 10 2 16 2z" fill="#9ad0f5"/>' +
        '<path d="M6 15q5 3 10 0t10 0" stroke="#fff" stroke-width="2" fill="none"/><path d="M5.6 22q5 3 10.4 0t10.4 0" stroke="#ec8fa8" stroke-width="2" fill="none"/>',
    ),
    carrot: svg(
      '<path d="M10 13l13-2-12 19z" fill="#f08a24"/><path d="M19 11l3-9M20 11l7-5M21 12l8 0" stroke="#2e9e4f" stroke-width="2.4" stroke-linecap="round"/>',
    ),
    tulip: svg(
      '<path d="M16 30V16" stroke="#2e9e4f" stroke-width="2"/><path d="M16 24q-7-1-8-7 6 0 8 5z" fill="#2e9e4f"/>' +
        '<path d="M9 5l3.5 4L16 3l3.5 6L23 5v8a7 7 0 0 1-14 0z" fill="#ec5e8f"/>',
    ),
    lamb: svg(
      '<circle cx="11" cy="16" r="6" fill="#fff" stroke="#d6d0c8"/><circle cx="21" cy="16" r="6" fill="#fff" stroke="#d6d0c8"/>' +
        '<circle cx="16" cy="12" r="6" fill="#fff" stroke="#d6d0c8"/><circle cx="16" cy="20" r="6" fill="#fff" stroke="#d6d0c8"/>' +
        '<ellipse cx="25" cy="12" rx="4" ry="3.4" fill="#3b2f2a"/><circle cx="26" cy="11.4" r="0.8" fill="#fff"/><path d="M12 26v4M20 26v4" stroke="#3b2f2a" stroke-width="2"/>',
    ),
  },
  halloween: {
    ghost: svg(
      '<path d="M6 30V14a10 10 0 0 1 20 0v16l-3.4-3-3.3 3-3.3-3-3.3 3-3.4-3z" fill="#f5f5f7" stroke="#c7c3d6"/>' +
        '<ellipse cx="12.5" cy="14" rx="1.6" ry="2.4" fill="#24173a"/><ellipse cx="19.5" cy="14" rx="1.6" ry="2.4" fill="#24173a"/>',
    ),
    bat: svg(
      '<path d="M16 12c-2-4-7-6-14-4 3 2 3 5 2 8 3-2 6-1 7 2 1-3 3-4 5-4s4 1 5 4c1-3 4-4 7-2-1-3-1-6 2-8-7-2-12 0-14 4z" fill="#2a1f3d"/>' +
        '<circle cx="14.6" cy="13.5" r="0.8" fill="#f2c230"/><circle cx="17.4" cy="13.5" r="0.8" fill="#f2c230"/>',
    ),
    cat: svg(
      '<path d="M7 14l1-9 6 5h4l6-5 1 9v6a9 9 0 0 1-18 0z" fill="#1c1626"/>' +
        '<ellipse cx="12.5" cy="17" rx="1.6" ry="2.2" fill="#9bdc4b"/><ellipse cx="19.5" cy="17" rx="1.6" ry="2.2" fill="#9bdc4b"/><path d="M15 21h2l-1 1z" fill="#ec8fa8"/>',
    ),
    spider: svg(
      '<path d="M16 0v10" stroke="#8a8f99"/><circle cx="16" cy="18" r="6" fill="#1c1626"/>' +
        '<path d="M10 16L3 11M10 18H2M10 20l-7 5M22 16l7-5M22 18h8M22 20l7 5" stroke="#1c1626" stroke-width="1.6"/>' +
        '<circle cx="14" cy="17" r="1" fill="#f08a24"/><circle cx="18" cy="17" r="1" fill="#f08a24"/>',
    ),
    candy: svg(
      '<path d="M4 9l6 5-6 4zM28 9l-6 5 6 4z" fill="#f08a24"/><ellipse cx="16" cy="14" rx="7" ry="5.5" fill="#7b4bd6"/>' +
        '<path d="M11 11q5 6 10 0" stroke="#f2c230" stroke-width="1.6" fill="none"/>',
    ),
    witchhat: svg(
      '<path d="M2 26q14-6 28 0-14 4-28 0z" fill="#2a1f3d"/><path d="M9 24l5-15 9-7-3 9 3 12z" fill="#2a1f3d"/>' +
        '<path d="M10 21q7-2 13 0" stroke="#f08a24" stroke-width="3" fill="none"/>',
    ),
  },
};

/** Each site's two figures per season; no figure on two sites. */
export const FIND_FIGURES: Readonly<Record<FindSite, Readonly<Record<Season, readonly [string, string]>>>> = {
  landing: { christmas: ["snowman", "bauble"], newyear: ["clover", "pig"], easter: ["bunny", "chick"], halloween: ["ghost", "bat"] },
  blog: { christmas: ["gingerbread", "candycane"], newyear: ["horseshoe", "partyhat"], easter: ["egg", "carrot"], halloween: ["cat", "spider"] },
  tools: { christmas: ["penguin", "star"], newyear: ["clock", "sparkler"], easter: ["tulip", "lamb"], halloween: ["candy", "witchhat"] },
};
