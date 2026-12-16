import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { Window } from "happy-dom";
import { beforeAll, describe, expect, it } from "vitest";
import type { ImageMetadata } from "astro";
import { resolveProfile } from "../lib/profile-content";
import PersonalBackground from "./PersonalBackground.astro";
import samplePhoto from "./__fixtures__/card-image.png";

const profile = resolveProfile({
  personalBackground: {
    name: "Ada Owner",
    headline: "Frontend developer",
    intro: ["Hello."],
    cta: {
      primary: { label: "View my projects", href: "/projects/" },
      secondary: [{ profileLink: "github" }],
    },
  },
  profileLinks: [
    { id: "github", label: "GitHub", url: "https://github.com/owner" },
    { id: "linkedin", label: "LinkedIn", url: "https://www.linkedin.com/in/owner" },
  ],
  email: "owner@example.com",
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

/** The Personal background's own section, found by the heading that labels it. */
const SECTION = 'section[aria-labelledby="personal-background-heading"]';

describe("Personal background", () => {
  it("has the site menu and theme toggle as its top row", async () => {
    const page = await render(PersonalBackground, { profile });

    const personalBackground = page.querySelector(SECTION);
    const first = personalBackground?.querySelector(":scope > [data-site-nav]");
    expect(first?.querySelector('nav[aria-label="Site"] a')?.getAttribute("href")).toBe("/");
    expect(first?.querySelector("button[data-theme-toggle]")).not.toBeNull();
  });

  it("shows the name as the page heading, then the headline", async () => {
    const page = await render(PersonalBackground, { profile });

    expect(page.querySelector("h1")?.textContent).toBe("Ada Owner");
    expect(page.body.textContent).toContain("Frontend developer");
  });

  it("splits the name into words for the Entrance, and still reads as the plain name", async () => {
    const page = await render(PersonalBackground, { profile });
    const words = [...page.querySelectorAll("h1 [data-entrance='rise']")];

    expect(words.map((word) => word.textContent)).toEqual(["Ada", "Owner"]);
    expect(words.map((word) => word.getAttribute("style"))).toEqual(["--word: 0", "--word: 1"]);
    expect(page.querySelector("h1")?.textContent).toBe("Ada Owner");
    expect(page.querySelector("h1")?.hasAttribute("aria-label")).toBe(false);
  });

  it("draws the maple rule under the headline as decoration, outside the zone the leaves avoid", async () => {
    const page = await render(PersonalBackground, { profile });
    const rule = page.querySelector("[data-entrance='rule']");

    expect(rule?.getAttribute("aria-hidden")).toBe("true");
    expect(rule?.previousElementSibling?.hasAttribute("data-backdrop-clear")).toBe(true);
  });

  it("brings in the Photo, then the intro, then the CTA", async () => {
    const page = await render(PersonalBackground, { profile: { ...profile, photo: samplePhoto as ImageMetadata } });
    const order = (selector: string) => page.querySelector(selector)?.getAttribute("style");

    expect(page.querySelectorAll("[data-entrance='fade']")).toHaveLength(3);
    expect(order("img[data-photo][data-entrance='fade']")).toContain("--item: 0");
    expect(order("div[data-entrance='fade']")).toBe("--item: 1");
    expect(order("ul[data-entrance='fade']")).toBe("--item: 2");
  });

  it("centres the Photo, name, headline and maple rule on phones, and keeps the intro and CTA on the left", async () => {
    const page = await render(PersonalBackground, { profile: { ...profile, photo: samplePhoto as ImageMetadata } });
    const classes = (selector: string) => page.querySelector(selector)?.getAttribute("class")?.split(/\s+/) ?? [];

    expect(classes("img[data-photo]")).toEqual(expect.arrayContaining(["self-center", "md:self-auto"]));
    expect(classes("[data-backdrop-clear]")).toEqual(
      expect.arrayContaining(["mx-auto", "text-center", "md:mx-0", "md:text-left"]),
    );
    // The first glyph's side-bearing fix only makes sense when the name is left-aligned.
    expect(classes("h1")).toContain("md:-ml-[0.05em]");
    expect(classes("h1")).not.toContain("-ml-[0.05em]");
    expect(classes("[data-entrance='rule']")).toEqual(
      expect.arrayContaining(["mx-auto", "origin-center", "md:mx-0", "md:origin-left"]),
    );
    expect(classes("div[data-entrance='fade']")).not.toContain("text-center");
    expect(classes("ul[data-entrance='fade']")).not.toContain("justify-center");
  });

  it("shows no Photo when the Owner has none", async () => {
    const page = await render(PersonalBackground, { profile });

    expect(page.querySelector("img")).toBeNull();
  });

  it("shows the Photo after the text, as decoration the name already explains", async () => {
    const page = await render(PersonalBackground, { profile: { ...profile, photo: samplePhoto as ImageMetadata } });
    const photo = page.querySelector(`${SECTION} img[data-photo]`);

    expect(photo?.getAttribute("alt")).toBe("");
    expect(photo?.compareDocumentPosition(page.querySelector("h1")!)).toBe(2); // DOCUMENT_POSITION_PRECEDING
    expect(photo?.compareDocumentPosition(page.querySelector(`${SECTION} ul`)!)).toBe(2);
    expect(page.querySelector("[data-backdrop-clear] img[data-photo]")).toBeNull(); // the leaves avoid only the name and headline
  });

  it("crops the Photo to a square, so the circle never stretches it, and offers phones a smaller file", async () => {
    const page = await render(PersonalBackground, { profile: { ...profile, photo: samplePhoto as ImageMetadata } });
    const photo = page.querySelector("img[data-photo]");

    expect(photo?.getAttribute("width")).toBe(photo?.getAttribute("height"));
    expect(photo?.getAttribute("srcset")).toMatch(/ 128w,.* 256w/);
    expect(photo?.getAttribute("sizes")).toBe("(min-width: 64rem) 288px, (min-width: 48rem) 256px, 128px");
  });

  it("ends in the CTA: Projects in the same tab, then the GitHub Profile link in a new tab", async () => {
    const page = await render(PersonalBackground, { profile });

    expect([...page.querySelectorAll('[aria-label="Next steps"] a')].map(linkAttributes)).toEqual([
      { text: "View my projects", href: "/projects/", target: null, rel: null, name: null },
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

describe("Backdrop", () => {
  it("sits inside the Personal background, hidden from assistive tech, with a fallback per theme", async () => {
    const page = await render(PersonalBackground, { profile });
    const backdrop = page.querySelector(`${SECTION} [aria-hidden='true']`);
    const style = backdrop?.getAttribute("style") ?? "";

    expect(backdrop?.querySelector("[data-backdrop-fallback]")).not.toBeNull();
    // Files, not data URLs, so only the current theme's variant is downloaded.
    expect(style).toMatch(/--backdrop-dark: url\("\/[^"]*fallback-dark[^"]*\.(svg|webp|png|jpe?g|avif)[^"]*"\)/);
    expect(style).toMatch(/--backdrop-light: url\("\/[^"]*fallback-light[^"]*\.(svg|webp|png|jpe?g|avif)[^"]*"\)/);
    // The island starts undecided; its script runs the load decision later.
    expect(backdrop?.querySelector("[data-backdrop]")?.getAttribute("data-backdrop")).toBe("pending");
  });
});
