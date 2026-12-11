import { Window } from "happy-dom";
import { describe, expect, it, vi } from "vitest";
import {
  readBackdropConditions,
  runBackdropIsland,
  shouldLoadBackdrop,
  type BackdropConditions,
  type BackdropEnvironment,
  type Scene,
} from "./backdrop";

/** A scene that loads with `load`. */
const scene = (load: Scene["load"]): Scene => ({ load });

/** Every check passes. */
const allClear: BackdropConditions = { prefersReducedMotion: false, saveData: false };

describe("should the Backdrop load?", () => {
  it("loads when neither reduced motion nor Save-Data is set", () => {
    expect(shouldLoadBackdrop(allClear)).toBe(true);
  });

  it.each<[string, Partial<BackdropConditions>]>([
    ["with reduced motion", { prefersReducedMotion: true }],
    ["with Save-Data", { saveData: true }],
  ])("falls back %s", (_, failing) => {
    expect(shouldLoadBackdrop({ ...allClear, ...failing })).toBe(false);
  });
});

function environment(overrides: {
  reducedMotion?: boolean;
  connection?: { saveData?: boolean };
}): BackdropEnvironment {
  return {
    matchMedia: (query) => ({
      matches: query === "(prefers-reduced-motion: reduce)" && (overrides.reducedMotion ?? false),
    }),
    navigator: { connection: overrides.connection },
  };
}

describe("reading the conditions from the browser", () => {
  it("reads reduced motion and Save-Data", () => {
    const c = readBackdropConditions(environment({ reducedMotion: true, connection: { saveData: true } }));
    expect(c).toEqual({ prefersReducedMotion: true, saveData: true });
  });

  it("treats a browser without the Network Information API as not saving data", () => {
    expect(readBackdropConditions(environment({})).saveData).toBe(false);
  });
});

describe("Backdrop island", () => {
  const container = () => new Window().document.createElement("div") as unknown as HTMLElement;

  it("shows only the fallback, and loads no scene, when a check fails", async () => {
    const el = container();
    const loadScene = vi.fn(async () => {});

    expect(await runBackdropIsland(el, { ...allClear, saveData: true }, scene(loadScene))).toBe("fallback");
    expect(el.dataset.backdrop).toBe("fallback");
    expect(loadScene).not.toHaveBeenCalled();
  });

  it("loads the scene into the island when every check passes", async () => {
    const el = container();
    const loadScene = vi.fn(async () => {});

    expect(await runBackdropIsland(el, allClear, scene(loadScene))).toBe("loading");
    expect(el.dataset.backdrop).toBe("loading");
    expect(loadScene).toHaveBeenCalledWith(el);
  });

  it("goes back to the fallback if the scene fails to load", async () => {
    const el = container();
    const state = await runBackdropIsland(
      el,
      allClear,
      scene(async () => {
        throw new Error("chunk failed");
      }),
    );

    expect(state).toBe("fallback");
    expect(el.dataset.backdrop).toBe("fallback");
  });
});
