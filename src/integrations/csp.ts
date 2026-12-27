import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { AstroIntegration } from "astro";
import { cspProblems } from "../lib/csp-check";
import { themeInitScript } from "../lib/theme";
import { transitionClickInitScript } from "../lib/transition-click";

/**
 * Puts the scripts that must run before first paint in every page's `<head>`:
 * the theme, and clicks during a page transition. They aren't in
 * BaseLayout.astro because Astro writes the policy at the end of `<head>`, and
 * a policy doesn't cover a script before it. A script injected here comes
 * after the policy, still before first paint, and Astro hashes it.
 *
 * After the build, checks every page in `dist` against its own Content
 * Security Policy (src/lib/csp.ts) and fails the build, listing every problem:
 * what the policy blocks would otherwise only fail in a Visitor's browser.
 */
export function csp(): AstroIntegration {
  return {
    name: "csp",
    hooks: {
      "astro:config:setup": ({ injectScript }) => {
        injectScript("head-inline", themeInitScript);
        injectScript("head-inline", transitionClickInitScript);
      },
      "astro:build:done": ({ dir, logger }) => {
        const outDir = fileURLToPath(dir);
        const pages = readdirSync(outDir, { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith(".html"));
        const problems = pages.flatMap((page) =>
          cspProblems(readFileSync(path.join(outDir, page), "utf8")).map((problem) => `- ${page}: ${problem}`),
        );
        if (problems.length > 0) {
          throw new Error(`Content Security Policy problems (see src/lib/csp.ts):\n${problems.join("\n")}`);
        }
        logger.info(`Checked the Content Security Policy of ${pages.length} page(s)`);
      },
    },
  };
}
