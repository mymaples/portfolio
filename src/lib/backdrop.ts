/**
 * The "should the Backdrop load?" decision (ADR-0004), and the island that
 * runs it. Both scenes are Canvas 2D and share this one decision; a scene's
 * code is fetched only when it passes, otherwise only the Backdrop fallback
 * is shown.
 */

/** What the decision looks at. */
export interface BackdropConditions {
  prefersReducedMotion: boolean;
  saveData: boolean;
}

/** Pure: true when neither reduced motion nor Save-Data is set. */
export function shouldLoadBackdrop(c: BackdropConditions): boolean {
  return !c.prefersReducedMotion && !c.saveData;
}

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

/** The browser APIs the conditions are read from; tests pass a fake. */
export interface BackdropEnvironment {
  matchMedia(query: string): {
    readonly matches: boolean;
    addEventListener(type: "change", listener: () => void): void;
  };
  navigator: { connection?: { saveData?: boolean } };
}

/** Reads the conditions from the browser. */
export function readBackdropConditions(env: BackdropEnvironment): BackdropConditions {
  return {
    prefersReducedMotion: env.matchMedia(REDUCED_MOTION_QUERY).matches,
    saveData: env.navigator.connection?.saveData === true,
  };
}

/**
 * The island's state, written to `data-backdrop` on its element:
 * - `fallback`: a check failed, the scene failed to load, or the Visitor turned
 *   on reduced motion; only the fallback image shows, for good.
 * - `loading`: every check passed; the scene is being fetched. Where a scene is
 *   expected, the plain sky shows from first paint (Backdrop.astro CSS).
 * - `ready`: the scene drew its first frame and now shows over the fallback.
 *   Set by the scene itself, not by `runBackdropIsland`.
 */
export type BackdropState = "fallback" | "loading" | "ready";

/** A scene that has started. */
export interface RunningScene {
  /** Stops the scene for good and removes its canvas. */
  dispose(): void;
}

/** A scene the island can show. */
export interface Scene {
  /**
   * Fetches the scene's code and returns what starts it in a container. Must
   * import the code dynamically, so it is fetched only after the decision passes.
   */
  load(): Promise<(container: HTMLElement) => RunningScene>;
}

/**
 * The leaves: sugar maple leaves on a 2D canvas (src/lib/maple/scene.ts),
 * under ADR-0004. Leaves are steered clear of `clearElement` (the name and
 * headline).
 */
export function mapleScene(clearElement?: Element | null): Scene {
  return {
    async load() {
      const { startMapleScene } = await import("./maple/scene");
      return (container) => startMapleScene(container, { clearElement });
    },
  };
}

/** The snow: falling snow on a 2D canvas (src/lib/snow/scene.ts), under ADR-0003. */
export function snowScene(): Scene {
  return {
    async load() {
      const { startSnowScene } = await import("./snow/scene");
      return startSnowScene;
    },
  };
}

/**
 * Runs the load decision for the Backdrop island in `container` once the page
 * is `usable`, and loads `scene` only if it passes. A scene that fails to load
 * leaves the fallback. Returns the state the island settled on.
 *
 * Reduced motion turned on at any time after this call stops the scene, or
 * keeps it from starting, and shows the fallback at once. Turning it off again
 * changes nothing until the page is reloaded.
 */
export async function runBackdropIsland(
  container: HTMLElement,
  env: BackdropEnvironment,
  scene: Scene,
  usable: Promise<void>,
): Promise<Exclude<BackdropState, "ready">> {
  let running: RunningScene | undefined;
  let stopped = false;
  const showFallback = () => {
    stopped = true;
    running?.dispose();
    container.dataset.backdrop = "fallback";
    return "fallback" as const;
  };
  const reducedMotion = env.matchMedia(REDUCED_MOTION_QUERY);
  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches) showFallback();
  });

  await usable;
  if (stopped || !shouldLoadBackdrop(readBackdropConditions(env))) return showFallback();
  container.dataset.backdrop = "loading";
  try {
    const start = await scene.load();
    if (stopped) return "fallback";
    running = start(container);
    return "loading";
  } catch {
    return showFallback();
  }
}

/**
 * Calls `task` once the page is usable: after `load`, when the main thread is
 * next idle. This is what Astro's `client:idle` does for framework islands;
 * the Portfolio has no UI framework, so the Backdrop island schedules itself.
 */
export function whenPageIsUsable(task: () => void, win: Window = window): void {
  const idle = () => {
    // Safari has no requestIdleCallback.
    if (typeof win.requestIdleCallback === "function") win.requestIdleCallback(() => task(), { timeout: 2000 });
    else win.setTimeout(task, 200);
  };
  if (win.document.readyState === "complete") idle();
  else win.addEventListener("load", idle, { once: true });
}
