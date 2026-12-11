import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { mapleOutline } from "./outline";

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
});

describe("the Backdrop scenes stay behind a dynamic import (ADR-0004)", () => {
  const files = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? files(join(dir, e.name)) : /\.(ts|astro)$/.test(e.name) ? [join(dir, e.name)] : [],
    );

  it("no file in src imports three", () => {
    const importers = files("src").filter((f) => /from\s+["']three["']/.test(readFileSync(f, "utf8")));
    expect(importers).toEqual([]);
  });

  it("reaches each scene only through a dynamic import", () => {
    for (const scene of ["maple/scene", "snow/scene"]) {
      const importers = files("src").filter((f) => readFileSync(f, "utf8").includes(scene));
      expect(importers.length).toBeGreaterThan(0);
      for (const f of importers) {
        expect(readFileSync(f, "utf8")).not.toMatch(new RegExp(`^\\s*import[^(]*${scene}`, "m"));
      }
    }
  });
});
