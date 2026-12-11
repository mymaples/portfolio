# Winter snow Backdrop: design

## Intent
The Owner wants a 2D winter snow animation on the home page. It replaces the maple leaves in winter only, so the site keeps its maple identity the rest of the year.

## Decided with the Owner
- Seasonal swap: snow in winter, leaves the rest of the year.
- Phones get snow too, with fewer flakes. Still off for reduced motion and Save-Data.

## Approaches
- **Canvas 2D scene, picked by date (chosen).** Small, no Three.js, runs on phones, reuses the Backdrop island and the leaf scene's pause and theme patterns.
- CSS/DOM snowflakes. Rejected: hundreds of animated nodes, no depth, harder to pause.
- Snow in Three.js. Rejected: the Owner asked for 2D, and ADR-0001 keeps WebGL off phones.

## Design
- Winter is December to February, by the Visitor's local date. `?season=winter|autumn` overrides it.
- Snow runs when it is winter and neither reduced motion nor Save-Data is on. Otherwise the existing fallback image shows.
- Three depth layers: far flakes are small, slow and faint; near ones are big, faster and brighter. Flakes sway, drift with a light wind and wrap around the edges.
- One flake per 6 000 CSS px², at most 220. Pixel ratio capped at 2.
- Dark theme: white flakes. Light theme: soft slate (`#8fa3b8`) so they show on the pale sky. The colour eases on a theme switch.
- No pointer or scroll input. Pauses off-screen and when the tab is hidden. Flakes do not steer around the name.
- In winter the Backdrop is marked `data-season="winter"`, so phones show the plain sky while the snow loads instead of the leaf image.

## Builder's calls
- Exact layer sizes, speeds and opacities (`SNOW_CONFIG` in `src/lib/snow/scene.ts`).
- A winter fallback image is out of scope.
