import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { assetHeaders } from "./asset-headers";

let outDir: string;
beforeEach(() => {
  outDir = mkdtempSync(path.join(tmpdir(), "asset-headers-"));
});
afterEach(() => {
  rmSync(outDir, { recursive: true, force: true });
});

/** Runs the integration on a build with this `_headers` file and these files in `_astro`. Returns the new `_headers`. */
function build(headers: string, assets: string[]): string {
  writeFileSync(path.join(outDir, "_headers"), headers);
  for (const asset of assets) {
    const file = path.join(outDir, "_astro", asset);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, "");
  }
  const done = assetHeaders().hooks["astro:build:done"] as unknown as (options: object) => void;
  done({ dir: pathToFileURL(`${outDir}/`), logger: { info: vi.fn() } });
  return readFileSync(path.join(outDir, "_headers"), "utf8");
}

const paths = (headers: string) => headers.split("\n").filter((line) => line.startsWith("/"));

describe("asset-headers integration", () => {
  it("adds a rule for every built asset, after the rules already there", () => {
    const headers = build("/*\n  X-A: 1\n", ["page.B1.css", "scene.A2.js", "fonts/a.C3.woff2"]);

    expect(paths(headers)).toEqual(["/*", "/_astro/fonts/a.C3.woff2", "/_astro/page.B1.css", "/_astro/scene.A2.js"]);
  });

  it("leaves the file alone when nothing was built into _astro", () => {
    expect(build("/*\n  X-A: 1\n", [])).toBe("/*\n  X-A: 1\n");
  });

  // Cloudflare skips the rules past its limit with only a warning in the deploy log.
  it("fails the build when there are more rules than Cloudflare reads", () => {
    const assets = Array.from({ length: 100 }, (_, i) => `file.${i}.js`);

    expect(() => build("/*\n  X-A: 1\n", assets)).toThrow(/101 rules.*100/);
    expect(paths(build("", assets))).toHaveLength(100);
  });
});
