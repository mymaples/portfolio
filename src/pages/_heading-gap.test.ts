import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { Window } from "happy-dom";
import { describe, expect, it } from "vitest";
import Projects from "./projects/index.astro";
import Scripts from "./scripts/index.astro";
import Info from "./info/index.astro";
import Contact from "./contact/index.astro";

/** The pages that use PageLayout keep the same gap between the heading and what comes under it: the one Projects has. */
async function firstBlockUnderHeading(page: unknown, path: string): Promise<Element | null> {
  const container = await AstroContainer.create({ astroConfig: { site: "https://mymaples.com" } as never });
  const html = await container.renderToString(page as never, { request: new Request(`https://mymaples.com${path}`) });
  const document = new Window().document as unknown as Document;
  document.documentElement.innerHTML = html;
  return document.querySelector("main > h1[data-page-heading]")?.nextElementSibling ?? null;
}

describe("the gap under a page's heading", () => {
  it.each([
    ["Projects", Projects, "/projects/"],
    ["Scripts", Scripts, "/scripts/"],
    ["Info", Info, "/info/"],
    ["Contact", Contact, "/contact/"],
  ])("is mt-12 on %s, as on Projects", async (_name, page, path) => {
    const block = await firstBlockUnderHeading(page, path);
    expect(block?.classList.contains("mt-12")).toBe(true);
    expect(block?.classList.contains("mt-4")).toBe(false);
  });
});
