import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { mapleOutline, rng, veinPaths } from "./outline";

describe("the sugar maple outline", () => {
  const outline = mapleOutline();

  it("has five lobe tips, the terminal one straight up from the petiole", () => {
    const tips = outline.marks.filter((m) => m.type === "P");
    expect(tips).toHaveLength(5);
    expect(tips.some((t) => Math.abs(t.x) < 1e-9 && t.y === 1)).toBe(true);
  });

  it("has sharp teeth, mirrored across the midrib", () => {
    const teeth = outline.marks.filter((m) => m.type === "T");
    expect(teeth.length).toBeGreaterThan(0);
    for (const t of teeth.filter((m) => m.x > 0)) {
      expect(teeth.some((m) => Math.abs(m.x + t.x) < 1e-9 && Math.abs(m.y - t.y) < 1e-9)).toBe(true);
    }
  });

  it("is a closed, finely sampled polygon starting at the petiole", () => {
    expect(outline.pts[0]).toEqual([0, 0]);
    for (let i = 0; i < outline.pts.length; i++) {
      const [ax, ay] = outline.pts[i];
      const [bx, by] = outline.pts[(i + 1) % outline.pts.length];
      expect(Math.hypot(bx - ax, by - ay)).toBeLessThanOrEqual(0.03 + 1e-9);
    }
  });

  it("has a primary vein to every lobe tip and a secondary to every tooth", () => {
    const veins = veinPaths(outline);
    expect(veins.primary).toHaveLength(5);
    expect(veins.secondary).toHaveLength(outline.marks.filter((m) => m.type === "T").length);
  });
});

describe("the seeded random generator", () => {
  it("repeats for a seed and stays in [0, 1)", () => {
    const a = rng(739465);
    const b = rng(739465);
    for (let i = 0; i < 100; i++) {
      const v = a();
      expect(v).toBe(b());
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});

describe("Three.js stays behind the dynamic import (ADR-0001)", () => {
  const files = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? files(join(dir, e.name)) : /\.(ts|astro)$/.test(e.name) ? [join(dir, e.name)] : [],
    );

  it("is statically imported only by the scene module", () => {
    const importers = files("src").filter((f) => /from\s+["']three["']/.test(readFileSync(f, "utf8")));
    expect(importers.map((f) => f.replaceAll("\\", "/"))).toEqual(["src/lib/maple/scene.ts"]);
  });

  it("is reached only through a dynamic import of the scene", () => {
    const sceneImports = files("src").filter((f) => /["']\.\/maple\/scene["']|maple\/scene/.test(readFileSync(f, "utf8")));
    for (const f of sceneImports) {
      expect(readFileSync(f, "utf8")).not.toMatch(/^\s*import[^(]*maple\/scene/m);
    }
  });
});
