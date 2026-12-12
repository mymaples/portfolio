# 03: Content Security Policy

**What to build:** Each page allows only the Portfolio's own scripts, styles and images, so an injected script doesn't run. It also makes the browser enforce the rule in ADR-0002 that pages make no third-party request. A Visitor notices no difference.

**Blocked by:** 02 (baseline security headers): it sets the policy's `frame-ancestors` part and the way headers are checked

**Status:** done

- [x] Every page, the 404 page included, has a policy that starts from `default-src 'self'` and also limits `object-src`, `base-uri` and `form-action`
- [x] `script-src` has no `'unsafe-inline'` and no `'unsafe-eval'`; inline scripts are allowed by hash
- [x] Hashes are worked out by the build, never typed by hand, so editing a script can't break the live site
- [x] No CSP message in the console on any page, in both themes, on first load and after switching theme
- [x] These still work, checked in a real browser against `npx wrangler dev`:
  - [x] A remembered light theme shows with no dark flash
  - [x] Theme switch: on the home page (fade, the scene keeps running) and on another page (circle reveal)
  - [x] Backdrop: `/?scene=snow`, `/?scene=leaves`, and the fallback image with reduced motion
  - [x] The Entrance on the home page, with the words of the name arriving one after another
  - [x] Project card tilt and glare
  - [x] The pressed nav link stays highlighted after a page change
  - [x] Copy and Download on a Case page
  - [x] An old `/#projects` link still goes to the Projects page
- [x] Shown to work: an inline script added to a built page by hand is blocked, and so is a script from another domain
- [x] A test or build check fails if a page has an inline script the policy doesn't allow
- [x] After the Owner approves the push: no CSP message on the live pages

## Context

- Found in the engineering and performance review of 2026-12-12.
- Astro 7 has this built in as `security.csp`. It writes a `<meta http-equiv="content-security-policy">` per page with hashes for the scripts and styles Astro processes. It does nothing in `npm run dev`: test the built site.
- **Not confirmed:** whether Astro also hashes the `is:inline` scripts filled with `set:html`. There are three: theme (in `<head>`), Backdrop scene, pressed nav link. If it doesn't, work out their hashes from the same strings in `src/lib` and pass them in.
- The policy must come before the theme script in `<head>`, or it doesn't cover that script.
- On 2026-12-12 each page had 2 to 4 inline scripts (some are small bundled scripts that Astro inlined). The home page also had 3 `<style>` tags and 7 `style="…"` attributes.
- A normal style hash doesn't cover `style="…"` attributes. They carry the Entrance's order and the Backdrop's fallback images. Allowing them with `style-src-attr 'unsafe-inline'` is acceptable. Doing so for `style-src` as a whole is not.
- Styles set by script (`element.style`, `setProperty`, `animate`) are not blocked by CSP, so the scenes and the card tilt need no exception.
- Cloudflare Web Analytics was turned off on 2026-12-12. If it is turned on again, this policy blocks its script, as ADR-0002 intends.
- Commit locally, then ask the Owner before pushing: a push to `main` deploys the live site.

## Comments

**2026-12-12 (agent):** Done except the live check, which waits for the Owner to approve the push. Commit: f3c9cd7 (`CSP: each page runs only the Portfolio's own scripts`).

- **The open question:** Astro doesn't hash `is:inline` scripts. The Backdrop scene and nav link scripts are now hashed in `src/lib/csp.ts`, from the same strings the pages use.
- **The theme script moved.** Astro writes the policy at the end of `<head>`, after the theme script in `BaseLayout.astro`, so the policy didn't cover it. The `csp` integration now injects that script. It comes after the policy, still in `<head>`, and Astro hashes it.
- **The build check:** the `csp` integration checks every built page. The build failed as it should with a hash left out, and with a script placed before the policy.
- **Browser check** (Chromium, `npx wrangler dev`): no CSP message on the five pages, the 404 page included, in both themes, on first load, after switching and after a reload. Every item in the list works. With the stylesheet held back 800 ms, the light theme was set before the first paint. An inline script and a script from `example.com`, added by hand to a built page, were both blocked.
- `astro dev` has no policy. A dev server started before this commit must be restarted, or it has no theme script.

Once the live check passes, tick the last box and set the status to `done`.

**2026-12-12 (agent):** Pushed with the Owner's approval, and live. On `https://mymaples.com`, Chromium showed no CSP message and no third-party request on the five pages, the 404 page included, in both themes, on first load, after switching and after a reload. The Backdrop runs with the snow and with the leaves.
