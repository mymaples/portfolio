# 06: Fixed nav and in-page navigation

**What to build:** A nav fixed to the top of the screen at all times, with links to About, Projects and Skills. It is transparent while the Visitor is at the top of the page (over the Personal background) and turns solid once they scroll past the Personal background. Section links scroll smoothly, except when the Visitor has `prefers-reduced-motion` on, where they jump. All interactive elements on the page get visible focus states.

**Blocked by:** 04 (Personal background, CTA, Profile links and footer)

**Status:** ready-for-agent

- [ ] The nav stays visible at the top on all screen sizes while scrolling
- [ ] Links to About, Projects and Skills land on the right section without the fixed nav covering its heading
- [ ] The nav is transparent at the top and solid after scrolling past the Personal background, and back again on scrolling up
- [ ] Smooth scrolling is used unless reduced motion is preferred
- [ ] Every interactive element (nav links, CTA links, Actions, footer links) has a visible keyboard focus state
- [ ] The nav works and is readable on a phone
