import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { frameSeconds, MAX_FRAME_SECONDS, startSceneLoop } from "./scene-loop";

describe("frameSeconds", () => {
  it("turns milliseconds into seconds", () => {
    expect(frameSeconds(1016, 1000)).toBeCloseTo(0.016);
  });

  it("caps a long gap, so a scene doesn't jump after a stall", () => {
    expect(frameSeconds(5000, 1000)).toBe(MAX_FRAME_SECONDS);
  });

  it("never goes backwards when the frame's time is before the last one", () => {
    expect(frameSeconds(999, 1000)).toBe(0);
  });
});

describe("startSceneLoop", () => {
  let frames: FrameRequestCallback[];
  let onIntersect: (entries: { isIntersecting: boolean }[]) => void;
  let disconnected: boolean;
  let hidden: boolean;
  let visibilityListeners: (() => void)[];

  beforeEach(() => {
    frames = [];
    disconnected = false;
    hidden = false;
    visibilityListeners = [];
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => frames.push(cb));
    vi.stubGlobal("cancelAnimationFrame", (id: number) => {
      delete frames[id - 1];
    });
    vi.stubGlobal("performance", { now: () => 1000 });
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(cb: typeof onIntersect) {
          onIntersect = cb;
        }
        observe() {}
        disconnect() {
          disconnected = true;
        }
      },
    );
    vi.stubGlobal("document", {
      get hidden() {
        return hidden;
      },
      addEventListener: (_: string, cb: () => void) => visibilityListeners.push(cb),
      removeEventListener: (_: string, cb: () => void) => {
        visibilityListeners = visibilityListeners.filter((l) => l !== cb);
      },
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  /** Runs the newest pending frame at `now`. */
  const tick = (now: number) => {
    const cb = frames[frames.length - 1];
    cb?.(now);
  };
  const pending = () => frames.filter(Boolean).length;

  it("runs straight away and hands each frame its step in seconds", () => {
    const frame = vi.fn();
    const loop = startSceneLoop({} as Element, frame);

    expect(loop.running).toBe(true);
    tick(1016);
    expect(frame).toHaveBeenCalledWith(expect.closeTo(0.016));
  });

  it("stops off-screen and starts again on screen", () => {
    const loop = startSceneLoop({} as Element, vi.fn());

    onIntersect([{ isIntersecting: false }]);
    expect(loop.running).toBe(false);
    expect(pending()).toBe(0);

    onIntersect([{ isIntersecting: true }]);
    expect(loop.running).toBe(true);
  });

  it("stops while the tab is hidden", () => {
    const loop = startSceneLoop({} as Element, vi.fn());

    hidden = true;
    visibilityListeners.forEach((l) => l());
    expect(loop.running).toBe(false);

    hidden = false;
    visibilityListeners.forEach((l) => l());
    expect(loop.running).toBe(true);
  });

  it("stops for good when disposed, and lets go of its listeners", () => {
    const loop = startSceneLoop({} as Element, vi.fn());
    loop.dispose();

    expect(loop.running).toBe(false);
    expect(disconnected).toBe(true);
    expect(visibilityListeners).toEqual([]);
    onIntersect([{ isIntersecting: true }]);
    expect(loop.running).toBe(false);
  });
});
