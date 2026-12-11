import { appendFileSync, existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { AstroIntegration } from "astro";
import { languageOf } from "../lib/script-highlight";
import { scriptHeaderRules } from "../lib/script-headers";

const COMMENT = "# Script downloads (added at build time by the script-headers integration)";

/**
 * After the build, adds a `text/plain; charset=utf-8` rule to `dist/_headers`
 * for every Script written to `scripts/<slug>/<file>.ps1|.sh`. Leaves the file
 * alone when the build has no Scripts (every Case is a draft).
 */
export function scriptHeaders(): AstroIntegration {
  return {
    name: "script-headers",
    hooks: {
      "astro:build:done": ({ dir, logger }) => {
        const outDir = fileURLToPath(dir);
        const paths = findScripts(path.join(outDir, "scripts"));
        if (paths.length === 0) return;

        appendFileSync(path.join(outDir, "_headers"), `\n${COMMENT}\n\n${scriptHeaderRules(paths)}`);
        logger.info(`Added text/plain rules for ${paths.length} Script(s) to _headers`);
      },
    },
  };
}

/** URL paths of the Scripts under `<out>/scripts/<slug>/`, sorted. */
function findScripts(scriptsDir: string): string[] {
  if (!existsSync(scriptsDir)) return [];
  return readdirSync(scriptsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((slug) =>
      readdirSync(path.join(scriptsDir, slug.name), { withFileTypes: true })
        .filter((file) => file.isFile() && languageOf(file.name) !== undefined)
        .map((file) => `/scripts/${slug.name}/${file.name}`),
    )
    .sort();
}
