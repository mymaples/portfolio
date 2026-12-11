import { describe, expect, it } from "vitest";
import { scriptHeaderRules } from "./script-headers";

describe("Script header rules", () => {
  it("gives one Script path a text/plain rule", () => {
    expect(scriptHeaderRules(["/scripts/windows-update-reset/windows-update-reset.ps1"])).toBe(
      "/scripts/windows-update-reset/windows-update-reset.ps1\n  Content-Type: text/plain; charset=utf-8\n",
    );
  });

  it("separates the rules for two Scripts with a blank line", () => {
    expect(scriptHeaderRules(["/scripts/a/a.ps1", "/scripts/b/b.sh"])).toBe(
      "/scripts/a/a.ps1\n  Content-Type: text/plain; charset=utf-8\n" +
        "\n" +
        "/scripts/b/b.sh\n  Content-Type: text/plain; charset=utf-8\n",
    );
  });

  it("is empty when there are no Scripts", () => {
    expect(scriptHeaderRules([])).toBe("");
  });
});
