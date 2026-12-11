// Keeps a clicked nav control highlighted until the cursor leaves it.
//
// A nav link loads a new page, and the browser often shows no :hover there
// until the mouse moves, so the highlight would blink out under a still
// cursor. The clicked link's href goes into sessionStorage; the new page marks
// that link with data-pressed (styled like hover) and clears the mark once
// the cursor is seen anywhere else.

const KEY = "site-nav:pressed";

/** Marks `el` pressed until the pointer leaves it, or first moves outside it. */
export function holdPressed(el: Element, doc: Document = el.ownerDocument): void {
  el.setAttribute("data-pressed", "");
  const release = () => {
    el.removeAttribute("data-pressed");
    el.removeEventListener("pointerleave", release);
    doc.removeEventListener("pointermove", onMove);
  };
  const onMove = (event: Event) => {
    if (!el.contains(event.target as Node)) release();
  };
  el.addEventListener("pointerleave", release);
  doc.addEventListener("pointermove", onMove);
}

/** Wires the links and the theme toggle inside `nav`. */
export function initNavPress(nav: Element, storage: Storage = sessionStorage): void {
  const links = [...nav.querySelectorAll<HTMLAnchorElement>("a[href]")];

  const pressedHref = storage.getItem(KEY);
  storage.removeItem(KEY);
  const pressed = links.find((a) => a.getAttribute("href") === pressedHref);
  if (pressed) holdPressed(pressed);

  for (const link of links) {
    link.addEventListener("click", () => storage.setItem(KEY, link.getAttribute("href") ?? ""));
  }
  nav.querySelector("[data-theme-toggle]")?.addEventListener("click", (event) => {
    holdPressed(event.currentTarget as Element);
  });
}
