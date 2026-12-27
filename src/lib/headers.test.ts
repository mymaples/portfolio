import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { assetHeaderRules } from "./asset-headers";
import { scriptHeaderRules } from "./script-headers";

/*
 * Checks the `_headers` rules the way Cloudflare applies them: a path gets the
 * headers of every rule that matches it, and a header set twice is joined with
 * a comma (https://developers.cloudflare.com/workers/static-assets/headers/).
 */
const SCRIPT = "/scripts/windows-update-reset/windows-update-reset.ps1";
const ASSET = "/_astro/page.B1x2.css";

interface Rule {
  pattern: string;
  headers: [name: string, value: string][];
}

/** The rules as deployed: `public/_headers`, then the rules the build adds for each Script and each built asset. */
const rules = parseRules(
  [readFileSync("public/_headers", "utf8"), scriptHeaderRules([SCRIPT]), assetHeaderRules([ASSET])].join("\n"),
);

function parseRules(text: string): Rule[] {
  const parsed: Rule[] = [];
  for (const line of text.split(/\r?\n/)) {
    const content = line.trim();
    if (content === "" || content.startsWith("#")) continue;
    if (!/^\s/.test(line)) {
      // The matching below only knows exact paths and one `*` at the end.
      if (!/^\/[^*:]*\*?$/.test(content)) throw new Error(`Unsupported path pattern: ${content}`);
      parsed.push({ pattern: content, headers: [] });
      continue;
    }
    const header = /^([\w-]+):\s*(.+)$/.exec(content);
    const rule = parsed.at(-1);
    if (!header || !rule) throw new Error(`Unsupported line: ${line}`);
    rule.headers.push([header[1]!.toLowerCase(), header[2]!]);
  }
  return parsed;
}

function matches(pattern: string, path: string): boolean {
  return pattern.endsWith("*") ? path.startsWith(pattern.slice(0, -1)) : path === pattern;
}

/** Whether some path matches both patterns. */
function overlap(a: string, b: string): boolean {
  return matches(a, b.replace(/\*$/, "")) || matches(b, a.replace(/\*$/, ""));
}

function headersFor(path: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const rule of rules.filter(({ pattern }) => matches(pattern, path))) {
    for (const [name, value] of rule.headers) {
      result[name] = name in result ? `${result[name]}, ${value}` : value;
    }
  }
  return result;
}

describe("Response header rules", () => {
  it.each([
    ["the home page", "/"],
    ["the Projects page", "/projects/"],
    ["the Info page", "/info/"],
    ["a Case page", "/scripts/windows-update-reset/"],
    ["a Script download", SCRIPT],
    ["an /_astro/ file", ASSET],
    ["the favicon", "/favicon.svg"],
    ["an unknown address", "/no-such-page"],
  ])("gives %s the security headers", (_name, path) => {
    expect(headersFor(path)).toMatchObject({
      "strict-transport-security": "max-age=2592000",
      "x-content-type-options": "nosniff",
      "referrer-policy": "strict-origin-when-cross-origin",
      "x-frame-options": "DENY",
      "content-security-policy": "frame-ancestors 'none'",
      "permissions-policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
      "cross-origin-opener-policy": "same-origin",
    });
  });

  it("never sets one header from two rules that match the same path", () => {
    const set = rules.flatMap(({ pattern, headers }) => headers.map(([name]) => ({ pattern, name })));
    const doubled = set.flatMap((a, i) =>
      set
        .slice(i + 1)
        .filter((b) => a.name === b.name && overlap(a.pattern, b.pattern))
        .map((b) => `${a.name}: ${a.pattern} and ${b.pattern}`),
    );
    expect(doubled).toEqual([]);
  });

  it("caches /_astro/ files for a year, and nothing else", () => {
    expect(headersFor(ASSET)["cache-control"]).toBe("public, max-age=31536000, immutable");
    expect(headersFor("/")).not.toHaveProperty("cache-control");
  });

  // During a deploy a page can ask for a file that isn't there. A browser that kept that 404 for a year would stay broken.
  it("doesn't cache a missing /_astro/ file", () => {
    expect(headersFor("/_astro/gone.C3d4.css")).not.toHaveProperty("cache-control");
  });

  it("keeps Script downloads out of search engines, and no page", () => {
    expect(headersFor(SCRIPT)["x-robots-tag"]).toBe("noindex");
    for (const page of ["/", "/info/", "/scripts/", "/scripts/windows-update-reset/"]) {
      expect(headersFor(page), page).not.toHaveProperty("x-robots-tag");
    }
  });

  it("serves a Script download as plain text", () => {
    expect(headersFor(SCRIPT)["content-type"]).toBe("text/plain; charset=utf-8");
  });
});
