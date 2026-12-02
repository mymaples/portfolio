# 07: Theme: dark default and toggle without a flash

**What to build:** The Portfolio starts in a dark theme on first visit, regardless of system preference. A single icon button in the nav, on all screen sizes, switches themes: it shows a sun in dark theme and a moon in light theme, with an accessible name describing the action ("Switch to light theme" / "Switch to dark theme"). The choice is persisted in `localStorage` and applied by a small inline `<head>` script before first paint, so the wrong theme never flashes. This replaces the earlier "follow system preference" decision.

**Blocked by:** 06 (Fixed nav and in-page navigation)

**Status:** ready-for-agent

- [ ] First visit renders dark, even with a light system preference
- [ ] The toggle switches all sections, nav (transparent and solid states) and footer between dark and light
- [ ] Icon and accessible name reflect the action, and update after toggling
- [ ] The choice persists across reloads and later visits
- [ ] A reload in light theme shows no flash of dark (and vice versa)
- [ ] The toggle is keyboard-operable with a visible focus state
