import { THEME_SWITCHING_ATTR, toggleTheme, type Theme } from "./theme";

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

let finishSwitch: (() => void) | undefined;

/**
 * Switches the theme from the toggle button `origin`. The incoming sky grows
 * out of the button as a circle while the page's colours fade to the new
 * theme over the same time (global.css), and the Backdrop scene eases its
 * lighting. Everything stays live: no snapshots, so the leaves keep falling.
 * With reduced motion the theme switches at once. Returns the theme now
 * applied.
 */
export function switchThemeFrom(origin: Element): Theme {
  const root = document.documentElement;
  finishSwitch?.();

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return toggleTheme(root, () => window.localStorage);
  }

  // Set in the same task as the theme change, so the colours transition
  // from their current values instead of jumping.
  root.setAttribute(THEME_SWITCHING_ATTR, "");
  const next = toggleTheme(root, () => window.localStorage);

  const incoming = document.querySelector<HTMLElement>(`[data-sky="${next}"]`);
  const outgoing = document.querySelector<HTMLElement>(`[data-sky="${next === "light" ? "dark" : "light"}"]`);
  let reveal: Animation | undefined;
  // Only where the sky is shown (not on the fallback image) and on screen.
  const sky = incoming?.getBoundingClientRect();
  if (incoming && outgoing && sky && sky.width > 0 && sky.bottom > 0) {
    const button = origin.getBoundingClientRect();
    const x = button.left + button.width / 2 - sky.left;
    const y = button.top + button.height / 2 - sky.top;
    const r = revealRadius(x, y, sky.width, sky.height);
    // Keep the old sky showing underneath while the new one grows on top.
    outgoing.style.opacity = "1";
    outgoing.style.zIndex = "0";
    incoming.style.zIndex = "1";
    reveal = incoming.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
      { duration: DURATION_MS, easing: EASING },
    );
  }

  const timer = window.setTimeout(() => finishSwitch?.(), DURATION_MS);
  finishSwitch = () => {
    window.clearTimeout(timer);
    reveal?.cancel();
    root.removeAttribute(THEME_SWITCHING_ATTR);
    for (const el of [incoming, outgoing]) el?.style.removeProperty("opacity");
    for (const el of [incoming, outgoing]) el?.style.removeProperty("z-index");
    finishSwitch = undefined;
  };

  return next;
}
