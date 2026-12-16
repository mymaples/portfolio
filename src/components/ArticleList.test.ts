import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { Window } from "happy-dom";
import { beforeAll, describe, expect, it } from "vitest";
import type { Article } from "../lib/info-catalogue";
import ArticleList from "./ArticleList.astro";

const english: Article = {
  id: "remote-tools-mfa",
  title: "Attackers are abusing remote support tools",
  url: "https://news.example.com/remote-tools",
  source: "Example News",
  sharedOn: "2026-12-12",
  sharedOnLabel: "12 Dec 2026",
  note: "Lock down which remote tools staff can install.",
};

const chinese: Article = {
  id: "bitlocker-check",
  title: "如何用 PowerShell 批量检查 BitLocker 状态",
  titleLang: "zh",
  url: "https://blog.example.cn/bitlocker",
  source: "少数派",
  sourceLang: "zh",
  sharedOn: "2026-12-09",
  sharedOnLabel: "9 Dec 2026",
};

const withSolution: Article = {
  ...english,
  id: "spooler-stuck",
  solution: [
    { text: "Open PowerShell as administrator." },
    { text: "Stop the spooler and clear the stuck jobs:", command: 'Stop-Service -Name Spooler -Force\nRemove-Item "$env:SystemRoot\\System32\\spool\\PRINTERS\\*"' },
    { text: "Start it again from `services.msc` or:", command: "Start-Service -Name Spooler" },
  ],
};

let container: AstroContainer;
beforeAll(async () => {
  container = await AstroContainer.create();
});

async function render(articles: Article[]) {
  const html = await container.renderToString(ArticleList, { props: { articles } });
  const { document } = new Window();
  document.body.innerHTML = html;
  return document;
}

