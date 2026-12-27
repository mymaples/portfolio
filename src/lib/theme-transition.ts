import { currentTheme, savedTheme, THEME_SWITCHING_ATTR, toggleTheme, type Theme } from "./theme";
import { THEME_REVEAL_EVENT, type ThemeReveal } from "./transition-click";

/** Matches the colour transitions in global.css ([data-theme-switching]). */
const DURATION_MS = 600;
const EASING = "cubic-bezier(0.4, 0, 0.2, 1)";

/**
 * The radius a circle centred on (x, y) needs to cover a width × height box:
 * the distance to the farthest corner. (x, y) may lie outside the box.
 */
export function revealRadius(x: number, y: number, width: number, height: number): number {
  return Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
}

/**
 * How a theme switch is shown:
 * - `instant`: reduced motion, the theme just changes.
 * - `reveal`: the new theme grows over the whole page as a circle from the
 *   toggle (a View Transition), on pages without a live scene.
 * - `fade`: only the sky grows as a circle and the rest of the page fades
 *   its colours. Used without View Transitions, and while the Backdrop's
 *   scene runs: a View Transition shows a still snapshot outside its
 *   circle, which would freeze the snow or leaves, and lifting the scene
 *   out of the snapshot made the switch lag (clipping several full-screen
 *   layers every frame). Fade mode keeps everything live and smooth.
 */
export type SwitchMode = "instant" | "reveal" | "fade";

export function switchMode(reducedMotion: boolean, hasViewTransitions: boolean, liveScene: boolean): SwitchMode {
  if (reducedMotion) return "instant";
  return hasViewTransitions && !liveScene ? "reveal" : "fade";
}

/** A circle growing from `origin`'s centre to cover a box at (left, top), width × height. */
function circleFrom(origin: Element, box: { left: number; top: number; width: number; height: number }) {
  const button = origin.getBoundingClientRect();
  const x = button.left + button.width / 2 - box.left;
  const y = button.top + button.height / 2 - box.top;
  const r = revealRadius(x, y, box.width, box.height);
  return { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] };
}

/**
 * Grows the `next` theme's sky over the other one as a circle from `origin`,
 * for fade mode, where no View Transition grows one. Live, so the leaves
 * above it keep falling. Returns the cleanup, which also cuts the circle short.
 */
function growSky(next: Theme, origin: Element): () => void {
  const incoming = document.querySelector<HTMLElement>(`[data-sky="${next}"]`);
  const outgoing = document.querySelector<HTMLElement>(`[data-sky="${next === "light" ? "dark" : "light"}"]`);
  // Only where the sky is shown (not on the fallback image) and on screen.
  const sky = incoming?.getBoundingClientRect();
  if (!incoming || !outgoing || !sky || sky.width === 0 || sky.bottom <= 0) return () => {};

  // Keep the old sky showing underneath while the new one grows on top.
  outgoing.style.opacity = "1";
  outgoing.style.zIndex = "0";
  incoming.style.zIndex = "1";
  const reveal = incoming.animate(circleFrom(origin, sky), { duration: DURATION_MS, easing: EASING });
  return () => {
    reveal.cancel();
    for (const el of [incoming, outgoing]) {
      el.style.removeProperty("opacity");
      el.style.removeProperty("z-index");
    }
  };
}

let finishSwitch: (() => void) | undefined;

/** How many times a page brought back has taken the saved theme (initThemeRestore). */
let restores = 0;

/**
 * Switches the theme from the toggle button `origin`. The new theme grows
 * out of the button as a circle: over the whole page where View Transitions
 * exist and no Backdrop scene is running, otherwise over the Backdrop's sky
 * while the page's colours fade (global.css). With reduced motion the theme
 * switches at once. Returns the theme now applied.
 */
export function switchThemeFrom(origin: Element): Theme {
  const root = document.documentElement;
  finishSwitch?.();

  const storage = () => window.localStorage;
  const mode = switchMode(
    window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    typeof document.startViewTransition === "function",
    document.querySelector('[data-backdrop="ready"]') !== null,
  );
  if (mode === "instant") return toggleTheme(root, storage);

  // Set before the theme changes: in fade mode the colours then transition
  // from their current values; in reveal mode the View Transition styles are
  // on before the old page is captured.
  root.setAttribute(THEME_SWITCHING_ATTR, mode);

  let stopSky: () => void = () => {};
  let transition: ViewTransition | undefined;
  let circle: Animation | undefined;
  let timer: number | undefined;
  finishSwitch = () => {
    window.clearTimeout(timer);
    // Before the transition: Chromium 159 can crash the page when a transition ends with this still running.
    circle?.cancel();
    transition?.skipTransition();
    stopSky();
    root.removeAttribute(THEME_SWITCHING_ATTR);
    finishSwitch = undefined;
  };
  const finish = finishSwitch;

  if (mode === "fade") {
    const next = toggleTheme(root, storage);
    stopSky = growSky(next, origin);
    timer = window.setTimeout(finish, DURATION_MS);
    return next;
  }

  // The update callback runs a frame later; the theme it will apply.
  const next: Theme = currentTheme(root) === "dark" ? "light" : "dark";
  const restoresAtClick = restores;
  transition = document.startViewTransition(() => {
    // Skipping a transition still runs this: after a restore it would undo the restored theme.
    if (restores === restoresAtClick) toggleTheme(root, storage);
  });
  const done = () => {
    if (finishSwitch === finish) finish();
  };
  // Meanwhile the browser finds no button under the cursor: lets a second click through.
  const detail: ThemeReveal = { finished: transition.finished, skipTransition: done };
  window.dispatchEvent(new window.CustomEvent(THEME_REVEAL_EVENT, { detail }));
  transition.ready
    .then(() => {
      if (finishSwitch !== finish) return;
      const viewport = { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
      circle = root.animate(circleFrom(origin, viewport), {
        duration: DURATION_MS,
        easing: EASING,
        pseudoElement: "::view-transition-new(root)",
      });
    })
    .catch(() => {
      // Skipped (e.g. a second click): the theme still changed.
    });
  transition.finished.then(done, done);
  return next;
}

/**
 * Back and Forward can bring a page back as it was left (the back/forward
 * cache), without running the inline script again. It then takes the theme
 * the Visitor chose since, at once: a switch left halfway ends, and no
 * element fades its colours. With no valid theme saved it keeps its own.
 */
export function initThemeRestore(getStorage: () => Pick<Storage, "getItem"> = () => window.localStorage): void {
  window.addEventListener("pageshow", (event) => {
    if (!event.persisted) return;
    const root = document.documentElement;
    const saved = savedTheme(getStorage);
    if (!saved || saved === currentTheme(root)) return;
    restores++;
    finishSwitch?.();
    root.setAttribute(THEME_SWITCHING_ATTR, "instant" satisfies SwitchMode);
    root.dataset.theme = saved;
    // Applies the new colours now, while global.css holds the transitions off.
    void root.offsetHeight;
    root.removeAttribute(THEME_SWITCHING_ATTR);
  });
}
