import { Window } from "happy-dom";
import { describe, expect, it } from "vitest";
import { sceneInitScript, sceneOf } from "./season";

/**
 * Runs the inline script as if it sat inside a Backdrop, on a day in
 * `month` (1 = January), with a URL query and a Save-Data setting.
 */
function runInitScript({ month, search = "", saveData }: { month: number; search?: string; saveData?: boolean }) {
  const backdrop = new Window().document.createElement("div") as unknown as HTMLElement;
  const FakeDate = class {
    getMonth() {
      return month - 1;
    }
  };
  const navigator = saveData === undefined ? {} : { connection: { saveData } };
  new Function("document", "location", "navigator", "Date", sceneInitScript)(
    { currentScript: { parentElement: backdrop } },
    { search },
    navigator,
    FakeDate,
  );
  return backdrop;
}

describe("which scene the Backdrop shows", () => {
  it.each([12, 1, 2])("is snow in month %i (winter)", (month) => {
    expect(sceneOf(runInitScript({ month }))).toBe("snow");
  });

  it.each([3, 4, 5, 6, 7, 8, 9, 10, 11])("is leaves in month %i", (month) => {
    expect(sceneOf(runInitScript({ month }))).toBe("leaves");
  });

  it("lets ?scene= override the date, for previewing", () => {
    expect(sceneOf(runInitScript({ month: 7, search: "?scene=snow" }))).toBe("snow");
    expect(sceneOf(runInitScript({ month: 12, search: "?scene=leaves" }))).toBe("leaves");
  });

  it("ignores an unknown ?scene=", () => {
    expect(sceneOf(runInitScript({ month: 12, search: "?scene=rain" }))).toBe("snow");
    expect(sceneOf(runInitScript({ month: 7, search: "?other=1" }))).toBe("leaves");
  });

  it("marks Save-Data, so CSS keeps the fallback image instead of a sky that would never get snow", () => {
    expect(runInitScript({ month: 12, saveData: true }).dataset.saveData).toBe("");
    expect(runInitScript({ month: 12, saveData: false }).dataset.saveData).toBeUndefined();
    expect(runInitScript({ month: 12 }).dataset.saveData).toBeUndefined();
  });

  it("is leaves when the script never ran", () => {
    expect(sceneOf(new Window().document.createElement("div") as unknown as HTMLElement)).toBe("leaves");
  });
});
