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
    demoUrl: "https://first.example.com",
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
        action: {
          label: "Live demo",
          href: "https://first.example.com",
          accessibleName: "Open the live demo of First (opens in a new tab)",
        },
      },
    ]);
  });

  describe("Action", () => {
    it("is left out when the entry has no demoUrl, and the Project is still shown", () => {
      const [project] = resolve([without("demoUrl")]);

      expect(project).toMatchObject({ id: "first" });
      expect(project!.action).toBeUndefined();
    });

    it("rejects a repoUrl: Project cards don't link to source code", () => {
      expect(() => resolve([entry({ repoUrl: "https://github.com/owner/first" })])).toThrow(
        /Project "first".*unknown field `repoUrl`/,
      );
    });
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

    it("rejects an unknown field, so a typo like `demoURL` can't silently drop a link", () => {
      expect(() => resolve([entry({ demoURL: "https://first.example.com" })])).toThrow(
        /Project "first".*unknown field `demoURL`/,
      );
    });

    it("rejects an entry that is not an object", () => {
      expect(() => resolve(["not a project"])).toThrow("entry #1");
    });
  });

  describe("URLs", () => {
    it.each([
      "first.example.com",
      "not a url",
      "ftp://demo.example.com",
      "javascript:alert(1)",
    ])("rejects a malformed `demoUrl` (%s) with a descriptive error", (demoUrl) => {
      const resolveBad = () => resolve([entry({ demoUrl })]);

      expect(resolveBad).toThrow('Project "first"');
      expect(resolveBad).toThrow("`demoUrl`");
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
