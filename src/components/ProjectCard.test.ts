import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { Window } from "happy-dom";
import { beforeAll, describe, expect, it } from "vitest";
import type { ImageMetadata } from "astro";
import type { Action } from "../lib/project-catalogue";
import type { DisplayProject } from "../lib/projects";
import ProjectCard from "./ProjectCard.astro";
import sampleImage from "./__fixtures__/card-image.png";

const demo: Action = {
  label: "Live demo",
  href: "https://owner.github.io/demo-app/",
  accessibleName: "Open the live demo of Demo App (opens in a new tab)",
};

function project(action: Action | undefined): DisplayProject {
  return {
    id: "demo-app",
    title: "Demo App",
    description: "A demo.",
    tech: ["React", "Vite"],
    image: sampleImage as ImageMetadata,
    action,
  };
}

let container: AstroContainer;
beforeAll(async () => {
  container = await AstroContainer.create();
});

// Renders on the server (node), then parses the HTML with happy-dom to query it.
async function renderCard(action: Action | undefined, props: { priority?: boolean } = {}) {
  const html = await container.renderToString(ProjectCard, { props: { project: project(action), ...props } });
  const { document } = new Window();
  document.body.innerHTML = html;
  return document;
}

describe("Project card", () => {
  it("titles the card with an h2, the level right below the page's h1", async () => {
    const page = await renderCard(demo);

    expect([...page.querySelectorAll("h1, h2, h3, h4, h5, h6")].map((h) => [h.tagName, h.textContent])).toEqual([
      ["H2", "Demo App"],
    ]);
  });

  it("renders the Action as a new-tab link with the Project's accessible name", async () => {
    const page = await renderCard(demo);
    const links = [...page.querySelectorAll("a")];

    expect(links).toHaveLength(1);
    const [link] = links;
    expect(link!.getAttribute("href")).toBe("https://owner.github.io/demo-app/");
    expect(link!.getAttribute("target")).toBe("_blank");
    expect(link!.getAttribute("rel")).toBe("noopener noreferrer");
    expect(link!.getAttribute("aria-label")).toBe(demo.accessibleName);
    expect(link!.textContent?.trim()).toBe("Live demo");
  });

  it("shows where the Action leads in the window bar, hidden from screen readers", async () => {
    const page = await renderCard(demo);

    const address = page.querySelector(".address");
    expect(address?.textContent).toBe("owner.github.io/demo-app");
    expect(address?.closest('[aria-hidden="true"]')).not.toBeNull();
  });

  it("renders no link, button or address when the Project has no Action", async () => {
    const page = await renderCard(undefined);

    expect(page.body.textContent).toContain("Demo App");
    expect(page.body.textContent).not.toMatch(/live demo/i);
    expect(page.querySelectorAll("a, button")).toHaveLength(0);
    expect(page.querySelector(".address")?.textContent).toBe("");
  });

  it("lists the Tech and a lazy-loaded preview image", async () => {
    const page = await renderCard(demo);

    expect([...page.querySelectorAll('[aria-label="Tech"] li')].map((li) => li.textContent)).toEqual([
      "React",
      "Vite",
    ]);
    expect(page.querySelector("img")?.getAttribute("loading")).toBe("lazy");
    expect(page.querySelector("img")?.hasAttribute("fetchpriority")).toBe(false);
  });

  it("loads the preview image at once, ahead of others, on a priority card", async () => {
    const page = await renderCard(demo, { priority: true });

    expect(page.querySelector("img")?.getAttribute("loading")).toBe("eager");
    expect(page.querySelector("img")?.getAttribute("fetchpriority")).toBe("high");
  });
});
