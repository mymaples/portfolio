# Winter Backdrop: 2D canvas snow, outside the Three.js rules

From December to February (the Visitor's local date, `src/lib/season.ts`), the Backdrop shows snow instead of the maple leaves. The snow is a plain Canvas 2D scene (`src/lib/snow/scene.ts`) with no Three.js and no WebGL, so ADR-0001's WebGL rules do not cover it. We chose 2D because it is small and cheap, which lets phones get the winter Backdrop as well. The snow still follows the spirit of ADR-0001:

- It is decorative only. It never carries content and takes no pointer or scroll input.
- It loads as a lazy island after the page is usable, through the same `runBackdropIsland` as the leaves, with `shouldLoadSnow` as the decision.
- It never loads with `prefers-reduced-motion` or Save-Data. Unlike the leaves, it runs at any viewport width and needs no WebGL.
- It pauses when off-screen or when the tab is hidden.
- In winter, Three.js and the maple scene are never downloaded.

## Consequences

- `?scene=snow` or `?scene=leaves` in the URL forces either scene, so both can be checked at any time of year.
- The scene is picked by an inline script before first paint (`sceneInitScript`), so phones in Winter show the plain sky and then the snow, never the fallback image. Reduced motion and Save-Data still get the fallback image all year; a winter fallback image would be a separate change.
- Both scenes share one animation loop (`src/lib/scene-loop.ts`), so pausing works the same for both.
- While a scene runs, a theme switch uses fade mode (`src/lib/theme-transition.ts`): the sky grows as a circle from the toggle and the page's colours fade, all live, so the scene never stops. A whole-page View Transition would freeze the scene in its snapshot outside the circle. Lifting the scene out of the snapshot was tried (2026-12-11) and made the switch lag: every lifted layer had to be clipped each frame, with frames of up to 226 ms against 17 ms in fade mode. Pages without a running scene keep the whole-page circle.
- Moving the snow to Three.js or WebGL would put it under ADR-0001, which keeps WebGL off phones.
