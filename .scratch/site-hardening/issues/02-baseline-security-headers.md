# 02: Baseline security headers

**What to build:** Every response from the Portfolio tells the browser to use HTTPS only, not to guess file types, not to show the site inside another site's frame, and to send other sites only the origin as referrer. The Case library offers Scripts that run with administrator rights, so a Visitor (or their IT person) should find nothing missing when they check the site.

**Blocked by:** None - can start immediately

**Status:** done

- [x] Every page, the 404 page, the favicon, `/_astro/` files and the Script download carry:
  - `Strict-Transport-Security: max-age=2592000`
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `X-Frame-Options: DENY`
  - `Content-Security-Policy: frame-ancestors 'none'`
- [x] No header has a doubled value, such as `nosniff, nosniff`
- [x] What was there still holds: `/_astro/*` keeps its one-year immutable cache, `/scripts/*` keeps `X-Robots-Tag: noindex`, and the Script download is still `text/plain; charset=utf-8`
- [x] A test covers the header rules, including that no path gets the same header from two rules
- [x] Checked with `npm run build`, then `npx wrangler dev`, which applies the same rules as the live site
- [x] After the Owner approves the push: checked again on `https://mymaples.com` with `curl -sI`
- [x] The deploy doc says where the headers are set, and how to raise HSTS later

## Decisions already made

- **HSTS starts at 30 days** (agreed with the Owner, 2026-12-12), with no `includeSubDomains` and no `preload`. A browser remembers it, so it can't be taken back at once: if HTTPS broke, returning Visitors could not open the site until it expired. Raise it to one year once it has run for 30 days without trouble.
- **HSTS is set in the repo only**, not in the Cloudflare dashboard as well.
- **`frame-ancestors` belongs here, not in issue 03.** Browsers ignore it in a `<meta>` tag, and Astro's CSP support writes a `<meta>` tag. The two policies apply together.

## Context

- Found in the engineering and performance review of 2026-12-12: the live site sent no HSTS, CSP or framing header.
- Headers come from the `_headers` file in `public/`. The `script-headers` integration appends one rule per Script to the built copy.
- When two rules match a path and set the same header, Cloudflare joins the values with a comma. `/scripts/*` already sets `nosniff`, so a site-wide rule would double it: remove the narrower one. Docs: https://developers.cloudflare.com/workers/static-assets/headers/
- The `www` redirect and the `http` to `https` redirect are answered by Cloudflare rules before the static files, so they don't carry these headers. That is fine.
- `npx wrangler dev` can leave `workerd` running on Windows. Stop it when done.
- Commit locally, then ask the Owner before pushing: a push to `main` deploys the live site.

## Comments

**2026-12-12 (agent):** Done except the live check, which waits for the Owner to approve the push. Commit: 6c2f6e0 (`Headers: security headers on every response`). The new test (`src/lib/headers.test.ts`) failed on the missing headers first. It also caught `nosniff, nosniff` while `/scripts/*` still set its own. `npm run build` passes. With `npx wrangler dev`, the five headers came back once each on the pages, the 404 page, both favicons, `/_astro/` files and the Script download; the cache, `noindex` and `text/plain` rules still hold. Once the live check passes, tick the last box and set the status to `done`.

**2026-12-12 (agent):** Pushed with the Owner's approval, and live. `curl -sI` on `https://mymaples.com` shows the five headers once each on the pages, the 404 page, both favicons, an `/_astro/` file and the Script download, and the cache, `noindex` and `text/plain` rules still hold. HSTS can go to one year from 2027-01-11 if HTTPS has had no trouble; the deploy doc says how.
