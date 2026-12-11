import { Window } from "happy-dom";
import { describe, expect, it, vi } from "vitest";
import {
  readBackdropConditions,
  runBackdropIsland,
  shouldLoadBackdrop,
  shouldLoadSnow,
  snowScene,
  mapleScene,
  supportsWebGL,
  type BackdropConditions,
  type BackdropEnvironment,
  type Scene,
} from "./backdrop";

/** A scene with the leaves' decision that loads with `load`. */
const leavesLike = (load: Scene["load"]): Scene => ({ shouldLoad: shouldLoadBackdrop, load });

/** A desktop where every check passes. */
const allClear: BackdropConditions = {
  viewportWidth: 1280,
  prefersReducedMotion: false,
  saveData: false,
  webglSupported: true,
};

describe("should the Backdrop load?", () => {
  it("loads when every check passes", () => {
    expect(shouldLoadBackdrop(allClear)).toBe(true);
  });

  it("loads from exactly 768px, and not at 767px", () => {
    expect(shouldLoadBackdrop({ ...allClear, viewportWidth: 768 })).toBe(true);
    expect(shouldLoadBackdrop({ ...allClear, viewportWidth: 767 })).toBe(false);
  });

  it.each<[string, Partial<BackdropConditions>]>([
    ["on a phone-width viewport", { viewportWidth: 375 }],
    ["with reduced motion", { prefersReducedMotion: true }],
    ["with Save-Data", { saveData: true }],
    ["without WebGL", { webglSupported: false }],
  ])("falls back %s", (_, failing) => {
    expect(shouldLoadBackdrop({ ...allClear, ...failing })).toBe(false);
  });

  it("doesn't probe WebGL once a cheaper check has failed", () => {
    const probe = vi.fn(() => true);
    const conditions = {
      ...allClear,
      viewportWidth: 375,
      get webglSupported() {
        return probe();
      },
    };

    expect(shouldLoadBackdrop(conditions)).toBe(false);
    expect(probe).not.toHaveBeenCalled();
  });
});

function environment(overrides: {
  innerWidth?: number;
  reducedMotion?: boolean;
  connection?: { saveData?: boolean };
  getContext?: (kind: string) => unknown;
}): BackdropEnvironment & { createElement: ReturnType<typeof vi.fn> } {
  const createElement = vi.fn(() => ({ getContext: overrides.getContext ?? (() => null) }));
  return {
    innerWidth: overrides.innerWidth ?? 1280,
    matchMedia: (query) => ({
      matches: query === "(prefers-reduced-motion: reduce)" && (overrides.reducedMotion ?? false),
    }),
    navigator: { connection: overrides.connection },
    document: { createElement } as unknown as BackdropEnvironment["document"],
    createElement,
  };
}

const workingGL = () => ({ getExtension: () => ({ loseContext: () => {} }) });

describe("reading the conditions from the browser", () => {
  it("reads width, reduced motion and Save-Data", () => {
    const c = readBackdropConditions(
      environment({ innerWidth: 900, reducedMotion: true, connection: { saveData: true } }),
    );
    expect([c.viewportWidth, c.prefersReducedMotion, c.saveData]).toEqual([900, true, true]);
  });

  it("treats a browser without the Network Information API as not saving data", () => {
    expect(readBackdropConditions(environment({})).saveData).toBe(false);
  });

  it("only creates a WebGL context when the other checks pass", () => {
    const phone = environment({ innerWidth: 375, getContext: workingGL });
    expect(shouldLoadBackdrop(readBackdropConditions(phone))).toBe(false);
    expect(phone.createElement).not.toHaveBeenCalled();

    const desktop = environment({ getContext: workingGL });
    expect(shouldLoadBackdrop(readBackdropConditions(desktop))).toBe(true);
    expect(desktop.createElement).toHaveBeenCalledWith("canvas");
  });

  it("detects WebGL, WebGL 1 only, none, and a throwing probe", () => {
    expect(supportsWebGL(environment({ getContext: workingGL }))).toBe(true);
    expect(supportsWebGL(environment({ getContext: (kind) => (kind === "webgl" ? workingGL() : null) }))).toBe(true);
    expect(supportsWebGL(environment({ getContext: () => null }))).toBe(false);
    expect(
      supportsWebGL(
        environment({
          getContext: () => {
            throw new Error("blocked");
          },
        }),
      ),
    ).toBe(false);
  });
});

describe("Backdrop island", () => {
  const container = () => new Window().document.createElement("div") as unknown as HTMLElement;

  it("shows only the fallback, and loads no scene, when a check fails", async () => {
    const el = container();
    const loadScene = vi.fn(async () => {});

    expect(await runBackdropIsland(el, { ...allClear, saveData: true }, leavesLike(loadScene))).toBe("fallback");
    expect(el.dataset.backdrop).toBe("fallback");
    expect(loadScene).not.toHaveBeenCalled();
  });

  it("loads the scene into the island when every check passes", async () => {
    const el = container();
    const loadScene = vi.fn(async () => {});

    expect(await runBackdropIsland(el, allClear, leavesLike(loadScene))).toBe("loading");
    expect(el.dataset.backdrop).toBe("loading");
    expect(loadScene).toHaveBeenCalledWith(el);
  });

  it("goes back to the fallback if the scene fails to load", async () => {
    const el = container();
    const state = await runBackdropIsland(
      el,
      allClear,
      leavesLike(async () => {
        throw new Error("chunk failed");
      }),
    );

    expect(state).toBe("fallback");
    expect(el.dataset.backdrop).toBe("fallback");
  });
});

describe("should the snow load?", () => {
  it("loads on a phone, and without WebGL", () => {
    expect(shouldLoadSnow({ ...allClear, viewportWidth: 375 })).toBe(true);
    expect(shouldLoadSnow({ ...allClear, webglSupported: false })).toBe(true);
  });

  it.each<[string, Partial<BackdropConditions>]>([
    ["with reduced motion", { prefersReducedMotion: true }],
    ["with Save-Data", { saveData: true }],
  ])("falls back %s", (_, failing) => {
    expect(shouldLoadSnow({ ...allClear, ...failing })).toBe(false);
  });

  it("never probes WebGL", () => {
    const probe = vi.fn(() => true);
    const conditions = {
      ...allClear,
      get webglSupported() {
        return probe();
      },
    };

    expect(shouldLoadSnow(conditions)).toBe(true);
    expect(probe).not.toHaveBeenCalled();
  });

  it("is the island's decision when passed to it", async () => {
    const el = new Window().document.createElement("div") as unknown as HTMLElement;
    const load = vi.fn(async () => {});

    const phone = { ...allClear, viewportWidth: 375 };
    expect(await runBackdropIsland(el, phone, { shouldLoad: shouldLoadSnow, load })).toBe("loading");
    expect(load).toHaveBeenCalledWith(el);
  });
});

describe("the two scenes", () => {
  it("decide like the leaves and the snow", () => {
    expect(mapleScene().shouldLoad).toBe(shouldLoadBackdrop);
    expect(snowScene().shouldLoad).toBe(shouldLoadSnow);
  });
});
