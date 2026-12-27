import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { Window } from "happy-dom";
import { describe, expect, it } from "vitest";
import { resolveCases } from "../../../lib/case-catalogue";
import CasePage from "./index.astro";

const TOOL = { name: "Win11Debloat", author: "Raphire", url: "https://github.com/Raphire/Win11Debloat" };

/** Renders the page of a Case built from `json` and a Script of `lines` lines. */
async function renderCase(json: Record<string, unknown> = {}, lines = 1) {
  const [item] = resolveCases(
    [
      {
        slug: "sample-case",
        jsonText: JSON.stringify({
          title: "Sample",
          summary: "A sample Case.",
          category: "cleanup",
          changesSystem: false,
          needsAdmin: false,
          platforms: ["Windows 11"],
          does: ["Lists things"],
          neverDoes: ["Deletes things"],
          order: 1,
          ...json,
        }),
        files: [{ name: "sample.ps1", bytes: new TextEncoder().encode("Get-Date\n".repeat(lines)) }],
      },
    ],
    { includeDrafts: false },
  );
  const container = await AstroContainer.create({ astroConfig: { site: "https://mymaples.com" } as never });
  const html = await container.renderToString(CasePage, {
    props: { item },
    request: new Request("https://mymaples.com/scripts/sample-case/"),
  });
  const { document: page } = new Window();
  page.documentElement.innerHTML = html;
  return page;
}

type Page = Awaited<ReturnType<typeof renderCase>>;
const headings = (page: Page) => [...page.querySelectorAll("main h2")].map((h2) => h2.textContent?.trim());
const mainText = (page: Page) => page.querySelector("main")?.textContent?.replace(/\s+/g, " ") ?? "";

describe("Case page", () => {
  it("draws the steps before the safety notes", async () => {
    const page = await renderCase({ howTo: ["Open `x`", "Restart"] });

    expect(headings(page)).toEqual(["How to use it", "Before you run it", "The script", "Have a similar problem?"]);
    const steps = [...page.querySelectorAll("#how-to-use + * li")];
    expect(steps).toHaveLength(2);
    expect(steps[0].querySelector("code")?.textContent).toBe("x");
  });

  // A Case can be named after a tool: with larger text, "Win11Debloat" is wider than a phone.
  it("breaks its heading when a word is wider than the screen", async () => {
    expect((await renderCase()).querySelector("h1")?.classList.contains("break-words")).toBe(true);
  });

  // With larger text, "SoftwareDistribution" is wider than a small phone. An inline block moves to
  // its own line first, and breaks at the <wbr> only when it doesn't fit there either.
  it("lets a long name in the safety notes break between its words", async () => {
    const page = await renderCase({ does: ["Renames the SoftwareDistribution folder"] });

    const note = page.querySelector("#before-you-run + * li > span");
    expect(note?.textContent?.trim()).toBe("Renames the SoftwareDistribution folder");
    const name = note?.querySelector("span");
    expect(name?.innerHTML).toBe("Software<wbr>Distribution");
    expect(name?.classList.contains("inline-block")).toBe(true);
  });

  it("credits a third-party tool, even with no tips", async () => {
    const page = await renderCase({ thirdParty: TOOL });

    expect(mainText(page)).toContain("Win11Debloat is made by Raphire. I did not write it.");
    const link = [...page.querySelectorAll("main a")].find((a) => a.textContent?.trim() === "See the project");
    expect(link?.getAttribute("href")).toBe(TOOL.url);
    expect(link?.getAttribute("target")).toBe("_blank");
    expect(link?.getAttribute("aria-label")).toBe("See the project (opens in a new tab)");
    expect(mainText(page)).toContain("This checks this file only, not the version of Win11Debloat it downloads.");
  });

  it("leaves the steps and credit out when they are not set", async () => {
    const page = await renderCase();

    expect(headings(page)).toEqual(["Before you run it", "The script", "Have a similar problem?"]);
    expect(mainText(page)).not.toContain("I did not write it");
    expect(mainText(page)).not.toContain("This checks this file only");
  });

  it("ends by inviting the Visitor to the Contact page", async () => {
    const page = await renderCase();

    const last = page.querySelector("main article")?.lastElementChild;
    expect(page.getElementById(last?.getAttribute("aria-labelledby") ?? "")?.textContent?.trim()).toBe("Have a similar problem?");
    const links = [...(last?.querySelectorAll("a") ?? [])];
    expect(links.map((a) => [a.textContent?.trim(), a.getAttribute("href")])).toEqual([["Contact me", "/contact/"]]);
  });

  it("may be listed by search engines, unless the Case says otherwise", async () => {
    const robots = async (json: Record<string, unknown>) =>
      (await renderCase(json)).querySelector('meta[name="robots"]')?.getAttribute("content");

    expect(await robots({})).toBeUndefined();
    expect(await robots({ searchable: false })).toBe("noindex");
  });

  it("opens a Script of 10 lines, not one of 11", async () => {
    const opened = async (lines: number) =>
      (await renderCase({}, lines)).querySelector("#code")?.closest("details")?.hasAttribute("open");

    expect(await opened(10)).toBe(true);
    expect(await opened(11)).toBe(false);
  });
});
