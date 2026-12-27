import { readFileSync } from "node:fs";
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

  // The Owner chose these three in the prototype/nav-gap playground (option D).
  it("from sm up, leaves the same gap between every two words", async () => {
    const page = await render();

    const list = page.querySelector('nav[aria-label="Site"] ul')?.getAttribute("class")?.split(" ");
    expect(list).toEqual(expect.arrayContaining(["sm:flex-row", "sm:gap-12"]));
    // Equal columns would centre each word in the widest one's width: uneven gaps between the words.
    expect(list?.filter((name) => /^sm:(grid|auto-cols)/.test(name))).toEqual([]);

    // Any padding would add to the gap, so from sm up each link is as wide as its word.
    for (const link of page.querySelectorAll('nav[aria-label="Site"] a')) {
      expect(link.getAttribute("class")?.split(" ")).toContain("sm:px-0");
    }
  });

  it("from sm up, shows the same-size background behind every link, however short its word", async () => {
    const page = await render();

    for (const link of page.querySelectorAll('nav[aria-label="Site"] a')) {
      const classes = link.getAttribute("class")?.split(" ");
      expect(classes).toEqual(
        expect.arrayContaining(["sm:after:w-21", "sm:hover:after:bg-raised/70", "sm:data-[pressed]:after:bg-raised/70"]),
      );
      // The link's own background is as wide as its word, so only the drawer uses it.
      expect(classes?.filter((name) => /(^|:)bg-/.test(name) && !name.includes("after:") && !name.includes("before:"))).toEqual([
        "max-sm:hover:bg-raised/70",
        "max-sm:data-[pressed]:bg-raised/70",
      ]);
    }
  });

  it("sits its icons on the same side margin as the page's content", async () => {
    const page = await render();
    const paddings = (classes = "") => classes.split(" ").filter((name) => /(^|:)p[xlr]-/.test(name));

    const layout = readFileSync(new URL("../layouts/PageLayout.astro", import.meta.url), "utf8");
    const content = paddings(layout.match(/<main class="([^"]*)"/)?.[1]);
    expect(content).toEqual(["px-6"]);
    expect(paddings(page.querySelector(".nav-row")?.getAttribute("class") ?? "")).toEqual(content);

    // Each 44px button hangs into the margin by the space around its 20px icon (12px),
    // and the Menu button by 2px more, as its lines start further inside the icon.
    expect(page.querySelector("[data-theme-toggle]")?.getAttribute("class")?.split(" ")).toContain("-mr-3");
    expect(page.querySelector("[data-menu-button]")?.getAttribute("class")?.split(" ")).toContain("-ml-3.5");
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

// The drawer's motion, from the playground the Owner chose it in (prototype/menu-close).
describe("Site menu drawer motion", () => {
  const source = readFileSync(new URL("./SiteNav.astro", import.meta.url), "utf8");
  const rule = (selector: string) =>
    source.match(new RegExp(`\\n\\s*${selector.replace(/[.:[\]]/g, "\\$&")} \\{([^}]*)\\}`))?.[1] ?? "";

  it("closes in 240ms, easing in and out, so the Visitor sees it slide away", () => {
    const closed = rule(".site-menu");
    expect(closed).toMatch(/translate 240ms cubic-bezier\(0\.4, 0, 0\.2, 1\)/);
    expect(closed).toMatch(/overlay 240ms allow-discrete/);
    expect(closed).toMatch(/display 240ms allow-discrete/);
  });

  it("fades the dimmed page out over the same 240ms", () => {
    const backdrop = rule(".site-menu::backdrop");
    expect(backdrop).toMatch(/background-color 240ms/);
    expect(backdrop).toMatch(/overlay 240ms allow-discrete/);
    expect(backdrop).toMatch(/display 240ms allow-discrete/);
  });

  it("with reduced motion, fades the drawer and the dimmed page together in 150ms", () => {
    const reduced = source.match(/@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n {4}\}/)?.[1] ?? "";
    const inReduced = (selector: string) =>
      reduced.match(new RegExp(`\\n\\s*${selector.replace(/[.:[\]]/g, "\\$&")} \\{([^}]*)\\}`))?.[1] ?? "";
    expect(inReduced(".site-menu")).toMatch(/opacity 150ms/);
    const backdrop = inReduced(".site-menu::backdrop");
    expect(backdrop).toMatch(/background-color 150ms/);
    expect(backdrop).toMatch(/overlay 150ms allow-discrete/);
    expect(backdrop).toMatch(/display 150ms allow-discrete/);
    expect(inReduced(".site-menu[data-closing]")).toMatch(/animation-duration: 150ms/);
  });

  it("in Safari, keeps the closing drawer shown and fades a stand-in dim over 240ms", () => {
    const closing = rule(".site-menu[data-closing]");
    expect(closing).toMatch(/display: block/);
    expect(closing).toMatch(/pointer-events: none/);
    expect(closing).toMatch(/animation: site-menu-dim-out 240ms/);
    expect(source).toMatch(/@keyframes site-menu-dim-out/);
  });

  it("still opens in 240ms, slowing as it arrives", () => {
    const open = rule(".site-menu:popover-open");
    expect(open).toMatch(/transition-duration: 240ms/);
    expect(open).toMatch(/transition-timing-function: cubic-bezier\(0\.2, 0, 0, 1\)/);
  });
});
