#!/usr/bin/env node
/**
 * axe-core against a running site, failing on any WCAG 2.2 AA violation.
 *
 *   tds-a11y-audit <base> [path ...] [--schemes light,dark] [--widths 1280,390]
 *   npm run audit:a11y -- http://localhost:4361 / /en/
 *
 * (Git Bash on Windows needs MSYS_NO_PATHCONV=1, or the shell rewrites the
 * `/` arguments into a Git install path before node sees them.)
 *
 * Every path is checked once per colour scheme and width, with
 * `prefers-reduced-motion: reduce`: an entrance animation caught half-way is
 * a contrast failure that no visitor ever sees, and every TDS site honours
 * reduced motion, so this is the steady state, not a special case.
 *
 * Why a browser: contrast needs the resolved colour after the token layers,
 * focusability needs layout, an icon's name needs the accessibility tree.
 * Why axe: it reports only what it can prove, naming the element and the
 * success criterion, so this script never becomes a second opinion.
 *
 * WHAT THIS CANNOT DO: automated checking reaches maybe a third of WCAG. It
 * will not say that a link text is meaningless, a focus order illogical or an
 * error message unhelpful. A green run is not a conformance claim.
 *
 * `axe-core` and `playwright-core` are the CONSUMER's devDependencies, loaded
 * from its working directory so this package does not carry them. The
 * browser is the installed Google Chrome (`channel: chrome`) or CHROME_PATH;
 * playwright-core ships no binaries.
 *
 * Exit code 1 on any violation.
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

/** The rule set gating the build. `best-practice` is left out: opinions, not criteria. */
export const RUN_ONLY = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** Splits argv into base URL, paths and the scheme/width matrix. */
export function parseArgs(argv) {
  const opts = { base: "http://127.0.0.1:4321", paths: [], schemes: ["light", "dark"], widths: [1280] };
  const positional = [];
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--schemes") opts.schemes = argv[++i].split(",");
    else if (arg === "--widths") opts.widths = argv[++i].split(",").map(Number);
    else positional.push(arg);
  }
  if (positional.length > 0) opts.base = positional[0].replace(/\/$/, "");
  opts.paths = positional.length > 1 ? positional.slice(1) : ["/"];
  for (const scheme of opts.schemes) {
    if (scheme !== "light" && scheme !== "dark") throw new Error(`unknown colour scheme "${scheme}"`);
  }
  for (const width of opts.widths) {
    if (!Number.isInteger(width) || width < 200) throw new Error(`invalid width "${width}"`);
  }
  return opts;
}

/** Prints one page's violations with what to fix; returns how many there were. */
function report(label, result) {
  if (result.violations.length === 0) {
    console.log(`\n${label}  ok  (${result.passes.length} checks passed)`);
    return 0;
  }
  console.log(`\n${label}  ${result.violations.length} violation(s)`);
  for (const v of result.violations) {
    console.log(`  [${v.impact}] ${v.id}: ${v.help}`);
    console.log(`      ${v.helpUrl}`);
    for (const node of v.nodes.slice(0, 5)) {
      console.log(`      ${node.target.join(" ")}`);
      if (node.failureSummary) {
        console.log(node.failureSummary.split("\n").map((l) => `        ${l.trim()}`).join("\n"));
      }
    }
    if (v.nodes.length > 5) console.log(`      …and ${v.nodes.length - 5} more`);
  }
  return result.violations.length;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const require = createRequire(join(process.cwd(), "package.json"));
  const axeSource = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
  const { chromium } = require("playwright-core");

  const browser = await chromium.launch({
    channel: "chrome",
    executablePath: process.env.CHROME_PATH || undefined,
  });

  let violations = 0;
  try {
    for (const scheme of opts.schemes) {
      for (const width of opts.widths) {
        const context = await browser.newContext({
          colorScheme: scheme,
          reducedMotion: "reduce",
          viewport: { width, height: 900 },
        });
        for (const path of opts.paths) {
          const page = await context.newPage();
          await page.goto(opts.base + path, { waitUntil: "networkidle" });
          // Hydrated islands (consent link, menus) are part of what is checked;
          // a page without them is fine, so this never fails the run.
          await page.waitForSelector(".consent-link", { timeout: 3000 }).catch(() => {});
          await page.evaluate(axeSource);
          const result = await page.evaluate(
            async (values) => await window.axe.run(document, { runOnly: { type: "tag", values } }),
            RUN_ONLY,
          );
          violations += report(`${path}  [${scheme}, ${width}px]`, result);
          await page.close();
        }
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }

  console.log("");
  if (violations > 0) {
    console.error(`a11y-audit: ${violations} violation(s)`);
    process.exit(1);
  }
  console.log("a11y-audit: clean");
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  await main();
}
