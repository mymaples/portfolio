# 01: Theme toggle and Site menu work when storage is blocked

**What to build:** A Visitor whose browser blocks cookies and site data can still switch the theme and use the Site menu. Today, merely reading `sessionStorage` throws there. The nav's script stops at that point, so the theme toggle does nothing and the Menu button's `aria-expanded` never changes. Without storage, the nav link highlight may not carry over to the next page; everything else works as usual.

**Blocked by:** None - can start immediately

**Status:** done

- [x] With site data blocked, the theme toggle switches the theme on the home page and on the Projects page
- [x] With site data blocked, at phone width, the Menu button's `aria-expanded` is `true` while the Site menu is open and `false` once it closes
- [x] With site data blocked, no page logs an uncaught error, on load or when a nav link is clicked
- [x] When storage can be read but a write throws (`QuotaExceededError`), clicking a nav link still opens its page and logs no uncaught error
- [x] With storage available, the clicked nav link stays highlighted on the next page, as before
- [x] Tests cover storage that throws when it is accessed and storage that throws on write, and failed before the change
- [x] `npm run build` passes (audit, type check, tests, build)

## Context

- Found in the robustness and performance test of 2026-12-22, on the production build. Reproduced in Chromium with its real setting that blocks all cookies: the theme stayed `dark` after a click, with `Failed to read the 'sessionStorage' property from 'Window': Access is denied for this document.` WebKit did the same with a simulated `SecurityError`.
- The theme code already copes with this: it takes storage as a getter, because reading `window.localStorage` can itself throw.
- Commit locally, then ask the Owner before pushing: a push to `main` deploys the live site.

## Comments

**2026-12-22 (agent):** Done. Commit: 975e23a (`Site nav: works when the browser blocks storage`). `initNavPress` now takes storage as a getter and catches errors on read and write. The three new tests failed first, then passed. `npm run build` passes (385 tests). Checked on the dev server and the production build, on all 10 pages: Chromium with cookies blocked, Chromium with writes that throw, and WebKit with a simulated `SecurityError`. The live site, still on the old code, failed the same checks. Not checked in real Safari. Not pushed.

Seen on the way, not caused by this change: Playwright's WebKit 2405 on Windows crashes when the window is resized while the theme switch animates on Projects. The live site's old code does the same with storage available. Resizing 1.5 s after the switch is fine.
