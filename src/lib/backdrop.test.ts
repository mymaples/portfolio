import { Window } from "happy-dom";
import { describe, expect, it, vi } from "vitest";
import { backdropEnvironment } from "./__fixtures__/backdrop-environment";
import {
  readBackdropConditions,
  runBackdropIsland,
  shouldLoadBackdrop,
  type BackdropConditions,
  type Scene,
} from "./backdrop";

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

describe("reading the conditions from the browser", () => {
  it("reads reduced motion and Save-Data", () => {
    const c = readBackdropConditions(backdropEnvironment({ reducedMotion: true, connection: { saveData: true } }).env);
    expect(c).toEqual({ prefersReducedMotion: true, saveData: true });
  });

  it("treats a browser without the Network Information API as not saving data", () => {
    expect(readBackdropConditions(backdropEnvironment().env).saveData).toBe(false);
  });
});

describe("Backdrop island", () => {
  const container = () => new Window().document.createElement("div") as unknown as HTMLElement;
  const usable = Promise.resolve();
  /** A scene that starts with `start`. */
  const sceneWith = (start = vi.fn(() => ({ dispose: vi.fn() }))) => ({ load: vi.fn(async () => start), start });

  it("shows only the fallback, and loads no scene, when a check fails", async () => {
    const el = container();
    const { env } = backdropEnvironment({ connection: { saveData: true } });
    const scene = sceneWith();

    expect(await runBackdropIsland(el, env, scene, usable)).toBe("fallback");
    expect(el.dataset.backdrop).toBe("fallback");
    expect(scene.load).not.toHaveBeenCalled();
  });

  it("loads the scene into the island when every check passes", async () => {
    const el = container();
    const scene = sceneWith();

    expect(await runBackdropIsland(el, backdropEnvironment().env, scene, usable)).toBe("loading");
    expect(el.dataset.backdrop).toBe("loading");
    expect(scene.start).toHaveBeenCalledWith(el);
  });

  it("goes back to the fallback if the scene fails to load", async () => {
    const el = container();
    const scene: Scene = {
      load: async () => {
        throw new Error("chunk failed");
      },
    };
    const state = await runBackdropIsland(el, backdropEnvironment().env, scene, usable);

    expect(state).toBe("fallback");
    expect(el.dataset.backdrop).toBe("fallback");
  });

  describe("when reduced motion is turned on", () => {
    it("before the page is usable: shows the fallback at once and never fetches the scene", async () => {
      const el = container();
      const { env, setReducedMotion } = backdropEnvironment();
      const scene = sceneWith();
      let pageIsUsable = () => {};
      const settled = runBackdropIsland(el, env, scene, new Promise((resolve) => (pageIsUsable = resolve)));

      setReducedMotion(true);
      expect(el.dataset.backdrop).toBe("fallback");

      setReducedMotion(false);
      pageIsUsable();
      expect(await settled).toBe("fallback");
      expect(scene.load).not.toHaveBeenCalled();
      expect(el.dataset.backdrop).toBe("fallback");
    });

    it("while the scene is being fetched: shows the fallback at once and never starts the scene", async () => {
      const el = container();
      const { env, setReducedMotion } = backdropEnvironment();
      const { start } = sceneWith();
      let fetched = () => {};
      const load = vi.fn(() => new Promise<typeof start>((resolve) => (fetched = () => resolve(start))));
      const settled = runBackdropIsland(el, env, { load }, usable);
      await vi.waitFor(() => expect(load).toHaveBeenCalled());

      setReducedMotion(true);
      expect(el.dataset.backdrop).toBe("fallback");

      setReducedMotion(false);
      fetched();
      expect(await settled).toBe("fallback");
      expect(start).not.toHaveBeenCalled();
      expect(el.dataset.backdrop).toBe("fallback");
    });
  });
});
