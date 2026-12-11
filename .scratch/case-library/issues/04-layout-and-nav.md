# 04: Layout and nav work off the home page

**What to build:** `BaseLayout` takes a `noindex` option, and `SiteNav` works on pages other than the home page, so a `/scripts/` page can link back to `/#projects`.

**Blocked by:** none (Task 4 in the plan)

**Status:** done

- [x] `noindex` emits `<meta name="robots" content="noindex">`; without it nothing is emitted
- [x] Off the home page the nav links become `/#about`, `/#projects`, `/#interests`
- [x] Off the home page the nav starts solid
- [x] Tests in `SiteNav.test.ts` cover both cases

## Comments

**2026-12-11 (agent):** Done. Commits: 8c554a7 (`Case library: noindex option and a nav that works off the home page`). Files: `src/layouts/BaseLayout.astro`, `src/components/SiteNav.astro`.
