import { describe, expect, it } from "vitest";
import { backdropSeason } from "./season";

/** Local date, month counted from 1. */
const on = (month: number, day = 15) => new Date(2026, month - 1, day);

describe("which season the Backdrop shows", () => {
  it.each([12, 1, 2])("is winter in month %i", (month) => {
    expect(backdropSeason(on(month))).toBe("winter");
  });

  it.each([3, 4, 5, 6, 7, 8, 9, 10, 11])("is autumn (the leaves) in month %i", (month) => {
    expect(backdropSeason(on(month))).toBe("autumn");
  });

  it("starts winter on 1 December and ends it after the last day of February", () => {
    expect(backdropSeason(on(11, 30))).toBe("autumn");
    expect(backdropSeason(on(12, 1))).toBe("winter");
    expect(backdropSeason(new Date(2028, 1, 29))).toBe("winter");
    expect(backdropSeason(on(3, 1))).toBe("autumn");
  });

  it("lets ?season= override the date, for previewing", () => {
    expect(backdropSeason(on(7), "?season=winter")).toBe("winter");
    expect(backdropSeason(on(12), "?season=autumn")).toBe("autumn");
  });

  it("ignores an unknown or missing ?season=", () => {
    expect(backdropSeason(on(12), "?season=spring")).toBe("winter");
    expect(backdropSeason(on(7), "?other=1")).toBe("autumn");
    expect(backdropSeason(on(7), "")).toBe("autumn");
  });
});
