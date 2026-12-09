/**
 * `scripts/a11y-audit.mjs`, the `tds-a11y-audit` bin. The browser run itself
 * needs Chrome and a live site, so the consumers' CI exercises it; this holds
 * the argument contract every site's workflow relies on. That it ships as a bin
 * is held with the other bins in `siteHelpers.test.ts`.
 */
import { describe, expect, it } from "vitest";
// @ts-expect-error: plain .mjs bin without types
import { parseArgs, RUN_ONLY } from "../../scripts/a11y-audit.mjs";

describe("tds-a11y-audit", () => {
  it("gates on WCAG 2.2 AA and nothing that is only best practice", () => {
    expect(RUN_ONLY).toContain("wcag22aa");
    expect(RUN_ONLY).not.toContain("best-practice");
  });

  it("checks both colour schemes at desktop width by default", () => {
    expect(parseArgs(["http://localhost:4361/", "/", "/en/"])).toEqual({
      base: "http://localhost:4361",
      paths: ["/", "/en/"],
      schemes: ["light", "dark"],
      widths: [1280],
    });
  });

  it("audits the home page when no path is given", () => {
    expect(parseArgs(["http://localhost:4361"]).paths).toEqual(["/"]);
  });

  it("takes the scheme and width matrix from flags anywhere in the line", () => {
    const opts = parseArgs(["--widths", "1280,390", "http://x.test", "/a", "--schemes", "dark"]);
    expect(opts).toMatchObject({ base: "http://x.test", paths: ["/a"], schemes: ["dark"], widths: [1280, 390] });
  });

  it("refuses a scheme or width it cannot emulate", () => {
    expect(() => parseArgs(["http://x.test", "--schemes", "sepia"])).toThrow(/sepia/);
    expect(() => parseArgs(["http://x.test", "--widths", "abc"])).toThrow(/width/);
  });
});
