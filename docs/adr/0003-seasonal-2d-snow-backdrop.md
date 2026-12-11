# Winter Backdrop: 2D canvas snow, outside the Three.js rules

From December to February (the Visitor's local date, `src/lib/season.ts`), the Backdrop shows snow instead of the maple leaves. The snow is a plain Canvas 2D scene (`src/lib/snow/scene.ts`) with no Three.js and no WebGL, so ADR-0001's WebGL rules do not cover it. We chose 2D because it is small and cheap, which lets phones get the winter Backdrop as well. The snow still follows the spirit of ADR-0001:

- It is decorative only. It never carries content and takes no pointer or scroll input.
- It loads as a lazy island after the page is usable, through the same `runBackdropIsland` as the leaves, with `shouldLoadSnow` as the decision.
- It never loads with `prefers-reduced-motion` or Save-Data. Unlike the leaves, it runs at any viewport width and needs no WebGL.
- It pauses when off-screen or when the tab is hidden.
- In winter, Three.js and the maple scene are never downloaded.

## Consequences

- `?season=winter` or `?season=autumn` in the URL forces either scene, so both can be checked at any time of year.
- Phones in winter show the plain sky and snow, not the leaf fallback image. Reduced motion and Save-Data still get the leaf fallback image all year; a winter fallback image would be a separate change.
- Moving the snow to Three.js or WebGL would put it under ADR-0001, which keeps WebGL off phones.
