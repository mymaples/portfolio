import { describe, expect, it } from "vitest";
import { currentState, movedSectionHref, navLinks } from "./site-nav";

describe("navLinks", () => {
  it("links to Home, then the Projects, Case library, Info and Contact pages", () => {
    expect(navLinks()).toEqual([
      { label: "Home", href: "/" },
      { label: "Projects", href: "/projects/" },
      { label: "Scripts", href: "/scripts/" },
      { label: "Info", href: "/info/" },
      { label: "Contact", href: "/contact/" },
    ]);
  });
});

describe("currentState", () => {
  it("marks the link to this page, with or without the trailing slash", () => {
    expect(currentState("/", "/")).toBe("page");
    expect(currentState("/projects/", "/projects/")).toBe("page");
    expect(currentState("/projects/", "/projects")).toBe("page");
    expect(currentState("/info/", "/info/")).toBe("page");
    expect(currentState("/contact/", "/contact/")).toBe("page");
  });

  it("marks the Case library as the section of a Case page", () => {
    expect(currentState("/scripts/", "/scripts/windows-update-reset/")).toBe("section");
  });

  it("never marks Home as a section, though every page sits under it", () => {
    expect(currentState("/", "/scripts/windows-update-reset/")).toBeUndefined();
    expect(currentState("/", "/projects/")).toBeUndefined();
  });

  it("leaves links to other pages unmarked", () => {
    expect(currentState("/scripts/", "/projects/")).toBeUndefined();
    expect(currentState("/projects/", "/")).toBeUndefined();
    expect(currentState("/scripts/", "/scripts-old/")).toBeUndefined();
    expect(currentState("/info/", "/scripts/")).toBeUndefined();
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
