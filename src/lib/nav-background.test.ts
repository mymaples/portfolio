import { Window } from "happy-dom";
import { describe, expect, it } from "vitest";
import { trackNavBackground, type ObserverFactory } from "./nav-background";

function setup(navHeight = 64) {
  const { document } = new Window();
  document.body.innerHTML = `<header id="nav"></header><section id="about"></section>`;
  const nav = document.getElementById("nav") as unknown as HTMLElement;
  const about = document.getElementById("about") as unknown as Element;
  Object.defineProperty(nav, "offsetHeight", { value: navHeight });

  const fake = {
    callback: undefined as IntersectionObserverCallback | undefined,
    options: undefined as IntersectionObserverInit | undefined,
    observed: [] as Element[],
    disconnected: false,
  };
  const createObserver: ObserverFactory = (callback, options) => {
    fake.callback = callback;
    fake.options = options;
    return {
      observe: (target) => void fake.observed.push(target),
      disconnect: () => void (fake.disconnected = true),
    };
  };
  const stop = trackNavBackground(nav, about, createObserver);
  const report = (isIntersecting: boolean) =>
    fake.callback!([{ isIntersecting } as IntersectionObserverEntry], {} as IntersectionObserver);

  return { nav, about, fake, stop, report };
}

describe("nav background", () => {
  it("watches the Personal background, below the nav's own height", () => {
    const { about, fake } = setup(72);

    expect(fake.observed).toEqual([about]);
    expect(fake.options?.rootMargin).toBe("-72px 0px 0px 0px");
  });

  it("is transparent over the Personal background, solid past it, and transparent again on scrolling up", () => {
    const { nav, report } = setup();

    report(true);
    expect(nav.dataset.solid).toBe("false");
    report(false);
    expect(nav.dataset.solid).toBe("true");
    report(true);
    expect(nav.dataset.solid).toBe("false");
  });

  it("stops tracking when asked", () => {
    const { fake, stop } = setup();

    stop();
    expect(fake.disconnected).toBe(true);
  });
});
