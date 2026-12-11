Superseded in part by ADR-0004: the Backdrop no longer uses Three.js.

# Static Astro site, with Three.js only as a lazy Backdrop island

The Portfolio is a fully static Astro + TypeScript + Tailwind site, deployed to Cloudflare Pages at `https://mymaples.com`, with content kept as Zod-validated data. Most pages like this would ship no 3D at all. We still chose Three.js for the Backdrop, the ambient scene behind the Personal background and the nav, because visual impact matters to a frontend developer's portfolio. To protect the PRD's performance goals, Three.js is allowed only under these rules:

- It is used for the Backdrop and nothing else. It never carries content.
- It loads as a lazy island after the page is usable.
- It is never downloaded where the Backdrop fallback applies: viewports under 768px, `prefers-reduced-motion`, Save-Data and no WebGL.
- It is ambient only, with no pointer or scroll input, and pauses when off-screen or when the tab is hidden.

## Consequences

- Anyone adding a Three.js (or other WebGL) feature somewhere else, such as Project cards, is reopening this decision, not extending it.
- Plain CSS 3D is outside this decision: it downloads no library and needs no WebGL. The Project cards' pointer tilt is CSS transforms driven by a few lines of script (`src/lib/card-tilt.ts`). It is decoration only, never on touch and never with reduced motion. Moving that effect to Three.js would reopen this decision.
- The fallback check runs *before* the dynamic import, so a regression shows up as Three.js appearing in the network log on a phone.
