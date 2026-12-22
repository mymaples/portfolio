import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { Window } from "happy-dom";
import { describe, expect, it } from "vitest";
import { getCases } from "../../lib/cases";
import CaseLibrary from "./index.astro";

describe("Case library", () => {
  it("may be listed by search engines", async () => {
    const container = await AstroContainer.create({ astroConfig: { site: "https://mymaples.com" } as never });
    const html = await container.renderToString(CaseLibrary, { request: new Request("https://mymaples.com/scripts/") });
    const { document: page } = new Window();
    page.documentElement.innerHTML = html;

    expect(page.querySelector("h1")?.textContent).toBe("Troubleshooting cases");
    expect(page.querySelector('meta[name="robots"]')).toBeNull();
  });

  // Never run or tested; the Owner chose on 2026-12-22 to keep it out until it is.
  it("keeps the Win11Debloat Case, and no other, out of search engines", () => {
    expect(getCases().filter((item) => !item.searchable).map((item) => item.slug)).toEqual(["win11debloat"]);
  });
});
