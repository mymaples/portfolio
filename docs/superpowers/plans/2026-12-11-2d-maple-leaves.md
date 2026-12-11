# 2D maple leaves Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Three.js maple leaves with flat 2D leaves on a Canvas 2D scene built like the snow, and remove Three.js from the project.

**Architecture:** `src/lib/maple/scene.ts` is rewritten in the shape of `src/lib/snow/scene.ts`: a config object, pure `leafCount` / `createLeaf` / `stepLeaf` (unit tested), and `startMapleScene`, which draws the `mapleOutline()` as a `Path2D` and runs on the shared `startSceneLoop`. Both scenes then share one load decision (reduced motion and Save-Data only), so the WebGL probe, the 768px limit and the `three` packages go.

**Tech Stack:** Astro 7, TypeScript, Canvas 2D, Vitest + happy-dom.

**Spec:** `docs/superpowers/specs/2026-12-11-2d-maple-leaves-design.md`

## Global Constraints

- No Three.js and no WebGL anywhere in `src/` after this plan; `three` and `@types/three` leave `package.json`.
- Flat leaves: the `mapleOutline()` shape, one solid colour per leaf, no veins, no 3D tumble.
- Leaf colours are the old swatches' mid colours, the same in both themes: `#e0782a`, `#bf2a1d`, `#e3651d`, `#eab22e`, `#d99a2a`.
- About 4 leaves on a 375×700 phone, at most 12.
- Leaves steer clear of the name and headline (`[data-backdrop-clear]`).
- The Backdrop loads at any width; it stays off with `prefers-reduced-motion` or Save-Data.
- The scene module is still reached only through a dynamic import.
- Glossary terms: Backdrop, Backdrop fallback, Winter, Personal background, Owner, Visitor.

## Review Focus

- A clear zone wider than the screen (narrow phone, wide headline): a respawned leaf must still land inside `[0, w]`, never NaN. Test in Task 1.
- A frame step of 0 (paused loop, first frame): leaves must not move. Test in Task 1.
- A theme switch while paused (off-screen): the new opacity must show at once without moving leaves, as the snow does. Checked in Task 2's browser check.
- No `[data-backdrop-clear]` element: the scene must run with no clear zone (`null`). Test in Task 1.
- A resize: leaves keep their relative place and the count follows the new area, as the snow does. Checked in Task 2's browser check.

---

### Task 1: The 2D leaf scene

**Files:**
- Rewrite: `src/lib/maple/scene.ts` (all Three.js code goes)
- Create: `src/lib/maple/scene.test.ts`
- Modify: `src/lib/maple/outline.ts` (remove `veinPaths` and `VeinSegment`), `src/lib/maple/outline.test.ts` (remove the vein test)

**Interfaces:**
- Consumes: `mapleOutline()` from `./outline`; `startSceneLoop(container, frame)` from `../scene-loop`; `currentTheme(root)` from `../theme`.
- Produces:
  - `LEAF_CONFIG` (const), `leafCount(area: Area): number`
  - `interface Area { w: number; h: number }` (CSS px)
  - `interface ClearZone { x: number; y: number; hw: number; hh: number }`: the centre and half-extents in CSS px
  - `interface Leaf { x; y; size; speed; sway; drift; phase; angle; spin; alpha: number; colour: string }`. `size` is the leaf's span in px.
  - `createLeaf(area: Area, rand: () => number): Leaf`
  - `stepLeaf(l: Leaf, dt: number, area: Area, clear: ClearZone | null, rand: () => number): void`
  - `startMapleScene(container: HTMLElement, options?: { clearElement?: Element | null }): { dispose(): void }`. This keeps the name and options that `backdrop.ts` already uses.

`LEAF_CONFIG` values (the spec leaves these to the builder; these are the starting values):
- `areaPerLeaf: 65000`, `maxLeaves: 12`
- `layers` (far to near):
  - `{ size: [18, 26], speed: [22, 32], alpha: [0.45, 0.6], share: 0.45 }`
  - `{ size: [28, 38], speed: [34, 46], alpha: [0.7, 0.8], share: 0.35 }`
  - `{ size: [40, 52], speed: [50, 66], alpha: [0.85, 0.95], share: 0.2 }`
