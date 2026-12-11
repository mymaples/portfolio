import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { Window } from "happy-dom";
import { beforeAll, describe, expect, it } from "vitest";
import SiteNav from "./SiteNav.astro";

let container: AstroContainer;
beforeAll(async () => {
  container = await AstroContainer.create();
});

async function render(props?: { home?: boolean }) {
  const html = await container.renderToString(SiteNav, { props });
  const { document } = new Window();
  document.body.innerHTML = html;
  return document;
}

describe("Site nav", () => {
  it("links to About, Projects, Interests and Scripts, in that order", async () => {
    const page = await render();

    const links = [...page.querySelectorAll('nav[aria-label="Sections"] a')].map((a) => ({
      text: a.textContent?.trim(),
      href: a.getAttribute("href"),
    }));
    expect(links).toEqual([
      { text: "About", href: "#about" },
      { text: "Projects", href: "#projects" },
      { text: "Interests", href: "#interests" },
      { text: "Scripts", href: "/scripts/" },
    ]);
  });

  it("starts transparent, before the Visitor has scrolled", async () => {
    const page = await render();

    expect(page.querySelector("[data-site-nav]")?.getAttribute("data-solid")).toBe("false");
  });

  it("has a theme toggle button naming the action for each theme", async () => {
    const page = await render();

    const toggle = page.querySelector("button[data-theme-toggle]");
    expect(toggle?.getAttribute("type")).toBe("button");

    // Both names are rendered; CSS shows the one for the current theme.
    const names = [...toggle!.querySelectorAll(".sr-only")].map((span) => ({
      text: span.textContent?.trim(),
      hiddenIn: span.className.match(/\b(dark|light):hidden\b/)?.[1],
    }));
    expect(names).toEqual([
      { text: "Switch to light theme", hiddenIn: "light" },
      { text: "Switch to dark theme", hiddenIn: "dark" },
    ]);
  });

  it("shows a sun in dark theme and a moon in light theme", async () => {
    const page = await render();

    const sun = page.querySelector('[data-theme-toggle] [data-icon="sun"]');
    const moon = page.querySelector('[data-theme-toggle] [data-icon="moon"]');
    expect(sun?.getAttribute("class")).toContain("light:hidden");
    expect(moon?.getAttribute("class")).toContain("dark:hidden");
    expect(sun?.getAttribute("aria-hidden")).toBe("true");
    expect(moon?.getAttribute("aria-hidden")).toBe("true");
  });

  it("off the home page, links back to the home page sections and starts solid", async () => {
    const page = await render({ home: false });

    const hrefs = [...page.querySelectorAll('nav[aria-label="Sections"] a')].map((a) => a.getAttribute("href"));
    expect(hrefs).toEqual(["/#about", "/#projects", "/#interests", "/scripts/"]);
    expect(page.querySelector("[data-site-nav]")?.getAttribute("data-solid")).toBe("true");
  });
});
