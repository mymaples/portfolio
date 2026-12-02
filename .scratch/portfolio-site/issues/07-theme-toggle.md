# 07: Theme: dark default and toggle without a flash

**What to build:** The Portfolio starts in a dark theme on first visit, regardless of system preference. A single icon button in the nav, on all screen sizes, switches themes: it shows a sun in dark theme and a moon in light theme, with an accessible name describing the action ("Switch to light theme" / "Switch to dark theme"). The choice is persisted in `localStorage` and applied by a small inline `<head>` script before first paint, so the wrong theme never flashes. This replaces the earlier "follow system preference" decision.

**Blocked by:** 06 (Fixed nav and in-page navigation)

**Status:** done

- [x] First visit renders dark, even with a light system preference
- [x] The toggle switches all sections, nav (transparent and solid states) and footer between dark and light
- [x] Icon and accessible name reflect the action, and update after toggling
- [x] The choice persists across reloads and later visits
- [x] A reload in light theme shows no flash of dark (and vice versa)
- [x] The toggle is keyboard-operable with a visible focus state

## Comments

**2026-12-02 (agent):** Done. `npm test`: 74 passing. `npm run build`: 0 check errors.
- **Theme state:** `<html data-theme="dark|light">`. The markup ships `dark`, so a first visit (or a page without JS) is dark. The system preference is never read.
- **No flash:** `src/lib/theme.ts` exports `themeInitScript`, a one-line script that `BaseLayout.astro` inlines in `<head>` (`is:inline`). It switches to `light` only when `localStorage.theme === "light"`, and if storage throws it does nothing, so the page stays dark.
- **Toggle:** a `button[data-theme-toggle]` in `SiteNav.astro`, right of the section links, on every screen size (a 44px target). Both icons and both accessible names ("Switch to light theme" / "Switch to dark theme", as `sr-only` spans) are in the HTML. The `dark:` / `light:` variants hide the wrong pair. Icon and name are correct from first paint and need no JS to stay in sync. On click, `toggleTheme()` flips the attribute and saves the choice; it still flips if storage is blocked.
- **Colours:** `global.css` defines `@custom-variant dark/light` on `data-theme`, plus semantic colours (`page`, `surface`, `raised`, `fg`, `fg-soft`, `fg-muted`, `line`, `line-strong`) with dark and light values, and `color-scheme` for each theme. Every component now uses these instead of raw `neutral-*`, including both nav states (`bg-page/90`, `border-line`) and the footer. The nav's transition now covers only background and border, so its text doesn't fade on toggle while the rest of the page switches instantly.
- **Tests:** `theme.test.ts` runs the inline script against fake storage (first visit, stored light/dark/garbage, throwing storage) and covers toggle + persist + restore. `SiteNav.test.ts` checks the button, both names and both icons.
- **Checked in headless Chromium:**
  - with a light system preference, the first visit is dark (sun, "Switch to light theme");
  - toggling switches body, cards, footer and both nav states (solid bg `neutral-50/90` in light, `neutral-950/90` in dark);
  - on reload in light, `data-theme` is already `light` when `<body>` is created (no flash);
  - a fresh context with the saved storage opens in light;
  - the toggle is reached by Tab, shows a 2px outline, and works with Enter and Space;
  - at 375px it fits beside the three links.
- **For issue 09:** the Backdrop can follow the theme by watching `data-theme` on `<html>` (MutationObserver) or by reading `currentTheme()`.

