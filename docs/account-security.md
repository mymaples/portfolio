# Account security

Anyone who gets into one of these accounts can change the live site or point `mymaples.com` somewhere else, whatever the code does:

- **GitHub** (`mymaples`): a push to `main` deploys the site.
- **Cloudflare**: it builds the site, serves it, and holds the DNS.
- **GoDaddy**: the domain's registrar. It decides which nameservers the domain uses.
- **The email account all three send to**: a password reset in any of them goes there.

Only the Owner can change these settings. Tick each box once it is done. Menu names below were checked on 2026-12-12; the dashboards move things around now and then.

Work top to bottom. DNSSEC comes last because a mistake there can take the domain offline.

## 1. Sign-in

Use a passkey or a security key as the second factor. If an account doesn't offer one, use an authenticator app. Don't use SMS: a phone number can be moved to another SIM.

Store the recovery codes offline, such as on paper or in a password manager. Don't keep them in the email account they would help recover.

- [x] **Email account:** passkey or security key on; recovery codes stored offline; recovery phone and recovery email are ones you still control.
- [x] **GitHub:** Settings → **Password and authentication**. Add a passkey or a security key. Download the recovery codes from the same page.
- [x] **Cloudflare:** My Profile → **Authentication** → **Two-Factor Authentication**. Add a security key. Save the backup codes it shows.
- [x] **GoDaddy:** Account Settings → **Login & PIN** → **2-Step Verification**. Use a passkey or an authenticator app if it offers one. Save any backup codes.

## 2. GitHub

- [x] **Protect `main`.** Repo `mymaples/portfolio` → Settings → **Rules** → **Rulesets** → **New ruleset** → **New branch ruleset**.
  - Name: `main`. Enforcement status: **Active**.
  - Target branches → **Add target** → **Include default branch**.
  - Rules: tick **Restrict deletions** and **Block force pushes**. Leave the others off, so ordinary pushes to `main` still deploy.
  - **Create**.
- [x] **SSH keys.** Settings → **SSH and GPG keys**. Remove any key you don't recognise. The key on the Windows PC is `~/.ssh/mymaples`; to match it, run `ssh-keygen -lf ~/.ssh/mymaples.pub` and compare the `SHA256:` fingerprint.
- [x] **Deploy keys.** Repo → Settings → **Deploy keys**. The site doesn't use any; remove any you find.
- [x] **Personal access tokens.** Settings → **Developer settings** → **Personal access tokens**, both **Fine-grained tokens** and **Tokens (classic)**. Delete any you don't use.
- [x] **Apps.** Settings → **Applications**.
  - **Installed GitHub Apps**: Cloudflare's app should be there. Open **Configure** and set **Repository access** to **Only select repositories** → `mymaples/portfolio`. Uninstall any app you don't recognise.
  - **Authorized OAuth Apps** and **Authorized GitHub Apps**: revoke any you don't recognise or no longer use.
- [x] **Sessions and log.** Settings → **Sessions**: sign out any device you don't recognise. Skim Settings → **Security log** for sign-ins or changes you didn't make.

## 3. Cloudflare

