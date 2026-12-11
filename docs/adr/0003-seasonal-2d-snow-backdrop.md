# Winter Backdrop: 2D canvas snow

From December to February (the Visitor's local date, `src/lib/season.ts`), the Backdrop shows snow instead of the maple leaves. The snow is a plain Canvas 2D scene (`src/lib/snow/scene.ts`) with no Three.js and no WebGL. We chose 2D because it is small and cheap, which lets phones get the winter Backdrop as well. ADR-0004 later moved the leaves to Canvas 2D too, so both seasons share one stack and one load decision. The snow follows these rules:

- It is decorative only. It never carries content and takes no pointer or scroll input.
- It loads as a lazy island after the page is usable, through the same `runBackdropIsland` as the leaves, with `shouldLoadBackdrop` as the decision.
- It never loads with `prefers-reduced-motion` or Save-Data. It runs at any viewport width.
- It pauses when off-screen or when the tab is hidden.
- In winter, the maple scene is never downloaded.

## Consequences

- `?scene=snow` or `?scene=leaves` in the URL forces either scene, so both can be checked at any time of year.
- The scene is picked by an inline script before first paint (`sceneInitScript`), so phones show the plain sky and then the snow, never the fallback image. Reduced motion and Save-Data get the fallback image all year; a winter fallback image would be a separate change.
- Both scenes share one animation loop (`src/lib/scene-loop.ts`), so pausing works the same for both.
- While a scene runs, a theme switch uses fade mode (`src/lib/theme-transition.ts`): the sky grows as a circle from the toggle and the page's colours fade, all live, so the scene never stops. A whole-page View Transition would freeze the scene in its snapshot outside the circle. Lifting the scene out of the snapshot was tried (2026-12-11) and made the switch lag: every lifted layer had to be clipped each frame, with frames of up to 226 ms against 17 ms in fade mode. Pages without a running scene keep the whole-page circle.
- Adding WebGL back would need a new ADR (see ADR-0004).
