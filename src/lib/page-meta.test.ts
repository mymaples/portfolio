import { describe, expect, it } from "vitest";
import { pageMeta, type MetaTag } from "./page-meta";

const input = {
  site: new URL("https://mymaples.com"),
  pathname: "/",
  title: "Ada Owner — Frontend developer",
  description: "Portfolio of a frontend developer.",
  imageAlt: "Ada Owner — Frontend developer",
};

const content = (tags: MetaTag[], key: string) =>
  tags.find((tag) => ("property" in tag ? tag.property : tag.name) === key)?.content;

describe("Page metadata", () => {
  it("derives the canonical URL from the site config", () => {
    expect(pageMeta(input).canonical).toBe("https://mymaples.com/");
    expect(pageMeta({ ...input, site: "https://example.org", pathname: "/projects/" }).canonical).toBe(
      "https://example.org/projects/",
    );
  });

  it("gives Open Graph and Twitter the title, description, URL and an absolute 1200×630 image", () => {
    const { tags } = pageMeta(input);

    expect(content(tags, "description")).toBe(input.description);
    for (const prefix of ["og", "twitter"]) {
      expect(content(tags, `${prefix}:title`)).toBe(input.title);
      expect(content(tags, `${prefix}:description`)).toBe(input.description);
      expect(content(tags, `${prefix}:image`)).toBe("https://mymaples.com/social-preview.png");
      expect(content(tags, `${prefix}:image:alt`)).toBe(input.imageAlt);
    }
    expect(content(tags, "og:url")).toBe("https://mymaples.com/");
    expect(content(tags, "og:type")).toBe("website");
    expect(content(tags, "og:image:width")).toBe("1200");
    expect(content(tags, "og:image:height")).toBe("630");
    expect(content(tags, "twitter:card")).toBe("summary_large_image");
  });

  it("fails without a site, since crawlers need absolute URLs", () => {
    expect(() => pageMeta({ ...input, site: undefined })).toThrow(/site/);
  });
});
