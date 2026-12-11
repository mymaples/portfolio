/**
 * Cloudflare Pages `_headers` rules that serve each Script download as plain
 * text. One rule per exact URL path, because Cloudflare's support for
 * extension globs such as `/scripts/*.ps1` is not confirmed. Pure module.
 */
/** How a Script download is served, so a browser shows it rather than running it. */
export const SCRIPT_CONTENT_TYPE = "text/plain; charset=utf-8";

export function scriptHeaderRules(paths: readonly string[]): string {
  return paths.map((path) => `${path}\n  Content-Type: ${SCRIPT_CONTENT_TYPE}\n`).join("\n");
}
