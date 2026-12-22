# Project: mymaples-portfolio

_Analysis as of 2026-12-03 (commit `3f76a95`). Case library parts, the move of Projects to its own page, the removal of Interests, the removal of the About nav link and the nav's Home link updated 2026-12-11. The Backdrop moved to Canvas 2D on 2026-12-11. The Info page added 2026-12-16. The Contact page and the Site menu added 2026-12-16._

## Overview

This is a fully static developer portfolio served at `https://mymaples.com`: a home page, a Projects page at `/projects/`, the Case library at `/scripts/` (real IT problems the Owner solved, each with its Script; search engines may list it, except a Case with `searchable: false`), the Info page at `/info/` (links to IT news Articles on other sites) and the Contact page at `/contact/` (the Owner's email address and Profile links; no form). The home page is the Personal background; the nav's Home link leads to it. Behind it sits an optional Canvas 2D scene of falling maple leaves (snow in Winter), called the Backdrop. It isn't a blog, despite the folder name: `GLOSSARY.md` says the site has no posts.

## Tech Stack

| Category | Technology |
| --- | --- |
| Language | TypeScript 6 (`astro/tsconfigs/strict`) |
| Framework | Astro 7, `output: "static"`: the home page, the Projects page, the Case library home, one page per Case and the Info page |
| Styling | Tailwind CSS 4 via `@tailwindcss/vite`, with colour names like `bg-page` and `text-fg-muted` that change with the theme |
| Content | JSON files in `src/data/` and Case folders in `src/content/cases/`, checked with Zod (`astro/zod`) |
| Testing | Vitest 5 + happy-dom, plus Astro's container API to render components |
| Hosting | Cloudflare Worker serving static files (set up as Pages), `public/_headers` for caching and security headers |
| Runtime | Node ≥ 22.23.4 (`.node-version` = 24.22.3) |
| Database / Auth / API | None |

## Architecture

```
src/data/*.json ──► src/lib (pure, testable) ──► Astro adapters ──► components ──► pages/index.astro,
 projects.json       project-catalogue.ts         projects.ts (getCollection
 profile.json        profile-content.ts            + image glob)                   pages/projects/
 info.json           info-catalogue.ts             profile.ts                      pages/info/
                                                   info.ts (getCollection)
                     Any invalid entry throws ──► the build fails

src/content/cases/<slug>/ ──► case-catalogue.ts ──► cases.ts (import.meta.glob ?raw) ──► pages/scripts/
 case.json + one Script        script-highlight.ts
```

- **Pure core, thin Astro layer.** Modules in `src/lib/*.ts` don't import Astro, so Vitest can test them directly. `projects.ts`, `profile.ts`, `info.ts` and `cases.ts` are the only files that connect them to Astro.
- **Content is checked in one place.** `content.config.ts` loads projects as `{ raw: unknown }` on purpose, so that `project-catalogue.ts` does all the checking. It collects every problem and throws a single `ProjectCatalogueError`. Checks include duplicate ids or order values, a description over 200 characters, 1–6 Tech items and missing image files. Articles for the Info page get the same treatment in `info-catalogue.ts`: https links only, real `YYYY-MM-DD` dates, notes of at most 160 characters, no duplicate ids or links.
- **Backdrop rules (ADR-0004).** `backdrop.ts` → `shouldLoadBackdrop()` checks reduced motion and Save-Data *before* importing either scene (leaves or snow, both Canvas 2D, at any width). If either is set, the visitor sees a static image instead (`src/assets/backdrop/fallback-*.webp`). Turning on reduced motion while the page is open stops the scene and shows that image at once, until a reload. The scene code is `src/lib/maple/scene.ts`.
- **Theme.** `<html data-theme>` defaults to dark. An inline script in `<head>` (`theme.ts`) restores the visitor's saved choice before the page is drawn, so the wrong theme never flashes. `theme-transition.ts` animates the switch as a circle that grows out of the toggle.

## Key Directories

- `src/pages/index.astro` – the home page: the Personal background
- `src/pages/projects/index.astro` – the Projects page
- `src/pages/info/index.astro` – the Info page: Articles newest first, each linking out in a new tab
- `src/pages/contact/index.astro` – the Contact page: the email address from `profile.json` and the Profile links
- `src/pages/404.astro` – shown for an unknown address (`not_found_handling` in `wrangler.jsonc`)
- `src/pages/scripts/` – the Case library: `index.astro` (library home), `[slug]/index.astro` (Case page, ending in the Case CTA), `[slug]/[file].ts` (Script download)
- `src/content/cases/` – **the Cases the Owner edits**: one folder per Case, `case.json` plus one Script (see ADR 0002)
- `src/layouts/BaseLayout.astro` – `<head>`, SEO/Open Graph tags (`page-meta.ts`). The build adds the Content Security Policy (`src/lib/csp.ts`) and the theme script (`src/integrations/csp.ts`)
- `src/layouts/PageLayout.astro` – the frame of the Projects, Case library, Info and Contact pages: site nav, heading
- `src/components/` – Nav (below 640px its links sit in the Site menu, a drawer; `src/lib/site-menu.ts`), PersonalBackground, ProjectCard, Backdrop and ContentLink (which handles links that open in a new tab)
- `src/lib/` – the pure logic above, with a `*.test.ts` file next to each module
- `src/data/` – **the content the Owner edits** (`projects.json`, `profile.json`, `info.json`). Articles reach `info.json` through `.scratch/info/requests.md`
- `src/assets/projects/` – project preview images, referenced by file name in `projects.json`
- `src/img/` – the Owner's Photo, referenced by file name in `profile.json` (`personalBackground.photo`)
- `playground/maple-backdrop.html` – a separate page with sliders for tuning the Backdrop. It isn't part of the build.
- `docs/adr/` – architecture decisions. `docs/deploy-cloudflare-pages.md` has the deploy checklist, and `docs/account-security.md` the checklist for the GitHub, Cloudflare and GoDaddy accounts. `docs/agents/` holds the agent conventions.
- `.scratch/portfolio-site/` – the PRD (`spec.md`) and issues 01–12. **All 12 are marked done.**
- `.scratch/case-library/` – the Case library spec, plan and issues 01–07. **All 7 are marked done.**
- `GLOSSARY.md` – the project's fixed terms (Project card, Action, Tech, Backdrop fallback…). Use these words.

## Entry Points

- Pages: `src/pages/index.astro`, `src/pages/projects/`, `src/pages/scripts/`, `src/pages/info/`, `src/pages/contact/`
- Content collection: `src/content.config.ts`
- Backdrop island: `src/components/Backdrop.astro`, which loads `src/lib/maple/scene.ts`
- Tests: `src/**/*.test.ts`

## Conventions

- Names in code and docs follow `GLOSSARY.md` exactly (e.g. "Action", not "button"; "Backdrop", not "hero animation").
- Logic goes in pure `src/lib` modules. The catalogue works out each project's `action` in advance; the card renders it only if there is one.
- Content invalid → build fails with one clear message. Content is never skipped without a warning.
- Each commit is one feature, written in plain English (e.g. "Theme switch: …"). "Commit and push" means fast-forward `main` and push, with no PRs.
- Issues are markdown files under `.scratch/<feature>/issues/`.

## Quick Commands

Checked on 2026-12-12 (Test, Type check, Build), 2026-12-11 (the rest):

| Action | Command | Result |
| --- | --- | --- |
| Install | `npm install` | – |
| Dev | `npm run dev` | – |
| Test | `npm test` | ✅ 30 files, 270 tests passed |
| Type check | `npm run check` | ✅ 82 files, 0 errors/warnings |
| Build | `npm run build` (`astro check && vitest run && astro build`) | ✅ 5 pages built, plus the Script download |
| Preview | `npm run preview` | – |

## Things to know

- **There's no linter, formatter, git hooks or CI.** Cloudflare's build (`npm run build`) runs `astro check` and the tests, and that's the only automatic gate.
- **Part of the deploy doc is out of date.** Step 1 of `docs/deploy-cloudflare-pages.md` says "The repo has no remote yet", but `origin` now points at `mymaples:mymaples/portfolio.git`.
- **Needs clarification:** `dev` and `preview` haven't been opened in a browser, so how the Backdrop scene actually looks hasn't been checked.
