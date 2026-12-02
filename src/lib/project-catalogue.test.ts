import { describe, expect, it } from "vitest";
import { resolveProjects } from "./project-catalogue";

const images = new Set(["first.png", "second.png", "third.png"]);
// Resolves an existing image file name to a stand-in for the optimised image.
const resolveImage = (image: string) => (images.has(image) ? { src: `/img/${image}` } : undefined);

function entry(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: "first",
    title: "First",
    description: "Shown first.",
    tech: ["TypeScript"],
    image: "first.png",
    order: 1,
    repoUrl: "https://github.com/owner/first",
    ...overrides,
  };
}

function without(key: string, overrides: Record<string, unknown> = {}) {
  const { [key]: _removed, ...rest } = entry(overrides);
  return rest;
}

function resolve(entries: readonly unknown[]) {
  return resolveProjects(entries, { resolveImage });
}

describe("Project catalogue", () => {
  it("resolves valid entries into displayable Projects", () => {
    expect(resolve([entry({ tech: ["TypeScript", "Astro"] })])).toEqual([
      {
        id: "first",
        title: "First",
        description: "Shown first.",
        tech: ["TypeScript", "Astro"],
        image: { src: "/img/first.png" },
        actions: [
          {
            kind: "github",
            label: "GitHub",
            href: "https://github.com/owner/first",
            accessibleName: "View source for First on GitHub (opens in a new tab)",
          },
        ],
      },
    ]);
  });

  describe("Actions", () => {
    const kinds = (raw: Record<string, unknown>) => resolve([raw])[0]!.actions.map((a) => a.kind);

    it("has only GitHub when the entry has only a repoUrl", () => {
      expect(kinds(entry())).toEqual(["github"]);
    });

    it("has only Live demo when the entry has only a demoUrl", () => {
      const project = resolve([without("repoUrl", { demoUrl: "https://first.example.com" })])[0]!;

      expect(project.actions).toEqual([
        {
          kind: "demo",
          label: "Live demo",
          href: "https://first.example.com",
          accessibleName: "Open the live demo of First (opens in a new tab)",
        },
      ]);
    });

    it("has GitHub then Live demo when the entry has both URLs", () => {
      expect(kinds(entry({ demoUrl: "https://first.example.com" }))).toEqual(["github", "demo"]);
    });

    it("rejects an entry with neither repoUrl nor demoUrl, naming the entry", () => {
      const resolveBare = () => resolve([without("repoUrl", { id: "bare" })]);

      expect(resolveBare).toThrow(/Project "bare": has no Action.*`repoUrl`.*`demoUrl`/);
    });
  });

  it("accepts entries with only a repoUrl, only a demoUrl, or both", () => {
    const projects = resolve([
      entry({ id: "repo", order: 1 }),
      without("repoUrl", { id: "demo", order: 2, demoUrl: "https://demo.example.com" }),
      entry({ id: "both", order: 3, demoUrl: "https://demo.example.com/app?x=1" }),
    ]);

    expect(projects.map((p) => p.id)).toEqual(["repo", "demo", "both"]);
  });

  it("orders Projects by `order` ascending, regardless of entry order", () => {
    const projects = resolve([
      entry({ id: "third", order: 30 }),
      entry({ id: "first", order: -5 }),
      entry({ id: "second", order: 0 }),
    ]);

    expect(projects.map((p) => p.id)).toEqual(["first", "second", "third"]);
  });

  describe("required fields", () => {
    it.each(["id", "title", "description", "tech", "image", "order"])(
      "rejects an entry missing `%s`, naming the entry and the field",
      (field) => {
        const entries = [without(field, { id: field === "id" ? undefined : "broken" })];
        const entryName = field === "id" ? "entry #1" : 'Project "broken"';

        expect(() => resolve(entries)).toThrow(entryName);
        expect(() => resolve(entries)).toThrow(`\`${field}\``);
      },
    );

    it("rejects an empty string in a required text field", () => {
      expect(() => resolve([entry({ title: "" })])).toThrow(/Project "first".*`title`/);
    });

    it("rejects a non-integer `order`", () => {
      expect(() => resolve([entry({ order: 1.5 })])).toThrow(/Project "first".*`order`/);
    });

    it("rejects an unknown field, so a typo like `repoURL` can't silently drop a link", () => {
      expect(() => resolve([entry({ repoURL: "https://github.com/owner/first" })])).toThrow(
        /Project "first".*unknown field `repoURL`/,
      );
    });

    it("rejects an entry that is not an object", () => {
      expect(() => resolve(["not a project"])).toThrow("entry #1");
    });
  });

  describe("URLs", () => {
    it.each([
      ["repoUrl", "github.com/owner/first"],
      ["repoUrl", "not a url"],
      ["demoUrl", "ftp://demo.example.com"],
      ["demoUrl", "javascript:alert(1)"],
    ])("rejects a malformed `%s` (%s) with a descriptive error", (field, url) => {
      const resolveBad = () => resolve([entry({ [field]: url })]);

      expect(resolveBad).toThrow('Project "first"');
      expect(resolveBad).toThrow(`\`${field}\``);
      expect(resolveBad).toThrow("http(s) URL");
    });
  });

  describe("description", () => {
    it("accepts exactly 200 characters", () => {
      expect(() => resolve([entry({ description: "x".repeat(200) })])).not.toThrow();
    });

    it("rejects 201 characters, naming the limit", () => {
      const resolveLong = () => resolve([entry({ description: "x".repeat(201) })]);

      expect(resolveLong).toThrow(/Project "first".*`description`.*200/);
    });
  });

  describe("tech", () => {
    it.each([1, 6])("accepts %i Tech items", (count) => {
      const tech = Array.from({ length: count }, (_, i) => `Tech ${i}`);

      expect(() => resolve([entry({ tech })])).not.toThrow();
    });

    it.each([0, 7])("rejects %i Tech items", (count) => {
      const tech = Array.from({ length: count }, (_, i) => `Tech ${i}`);

      expect(() => resolve([entry({ tech })])).toThrow(/Project "first".*`tech`.*1.*6/);
    });

    it("rejects an empty Tech item", () => {
      expect(() => resolve([entry({ tech: ["React", ""] })])).toThrow(/Project "first".*`tech`/);
    });
  });

  describe("uniqueness", () => {
    it("rejects duplicate ids, naming the clashing entries", () => {
      const resolveDupes = () =>
        resolve([entry({ id: "same", order: 1 }), entry({ id: "other", order: 2 }), entry({ id: "same", order: 3 })]);

      expect(resolveDupes).toThrow(/Duplicate `id` "same".*entries #1 and #3/);
    });

    it("rejects duplicate orders, naming the clashing entries", () => {
      const resolveDupes = () =>
        resolve([entry({ id: "a", order: 4 }), entry({ id: "b", order: 4 })]);

      expect(resolveDupes).toThrow(/Duplicate `order` 4.*Project "a".*Project "b"/);
    });
  });

  describe("image", () => {
    it("rejects an entry whose image file does not exist, naming the file", () => {
      const resolveMissing = () => resolve([entry({ image: "missing.png" })]);

      expect(resolveMissing).toThrow(/Project "first".*`image`.*"missing\.png"/);
    });
  });

  it("reports every problem in one error, so the Owner can fix them all at once", () => {
    const resolveBroken = () =>
      resolve([entry({ id: "a", title: "" }), entry({ id: "b", tech: [] })]);

    expect(resolveBroken).toThrow(/Project "a".*`title`[\s\S]*Project "b".*`tech`/);
  });
});
