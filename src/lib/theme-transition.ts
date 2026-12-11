import { currentTheme, THEME_SWITCHING_ATTR, toggleTheme, type Theme } from "./theme";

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
 *   toggle (a View Transition), the same on every page (see global.css).
 * - `fade`: no View Transitions, so only the sky grows as a circle and the
 *   rest of the page fades its colours.
 */
export type SwitchMode = "instant" | "reveal" | "fade";

export function switchMode(reducedMotion: boolean, hasViewTransitions: boolean): SwitchMode {
  if (reducedMotion) return "instant";
  return hasViewTransitions ? "reveal" : "fade";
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

/** A layer lifted out of the page snapshot, and the View Transition name it got. */
export interface RevealLayer {
  element: Element;
  name: string;
}

/**
 * For reveal mode on a page with a live scene (the Backdrop's canvas,
 * `[data-reveal-live]`). A View Transition shows the old page as a still
 * snapshot outside the circle, which would hold the scene still. So the
 * scene gets its own View Transition name and is shown live, uncut, for the
 * whole switch (see global.css). Everything painted over it
 * (`[data-reveal-above]`: the nav, the text, the Backdrop's bottom fade) is
 * named too, so it stays above the scene; the script then grows the circle
 * over each of those. Returns the layers above and a `clear` that removes
 * every name. On a page without a live scene it names nothing.
 */
export function nameRevealLayers(doc: Pick<Document, "querySelector" | "querySelectorAll">): {
  above: RevealLayer[];
  clear: () => void;
} {
  const live = doc.querySelector<HTMLElement>("[data-reveal-live]");
  if (!live) return { above: [], clear: () => {} };
  const above = [...doc.querySelectorAll<HTMLElement>("[data-reveal-above]")].map((element, i) => ({
    element,
    name: `reveal-above-${i}`,
  }));
  const named = [{ element: live, name: "reveal-live" }, ...above];
  for (const { element, name } of named) element.style.setProperty("view-transition-name", name);
  return {
    above,
    clear: () => {
      for (const { element } of named) element.style.removeProperty("view-transition-name");
    },
  };
}

let finishSwitch: (() => void) | undefined;

/**
 * Switches the theme from the toggle button `origin`. The new theme grows
 * out of the button as a circle: over the whole page where View Transitions
 * exist, the Backdrop included, otherwise over the Backdrop's sky while the
 * page's colours fade (global.css). With reduced motion the theme switches
 * at once. Returns the theme now applied.
 */
export function switchThemeFrom(origin: Element): Theme {
  const root = document.documentElement;
  finishSwitch?.();

  const storage = () => window.localStorage;
  const mode = switchMode(
    window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    typeof document.startViewTransition === "function",
  );
  if (mode === "instant") return toggleTheme(root, storage);

  // Set before the theme changes: in fade mode the colours then transition
  // from their current values; in reveal mode the View Transition names are
  // on before the old page is captured.
  root.setAttribute(THEME_SWITCHING_ATTR, mode);

  let stopSky: () => void = () => {};
  let clearLayers: () => void = () => {};
  let transition: ViewTransition | undefined;
  let timer: number | undefined;
  finishSwitch = () => {
    window.clearTimeout(timer);
    transition?.skipTransition();
    stopSky();
    clearLayers();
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
  // Named before the old page is captured.
  const layers = nameRevealLayers(document);
  clearLayers = layers.clear;
  transition = document.startViewTransition(() => {
    toggleTheme(root, storage);
  });
  transition.ready
    .then(() => {
      if (finishSwitch !== finish) return;
      const viewport = { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
      const timing = { duration: DURATION_MS, easing: EASING };
      root.animate(circleFrom(origin, viewport), { ...timing, pseudoElement: "::view-transition-new(root)" });
      // The same circle over each layer above the live scene, in its own box.
      for (const { element, name } of layers.above) {
        root.animate(circleFrom(origin, element.getBoundingClientRect()), {
          ...timing,
          pseudoElement: `::view-transition-new(${name})`,
        });
      }
    })
    .catch(() => {
      // Skipped (e.g. a second click): the theme still changed.
    });
  const done = () => {
    if (finishSwitch === finish) finish();
  };
  transition.finished.then(done, done);
  return next;
}
