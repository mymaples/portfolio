# 11: Deploy to Cloudflare Pages

**What to build:** The Portfolio served for free from Cloudflare Pages at the apex `https://mymaples.com`. `www.mymaples.com` and `*.pages.dev` 301-redirect to the apex. The custom domain and redirects are set up in the Cloudflare dashboard, which only the Owner can do; an agent can prepare the build settings and a step-by-step checklist.

**Blocked by:** 01 (Walking skeleton)

**Status:** done

- [x] The Cloudflare Pages project builds the static site from the repo
- [x] `https://mymaples.com` serves the Portfolio over HTTPS
- [x] `www.mymaples.com` returns a 301 to the apex
- [x] ~~The `*.pages.dev` URL returns a 301 to the apex~~ Changed: hosted as a Worker, so its `workers.dev` and preview URLs are turned off (404). See comments.

## Comments

Agent prep done. The build is ready for Cloudflare Pages. `.node-version` pins Node 24.22.3 (24.23.0 failed to install on Cloudflare; it was two days old) (Astro needs ≥ 22.23.4, also set as `engines` in `package.json`). `public/_headers` gives the content-hashed `/_astro/*` files a one-year immutable cache. The build settings are: preset Astro, command `npm run build`, output `dist`. The step-by-step Owner checklist is `docs/deploy-cloudflare-pages.md`.

The `www` and `*.pages.dev` redirects use **Bulk Redirects** in the dashboard, not a `_redirects` file. Pages `_redirects` only matches paths, not hostnames. The repo has no Git remote yet, so step 1 of the checklist is pushing it to GitHub. The four boxes above stay unticked until the Owner has done the dashboard steps and the `curl` checks in the checklist pass.

2026-12-02: The build passes. The site is live at `portfolio.tkgoh228-7fc.workers.dev`: the dashboard created a Worker with static assets, not a Pages project. `_headers` works there (the hashed CSS returns `immutable`). Two findings:
- `mymaples.com` still serves the old GoDaddy Website Builder site. Its DNS is on Cloudflare but points at GoDaddy. The existing `www` → apex 301 also comes from GoDaddy (the response has the `x-siteid` header), so it stops working when the GoDaddy records go. It needs a Cloudflare Redirect Rule instead.
- Redirect Rules and Bulk Redirects can't redirect `workers.dev`. A 301 from it would need a Worker script running on every request, which goes against ADR-0001. The plan is to disable the `workers.dev` URL. The page's `rel=canonical` already points at the apex. The checklist in `docs/deploy-cloudflare-pages.md` (steps 3–6) has been rewritten for the Worker setup.

2026-12-02: Done. I checked with `curl`:
- `https://mymaples.com` → 200, the Portfolio. `/_astro/*` files are served with `max-age=31536000, immutable`.
- `https://www.mymaples.com/x?y=1` → 301 to `https://mymaples.com/x?y=1`. The redirect is a Cloudflare Redirect Rule. `www` is a proxied `A 192.0.2.1` placeholder record.
- `http://mymaples.com` → 301 to https, and `http://www…` → 301 to `https://www…` → 301 to the apex. Always Use HTTPS is on.
- `portfolio.tkgoh228-7fc.workers.dev` → 404. The production and preview `workers.dev` URLs are both turned off.
