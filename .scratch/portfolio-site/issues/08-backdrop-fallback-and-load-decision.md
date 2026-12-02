# 08: Backdrop fallback and the load decision

**What to build:** The **Backdrop fallback**: a static image in light and dark variants that follows the theme, covering the Personal background and sitting behind the transparent nav at the top of the page (never fixed behind other sections). The Owner's name and headline stay readable over it. Alongside it, the pure "should the Backdrop load?" function of (viewport width, reduced motion, Save-Data, WebGL support): it says yes only when the viewport is ≥ 768px, reduced motion is off, Save-Data is off and WebGL is available. A lazy Backdrop island (`client:idle` / `client:visible`) is wired to call this decision, but no Three.js scene is loaded yet. See ADR-0001.

**Blocked by:** 04 (Personal background, CTA, Profile links and footer), 07 (Theme: dark default and toggle without a flash)

**Status:** ready-for-agent

- [ ] The fallback image covers the Personal background and shows behind the transparent nav, not behind other sections
- [ ] The light/dark variant follows the current theme, including after toggling
- [ ] Name and headline remain readable over both variants
- [ ] The load decision is a pure function, unit-tested for each fallback condition (narrow viewport, reduced motion, Save-Data, no WebGL) and the all-clear case, including the 767/768px boundary
- [ ] The lazy island runs the decision after the page is usable; on any failing check only the fallback shows
- [ ] Placeholder fallback images are used until the Owner supplies real ones
