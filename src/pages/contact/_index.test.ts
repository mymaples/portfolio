import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { Window } from "happy-dom";
import { beforeAll, describe, expect, it } from "vitest";
import Contact from "./index.astro";

let page: Document;
beforeAll(async () => {
  const container = await AstroContainer.create({ astroConfig: { site: "https://mymaples.com" } as never });
  const html = await container.renderToString(Contact, { request: new Request("https://mymaples.com/contact/") });
  page = new Window().document as unknown as Document;
  page.documentElement.innerHTML = html;
});

describe("Contact page", () => {
  it("is headed Contact and marked as the current page in the nav", () => {
    expect(page.querySelector("h1")?.textContent).toBe("Contact");
    expect(page.querySelector('nav[aria-label="Site"] a[aria-current="page"]')?.textContent?.trim()).toBe("Contact");
  });

  it("shows the Owner's email address as a link that starts an email", () => {
    const email = page.querySelector('main a[href^="mailto:"]');
    expect(email?.getAttribute("href")).toBe("mailto:chris.goh@mymaples.com");
    expect(email?.textContent?.trim()).toBe("chris.goh@mymaples.com");
  });

  it("links to the Owner's Profile links, opening in a new tab", () => {
    const github = page.querySelector('main a[href="https://github.com/mymaples"]');
    expect(github?.textContent?.trim()).toBe("GitHub");
    expect(github?.getAttribute("target")).toBe("_blank");
    expect(github?.getAttribute("rel")).toBe("noopener noreferrer");
  });

  it("has no form, and search engines may list it", () => {
    expect(page.querySelector("form")).toBeNull();
    expect(page.querySelector('meta[name="robots"]')).toBeNull();
  });
});
