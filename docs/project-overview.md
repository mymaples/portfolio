# Project: mymaples-portfolio

_Analysis as of 2026-12-03 (commit `3f76a95`)._

## Overview

This is a single-page, fully static developer portfolio served at `https://mymaples.com`. It has three sections in order: Personal background ("About"), Projects and Interests. Behind the first section sits an optional Three.js scene of falling maple leaves, called the Backdrop. It isn't a blog, despite the folder name: `GLOSSARY.md` says the site has no posts.

## Tech Stack

| Category | Technology |
| --- | --- |
| Language | TypeScript 6 (`astro/tsconfigs/strict`) |
| Framework | Astro 7, `output: "static"`, one page |
| Styling | Tailwind CSS 4 via `@tailwindcss/vite`, with colour names like `bg-page` and `text-fg-muted` that change with the theme |
| 3D | Three.js 0.170, loaded only when needed (lazy) |
| Content | JSON files in `src/data/`, checked with Zod (`astro/zod`) |
| Testing | Vitest 5 + happy-dom, plus Astro's container API to render components |
| Hosting | Cloudflare Worker serving static files (set up as Pages), `public/_headers` for caching |
| Runtime | Node ≥ 22.23.4 (`.node-version` = 24.22.3) |
| Database / Auth / API | None |

## Architecture

```
src/data/*.json ──► src/lib (pure, testable) ──► Astro adapters ──► components ──► pages/index.astro
 projects.json       project-catalogue.ts         projects.ts (getCollection
 profile.json        profile-content.ts            + image glob)
                                                   profile.ts
                     Any invalid entry throws ──► the build fails
```

- **Pure core, thin Astro layer.** Modules in `src/lib/*.ts` don't import Astro, so Vitest can test them directly. `projects.ts` and `profile.ts` are the only files that connect them to Astro.
- **Content is checked in one place.** `content.config.ts` loads projects as `{ raw: unknown }` on purpose, so that `project-catalogue.ts` does all the checking. It collects every problem and throws a single `ProjectCatalogueError`. Checks include duplicate ids or order values, a project with no link, a description over 200 characters, 1–6 Tech items and missing image files.
- **Backdrop rules (ADR-0001).** `backdrop.ts` → `shouldLoadBackdrop()` checks the viewport (at least 768px wide), reduced-motion, Save-Data and WebGL support *before* importing Three.js. If any check fails, the visitor sees a static image instead (`src/assets/backdrop/fallback-*.webp`). The scene code is `src/lib/maple/scene.ts`, the largest file at 566 lines.
- **Theme.** `<html data-theme>` defaults to dark. An inline script in `<head>` (`theme.ts`) restores the visitor's saved choice before the page is drawn, so the wrong theme never flashes. `theme-transition.ts` animates the switch as a circle that grows out of the toggle.

## Key Directories

- `src/pages/index.astro` – the only page; it puts all the sections together
- `src/layouts/BaseLayout.astro` – `<head>`, SEO/Open Graph tags (`page-meta.ts`) and the theme script
- `src/components/` – Nav, PersonalBackground, ProjectCard, Footer, Backdrop and ContentLink (which handles links that open in a new tab)
- `src/lib/` – the pure logic above, with a `*.test.ts` file next to each module
- `src/data/` – **the content the Owner edits** (`projects.json`, `profile.json`)
- `src/assets/projects/` – project preview images, referenced by file name in `projects.json`
- `src/img/` – the Owner's Photo, referenced by file name in `profile.json` (`personalBackground.photo`)
- `playground/maple-backdrop.html` – a separate page with sliders for tuning the Backdrop. It isn't part of the build.
- `docs/adr/` – architecture decisions. `docs/deploy-cloudflare-pages.md` has the deploy checklist. `docs/agents/` holds the agent conventions.
- `.scratch/portfolio-site/` – the PRD (`spec.md`) and issues 01–12. **All 12 are marked done.**
- `GLOSSARY.md` – the project's fixed terms (Project card, Action, Tech, Backdrop fallback…). Use these words.

## Entry Points

- Page: `src/pages/index.astro`
- Content collection: `src/content.config.ts`
- Backdrop island: `src/components/Backdrop.astro`, which loads `src/lib/maple/scene.ts`
- Tests: `src/**/*.test.ts`

## Conventions

- Names in code and docs follow `GLOSSARY.md` exactly (e.g. "Action", not "button"; "Backdrop", not "hero animation").
- Logic goes in pure `src/lib` modules. Components contain no conditional link logic: the catalogue works out each project's `actions[]` in advance.
- Content invalid → build fails with one clear message. Content is never skipped without a warning.
- Each commit is one feature, written in plain English (e.g. "Theme switch: …"). "Commit and push" means fast-forward `main` and push, with no PRs.
- Issues are markdown files under `.scratch/<feature>/issues/`.

## Quick Commands

Checked on 2026-12-03:

| Action | Command | Result |
| --- | --- | --- |
| Install | `npm install` | – |
| Dev | `npm run dev` | – |
| Test | `npm test` | ✅ 13 files, 106 tests passed |
| Type check | `npm run check` | ✅ 38 files, 0 errors/warnings |
| Build | `npm run build` (`astro check && astro build`) | ✅ 1 page built |
| Preview | `npm run preview` | – |

## Things to know

- **There's no linter, formatter, git hooks or CI.** Cloudflare's build runs `astro check`, and that's the only automatic gate.
- **Part of the deploy doc is out of date.** Step 1 of `docs/deploy-cloudflare-pages.md` says "The repo has no remote yet", but `origin` now points at `mymaples:mymaples/portfolio.git`.
- **Needs clarification:** `dev` and `preview` haven't been opened in a browser, so how the Backdrop scene actually looks hasn't been checked.
