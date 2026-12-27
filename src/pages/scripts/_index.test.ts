import { readFileSync } from "node:fs";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { Window } from "happy-dom";
import { describe, expect, it } from "vitest";
import { getCases } from "../../lib/cases";
import { MAX_SEO_DESCRIPTION_LENGTH } from "../../lib/profile-content";
import CaseLibrary from "./index.astro";

async function renderPage() {
  const container = await AstroContainer.create({ astroConfig: { site: "https://mymaples.com" } as never });
  const html = await container.renderToString(CaseLibrary, { request: new Request("https://mymaples.com/scripts/") });
  const { document: page } = new Window();
  page.documentElement.innerHTML = html;
  return page;
}

describe("Case library", () => {
  it("may be listed by search engines", async () => {
    const page = await renderPage();

    expect(page.querySelector("h1")?.textContent).toBe("Troubleshooting cases");
    expect(page.querySelector('meta[name="robots"]')).toBeNull();
  });

  // Fails when the first story is published: the intro should then mention the stories again.
  // Drafts do not count: vitest loads them, but the live site leaves them out.
  it("promises a story in its intro only once a Case has one", async () => {
    const intro = (await renderPage()).querySelector("[data-case-library-intro]")?.textContent ?? "";
    const hasStory = getCases().some((item) => !item.draft && item.steps.length > 0);

    expect(intro).not.toBe("");
    expect(/story|stories|tracked it down/i.test(intro)).toBe(hasStory);
  });

  it("tells a Visitor without an IT person how to check the code", async () => {
    const intro = (await renderPage()).querySelector("[data-case-library-intro]")?.textContent;

    expect(intro).toContain("Copy the code and ask Google’s AI what it does and whether it looks safe.");
    // An AI answer is a help, not a guarantee, above all for a Script that downloads other code.
    expect(intro).toContain("AI can be wrong, so if you are still unsure, contact me before you run it.");
  });

  it("has a description short enough for search results", async () => {
    const description = (await renderPage()).querySelector('meta[name="description"]')?.getAttribute("content") ?? "";

    expect(description).not.toBe("");
    expect(description.length).toBeLessThanOrEqual(MAX_SEO_DESCRIPTION_LENGTH);
  });

  // With larger text, "Troubleshooting" is wider than a phone, and the page scrolled sideways.
  it("breaks its heading when a word is wider than the screen", async () => {
    expect((await renderPage()).querySelector("h1")?.classList.contains("break-words")).toBe(true);
  });

  // Shown late, the bar would push the cards down after first paint.
  it("keeps the filter bar's place until its script runs, and gives it none without JavaScript", async () => {
    const bar = (await renderPage()).querySelector("[data-filter-bar]");
    expect(bar?.hasAttribute("data-waiting")).toBe(true);
    expect(bar?.hasAttribute("hidden")).toBe(false);

    const source = readFileSync(new URL("./index.astro", import.meta.url), "utf8");
    expect(source).toMatch(/\[data-filter-bar\]\[data-waiting\] \{\s*visibility: hidden;\s*\}/);
    expect(source).toMatch(/@media \(scripting: none\) \{\s*\[data-filter-bar\]\[data-waiting\] \{\s*display: none;\s*\}/);
  });

  // Never run or tested; the Owner chose on 2026-12-22 to keep it out until it is.
  it("keeps the Win11Debloat Case, and no other, out of search engines", () => {
    expect(getCases().filter((item) => !item.searchable).map((item) => item.slug)).toEqual(["win11debloat"]);
  });
});
