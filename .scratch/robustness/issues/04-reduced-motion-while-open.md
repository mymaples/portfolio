# 04: Backdrop stops when reduced motion is turned on

**What to build:** A Visitor who turns on reduced motion while the home page is open sees the snow or leaves stop right away, with the Backdrop fallback in their place. Today the scene keeps moving until the page is reloaded, because the setting is read only once, on load.

**Blocked by:** 03 (both change the scenes)

**Status:** done

- [x] Turning on reduced motion while a scene runs stops it, removes its canvas and shows the Backdrop fallback for the current theme, for both the snow and the leaves
- [x] The change is immediate, with no fade or other movement
- [x] Turning it on before the scene has loaded, or while it is loading, also ends in the Backdrop fallback, with no scene starting later
- [x] Turning reduced motion off again doesn't restart the scene; a reload does
- [x] After the scene stops, the theme toggle still works and switches the Backdrop fallback with it
- [x] Tests cover the setting changing while a scene runs and while it loads, and failed before the change
- [x] Checked in Chromium and WebKit, in both themes
- [x] `npm run build` passes (audit, type check, tests, build)

## Context

- Found in the robustness and performance test of 2026-12-22, on the production build, in Chromium and WebKit.
- The Owner chose the Backdrop fallback over freezing the scene in place (2026-12-22). It matches ADR-0003 and ADR-0004: reduced motion gets the Backdrop fallback.
- Each scene already has a way to stop for good and remove its canvas. Nothing calls it on the page yet.
- Commit locally, then ask the Owner before pushing: a push to `main` deploys the live site.

## Comments

**2026-12-22 (agent):** Done. Commit: 9d16ccf (`Backdrop: stops when reduced motion is turned on`). `runBackdropIsland` now listens for the setting from the moment the page's script runs, and stops the scene through its own `dispose`. The 6 new tests failed first, then passed. `npm run build` passes (409 tests). Checked on the production build in Chromium and WebKit, both scenes, both themes: turned on while running, while loading and before loading, then off, the theme toggle and a reload. The first frame after the change already shows the fallback. Before the push, the live site, still on the old code, failed the same check. In Chromium, a page brought back with Back after the setting changed also shows the fallback from its first frame. `/code-review medium` found nothing important.

Pushed on 2026-12-22 and live about 84 seconds later. The same check then passed on https://mymaples.com in Chromium and WebKit, both scenes, both themes. Not checked on a real phone or in real Safari.

The fallback image is only downloaded when it is first shown, so on a slow connection the page colour shows until it arrives (10 to 19 KB).

For checking again: 20 pages at once in headless Chromium draw only about 10 frames a second, so count frames one page at a time.
