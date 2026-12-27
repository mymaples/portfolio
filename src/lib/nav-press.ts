// Keeps a clicked nav control highlighted until the cursor leaves it.
//
// A nav link loads a new page, and the browser often shows no :hover there
// until the mouse moves, so the highlight would blink out under a still
// cursor. The clicked link's href goes into sessionStorage; the new page marks
// that link with PRESSED_ATTR (styled like hover) and clears the mark once
// the cursor is seen anywhere else. When the cursor has moved on before the new
// page arrives, the link it is on by then is saved instead.
//
// While a View Transition plays there is no :hover at all: the browser finds
// only <html> under the cursor. The highlight then follows the cursor by where
// the nav's controls are, and :hover takes over once the transition ends.
//
// The link to the page the Visitor is already on loads nothing: a reload would
// flash the page and play its enter transition again.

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

/** Whether the pointer is where `el` is, whatever the browser finds there. */
function isWithin(el: Element, event: PointerEvent): boolean {
  const { left, width, top, bottom } = el.getBoundingClientRect();
  // A nav link's hover background, its ::after, is wider than its word (SiteNav.astro).
  const background = parseFloat(el.ownerDocument.defaultView?.getComputedStyle(el, "::after").width ?? "") || 0;
  const reach = Math.max(width, background) / 2;
  return Math.abs(event.clientX - (left + width / 2)) < reach && event.clientY >= top && event.clientY < bottom;
}

/** Whether the pointer is on `el`: by the event's target, or by position while that can only be `<html>`. */
function isOver(el: Element, event: PointerEvent): boolean {
  if (event.target === el.ownerDocument.documentElement) return isWithin(el, event);
  return el.contains(event.target as Node);
}

/** Marks `el` pressed until the pointer leaves it, or first moves outside it. */
export function holdPressed(el: Element, doc: Document = el.ownerDocument): void {
  el.setAttribute(PRESSED_ATTR, "");
  const release = () => {
    el.removeAttribute(PRESSED_ATTR);
    for (const left of [el, doc.documentElement]) left.removeEventListener("pointerleave", release);
    doc.removeEventListener("pointermove", onMove);
  };
  const onMove = (event: Event) => {
    if (!isOver(el, event as PointerEvent)) release();
  };
  // The page too: the cursor can leave the window from a control the browser never saw it enter.
  for (const left of [el, doc.documentElement]) left.addEventListener("pointerleave", release);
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

/** Whether a link opens a web page in this tab, rather than a new tab, a download or the Visitor's mail app. */
function opensPageHere(link: HTMLAnchorElement): boolean {
  return /^https?:$/.test(link.protocol) && !link.target && !link.hasAttribute("download");
}

/** Takes the href the last page saved, so it marks a link only once. Null when there is none, or storage is blocked. */
function takePressedHref(getStorage: () => Storage): string | null {
  try {
    const storage = getStorage();
    const href = storage.getItem(NAV_PRESS_STORAGE_KEY);
    storage.removeItem(NAV_PRESS_STORAGE_KEY);
    return href;
  } catch {
    return null;
  }
}

/** Saves the href of the link to highlight on the next page, or null for none. */
function savePressedHref(getStorage: () => Storage, href: string | null): void {
  try {
    if (href === null) getStorage().removeItem(NAV_PRESS_STORAGE_KEY);
    else getStorage().setItem(NAV_PRESS_STORAGE_KEY, href);
  } catch {
    // Blocked or full: the highlight just won't carry over to the next page.
  }
}

/**
 * Wires the links and the theme toggle inside `nav`. Storage is passed as a
 * getter because merely reading `window.sessionStorage` can throw (e.g.
 * blocked cookies); the nav works without it.
 */
export function initNavPress(nav: Element, getStorage: () => Storage = () => sessionStorage): void {
  const links = [...nav.querySelectorAll<HTMLAnchorElement>(LINK_SELECTOR)];

  const pressedHref = takePressedHref(getStorage);
  const pressed = links.find((a) => a.getAttribute("href") === pressedHref);
  if (pressed) holdPressed(pressed);

  // Whether another page is on its way: any link on the page may have been clicked, not only the nav's.
  // Not beforeunload: a mailto: link fires it too, and Safari on iOS never does.
  let leaving = false;
  const doc = nav.ownerDocument;
  doc.addEventListener("click", (event) => {
    const link = (event.target as Element).closest<HTMLAnchorElement>(LINK_SELECTOR);
    if (link && loadsHere(event) && opensPageHere(link)) leaving = true;
  });
  // Back can bring this page back as it was left, with its script still running.
  doc.defaultView?.addEventListener("pageshow", (event) => {
    if (event.persisted) leaving = false;
  });

  for (const link of links) {
    link.addEventListener("click", (event) => {
      if (!loadsHere(event)) return;
      // "page" only: on a Case's page Scripts is marked "true", and still leads up to the list.
      // While another page is on its way, let the click through: it replaces that load, so the Visitor stays.
      if (link.getAttribute("aria-current") === "page" && !leaving) {
        event.preventDefault();
        return;
      }
      savePressedHref(getStorage, link.getAttribute("href") ?? "");
    });
    // The cursor may move on before the next page arrives. A finger has no hover: its taps are clicks.
    link.addEventListener("pointerenter", (event) => {
      if (leaving && event.pointerType !== "touch") savePressedHref(getStorage, link.getAttribute("href"));
    });
    // As the View Transition starts, the browser says a still cursor left the link: go by where it is.
    link.addEventListener("pointerleave", (event) => {
      if (leaving && event.pointerType !== "touch" && !isWithin(link, event)) savePressedHref(getStorage, null);
    });
  }
  const themeToggle = nav.querySelector("[data-theme-toggle]");
  themeToggle?.addEventListener("click", () => holdPressed(themeToggle));

  // Stands in for :hover while a View Transition plays.
  const controls = themeToggle ? [...links, themeToggle] : links;
  doc.addEventListener("pointermove", (event) => {
    if (event.target !== doc.documentElement || event.pointerType === "touch") return;
    const over = controls.find((control) => isOver(control, event));
    if (over && !over.hasAttribute(PRESSED_ATTR)) holdPressed(over);
  });
}
