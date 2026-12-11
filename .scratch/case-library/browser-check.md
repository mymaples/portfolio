# Browser check: Case library

**Date:** 2026-12-11, after the review fixes (nav links in `src/lib/site-nav.ts`, story steps and verify hint from the catalogue, absolute Download link).
**Build:** `npm run build` (3 pages), served by `astro preview` on `localhost:4322`. Checked with Playwright (Chromium).
**Content:** one Case, `windows-update-reset`, published without its story.

| Check | Result |
| --- | --- |
| Themes: dark and light, at 360 / 768 / 1440 px, `/scripts/` and the Case page | Pass. Right theme from first paint, no horizontal scroll, nav solid. |
| No third-party request from `/scripts/` pages | Pass. Every request was same-origin. |
| Nav off the home page | Pass. `/#about /#projects /#interests /scripts/`. |
| Case page without a story | Pass. The first heading is "Before you run it"; the full script stays folded in `<details>`. |
| Fingerprint equals the download | Pass. SHA-256 of `/scripts/windows-update-reset/windows-update-reset.ps1` = shown value = `6ECCDB8D…4292FB` (also matches the source file). |
| Download link | Pass. Absolute `href="/scripts/windows-update-reset/windows-update-reset.ps1"` with `download`. |
| Copy | Pass. The copied text equals the download. The Windows clipboard turns LF into CRLF; that is the OS, the page copies the exact text. Status message announced. |
| Filter chips | Pass. None shown: one Case, one Category. "1 case" count shown. |
| Keyboard | Pass. Tab reaches the four nav links, the theme toggle, "All cases", Copy, Download and both `<details>` summaries, each with a visible outline. |
| JavaScript off | Pass. The card shows; Copy is hidden; Download works; the full script opens and is selectable. |
| `noindex` | Pass. Meta tag on both pages; `X-Robots-Tag` set for `/scripts/*` in `public/_headers`. |

**Not covered here:** `_headers` rules (`text/plain`, `nosniff`, `X-Robots-Tag`) only apply on Cloudflare, so `astro preview` serves the Script with no `Content-Type`. Check them on the deployed site with `curl -I https://mymaples.com/scripts/windows-update-reset/windows-update-reset.ps1`.

**Found outside the Case library:** at 320 px the home page scrolls sideways by 18 px. The Project cards are 315 px wide inside 24 px page padding. The nav itself fits (toggle ends at 303 px). `ProjectCard.astro` is not part of the Case library diff.
