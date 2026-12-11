import { describe, expect, it } from "vitest";
import { navLinks } from "./site-nav";

describe("navLinks", () => {
  it("on the home page, links to its sections in page and to the Case library", () => {
    expect(navLinks({ home: true })).toEqual([
      { label: "About", href: "#about" },
      { label: "Projects", href: "#projects" },
      { label: "Interests", href: "#interests" },
      { label: "Scripts", href: "/scripts/" },
    ]);
  });

  it("off the home page, links back to the home page's sections", () => {
    expect(navLinks({ home: false }).map((link) => link.href)).toEqual([
      "/#about",
      "/#projects",
      "/#interests",
      "/scripts/",
    ]);
  });
});
