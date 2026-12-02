# 04: Personal background, CTA, Profile links and footer

**What to build:** A **Profile content** module: structured, schema-checked data for the Personal background (name, headline, intro paragraphs, primary CTA, and the secondary CTA as a reference to a Profile link) and a single list of **Profile links** (GitHub, LinkedIn, …), each defined once. The Personal background section renders the name, headline and intro, ending in the CTA: the primary "View my projects" goes to the Projects section; the secondary links to the Owner's GitHub Profile link. A footer shows the Owner's name, the build year and the Profile links. External links open in a new tab with `rel="noopener noreferrer"` and clear accessible names.

**Blocked by:** 01 (Walking skeleton)

**Status:** done

- [x] Personal background content and Profile links are edited as data, separate from markup, rendered in the order written
- [x] The name and headline are visible as soon as the page loads
- [x] Primary CTA "View my projects" navigates to the Projects section
- [x] Secondary CTA resolves from a Profile link reference; a reference to a non-existent Profile link fails the build
- [x] Footer shows the Owner's name, the build year and the same Profile links
- [x] External links open in a new tab with `rel="noopener noreferrer"`
- [x] Schema test: CTA present and the secondary CTA refers to an existing Profile link
- [x] Adding a later CTA link (e.g. résumé) would need no schema change

## Comments

**2026-12-02 (agent):** Done. `npm test`: 52 passing. `npm run build`: 0 check errors.
- **Profile content** (`src/lib/profile-content.ts`) is a pure module: `resolveProfile(raw) => Profile`. If anything is wrong it throws `ProfileContentError`, which lists every problem. The Astro adapter (`src/lib/profile.ts`) imports `src/data/profile.json` directly; a singleton doesn't need a content collection. Issue 05 should add `technicalBackground` to the same file and schema.
- **Data shape:** `personalBackground { name, headline, intro[], cta { primary { label, href }, secondary[] } }` and `profileLinks[] { id, label, url }`. A secondary CTA link is either `{ "profileLink": "<id>" }` (with an optional `label`) or a plain `{ "label", "href" }`. A résumé is then only a data change; this is unit-tested.
- **Checks:** strict schema (unknown fields, missing or empty text, non-http(s) Profile link URLs), duplicate Profile link `id`s, and a CTA reference to a missing Profile link. Checked end to end: with `"gitlab"` as the reference, `astro build` exits 1 with: `` `personalBackground.cta.secondary` item 1 refers to Profile link "gitlab", which does not exist (known: "github", "linkedin") ``.
- **Rendering:** `PersonalBackground.astro` renders the name as the page's `<h1>`, plain server HTML with no JS, so it shows on first paint. `SiteFooter.astro` renders `© <build year> <name>` and the Profile links. Both use `ContentLink.astro`, which gives absolute http(s) links `target="_blank"` and `rel="noopener noreferrer"`. In-page links like `#projects` open in the same tab. Accessible names: "<Name> on GitHub (opens in a new tab)", which includes the visible label.
- **Tests:** unit tests in `src/lib/profile-content.test.ts`, including one that the real `profile.json` resolves. Component tests in `src/components/PersonalBackground.test.ts` cover the CTA order, href, target, rel and name, and the footer. A mutation check (removing `rel`) made 2 tests fail.
- Content in `profile.json` is a placeholder ("Your Name", `github.com/example`), to be replaced in issue 12.