- `wind: 8`, `sway: [0.5, 1.1]`, `drift: [14, 30]`, `spin: [-0.8, 0.8]`
- `colours: [the five above]`
- `themeAlpha: { dark: 0.85, light: 1 }`, `themeEase: 4`
- `clearW: 0.46`, `clearH: 0.34`, `clearPush: 60` (px/s at the zone's centre line), `clearBias: 0.5`
- `maxPixelRatio: 2`

- [ ] **Step 1: Write the failing tests** in `src/lib/maple/scene.test.ts`. Follow `src/lib/snow/scene.test.ts` (same `seeded` helper, `AREA = { w: 800, h: 600 }`, a `leaf(over)` factory):
  - "how many leaves": `leafCount({w:375,h:700})` is between 3 and 5; `leafCount({w:3840,h:2160})` is `LEAF_CONFIG.maxLeaves`; `leafCount({w:0,h:800})` is 0.
  - "a new leaf": over 200 seeded leaves, x is in [0,800], y is in [0,600], `size`/`speed`/`alpha` come from one layer's ranges, `colour` is in `LEAF_CONFIG.colours`, and `spin` is in the spin range.
  - "a step":
    - With `dt = 0.5` and `clear = null`, y grows by `speed * 0.5` and `angle` changes by `spin * 0.5`.
    - With `dt = 0`, x, y and angle are unchanged.
    - A leaf with `y - size > h` after a step goes back to `y = -size`.
    - A leaf past the right edge by more than `size` comes in from the left (x < 0 + size), and the same from the left side.
  - "the clear zone":
    - A leaf at `{x: 390, y: 300}` with `clear = {x: 400, y: 300, hw: 180, hh: 100}`, `drift: 0` (so only the 8 px/s wind and the push move it), ends further left after 1 s of 0.05 s steps. One just right of the centre ends further right.
    - Of 300 respawns (leaves started below the bottom), at least 65% land with `|x - clear.x| >= clear.hw`.
    - A zone wider than the area (`hw: 2000`) still gives respawned `x` in `[0, w]` and never NaN.

- [ ] **Step 2: Run them and see them fail**

Run: `npx vitest run src/lib/maple/scene.test.ts`
Expected: FAIL. The exports don't exist yet; the old file imports `three`.

- [ ] **Step 3: Implement the pure part** in `src/lib/maple/scene.ts`. It mirrors `createFlake`/`stepFlake`:
  - `x += (wind + sin(phase) * drift) * dt`, then `y += speed * dt`, then `angle += spin * dt`.
  - Inside the zone plus a `size` margin, add `sign(dx) * clearPush * (1 - |dx| / (hw + size)) * dt` to x. When `dx === 0`, use `sign = 1`.
  - On respawn at the top, with probability `clearBias`, move an x that lands inside the zone's band out to a random point outside it, on the same side. If that side has no room, use the other side. If neither side has room, keep the random x.

- [ ] **Step 4: Implement `startMapleScene`.** Copy the snow's structure: canvas, `resize` with relative positions and count, `ResizeObserver`, theme `MutationObserver`, `firstFrame` → `data-backdrop="ready"`, `startSceneLoop`, and `dispose`. Leaf-specific parts:
  - Build the `Path2D` once from `mapleOutline().pts`. Centre it on the outline's bounding box, scale it to span 1 and flip y (the outline's y points up).
  - Draw each leaf with `ctx.setTransform(ratio * s * cos(angle), ratio * s * sin(angle), -ratio * s * sin(angle), ratio * s * cos(angle), ratio * x, ratio * y)`, where `s = size`. Then set `fillStyle = colour`, set `globalAlpha = alpha * themeAlpha`, and call `fill(path)`.
  - Ease `themeAlpha` toward `LEAF_CONFIG.themeAlpha[currentTheme(root)]` the way the snow eases its colour. When paused, the theme observer snaps it with `ease(1)` and redraws.
  - `resize` computes the clear zone from `clearElement.getBoundingClientRect()` relative to the container. The centre is the element's centre; `hw = clearW * w / 2`, `hh = clearH * h / 2`. Without an element, the zone is `null`.
  - If `getContext("2d")` returns null, throw, as the snow does.
  - Update the header comment to match the snow's: 2D, no Three.js, ADR-0004.

- [ ] **Step 5: Remove `veinPaths`** and `VeinSegment` from `outline.ts`, along with the vein test in `outline.test.ts`.

- [ ] **Step 6: Run the tests and see them pass**

Run: `npx vitest run src/lib/maple`
Expected: PASS for `scene.test.ts` and `outline.test.ts`. One exception: "Three.js stays behind the dynamic import" may now fail because nothing imports `three`. Task 2 fixes that test.

- [ ] **Step 7: Commit**

```bash
git add src/lib/maple
git commit -m "Backdrop: maple leaves drawn as flat 2D shapes on a canvas, like the snow"
```

---

### Task 2: One load decision, Three.js removed, docs

**Files:**
- Modify: `src/lib/backdrop.ts`, `src/lib/backdrop.test.ts`, `src/lib/maple/outline.test.ts` (the ADR-0001 describe block), `src/components/Backdrop.astro`, `src/lib/scene-loop.ts` (header comment), `astro.config.mjs`, `package.json`, `package-lock.json`
- Create: `docs/adr/0004-2d-canvas-backdrop-without-threejs.md`
- Modify docs: `docs/adr/0001-static-astro-with-lazy-threejs-backdrop.md`, `docs/adr/0003-seasonal-2d-snow-backdrop.md`, `GLOSSARY.md` (Backdrop, Backdrop fallback), `docs/project-overview.md`

