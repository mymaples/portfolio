import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mountScene, SCENES } from "./__fixtures__/scene-harness";
import { THEME_SWITCHING_ATTR } from "./theme";

describe.each(SCENES)("the %s when the theme changes", (_, load) => {
  let scene: Awaited<ReturnType<typeof mountScene>>;

  beforeEach(async () => {
    scene = await mountScene(load);
  });
  afterEach(() => scene.dispose());

  /** The first flake or leaf in the next frame, 16 ms on. */
  const paint = () => scene.frame()[0];
  /** Changes the theme and lets the scene notice. */
  const changeTheme = async (switching: string | null) => {
    if (switching) scene.root.setAttribute(THEME_SWITCHING_ATTR, switching);
    scene.root.dataset.theme = "light";
    await new Promise((resolve) => setTimeout(resolve, 20));
  };
  /** How the same flake or leaf ends up in the light theme. */
  const settled = () => {
    let last = paint();
    for (let i = 0; i < 500; i++) last = paint();
    return last;
  };

  it("shows the new theme's colour from the next frame", async () => {
    paint();
    await changeTheme(null);
    const first = paint();
    const end = settled();
    expect(first.fill).toBe(end.fill);
    expect(first.alpha).toBeCloseTo(end.alpha, 5);
  });

  it("eases to it while the theme switch animates", async () => {
    const before = paint();
    await changeTheme("fade");
    const first = paint();
    const end = settled();
    expect(Math.abs(first.alpha - before.alpha)).toBeLessThan(Math.abs(end.alpha - before.alpha) / 2);
  });
});
