import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { Window } from "happy-dom";
import { beforeAll, describe, expect, it } from "vitest";
import { resolveProfile } from "../lib/profile-content";
import PersonalBackground from "./PersonalBackground.astro";
import SiteFooter from "./SiteFooter.astro";

const profile = resolveProfile({
  personalBackground: {
    name: "Ada Owner",
    headline: "Frontend developer",
    intro: ["Hello."],
    cta: {
      primary: { label: "View my projects", href: "#projects" },
      secondary: [{ profileLink: "github" }],
    },
  },
  technicalBackground: { narrative: ["I build things."], skillGroups: [{ name: "Languages", skills: ["TypeScript"] }] },
  profileLinks: [
    { id: "github", label: "GitHub", url: "https://github.com/owner" },
    { id: "linkedin", label: "LinkedIn", url: "https://www.linkedin.com/in/owner" },
  ],
  seo: { description: "Portfolio of a frontend developer." },
});

let container: AstroContainer;
beforeAll(async () => {
  container = await AstroContainer.create();
});

// Renders on the server (node), then parses the HTML with happy-dom to query it.
async function render(component: Parameters<AstroContainer["renderToString"]>[0], props: Record<string, unknown>) {
  const html = await container.renderToString(component, { props });
  const { document } = new Window();
  document.body.innerHTML = html;
  return document;
}

const linkAttributes = (a: { textContent: string | null; getAttribute(name: string): string | null }) => ({
  text: a.textContent?.trim(),
  href: a.getAttribute("href"),
  target: a.getAttribute("target"),
  rel: a.getAttribute("rel"),
  name: a.getAttribute("aria-label"),
});

describe("Personal background", () => {
  it("shows the name as the page heading, then the headline", async () => {
    const page = await render(PersonalBackground, { profile });

    expect(page.querySelector("h1")?.textContent).toBe("Ada Owner");
    expect(page.body.textContent).toContain("Frontend developer");
  });

  it("ends in the CTA: Projects in the same tab, then the GitHub Profile link in a new tab", async () => {
    const page = await render(PersonalBackground, { profile });

    expect([...page.querySelectorAll("a")].map(linkAttributes)).toEqual([
      { text: "View my projects", href: "#projects", target: null, rel: null, name: null },
      {
        text: "GitHub",
        href: "https://github.com/owner",
        target: "_blank",
        rel: "noopener noreferrer",
        name: "Ada Owner on GitHub (opens in a new tab)",
      },
    ]);
  });
});

describe("Site footer", () => {
  it("shows the Owner's name, the build year and every Profile link in a new tab", async () => {
    const page = await render(SiteFooter, { profile, year: 2026 });

    expect(page.body.textContent).toContain("© 2026 Ada Owner");
    expect([...page.querySelectorAll("a")].map(linkAttributes)).toEqual([
      {
        text: "GitHub",
        href: "https://github.com/owner",
        target: "_blank",
        rel: "noopener noreferrer",
        name: "Ada Owner on GitHub (opens in a new tab)",
      },
      {
        text: "LinkedIn",
        href: "https://www.linkedin.com/in/owner",
        target: "_blank",
        rel: "noopener noreferrer",
        name: "Ada Owner on LinkedIn (opens in a new tab)",
      },
    ]);
  });
});

describe("Backdrop", () => {
  it("sits inside the Personal background, hidden from assistive tech, with a fallback per theme", async () => {
    const page = await render(PersonalBackground, { profile });
    const backdrop = page.querySelector("#about [aria-hidden='true']");
    const style = backdrop?.getAttribute("style") ?? "";

    expect(backdrop?.querySelector("[data-backdrop-fallback]")).not.toBeNull();
    // Files, not data URLs, so only the current theme's variant is downloaded.
    expect(style).toMatch(/--backdrop-dark: url\("\/[^"]*fallback-dark[^"]*\.(svg|webp|png|jpe?g|avif)[^"]*"\)/);
    expect(style).toMatch(/--backdrop-light: url\("\/[^"]*fallback-light[^"]*\.(svg|webp|png|jpe?g|avif)[^"]*"\)/);
    // The island starts undecided; its script runs the load decision later.
    expect(backdrop?.querySelector("[data-backdrop]")?.getAttribute("data-backdrop")).toBe("pending");
  });
});
