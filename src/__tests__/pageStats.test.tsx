// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { PageStats, usePageStats, type StatsPage } from "../admin";
import { primeRuntimeConfig } from "../api";
import { resetCache } from "../data";

afterEach(cleanup);
beforeEach(() => {
  primeRuntimeConfig(null);
  resetCache();
});

const PAGES: StatsPage[] = [{ path: "/artikel", label: "DE" }, { path: "/en/artikel", label: "EN" }];

function List({ origin = "https://blog.example.test/" }: { origin?: string | null }) {
  return <PageStats stats={usePageStats(origin)} pages={PAGES} name="Artikel" />;
}

function answer(body: unknown, status = 200) {
  const fetch = vi.fn().mockImplementation(async () => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

describe("PageStats", () => {
  it("shows views and average time and links to the page's statistics", async () => {
    const fetch = answer({ pages: [{ path: "/artikel", pageviews: 1200, avgTimeMs: 95000 }], total: 1 });
    render(<List />);
    expect(await screen.findByText(/1\.200 Aufrufe in 30 Tagen · Ø 1:35 min/)).toBeTruthy();
    expect(screen.getByText(/EN: Keine Aufrufe in 30 Tagen/)).toBeTruthy();
    expect(String(fetch.mock.calls[0]?.[0])).toContain("host=blog.example.test");
    expect(screen.getByRole("link", { name: "Statistik zu Artikel (EN)" }).getAttribute("href")).toBe(
      "/statistik?host=blog.example.test&path=%2Fen%2Fartikel",
    );
  });

  it("claims no zero for a page that may lie beyond the answer", async () => {
    answer({ pages: [{ path: "/artikel", pageviews: 1, avgTimeMs: null }], total: 2 });
    render(<List />);
    expect(await screen.findByText(/1 Aufruf in 30 Tagen$/)).toBeTruthy();
    expect(screen.queryByText(/Keine Aufrufe/)).toBeNull();
  });

  it.each([401, 403, 404])("renders nothing on a %i", async (status) => {
    const fetch = answer({ error: "x" }, status);
    const { container } = render(<List />);
    await waitFor(() => expect(fetch).toHaveBeenCalled());
    await new Promise((r) => setTimeout(r, 20));
    expect(container.textContent).toBe("");
  });

  it("keeps the link when the numbers fail to load", async () => {
    answer({ error: "x" }, 503);
    render(<List />);
    expect(await screen.findAllByText(/Zahlen nicht geladen/)).toHaveLength(2);
    expect(screen.getAllByRole("link")).toHaveLength(2);
  });

  it.each([{ ok: true }, { pages: [{ path: "/artikel", pageviews: 5 }] }])("shows no numbers from an answer it does not know", async (body) => {
    answer(body);
    render(<List />);
    expect(await screen.findAllByText(/Zahlen nicht geladen/)).toHaveLength(2);
  });

  it("asks nothing without a site address", () => {
    const fetch = answer({});
    render(<List origin={null} />);
    expect(fetch).not.toHaveBeenCalled();
  });
});
