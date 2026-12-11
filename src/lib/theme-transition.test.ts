import { Window } from "happy-dom";
import { describe, expect, it } from "vitest";
import { nameRevealLayers, outsideCircle, revealRadius, switchMode } from "./theme-transition";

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

describe("outsideCircle", () => {
  it("is the box with a round hole, filled even-odd so the hole stays empty", () => {
    expect(outsideCircle({ x: 50, y: 20, r: 10 }, 100, 40)).toBe(
      'path(evenodd, "M0 0H100V40H0Z M40 20a10 10 0 1 0 20 0a10 10 0 1 0 -20 0Z")',
    );
  });
});

describe("nameRevealLayers", () => {
  const page = (html: string) => {
    const doc = new Window().document;
    doc.body.innerHTML = html;
    return doc as unknown as Document;
  };
  const name = (el: Element | null) => (el as HTMLElement).style.getPropertyValue("view-transition-name");

  it("names the live scene and everything painted after it, so the snapshot leaves them out", () => {
    const doc = page(`
      <section>
        <div class="backdrop">
          <div id="sky"></div>
          <div id="live" data-reveal-live></div>
          <div id="fade"></div>
        </div>
        <header id="nav"></header>
        <div id="text"></div>
      </section>
      <footer id="footer"></footer>`);
    const layers = nameRevealLayers(doc);

    expect(name(doc.getElementById("live"))).toBe("reveal-live");
    expect(layers.above.map(({ element }) => element.id)).toEqual(["fade", "nav", "text", "footer"]);
    expect(layers.above.map(({ element }) => name(element))).toEqual([
      "reveal-above-0",
      "reveal-above-1",
      "reveal-above-2",
      "reveal-above-3",
    ]);
    expect(name(doc.getElementById("sky"))).toBe("");
  });

  it("skips what isn't drawn, such as scripts", () => {
    const doc = page(`<div><div data-reveal-live></div><script></script><div id="fade"></div></div>`);
    expect(nameRevealLayers(doc).above.map(({ element }) => element.id)).toEqual(["fade"]);
  });

  it("removes the names again when cleared", () => {
    const doc = page(`<div><div data-reveal-live></div><header></header></div>`);
    nameRevealLayers(doc).clear();

    expect(name(doc.querySelector("[data-reveal-live]"))).toBe("");
    expect(name(doc.querySelector("header"))).toBe("");
  });

  it("names nothing on a page without a live scene", () => {
    const doc = page(`<header></header>`);
    const layers = nameRevealLayers(doc);

    expect(layers.above).toEqual([]);
    expect(name(doc.querySelector("header"))).toBe("");
  });
});
