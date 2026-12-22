import { describe, expect, it } from "vitest";
import { sitemapXml } from "./sitemap";

const page = (canonical: string, head = "") =>
  `<!doctype html><html><head><link rel="canonical" href="${canonical}">${head}</head><body></body></html>`;

describe("Sitemap", () => {
  it("lists each page's canonical address, sorted", () => {
    expect(sitemapXml([page("https://mymaples.com/projects/"), page("https://mymaples.com/")])).toBe(
      '<?xml version="1.0" encoding="UTF-8"?>\n' +
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
        "  <url><loc>https://mymaples.com/</loc></url>\n" +
        "  <url><loc>https://mymaples.com/projects/</loc></url>\n" +
        "</urlset>\n",
    );
  });

  it("leaves out a page that search engines may not list", () => {
    const xml = sitemapXml([
      page("https://mymaples.com/"),
      page("https://mymaples.com/scripts/win11debloat/", '<meta name="robots" content="noindex">'),
    ]);
    expect(xml).toContain("<loc>https://mymaples.com/</loc>");
    expect(xml).not.toContain("win11debloat");
  });

  it("escapes characters that XML reserves", () => {
    expect(sitemapXml([page("https://mymaples.com/?a=1&amp;b=2")])).toContain("<loc>https://mymaples.com/?a=1&amp;b=2</loc>");
  });

  it("refuses a listed page without a canonical address", () => {
    expect(() => sitemapXml(["<title>Lost page</title>"])).toThrow('no canonical address: "Lost page"');
  });
});