**Interfaces:**
- Consumes: `startMapleScene(container, { clearElement })` from Task 1.
- Produces:
  - `BackdropConditions` becomes `{ prefersReducedMotion: boolean; saveData: boolean }`.
  - `shouldLoadBackdrop(c: BackdropConditions): boolean` is true when neither is set. It is the only decision.
  - `Scene` becomes `{ load(container: HTMLElement): Promise<void> }`.
  - `runBackdropIsland(container, conditions, scene)` calls `shouldLoadBackdrop` itself.
  - `BackdropEnvironment` drops `innerWidth` and `document`.
  - Removed: `shouldLoadSnow`, `supportsWebGL`, `BACKDROP_MIN_VIEWPORT_WIDTH`, `webglSupported` and `viewportWidth`.

- [ ] **Step 1: Update the tests first** in `src/lib/backdrop.test.ts`:
  - `shouldLoadBackdrop` is true for `{prefersReducedMotion:false, saveData:false}` and false with either flag set.
  - `readBackdropConditions` reads reduced motion and Save-Data, and returns `saveData: false` without `navigator.connection`.
  - The island tests stay, passing scenes as `{ load }`. A failing check means `fallback` and no `load` call; passing checks mean `loading` and `load(el)`; a throwing load means `fallback`.
  - Delete the WebGL, 768px, "should the snow load?" and "the two scenes" tests.
  - In `outline.test.ts`, replace the ADR-0001 block with "the Backdrop scenes stay behind a dynamic import (ADR-0004)". It holds "no file in `src` imports `three`" and keeps the existing dynamic-import test, extended to `snow/scene`.

- [ ] **Step 2: Run them and see them fail**

Run: `npx vitest run src/lib/backdrop.test.ts src/lib/maple/outline.test.ts`
Expected: FAIL on the new decision and the new `Scene` shape.

- [ ] **Step 3: Implement the `backdrop.ts` changes** named in Interfaces. `mapleScene(clear)` and `snowScene()` return `{ load }` only.

- [ ] **Step 4: Update `Backdrop.astro`:**
  - Remove the `@media (min-width: 768px) …` block.
  - Drop `[data-scene="snow"]` from the reduced-motion block, so the sky shows from first paint for both scenes unless Save-Data is on.
  - Rewrite the header comment for one 2D stack: no Three.js, both scenes load at any width, and both stay off with reduced motion or Save-Data.

- [ ] **Step 5: Remove the packages and the chunk limit:**
  - Run `npm uninstall three @types/three`.
  - Remove `chunkSizeWarningLimit` and its comment from `astro.config.mjs`.
  - In `scene-loop.ts`, change the header to cite ADR-0003 and ADR-0004.

- [ ] **Step 6: Write the docs:**
  - **ADR-0004** (short, in the style of 0003):
    - The leaves moved to Canvas 2D so that both seasons share one stack.
    - Three.js is gone, and leaves now run on phones.
    - One load decision covers both scenes.
    - The other ADR-0001 rules still hold: decorative only, a lazy island, pauses off-screen.
    - Adding WebGL again would mean a new ADR.
  - **ADR-0001:** add a first line, "Superseded in part by ADR-0004: the Backdrop no longer uses Three.js." Leave the rest.
  - **ADR-0003:** drop "outside the Three.js rules" and the lines saying that only the snow runs on phones, and point to ADR-0004.
  - **GLOSSARY:** the Backdrop fallback is now for reduced motion, Save-Data, a scene that fails, and the moment before first paint. Phones get the scene.
  - **project-overview:** remove the Three.js row and update the Backdrop rules line.

- [ ] **Step 7: Run the full suite and the build**

Run: `npm test`
Expected: all tests pass.
Run: `npm run build`
Expected: `astro check` reports 0 errors, and the build output has no `three` chunk.

- [ ] **Step 8: Browser check.** Run `npm run dev`, then use Playwright on `/?scene=leaves` and `/?scene=snow`:
  - At 1280×800, leaves fall, spin flat and keep clear of the name.
  - At 375×700, about 4 leaves show.
  - The theme toggle changes the leaves' opacity smoothly.
  - A theme toggle while scrolled away, then scrolling back, shows the new opacity.
  - Resizing the window keeps the leaves on screen.
  - The network log shows no `three` request.
  - The snow still runs as before.
  - Emulated reduced motion shows the fallback image.

- [ ] **Step 9: Commit**

```bash
git add -A src docs GLOSSARY.md astro.config.mjs package.json package-lock.json
git commit -m "Backdrop: one 2D stack for leaves and snow; Three.js removed (ADR-0004)"
```
