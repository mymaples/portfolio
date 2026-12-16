# Site menu: a closing you can see

_Approved by the Owner on 2026-12-16. A small change: short design._

## Why

On phones (below 640px) the Site menu drawer slid away in 160ms, speeding up as it left. The Owner couldn't see it: closing looked instant. Opening (240ms, slowing as it arrives) was fine.

## Approaches considered

All in the playground on branch `prototype/menu-close` (`playground/menu-close/`), with opening the same in each:

- A, as it was: 160ms, `cubic-bezier(0.4, 0, 1, 1)`. Not chosen.
- **B, 240ms, `cubic-bezier(0.4, 0, 0.2, 1)`: as long as opening, easing in and out. Chosen.**
- C, 300ms, `cubic-bezier(0.3, 0, 0, 1)`: glides off, slowing at the end. The slowest to close.
- D, B plus a fade of the whole drawer.

## Design

- `SiteNav.astro`: the closed `.site-menu` rule's `translate`, `overlay` and `display` transitions become 240ms, eased `cubic-bezier(0.4, 0, 0.2, 1)`. `::backdrop` fades out over the same 240ms.
- Opening is unchanged. Reduced motion stays a 150ms fade both ways, with no movement. Its dimmed page now also fades out in 150ms: at 240ms it was still visible when the drawer went, and cut off.
- No script. Tapping a link still loads the next page at once; the drawer doesn't slide away first. Out of scope.
- `SiteNav.test.ts` checks the closing and opening timings in the component's styles.
