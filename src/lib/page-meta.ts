/**
 * Page metadata: the `<head>` tags that make a shared link look right in search
 * results, on LinkedIn and in chat (title, description, canonical URL, Open
 * Graph and Twitter card). Every URL is made absolute against the one `site`
 * value in `astro.config.mjs`, which is what link-preview crawlers require.
 *
 * Pure module: no Astro runtime imports, so it is unit-testable in Vitest.
 * `BaseLayout.astro` renders the result.
 */

/** The single static social preview image, served from `public/`. */
export const SOCIAL_IMAGE = {
  path: "/social-preview.png",
  width: 1200,
  height: 630,
} as const;

export interface PageMetaInput {
  /** The Portfolio's public URL (`Astro.site`). */
  site: URL | string | undefined;
  /** The page's path (`Astro.url.pathname`). */
  pathname: string;
  title: string;
  description: string;
  /** Alt text for the social preview image. */
  imageAlt: string;
}

/** One `<meta>` tag. Open Graph uses `property`; everything else uses `name`. */
export type MetaTag = { property: string; content: string } | { name: string; content: string };

export interface PageMeta {
  title: string;
  description: string;
  canonical: string;
  tags: MetaTag[];
}

export function pageMeta({ site, pathname, title, description, imageAlt }: PageMetaInput): PageMeta {
  if (site === undefined) {
    throw new Error("Page metadata needs `site` in astro.config.mjs to build absolute URLs");
  }
  const canonical = new URL(pathname, site).href;
  const image = new URL(SOCIAL_IMAGE.path, site).href;

  return {
    title,
    description,
    canonical,
    tags: [
      { name: "description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: canonical },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:image", content: image },
      { property: "og:image:width", content: String(SOCIAL_IMAGE.width) },
      { property: "og:image:height", content: String(SOCIAL_IMAGE.height) },
      { property: "og:image:alt", content: imageAlt },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: image },
      { name: "twitter:image:alt", content: imageAlt },
    ],
  };
}
