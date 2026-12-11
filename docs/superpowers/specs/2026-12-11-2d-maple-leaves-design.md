# 2D maple leaves Backdrop: design

## Intent
The Owner wants the maple leaves moved from Three.js to the same stack as the winter snow: a plain Canvas 2D scene built the same way as `src/lib/snow/scene.ts`. Both seasons then run on one stack.

## Decided with the Owner
- Flat 2D leaves, not shaded sprites: a plain change from 3D to 2D.
- A new ADR records the move off Three.js.

## Approaches
- **Flat shapes (chosen).** The real maple outline, filled with one solid colour per leaf. Simplest, and matches the snow.
- Shaded sprites with a faked flip. Rejected: the Owner asked for plain 2D.

## Design
- Shape: the `mapleOutline()` filled with one solid colour per leaf, from the five current swatches. No veins. Colours are the same in both themes.
- Motion: fall, sway, wind drift, slow in-plane spin; wrap around the edges. No 3D tumble.
- Three depth layers, like the snow: far leaves smaller, slower and fainter.
- Count by area: about 4 on a phone, capped at about 12.
- Theme: overall opacity eases on a theme switch, like the snow's colour.
- Leaves still steer clear of the name and headline (`clearElement`).
- Load rule: the same as the snow. Any viewport width; off with reduced motion or Save-Data. The WebGL check and the 768px limit go, so phones get leaves instead of the fallback image.
- Structure mirrors the snow: `LEAF_CONFIG`, `leafCount`, `createLeaf`, `stepLeaf`, `startMapleScene` in `src/lib/maple/scene.ts`, with `scene.test.ts`. Same `scene-loop`, pause and `data-backdrop="ready"`.
- Removed: `three` and `@types/three`, `supportsWebGL`, the separate leaf load rule, and `veinPaths` if nothing else uses it.
- Docs: ADR-0004 supersedes ADR-0001's Three.js part; ADR-0003, the glossary and the Backdrop comments are updated.

## Builder's calls
- Exact sizes, speeds, opacities and spin rate (`LEAF_CONFIG`).
- The playground prototype stays as it is; out of scope.
