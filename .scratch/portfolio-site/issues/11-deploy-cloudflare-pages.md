# 11: Deploy to Cloudflare Pages

**What to build:** The Portfolio served for free from Cloudflare Pages at the apex `https://mymaples.com`. `www.mymaples.com` and `*.pages.dev` 301-redirect to the apex. The custom domain and redirects are set up in the Cloudflare dashboard, which only the Owner can do; an agent can prepare the build settings and a step-by-step checklist.

**Blocked by:** 01 (Walking skeleton)

**Status:** ready-for-human

- [ ] The Cloudflare Pages project builds the static site from the repo
- [ ] `https://mymaples.com` serves the Portfolio over HTTPS
- [ ] `www.mymaples.com` returns a 301 to the apex
- [ ] The `*.pages.dev` URL returns a 301 to the apex
