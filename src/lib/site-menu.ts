// The site menu: below sm (640px) the nav's links sit in a drawer, a popover
// that the Menu button opens through `popovertarget`. The browser opens and
// closes it with no script (Esc and a tap outside close it too); this only
// keeps the button's aria-expanded in step and closes a drawer left open when
// the screen widens to the inline nav.

/** The width at which the nav shows its links inline: Tailwind's `sm`. */
export const INLINE_NAV_QUERY = "(min-width: 40rem)";

interface WidthQuery {
  addEventListener(type: "change", listener: (event: { matches: boolean }) => void): void;
}

/**
 * Wires the drawer `menu` to its Menu `button`. Without the Popover API there
 * is no drawer (SiteNav.astro shows the links inline), so nothing to wire.
 */
export function initSiteMenu(
  menu: HTMLElement,
  button: HTMLElement,
  inlineNav: WidthQuery = matchMedia(INLINE_NAV_QUERY),
): void {
  if (typeof menu.hidePopover !== "function") return;
  menu.addEventListener("toggle", (event) => {
    button.setAttribute("aria-expanded", String((event as ToggleEvent).newState === "open"));
  });
  inlineNav.addEventListener("change", (event) => {
    if (event.matches && menu.matches(":popover-open")) menu.hidePopover();
  });
}
