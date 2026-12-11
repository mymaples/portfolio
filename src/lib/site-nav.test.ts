import { describe, expect, it } from "vitest";
import { movedSectionHref, navLinks } from "./site-nav";

describe("navLinks", () => {
  it("links to the Projects and Case library pages, and not to the Personal background", () => {
    expect(navLinks()).toEqual([
      { label: "Projects", href: "/projects/" },
      { label: "Scripts", href: "/scripts/" },
    ]);
  });
});

describe("movedSectionHref", () => {
  it("sends old home page links to the page that replaced that section", () => {
    expect(movedSectionHref("#projects")).toBe("/projects/");
  });

  it("leaves every other link alone", () => {
    expect(movedSectionHref("#interests")).toBeUndefined();
    expect(movedSectionHref("")).toBeUndefined();
    expect(movedSectionHref("#toString")).toBeUndefined();
  });
});
