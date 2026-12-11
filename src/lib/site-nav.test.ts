import { describe, expect, it } from "vitest";
import { movedSectionHref, navLinks } from "./site-nav";

describe("navLinks", () => {
  it("on the home page, links to the Personal background in page and to the Projects and Case library pages", () => {
    expect(navLinks({ home: true })).toEqual([
      { label: "About", href: "#about" },
      { label: "Projects", href: "/projects/" },
      { label: "Scripts", href: "/scripts/" },
    ]);
  });

  it("off the home page, links back to the home page's Personal background", () => {
    expect(navLinks({ home: false }).map((link) => link.href)).toEqual([
      "/#about",
      "/projects/",
      "/scripts/",
    ]);
  });
});

describe("movedSectionHref", () => {
  it("sends old home page links to the page that replaced that section", () => {
    expect(movedSectionHref("#projects")).toBe("/projects/");
  });

  it("leaves every other link alone", () => {
    expect(movedSectionHref("#about")).toBeUndefined();
    expect(movedSectionHref("#interests")).toBeUndefined();
    expect(movedSectionHref("")).toBeUndefined();
    expect(movedSectionHref("#toString")).toBeUndefined();
  });
});
