import { Window } from "happy-dom";
import { describe, expect, it } from "vitest";
import { nameRevealLayers, revealRadius, switchMode } from "./theme-transition";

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
    expect(switchMode(true, true)).toBe("instant");
    expect(switchMode(true, false)).toBe("instant");
  });

  it("reveals the whole page where View Transitions exist", () => {
    expect(switchMode(false, true)).toBe("reveal");
  });

  it("falls back to fading the colours without View Transitions", () => {
    expect(switchMode(false, false)).toBe("fade");
  });
});

describe("nameRevealLayers", () => {
  const page = (html: string) => {
    const doc = new Window().document;
    doc.body.innerHTML = html;
    return doc as unknown as Document;
  };
  const name = (el: Element | null) => (el as HTMLElement).style.getPropertyValue("view-transition-name");

  it("names the live scene and each layer above it, so the snapshot leaves them out", () => {
    const doc = page(`<div data-reveal-live></div><header data-reveal-above></header><div data-reveal-above></div>`);
    const layers = nameRevealLayers(doc);

    expect(name(doc.querySelector("[data-reveal-live]"))).toBe("reveal-live");
    const above = [...doc.querySelectorAll("[data-reveal-above]")];
    expect(above.map(name)).toEqual(["reveal-above-0", "reveal-above-1"]);
    expect(layers.above).toEqual([
      { element: above[0], name: "reveal-above-0" },
      { element: above[1], name: "reveal-above-1" },
    ]);
  });

  it("removes the names again when cleared", () => {
    const doc = page(`<div data-reveal-live></div><header data-reveal-above></header>`);
    nameRevealLayers(doc).clear();

    expect(name(doc.querySelector("[data-reveal-live]"))).toBe("");
    expect(name(doc.querySelector("[data-reveal-above]"))).toBe("");
  });

  it("names nothing on a page without a live scene", () => {
    const doc = page(`<header data-reveal-above></header>`);
    const layers = nameRevealLayers(doc);

    expect(layers.above).toEqual([]);
    expect(name(doc.querySelector("[data-reveal-above]"))).toBe("");
  });
});
