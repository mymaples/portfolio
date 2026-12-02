# 02: Project catalogue: validation, errors and ordering

**What to build:** The full Project schema and its build-time checks, so the Owner can never deploy a broken card. Required: `id`, `title`, `description` (≤ 200 characters), `tech` (1–6 strings), `image`, `order` (integer). Optional: `repoUrl`, `demoUrl`. The catalogue rejects malformed URLs, duplicate `id`s, duplicate `order`s and a missing image file, failing the build with a descriptive error that names the offending entry. Projects are sorted by `order` ascending only; there is no featured flag.

**Blocked by:** 01 (Walking skeleton)

**Status:** done

- [x] Valid entries resolve
- [x] Each missing required field throws an error naming the entry and the field
- [x] A malformed `repoUrl` or `demoUrl` throws a descriptive error
- [x] A description over 200 characters throws; exactly 200 is accepted
- [x] Tech counts of 0 and 7 throw; 1 and 6 are accepted
- [x] Duplicate `id`s and duplicate `order`s are rejected, naming the clashing entries
- [x] A missing image file fails the build
- [x] Output order follows `order` ascending regardless of file/entry order
- [x] All cases above are unit-tested through the catalogue's public interface

## Comments

**2026-12-02 (agent):** Done. `npm test`: 31 passing. `npm run build`: 0 check errors.
- `resolveProjects(entries, { imageExists })` in `src/lib/project-catalogue.ts` checks every entry. It collects **all** problems into one `ProjectCatalogueError`, one line per problem, so the Owner can fix everything in one pass. An entry is named `Project "<id>"`, or `entry #N` (1-based) when it has no usable id.
- **Image convention:** `image` is a file name in `src/assets/projects/` (e.g. `"sample-project.png"`). The adapter (`src/lib/projects.ts`) builds the set of existing files with `import.meta.glob`. Issue 03 can make that glob eager to get the `ImageMetadata` for Astro's `<Image>`. A placeholder `src/assets/projects/sample-project.png` (1600×1000) was added.
- **URLs** must be absolute `http(s)` URLs with a domain. `github.com/x`, `ftp:` and `javascript:` are rejected.
- **Beyond the ticket:** the schema is strict, so unknown fields (e.g. a `repoURL` typo) fail the build instead of silently dropping a link. Required text fields reject empty or whitespace-only strings, and empty Tech items are rejected.
- The "neither `repoUrl` nor `demoUrl`" rule and the resolved shape (`tech`, `image`, `actions[]`) are left to issue 03. The resolved `Project` is still `{ id, title, description }`.
- The image-exists check only runs once an entry passes the schema.
- Verified end to end: pointing the sample at `missing.png` makes `astro build` exit 1 with `Project "sample-project": \`image\` file "missing.png" does not exist`.
