import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { Window } from "happy-dom";
import { beforeAll, describe, expect, it } from "vitest";
import type { ImageMetadata } from "astro";
import type { Action } from "../lib/project-catalogue";
import type { DisplayProject } from "../lib/projects";
import ProjectCard from "./ProjectCard.astro";
import sampleImage from "./__fixtures__/card-image.png";

const github: Action = {
  kind: "github",
  label: "GitHub",
  href: "https://github.com/owner/demo-app",
  accessibleName: "View source for Demo App on GitHub (opens in a new tab)",
};

function project(actions: Action[]): DisplayProject {
  return {
    id: "demo-app",
    title: "Demo App",
    description: "A demo.",
    tech: ["React", "Vite"],
    image: sampleImage as ImageMetadata,
    actions,
  };
}

let container: AstroContainer;
beforeAll(async () => {
  container = await AstroContainer.create();
});

// Renders on the server (node), then parses the HTML with happy-dom to query it.
async function renderCard(actions: Action[], props: { priority?: boolean } = {}) {
  const html = await container.renderToString(ProjectCard, { props: { project: project(actions), ...props } });
  const { document } = new Window();
  document.body.innerHTML = html;
  return document;
}

describe("Project card", () => {
  it("titles the card with an h2, the level right below the page's h1", async () => {
    const page = await renderCard([github]);

    expect([...page.querySelectorAll("h1, h2, h3, h4, h5, h6")].map((h) => [h.tagName, h.textContent])).toEqual([
      ["H2", "Demo App"],
    ]);
  });

  it("renders each Action as a new-tab link with the Project's accessible name", async () => {
    const page = await renderCard([github]);
    const links = [...page.querySelectorAll("a")];

    expect(links).toHaveLength(1);
    const [link] = links;
    expect(link!.getAttribute("href")).toBe("https://github.com/owner/demo-app");
    expect(link!.getAttribute("target")).toBe("_blank");
    expect(link!.getAttribute("rel")).toBe("noopener noreferrer");
    expect(link!.getAttribute("aria-label")).toBe(github.accessibleName);
    expect(link!.textContent?.trim()).toBe("GitHub");
  });

  it("renders both Actions, in the catalogue's order, when there are two", async () => {
    const demo: Action = {
      kind: "demo",
      label: "Live demo",
      href: "https://demo-app.example.com",
      accessibleName: "Open the live demo of Demo App (opens in a new tab)",
    };
    const page = await renderCard([github, demo]);

    expect([...page.querySelectorAll("a")].map((a) => [a.getAttribute("href"), a.getAttribute("target")])).toEqual([
      [github.href, "_blank"],
      [demo.href, "_blank"],
    ]);
  });

  it("makes the first Action primary and shows where it leads in the window bar, hidden from screen readers", async () => {
    const demo: Action = {
      kind: "demo",
      label: "Live demo",
      href: "https://owner.github.io/demo-app/",
      accessibleName: "Open the live demo of Demo App (opens in a new tab)",
    };
    const page = await renderCard([demo, github]);

    expect([...page.querySelectorAll("a")].map((a) => a.classList.contains("primary"))).toEqual([true, false]);
    const address = page.querySelector(".address");
    expect(address?.textContent).toBe("owner.github.io/demo-app");
    expect(address?.closest('[aria-hidden="true"]')).not.toBeNull();
  });

  it("renders no button or link for a missing Action", async () => {
    const page = await renderCard([github]);

    expect(page.body.textContent).not.toMatch(/live demo/i);
    expect(page.querySelectorAll("button, [aria-disabled], a:not([href])")).toHaveLength(0);
  });

  it("lists the Tech and a lazy-loaded preview image", async () => {
    const page = await renderCard([github]);

    expect([...page.querySelectorAll('[aria-label="Tech"] li')].map((li) => li.textContent)).toEqual([
      "React",
      "Vite",
    ]);
    expect(page.querySelector("img")?.getAttribute("loading")).toBe("lazy");
    expect(page.querySelector("img")?.hasAttribute("fetchpriority")).toBe(false);
  });

  it("loads the preview image at once, ahead of others, on a priority card", async () => {
    const page = await renderCard([github], { priority: true });

    expect(page.querySelector("img")?.getAttribute("loading")).toBe("eager");
    expect(page.querySelector("img")?.getAttribute("fetchpriority")).toBe("high");
  });
});
