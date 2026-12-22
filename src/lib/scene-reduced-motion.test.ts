import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { backdropEnvironment } from "./__fixtures__/backdrop-environment";
import { mountScene } from "./__fixtures__/scene-harness";
import { mapleScene, runBackdropIsland, snowScene } from "./backdrop";

describe.each([
  ["snow", snowScene],
  ["leaves", mapleScene],
])("the %s when reduced motion is turned on while it runs", (_, scene) => {
  let page: Awaited<ReturnType<typeof mountScene>>;
  let setReducedMotion: (on: boolean) => void;

  beforeEach(async () => {
    const browser = backdropEnvironment();
    setReducedMotion = browser.setReducedMotion;
    let settled: Promise<unknown> | undefined;
    // The island starts the scene here, as on the page, so only the island can stop it.
    page = await mountScene(async () => (container) => {
      settled = runBackdropIsland(container, browser.env, scene(), Promise.resolve());
      return { dispose() {} };
    });
    await settled;
    page.frame();
  });
  afterEach(() => page.dispose());

  const canvas = () => page.container.querySelector("canvas");

  it("gives way to the fallback at once, and draws no more", () => {
    expect(page.container.dataset.backdrop).toBe("ready");
    expect(canvas()).not.toBeNull();

    setReducedMotion(true);
    expect(page.container.dataset.backdrop).toBe("fallback");
    expect(canvas()).toBeNull();

    const last = page.shown();
    expect(page.frame()).toBe(last);
  });

  it("stays stopped when reduced motion is turned off again", () => {
    setReducedMotion(true);
    setReducedMotion(false);
    page.frame();
    expect(page.container.dataset.backdrop).toBe("fallback");
    expect(canvas()).toBeNull();
  });
});
