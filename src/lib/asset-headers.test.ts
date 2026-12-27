import { describe, expect, it } from "vitest";
import { assetHeaderRules, headerRuleCount } from "./asset-headers";

describe("Asset header rules", () => {
  it("caches one file for a year, by its exact path", () => {
    expect(assetHeaderRules(["/_astro/page.B1x2.css"])).toBe(
      "/_astro/page.B1x2.css\n  Cache-Control: public, max-age=31536000, immutable\n",
    );
  });

  it("separates the rules for two files with a blank line", () => {
    expect(assetHeaderRules(["/_astro/a.1.js", "/_astro/b.2.webp"])).toBe(
      "/_astro/a.1.js\n  Cache-Control: public, max-age=31536000, immutable\n" +
        "\n" +
        "/_astro/b.2.webp\n  Cache-Control: public, max-age=31536000, immutable\n",
    );
  });
});

describe("headerRuleCount", () => {
  it("counts paths, not comments, blank lines or headers", () => {
    expect(headerRuleCount("# A comment\n/*\n  X-A: 1\n  X-B: 2\n\n/a.js\r\n\tX-A: 1\r\n")).toBe(2);
  });
});