describe("Article list", () => {
  it("shows one row per Article, in the order given", async () => {
    const page = await render([english, chinese]);

    expect([...page.querySelectorAll("[data-article-list] > li h2")].map((h) => h.textContent?.trim())).toEqual([
      english.title,
      chinese.title,
    ]);
  });

  it("links each row to the Article on its own site, in a new tab, without telling it where the Visitor came from", async () => {
    const page = await render([english]);

    const links = page.querySelectorAll("[data-article-list] a");
    expect(links).toHaveLength(1);
    expect(links[0]!.getAttribute("href")).toBe(english.url);
    expect(links[0]!.getAttribute("target")).toBe("_blank");
    expect(links[0]!.getAttribute("rel")).toBe("noopener noreferrer");
  });

  it("says in the link's name that it opens a new tab", async () => {
    const page = await render([english]);

    const link = page.querySelector("[data-article-list] a")!;
    expect(link.hasAttribute("aria-label")).toBe(false);
    expect(link.querySelector(".sr-only")?.textContent?.trim()).toBe("(opens in a new tab)");
    expect(link.textContent).toContain(english.title);
    // The space keeps a screen reader from running the date into the phrase.
    expect(link.textContent?.trimEnd()).toMatch(/12 Dec 2026 \(opens in a new tab\)$/);
  });

  it("shows the source, the date shared and the note", async () => {
    const page = await render([english]);

    const row = page.querySelector("[data-article-list] > li")!;
    expect(row.textContent).toContain("Example News");
    const time = row.querySelector("time")!;
    expect(time.getAttribute("datetime")).toBe("2026-12-12");
    expect(time.textContent?.trim()).toBe("12 Dec 2026");
    expect(row.querySelector("[data-article-note]")?.textContent?.trim()).toBe(english.note);
  });

  it("leaves out the note when there is none", async () => {
    const page = await render([chinese]);

    expect(page.querySelector("[data-article-note]")).toBeNull();
  });

  it("marks Chinese titles and sources as Chinese, and leaves English ones to the page", async () => {
    const page = await render([english, chinese]);

    const [first, second] = [...page.querySelectorAll("[data-article-list] > li")];
    expect(first!.querySelector("h2")?.hasAttribute("lang")).toBe(false);
    expect(first!.querySelector("[data-article-source]")?.hasAttribute("lang")).toBe(false);
    expect(second!.querySelector("h2")?.getAttribute("lang")).toBe("zh");
    expect(second!.querySelector("[data-article-source]")?.getAttribute("lang")).toBe("zh");
  });

  describe("Solution", () => {
    it("adds a closed View solution beside the Article link, not inside it", async () => {
      const page = await render([withSolution]);

      const row = page.querySelector("[data-article-list] > li")!;
      const details = row.querySelector("details[data-solution]")!;
      expect(details).not.toBeNull();
      expect(details.hasAttribute("open")).toBe(false);
      const summary = details.querySelector("summary")!;
      expect(summary.textContent?.replace(/\s+/g, " ").trim()).toBe(`View solution for ${withSolution.title}`);
      // Only "View solution" shows; the title is for screen readers listing the page's controls.
      expect(summary.querySelector(".sr-only")?.textContent?.trim()).toBe(`for ${withSolution.title}`);
      const link = row.querySelector("a")!;
      expect(link.getAttribute("href")).toBe(withSolution.url);
      expect(link.contains(details)).toBe(false);
      expect(row.querySelectorAll("a")).toHaveLength(1);
    });

    it("marks a Chinese title in the control's name as Chinese", async () => {
      const page = await render([{ ...chinese, solution: [{ text: "Run it." }] }]);

      const hidden = page.querySelector("details[data-solution] summary .sr-only")!;
      expect(hidden.querySelector("[lang=zh]")?.textContent).toBe(chinese.title);
    });

    it("numbers each Copy button with its step", async () => {
      const page = await render([withSolution]);

      const buttons = [...page.querySelectorAll("details[data-solution] button[data-copy]")];
      expect(buttons.map((b) => b.getAttribute("data-step"))).toEqual(["2", "3"]);
    });

    it("numbers the steps in order and shows backtick text as code", async () => {
      const page = await render([withSolution]);

      const steps = [...page.querySelectorAll("details[data-solution] ol > li")];
      expect(steps).toHaveLength(3);
      expect(steps[0]!.textContent).toContain("Open PowerShell as administrator.");
      expect(steps[2]!.querySelector("p code")?.textContent).toBe("services.msc");
    });

    it("shows each command exactly, with a Copy button that waits for the clipboard", async () => {
      const page = await render([withSolution]);

      const steps = [...page.querySelectorAll("details[data-solution] ol > li")];
      expect(steps[0]!.querySelector("pre")).toBeNull();
      expect(steps[1]!.querySelector("pre code")?.textContent).toBe(withSolution.solution![1]!.command);
      expect(steps[2]!.querySelector("pre code")?.textContent).toBe("Start-Service -Name Spooler");

      const buttons = [...page.querySelectorAll("details[data-solution] button[data-copy]")];
      expect(buttons).toHaveLength(2);
      for (const button of buttons) {
        expect(button.getAttribute("type")).toBe("button");
        expect(button.hasAttribute("hidden")).toBe(true);
      }
      // Two Copy buttons in one fix: each name says which command it copies.
      expect(buttons.map((b) => b.textContent?.replace(/\s+/g, " ").trim())).toEqual([
        "Copy the command in step 2",
        "Copy the command in step 3",
      ]);
    });

    it("lets a long command scroll inside its block instead of widening the step", async () => {
      const page = await render([withSolution]);

      // A plain 1fr column grows to the longest line; minmax(0,1fr) keeps the block in the list.
      for (const step of page.querySelectorAll("details[data-solution] ol > li")) {
        expect(step.getAttribute("class")).toContain("grid-cols-[1.5rem_minmax(0,1fr)]");
      }
    });

    it("has one status line per Solution for the Copy result", async () => {
      const page = await render([withSolution]);

      const status = page.querySelectorAll("details[data-solution] [role=status]");
      expect(status).toHaveLength(1);
      expect(status[0]!.getAttribute("aria-live")).toBe("polite");
    });

    it("leaves a row without a Solution as it was", async () => {
      const page = await render([english, withSolution]);

      const [plain, fixed] = [...page.querySelectorAll("[data-article-list] > li")];
      expect(plain!.querySelector("details")).toBeNull();
      expect(plain!.querySelector("button")).toBeNull();
      expect(fixed!.querySelector("details[data-solution]")).not.toBeNull();
    });
  });

  it("says nothing is shared yet when there are no Articles", async () => {
    const page = await render([]);

    expect(page.querySelector("[data-article-list]")).toBeNull();
    expect(page.querySelector("[data-article-empty]")?.textContent?.trim()).toBe("Nothing shared yet.");
  });
});
