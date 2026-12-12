# 01: Projects page heading order

**What to build:** On the Projects page the headings go from the page's `h1` straight to an `h3` on each Project card, so a screen reader user hears a level that isn't there. Each Project card's title becomes an `h2`, like the Case card's title in the Case library. It looks exactly the same as before.

**Blocked by:** None - can start immediately

**Status:** done

- [x] The Projects page's headings are one `h1`, then one `h2` per Project, with no level skipped
- [x] A Project card test checks the title's heading level, and failed before the change
- [x] The card looks the same in both themes, at phone and desktop width (compare screenshots before and after)
- [x] Lighthouse accessibility on the Projects page is 100 (it was 98 on 2026-12-12; `heading-order` was the only failing audit)
- [x] `npm run build` passes (type check, tests, build)

## Context

- Found in the engineering and performance review of 2026-12-12.
- The card's styles are scoped to the component. Check that none of them select `h3`.
- Commit locally, then ask the Owner before pushing: a push to `main` deploys the live site.

## Comments

**2026-12-12 (agent):** Done. Commit: f3d8f5f (`Projects: card titles are h2, so no heading level is skipped`). The new Project card test failed on the `h3` first, then passed. Full-page screenshots before and after are pixel-identical at 375 and 1440 px in both themes (reduced motion, Backdrop canvas hidden). Lighthouse 13.8.0 accessibility on the local build is 100. `npm run build` passes. Not pushed.
