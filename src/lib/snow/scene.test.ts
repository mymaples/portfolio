import { describe, expect, it } from "vitest";
import { createFlake, flakeCount, SNOW_CONFIG, stepFlake, type Flake } from "./scene";

/** A repeatable stand-in for Math.random. */
function seeded(seed = 1) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const flake = (over: Partial<Flake> = {}): Flake => ({
  x: 100,
  y: 100,
  r: 2,
  speed: 40,
  sway: 1,
  drift: 10,
  phase: 0,
  alpha: 0.8,
  ...over,
});

describe("how many flakes", () => {
  it("grows with the area", () => {
    expect(flakeCount(375, 700)).toBeLessThan(flakeCount(1280, 800));
  });

  it("gives a phone a few dozen and caps a big screen", () => {
    expect(flakeCount(375, 700)).toBeGreaterThanOrEqual(30);
    expect(flakeCount(375, 700)).toBeLessThanOrEqual(70);
    expect(flakeCount(3840, 2160)).toBe(SNOW_CONFIG.maxFlakes);
  });

  it("is none for an empty area", () => {
    expect(flakeCount(0, 800)).toBe(0);
  });
});

describe("a new flake", () => {
  it("starts inside the area, with a size and speed from one depth layer", () => {
    const rand = seeded(7);
    for (let i = 0; i < 200; i++) {
      const f = createFlake(rand, 800, 600);
      expect(f.x).toBeGreaterThanOrEqual(0);
      expect(f.x).toBeLessThanOrEqual(800);
      expect(f.y).toBeGreaterThanOrEqual(0);
      expect(f.y).toBeLessThanOrEqual(600);
      const layer = SNOW_CONFIG.layers.find((l) => f.r >= l.r[0] && f.r <= l.r[1]);
      expect(layer).toBeDefined();
      expect(f.speed).toBeGreaterThanOrEqual(layer!.speed[0]);
      expect(f.speed).toBeLessThanOrEqual(layer!.speed[1]);
    }
  });

  it("makes nearer (bigger) flakes fall faster than far ones on average", () => {
    const rand = seeded(3);
    const flakes = Array.from({ length: 600 }, () => createFlake(rand, 800, 600));
    const far = flakes.filter((f) => f.r <= SNOW_CONFIG.layers[0].r[1]);
    const near = flakes.filter((f) => f.r >= SNOW_CONFIG.layers[2].r[0]);
    const avg = (fs: Flake[]) => fs.reduce((sum, f) => sum + f.speed, 0) / fs.length;
    expect(avg(near)).toBeGreaterThan(avg(far));
  });
});

describe("a flake falling", () => {
  it("moves down by its speed", () => {
    const f = flake();
    stepFlake(f, 0.5, 800, 600, seeded());
    expect(f.y).toBeCloseTo(120);
  });

  it("drifts sideways as it falls", () => {
    const f = flake({ phase: Math.PI / 2 });
    stepFlake(f, 0.1, 800, 600, seeded());
    expect(f.x).not.toBe(100);
  });

  it("goes back above the top once below the bottom", () => {
    const f = flake({ y: 601 + 2 });
    stepFlake(f, 0.016, 800, 600, seeded());
    expect(f.y).toBeLessThan(0);
    expect(f.x).toBeGreaterThanOrEqual(0);
    expect(f.x).toBeLessThanOrEqual(800);
  });

  it("wraps across the left and right edges", () => {
    const left = flake({ x: -3, speed: 0, drift: 0 });
    stepFlake(left, 0.016, 800, 600, seeded());
    expect(left.x).toBeGreaterThan(790);

    const right = flake({ x: 803, speed: 0, drift: 0 });
    stepFlake(right, 0.016, 800, 600, seeded());
    expect(right.x).toBeLessThan(10);
  });
});
