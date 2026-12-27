/**
 * Cloudflare `_headers` rules that let browsers keep each built file under
 * `/_astro/` for a year: its name holds a hash of its content, so it never
 * changes. One rule per exact path, not `/_astro/*`, because Cloudflare gives a
 * rule's headers to a 404 too: a Visitor who asked for a file that wasn't there
 * yet, or not any more, would keep that 404 for a year. Pure module.
 */
const ASSET_CACHE_CONTROL = "public, max-age=31536000, immutable";

/** Cloudflare skips the rules after this many (https://developers.cloudflare.com/workers/static-assets/headers/). */
export const MAX_HEADER_RULES = 100;

export function assetHeaderRules(paths: readonly string[]): string {
  return paths.map((path) => `${path}\n  Cache-Control: ${ASSET_CACHE_CONTROL}\n`).join("\n");
}

/** How many rules a `_headers` file has: its lines that start with a path. */
export function headerRuleCount(headers: string): number {
  return headers.split(/\r?\n/).filter((line) => /^[^\s#]/.test(line)).length;
}
