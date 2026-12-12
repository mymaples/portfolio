# 05: Dependency safety

**What to build:** A deploy stops when an npm package the site builds with has a known high or critical vulnerability, and Cloudflare installs exactly the versions in `package-lock.json`. A bad package version is one of the few ways someone could change the live site without the Owner's accounts.

**Blocked by:** None - can start immediately

**Status:** done

- [x] `package.json` has `"audit": "npm audit --audit-level=high"`, and `build` runs it first
- [x] The build fails on a high or critical advisory, and passes when there is none
- [x] A Cloudflare build log shows the install step uses `npm ci` (or `npm clean-install`). If it doesn't, the deploy doc says how to change it
- [x] The deploy doc says what to do when an advisory blocks a deploy

## Decisions already made

- **Chosen by the Owner on 2026-12-12**, with issues 04 and 06.
- **The cost:** a newly published advisory blocks every deploy, an urgent fix included, until the package is updated. The deploy doc must give the way round it: update the package (`npm audit fix`, or a newer version), or, for an advisory that doesn't touch the built site, run `npm audit` with `--omit=dev` for that one deploy and note why in the commit.

## Context

- Reading the build log is already on the Owner's list (it should show the tests passing and `wrangler 4.171.1`); do both checks from the same log.
- Commit locally, then ask the Owner before pushing: a push to `main` deploys the live site.

## Comments

**2026-12-12 (agent):** Done except the Cloudflare build log, which only the Owner can read.

- **Test first:** `src/lib/package-scripts.test.ts` failed on both checks (no `audit` script; `build` didn't start with it), then passed once `package.json` had them.
- **Audit today:** `npm audit --audit-level=high` exits 0. It lists 4 moderate advisories (`css-what` via `css-select`, `svgo` and `astro`), which don't block. `npm audit fix --force` would downgrade `astro` to 5.15.9, so leave them until `astro` ships a fix.
- **Failing case:** a throwaway project (lockfile only, nothing installed) with `lodash@4.17.11` made `npm run audit` exit 1 on a critical advisory.
- **Build:** `npm run build` exit 0: the audit ran first, 0 errors, 0 warnings, 273 tests passed.
- **Review:** `/code-review medium` found two gaps in the deploy doc, both fixed there. It now warns against `--omit=dev` when the advisory is in `wrangler` or a package it depends on, and says that `--omit=dev` hides every other dev advisory too. It also says that an unreachable registry blocks a deploy on purpose, and how to get past it for one deploy. Build rerun after: exit 0, 273 tests. `security-review` not run: no headers, CSP, forms or Visitor input changed.
- **Browser check:** skipped. No page, style or script changed.
- **Deploy doc:** new section "Dependency audit": what to look for in the build log (`npm clean-install` or `npm ci`; if it says `npm install`, set the build command to `npm ci && npm run build`), and what to do when an advisory blocks a deploy.

Left for the Owner: in the next Cloudflare build log, check the install line, along with the tests passing and `wrangler 4.171.1`. Then tick the third box and set the status to `done`.

**2026-12-12 (agent):** Pushed with the Owner's approval (`f0f7903`). On GitHub, the "Workers Builds: portfolio" check passed (build `4b71ff8b-3d92-4a3f-9f99-16973389aa9b`). The check run doesn't include the log. So it is still unconfirmed that the dashboard runs `npm run build` (and with it the audit), and the install line is unchecked too. `curl -sI` shows the home page, `/projects/` and the 404 page served as before, with all seven security headers once each.

**2026-12-12 (Owner, recorded by agent):** The log of build `4b71ff8b` shows `npm clean-install`, the tests passing and `wrangler 4.171.1`. The tests run only inside `npm run build`, which starts with the audit, so the audit ran too. Done. Commits: `f0f7903`, `68c441b`.
