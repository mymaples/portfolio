import { describe, expect, it } from "vitest";
import { scriptHeaderRules } from "./script-headers";

describe("Script header rules", () => {
  it("serves one Script path as text/plain, out of search engines", () => {
    expect(scriptHeaderRules(["/scripts/windows-update-reset/windows-update-reset.ps1"])).toBe(
      "/scripts/windows-update-reset/windows-update-reset.ps1\n  Content-Type: text/plain; charset=utf-8\n  X-Robots-Tag: noindex\n",
    );
  });

  it("separates the rules for two Scripts with a blank line", () => {
    expect(scriptHeaderRules(["/scripts/a/a.ps1", "/scripts/b/b.sh"])).toBe(
      "/scripts/a/a.ps1\n  Content-Type: text/plain; charset=utf-8\n  X-Robots-Tag: noindex\n" +
        "\n" +
        "/scripts/b/b.sh\n  Content-Type: text/plain; charset=utf-8\n  X-Robots-Tag: noindex\n",
    );
  });

  it("is empty when there are no Scripts", () => {
    expect(scriptHeaderRules([])).toBe("");
  });
});
