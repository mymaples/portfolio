import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { Window } from "happy-dom";
import { beforeAll, describe, expect, it } from "vitest";
import SiteNav from "./SiteNav.astro";

let container: AstroContainer;
beforeAll(async () => {
  container = await AstroContainer.create();
});

async function render(path = "/") {
  const html = await container.renderToString(SiteNav, {
    request: new Request(`https://example.com${path}`),
  });
  const { document } = new Window();
  document.body.innerHTML = html;
  return document;
}

function currentMarks(page: Awaited<ReturnType<typeof render>>) {
  return [...page.querySelectorAll('nav[aria-label="Site"] a')].map((a) => [
    a.textContent?.trim(),
    a.getAttribute("aria-current"),
  ]);
}

describe("Site nav", () => {
  it("links to Home, Projects, Scripts, Info and Contact, in that order", async () => {
    const page = await render();

    const links = [...page.querySelectorAll('nav[aria-label="Site"] a')].map((a) => ({
      text: a.textContent?.trim(),
      href: a.getAttribute("href"),
    }));
    expect(links).toEqual([
      { text: "Home", href: "/" },
      { text: "Projects", href: "/projects/" },
      { text: "Scripts", href: "/scripts/" },
      { text: "Info", href: "/info/" },
      { text: "Contact", href: "/contact/" },
    ]);
  });

  it("marks Home as the current page on the home page", async () => {
    expect(currentMarks(await render("/"))).toEqual([
      ["Home", "page"],
      ["Projects", null],
      ["Scripts", null],
      ["Info", null],
      ["Contact", null],
    ]);
  });

  it("marks Scripts as the current section on a Case page", async () => {
    expect(currentMarks(await render("/scripts/windows-update-reset/"))).toEqual([
      ["Home", null],
      ["Projects", null],
      ["Scripts", "true"],
      ["Info", null],
      ["Contact", null],
    ]);
  });

  it("marks Info as the current page on the Info page", async () => {
    expect(currentMarks(await render("/info/"))).toEqual([
      ["Home", null],
      ["Projects", null],
      ["Scripts", null],
      ["Info", "page"],
      ["Contact", null],
    ]);
  });

  it("marks Contact as the current page on the Contact page", async () => {
    expect(currentMarks(await render("/contact/"))).toEqual([
      ["Home", null],
      ["Projects", null],
      ["Scripts", null],
      ["Info", null],
      ["Contact", "page"],
    ]);
  });

  it("below sm, holds the links in a menu that a Menu button opens", async () => {
    const page = await render();

    const button = page.querySelector("button[data-menu-button]");
    expect(button?.getAttribute("type")).toBe("button");
    expect(button?.getAttribute("popovertarget")).toBe("site-menu");
    expect(button?.getAttribute("aria-controls")).toBe("site-menu");
    expect(button?.getAttribute("aria-expanded")).toBe("false");
    expect(button?.querySelector(".sr-only")?.textContent?.trim()).toBe("Menu");
    expect(button?.getAttribute("class")).toMatch(/\bsm:hidden\b/);

    const menu = page.getElementById("site-menu");
    expect(menu?.hasAttribute("popover")).toBe(true);
    expect(menu?.querySelectorAll('nav[aria-label="Site"] a')).toHaveLength(5);
  });

  it("has a close button inside the menu", async () => {
    const page = await render();

    const close = page.querySelector('#site-menu button[popovertargetaction="hide"]');
    expect(close?.getAttribute("type")).toBe("button");
    expect(close?.getAttribute("popovertarget")).toBe("site-menu");
    expect(close?.querySelector(".sr-only")?.textContent?.trim()).toBe("Close menu");
  });

  it("scrolls with the page instead of staying fixed to the top", async () => {
    const page = await render();

    const nav = page.querySelector("[data-site-nav]");
    expect(nav?.getAttribute("class")).not.toMatch(/\b(fixed|sticky)\b/);
    expect(nav?.hasAttribute("data-solid")).toBe(false);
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
});
