import { Window } from "happy-dom";
import { vi } from "vitest";

/** How one flake or leaf is painted, and where. */
export interface Paint {
  fill: string;
  alpha: number;
  x: number;
  y: number;
}

type StartScene = (container: HTMLElement) => { dispose(): void };

/** Both Backdrop scenes, for `describe.each`. Imported on demand, as on the page (ADR-0004). */
export const SCENES = [
  ["snow", async (): Promise<StartScene> => (await import("../snow/scene")).startSnowScene],
  ["leaves", async (): Promise<StartScene> => (await import("../maple/scene")).startMapleScene],
] as const;

/**
 * Starts a scene in an 800 by 600 container, in the dark theme, on a stand-in
 * canvas that keeps what is painted on it. As in a browser, setting the
 * canvas's size clears it. Undo with `dispose`.
 */
export async function mountScene(load: () => Promise<StartScene>) {
  const window = new Window();
  const root = window.document.documentElement as unknown as HTMLElement;
  root.dataset.theme = "dark";
  const size = { w: 800, h: 600 };
  let now = 0;
  let hidden = false;
  let nextFrame: FrameRequestCallback | undefined;
  let onResize = () => {};
  let painted: Paint[] = [];

  Object.defineProperty(window.document, "hidden", { get: () => hidden });
  vi.stubGlobal("window", window);
  vi.stubGlobal("document", window.document);
  vi.stubGlobal("MutationObserver", window.MutationObserver);
  vi.stubGlobal("IntersectionObserver", class {
    observe() {}
    disconnect() {}
  });
  vi.stubGlobal("ResizeObserver", class {
    constructor(callback: () => void) {
      onResize = callback;
    }
    observe() {}
    disconnect() {}
  });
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

  // The leaves are placed by the transform, the flakes by their arc.
  let origin = { x: 0, y: 0 };
  let point = { x: 0, y: 0 };
  const context = {
    fillStyle: "",
    globalAlpha: 1,
    clearRect: () => void (painted = []),
    setTransform: (_a: number, _b: number, _c: number, _d: number, x: number, y: number) => void (origin = { x, y }),
    beginPath() {},
    arc: (x: number, y: number) => void (point = { x, y }),
    fill() {
      painted.push({ fill: this.fillStyle, alpha: this.globalAlpha, x: origin.x + point.x, y: origin.y + point.y });
    },
  };
  const canvas = window.HTMLCanvasElement.prototype;
  canvas.getContext = (() => context) as never;
  for (const side of ["width", "height"]) {
    Object.defineProperty(canvas, side, { get: () => 0, set: () => void (painted = []) });
  }

  const container = window.document.createElement("div") as unknown as HTMLElement;
  Object.defineProperties(container, { clientWidth: { get: () => size.w }, clientHeight: { get: () => size.h } });
  const scene = (await load())(container);

  return {
    root,
    container,
    /** What the canvas shows now. */
    shown: () => painted,
    /** Runs the next frame, 16 ms on, if the scene is running, and returns what the canvas shows. */
    frame() {
      now += 16;
      nextFrame?.(now);
      return painted;
    },
    /** Gives the container a new size and tells the scene, as the browser does between a frame and its paint. */
    resize(w: number, h: number) {
      Object.assign(size, { w, h });
      onResize();
    },
    /** Pauses the scene by hiding the tab. */
    hideTab() {
      hidden = true;
      window.document.dispatchEvent(new window.Event("visibilitychange"));
    },
    dispose() {
      scene.dispose();
      vi.unstubAllGlobals();
    },
  };
}
