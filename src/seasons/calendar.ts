/**
 * The holiday seasons and the boot script that switches them on. Four
 * seasons, each a window of calendar days:
 *
 * - `christmas`: 1 to 26 December
 * - `newyear`: 27 December to 6 January
 * - `easter`: Good Friday to Easter Monday (Easter computed per year)
 * - `halloween`: 24 to 31 October
 *
 * The season is decided in the visitor's browser, by the visitor's own date,
 * before the first paint (`seasonBootScript`, inline in `<head>`): a page
 * cache stores one page for everyone and for days, so a server never renders
 * a season into the HTML. The script only sets `html[data-season]`;
 * everything seasonal is CSS keyed to it (`styles/seasons.css`).
 *
 * Preview: `?season=weihnachten|jahreswechsel|ostern|halloween` (or the ids)
 * shows a theme on any day; `?season=aus` shows none.
 */
export const SEASONS = ["christmas", "newyear", "easter", "halloween"] as const;
export type Season = (typeof SEASONS)[number];

export interface SeasonWindow {
  season: Season;
  /** First and last day, inclusive, as `YYYY-MM-DD`. */
  from: string;
  to: string;
}

export function isSeason(value: string | null | undefined): value is Season {
  return SEASONS.includes(value as Season);
}

const pad = (n: number) => String(n).padStart(2, "0");
const day = (year: number, month: number, date: number) => `${year}-${pad(month)}-${pad(date)}`;

/** Easter Sunday in the Gregorian calendar (the anonymous algorithm, "Meeus/Jones/Butcher"). */
export function easterSunday(year: number): { month: number; day: number } {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  return { month, day: ((h + l - 7 * m + 114) % 31) + 1 };
}

/** A day `offset` days from a date, as `YYYY-MM-DD`; UTC arithmetic, so no clock change shifts it. */
const shift = (year: number, month: number, date: number, offset: number) => {
  const at = new Date(Date.UTC(year, month - 1, date + offset));
  return day(at.getUTCFullYear(), at.getUTCMonth() + 1, at.getUTCDate());
};

/** The year's windows, in calendar order. The one around New Year starts in this year. */
export function seasonWindows(year: number): SeasonWindow[] {
  const easter = easterSunday(year);
  return [
    { season: "easter", from: shift(year, easter.month, easter.day, -2), to: shift(year, easter.month, easter.day, 1) },
    { season: "halloween", from: day(year, 10, 24), to: day(year, 10, 31) },
    { season: "christmas", from: day(year, 12, 1), to: day(year, 12, 26) },
    { season: "newyear", from: day(year, 12, 27), to: day(year + 1, 1, 6) },
  ];
}

/** The season on a day (`YYYY-MM-DD`), or null. */
export function seasonOn(date: string, windows: readonly SeasonWindow[]): Season | null {
  return windows.find((window) => window.from <= date && date <= window.to)?.season ?? null;
}

/** What `?season=` accepts: the ids and their German names; `aus`/`off` turns the theme off. */
export const SEASON_PREVIEW: Readonly<Record<string, Season | "off">> = {
  christmas: "christmas",
  weihnachten: "christmas",
  newyear: "newyear",
  jahreswechsel: "newyear",
  silvester: "newyear",
  easter: "easter",
  ostern: "easter",
  halloween: "halloween",
  off: "off",
  aus: "off",
};

/**
 * Inline in `<head>`, before anything paints
 * (`<script is:inline set:html={seasonBootScript()} />`). No imports, it is
 * a string: the windows of last, this and next year (render time, so a page
 * a cache keeps for days still knows the dates), the preview parameter, the
 * visitor's own date. A page under a strict CSP needs its hash.
 */
export function seasonBootScript(now: Date = new Date()): string {
  const year = now.getFullYear();
  const windows = [year - 1, year, year + 1].flatMap(seasonWindows).map((w) => [w.season, w.from, w.to]);
  return `try{var w=${JSON.stringify(windows)},p=${JSON.stringify(SEASON_PREVIEW)},q=new URLSearchParams(location.search).get("season"),s=null;if(q&&p[q.toLowerCase()]){s=p[q.toLowerCase()]}else{var d=new Date(),t=d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2);for(var i=0;i<w.length;i++)if(w[i][1]<=t&&t<=w[i][2]){s=w[i][0];break}}if(s&&s!=="off")document.documentElement.setAttribute("data-season",s)}catch(e){}`;
}
