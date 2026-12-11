import { describe, expect, it } from "vitest";
import { splitInlineCode } from "./inline-code";

describe("splitInlineCode", () => {
  it("splits on backtick pairs", () => {
    expect(splitInlineCode("Run `-WhatIf` first")).toEqual([
      { code: false, text: "Run " },
      { code: true, text: "-WhatIf" },
      { code: false, text: " first" },
    ]);
  });
});
