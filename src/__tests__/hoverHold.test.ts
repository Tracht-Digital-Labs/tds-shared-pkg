import { describe, expect, it } from "vitest";
import { readStylesheet } from "./stylesheet";

const stripComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "");

/** Selectors of rules that move an element on its own `:hover`. */
function selfLifts(css: string): string[] {
  const lifts: string[] = [];
  for (const [, selector = "", body = ""] of stripComments(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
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
    expect(hold).toMatch(/:hover:not\(:active\)::after/);
    expect(hold).toMatch(/:active::after/);
    // Lifted up-left: reach right and down only; pressed down-right: up and left only.
    expect(hold).toMatch(/inset: 0 calc\(-1 \* var\(--tds-hover-hold, 6px\)\) calc\(-1 \* var\(--tds-hover-hold, 6px\)\) 0;/);
    expect(hold).toMatch(/inset: calc\(-1 \* var\(--tds-hover-hold, 6px\)\) 0 0 calc\(-1 \* var\(--tds-hover-hold, 6px\)\);/);
    expect(hold).not.toMatch(/background|box-shadow|border:|outline/);
  });

  it("covers every shared control that lifts on its own hover", () => {
    const shared = ["primitives.css", "base.css", "app.css"].map(readStylesheet).join("\n");
    const covered = [".btn", ".cookie-notice-btn", ".live-chat-cta__launcher", ".tds-product-card", ".tds-tile", ".tds-widget"];
    const lifts = selfLifts(shared);
    expect(lifts.length).toBeGreaterThan(0);
    for (const lift of lifts) {
      expect(covered.some((name) => lift.includes(name)), lift).toBe(true);
    }
  });

  it("never takes a pseudo-element a shared control already draws with", () => {
    const shared = stripComments(["primitives.css", "base.css", "app.css", "app-shell.css"].map(readStylesheet).join("\n"));
    const own = (name: string, pseudo: string) =>
      [...shared.matchAll(/([^{}]+)\{[^{}]*\}/g)].some(([, selector = ""]) => {
        if (selector.includes("--tds-hover-hold")) return false;
        return selector.split(",").some((part) => part.includes(name) && part.trim().endsWith(pseudo) && !/:hover|:active/.test(part));
      });
    for (const name of [".btn", ".cookie-notice-btn", ".live-chat-cta__launcher", ".tds-product-card", ".tds-tile"]) {
      expect(own(name, "::after"), name).toBe(false);
    }
    expect(own(".tds-filterbar__toggle", "::after")).toBe(true);
    expect(hold).toMatch(/\.tds-filterbar__toggle\):hover:not\(:active\)::before/);
    expect(own(".tds-filterbar__toggle", "::before")).toBe(false);
    expect(own(".tds-widget", "::before")).toBe(false);
  });
});
