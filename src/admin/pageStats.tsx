import { useMemo } from "react";
import { ApiError, useCachedJson } from "../data";

/**
 * What visitors did with one public page, for the lists that manage those
 * pages (articles, products, tools, website). The numbers come from the
 * statistics extension over HTTP, so a list needs no dependency on it.
 */

const DAYS = 30;
/** The API's own ceiling. */
const LIMIT = 1000;

/** The part of a ranking row the lists show. */
interface PageRow {
  path: string;
  pageviews: number;
  avgTimeMs: number | null;
}

export interface PageStatsData {
  /** Host of the public site, e.g. `blog.tracht-digital.de`. */
  host: string;
  /** `null` while the numbers are missing: loading, or the request failed. */
  rows: ReadonlyMap<string, PageRow> | null;
  failed: boolean;
  /** Every page of the site is in `rows`, so a missing one had no views. */
  complete: boolean;
}

/** One public page of an entry. */
export interface StatsPage {
  /** Public path, e.g. `/en/mein-artikel`. */
  path: string;
  /** Tells the languages of one entry apart, e.g. `DE`. */
  label?: string;
}

function hostOf(origin: string | null | undefined): string | null {
  try {
    return origin ? new URL(origin).host || null : null;
  } catch {
    return null;
  }
}

/**
 * The last 30 days of every page of a site, in one request for the whole list.
 *
 * `null` means "show nothing": no origin, a site that is not measured, a panel
 * without the statistics, or a user who may not read them. Any other failure
 * keeps the links, because the detail view can say what went wrong.
 */
export function usePageStats(origin: string | null | undefined): PageStatsData | null {
  const host = hostOf(origin);
  const { data, error } = useCachedJson<{ pages: PageRow[]; total: number }>(
    host ? `/analytics/pages?host=${encodeURIComponent(host)}&limit=${LIMIT}` : null,
  );
  return useMemo(() => {
    // An API from before the ranking ignores `host` and sends every site's pages, without a `total`.
    const pages = Array.isArray(data?.pages) && typeof data.total === "number" ? data.pages : null;
    const hidden = error instanceof ApiError && [401, 403, 404].includes(error.status);
    if (!host || hidden || (!data && !error)) return null;
    return {
      host,
      rows: pages && new Map(pages.map((p) => [p.path, p])),
      failed: pages === null,
      complete: pages !== null && (data?.total ?? 0) <= pages.length,
    };
  }, [host, data, error]);
}

function time(ms: number): string {
  const s = Math.round(ms / 1000);
  return s < 60 ? `${s} s` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")} min`;
}

function summary(stats: PageStatsData, path: string): string {
  if (stats.failed) return "Zahlen nicht geladen";
  const row = stats.rows?.get(path);
  if (!row) return stats.complete ? `Keine Aufrufe in ${DAYS} Tagen` : "Zahlen in der Statistik";
  const views = `${row.pageviews.toLocaleString("de-DE")} ${row.pageviews === 1 ? "Aufruf" : "Aufrufe"} in ${DAYS} Tagen`;
  return row.avgTimeMs === null ? views : `${views} · Ø ${time(row.avgTimeMs)}`;
}

/** Views, average time and the link to the detail view, one line per page. */
export function PageStats({ stats, pages, name }: { stats: PageStatsData | null; pages: StatsPage[]; name: string }) {
  if (!stats || pages.length === 0) return null;
  return (
    <span className="tds-stack tds-stack--tight">
      {pages.map((page) => (
        <span key={page.path} className="tds-row">
          <span className="marginalia">
            {page.label ? `${page.label}: ` : ""}
            {summary(stats, page.path)}
          </span>
          <a
            className="btn btn-ghost text-xs"
            href={`/statistik?${new URLSearchParams({ host: stats.host, path: page.path })}`}
            aria-label={`Statistik zu ${name}${page.label ? ` (${page.label})` : ""}`}
          >
            Statistik
          </a>
        </span>
      ))}
    </span>
  );
}
