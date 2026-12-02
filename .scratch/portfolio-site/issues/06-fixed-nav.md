# 06: Fixed nav and in-page navigation

**What to build:** A nav fixed to the top of the screen at all times, with links to About, Projects and Skills. It is transparent while the Visitor is at the top of the page (over the Personal background) and turns solid once they scroll past the Personal background. Section links scroll smoothly, except when the Visitor has `prefers-reduced-motion` on, where they jump. All interactive elements on the page get visible focus states.

**Blocked by:** 04 (Personal background, CTA, Profile links and footer)

**Status:** done

- [x] The nav stays visible at the top on all screen sizes while scrolling
- [x] Links to About, Projects and Skills land on the right section without the fixed nav covering its heading
- [x] The nav is transparent at the top and solid after scrolling past the Personal background, and back again on scrolling up
- [x] Smooth scrolling is used unless reduced motion is preferred
- [x] Every interactive element (nav links, CTA links, Actions, footer links) has a visible keyboard focus state
- [x] The nav works and is readable on a phone

## Comments

**2026-12-02 (agent):** Done. `npm test`: 64 passing. `npm run build`: 0 check errors.
- **Nav:** `src/components/SiteNav.astro` is a `fixed` header on every screen size. Its `nav[aria-label="Sections"]` links to `#about`, `#projects` and `#skills`. The Owner's name shows on the left from `sm` up. On phones only the three links show, right-aligned, with 44px tap targets. The right side leaves room for the theme toggle (issue 07).
- **Transparent → solid:** `src/lib/nav-background.ts` watches `#about` with an IntersectionObserver whose top edge sits at the bottom of the nav. It writes `data-solid="true|false"` on the header, and Tailwind `data-[solid=true]:` variants style each state. The HTML starts with `false`, so without JS the nav stays transparent. A unit test with a fake observer covers transparent → solid → transparent and checks that the rootMargin uses the nav's height.
- **Landing below the nav:** `--nav-height` (4rem) in `global.css` sets both the nav's height and `html { scroll-padding-top }`.
- **Smooth scroll:** `scroll-behavior: smooth` applies only inside `@media (prefers-reduced-motion: no-preference)`. With reduced motion the colour transition is off too.
- **Focus:** nav links get the same `focus-visible` outline as the CTA links and Actions. A base `:focus-visible` rule in `global.css` covers any element that doesn't set its own.
- **Checked in headless Chromium** at 1280×800, and at 375×700 with reduced motion:
  - the nav is `position: fixed`; it is transparent at the top, solid at Projects and Skills, and transparent again back at About;
  - every heading lands below the nav (nav bottom 65px, headings at 96px or lower);
  - `scroll-behavior` is `smooth` on desktop and `auto` with reduced motion;
  - tabbing through all 8 links shows an outline on each.
- Issue 07 will need light-theme versions of the solid nav's colours.
