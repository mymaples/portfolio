import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { Window } from "happy-dom";
import { beforeAll, describe, expect, it } from "vitest";
import type { Case } from "../lib/case-catalogue";
import CaseCard from "./CaseCard.astro";

const sample: Case = {
  slug: "printer-queue",
  title: "Print jobs get stuck every Monday",
  category: "printing",
  categoryLabel: "Printing",
  outcome: "Weekly downtime cut from an hour to under a minute",
  summary: "Jobs sat in the queue as \"Deleting\" and nothing could clear them.",
  steps: [
    { heading: "Symptom", text: "Stuck jobs.", result: false },
    { heading: "How I tracked it down", text: "The spooler.", result: false },
    { heading: "Result", text: "Fixed.", result: true },
  ],
  howTo: [],
  tags: [
    { label: "Changes system", warn: true },
    { label: "Needs admin", warn: true },
    { label: "Windows 10 / 11", warn: false },
    { label: "PowerShell", warn: false },
  ],
  does: ["Clears the queue"],
  neverDoes: ["Deletes drivers"],
  tips: ["Run it with `-WhatIf` first."],
  draft: false,
  searchable: true,
  script: {
    fileName: "printer-queue.ps1",
    language: "powershell",
    html: "",
    lines: 1,
    fingerprint: "ABC",
    verifyCommands: [],
    verifyHint: "",
    bytes: new Uint8Array(),
  },
};

let container: AstroContainer;
beforeAll(async () => {
  container = await AstroContainer.create();
});

// Renders on the server (node), then parses the HTML with happy-dom to query it.
async function renderCard(item: Case) {
  const html = await container.renderToString(CaseCard, { props: { item } });
  const { document } = new Window();
  document.body.innerHTML = `<ul>${html}</ul>`;
  return document;
}

describe("Case card", () => {
  it("is a list item carrying the Case's category for the filters", async () => {
    const page = await renderCard(sample);
    const item = page.querySelector("li");

    expect(item?.getAttribute("data-category")).toBe("printing");
  });

  it("shows the title, the outcome and the summary", async () => {
    const page = await renderCard(sample);
    const text = page.body.textContent ?? "";

    expect(page.querySelector("h2")?.textContent?.trim()).toBe(sample.title);
    expect(text).toContain(sample.outcome);
    expect(text).toContain(sample.summary);
    expect(text).toContain("Printing");
  });

  it("leaves out the outcome line when the Case has none yet", async () => {
    const page = await renderCard({ ...sample, outcome: undefined });

    expect(page.querySelector("p.text-accent")).toBeNull();
    expect(page.body.textContent).toContain(sample.summary);
  });

  it("links to the Case page", async () => {
    const page = await renderCard(sample);
    const links = [...page.querySelectorAll("a")];

    expect(links).toHaveLength(1);
    expect(links[0]!.getAttribute("href")).toBe("/scripts/printer-queue/");
  });

  it("gives risk tags their text, not colour alone", async () => {
    const page = await renderCard(sample);
    const tags = [...page.querySelectorAll("[data-tag]")];

    expect(tags.map((tag) => tag.textContent?.trim())).toEqual([
      "Changes system",
      "Needs admin",
      "Windows 10 / 11",
      "PowerShell",
    ]);
    expect(tags.filter((tag) => tag.hasAttribute("data-warn")).map((tag) => tag.textContent?.trim())).toEqual([
      "Changes system",
      "Needs admin",
    ]);
  });
});
