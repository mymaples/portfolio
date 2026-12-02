# 08: Backdrop fallback and the load decision

**What to build:** The **Backdrop fallback**: a static image in light and dark variants that follows the theme, covering the Personal background and sitting behind the transparent nav at the top of the page (never fixed behind other sections). The Owner's name and headline stay readable over it. Alongside it, the pure "should the Backdrop load?" function of (viewport width, reduced motion, Save-Data, WebGL support): it says yes only when the viewport is ≥ 768px, reduced motion is off, Save-Data is off and WebGL is available. A lazy Backdrop island (`client:idle` / `client:visible`) is wired to call this decision, but no Three.js scene is loaded yet. See ADR-0001.

**Blocked by:** 04 (Personal background, CTA, Profile links and footer), 07 (Theme: dark default and toggle without a flash)

**Status:** done

- [x] The fallback image covers the Personal background and shows behind the transparent nav, not behind other sections
- [x] The light/dark variant follows the current theme, including after toggling
- [x] Name and headline remain readable over both variants
- [x] The load decision is a pure function, unit-tested for each fallback condition (narrow viewport, reduced motion, Save-Data, no WebGL) and the all-clear case, including the 767/768px boundary
- [x] The lazy island runs the decision after the page is usable; on any failing check only the fallback shows
- [x] Placeholder fallback images are used until the Owner supplies real ones

## Comments

**2026-12-02 (agent):** Done. `npm test`: 89 passing. `npm run build`: 0 check errors.
- **Load decision:** `src/lib/backdrop.ts` → `shouldLoadBackdrop({ viewportWidth, prefersReducedMotion, saveData, webglSupported })`. It is pure, and returns true only at ≥ 768px (`BACKDROP_MIN_VIEWPORT_WIDTH`) with no reduced motion, no Save-Data and WebGL available. It checks in that order and stops at the first failure. `readBackdropConditions(window)` reads `innerWidth`, the `prefers-reduced-motion: reduce` media query and `navigator.connection.saveData` (missing API = not saving data). `webglSupported` is a getter, so the WebGL probe (`supportsWebGL`: webgl2, then webgl, releases the context, never throws) only runs when the other checks pass. A phone never creates a GL context.
- **Island:** `src/components/Backdrop.astro`. The site has no UI framework, so `client:idle` isn't available. Instead its script uses `whenPageIsUsable` (after `load`, then `requestIdleCallback` with a 2s timeout, or `setTimeout` on Safari), then `runBackdropIsland`. That writes `data-backdrop="fallback"` when a check fails, otherwise `"loading"`, and calls the `SceneLoader`. The markup starts at `"pending"`. A scene that throws while loading sets the state back to `fallback`. The loader is currently `noScene`, so nothing is fetched.
- **Fallback:** two placeholder SVGs in `src/assets/backdrop/` (night and day sky in the prototype's colours, with soft maple leaves kept to the edges). They are imported with `?no-inline`, so they stay files instead of data URLs in the HTML, and are applied as CSS backgrounds through `dark:`/`light:` variants. So only the current theme's image is downloaded, and toggling swaps it in place. A bottom fade to `page` hides the seam with Projects. The whole Backdrop is `aria-hidden` and `pointer-events-none`.
- **Layout:** the Personal background `<section>` is now full width (`relative isolate`). It contains the Backdrop (`absolute inset-0 -z-10`) and an inner `max-w-5xl` column. `index.astro` wraps Projects and Technical background in their own column. The section still starts at y=0, so the Backdrop sits behind the transparent nav. It scrolls away with the section and is never fixed.
- **Tests:** `backdrop.test.ts` covers the all-clear case, 767/768, each failing condition, no WebGL probe after an earlier failure, reading the conditions, the WebGL probe variants, and the island's fallback, load and failed-load paths. `PersonalBackground.test.ts` checks that the Backdrop is inside `#about`, hidden, has a file URL for each theme, and starts `pending`.
- **Checked in headless Chromium (built site):**
  - at 1280px with all checks passing → `loading`;
  - 767px, 375px, reduced motion, Save-Data and no WebGL → `fallback`;
  - 768px → `loading`;
  - the fallback box matches `#about` (top 0, full width);
  - only one SVG is requested per load;
  - toggling swaps the image;
  - name and headline read cleanly on both variants;
  - once scrolled, the other sections sit on the plain page colour.
- **For issue 09:** pass a real `SceneLoader` to `runBackdropIsland` in `Backdrop.astro`, with `await import("three")` inside it. Mount the canvas in the `[data-backdrop]` element and set `data-backdrop="ready"` on the first frame. Keep the canvas transparent (opacity 0) until then, so the fallback shows. The Owner's real images replace the two SVGs (any format; keep the `?no-inline` imports).
