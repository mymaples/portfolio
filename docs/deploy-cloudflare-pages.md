# Deploying to Cloudflare Pages

The Portfolio is a static Astro build served from Cloudflare (a Worker with static assets; see step 3) at the apex `https://mymaples.com`. `www.mymaples.com` 301-redirects to the apex, and the `workers.dev` URL is turned off. Everything below happens in the Cloudflare dashboard or on the Git host, and only the Owner can do it.

## Already in the repo

| What | Where |
| --- | --- |
| Public URL (canonical, Open Graph) | `site` in `astro.config.mjs` |
| Node version for the Cloudflare build | `.node-version` (Astro needs Node ≥ 22.23.4) |
| Build command | `npm run build` (runs `astro check`, then the tests, then `astro build`; a failure in any of them stops the deploy) |
| Output directory | `dist` |
| Long cache for content-hashed assets | `public/_headers` (`/_astro/*`) |
| Worker name, static assets, 404 page, `workers.dev` off | `wrangler.jsonc` |
| Wrangler version | `wrangler` in `package.json`, an exact version |

Keep `wrangler.jsonc`. Cloudflare deploys with `npx wrangler deploy`, which runs the version in `package.json`. Before it was pinned there, every deploy used the latest Wrangler. To update it, install a release that is at least a few days old with `npm install --save-dev --save-exact wrangler@<version>`, then run `npm run build` and `npx wrangler deploy --dry-run`. Without a config file, Wrangler sets the project up by itself on every deploy and adds the latest `@astrojs/cloudflare`. On 2026-12-12 a new version of that adapter rejected the generated setup and the deploy failed, although the site's own build had passed.

The redirects are **not** in a `_redirects` file. Cloudflare Pages `_redirects` only matches paths, not hostnames, so it cannot redirect `www` or the `workers.dev` URL. Steps 4 and 5 handle them.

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
```

If `http://` does not redirect to `https://`, turn on zone → **SSL/TLS** → **Edge Certificates** → **Always Use HTTPS**.

Last, paste `https://mymaples.com` into an Open Graph debugger, such as LinkedIn's Post Inspector, to check the social card from issue 10.
