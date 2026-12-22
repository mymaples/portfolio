/** The Portfolio's two themes. Dark is the default on a first visit. */
export type Theme = "dark" | "light";

/** The `localStorage` key holding the Visitor's chosen theme. */
export const THEME_STORAGE_KEY = "theme";

/**
 * Set on <html> while the theme changes (src/lib/theme-transition.ts). While
 * the theme switch animates it holds the mode: "reveal" (a View Transition
 * over the whole page) or "fade" (global.css transitions the theme colours
 * instead of jumping). "instant" holds every transition off instead, for a
 * page brought back with Back.
 */
export const THEME_SWITCHING_ATTR = "data-theme-switching";

/**
 * Runs inline in `<head>`, before first paint, so a returning Visitor never
 * sees the wrong theme flash. The page's HTML is dark (`data-theme="dark"`);
 * this switches it to light only when the Visitor chose light before. It
 * never reads the system preference. Kept as a string because it is inlined
 * verbatim and cannot import anything.
 */
export const themeInitScript = `try{if(localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)})==="light")document.documentElement.dataset.theme="light"}catch(e){}`;

/** The theme currently applied to the page. */
export function currentTheme(root: HTMLElement): Theme {
  return root.dataset.theme === "light" ? "light" : "dark";
}

/** The theme the Visitor chose, or null when none is saved, the value is unknown or storage is blocked. */
export function savedTheme(getStorage: () => Pick<Storage, "getItem">): Theme | null {
  try {
    const saved = getStorage().getItem(THEME_STORAGE_KEY);
    return saved === "light" || saved === "dark" ? saved : null;
  } catch {
    return null;
  }
}

/**
 * Switches the page to the other theme and remembers the choice. The new
 * theme still applies when storage is unavailable (e.g. blocked cookies):
 * storage is passed as a getter because merely reading `window.localStorage`
 * can throw. Returns the theme now applied.
 */
export function toggleTheme(root: HTMLElement, getStorage: () => Pick<Storage, "setItem">): Theme {
  const next: Theme = currentTheme(root) === "dark" ? "light" : "dark";
  root.dataset.theme = next;
  try {
    getStorage().setItem(THEME_STORAGE_KEY, next);
  } catch {
    // The choice just won't outlive this page view.
  }
  return next;
}
