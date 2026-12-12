# Case library enter transition: design

## Intent
The Owner wants a transition when a Visitor goes to the Case library (`/scripts/`). Today it is a plain full page load.

## Decided with the Owner
- Style: calm rise, with the same values as Projects (`2026-12-12-projects-enter-transition-design.md`).
- Only when entering the Case library list page. A Case's own page (`/scripts/<slug>/`) and every other page change stay as they are.
- Chosen in a playground of three options: calm rise, read down (text rises from behind a line, cards open downward) and focus settle (all content goes from blurred to sharp at once). The playground is kept on the `prototype/scripts-transition` branch, in `playground/scripts-transition/`.

## Design
Same mechanism as Projects: CSS cross-document View Transitions, no JS, no change to the Content Security Policy. global.css already opts every page in with the `page-enter` type and turns every animation off. The Case library page alone adds its animation in a `<style is:global>` block, so only a navigation into it animates.

- The old page fades out in 150ms. Its named parts fade out with it (from Projects, its heading and cards are named), as on Projects.
- The new page fades in over 200ms. The nav sits in the same place on both pages, so it reads as still.
- The heading, the intro, the filter chips (when shown), the case count, then the first six Case cards, rise 16px and fade in over 320ms, `cubic-bezier(0.2, 0, 0, 1)`, 60ms apart: heading at 80ms, intro at 140ms, filter chips at 200ms, then the count and cards follow, 60ms apart. Without the filter chips (today, with one Category) everything after the intro moves up one slot: count at 200ms, card n at 260ms + 60ms × (n − 1). Later cards arrive with the page.
- Back and Forward into the Case library animate too. Clicking Scripts while on the Case library replays it.
- Names are set only while the transition runs, so the frosted cards blur what is behind them at all other times.

## Builder's calls
- The filter-chip slot is chosen in CSS with `:has()` on whether the filter bar is shown when the new page is captured. The bar is shown by a script; if a browser captures the page before the script runs, the bar is left out of the animation and appears with the page.

## Checked in the playground
The playground draws a real View Transition's layers: the new page's picture above the old one, the two blending with `plus-lighter`, and named parts above both. With these values, coming from Projects shows no ghost of the old page.
