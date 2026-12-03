import { describe, expect, it } from "vitest";
import { MAX_TILT_DEG, tiltAt } from "./card-tilt";

const rect = { left: 100, top: 50, width: 200, height: 400 };

describe("tiltAt", () => {
  it("is flat with the glare centred when the pointer is at the centre", () => {
    expect(tiltAt(200, 250, rect)).toEqual({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 50 });
  });

  it("tips the corner under the pointer away by the full tilt", () => {
    // Top-right corner: the top edge and the right edge both go back.
    expect(tiltAt(300, 50, rect)).toEqual({ rotateX: MAX_TILT_DEG, rotateY: MAX_TILT_DEG, glareX: 100, glareY: 0 });
    // Bottom-left corner: the opposite.
    expect(tiltAt(100, 450, rect)).toEqual({ rotateX: -MAX_TILT_DEG, rotateY: -MAX_TILT_DEG, glareX: 0, glareY: 100 });
  });

  it("never tilts past the maximum when the pointer is outside the card", () => {
    expect(tiltAt(-500, 9000, rect, 5)).toEqual({ rotateX: -5, rotateY: -5, glareX: 0, glareY: 100 });
  });
});
