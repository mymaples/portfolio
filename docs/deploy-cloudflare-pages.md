# Deploying to Cloudflare Pages

The Portfolio is a static Astro build served from Cloudflare (a Worker with static assets; see step 3) at the apex `https://mymaples.com`. `www.mymaples.com` 301-redirects to the apex, and the `workers.dev` URL is turned off. Everything below happens in the Cloudflare dashboard or on the Git host, and only the Owner can do it.

## Already in the repo

| What | Where |
| --- | --- |
| Public URL (canonical, Open Graph) | `site` in `astro.config.mjs` |
| Node version for the Cloudflare build | `.node-version` (Astro needs Node ≥ 22.23.4) |
| Build command | `npm run build` (runs the dependency audit, `astro check`, the tests, then `astro build`; a failure in any of them stops the deploy) |
| Dependency audit | `audit` in `package.json`; see [Dependency audit](#dependency-audit) |
| Output directory | `dist` |
| Long cache for content-hashed assets | `src/lib/asset-headers.ts`; see [Asset cache](#asset-cache) |
| Security headers on every response | `public/_headers` (`/*`); see [Security headers](#security-headers) |
| Content Security Policy in every page | `src/lib/csp.ts`; see [Content Security Policy](#content-security-policy) |
| Worker name, static assets, 404 page, `workers.dev` off | `wrangler.jsonc` |
| Wrangler version | `wrangler` in `package.json`, an exact version |

Keep `wrangler.jsonc`. Cloudflare deploys with `npx wrangler deploy`, which runs the version in `package.json`. Before it was pinned there, every deploy used the latest Wrangler. To update it, install a release that is at least a few days old with `npm install --save-dev --save-exact wrangler@<version>`, then run `npm run build` and `npx wrangler deploy --dry-run`. Without a config file, Wrangler sets the project up by itself on every deploy and adds the latest `@astrojs/cloudflare`. On 2026-12-12 a new version of that adapter rejected the generated setup and the deploy failed, although the site's own build had passed.

The redirects are **not** in a `_redirects` file. Cloudflare Pages `_redirects` only matches paths, not hostnames, so it cannot redirect `www` or the `workers.dev` URL. Steps 4 and 5 handle them.

## Dependency audit

A package with a known flaw is one of the few ways someone could change the live site without the Owner's accounts. So `npm run build` starts with `npm run audit` (`npm audit --audit-level=high`). It fails when any installed package, dev tools included, has a high or critical advisory, and that stops the deploy. Moderate and low advisories are listed but don't stop it. `src/lib/package-scripts.test.ts` checks that the build still starts with the audit.

The audit checks the versions in `package-lock.json`, so Cloudflare must install exactly those. In a Cloudflare build log, the line that installs dependencies should say `npm clean-install` or `npm ci`. If it says `npm install`, change the build command to `npm ci && npm run build`.

### When an advisory blocks a deploy

A new advisory blocks every deploy, an urgent fix included, until the package is updated. To get past it:

1. Run `npm audit` to see which package it is and whether a fix exists.
2. Update the package: `npm audit fix`, or install a newer version of the package that depends on it. Don't use `npm audit fix --force` without reading what it changes: it can install an older major version, as it would for `astro` in December 2026.
3. Run `npm run build`, then push.

If the fix is out but the package in between still asks for the old version, `overrides` in `package.json` can force the fixed one. There is one today, added on 2026-12-22: `svgo` (used by `astro`) gets `css-select` 7 and `css-what` 8.1, because `svgo` 4.1.0 still asks for `css-what` 7, which has three moderate advisories. Remove it once `svgo` itself asks for `css-what` 8.1 or newer: delete `overrides`, run `npm install`, then check that `npm audit` still finds nothing.

If no fix exists yet and the advisory only touches a dev tool that doesn't end up in the built site, skip dev tools for one deploy. Don't do this when the package is `wrangler` or one it depends on: `wrangler` uploads the site. `npm ls <package>` shows which packages depend on it. `--omit=dev` also hides every other dev advisory, so run `npm audit` first and check that this is the only high or critical one.

1. Change `audit` in `package.json` to `npm audit --audit-level=high --omit=dev`, and the expected value in `src/lib/package-scripts.test.ts` to match.
2. Commit, and say in the message which advisory it is and why it doesn't touch the site. Push.
3. Change both back in the next commit.

The audit also fails when it can't reach the npm registry. Then the build log shows an error from `npm audit` that names no advisory. This is on purpose: a check that passes whenever it can't run protects nothing. Wait and retry the deploy. If a fix can't wait, take `npm run audit && ` out of `build` for one deploy, mark the second test in `src/lib/package-scripts.test.ts` with `it.skip`, and undo both in the next commit.

## Asset cache

Every file under `/_astro/` has a hash of its content in its name, so browsers may keep it for a year. The `asset-headers` integration adds one `Cache-Control` rule per file to `dist/_headers`. A single `/_astro/*` rule would be shorter, but Cloudflare gives a rule's headers to a 404 as well. A Visitor whose page asked for a file in the middle of a deploy could then keep "not found" for a year. A path without a rule gets Cloudflare's default, which makes the browser check again each time.

Cloudflare reads at most 100 rules and skips the rest. The build fails before that happens, and its log says how many rules there are.

## Security headers

The `/*` rule in `public/_headers` sets them for every file and for the 404 page. The build copies that file to `dist/_headers`, and the `script-headers` integration adds a rule for each Script (`Content-Type`, `X-Robots-Tag`). The `www` and `http` redirects don't carry these headers, because Cloudflare answers them before it reaches the static files.

When two rules match a path and set the same header, Cloudflare joins the values with a comma (`nosniff, nosniff`). So set each header in one rule only, and not in the Cloudflare dashboard as well. `src/lib/headers.test.ts` checks the rules in the repo. It can't see the dashboard.

`Permissions-Policy` turns off the camera, microphone, location, payments and USB, which the site never uses, so a script slipped into a page couldn't ask for them. It leaves the clipboard alone, for the Copy button on a Case page. `Cross-Origin-Opener-Policy: same-origin` gives a page from another site that opens the Portfolio no handle on its window. Before the site uses one of those features, remove it from `Permissions-Policy`.

`astro dev` and `astro preview` ignore `_headers`. To see the headers locally, run `npm run build`, then `npx wrangler dev`.

### Raising HSTS

`Strict-Transport-Security` tells browsers to open the site over HTTPS only. It started at 30 days (`max-age=2592000`). A browser remembers it for that long after each visit, so it can't be taken back at once: if HTTPS broke, returning Visitors could not open the site until it expired.

Once it has been live for 30 days without HTTPS trouble, raise it to one year:

1. Change the value to `max-age=31536000` in `public/_headers` and in `src/lib/headers.test.ts`.
2. Run `npm run build`, then push to `main`.
3. Check it: `curl -sI https://mymaples.com | grep -i strict-transport`.

Don't add `includeSubDomains` or `preload` along the way. They also bind every subdomain of `mymaples.com`, and `preload` is slow to undo.

To turn HSTS off, set `max-age=0` and keep HTTPS working. A browser forgets the rule only when it next visits over HTTPS and reads the new value.

## Content Security Policy

Each page allows only the Portfolio's own scripts, styles and images. The policy is in `src/lib/csp.ts`, and the build writes it into each page as a `<meta>` tag. Only `frame-ancestors` is in `public/_headers`, because browsers ignore it in a `<meta>` tag. The two policies apply together.

Inline scripts are allowed by hash. The build works the hashes out, so editing a script needs nothing else. A new `is:inline` script must be added to the list in `src/lib/csp.ts`. The `csp` integration checks every built page, and the build fails if a page has an inline script or style its policy doesn't allow.

`astro dev` has no policy. To see it at work, run `npm run build`, then `npx wrangler dev`, and look for messages in the browser's console.

A third-party script, image or request is blocked, as ADR-0002 intends. That includes Cloudflare Web Analytics if it is turned on in the dashboard.

## Search engines

Search engines may list every page except the 404 page and Cases with `"searchable": false` in their `case.json`. The build writes the listed ones to `dist/sitemap.xml` (`src/integrations/sitemap.ts`), so a new page is added by itself.

Tell Google about it once: add `mymaples.com` in [Google Search Console](https://search.google.com/search-console), prove you own the domain with the DNS `TXT` record it gives you (Cloudflare → **DNS** → **Records**), then **Sitemaps** → `https://mymaples.com/sitemap.xml`. Google decides when to list a page, and whether to.

## Checklist

### 1. Put the repo on GitHub (or GitLab)

The repo has no remote yet. Cloudflare Pages builds from a Git host.

```sh
git remote add origin git@github.com:<you>/<repo>.git
git push -u origin main
```

### 2. Create the Pages project

1. Cloudflare dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Choose the repo. Production branch: `main`.
3. Build settings:
   - Framework preset: **Astro**
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Root directory: *(leave empty)*
4. **Save and Deploy**. Write down the URL it is served at (`*.workers.dev` or `*.pages.dev`).
5. Open that URL and check the page renders.

If the build fails because of the Node version, check that the build log says the Node version in `.node-version`. Pick a release that is at least a few days old: on 2026-12-02 the build image failed to install Node 24.23.0, which was released two days earlier. A `NODE_VERSION` environment variable in the project settings would override it.

### 3. Point the domains at the Worker

The project was created as a **Worker with static assets** (`portfolio.tkgoh228-7fc.workers.dev`), not a Pages project. Cloudflare's dashboard now sets up a Worker by default. It serves `dist` the same way, and `_headers` works the same. In the steps below, `<worker>` means `portfolio`.

On 2026-12-02, `mymaples.com` was on Cloudflare nameservers, but its DNS records still pointed to the old GoDaddy Website Builder site. That site also sent the `www` → apex redirect. Replacing it takes the GoDaddy site offline.

1. Zone `mymaples.com` → **DNS** → **Records**. Delete the `A`/`AAAA`/`CNAME` records for `mymaples.com` and `www` that point to GoDaddy. Leave MX/TXT (email, verification) alone.
2. **Workers & Pages** → `<worker>` → **Settings** → **Domains & Routes** → **Add** → **Custom domain** → `mymaples.com`. Cloudflare creates the DNS record and the certificate.
3. Add a proxied DNS record so `www` reaches Cloudflare: type `AAAA`, name `www`, content `100::`, proxy **on**. The record only exists to be proxied. The redirect in step 4 answers before anything is fetched from it.

### 4. Redirect `www` to the apex

Zone `mymaples.com` → **Rules** → **Create rule** → **Redirect Rule** → template **Redirect from WWW to root**. Check it uses status **301** and keeps the query string, then deploy it.

### 5. Turn off the `workers.dev` URL

`wrangler.jsonc` does this on every deploy (`workers_dev` and `preview_urls` are `false`). To do it by hand: `<worker>` → **Settings** → **Domains & Routes**: **Disable** `workers.dev`, and **Preview URLs** too. Without this, search engines can index a second copy of the site.

The `workers.dev` hostname belongs to Cloudflare, not to this account's zone, so neither Redirect Rules nor Bulk Redirects can redirect it. The only way to send a 301 from it would be a Worker script that runs on every request. That gives up the purely static hosting chosen in ADR-0001, just for a URL nobody links to. Disabling it gives the same result: one canonical URL. The page already has `rel="canonical"` set to `https://mymaples.com/`.

### 6. Verify

```sh
curl -sI https://mymaples.com                    | grep -iE '^(HTTP|x-siteid)'      # HTTP/2 200, no x-siteid (that header is GoDaddy)
curl -s  https://mymaples.com | grep -o '<title>[^<]*'                              # the Portfolio title
curl -sI "https://www.mymaples.com/x?y=1"        | grep -iE '^(HTTP|location|x-siteid)'  # 301 → https://mymaples.com/x?y=1, no x-siteid
curl -sI https://portfolio.tkgoh228-7fc.workers.dev | head -1                       # not 200 (disabled)
curl -sI http://mymaples.com                     | grep -iE '^(HTTP|location)'      # 301/308 → https
curl -sI https://mymaples.com | grep -iE '^(strict-|x-content|referrer|x-frame|content-security|permissions-policy|cross-origin-opener)'  # the seven security headers, once each
```

If `http://` does not redirect to `https://`, turn on zone → **SSL/TLS** → **Edge Certificates** → **Always Use HTTPS**.

Last, paste `https://mymaples.com` into an Open Graph debugger, such as LinkedIn's Post Inspector, to check the social card from issue 10.
