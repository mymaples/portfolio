// Keeps a clicked nav control highlighted until the cursor leaves it.
//
// A nav link loads a new page, and the browser often shows no :hover there
// until the mouse moves, so the highlight would blink out under a still
// cursor. The clicked link's href goes into sessionStorage; the new page marks
// that link with PRESSED_ATTR (styled like hover) and clears the mark once
// the cursor is seen anywhere else.

/** The `sessionStorage` key holding the href of the nav link just clicked. */
export const NAV_PRESS_STORAGE_KEY = "site-nav:pressed";

/**
 * Marks a pressed nav control. SiteNav.astro styles it through Tailwind's
 * `data-[pressed]:` variants, which cannot read this constant: rename both.
 */
export const PRESSED_ATTR = "data-pressed";

/** The nav's links, inside `[data-site-nav]`. */
const LINK_SELECTOR = "a[href]";

/**
 * Runs inline right after the nav, before first paint, and marks the clicked
 * link. The module script (initNavPress) runs only once the page is parsed,
 * and a frame can paint before that: without this, the highlight blinks off
 * and back on. It leaves the key in storage; initNavPress reads it to release
 * the mark when the cursor leaves. Kept as a string because it is inlined
 * verbatim and cannot import anything.
 */
export const navPressInitScript = `try{var h=sessionStorage.getItem(${JSON.stringify(NAV_PRESS_STORAGE_KEY)});if(h!==null)document.querySelectorAll(${JSON.stringify(`[data-site-nav] ${LINK_SELECTOR}`)}).forEach(function(a){if(a.getAttribute("href")===h)a.setAttribute(${JSON.stringify(PRESSED_ATTR)},"")})}catch(e){}`;

/** Marks `el` pressed until the pointer leaves it, or first moves outside it. */
export function holdPressed(el: Element, doc: Document = el.ownerDocument): void {
  el.setAttribute(PRESSED_ATTR, "");
  const release = () => {
    el.removeAttribute(PRESSED_ATTR);
    el.removeEventListener("pointerleave", release);
    doc.removeEventListener("pointermove", onMove);
  };
  const onMove = (event: Event) => {
    if (!el.contains(event.target as Node)) release();
  };
  el.addEventListener("pointerleave", release);
  doc.addEventListener("pointermove", onMove);
}

/**
 * Whether a click on a link loads its page in this tab. A modifier key opens
 * it elsewhere (new tab, new window, download), and a cancelled click goes
 * nowhere; either way the next page in this tab must not show it pressed.
 */
function loadsHere(event: MouseEvent): boolean {
  return !(event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey);
}

/** Wires the links and the theme toggle inside `nav`. */
export function initNavPress(nav: Element, storage: Storage = sessionStorage): void {
  const links = [...nav.querySelectorAll<HTMLAnchorElement>(LINK_SELECTOR)];

  const pressedHref = storage.getItem(NAV_PRESS_STORAGE_KEY);
  storage.removeItem(NAV_PRESS_STORAGE_KEY);
  const pressed = links.find((a) => a.getAttribute("href") === pressedHref);
  if (pressed) holdPressed(pressed);

  for (const link of links) {
    link.addEventListener("click", (event) => {
      if (loadsHere(event)) storage.setItem(NAV_PRESS_STORAGE_KEY, link.getAttribute("href") ?? "");
    });
  }
  nav.querySelector("[data-theme-toggle]")?.addEventListener("click", (event) => {
    holdPressed(event.currentTarget as Element);
  });
}
