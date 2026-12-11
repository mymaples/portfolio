import { describe, expect, it } from "vitest";
import { movedSectionHref, navLinks } from "./site-nav";

describe("navLinks", () => {
  it("on the home page, links to the Personal background in page and to the Projects, Interests and Case library pages", () => {
    expect(navLinks({ home: true })).toEqual([
      { label: "About", href: "#about" },
      { label: "Projects", href: "/projects/" },
      { label: "Interests", href: "/interests/" },
      { label: "Scripts", href: "/scripts/" },
    ]);
  });

  it("off the home page, links back to the home page's Personal background", () => {
    expect(navLinks({ home: false }).map((link) => link.href)).toEqual([
      "/#about",
      "/projects/",
      "/interests/",
      "/scripts/",
    ]);
  });
});

describe("movedSectionHref", () => {
  it("sends old home page links to the pages that replaced those sections", () => {
    expect(movedSectionHref("#projects")).toBe("/projects/");
    expect(movedSectionHref("#interests")).toBe("/interests/");
  });

  it("leaves every other link alone", () => {
    expect(movedSectionHref("#about")).toBeUndefined();
    expect(movedSectionHref("")).toBeUndefined();
    expect(movedSectionHref("#toString")).toBeUndefined();
  });
});
