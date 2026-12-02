# 11: Deploy to Cloudflare Pages

**What to build:** The Portfolio served for free from Cloudflare Pages at the apex `https://mymaples.com`. `www.mymaples.com` and `*.pages.dev` 301-redirect to the apex. The custom domain and redirects are set up in the Cloudflare dashboard, which only the Owner can do; an agent can prepare the build settings and a step-by-step checklist.

**Blocked by:** 01 (Walking skeleton)

**Status:** ready-for-human

- [x] The Cloudflare Pages project builds the static site from the repo
- [ ] `https://mymaples.com` serves the Portfolio over HTTPS
- [ ] `www.mymaples.com` returns a 301 to the apex
- [ ] The `*.pages.dev` URL returns a 301 to the apex

## Comments

Agent prep done. The build is ready for Cloudflare Pages. `.node-version` pins Node 24.22.3 (24.23.0 failed to install on Cloudflare; it was two days old) (Astro needs ≥ 22.23.4, also set as `engines` in `package.json`). `public/_headers` gives the content-hashed `/_astro/*` files a one-year immutable cache. The build settings are: preset Astro, command `npm run build`, output `dist`. The step-by-step Owner checklist is `docs/deploy-cloudflare-pages.md`.

The `www` and `*.pages.dev` redirects use **Bulk Redirects** in the dashboard, not a `_redirects` file. Pages `_redirects` only matches paths, not hostnames. The repo has no Git remote yet, so step 1 of the checklist is pushing it to GitHub. The four boxes above stay unticked until the Owner has done the dashboard steps and the `curl` checks in the checklist pass.
