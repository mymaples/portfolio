import { describe, expect, it } from "vitest";
import { createLeaf, leafCount, LEAF_CONFIG, stepLeaf, type ClearZone, type Leaf } from "./scene";

/** A repeatable stand-in for Math.random. */
function seeded(seed = 1) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const AREA = { w: 800, h: 600 };

const leaf = (over: Partial<Leaf> = {}): Leaf => ({
  x: 100,
  y: 100,
  size: 30,
  speed: 40,
  sway: 1,
  drift: 10,
  phase: 0,
  angle: 0,
  spin: 0.5,
  alpha: 0.8,
  colour: "#e0782a",
  ...over,
});

describe("how many leaves", () => {
  it("gives a phone a few and caps a big screen", () => {
    expect(leafCount({ w: 375, h: 700 })).toBeGreaterThanOrEqual(3);
    expect(leafCount({ w: 375, h: 700 })).toBeLessThanOrEqual(5);
    expect(leafCount({ w: 3840, h: 2160 })).toBe(LEAF_CONFIG.maxLeaves);
  });

  it("is none for an empty area", () => {
    expect(leafCount({ w: 0, h: 800 })).toBe(0);
  });
});

describe("a new leaf", () => {
  it("starts inside the area, with a size, speed and opacity from one depth layer", () => {
    const rand = seeded(7);
    for (let i = 0; i < 200; i++) {
      const l = createLeaf(AREA, rand);
      expect(l.x).toBeGreaterThanOrEqual(0);
      expect(l.x).toBeLessThanOrEqual(800);
      expect(l.y).toBeGreaterThanOrEqual(0);
      expect(l.y).toBeLessThanOrEqual(600);
      const layer = LEAF_CONFIG.layers.find((k) => l.size >= k.size[0] && l.size <= k.size[1]);
      expect(layer).toBeDefined();
      expect(l.speed).toBeGreaterThanOrEqual(layer!.speed[0]);
      expect(l.speed).toBeLessThanOrEqual(layer!.speed[1]);
      expect(l.alpha).toBeGreaterThanOrEqual(layer!.alpha[0]);
      expect(l.alpha).toBeLessThanOrEqual(layer!.alpha[1]);
      expect(LEAF_CONFIG.colours).toContain(l.colour);
      expect(l.spin).toBeGreaterThanOrEqual(LEAF_CONFIG.spin[0]);
      expect(l.spin).toBeLessThanOrEqual(LEAF_CONFIG.spin[1]);
    }
  });
});

describe("a leaf falling", () => {
  it("moves down by its speed and turns by its spin", () => {
    const l = leaf();
    stepLeaf(l, 0.5, AREA, null, seeded());
    expect(l.y).toBeCloseTo(120);
    expect(l.angle).toBeCloseTo(0.25);
  });

  it("stays put for a zero step", () => {
    const l = leaf();
    stepLeaf(l, 0, AREA, null, seeded());
    expect([l.x, l.y, l.angle]).toEqual([100, 100, 0]);
  });

  it("goes back above the top once below the bottom", () => {
    const l = leaf({ y: 600 + 30 + 1 });
    stepLeaf(l, 0.016, AREA, null, seeded());
    expect(l.y).toBe(-30);
  });

  it("comes in from the other side after leaving by one", () => {
    const right = leaf({ x: 800 + 31, speed: 0, drift: 0 });
    stepLeaf(right, 0.016, AREA, null, seeded());
    expect(right.x).toBeLessThan(30);

    const left = leaf({ x: -31, speed: 0, drift: 0 });
    stepLeaf(left, 0.016, AREA, null, seeded());
    expect(left.x).toBeGreaterThan(770);
  });
});

describe("the clear zone", () => {
  const clear: ClearZone = { x: 400, y: 300, hw: 180, hh: 100 };

  const run = (l: Leaf) => {
    for (let i = 0; i < 20; i++) stepLeaf(l, 0.05, AREA, clear, seeded());
    return l;
  };

  it("pushes a leaf sideways, away from the centre line", () => {
    const left = run(leaf({ x: 390, y: 300, speed: 0, drift: 0 }));
    expect(left.x).toBeLessThan(390);
    const right = run(leaf({ x: 410, y: 300, speed: 0, drift: 0 }));
    expect(right.x).toBeGreaterThan(410);
  });

  it("starts most respawned leaves outside the zone", () => {
    const rand = seeded(11);
    let outside = 0;
    for (let i = 0; i < 300; i++) {
      const l = leaf({ y: 700, x: 400 });
      stepLeaf(l, 0.016, AREA, clear, rand);
      if (Math.abs(l.x - clear.x) >= clear.hw) outside++;
    }
    expect(outside / 300).toBeGreaterThanOrEqual(0.65);
  });

  it("copes with a zone wider than the area", () => {
    const wide: ClearZone = { x: 400, y: 300, hw: 2000, hh: 100 };
    const rand = seeded(5);
    for (let i = 0; i < 100; i++) {
      const l = leaf({ y: 700, x: 400 });
      stepLeaf(l, 0.016, AREA, wide, rand);
      expect(Number.isNaN(l.x)).toBe(false);
      expect(l.x).toBeGreaterThanOrEqual(0);
      expect(l.x).toBeLessThanOrEqual(800);
    }
  });
});
