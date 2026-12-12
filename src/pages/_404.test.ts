import { readFileSync } from "node:fs";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { Window } from "happy-dom";
import { describe, expect, it } from "vitest";
import NotFound from "./404.astro";

describe("Not found page", () => {
  it("says the page is missing, keeps the nav, and stays out of search results", async () => {
    const container = await AstroContainer.create({ astroConfig: { site: "https://mymaples.com" } as never });
    const html = await container.renderToString(NotFound, { request: new Request("https://mymaples.com/404/") });
    const { document: page } = new Window();
    page.documentElement.innerHTML = html;

    expect(page.querySelector("h1")?.textContent).toBe("Page not found");
    expect(page.querySelector('nav[aria-label="Site"] a[href="/"]')).not.toBeNull();
    expect([...page.querySelectorAll("main a")].map((a) => a.getAttribute("href"))).toEqual(["/", "/projects/"]);
    expect(page.querySelector('meta[name="robots"][content="noindex"]')).not.toBeNull();
  });

  it("is what Cloudflare serves for an unknown address", () => {
    expect(readFileSync("wrangler.jsonc", "utf8")).toContain('"not_found_handling": "404-page"');
  });
});
