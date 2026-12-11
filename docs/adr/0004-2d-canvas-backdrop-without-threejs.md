# Both Backdrop scenes on Canvas 2D; Three.js removed

Supersedes ADR-0001 in part. The maple leaves (`src/lib/maple/scene.ts`) moved from Three.js to a plain Canvas 2D scene, like the snow in ADR-0003. Both seasons now share one stack, so Three.js is gone from the project. We did this because the Three.js chunk was large, kept phones on the fallback image, and meant two load decisions for two scenes.

- Leaves now run on phones, at any viewport width.
- One decision covers both scenes: `shouldLoadBackdrop` is true unless the Visitor prefers reduced motion or has Save-Data on. There is no width check and no WebGL probe.
- The other ADR-0001 rules still hold. The Backdrop is decorative only, it loads as a lazy island after the page is usable, and it pauses when off-screen or when the tab is hidden.

## Consequences

- Each scene is a dynamic import behind the decision, so neither is downloaded where the Backdrop fallback applies. A test checks that no file in `src` imports `three` and that the scenes are only imported dynamically.
- The Backdrop fallback now means reduced motion, Save-Data, a scene that fails to load, and the moment before first paint.
- Adding WebGL (or Three.js) again, for the Backdrop or anything else, needs a new ADR.
