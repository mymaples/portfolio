import type { BackdropEnvironment } from "../backdrop";

/** A stand-in for the browser the Backdrop reads its conditions from. */
export function backdropEnvironment(
  { reducedMotion = false, connection }: { reducedMotion?: boolean; connection?: { saveData?: boolean } } = {},
) {
  const listeners: (() => void)[] = [];
  const env: BackdropEnvironment = {
    matchMedia: (query) => {
      const isReducedMotion = query === "(prefers-reduced-motion: reduce)";
      return {
        get matches() {
          return isReducedMotion && reducedMotion;
        },
        addEventListener: (_: "change", listener: () => void) => {
          if (isReducedMotion) listeners.push(listener);
        },
      };
    },
    navigator: { connection },
  };
  return {
    env,
    /** The Visitor turns reduced motion on or off while the page is open. */
    setReducedMotion(on: boolean) {
      reducedMotion = on;
      listeners.forEach((listener) => listener());
    },
  };
}
