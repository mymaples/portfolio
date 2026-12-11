# Case library Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an unlinked, `noindex` troubleshooting Case library at `/scripts/` to the Astro Portfolio, with each Case built from a folder holding `case.json` and one script.

**Architecture:** Pure, Vitest-tested modules in `src/lib/` validate Cases and colour scripts at build time (pattern: `project-catalogue.ts`). A thin adapter (`cases.ts`) reads the folders with `node:fs`. Static Astro pages render the library home, one page per Case and a download endpoint that serves the same bytes the SHA-256 was computed from.

**Tech Stack:** Astro 7 (static), TypeScript 6 strict, Tailwind CSS 4, Zod (`astro/zod`), Vitest 5 + happy-dom + Astro container API, `node:crypto`.

**Spec:** `.scratch/case-library/spec.md`. Source mockup: `D:\Claude\monetize_ideas\scripts_to_web\mockup\` (read-only reference; its `tools/build-pages.py` is the highlighter being ported).

## Global Constraints

- No third-party requests from any `/scripts/` page: no CDN, font service, analytics or browser-side highlighter.
- Never offer a one-line install (`irm … | iex`, `curl … | bash`).
- Scripts are ASCII with LF line endings; exactly one `.ps1` or `.sh` per Case folder.
- SHA-256 is shown upper case for `.ps1`, lower case for `.sh`.
- No `innerHTML`/`eval` in client code; text is written with `textContent`. Without JS: all cards show, filters and Copy are hidden, code stays selectable.
- Every `/scripts/` page renders `<meta name="robots" content="noindex">`. No link to `/scripts/` from the home page or nav.
- Cases with `draft: true` appear in `npm run dev` only, never in `npm run build`.
- A non-draft Case containing `[To fill in` anywhere fails the build.
- Code colours ≥ 4.5:1 against the code background, in both themes.
- Names follow `GLOSSARY.md` (updated in Task 7): **Case**, **Case library**, **Script**, **Fingerprint**.
- One commit per task, plain-English message prefixed `Case library: `, ending with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. No push.
- No CTA / "Contact me" in this project: the contact-form project adds it.

## Review Focus

1. A Script saved by a Windows editor (CRLF or UTF-8 BOM) → build fails naming the file and the reason. Pinned in Task 2.
2. A Script containing `<`, `>`, `&` or `</code>` → shown escaped, and copy/strip gives the file back byte for byte. Pinned in Task 1.
3. Production build with only draft Cases → library home shows an empty-state line, no filter bar, no case links, build passes. Pinned in Tasks 2 and 6.
4. Clipboard unavailable (plain `http://`) or `writeText` rejects → Copy stays hidden, or the status says to select the text by hand. Pinned in Task 5.
5. Visitor with a saved light theme, or switching theme on a Case page → code stays readable and code colours fade with the rest. Pinned in Task 3.

---

### Task 1: Script highlighter

**Files:**
- Create: `src/lib/script-highlight.ts`, `src/lib/script-highlight.test.ts`
- Create fixtures: `src/lib/__fixtures__/scripts/<name>.{ps1,sh}` (copy the 5 mockup scripts byte for byte) and `src/lib/__fixtures__/scripts/<name>.html` (the inner HTML of `<code id="code">…</code>` from each mockup case page, byte for byte).

**Interfaces:**
- Produces:
  - `type ScriptLanguage = "powershell" | "bash"`
  - `languageOf(fileName: string): ScriptLanguage | undefined` (`.ps1` / `.sh`, otherwise `undefined`)
  - `highlight(source: string, language: ScriptLanguage): string` — HTML with `<span class="t-com|t-str|t-kw|t-var|t-fn">`, text escaped like Python `html.escape(quote=False)` (`&`, `<`, `>` only).
  - `fingerprint(bytes: Uint8Array, language: ScriptLanguage): string` — SHA-256 hex, upper for powershell, lower for bash.
  - `lineCount(bytes: Uint8Array): number` — count of `\n` bytes.
  - `stripMarkup(html: string): string` — removes `<span …>`/`</span>`, unescapes `&amp; &lt; &gt;`.

- [ ] **Step 1: Write failing tests**

```ts
describe("Script highlighter", () => {
  it.each(["network-check.ps1", "printer-queue.ps1", "windows-update-report.ps1",
           "windows-update-reset.ps1", "ssh-login-check.sh"])(
    "matches the approved mockup output for %s", (name) => {
      const source = readFixture(name);                      // utf-8 string
      const expected = readFixture(name.replace(/\.\w+$/, ".html"));
      expect(highlight(source, languageOf(name)!)).toBe(expected);
    });
  it("gives back the source byte for byte once markup is stripped", () => { /* each fixture */ });
  it("escapes markup in scripts", () => {
    const src = "Write-Host '</code><b>&'\n";
    const html = highlight(src, "powershell");
    expect(html).not.toContain("<b>");
    expect(html).toContain("&lt;/code&gt;&lt;b&gt;&amp;");
    expect(stripMarkup(html)).toBe(src);
  });
  it("prints the fingerprint upper case for PowerShell and lower case for Bash", () => {
    const bytes = new TextEncoder().encode("abc");
    expect(fingerprint(bytes, "powershell")).toBe("BA7816BF8F01CFEA414140DE5DAE2223B00361A396177A9CB410FF61F20015AD");
    expect(fingerprint(bytes, "bash")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });
  it("matches the mockup fingerprint for windows-update-reset.ps1", () => {
    expect(fingerprint(readFixtureBytes("windows-update-reset.ps1"), "powershell"))
      .toBe("6ECCDB8DE357805105BD8EF8706B988C9E0CAF87EAD1EE7EEF1F4B0ADA4292FB");
  });
  it("counts lines as newline characters", () => {
    expect(lineCount(new TextEncoder().encode("a\nb\n"))).toBe(2);
  });
  it("knows .ps1 and .sh only", () => {
    expect(languageOf("x.ps1")).toBe("powershell");
    expect(languageOf("x.sh")).toBe("bash");
    expect(languageOf("x.py")).toBeUndefined();
  });
});
```

- [ ] **Step 2: Run** `npx vitest run src/lib/script-highlight.test.ts` — Expected: FAIL (module not found).
- [ ] **Step 3: Implement** by porting `PS_KW`, `PS_OPS`, `PS_TOK`, `SH_KW`, `SH_FN`, `SH_TOK` and the two highlight loops from `scripts_to_web/tools/build-pages.py` (lines 34–106) verbatim in meaning. Use one global regex with named groups per language; the matched group's name picks the class exactly as the Python `if/elif` chain does. `fingerprint` uses `node:crypto` `createHash("sha256")`. Header comment: pure module, build time only; add new Bash command names to `SH_FN`.
- [ ] **Step 4: Run** the same command — Expected: PASS (all 5 fixtures identical).
- [ ] **Step 5: Commit** — `Case library: script highlighter ported from the mockup's build tool`

---

### Task 2: Case catalogue

**Files:**
- Create: `src/lib/case-catalogue.ts`, `src/lib/case-catalogue.test.ts`

**Interfaces:**
- Consumes: Task 1 (`languageOf`, `highlight`, `fingerprint`, `lineCount`, `ScriptLanguage`).
- Produces:
  - `interface CaseFolder { slug: string; jsonText: string | undefined; files: { name: string; bytes: Uint8Array }[] }` (every file in the folder except `case.json`)
  - `type CaseCategory = "network" | "printing" | "updates" | "login"`
  - `const CATEGORY_LABELS: Record<CaseCategory, string>` = `{ network: "Network", printing: "Printing", updates: "Windows Update", login: "Login & accounts" }`
  - `interface CaseTag { label: string; warn: boolean }`
  - `interface Case { slug; title; category: CaseCategory; categoryLabel; outcome; summary; story: { symptom; trackedDown; result }; tags: CaseTag[]; does: string[]; neverDoes: string[]; tips: string[]; draft: boolean; script: Script }`
  - `interface Script { fileName: string; language: ScriptLanguage; html: string; lines: number; fingerprint: string; verifyCommands: string[]; bytes: Uint8Array }`
  - `resolveCases(folders: readonly CaseFolder[], options: { includeDrafts: boolean }): Case[]` — sorted by `order`; throws `CaseCatalogueError`.
  - `class CaseCatalogueError extends Error { problems: readonly string[] }` (same message format as `ProjectCatalogueError`).
  - `splitInlineCode(text: string): { code: boolean; text: string }[]` — splits on backtick pairs, for `does`/`neverDoes`/`tips`.

`case.json` schema (`z.strictObject`): `title`, `outcome`, `summary` (required text); `category` (enum above); `story` (strict object, three required texts); `changesSystem`, `needsAdmin` (boolean); `platforms` (1+ texts); `does`, `neverDoes` (1+ texts); `tips` (texts, default `[]`); `order` (int); `draft` (boolean, default `false`). Reuse the `requiredText` / `describeIssue` style from `project-catalogue.ts`.

Derived values:
- `tags`: `changesSystem ? {"Changes system", warn} : {"Read-only"}`, `needsAdmin ? {"Needs admin", warn} : {"No admin needed"}`, then each platform, then `"PowerShell"` or `"Bash"` (none warn).
- `verifyCommands`: powershell → `` [`Get-FileHash .\${file} -Algorithm SHA256`] ``; bash → `` [`sha256sum ${file}`, `shasum -a 256 ${file}`] ``.

Problems (collected, named `Case "<slug>"`): missing `case.json`; invalid JSON; schema issues; slug not `^[a-z0-9]+(?:-[a-z0-9]+)*$`; not exactly one `.ps1`/`.sh` (report the count); Script has a byte `> 127` ("must be ASCII (a UTF-8 BOM or non-ASCII character was found)"); Script has `\r` ("must use LF line endings, not CRLF"); `changesSystem: true` without `needsAdmin: true` or with no `tips`; duplicate `order`; a non-draft Case with `[To fill in` in any text field. Drafts are validated too, then dropped when `includeDrafts` is false.

- [ ] **Step 1: Write failing tests** with a `folder(overrides)` helper building a valid `CaseFolder` (ASCII `.ps1` bytes). Cover:
  - valid folder → one `Case` with the derived `tags`, `verifyCommands`, `fingerprint`, `lines`, `categoryLabel`
  - sorted by `order`
  - CRLF Script → problem containing `windows-update-reset.ps1` and `LF`
  - BOM Script (`EF BB BF` prefix) → problem containing `ASCII`
  - zero and two Scripts → problems naming the count
  - `changesSystem: true, needsAdmin: false` → problem
  - `[To fill in: …]` in `story.result`, non-draft → problem; same with `draft: true` → no problem
  - drafts: `includeDrafts: false` with only draft folders → `[]`; `includeDrafts: true` → the draft
  - two problems in two folders → one error listing both
  - `splitInlineCode("Run `-WhatIf` first")` → `[{code:false,text:"Run "},{code:true,text:"-WhatIf"},{code:false,text:" first"}]`
- [ ] **Step 2: Run** `npx vitest run src/lib/case-catalogue.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** `resolveCases`, `CaseCatalogueError`, `splitInlineCode` in `src/lib/case-catalogue.ts`.
- [ ] **Step 4: Run** the same command — Expected: PASS.
- [ ] **Step 5: Commit** — `Case library: Case catalogue validates folders and fails the build`

---

### Task 3: Code colours

**Files:**
- Modify: `src/styles/global.css` (theme blocks, `@theme inline`, `@property` list, the `transition-property` list)
- Create: `src/styles/code-colours.test.ts`

**Interfaces:**
- Produces Tailwind colours `bg-code`, `text-code-fg`, and CSS vars `--color-code-com|str|kw|var|fn` used by `.t-com` … `.t-fn` rules (Task 6), plus `--font-mono: ui-monospace, 'Cascadia Mono', 'SF Mono', Consolas, Menlo, monospace` in `@theme`.

Theme values are hex literals so the test can read them:

| var | dark | light |
|---|---|---|
| `--theme-code-bg` | `#171717` | `#f5f5f5` |
| `--theme-code-fg` | `#e5e5e5` | `#332a1e` |
| `--theme-code-com` | `#a3a3a3` | `#6d6051` |
| `--theme-code-str` | `#9fd67a` | `#3d6a1f` |
| `--theme-code-kw` | `#f59a6b` | `#9a3b12` |
| `--theme-code-var` | `#c9a6f7` | `#6b3d99` |
| `--theme-code-fn` | `#7fc3f0` | `#1d5a87` |

If a value fails the test, adjust it (keep the hue) until it passes; note the final values in the commit message.

- [ ] **Step 1: Write the failing test**: read `global.css`, extract `--theme-code-*` hex values from the `[data-theme="dark"]` and `[data-theme="light"]` blocks, assert all 7 exist in each, and that each of `fg|com|str|kw|var|fn` has WCAG contrast ≥ 4.5 against that theme's `code-bg` (relative-luminance formula in the test file). Also assert each `--theme-code-*` name appears in an `@property` rule and in the `transition-property` list.
- [ ] **Step 2: Run** `npx vitest run src/styles/code-colours.test.ts` — Expected: FAIL.
- [ ] **Step 3: Add** the variables, `@theme inline` mappings (`--color-code`, `--color-code-fg`, `--color-code-com` …), `@property` registrations and transition entries.
- [ ] **Step 4: Run** the test, then `npm test` — Expected: PASS.
- [ ] **Step 5: Commit** — `Case library: code colours for both themes`

---

### Task 4: Layout and nav work off the home page

**Files:**
- Modify: `src/layouts/BaseLayout.astro`, `src/components/SiteNav.astro`, `src/components/SiteNav.test.ts`
- Create: `src/layouts/BaseLayout.test.ts`

**Interfaces:**
- Produces: `BaseLayout` prop `noindex?: boolean` (default `false`); `SiteNav` prop `home?: boolean` (default `true`).

- [ ] **Step 1: Write failing tests**
  - `BaseLayout`: with `noindex: true` the head has `meta[name="robots"][content="noindex"]`; without it, none.
  - `SiteNav` with `{ home: false }`: links are `/#about`, `/#projects`, `/#interests`; `data-solid` is `"true"`. Existing tests (default props) stay unchanged.
- [ ] **Step 2: Run** `npx vitest run src/layouts src/components/SiteNav.test.ts` — Expected: new tests FAIL.
- [ ] **Step 3: Implement** both props. In `SiteNav`, prefix `"/"` to each `href` and render `data-solid="true"` when `home` is false; the script's existing `if (nav && about)` guard needs no change.
- [ ] **Step 4: Run** `npm test` — Expected: PASS.
- [ ] **Step 5: Commit** — `Case library: noindex option and a nav that works off the home page`

---

### Task 5: Filter and copy behaviour

**Files:**
- Create: `src/lib/case-library-client.ts`, `src/lib/case-library-client.test.ts`

**Interfaces:**
- Produces:
  - `caseCountText(shown: number, filtered: boolean): string` — `"1 case"`, `"3 cases"`; when filtered `"Showing 1 case"`, `"Showing 3 cases"`.
  - `setUpFilters(bar: HTMLElement, cards: HTMLElement[], count: HTMLElement | null): void` — unhides the bar (`hidden` attribute removed), toggles `aria-pressed` on `button[data-filter]`, sets `hidden` on cards whose `data-category` doesn't match (`all` matches every card), updates the count text.
  - `setUpCopy(button: HTMLButtonElement, code: HTMLElement, status: HTMLElement | null, clipboard: Pick<Clipboard, "writeText"> | undefined): void` — does nothing when `clipboard` is `undefined` (button stays `hidden`); otherwise unhides it and on click writes `code.textContent`, then sets status to `"Copied. Paste it into a text editor and read it before you run it."` or, on rejection, `"Couldn’t copy. Open “Show the full script” and select the text instead."`.

- [ ] **Step 1: Write failing tests** (happy-dom `Window`): count text for 1/3 filtered/unfiltered; clicking the `updates` chip hides non-`updates` cards, sets `aria-pressed` correctly and the count; `all` shows everything; `setUpCopy` with `undefined` leaves the button hidden; with a resolving fake writes the code's text and sets the success status; with a rejecting fake sets the fallback status.
- [ ] **Step 2: Run** `npx vitest run src/lib/case-library-client.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** (port of `scripts_to_web/mockup/assets/js/scripts.js`; `textContent` only).
- [ ] **Step 4: Run** — Expected: PASS.
- [ ] **Step 5: Commit** — `Case library: filter and copy behaviour`

---

### Task 6: Pages, components, download and the first Case

**Files:**
- Create: `src/lib/cases.ts` (adapter), `src/content/cases/windows-update-reset/case.json`, `src/content/cases/windows-update-reset/windows-update-reset.ps1` (copied byte for byte from the mockup)
- Create: `src/components/CaseCard.astro`, `src/components/CaseTags.astro`, `src/components/InlineCode.astro`, `src/components/CaseCard.test.ts`
- Create: `src/pages/scripts/index.astro`, `src/pages/scripts/[slug]/index.astro`, `src/pages/scripts/[slug]/[file].ts`
- Modify: `src/styles/global.css` (`.t-*` colour rules only), `public/_headers`

**Interfaces:**
- Consumes: Tasks 1–5.
- Produces: `getCases(): Case[]` in `src/lib/cases.ts` — reads every folder in `path.resolve(process.cwd(), "src/content/cases")` with `node:fs`, builds `CaseFolder`s, calls `resolveCases(folders, { includeDrafts: import.meta.env.DEV })`.

Content: `case.json` for `windows-update-reset` takes its text from the mockup page (`scripts_to_web/mockup/scripts/windows-update-reset/index.html` and its card in `mockup/scripts/index.html`): category `updates`, `changesSystem: true`, `needsAdmin: true`, platforms `["Windows 10 / 11"]`, the 4 "does", 3 "never does", 4 tips (inline code in backticks), story and `outcome` kept as `[To fill in: …]` placeholders, `order: 1`, `draft: true`.

Page structure (copy from the mockup, Tailwind classes in the style of `ProjectCard.astro` and `index.astro`; wrap in `BaseLayout noindex` + `SiteNav home={false}` + `SiteFooter`):
- Home: back link "← Back to portfolio" (`/`), `h1` "Troubleshooting cases", intro paragraph (from the mockup's lead), filter bar rendered with the `hidden` attribute only when Cases span 2+ categories, count (`role="status"`), grid `md:grid-cols-2 lg:grid-cols-3` of `CaseCard`s with `data-category`. With zero Cases: one line, "New cases are on their way." and no grid.
- Case page (`getStaticPaths` from `getCases()`): "← All cases" (`/scripts/`), `h1`, `CaseTags`, `<ol>` of the 3 story steps (Symptom / How I tracked it down / Result), "Before you run it" (What it does / What it never does / tips, via `InlineCode`), "The script": file name, Copy `<button hidden data-copy>`, Download `<a href={fileName} download>`, status `<p role="status" aria-live="polite">`, "SHA-256 fingerprint" + value, `<details>` "How to check your download" with `verifyCommands`, `<details>` "Show the full script (N lines)" with `<pre tabindex="0"><code id="code" set:html={script.html}>`.
- Client `<script>` on each page imports Task 5 and passes `navigator.clipboard && isSecureContext ? navigator.clipboard : undefined`.
- `[file].ts`: `getStaticPaths` → `{ params: { slug, file: script.fileName }, props: { bytes } }`; `GET` returns `new Response(bytes, { headers: { "Content-Type": "text/plain; charset=utf-8" } })`.
- `_headers`: add `/scripts/*` with `X-Content-Type-Options: nosniff`.

- [ ] **Step 1: Write failing `CaseCard.test.ts`** (container API, pattern of `ProjectCard.test.ts`): renders title, outcome, summary, a link to `/scripts/<slug>/`, `data-category`, and warn tags carry their text ("Changes system", "Needs admin").
- [ ] **Step 2: Run** `npx vitest run src/components/CaseCard.test.ts` — Expected: FAIL.
- [ ] **Step 3: Build** the adapter, content, components, pages, endpoint and `_headers` entry.
- [ ] **Step 4: Run** `npm test && npm run build` — Expected: PASS; `dist/scripts/index.html` exists with the empty-state line and no case links (the only Case is a draft).
- [ ] **Step 5: Check a published Case locally**: set `draft: false` and replace the four `[To fill in` placeholders with temporary text, run `npm run build`, then:
  - `Get-FileHash dist/scripts/windows-update-reset/windows-update-reset.ps1` equals the fingerprint in `dist/scripts/windows-update-reset/index.html` and `6ECCDB8DE357805105BD8EF8706B988C9E0CAF87EAD1EE7EEF1F4B0ADA4292FB`.
  - `grep -rn innerHTML dist/scripts` and `grep -rnoE 'https?://[^"'"'"' <>]+' dist/scripts | grep -v 'https://mymaples.com'` both print nothing; `noindex` is in both pages; no `[To fill in`.
  - Then `git checkout -- src/content/cases` to restore the draft.
- [ ] **Step 6: Commit** — `Case library: library home, Case pages and Script downloads`

---

### Task 7: Browser check, docs and issues

**Files:**
- Modify: `GLOSSARY.md`, `D:\Claude\monetize_ideas\scripts_to_web\STATUS.md` (separate folder, not in this repo's git)
- Create: `docs/adr/0002-case-library-as-build-time-content.md`, `.scratch/case-library/issues/01-…07-*.md` (one per task, `Status:` line, checkboxes)

- [ ] **Step 1: Browser check** with `npm run dev` (draft visible in dev) and Playwright: both themes; 360 / 768 / 1440 widths with no horizontal scroll; only same-origin requests; Copy writes the Script and shows the status; both `<details>` open by keyboard; Tab order reaches every control with a visible focus ring; nav links go to `/#projects` etc.; with JavaScript disabled the filter bar and Copy are absent and the code is selectable. Home page `/` unchanged and has no link to `/scripts/`.
- [ ] **Step 2: GLOSSARY.md**: Portfolio is the home page plus the Case library; Visitor adds "a potential client"; add **Case** (a real IT problem the Owner solved, told as symptom → how it was tracked down → result, with its Script; _Avoid_: ticket, example), **Case library** (`/scripts/`; _Avoid_: script library, blog), **Script** (_Avoid_: snippet, tool), **Fingerprint** (the SHA-256 shown for a Script; _Avoid_: checksum, hash in copy).
- [ ] **Step 3: ADR 0002**: Cases are build-time content validated like Projects; the fingerprint and download come from the same bytes; no third-party requests; no one-line installs; drafts never reach production. Consequence: a new Script language means extending `script-highlight.ts` and its tests.
- [ ] **Step 4: Issues 01–07** under `.scratch/case-library/issues/`, each pointing to its task here, marked `Status: done` with a dated comment.
- [ ] **Step 5: STATUS.md** in the mockup project: the embed target is now `D:\Claude\portfolio` (Astro); replace the myProfile checklist with a pointer to `.scratch/case-library/spec.md`; samples stay mockup-only.
- [ ] **Step 6: Run** `npm test && npm run build` — Expected: PASS.
- [ ] **Step 7: Commit** — `Case library: glossary, ADR 0002 and issues`
