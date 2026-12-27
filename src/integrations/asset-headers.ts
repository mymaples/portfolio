import { appendFileSync, existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { AstroIntegration } from "astro";
import { assetHeaderRules, headerRuleCount, MAX_HEADER_RULES } from "../lib/asset-headers";

const COMMENT = "# Built files, cached for a year (added at build time by the asset-headers integration)";

/**
 * After the build, adds a rule to `dist/_headers` (src/lib/asset-headers.ts)
 * for every file in `dist/_astro`. Put it after every other integration that
 * adds rules: it fails the build when the file has more than Cloudflare reads,
 * which would otherwise only show as a warning in the deploy log.
 */
export function assetHeaders(): AstroIntegration {
  return {
    name: "asset-headers",
    hooks: {
      "astro:build:done": ({ dir, logger }) => {
        const outDir = fileURLToPath(dir);
        const paths = findAssets(path.join(outDir, "_astro"));
        if (paths.length === 0) return;

        const file = path.join(outDir, "_headers");
        appendFileSync(file, `\n${COMMENT}\n\n${assetHeaderRules(paths)}`);

        const count = headerRuleCount(readFileSync(file, "utf8"));
        if (count > MAX_HEADER_RULES) {
          throw new Error(
            `_headers has ${count} rules, and Cloudflare reads only the first ${MAX_HEADER_RULES}. Give the images one shared rule in src/lib/asset-headers.ts.`,
          );
        }
        logger.info(`Added year-long cache rules for ${paths.length} file(s) to _headers (${count} of ${MAX_HEADER_RULES} rules)`);
      },
    },
  };
}

/** URL paths of the files under `<out>/_astro/`, sorted. */
function findAssets(assetsDir: string): string[] {
  if (!existsSync(assetsDir)) return [];
  return readdirSync(assetsDir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(assetsDir, path.join(entry.parentPath, entry.name)).split(path.sep).join("/"))
    .map((name) => `/_astro/${name}`)
    .sort();
}
