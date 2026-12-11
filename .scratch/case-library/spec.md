# Case library in the Astro portfolio

## Context

The Owner built a troubleshooting-case library as a high-fidelity mockup in
`D:\Claude\monetize_ideas\scripts_to_web` (approved 2026-12-10, reviewed, 10 fixes done).
Each case tells a story (symptom → how it was tracked down → result), then offers the
script with safety notes and a SHA-256 fingerprint. It goes live at `mymaples.com/scripts/`.

The mockup was designed for the old `myProfile` site (plain HTML, cream Golden Hour theme,
Nunito, three languages, `/#contact`). `mymaples.com` is now the Astro portfolio in
`D:\Claude\portfolio` (Tailwind 4, dark/light neutral theme with maple accent, English only,
no contact section, no CSP). So the mockup's "copy the folder in" checklist in `STATUS.md`
does not apply. The library has to be rebuilt in the portfolio's own stack.

Decisions made with the Owner (2026-12-11):
- **Audience: freelance clients** (small offices without IT). Each case ends with a way to reach the Owner.
- **Two projects, library first.** (1) This one: the library, unlinked from the home page and `noindex`.
  (2) Next: a contact form (`/contact/` + Worker route + Cloudflare Email Routing). Both go live together
  (changed: the library went live first, see below).
- **Real cases only.** The 4 made-up samples stay in the mockup folder. The library launches with the
  1 real case (`windows-update-reset`).
- **Approach A: cases as content**, validated at build time like Projects.

Changed by the Owner later the same day (2026-12-11), after the library was built:
- **The library goes live before the contact form.** It is linked from the site nav ("Scripts") on every
  page, home page included. It stays `noindex` until the contact form ships; then both the `noindex` and
  the "Have a similar problem?" CTA come together.
- **`windows-update-reset` is published before its story.** `outcome` and `story` became optional, so the
  card and page leave those parts out instead of showing placeholder text. Writing the story is still
  the next content task: the 30-second goal below is only met once it is in.

## Approaches considered

| | How | Trade-off |
|---|---|---|
| **A (chosen)** | Each case is a folder: `case.json` + one script. A pure TS module validates it, colours the code, counts lines and computes the SHA-256 at build time. Pages use `BaseLayout` and the theme. | Most work now. Matches the portfolio's pattern (`projects.json` → `project-catalogue.ts` → build fails loudly). Adding a case = adding a folder. The download and the hash come from the same bytes, so they can't drift. |
| B | Copy mockup HTML into `public/scripts/` | Fastest, but a different-looking site (own theme, fonts, nav, no theme toggle) and two build tools. |
| C | One `.astro` page per case, keep `build-pages.py` | Copies markup for every case; the hash check stays a separate manual step. |

## Goals / non-goals / anti-goals

**Goals**
- A client gets the story in 30 seconds: problem → how it was found → result → how to reach the Owner.
- The safety facts are visible: what the script does and never does, admin rights, how to check the download.
- The pages look and behave like the rest of the Portfolio (theme toggle, nav, footer, colours).
- Build fails with one clear message if a case is invalid (same rule as the Project catalogue).

**Non-goals (this project)**
- The contact form (next project). Until it exists, the CTA is not rendered.
- Removing `noindex` (done with the contact form). The nav link was first a non-goal too; the Owner
  added it on 2026-12-11 (see Context).
