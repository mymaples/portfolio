import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/*
 * Cloudflare deploys with `npm run build`, so a step in `build` stops a deploy
 * when it fails. These check that the dependency audit is one of those steps.
 */
const { scripts } = JSON.parse(readFileSync("package.json", "utf8")) as {
  scripts: Record<string, string>;
};

describe("package.json scripts", () => {
  it("audits every installed package and fails on a high or critical advisory", () => {
    expect(scripts.audit).toBe("npm audit --audit-level=high");
  });

  it("runs the audit before anything else in the build", () => {
    expect(scripts.build.startsWith("npm run audit && ")).toBe(true);
  });
});
