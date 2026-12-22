# 02: Back shows the theme the Visitor last chose

**What to build:** A Visitor opens a page, follows a link, switches the theme there and presses Back. The first page shows the theme they just chose. Today it comes back in the old theme, because the browser restores the page as it was left (the back/forward cache) and nothing reads the saved theme again.

**Blocked by:** None - can start immediately

**Status:** done

- [x] Open Projects, go to Info, switch to light, press Back: Projects is light. The same works from light to dark, and with Forward
- [x] The restored page changes theme at once, without the theme switch animation
- [x] The home page, restored with its Backdrop scene running, shows the right sky and page colours
- [x] When storage is blocked or holds no valid theme, the restored page keeps the theme it had, and logs no uncaught error
- [x] A test covers a page restored from the back/forward cache, and failed before the change
- [x] Checked in a browser with the back/forward cache on, confirming that the page really was restored from it
- [x] `npm run build` passes (audit, type check, tests, build)

## Context

- Found in the robustness and performance test of 2026-12-22, on the production build in Chromium: after Back, the page showed `dark` while storage held `light`. Not checked in WebKit or Safari.
- Playwright turns the back/forward cache off by default. Launch Chromium with `ignoreDefaultArgs: ["--disable-back-forward-cache"]`. `page.goBack()` timed out in that setup; calling `history.back()` in the page worked.
- Commit locally, then ask the Owner before pushing: a push to `main` deploys the live site.

## Comments

**2026-12-22 (agent):** Done. Commit: 0a79b0d (`Theme: Back shows the theme the Visitor last chose`). `initThemeRestore` reads the saved theme on `pageshow` when the page was restored. The new tests failed first, then passed. `npm run build` passes (397 tests). Checked on the production build in Chromium with the back/forward cache on: 14 cases, each confirmed restored (`persisted: true`), the right theme from the first frame, no uncaught errors. The normal theme switch still animates on the dev server.

Not checked in real Safari. Playwright's WebKit 2405 on Windows loaded the page afresh on Back, so there only a simulated `pageshow` was checked. Not pushed.

For checking again: only the full Chromium (`channel: "chromium"`) restores pages; the headless shell never did here. `page.waitForURL` times out after a restore, as no `load` event fires.
