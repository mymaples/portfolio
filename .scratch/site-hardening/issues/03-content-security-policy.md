# 03: Content Security Policy

**What to build:** Each page allows only the Portfolio's own scripts, styles and images, so an injected script doesn't run. It also makes the browser enforce the rule in ADR-0002 that pages make no third-party request. A Visitor notices no difference.

**Blocked by:** 02 (baseline security headers): it sets the policy's `frame-ancestors` part and the way headers are checked

**Status:** ready-for-agent

- [ ] Every page, the 404 page included, has a policy that starts from `default-src 'self'` and also limits `object-src`, `base-uri` and `form-action`
- [ ] `script-src` has no `'unsafe-inline'` and no `'unsafe-eval'`; inline scripts are allowed by hash
- [ ] Hashes are worked out by the build, never typed by hand, so editing a script can't break the live site
- [ ] No CSP message in the console on any page, in both themes, on first load and after switching theme
- [ ] These still work, checked in a real browser against `npx wrangler dev`:
  - [ ] A remembered light theme shows with no dark flash
  - [ ] Theme switch: on the home page (fade, the scene keeps running) and on another page (circle reveal)
  - [ ] Backdrop: `/?scene=snow`, `/?scene=leaves`, and the fallback image with reduced motion
  - [ ] The Entrance on the home page, with the words of the name arriving one after another
  - [ ] Project card tilt and glare
  - [ ] The pressed nav link stays highlighted after a page change
  - [ ] Copy and Download on a Case page
  - [ ] An old `/#projects` link still goes to the Projects page
- [ ] Shown to work: an inline script added to a built page by hand is blocked, and so is a script from another domain
- [ ] A test or build check fails if a page has an inline script the policy doesn't allow
- [ ] After the Owner approves the push: no CSP message on the live pages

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
