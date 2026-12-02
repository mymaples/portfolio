# 10: SEO and Open Graph metadata

**What to build:** Proper page metadata so a shared link looks professional on LinkedIn or in chat: title, description, canonical URL on `https://mymaples.com`, and Open Graph/Twitter card tags using a single static 1200×630 social preview image. Use a placeholder image until the Owner supplies the real one.

**Blocked by:** 01 (Walking skeleton)

**Status:** done

- [x] The page has a title and meta description
- [x] The canonical URL is derived from the single `site` config value
- [x] Open Graph and Twitter card tags include title, description, URL and an absolute URL to the 1200×630 preview image
- [x] A link-preview check (e.g. an OG debugger or local tag inspection) shows the expected card

## Comments

Done. The page title is `<name> — <headline>` from the Profile content. The meta description is a new required `seo.description` field in `src/data/profile.json`, limited to 160 characters and checked with the rest of the Profile content. `src/lib/page-meta.ts` builds the canonical URL, the Open Graph tags and the Twitter tags from `Astro.site`. It is a pure, unit-tested function, and `BaseLayout.astro` renders its output. The placeholder preview image is `public/social-preview.png` (1200×630, served at a fixed path). It was made from the dark Backdrop fallback. I checked the built tags in `dist/index.html`. An online OG debugger needs the deployed site (issue 11).
