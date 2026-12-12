import { describe, expect, it } from "vitest";
import { cspHash } from "./csp";

describe("CSP hash", () => {
  it("is the one browsers work out for the script's text", () => {
    // The example in the CSP specification: https://www.w3.org/TR/CSP3/#external-hash
    expect(cspHash("alert('Hello, world.');")).toBe("sha256-qznLcsROx4GACP2dm0UCKCzCG+HiZ1guq6ZZDob/Tng=");
  });
});
