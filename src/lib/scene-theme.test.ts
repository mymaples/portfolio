import { Window } from "happy-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { THEME_SWITCHING_ATTR } from "./theme";

/** How the first flake or leaf of a frame is painted. */
interface Paint {
  fill: string;
  alpha: number;
}

describe.each([
  // Imported on demand, as on the page (ADR-0004).
  ["snow", async () => (await import("./snow/scene")).startSnowScene],
  ["leaves", async () => (await import("./maple/scene")).startMapleScene],
] as const)("the %s when the theme changes", (_, load) => {
  let root: HTMLElement;
  let scene: { dispose(): void };
  let painted: Paint[];
  let nextFrame: FrameRequestCallback | undefined;
  let now: number;

  beforeEach(async () => {
    const window = new Window();
    root = window.document.documentElement as unknown as HTMLElement;
    root.dataset.theme = "dark";
    now = 0;
    const observer = class {
      observe() {}
      disconnect() {}
    };
    vi.stubGlobal("window", window);
    vi.stubGlobal("document", window.document);
    vi.stubGlobal("MutationObserver", window.MutationObserver);
    vi.stubGlobal("IntersectionObserver", observer);
    vi.stubGlobal("ResizeObserver", observer);
    vi.stubGlobal("Path2D", class {
      moveTo() {}
      lineTo() {}
      quadraticCurveTo() {}
      bezierCurveTo() {}
      closePath() {}
      addPath() {}
    });
    vi.stubGlobal("performance", { now: () => now });
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
      nextFrame = cb;
      return 1;
    });
    vi.stubGlobal("cancelAnimationFrame", () => {
      nextFrame = undefined;
    });

    const context = {
      fillStyle: "",
      globalAlpha: 1,
      clearRect: () => void (painted = []),
      setTransform() {},
      beginPath() {},
      arc() {},
      fill() {
        painted.push({ fill: this.fillStyle, alpha: this.globalAlpha });
      },
    };
    window.HTMLCanvasElement.prototype.getContext = (() => context) as never;
    const container = window.document.createElement("div") as unknown as HTMLElement;
    Object.defineProperties(container, { clientWidth: { value: 800 }, clientHeight: { value: 600 } });
    scene = (await load())(container);
  });
  afterEach(() => {
    scene.dispose();
    vi.unstubAllGlobals();
  });

  /** The first flake or leaf in the next frame, 16 ms on. */
  const paint = () => {
    now += 16;
    nextFrame?.(now);
    return painted[0];
  };
  /** Changes the theme and lets the scene notice. */
  const changeTheme = async (switching: string | null) => {
    if (switching) root.setAttribute(THEME_SWITCHING_ATTR, switching);
    root.dataset.theme = "light";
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