- Translations. Code signing. A site-wide CSP (follow-up: Astro's CSP support must hash the inline theme script).
- Fixing the stale `seo.description` ("frontend developer") in `profile.json`. Note it for the Owner.

**Anti-goals (would count as failure)**
- Any third-party request from `/scripts/` pages (CDN, fonts, analytics, highlighter loaded in the browser).
- A one-line install offer (`irm … | iex`, `curl … | bash`).
- A shown SHA-256 that doesn't match the downloaded file.
- A made-up case or placeholder text in a production build.
- Pages where the code dominates and the story is hard to find. (A Case without a story yet opens on
  "Before you run it", with the full script folded away; the story goes first once written.)

## Design

### Content: `src/content/cases/<slug>/`
- `case.json` + exactly one `.ps1` or `.sh` file (ASCII, LF only).
- `case.json` fields: `title`, `category` (`network` | `printing` | `updates` | `login`), `outcome`
  (one line for the card; optional), `summary` (card text), `story` `{ symptom, trackedDown, result }`
  (optional; all three steps once given. 2026-12-11: the Owner chose to publish the first Case before
  its story, so a Case without `outcome`/`story` shows the card and page with those parts left out),
  `changesSystem` (bool), `needsAdmin` (bool), `platforms` (string[]), `does[]`, `neverDoes[]`,
  `tips[]` (safety-box paragraphs), `order`, `draft` (bool, optional).
- **`draft: true`** cases render in `npm run dev` only and are left out of `npm run build`, with a
  build warning naming each one. `windows-update-reset` started as a draft; it was published before
  its story on 2026-12-11 (see Context).
- Validation rules (all collected, one error thrown): required fields, known category, unique
  slug/order, exactly one script, script file name in lower-case hyphenated words (like the slug),
  ASCII + LF, `changesSystem: true` requires `needsAdmin` and at least one tip, no text containing
  `[To fill in` in a non-draft case.

### Pure modules (no Astro imports, Vitest-tested, next to their `*.test.ts`)
- `src/lib/case-catalogue.ts`: takes raw entries `{ slug, json, scriptName, scriptBytes }`, returns
  sorted, display-ready cases or throws `CaseCatalogueError` (pattern: `src/lib/project-catalogue.ts`).
- `src/lib/script-highlight.ts`: port of `highlightPs` / `highlightSh` from
  `scripts_to_web/tools/build-pages.py` (same token regexes, `t-com|t-str|t-kw|t-var|t-fn` classes,
  HTML-escaped). Exposes `sha256(bytes)` (upper case for `.ps1`, lower for `.sh`), `lineCount`.
  Test: markup with tags stripped and unescaped equals the source, byte for byte (the check
  `build-pages.py` did).
- `src/lib/cases.ts`: the only Astro adapter. Reads the folders at build time through Vite's
  `import.meta.glob` (`?raw`), because the Cloudflare build renders pages where `node:fs` cannot read
  the repo, and passes bytes to the catalogue (pattern: `src/lib/projects.ts`). A Script must be ASCII,
  so the encoded text equals the bytes on disk; a BOM, CR or non-ASCII byte still reaches the
  catalogue's checks (see ADR 0002).

### Pages
- `src/pages/scripts/index.astro`: library home. Intro, case cards, filter chips **only when cases span
  2+ categories**, "N cases" count. Grid: 1 / 2 / 3 columns like the Projects grid.
- `src/pages/scripts/[slug]/index.astro`: case page. Order as approved in the mockup: back link → title +
  tags → 3-step story → "Before you run it" (does / never does / tips) → the script (file name, Copy,
  Download, fingerprint, "How to check your download" `<details>`, "Show the full script (N lines)"
  `<details>`).
- `src/pages/scripts/[slug]/[file].ts`: static endpoint that writes the script bytes to
  `dist/scripts/<slug>/<file>` for the Download link (`download` attribute).
- `src/components/CaseCard.astro`, `src/components/CaseTags.astro` (risk tags carry text, not colour alone).
- No CTA in this project. The contact-form project adds "Have a similar problem?" with its link.

### Shared pieces to change
- `src/layouts/BaseLayout.astro`: add an optional `noindex` prop (emits `<meta name="robots" content="noindex">`).
  All `/scripts/` pages pass it for now.
- `src/components/SiteNav.astro`: works off the home page. Section links become `/#about` etc. when not on `/`.
  The nav starts solid (`data-solid="true"`) when there is no `#about` (the existing guard in
  `src/lib/nav-background.ts` already skips tracking).
- `src/styles/global.css`: add code tokens per theme (`--theme-code-bg`, `-com`, `-str`, `-kw`, `-var`,
  `-fn`) mapped in `@theme inline`, and the `--font-mono` stack. New dark values; light values start from
  the approved mockup palette (`scripts_to_web/mockup/assets/css/theme.css`) and are adjusted to the
  portfolio's light page. Each colour ≥ 4.5:1 on its code background in both themes.
- Client script (in the page's `<script>`, bundled by Astro): filter + copy, ported from
  `scripts_to_web/mockup/assets/js/scripts.js`. `textContent` only, no `innerHTML`. Without JS: all cards
  show, filters hidden, Copy hidden, code selectable.
- `public/_headers`: `/scripts/*` → `X-Content-Type-Options: nosniff` and `X-Robots-Tag: noindex`
  (the header twin of the meta tag; it also covers the Script files). Script files are served as
  `text/plain; charset=utf-8` by an exact-path rule per Script that the `script-headers` integration
  adds at build time (see ADR 0002).
- `GLOSSARY.md`: Portfolio is no longer single-page; Visitor adds "potential client"; new terms **Case**,
  **Case library**, **Script**, **Fingerprint** (with _Avoid_ lists, e.g. "Script", not "snippet").
- `docs/adr/0002-case-library-as-build-time-content.md`: why cases are build-time content, and the
  no-third-party / no-one-line-install rules.

### Left to the builder
- Exact Tailwind classes and spacing (follow `ProjectCard.astro` and `index.astro`).
- The dark-theme code colour values (must pass the contrast check; Owner reviews them in the browser).
- Wording of the library intro, adapted from the mockup's.

## Implementation steps

1. Save this design to `.scratch/case-library/spec.md`. Split it into issues under
   `.scratch/case-library/issues/` (format per `docs/agents/issue-tracker.md`), one per step below.
2. `script-highlight.ts` + tests (TDD): port the highlighters, byte-for-byte check, SHA-256, line count.
   Use the mockup's 4 scripts as test fixtures for the highlighter only (not published).
3. `case-catalogue.ts` + tests (TDD): validation rules and error collection.
4. `cases.ts` adapter. Add `src/content/cases/windows-update-reset/` (copy the `.ps1` verbatim;
   `case.json` from the mockup page's text; `draft: true`).
5. Code tokens in `global.css`; contrast check script (node) for both themes.
6. `BaseLayout` `noindex` prop; `SiteNav` off-home behaviour + tests in `SiteNav.test.ts`.
7. Pages, components, download endpoint, client script.
8. `_headers`, `GLOSSARY.md`, ADR 0002. Update `scripts_to_web/STATUS.md`: embed target is now the
   Astro portfolio; the old myProfile checklist is replaced.
9. One commit per feature, plain-English messages (portfolio convention). No push unless asked.

## Verification
- `npm test`, `npm run check`, `npm run build` all pass. The production build has the library home and
  the `windows-update-reset` page. Setting `draft: true` locally leaves the page out and logs a warning.
- SHA-256 in `dist/scripts/windows-update-reset/index.html` equals `Get-FileHash` of
  `dist/scripts/windows-update-reset/windows-update-reset.ps1` and of the mockup's copy
  (`6ECCDB8D…4292FB`).
- `npm run dev` + Playwright: both themes, 360 / 768 / 1440 widths, no horizontal scroll; no
  non-same-origin requests; filter chips and Copy work; JS off → all cards, no filters; Tab reaches every
  control with visible focus; nav links from `/scripts/` go back to `/#projects`.
- `grep` the built `/scripts/` HTML: no `innerHTML`, no external URLs, `noindex` present, no `[To fill in`.
- Home page unchanged apart from the nav's "Scripts" link: existing tests pass.
