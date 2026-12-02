# 01: Walking skeleton: one Project card from data to page

**What to build:** A new Astro + TypeScript + Tailwind CSS + Vitest project that builds the Portfolio as a fully static single page. The page has three sections in order — Personal background (anchor "About"), Projects, Technical background (anchor "Skills") — as empty placeholders except Projects. A minimal **Project catalogue** reads one sample Project entry from structured data (Astro content collection with a Zod schema: `id`, `title`, `description`, `order`) and exposes one interface that returns the Projects ready to display. The Projects section renders that Project as a basic Project card showing its title and description. The `site` URL is `https://mymaples.com`, set in one config value. This ticket sets the test pattern for the repo (see spec, Testing Decisions; ADR-0001).

**Blocked by:** None (can start immediately)

**Status:** done

- [x] A static build produces a single page with About, Projects and Skills sections in that order
- [x] `site` is `https://mymaples.com`, defined in exactly one config value
- [x] One sample Project entry, stored as data separate from markup, appears on the page as a Project card with title and description
- [x] UI components depend only on the catalogue's resolved shape, never on the raw entry
- [x] Vitest is configured and one passing test exercises the Project catalogue through its public interface
- [x] No backend, no runtime data fetching

## Comments

**2026-12-02 (agent):** Scaffold done. Astro 7, Tailwind 4 (via `@tailwindcss/vite`), Vitest 5, strict TypeScript.
- Project catalogue: `src/lib/project-catalogue.ts` is pure (schema + `resolveProjects`) and is the module under test. `src/lib/projects.ts#getProjects()` is the thin Astro adapter over the `projects` collection.
- Data: `src/data/projects.json` (`file()` loader, `src/content.config.ts`) reuses the catalogue's schema.
- Test pattern: `src/**/*.test.ts`, tests call the public interface only (`src/lib/project-catalogue.test.ts`).
- `npm run build` runs `astro check` first: 0 errors. Output is just `dist/index.html` plus one CSS file, with no JS.

**2026-12-02 (agent, after review):** Swapped Astro's `file()` loader for `src/lib/json-array-loader.ts`.
- `file()` silently dropped entries with no `id` and let a duplicate `id` overwrite the first, so the catalogue could never reject them (needed for issue 02).
- The new loader keys entries by array position and stores each one unvalidated as `{ raw }`. `resolveProjects` is now the only place that checks Project data.
- A file that isn't valid JSON, or isn't an array, fails the build.
- Tested in `src/lib/json-array-loader.test.ts`.
