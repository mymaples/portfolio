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
