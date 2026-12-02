# 09: Backdrop: Three.js sugar maple scene

**What to build:** The animated Backdrop: a few botanically accurate sugar maple leaves drifting and tumbling slowly downward behind the Personal background, kept clear of the central name and headline. Port it from the Maple Backdrop prototype in the playground: leaf geometry is generated in code from a traced sugar maple outline (5 lobes, U-shaped gaps between lobes, real edge teeth), slightly extruded and curled, with a lightweight vein texture — no imported 3D model file. Leaves keep natural autumn colours in both themes; the theme toggle changes only lighting and background (night vs day), in place, with no restart. Three.js is fetched by dynamic import only after the load decision from 08 passes; until it renders, the fallback shows. The scene pauses when off-screen (IntersectionObserver) or when the tab is hidden. Ambient only: no pointer or scroll interaction. Bound by ADR-0001.

Tuned defaults from the prototype (use as the starting config; playground-only controls like inspect mode, presets and the slider panel are not ported):

```json
{ "count": 7, "size": 1, "sizeVar": 0.3, "palette": "mixed",
  "veins": 0.35, "curl": 0.21, "arch": 0.11, "crinkle": 0.4, "thickness": 0.026,
  "fall": 0.7, "sway": 1.45, "swayFreq": 0.5, "tumble": 1.7, "flutter": 1.15,
  "wind": 0.09, "gust": 0.6, "depth": 6,
  "clearW": 0.46, "clearH": 0.34, "clearStrength": 0.7, "detail": 1, "seed": 739465 }
```

**Blocked by:** 08 (Backdrop fallback and the load decision)

**Status:** done

- [x] On a desktop with all checks passing, sugar maple leaves drift slowly behind the Personal background, matching the prototype's look and motion
- [x] Leaves avoid the central name/headline clear zone; text stays readable
- [x] Toggling the theme swaps night/day lighting and background in place without restarting the scene; leaf colours are unchanged
- [x] The animation pauses when the Personal background is off-screen and when the tab is hidden, and resumes after
- [x] No pointer or scroll input affects the scene
- [x] Three.js does not appear in the network log on a phone-width viewport, with reduced motion, with Save-Data, or without WebGL
- [x] Three.js loads only after the page is usable; the fallback shows until the first frame renders
- [x] No 3D model files are shipped
- [x] Checked visually (no unit tests for the scene itself)

## Comments

**2026-12-02 (agent):** Done. `npm test`: 96 passing. `npm run build`: 0 check errors.
- **Dependency:** `three@0.170` (the prototype's version) and `@types/three`.
- **Outline:** `src/lib/maple/outline.ts` holds the traced sugar maple outline (five lobes, U-sinuses, sharp teeth, a near-truncate base), the veins and the seeded RNG. It is ported from the prototype, is pure and doesn't use Three.js. `outline.test.ts` checks the five tips, the mirrored teeth, that the polygon is closed and dense, the veins and the RNG. It also guards ADR-0001: only `maple/scene.ts` imports `three`, and nothing imports the scene statically.
- **Scene:** `src/lib/maple/scene.ts` → `startMapleScene(container, { clearElement })`. It uses `MAPLE_CONFIG`, the tuned defaults from this issue. Geometry, textures, motion and lighting are the prototype's. Pixel ratio is capped at 1.5. No playground controls are ported. It sets `data-backdrop="ready"` on the first frame. A lost WebGL context sets it back to `fallback` and disposes the scene. It never listens to the pointer or to scroll.
- **Run state:** rAF runs only while the container intersects the viewport (IntersectionObserver) and `document.hidden` is false.
- **Theme:** a MutationObserver on `<html data-theme>` eases the lighting toward night or day, the same way the prototype lerps it. The sky is CSS: two gradient layers in the island crossfade through `dark:`/`light:`. The leaf materials never change. While the scene is paused, a theme change or resize redraws a single still frame.
- **Clear zone:** the name and headline are wrapped in `[data-backdrop-clear]` (`w-fit`, so it measures the text, not the column). The zone uses the tuned `clearW`/`clearH` share of the view, centred on that element, and is recomputed on resize. Spawn bias and steering use that centre instead of the view's centre.
- **Island:** `backdrop.ts` → `mapleScene(clearElement)` is the `SceneLoader`. It is a dynamic `import("./maple/scene")`. Vite emits Three.js and the scene as one lazy chunk, `scene.*.js`, 506 kB (128 kB gzipped). `chunkSizeWarningLimit` is raised to 600 in `astro.config.mjs`, with the reason in a comment. The island stays at opacity 0 until `ready`, then fades in over the fallback in 1s.
- **Checked in headless Chromium (SwiftShader WebGL, built site):**
  - 1280px and 768px → `ready`, and `scene.*.js` is requested;
  - 375px, 767px, reduced motion, Save-Data and no WebGL → `fallback`, and no scene/Three.js request;
  - no console errors;
  - toggling the theme keeps the same single canvas (no restart), and the lighting and sky change;
  - scrolled off-screen or with the tab hidden, the scene schedules 0 rAF calls, and resumes afterwards;
  - screenshots at 1280 and 1440 show leaves staying out of the name and headline in both themes.
- **Not checked:** real-GPU frame rate. SwiftShader managed about 25–30 fps, so this needs a look on real hardware.
