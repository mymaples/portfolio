import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mountScene, SCENES } from "./__fixtures__/scene-harness";

describe.each(SCENES)("the %s when its size changes", (_, load) => {
  let scene: Awaited<ReturnType<typeof mountScene>>;

  beforeEach(async () => {
    scene = await mountScene(load);
  });
  afterEach(() => scene.dispose());

  /** Halves the width, and checks each flake or leaf left is where it was, relative to the size. */
  const expectSamePlacesAtHalfWidth = () => {
    const before = scene.shown();
    scene.resize(400, 600);
    const after = scene.shown();
    expect(after.length).toBeGreaterThan(0);
    after.forEach((paint, i) => {
      expect(paint.x).toBeCloseTo(before[i].x / 2, 5);
      expect(paint.y).toBeCloseTo(before[i].y, 5);
    });
  };

  it("is drawn again at once while it runs, without moving on", () => {
    scene.frame();
    expectSamePlacesAtHalfWidth();
  });

  it("is drawn again at once while it is paused", () => {
    scene.frame();
    scene.hideTab();
    expectSamePlacesAtHalfWidth();
  });

  it("is ready only once something is drawn", () => {
    expect(scene.shown()).toEqual([]);
    expect(scene.container.dataset.backdrop).toBeUndefined();

    scene.resize(400, 600);
    expect(scene.shown().length).toBeGreaterThan(0);
    expect(scene.container.dataset.backdrop).toBe("ready");
  });
});