- [x] **Members.** Manage Account → **Members**. Only you should be listed. Remove anyone else.
- [x] **API tokens.** My Profile → **API Tokens**, and Manage Account → **Account API Tokens**. Delete tokens you don't recognise. Workers Builds may have made a token for the `portfolio` build: keep that one. If the **Global API Key** was ever pasted anywhere, select **Change** to replace it.
- [x] **The Worker builds from this repo only.** **Workers & Pages** → `portfolio` → **Settings** → **Build**:
  - Git repository: `mymaples/portfolio`.
  - Production branch: `main`.
  - Build command: `npm run build`, or `npm ci && npm run build` if you changed it as [Dependency audit](deploy-cloudflare-pages.md#dependency-audit) says. Keep the `npm ci` part if it is there. Deploy command: `npx wrangler deploy`.
  - If anything else is listed, such as another repo or an extra deploy hook, remove it.
- [ ] **Notifications** (optional). Notifications → **Add**. Pick the alerts for a new member or a new API token, if offered, so a change you didn't make reaches your email.

## 4. Domain (GoDaddy)

- [x] **Transfer lock on.** Domain Portfolio → `mymaples.com` → **Domain Settings**. Set the **Transfer** lock (it may say **Domain lock**) to **On**. On means nobody can move the domain to another registrar without turning it off first. GoDaddy may ask for a code, and the change can take up to 90 minutes to show. It doesn't affect DNS, email or the site.
- [x] **Contact email.** Same page: the registrant email is one you read. Transfer and expiry notices go there.
- [x] **Auto-renew on.** A domain that lapses can be registered by someone else.

## 5. DNS: CAA records

A CAA record says which certificate authorities may issue a certificate for `mymaples.com`. Today there is none, so any of them may. Cloudflare's Universal SSL uses Let's Encrypt, Google Trust Services and SSL.com ([Cloudflare: certificate authorities](https://developers.cloudflare.com/ssl/reference/certificate-authorities/), checked 2026-12-12).

Zone `mymaples.com` → **DNS** → **Records** → **Add record**, three times:

| Type | Name | Tag | CA domain name |
| --- | --- | --- | --- |
| CAA | `@` | Only allow specific hostnames | `letsencrypt.org` |
| CAA | `@` | Only allow specific hostnames | `pki.goog; cansignhttpexchanges=yes` |
| CAA | `@` | Only allow specific hostnames | `ssl.com` |

Once a zone has any CAA record, Cloudflare adds records for every CA it uses, including wildcards and its backup CA (Sectigo). The dashboard doesn't show those, but the check below does ([Cloudflare: CAA records](https://developers.cloudflare.com/ssl/edge-certificates/caa-records/)). So the site's certificate keeps renewing even if Cloudflare changes CA.

CAA covers subdomains too. If another service ever needs a certificate for `mymaples.com` or a subdomain, add a CAA record for its CA first. Email (MX) isn't affected.

- [x] Three CAA records added, and the check below lists them.

## 6. DNS: DNSSEC

DNSSEC signs the DNS answers, so a resolver can tell when someone has forged them. It needs two halves: Cloudflare signs, and GoDaddy publishes a DS record that points at Cloudflare's key. With only the first half, nothing is checked. If the DS record at GoDaddy is wrong, resolvers that check DNSSEC, such as 1.1.1.1 and 8.8.8.8, can't find the site at all. Don't count on GoDaddy to catch a typo. Check each value against Cloudflare before you save, and run the check below straight after.

1. Cloudflare: zone `mymaples.com` → **DNS** → **Settings** → **DNSSEC** → **Enable DNSSEC**. It shows a DS record: key tag, algorithm (13), digest type (2) and digest.
2. GoDaddy: Domain Portfolio → `mymaples.com` → **DNS** → **DNSSEC** → **Add** a DS record ([GoDaddy: Add a DS record](https://www.godaddy.com/help/add-a-ds-record-23865)). Copy the four values from Cloudflare exactly. If the algorithm list has no number 13, it is "ECDSA Curve P-256 with SHA-256".
3. Run the `type=A` query under "Check from outside". 1.1.1.1 checks DNSSEC, so `"Status":2` there means the DS record is wrong. If so, delete the DS record at GoDaddy at once. Resolvers may keep the bad one for up to a day.
4. Wait. Cloudflare's DNSSEC panel says **Success** once it sees the DS record. That usually takes an hour and can take up to two days.

If you ever move the domain's nameservers away from Cloudflare, delete the DS record at GoDaddy first and wait a day before changing them.

- [x] DNSSEC enabled in Cloudflare, DS record added at GoDaddy, Cloudflare shows **Success**, and the check below shows a DS record.

## Check from outside

Anyone can run these; they need no account. Run them after sections 2, 4, 5 and 6.

```sh
# Section 2: lists `deletion` and `non_fast_forward` (force pushes) once the ruleset is active
curl -s https://api.github.com/repos/mymaples/portfolio/rules/branches/main

# Section 4: status includes "client transfer prohibited" once the lock is on (today: only "active")
curl -sL https://rdap.verisign.com/com/v1/domain/mymaples.com | grep -o '"status":\[[^]]*\]'

# Section 5: lists letsencrypt.org, pki.goog and ssl.com, plus the CAs Cloudflare adds (on 2026-12-22: comodoca.com, which is Sectigo, and digicert.com), as issue and issuewild
curl -s -H 'accept: application/dns-json' 'https://cloudflare-dns.com/dns-query?name=mymaples.com&type=CAA'

# Section 6: has an "Answer" with the DS record, and "AD":true (the answer was verified)
curl -s -H 'accept: application/dns-json' 'https://cloudflare-dns.com/dns-query?name=mymaples.com&type=DS&do=1'
curl -s -H 'accept: application/dns-json' 'https://cloudflare-dns.com/dns-query?name=mymaples.com&type=A&do=1'   # "Status":0 and "AD":true; "Status":2 means a bad DS record

# The site still answers
curl -sI https://mymaples.com | head -1    # 200
```

Sections 1 and 3 can't be checked from outside.

- [ ] Every box above is ticked.
