# 04: Permissions-Policy and Cross-Origin-Opener-Policy

**What to build:** Every response also tells the browser that the Portfolio never uses the camera, microphone, location, payments or USB, and that a page from another site that opens the Portfolio gets no handle on its window. If a script were ever slipped into a page, it could not ask the Visitor for any of those features.

**Blocked by:** None - can start immediately

**Status:** done

- [x] Every page, the 404 page, the favicon, `/_astro/` files and the Script download carry:
  - `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()`
  - `Cross-Origin-Opener-Policy: same-origin`
- [x] No header has a doubled value
- [x] The Copy button on a Case page still copies (the policy leaves `clipboard-write` alone)
- [x] The test in `src/lib/headers.test.ts` covers both headers
- [x] Checked with `npm run build`, then `npx wrangler dev`
- [x] After the Owner approves the push: checked again on `https://mymaples.com` with `curl -sI`
- [x] The deploy doc lists both headers

## Decisions already made

- **Asked for on 2026-12-12**, when the Owner asked how to stop the site being tampered with. Blocking the Photo from being saved was turned down: it can't stop a screenshot, and tampering comes through the accounts and the build, not through the Photo (see 05 and 06).
- **Only features the site doesn't use are turned off.** The Backdrop is Canvas 2D; nothing asks for the camera, location or payments. The clipboard stays allowed for the Copy button.
- **No `browsing-topics=()`.** It was in the first draft, but Chromium logs `Unrecognized feature: 'browsing-topics'` on every page, because Chrome dropped the Topics feature. A policy entry the browser doesn't know adds nothing.
- **COOP `same-origin` is safe here:** the site opens no popups and has no sign-in. Its outgoing links already use `rel="noopener noreferrer"`.

## Context

- Headers come from `public/_headers`; set each one in one rule only (see issue 02).
- Commit locally, then ask the Owner before pushing: a push to `main` deploys the live site.

## Comments

**2026-12-12 (agent):** Done except the live check, which waits for the Owner to approve the push.

- **Test first:** the new expectations in `src/lib/headers.test.ts` failed on all 7 paths, then passed once `public/_headers` had the two lines. They failed again when `browsing-topics` was dropped from the test, and passed when it was dropped from the header.
- **Build:** `npm run build` exit 0: 0 errors, 0 warnings, 271 tests passed.
- **Reviews:** `/code-review medium` and `security-review` found nothing.
- **`npx wrangler dev`:** each header came back once on the pages, the 404 page, both favicons, an `/_astro/` file and the Script download.
- **Chromium, both themes:** no warning on the five pages. The only console line is the 404 page's own status. Camera and location are blocked, `clipboard-write` is allowed, and Copy copied the whole Script.
- **`wrangler dev` on Windows:** stopping the task left `wrangler` running, and it restarted `workerd`. Stop the `wrangler` node processes too, not only `workerd`.

Once the live check passes, tick the last box and set the status to `done`.

**2026-12-12 (agent):** Pushed with the Owner's approval, and live about 75 s later. `curl -sI` on `https://mymaples.com` shows all seven security headers once each on the pages, the 404 page, both favicons, an `/_astro/` file and the Script download, and the cache, `noindex` and `text/plain` rules still hold. Chromium showed no warning on the five pages in both themes; the only console line is the 404 page's own status.
