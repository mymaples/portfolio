# Contact page and Site menu: design

_Approved by the Owner on 2026-12-16. A small change: short design._

## Why

Clients (small offices without IT, see `.scratch/case-library/spec.md`) had no way to reach the Owner. The Owner asked for a simple Contact page at `/contact/` with contact details only.

## Decisions (the Owner's)

- **Address:** `chris.goh@mymaples.com`. mymaples.com mail already goes to Microsoft 365 (MX `mymaples-com.mail.protection.outlook.com`), so Cloudflare Email Routing is not used. It would have to replace that MX record.
- **Scope: page only.** The earlier contact-form plan (Worker + Email Routing), the `/scripts/` `noindex`, and the Case page's "Have a similar problem?" CTA all stay as they were.
- **Entry: a "Contact" nav link.** Five links don't fit beside the theme toggle at 320px (about 284px needed, 236px free). So below 640px the links move into the **Site menu**: a Menu button at top left opens a drawer that slides in from the left over a dimmed page. This was the Owner's idea. In the playground (branch `prototype/mobile-nav`) the Owner chose it (variant A) over a panel under the button (variant B).

## Approaches considered

- A "Contact me" link in the home CTA only: no nav change, but no way in from other pages. Not chosen.
- A nav link with the Site menu below 640px: chosen.

## Design

- `profile.json` gains a required `email`, validated in `profile-content.ts`.
- `/contact/` uses `PageLayout`. It shows the email as a `mailto:` link and the Profile links (layout below). No form, no script, no enter transition. It is indexed.
- Site menu (`SiteNav.astro`): one element, `#site-menu`, with the `popover` attribute.
  - Below 640px it is the drawer:
    - width `min(78vw, 300px)`;
    - opens in 240ms, slowing as it arrives, and closes in 160ms, speeding up;
    - the scrim is `--theme-scrim`;
    - a maple bar marks the current page;
    - with reduced motion it fades in over 150ms and doesn't move.
  - From 640px it is the inline row of links, centred as before.
  - The Popover API opens and closes the drawer, so no script is needed for that: Esc, a tap outside or the X close it.
  - `src/lib/site-menu.ts` (a bundled module, not inline, so the CSP is unchanged):
    - keeps the Menu button's `aria-expanded` in step;
    - closes a drawer left open when the screen widens to 640px.
- New theme tokens: `--theme-panel` (drawer background) and `--theme-scrim`.

## Layout (added later the same day)

The Owner asked which FlyonUI "Contact us" block suits the site and chose
two columns, based on the left half of "Contact Us 10", in the
`prototype/contact-layout` playground (variant B). The other options were the
first version, and the same items in one column. Only the layout was borrowed:
no FlyonUI code, and the site's own colours and type.

- **From md, two columns** under the heading. On phones it is one column, with the card last.
- **Left:** the intro, then each way to reach the Owner as an icon, a question and the detail:
  - "Have an IT problem?" with the email;
  - "Want to see my work?" with the Profile links;
  - "Want to try a fix yourself?" with the Case library (Scripts).
- **Right:** a card, "What to put in your email": the device and its system, the exact error or a screenshot, when it started, and how many people it stops. It ends with "Please don't send passwords". If a form comes later, it can take the card's place.
- The page's `h1` stays in `PageLayout`, so the columns start under it. In the playground the card was level with the heading.

## Left to the builder

- Copy: the intro, the three questions and the email tips are drafts for the Owner to edit.
- The drawer background is `neutral-900` in dark theme. The playground used `#121212`, a little darker.
