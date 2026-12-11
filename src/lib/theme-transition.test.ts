import { describe, expect, it } from "vitest";
import { revealRadius, switchMode } from "./theme-transition";

describe("revealRadius", () => {
  it("reaches the farthest corner from a toggle at the top right", () => {
    // Toggle near the top-right corner of a 1000×600 viewport: the farthest corner is bottom-left.
    expect(revealRadius(960, 30, 1000, 600)).toBeCloseTo(Math.hypot(960, 570));
  });

  it("reaches every corner from the centre", () => {
    expect(revealRadius(500, 300, 1000, 600)).toBeCloseTo(Math.hypot(500, 300));
  });
});

describe("switchMode", () => {
  it("switches at once when reduced motion is preferred", () => {
    expect(switchMode(true, true, false)).toBe("instant");
    expect(switchMode(true, false, true)).toBe("instant");
  });

  it("reveals the whole page where View Transitions exist", () => {
    expect(switchMode(false, true, false)).toBe("reveal");
  });

  it("falls back to fading the colours without View Transitions", () => {
    expect(switchMode(false, false, false)).toBe("fade");
  });

  it("fades while a live scene runs, which a snapshot would freeze and layering it out makes lag", () => {
    expect(switchMode(false, true, true)).toBe("fade");
  });
});
