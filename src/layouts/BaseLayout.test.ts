import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { Window } from "happy-dom";
import { beforeAll, describe, expect, it } from "vitest";
import BaseLayout from "./BaseLayout.astro";

let container: AstroContainer;
beforeAll(async () => {
  container = await AstroContainer.create({ astroConfig: { site: "https://mymaples.com" } as never });
});

async function renderHead(props: { noindex?: boolean }) {
  const html = await container.renderToString(BaseLayout, {
    props: { title: "T", description: "D", imageAlt: "A", ...props },
    request: new Request("https://mymaples.com/scripts/"),
  });
  const { document } = new Window();
  document.documentElement.innerHTML = html;
  return document;
}

describe("Base layout", () => {
  it("asks search engines not to index the page when noindex is set", async () => {
    const page = await renderHead({ noindex: true });

    expect(page.querySelectorAll('head meta[name="robots"][content="noindex"]')).toHaveLength(1);
  });

  it("has no robots tag by default", async () => {
    const page = await renderHead({});

    expect(page.querySelector('meta[name="robots"]')).toBeNull();
  });
});
