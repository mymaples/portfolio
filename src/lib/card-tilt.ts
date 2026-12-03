/** How far a Project card tilts, in degrees, with the pointer at its edge. */
export const MAX_TILT_DEG = 2;

/** A card's tilt (degrees) and where its glare sits (percent of the card). */
export interface Tilt {
  rotateX: number;
  rotateY: number;
  glareX: number;
  glareY: number;
}

type Rect = Pick<DOMRect, "left" | "top" | "width" | "height">;

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/**
 * The tilt for a pointer at (x, y) over a card: the side under the pointer
 * tips away, as if pressed, up to `max` degrees at the edges. The glare
 * follows the pointer.
 */
export function tiltAt(x: number, y: number, rect: Rect, max = MAX_TILT_DEG): Tilt {
  const px = clamp01((x - rect.left) / rect.width);
  const py = clamp01((y - rect.top) / rect.height);
  return {
    // `+ 0` turns -0 into 0.
    rotateX: (0.5 - py) * 2 * max + 0,
    rotateY: (px - 0.5) * 2 * max + 0,
    glareX: px * 100,
    glareY: py * 100,
  };
}

/**
 * Tilts `card` toward a mouse or pen while it moves over it, by writing
 * --rx, --ry, --gx and --gy, and `data-tilting` while it does. Touch never
 * tilts, and nothing tilts while reduced motion is preferred. Returns a
 * function that stops tracking.
 */
export function attachCardTilt(card: HTMLElement, reducedMotion = matchMedia("(prefers-reduced-motion: reduce)")) {
  let frame = 0;

  const settle = () => {
    cancelAnimationFrame(frame);
    delete card.dataset.tilting;
    card.style.setProperty("--rx", "0deg");
    card.style.setProperty("--ry", "0deg");
  };

  const onMove = (event: PointerEvent) => {
    if (event.pointerType === "touch" || reducedMotion.matches) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const tilt = tiltAt(event.clientX, event.clientY, card.getBoundingClientRect());
      card.dataset.tilting = "";
      card.style.setProperty("--rx", `${tilt.rotateX}deg`);
      card.style.setProperty("--ry", `${tilt.rotateY}deg`);
      card.style.setProperty("--gx", `${tilt.glareX}%`);
      card.style.setProperty("--gy", `${tilt.glareY}%`);
    });
  };

  card.addEventListener("pointermove", onMove);
  card.addEventListener("pointerleave", settle);
  return () => {
    card.removeEventListener("pointermove", onMove);
    card.removeEventListener("pointerleave", settle);
    settle();
  };
}
