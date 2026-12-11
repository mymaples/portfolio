/**
 * The "should the Backdrop load?" decision (ADR-0001), and the island that
 * runs it. Three.js may be fetched only when every check passes; otherwise
 * only the Backdrop fallback is shown.
 */

/** The narrowest viewport, in CSS px, that gets the animated Backdrop. */
export const BACKDROP_MIN_VIEWPORT_WIDTH = 768;

/** What the decision looks at. */
export interface BackdropConditions {
  /** Viewport width in CSS px, as media queries see it. */
  viewportWidth: number;
  prefersReducedMotion: boolean;
  saveData: boolean;
  webglSupported: boolean;
}

/**
 * Pure: true only when the viewport is at least 768px wide, reduced motion is
 * off, Save-Data is off and WebGL is available. The checks run in that order
 * and stop at the first failure, so a lazily probed `webglSupported` (see
 * `readBackdropConditions`) is only evaluated when everything else passes.
 */
export function shouldLoadBackdrop(c: BackdropConditions): boolean {
  return (
    c.viewportWidth >= BACKDROP_MIN_VIEWPORT_WIDTH && !c.prefersReducedMotion && !c.saveData && c.webglSupported
  );
}

/**
 * Pure: whether the winter snow (ADR-0003) may run. It is Canvas 2D, not
 * WebGL, so it runs on phones too and never looks at `webglSupported`; it
 * still stays off with reduced motion or Save-Data.
 */
export function shouldLoadSnow(c: BackdropConditions): boolean {
  return !c.prefersReducedMotion && !c.saveData;
}

/** The browser APIs the conditions are read from; tests pass a fake. */
export interface BackdropEnvironment {
  innerWidth: number;
  matchMedia(query: string): { matches: boolean };
  navigator: { connection?: { saveData?: boolean } };
  document: { createElement(tag: "canvas"): Pick<HTMLCanvasElement, "getContext"> };
}

/** Whether the browser can create a WebGL context. Never throws. */
export function supportsWebGL(env: Pick<BackdropEnvironment, "document">): boolean {
  try {
    const canvas = env.document.createElement("canvas");
    const gl = (canvas.getContext("webgl2") ?? canvas.getContext("webgl")) as WebGLRenderingContext | null;
    if (!gl) return false;
    // Hand the probe's context back straight away; the scene creates its own.
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

/**
 * Reads the conditions from the browser. `webglSupported` is a getter, so the
 * comparatively costly WebGL probe only runs if `shouldLoadBackdrop` gets that
 * far (it never does on a phone).
 */
export function readBackdropConditions(env: BackdropEnvironment): BackdropConditions {
  return {
    viewportWidth: env.innerWidth,
    prefersReducedMotion: env.matchMedia("(prefers-reduced-motion: reduce)").matches,
    saveData: env.navigator.connection?.saveData === true,
    get webglSupported() {
      return supportsWebGL(env);
    },
  };
}

/**
 * The island's state, written to `data-backdrop` on its element:
 * - `fallback`: a check failed (or the scene failed or lost its GPU context);
 *   only the fallback image shows, for good.
 * - `loading`: every check passed; the scene is being fetched. The fallback
 *   stays visible until the scene reports its first frame.
 * - `ready`: the scene drew its first frame and now shows over the fallback.
 *   Set by the scene itself, not by `runBackdropIsland`.
 */
export type BackdropState = "fallback" | "loading" | "ready";

/**
 * Loads and starts the animated scene in `container`. Must import Three.js
 * dynamically, so it is fetched only after the decision passes.
 */
export type SceneLoader = (container: HTMLElement) => Promise<void>;

/** Loads nothing: the island's default, for tests. */
export const noScene: SceneLoader = async () => {};

/**
 * The real scene: sugar maple leaves (src/lib/maple/scene.ts). Three.js and
 * the scene are a separate chunk, fetched only when this runs. Leaves are
 * steered clear of `clearElement` (the name and headline).
 */
export function mapleScene(clearElement?: Element | null): SceneLoader {
  return async (container) => {
    const { startMapleScene } = await import("./maple/scene");
    startMapleScene(container, { clearElement });
  };
}

/**
 * The winter scene: falling snow on a 2D canvas (src/lib/snow/scene.ts). A
 * separate, small chunk with no Three.js, fetched only when this runs.
 */
export function snowScene(): SceneLoader {
  return async (container) => {
    const { startSnowScene } = await import("./snow/scene");
    startSnowScene(container);
  };
}

/**
 * Runs the decision for the Backdrop island in `container`, and loads the
 * scene only if it passes. The decision is `shouldLoadBackdrop` (the leaves)
 * unless another is given, such as `shouldLoadSnow`. A scene that fails to
 * load leaves the fallback. Returns the state the island settled on.
 */
export async function runBackdropIsland(
  container: HTMLElement,
  conditions: BackdropConditions,
  loadScene: SceneLoader = noScene,
  shouldLoad: (c: BackdropConditions) => boolean = shouldLoadBackdrop,
): Promise<Exclude<BackdropState, "ready">> {
  if (!shouldLoad(conditions)) {
    container.dataset.backdrop = "fallback";
    return "fallback";
  }
  container.dataset.backdrop = "loading";
  try {
    await loadScene(container);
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
