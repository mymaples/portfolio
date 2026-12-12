# 05: Dependency safety

**What to build:** A deploy stops when an npm package the site builds with has a known high or critical vulnerability, and Cloudflare installs exactly the versions in `package-lock.json`. A bad package version is one of the few ways someone could change the live site without the Owner's accounts.

**Blocked by:** None - can start immediately

**Status:** ready-for-agent

- [ ] `package.json` has `"audit": "npm audit --audit-level=high"`, and `build` runs it first
- [ ] The build fails on a high or critical advisory, and passes when there is none
- [ ] A Cloudflare build log shows the install step uses `npm ci` (or `npm clean-install`). If it doesn't, the deploy doc says how to change it
- [ ] The deploy doc says what to do when an advisory blocks a deploy

## Decisions already made

- **Chosen by the Owner on 2026-12-12**, with issues 04 and 06.
- **The cost:** a newly published advisory blocks every deploy, an urgent fix included, until the package is updated. The deploy doc must give the way round it: update the package (`npm audit fix`, or a newer version), or, for an advisory that doesn't touch the built site, run `npm audit` with `--omit=dev` for that one deploy and note why in the commit.

## Context

- Reading the build log is already on the Owner's list (it should show the tests passing and `wrangler 4.171.1`); do both checks from the same log.
- Commit locally, then ask the Owner before pushing: a push to `main` deploys the live site.

## Comments
