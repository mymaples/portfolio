# 06: Pages, components, downloads and the first Case

**What to build:** The library home, one page per Case, the Script download endpoint, the Case card and tag components, and the first Case, `windows-update-reset` (a draft, so it shows in `npm run dev` only).

**Blocked by:** 01, 02, 03, 04, 05 (Task 6 in the plan)

**Status:** done

- [x] `/scripts/` lists Cases; `/scripts/<slug>/` tells the story, shows the safety box and the Script with its Fingerprint
- [x] The Download link serves the same bytes the Fingerprint was computed from
- [x] Every page is `noindex`, makes no third-party request and has no link from the home page
- [x] Draft Cases never reach `npm run build`
- [x] Scripts are served as `text/plain; charset=utf-8` on Cloudflare (fix round)

## Comments

**2026-12-11 (agent):** Done. Commits: 09c33b2 (`Case library: library home, Case pages and Script downloads`). Fix round: 2a0ee1a (`Case library: Scripts served as text/plain on Cloudflare`). The first version of `public/_headers` could not name each Script, so the `script-headers` integration (`src/integrations/script-headers.ts`, `src/lib/script-headers.ts`) adds an exact-path `Content-Type: text/plain; charset=utf-8` block per Script to `dist/_headers` at build time.
