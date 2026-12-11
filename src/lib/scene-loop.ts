/**
 * The animation loop the Backdrop's scenes share (ADR-0003, ADR-0004): it
 * runs only while the scene is on screen and the tab is visible.
 */

/** The longest step a frame may take, in seconds, so a stall never makes a scene jump. */
export const MAX_FRAME_SECONDS = 0.05;

/**
 * Pure: the seconds between `last` and `now` (both in ms), between 0 and
 * `MAX_FRAME_SECONDS`. A frame's timestamp can be slightly earlier than a
 * `performance.now()` taken when the loop started, so it is floored at 0.
 */
export function frameSeconds(now: number, last: number): number {
  return Math.min(MAX_FRAME_SECONDS, Math.max(0, (now - last) / 1000));
}

export interface SceneLoop {
  /** Whether frames are running now. A paused scene redraws itself when it changes. */
  readonly running: boolean;
  /** Stops the loop for good. */
  dispose(): void;
}

/**
 * Calls `frame` with each frame's step in seconds while `container` is on
 * screen and the tab is visible. Starts at once.
 */
export function startSceneLoop(container: Element, frame: (dt: number) => void): SceneLoop {
  let rafId = 0;
  let last = 0;
  let onScreen = true;
  let disposed = false;

  const run = (now: number) => {
    rafId = requestAnimationFrame(run);
    const dt = frameSeconds(now, last);
    last = now;
    frame(dt);
  };
  const sync = () => {
    const go = onScreen && !document.hidden && !disposed;
    if (go && !rafId) {
      last = performance.now();
      rafId = requestAnimationFrame(run);
    } else if (!go && rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const intersection = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    sync();
  });
  intersection.observe(container);
  document.addEventListener("visibilitychange", sync);
  sync();

  return {
    get running() {
      return rafId !== 0;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      sync();
      intersection.disconnect();
      document.removeEventListener("visibilitychange", sync);
    },
  };
}
