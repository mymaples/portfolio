# Deploying to Cloudflare Pages

The Portfolio is a static Astro build served from Cloudflare Pages at the apex `https://mymaples.com`. `www.mymaples.com` and the project's `*.pages.dev` URL 301-redirect to the apex. Everything below happens in the Cloudflare dashboard or on the Git host, and only the Owner can do it.

## Already in the repo

| What | Where |
| --- | --- |
| Public URL (canonical, Open Graph) | `site` in `astro.config.mjs` |
| Node version for the Cloudflare build | `.node-version` (Astro needs Node ≥ 22.23.4) |
| Build command | `npm run build` (runs `astro check`, then `astro build`) |
| Output directory | `dist` |
| Long cache for content-hashed assets | `public/_headers` (`/_astro/*`) |

The redirects are **not** in a `_redirects` file. Cloudflare Pages `_redirects` only matches paths, not hostnames, so it cannot redirect `www` or `*.pages.dev`. Bulk Redirects do that (step 4).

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
4. **Save and Deploy**. Write down the project's URL, e.g. `mymaples-portfolio.pages.dev`. Steps 4 and 5 call it `<project>.pages.dev`.
5. Open `https://<project>.pages.dev` and check the page renders.

If the build fails because of the Node version, check that the build log says the Node version in `.node-version`. Pick a release that is at least a few days old: on 2026-12-02 the build image failed to install Node 24.23.0, which was released two days earlier. A `NODE_VERSION` environment variable in the project settings would override it.

### 3. Attach the domains

`mymaples.com` must be a zone in the same Cloudflare account, using Cloudflare nameservers. Cloudflare can only serve an apex domain on Pages when it runs the DNS.

1. Pages project → **Custom domains** → **Set up a custom domain** → `mymaples.com` → **Activate domain**. Cloudflare creates the DNS record and the certificate.
2. Do the same for `www.mymaples.com`. This gives `www` a proxied DNS record and a certificate, so the redirect in step 4 can run.
3. Wait until both domains show **Active**.

### 4. Redirect `www` and `*.pages.dev` to the apex

1. Account home (not the zone) → **Bulk Redirects** → **Create Bulk Redirect List**. Name it e.g. `mymaples_canonical`.
2. Add two URL redirects, each with **status 301** and these options ticked: **Preserve query string**, **Subpath matching**, **Preserve path suffix**.

   | Source URL | Target URL |
   | --- | --- |
   | `www.mymaples.com` | `https://mymaples.com` |
   | `<project>.pages.dev` | `https://mymaples.com` |

   Leave **Include subdomains** off. Preview deployments (`<hash>.<project>.pages.dev`) then stay reachable for checking branches.
3. **Create Bulk Redirect Rule** → choose the list → **Save and Deploy**.

### 5. Verify

```sh
curl -sI https://mymaples.com                  | head -1                 # HTTP/2 200
curl -sI https://www.mymaples.com/x?y=1        | grep -iE '^(HTTP|location)'  # 301 → https://mymaples.com/x?y=1
curl -sI https://<project>.pages.dev/x         | grep -iE '^(HTTP|location)'  # 301 → https://mymaples.com/x
curl -sI http://mymaples.com                   | grep -iE '^(HTTP|location)'  # 301/308 → https
curl -sI https://mymaples.com/_astro/<any file> | grep -i cache-control       # max-age=31536000, immutable
```

If `http://` does not redirect to `https://`, turn on zone → **SSL/TLS** → **Edge Certificates** → **Always Use HTTPS**.

Last, paste `https://mymaples.com` into an Open Graph debugger, such as LinkedIn's Post Inspector, to check the social card from issue 10.
