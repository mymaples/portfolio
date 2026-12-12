# 06: Account security checklist

**What to build:** `docs/account-security.md`, a checklist the Owner works through in GitHub, Cloudflare and the domain registrar. Anyone who gets into one of those accounts can change the live site or point the domain elsewhere, whatever the code does. Each item says where the setting is and has a box to tick.

**Blocked by:** None - can start immediately

**Status:** ready-for-human (the agent writes the doc; only the Owner can change the settings)

- [ ] GitHub, Cloudflare and the registrar: a passkey or hardware key as the second factor, recovery codes stored offline
- [ ] GitHub: `main` protected against force pushes and deletion; SSH keys, deploy keys and authorised apps checked, unknown ones removed
- [ ] Cloudflare: members and API tokens checked; the Worker builds from this repo only
- [ ] Domain: registrar transfer lock on, DNSSEC on
- [ ] DNS: a CAA record that allows only the certificate authorities Cloudflare uses
- [ ] The Owner has ticked each item in the doc

## Decisions already made

- **Chosen by the Owner on 2026-12-12**, with issues 04 and 05.

## Context

- The repo's remote is the `mymaples` SSH alias; check which GitHub account it signs in as.
- Look up the current CAA values in Cloudflare's docs before writing them down: Cloudflare's certificate authorities change.

## Comments

**2026-12-12 (agent):** Wrote `docs/account-security.md` and linked it from `docs/project-overview.md`. The settings are the Owner's to change.

- **Accounts:** the `mymaples` SSH alias signs in to GitHub as `mymaples`. The repo is public, so the doc is too: it names menu paths, not account details. The registrar is GoDaddy (RDAP), and the nameservers are Cloudflare's.
- **State before (checked from outside):** no branch ruleset on `main`; domain status only `active`, so the transfer lock is off; no CAA record; no DS record, so no DNSSEC. The doc's "Check from outside" commands show each of these, and show the change once it is made.
- **CAA values:** from Cloudflare's docs (pages dated 2026-04): `letsencrypt.org`, `pki.goog; cansignhttpexchanges=yes`, `ssl.com`. Once any CAA record exists, Cloudflare adds hidden records for all its CAs, including Sectigo and `issuewild`.
- **Added beyond the list:** the email account that receives password resets, GoDaddy auto-renew and contact email, and optional Cloudflare notifications.
- **Test first:** skipped; this is a doc, with no code to test. The outside checks stand in for it: each shows the "before" state today.
- **Build:** `npm run build` exit 0: 0 errors, 0 warnings, 273 tests passed.
- **Browser check:** skipped. No page, style or script changed.

Left for the Owner: work through the doc and tick its boxes. Then ask the agent to run the outside checks and tick this issue's boxes.
- **Review:** `/code-review medium` found two problems, both fixed. (1) The Cloudflare build item accepted only `npm run build`, so an Owner who had set `npm ci && npm run build` (as the deploy doc says) might remove `npm ci`; it now accepts both. (2) The DNSSEC section claimed that GoDaddy rejects a wrong DS record, which isn't confirmed. It now says to check each value by hand, run the `type=A` query (1.1.1.1 checks DNSSEC, so `"Status":2` means a bad DS record), and delete the DS record at once if that query fails. Build rerun after: exit 0. `security-review` not run: no headers, CSP, forms or Visitor input changed.
