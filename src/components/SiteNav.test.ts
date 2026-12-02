import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { Window } from "happy-dom";
import { beforeAll, describe, expect, it } from "vitest";
import SiteNav from "./SiteNav.astro";

let container: AstroContainer;
beforeAll(async () => {
  container = await AstroContainer.create();
});

async function render() {
  const html = await container.renderToString(SiteNav, { props: { name: "Ada Owner" } });
  const { document } = new Window();
  document.body.innerHTML = html;
  return document;
}

describe("Site nav", () => {
  it("links to About, Projects and Skills, in that order", async () => {
    const page = await render();

    const links = [...page.querySelectorAll('nav[aria-label="Sections"] a')].map((a) => ({
      text: a.textContent?.trim(),
      href: a.getAttribute("href"),
    }));
    expect(links).toEqual([
      { text: "About", href: "#about" },
      { text: "Projects", href: "#projects" },
      { text: "Skills", href: "#skills" },
    ]);
  });

  it("starts transparent, before the Visitor has scrolled", async () => {
    const page = await render();

    expect(page.querySelector("[data-site-nav]")?.getAttribute("data-solid")).toBe("false");
  });
});
