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

type Box = { left: number; top: number; width: number; height: number };

/** A circle: its centre and radius, in px. */
interface Circle {
  x: number;
  y: number;
  r: number;
}

/** The full-grown circle from `origin`'s centre over a box, in the box's own coordinates. */
function circleOver(origin: Element, box: Box): Circle {
  const button = origin.getBoundingClientRect();
  const x = button.left + button.width / 2 - box.left;
  const y = button.top + button.height / 2 - box.top;
  return { x, y, r: revealRadius(x, y, box.width, box.height) };
}

/** Keyframes that show what is inside a circle growing from `origin` over `box`. */
function circleFrom(origin: Element, box: Box) {
  const { x, y, r } = circleOver(origin, box);
  return { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] };
}

/**
 * Pure: a clip-path showing a `width` × `height` box except the circle `c`.
 * Filled even-odd, so the circle is a hole.
 */
export function outsideCircle(c: Circle, width: number, height: number): string {
  const { x, y, r } = c;
  return `path(evenodd, "M0 0H${width}V${height}H0Z M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z")`;
}

/** Keyframes that show what is outside a circle growing from `origin` over `box`: the mirror of `circleFrom`. */
function outsideCircleFrom(origin: Element, box: Box) {
  const c = circleOver(origin, box);
  return { clipPath: [outsideCircle({ ...c, r: 0 }, box.width, box.height), outsideCircle(c, box.width, box.height)] };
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
 * What is painted over `live`: every element after it in the document, at
 * its own level and at each level above, up to <body>. Assumes, as on the
 * home page, that nothing placed before the scene is lifted over it. Skips
 * what isn't drawn, such as scripts, which a View Transition can't capture.
 */
function paintedAfter(live: Element): HTMLElement[] {
  const above: HTMLElement[] = [];
  for (let node: Element | null = live; node && node.tagName !== "BODY"; node = node.parentElement) {
    for (let next = node.nextElementSibling; next; next = next.nextElementSibling) {
      if (!NOT_DRAWN.has(next.tagName)) above.push(next as HTMLElement);
    }
  }
  return above;
}
const NOT_DRAWN = new Set(["SCRIPT", "STYLE", "TEMPLATE", "LINK", "META", "NOSCRIPT"]);

/**
 * For reveal mode on a page with a live scene (the Backdrop's canvas,
 * `[data-reveal-live]`). A View Transition shows the old page as a still
 * snapshot outside the circle, which would hold the scene still. So the
 * scene gets its own View Transition name and is shown live, uncut, for the
 * whole switch (see global.css). Everything painted after it (the Backdrop's
 * bottom fade, the nav, the text) is named too, so it stays above the
 * scene; the script then grows the circle over each of those, the new one
 * inside it and the old one outside. Returns the layers above and a `clear`
 * that removes every name. On a page without a live scene it names nothing.
 */
export function nameRevealLayers(doc: Pick<Document, "querySelector">): {
  above: RevealLayer[];
  clear: () => void;
} {
  const live = doc.querySelector<HTMLElement>("[data-reveal-live]");
  if (!live) return { above: [], clear: () => {} };
  const above = paintedAfter(live).map((element, i) => ({ element, name: `reveal-above-${i}` }));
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
      // The same circle over each layer above the live scene, in its own box:
      // its new look inside the circle, its old look only outside it.
      for (const { element, name } of layers.above) {
        const box = element.getBoundingClientRect();
        root.animate(circleFrom(origin, box), { ...timing, pseudoElement: `::view-transition-new(${name})` });
        root.animate(outsideCircleFrom(origin, box), { ...timing, pseudoElement: `::view-transition-old(${name})` });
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
