# Projects enter transition: design

## Intent
The Owner wants a transition when a Visitor goes to the Projects page. Today it is a plain full page load.

## Decided with the Owner
- Style: calm rise. The nav looks still, the old page fades out fast, then the heading and the Project cards rise and fade in, the cards one after another.
- Only when entering Projects. Every other page change stays as it is.

## Approaches
- **Calm rise, CSS cross-document View Transitions (chosen).** Calm, close to the site's style, no JS and no change to the Content Security Policy.
- Maple circle growing from the clicked link. Rejected: the same move as the theme switch, so it could read as a theme change, and it needs JS to pass the click point to the next page.
- Title hand-off: the nav's "Projects" grows into the page heading. Rejected: small text blurs while it scales, and each page must name its elements differently.

## Design
- The site is a static multi-page site (no ClientRouter), so this uses cross-document View Transitions. Chrome and Edge 126+ and Safari 18.2+ animate; other browsers load the page as today.
- Every page opts in, only when reduced motion is off, and the opt-in tags the transition with the `page-enter` type. Both pages of a navigation must opt in.
- Pages other than Projects turn the animation off, so their swap stays instant. The rules use the `page-enter` type, so the theme switch's own View Transition is untouched.
- The Projects page alone holds the animation, so only a navigation into Projects animates:
  - the old page fades out in 150ms. Home's Backdrop is frozen in the old page's picture, so it must leave fast;
  - the new page fades in over 200ms. The nav sits in the same place on both pages, so it reads as still;
  - the heading, then the first six cards, rise 16px and fade in over 320ms. Heading at 80ms, card n at 140ms + 60ms × (n − 1). Later cards arrive with the page.
- Back and Forward into Projects animate too. Clicking Projects while on Projects replays it.

## Builder's calls
- Exact easing (`cubic-bezier(0.2, 0, 0, 1)`) and the six-card limit.
