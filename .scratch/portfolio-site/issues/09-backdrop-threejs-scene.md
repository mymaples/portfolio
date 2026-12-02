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

**Status:** ready-for-agent

- [ ] On a desktop with all checks passing, sugar maple leaves drift slowly behind the Personal background, matching the prototype's look and motion
- [ ] Leaves avoid the central name/headline clear zone; text stays readable
- [ ] Toggling the theme swaps night/day lighting and background in place without restarting the scene; leaf colours are unchanged
- [ ] The animation pauses when the Personal background is off-screen and when the tab is hidden, and resumes after
- [ ] No pointer or scroll input affects the scene
- [ ] Three.js does not appear in the network log on a phone-width viewport, with reduced motion, with Save-Data, or without WebGL
- [ ] Three.js loads only after the page is usable; the fallback shows until the first frame renders
- [ ] No 3D model files are shipped
- [ ] Checked visually (no unit tests for the scene itself)
