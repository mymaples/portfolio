import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { Window } from "happy-dom";
import { beforeAll, describe, expect, it } from "vitest";
import TechnicalBackground from "./TechnicalBackground.astro";

const technicalBackground = {
  narrative: ["I care about accessibility.", "I test what I ship."],
  skillGroups: [
    { name: "Testing", skills: ["Vitest", "Playwright"] },
    { name: "Languages", skills: ["TypeScript", "CSS", "HTML"] },
  ],
};

let container: AstroContainer;
beforeAll(async () => {
  container = await AstroContainer.create();
});

async function render() {
  const html = await container.renderToString(TechnicalBackground, { props: { technicalBackground } });
  const { document } = new Window();
  document.body.innerHTML = html;
  return document;
}

describe("Technical background", () => {
  it("is the Skills section, with its narrative", async () => {
    const page = await render();

    expect(page.querySelector("section#skills h2")?.textContent).toBe("Skills");
    expect([...page.querySelectorAll("#skills > div > p")].map((p) => p.textContent)).toEqual([
      "I care about accessibility.",
      "I test what I ship.",
    ]);
  });

  it("renders Skill groups and their Skills in the order written", async () => {
    const page = await render();

    const groups = [...page.querySelectorAll("h3")].map((heading) => ({
      name: heading.textContent,
      skills: [...heading.parentElement!.querySelectorAll("li")].map((li) => li.textContent),
    }));
    expect(groups).toEqual([
      { name: "Testing", skills: ["Vitest", "Playwright"] },
      { name: "Languages", skills: ["TypeScript", "CSS", "HTML"] },
    ]);
  });
});
