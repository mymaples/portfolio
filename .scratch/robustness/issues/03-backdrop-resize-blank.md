# 03: Backdrop doesn't blink when the window is resized

**What to build:** While a Visitor resizes the window or turns their phone, the snow or leaves stay visible the whole time. Today almost every size change shows one empty frame. Resizing a canvas clears it, and a running scene doesn't draw again until the next frame.

**Blocked by:** None - can start immediately

**Status:** done

- [x] After a size change, a running scene has drawn again before the browser paints that frame, for both the snow and the leaves
- [x] Redrawing for a resize doesn't move the snow or leaves on by an extra step
- [x] A paused scene still redraws when its size changes, as before
- [x] `data-backdrop` still becomes `ready` only once something has been drawn
- [x] A test for each scene covers a resize while it runs, and failed before the change
- [x] Checked in Chromium and WebKit: 10 size changes give 0 blank frames in each scene
- [x] `npm run build` passes (audit, type check, tests, build)

## Context

- Found in the robustness and performance test of 2026-12-22, on the production build. A second `ResizeObserver`, added after the scene's own, read the canvas pixels: 7 to 10 of about 10 size changes left it empty, in Chromium and WebKit. Frames are drawn before resize observers run, so an empty canvas at that point is what gets painted.
- `?scene=snow` and `?scene=leaves` show either scene at any time of year.
- ADR-0003 and ADR-0004 apply.
- Commit locally, then ask the Owner before pushing: a push to `main` deploys the live site.

## Comments

**2026-12-22 (agent):** Done. Commit: 5279c44 (`Backdrop: no blank frame when the size changes`). Both scenes now draw again in their `ResizeObserver`, running or paused. The new tests (`src/lib/scene-resize.test.ts`) failed first, then passed. `npm run build` passes (403 tests). Checked on the production build in Chromium and WebKit, both scenes, both themes, running and paused: 10 size changes gave 0 blank frames each. The live site, still on the old code, gave 10 of 10 while running. `/code-review medium` found nothing important.

Not checked on a real phone or in real Safari. Not pushed.

For checking again: wait for the probe's first `ResizeObserver` call before resizing, or it misses the first change. The home page doesn't scroll at 1200 by 800, so pause the scene by faking `document.hidden` and sending `visibilitychange`.
