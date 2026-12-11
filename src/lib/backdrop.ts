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

/** The browser APIs the conditions are read from; tests pass a fake. */
export interface BackdropEnvironment {
  matchMedia(query: string): { matches: boolean };
  navigator: { connection?: { saveData?: boolean } };
}

/** Reads the conditions from the browser. */
export function readBackdropConditions(env: BackdropEnvironment): BackdropConditions {
  return {
    prefersReducedMotion: env.matchMedia("(prefers-reduced-motion: reduce)").matches,
    saveData: env.navigator.connection?.saveData === true,
  };
}

/**
 * The island's state, written to `data-backdrop` on its element:
 * - `fallback`: a check failed, or the scene failed to load;
 *   only the fallback image shows, for good.
 * - `loading`: every check passed; the scene is being fetched. Where a scene is
 *   expected, the plain sky shows from first paint (Backdrop.astro CSS).
 * - `ready`: the scene drew its first frame and now shows over the fallback.
 *   Set by the scene itself, not by `runBackdropIsland`.
 */
export type BackdropState = "fallback" | "loading" | "ready";

/** A scene the island can show. */
export interface Scene {
  /**
   * Loads and starts the scene in `container`. Must import the scene's code
   * dynamically, so it is fetched only after the decision passes.
   */
  load(container: HTMLElement): Promise<void>;
}

/**
 * The leaves: sugar maple leaves on a 2D canvas (src/lib/maple/scene.ts),
 * under ADR-0004. Leaves are steered clear of `clearElement` (the name and
 * headline).
 */
export function mapleScene(clearElement?: Element | null): Scene {
  return {
    async load(container) {
      const { startMapleScene } = await import("./maple/scene");
      startMapleScene(container, { clearElement });
    },
  };
}

/** The snow: falling snow on a 2D canvas (src/lib/snow/scene.ts), under ADR-0003. */
export function snowScene(): Scene {
  return {
    async load(container) {
      const { startSnowScene } = await import("./snow/scene");
      startSnowScene(container);
    },
  };
}

/**
 * Runs the load decision for the Backdrop island in `container`, and loads
 * `scene` only if it passes. A scene that fails to load leaves the
 * fallback. Returns the state the island settled on.
 */
export async function runBackdropIsland(
  container: HTMLElement,
  conditions: BackdropConditions,
  scene: Scene,
): Promise<Exclude<BackdropState, "ready">> {
  if (!shouldLoadBackdrop(conditions)) {
    container.dataset.backdrop = "fallback";
    return "fallback";
  }
  container.dataset.backdrop = "loading";
  try {
    await scene.load(container);
    return "loading";
  } catch {
    container.dataset.backdrop = "fallback";
    return "fallback";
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
