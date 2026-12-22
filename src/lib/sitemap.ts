import { Window } from "happy-dom";

/**
 * The sitemap of the built site, from the HTML of its pages: the canonical
 * address of each page that search engines may list. Reading the built pages
 * means a page marked `noindex` can't also be in the sitemap. Pure module.
 */
export function sitemapXml(pages: readonly string[]): string {
  const parser = new new Window().DOMParser();
  const urls = pages.flatMap((html) => {
    const page = parser.parseFromString(html, "text/html");
    if (page.querySelector('meta[name="robots"][content*="noindex"]')) return [];
    const canonical = page.querySelector('link[rel="canonical"]')?.getAttribute("href");
    if (!canonical) throw new Error(`Sitemap: a page has no canonical address: "${page.title}"`);
    return [canonical];
  });
  const entries = urls.sort().map((url) => `  <url><loc>${escapeXml(url)}</loc></url>\n`);
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join("")}</urlset>\n`
  );
}

function escapeXml(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}
