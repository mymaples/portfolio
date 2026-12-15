import { describe, expect, it } from "vitest";
import { InfoCatalogueError, resolveArticles } from "./info-catalogue";

function entry(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: "remote-tools-mfa",
    title: "Attackers are abusing remote support tools",
    url: "https://news.example.com/remote-tools",
    source: "Example News",
    sharedOn: "2026-12-12",
    note: "Lock down which remote tools staff can install.",
    ...overrides,
  };
}

function without(key: string, overrides: Record<string, unknown> = {}) {
  const { [key]: _removed, ...rest } = entry(overrides);
  return rest;
}

function problemsOf(entries: readonly unknown[]): readonly string[] {
  try {
    resolveArticles(entries);
  } catch (error) {
    if (error instanceof InfoCatalogueError) return error.problems;
    throw error;
  }
  throw new Error("expected an InfoCatalogueError");
}

describe("Info catalogue", () => {
  it("resolves a valid entry into a displayable Article", () => {
    expect(resolveArticles([entry()])).toEqual([
      {
        id: "remote-tools-mfa",
        title: "Attackers are abusing remote support tools",
        titleLang: undefined,
        url: "https://news.example.com/remote-tools",
        source: "Example News",
        sourceLang: undefined,
        sharedOn: "2026-12-12",
        sharedOnLabel: "12 Dec 2026",
        note: "Lock down which remote tools staff can install.",
      },
    ]);
  });

  it("accepts an entry with no note", () => {
    const [article] = resolveArticles([without("note")]);
    expect(article!.note).toBeUndefined();
  });

  it("returns an empty list when nothing is shared yet", () => {
    expect(resolveArticles([])).toEqual([]);
  });

  it("lists Articles newest first; on the same day, the one added later comes first", () => {
    const articles = resolveArticles([
      entry({ id: "older", url: "https://a.example.com/1", sharedOn: "2026-11-20" }),
      entry({ id: "newest", url: "https://a.example.com/2", sharedOn: "2026-12-15" }),
      entry({ id: "same-day-first", url: "https://a.example.com/3", sharedOn: "2026-12-09" }),
      entry({ id: "same-day-second", url: "https://a.example.com/4", sharedOn: "2026-12-09" }),
    ]);
    expect(articles.map((a) => a.id)).toEqual(["newest", "same-day-second", "same-day-first", "older"]);
  });

  it("formats the date the same way on every machine", () => {
    const [article] = resolveArticles([entry({ sharedOn: "2027-01-05" })]);
    expect(article!.sharedOnLabel).toBe("5 Jan 2027");
  });

  it("marks Chinese titles and sources so screen readers read them as Chinese", () => {
    const [article] = resolveArticles([
      entry({ title: "如何用 PowerShell 批量检查 BitLocker 状态", source: "少数派" }),
    ]);
    expect(article).toMatchObject({ titleLang: "zh", sourceLang: "zh" });
  });

  it("trims text fields", () => {
    const [article] = resolveArticles([entry({ title: "  Spaced title  ", source: " Example " })]);
    expect(article).toMatchObject({ title: "Spaced title", source: "Example" });
  });

  describe("problems", () => {
    it("requires id, title, url, source and sharedOn", () => {
      for (const key of ["id", "title", "url", "source", "sharedOn"]) {
        expect(problemsOf([without(key)]).join("\n")).toContain(`\`${key}\` is required`);
      }
    });

    it("accepts https links only", () => {
      expect(problemsOf([entry({ url: "http://news.example.com/a" })])).toEqual([
        'Article "remote-tools-mfa": `url` must be a full https URL, such as https://example.com/article (got "http://news.example.com/a")',
      ]);
      expect(problemsOf([entry({ url: "javascript:alert(1)" })])[0]).toContain("must be a full https URL");
      expect(problemsOf([entry({ url: "news.example.com/a" })])[0]).toContain("must be a full https URL");
    });

    it("accepts links on Chinese domains, such as .中国", () => {
      for (const url of ["https://www.example.中国/article", "https://例子.网络/a", "https://news.example.cn/a"]) {
        expect(() => resolveArticles([entry({ url })])).not.toThrow();
      }
    });

    it("rejects a link with no proper domain", () => {
      for (const url of ["https://localhost/a", "https://192.168.1.10/a"]) {
        expect(problemsOf([entry({ url })])[0]).toContain("must be a full https URL");
      }
    });

    it("rejects a date that is not a real YYYY-MM-DD day", () => {
      for (const sharedOn of ["2026-13-01", "2026-02-30", "12/12/2026", "2026-1-5"]) {
        expect(problemsOf([entry({ sharedOn })])).toEqual([
          `Article "remote-tools-mfa": \`sharedOn\` must be a real date written YYYY-MM-DD (got ${JSON.stringify(sharedOn)})`,
        ]);
      }
    });

    it("limits a note to 160 characters", () => {
      expect(problemsOf([entry({ note: "x".repeat(161) })])).toEqual([
        'Article "remote-tools-mfa": `note` must be at most 160 characters (got 161)',
      ]);
      expect(() => resolveArticles([entry({ note: "x".repeat(160) })])).not.toThrow();
    });

    it("rejects unknown fields, such as an image: the page shows no thumbnails", () => {
      expect(problemsOf([entry({ image: "a.png" })])).toEqual([
        'Article "remote-tools-mfa": unknown field `image`',
      ]);
    });

    it("rejects the same id or the same link twice", () => {
      const problems = problemsOf([
        entry({ id: "a", url: "https://x.example.com/1" }),
        entry({ id: "a", url: "https://x.example.com/2" }),
        entry({ id: "b", url: "https://x.example.com/1" }),
      ]);
      expect(problems).toEqual([
        'Duplicate `id` "a" in entries #1 and #2',
        'Duplicate `url` "https://x.example.com/1" in entries #1 and #3',
      ]);
    });

    it("names an entry by position when it has no usable id, and reports every problem at once", () => {
      const problems = problemsOf([entry({ id: "" }), "not an object"]);
      expect(problems).toEqual(["entry #1: `id` must not be empty", "entry #2: must be an object"]);
    });

    it("says how many problems there are in the error message", () => {
      expect(() => resolveArticles([without("title"), without("url", { id: "x" })])).toThrow(
        /^The Info catalogue has 2 problems:\n {2}- /,
      );
    });
  });
});
