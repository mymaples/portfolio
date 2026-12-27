import { describe, expect, it } from "vitest";
import { splitInlineCode, splitLongNames } from "./inline-code";

describe("splitInlineCode", () => {
  it("splits on backtick pairs", () => {
    expect(splitInlineCode("Run `-WhatIf` first")).toEqual([
      { code: false, text: "Run " },
      { code: true, text: "-WhatIf" },
      { code: false, text: " first" },
    ]);
  });
});

describe("splitLongNames", () => {
  it("gives a long joined-up name as its words", () => {
    expect(splitLongNames("Renames the SoftwareDistribution folder")).toEqual([
      "Renames the ",
      ["Software", "Distribution"],
      " folder",
    ]);
  });

  it("keeps punctuation with the name, so it can't start a line", () => {
    expect(splitLongNames("Renames SoftwareDistribution.")).toEqual(["Renames ", ["Software", "Distribution."]]);
  });

  it("leaves short names and ordinary long words whole", () => {
    const text = "PowerShell and VirusTotal, internationalization";
    expect(splitLongNames(text).join("")).toBe(text);
    expect(splitLongNames(text).every((part) => typeof part === "string")).toBe(true);
  });
});
