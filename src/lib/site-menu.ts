// The site menu: below sm (640px) the nav's links sit in a drawer, a popover
// that the Menu button opens through `popovertarget`. The browser opens and
// closes it with no script (Esc and a tap outside close it too); this only
// keeps the button's aria-expanded in step, closes a drawer left open when the
// screen widens to the inline nav or the Visitor taps the link to this page,
// and lets the drawer slide away in Safari.

/** The width at which the nav shows its links inline: Tailwind's `sm`. */
export const INLINE_NAV_QUERY = "(min-width: 40rem)";

interface WidthQuery {
  addEventListener(type: "change", listener: (event: { matches: boolean }) => void): void;
}

/**
 * Wires the drawer `menu` to its Menu `button`. Without the Popover API there
 * is no drawer (SiteNav.astro shows the links inline), so nothing to wire.
 *
 * `keepsClosingPopover`: whether the browser keeps a closing popover on screen
 * for its exit transition. Chromium does, through the `overlay` property.
 * Safari drops it at once, so there `data-closing` keeps the drawer shown
 * (SiteNav.astro) until its slide ends.
 */
export function initSiteMenu(
  menu: HTMLElement,
  button: HTMLElement,
  inlineNav: WidthQuery = matchMedia(INLINE_NAV_QUERY),
  keepsClosingPopover: boolean = CSS.supports("overlay", "auto"),
): void {
  if (typeof menu.hidePopover !== "function") return;
  menu.addEventListener("toggle", (event) => {
    button.setAttribute("aria-expanded", String((event as ToggleEvent).newState === "open"));
  });
  if (!keepsClosingPopover) {
    // Counts closings, so a slide cut short by reopening can't end a later one.
    let closings = 0;
    menu.addEventListener("beforetoggle", (event) => {
      menu.toggleAttribute("data-closing", (event as ToggleEvent).newState === "closed");
    });
    menu.addEventListener("toggle", async (event) => {
      if ((event as ToggleEvent).newState !== "closed") return;
      const closing = ++closings;
      await Promise.allSettled(menu.getAnimations().map((animation) => animation.finished));
      if (closing === closings && !menu.matches(":popover-open")) menu.removeAttribute("data-closing");
    });
  }
  // The link to this page loads nothing (lib/nav-press.ts cancels its click), so close the drawer here.
  menu.addEventListener("click", (event) => {
    if (event.defaultPrevented && menu.matches(":popover-open")) menu.hidePopover();
  });
  inlineNav.addEventListener("change", (event) => {
    if (event.matches && menu.matches(":popover-open")) menu.hidePopover();
  });
}
