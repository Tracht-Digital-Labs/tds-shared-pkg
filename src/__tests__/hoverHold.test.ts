import { describe, expect, it } from "vitest";
import { readStylesheet } from "./stylesheet";

const stripComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "");

/** Selectors of rules that move an element on its own `:hover`. */
function selfLifts(css: string): string[] {
  const lifts: string[] = [];
  for (const [, selector, body] of stripComments(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    // A rotation in place (a close cross) keeps its box; a move does not.
    if (!/translate\s*:\s*(?!none)|transform\s*:[^;]*translate/.test(body)) continue;
    for (const part of selector.split(/,(?![^(]*\))/)) {
      const last = part.trim().split(/\s+|>/).pop() ?? "";
      if (/:hover|:is\([^)]*:hover/.test(last) && !/::/.test(last)) lifts.push(part.trim());
    }
  }
  return lifts;
}

describe("hover hold", () => {
  const hold = stripComments(readStylesheet("base/hover-hold.css"));

  it("is part of base.css, which every site imports", () => {
    expect(readStylesheet("base.css")).toContain(hold.trim().slice(0, 40));
  });

  it("holds the resting area with an invisible pseudo-element, only while hovered or pressed", () => {
    expect(hold).toMatch(/:is\(:hover, :active\)::after/);
    expect(hold).toMatch(/inset: calc\(-1 \* var\(--tds-hover-hold, 4px\)\)/);
    expect(hold).not.toMatch(/background|box-shadow|border:|outline/);
  });

  it("covers every shared control that lifts on its own hover", () => {
    const shared = ["primitives.css", "base.css", "app.css"].map(readStylesheet).join("\n");
    const covered = [".btn", ".cookie-notice-btn", ".live-chat-cta__launcher", ".tds-product-card", ".tds-widget"];
    const lifts = selfLifts(shared);
    expect(lifts.length).toBeGreaterThan(0);
    for (const lift of lifts) {
      expect(covered.some((name) => lift.includes(name)), lift).toBe(true);
    }
  });
});
