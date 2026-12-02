/** The parts of an IntersectionObserver the nav needs; tests pass a fake. */
export type ObserverFactory = (
  callback: IntersectionObserverCallback,
  options: IntersectionObserverInit,
) => Pick<IntersectionObserver, "observe" | "disconnect">;

const browserObserver: ObserverFactory = (callback, options) => new IntersectionObserver(callback, options);

/**
 * Keeps the nav transparent while any of `section` (the Personal background)
 * is visible below it, and solid once the Visitor has scrolled past it.
 * The state is written to `nav.dataset.solid` ("true" | "false") for CSS.
 * Returns a function that stops tracking.
 */
export function trackNavBackground(
  nav: HTMLElement,
  section: Element,
  createObserver: ObserverFactory = browserObserver,
): () => void {
  const observer = createObserver(
    (entries) => {
      const latest = entries[entries.length - 1];
      if (latest) nav.dataset.solid = String(!latest.isIntersecting);
    },
    // Shrink the viewport's top edge by the nav's height, so the nav turns
    // solid as soon as the section has fully passed underneath it.
    { rootMargin: `-${nav.offsetHeight}px 0px 0px 0px`, threshold: 0 },
  );
  observer.observe(section);
  return () => observer.disconnect();
}
