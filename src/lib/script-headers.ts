/**
 * Cloudflare Pages `_headers` rules that serve each Script download as plain
 * text. One rule per exact URL path, because Cloudflare's support for
 * extension globs such as `/scripts/*.ps1` is not confirmed. Pure module.
 */
export function scriptHeaderRules(paths: readonly string[]): string {
  return paths.map((path) => `${path}\n  Content-Type: text/plain; charset=utf-8\n`).join("\n");
}
