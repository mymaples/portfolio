import { Window } from "happy-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { THEME_STORAGE_KEY, THEME_SWITCHING_ATTR } from "./theme";
import { initThemeRestore, revealRadius, switchMode, switchThemeFrom } from "./theme-transition";

describe("revealRadius", () => {
  it("reaches the farthest corner from a toggle at the top right", () => {
    // Toggle near the top-right corner of a 1000×600 viewport: the farthest corner is bottom-left.
    expect(revealRadius(960, 30, 1000, 600)).toBeCloseTo(Math.hypot(960, 570));
  });

  it("reaches every corner from the centre", () => {
    expect(revealRadius(500, 300, 1000, 600)).toBeCloseTo(Math.hypot(500, 300));
  });
});

describe("switchMode", () => {
  it("switches at once when reduced motion is preferred", () => {
    expect(switchMode(true, true, false)).toBe("instant");
    expect(switchMode(true, false, true)).toBe("instant");
  });

  it("reveals the whole page where View Transitions exist", () => {
    expect(switchMode(false, true, false)).toBe("reveal");
  });

  it("falls back to fading the colours without View Transitions", () => {
    expect(switchMode(false, false, false)).toBe("fade");
  });

  it("fades while a live scene runs, which a snapshot would freeze and layering it out makes lag", () => {
    expect(switchMode(false, true, true)).toBe("fade");
  });
});

describe("a page the browser brings back as it was left", () => {
  let window: Window;
  let root: HTMLElement;

  beforeEach(() => {
    vi.useFakeTimers();
    window = new Window({ url: "https://example.com/projects/" });
    window.document.body.innerHTML = "<button>Theme</button>";
    root = window.document.documentElement as unknown as HTMLElement;
    root.dataset.theme = "dark";
    vi.stubGlobal("window", window);
    vi.stubGlobal("document", window.document);
    // The switch's own timer, so the fake clock runs it.
    window.setTimeout = setTimeout as unknown as typeof window.setTimeout;
    window.clearTimeout = clearTimeout as unknown as typeof window.clearTimeout;
  });
  afterEach(() => {
    vi.runAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  const save = (theme: string) => window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  const show = (persisted: boolean) =>
    window.dispatchEvent(Object.assign(new window.Event("pageshow"), { persisted }));

  it.each([
    ["dark", "light"],
    ["light", "dark"],
  ])("goes from %s to the %s theme chosen on another page", (left, chosen) => {
    root.dataset.theme = left;
    initThemeRestore();
    save(chosen);
    show(true);
    expect(root.dataset.theme).toBe(chosen);
  });

  it("holds every colour transition off while the theme changes, and only then", () => {
    initThemeRestore();
    save("light");
    const seen: string[] = [];
    // The styles are flushed by reading the layout: what applies at that moment is what counts.
    Object.defineProperty(root, "offsetHeight", {
      get: () => seen.push(`${root.dataset.theme} ${root.getAttribute(THEME_SWITCHING_ATTR)}`),
    });
    show(true);
    expect(seen).toEqual(["light instant"]);
    expect(root.hasAttribute(THEME_SWITCHING_ATTR)).toBe(false);
  });

  it("ends a theme switch the Visitor left halfway", () => {
    initThemeRestore();
    switchThemeFrom(window.document.querySelector("button") as unknown as Element);
    expect(root.getAttribute(THEME_SWITCHING_ATTR)).toBe("fade");
    save("dark");
    show(true);
    expect(root.dataset.theme).toBe("dark");
    expect(root.hasAttribute(THEME_SWITCHING_ATTR)).toBe(false);
  });

  it("drops a theme switch that had not applied its theme yet when the Visitor left", () => {
    let update = () => {};
    Object.assign(window.document, {
      startViewTransition: (callback: () => void) => {
        update = callback;
        return { ready: Promise.resolve(), finished: new Promise(() => {}), skipTransition() {} };
      },
    });
    initThemeRestore();
    switchThemeFrom(window.document.querySelector("button") as unknown as Element);
    save("light");
    show(true);
    // The browser still runs a skipped transition's callback.
    update();
    expect(root.dataset.theme).toBe("light");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
  });

  it("keeps its theme when no valid one is saved", () => {
    root.dataset.theme = "light";
    initThemeRestore();
    show(true);
    expect(root.dataset.theme).toBe("light");
    save("sepia");
    show(true);
    expect(root.dataset.theme).toBe("light");
  });

  it("keeps its theme when storage is blocked", () => {
    root.dataset.theme = "light";
    const getStorage = vi.fn(() => {
      throw new Error("SecurityError");
    });
    initThemeRestore(getStorage);
    show(true);
    expect(getStorage).toHaveBeenCalled();
    expect(root.dataset.theme).toBe("light");
  });

  it("leaves a page that has just loaded to the inline script", () => {
    initThemeRestore();
    save("light");
    show(false);
    expect(root.dataset.theme).toBe("dark");
  });
});
