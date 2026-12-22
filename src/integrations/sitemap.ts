import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { AstroIntegration } from "astro";
import { sitemapXml } from "../lib/sitemap";

/** After the build, writes `dist/sitemap.xml`: every page that search engines may list (src/lib/sitemap.ts). */
export function sitemap(): AstroIntegration {
  return {
    name: "sitemap",
    hooks: {
      "astro:build:done": ({ dir, logger }) => {
        const outDir = fileURLToPath(dir);
        const pages = readdirSync(outDir, { recursive: true, encoding: "utf8" })
          .filter((file) => file.endsWith(".html"))
          .map((file) => readFileSync(path.join(outDir, file), "utf8"));
        const xml = sitemapXml(pages);
        writeFileSync(path.join(outDir, "sitemap.xml"), xml);
        logger.info(`Listed ${xml.split("<loc>").length - 1} of ${pages.length} page(s) in sitemap.xml`);
      },
    },
  };
}
