# Win11Debloat Case Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A draft Case at `/scripts/win11debloat/` that gives Visitors the Win11Debloat command, five steps and the risks.

**Architecture:** Two optional `case.json` fields, `howTo` and `thirdParty`, pass through the Case catalogue to the Case page, which draws them only when set. The Case itself is content only.

**Tech Stack:** Astro 7, Tailwind 4, zod (`astro/zod`), vitest with Astro's container API and happy-dom.

**Spec:** `docs/superpowers/specs/2026-12-22-win11debloat-case-design.md`

## Global Constraints

- The command, byte for byte: `& ([scriptblock]::Create((irm "https://debloat.raphi.re/")))`
- Site text is in English. Case text supports backtick code only: button names go in “curly quotes”.
- A Script is ASCII with LF line endings and no BOM.
- `draft: true` stays until the Owner has checked the tool in a virtual machine or on a spare PC. Never run Win11Debloat on this PC.
- Case pages without the new fields must not change, except that a Script of 10 lines or fewer starts open.
- Work on branch `case/win11debloat`. No merge or push until the Owner says so.

## Review Focus

- A `thirdParty.url` of `http://` or `javascript:`: the build fails and names the field (Task 1).
- Placeholder text left in `howTo` of a non-draft Case: the build fails, as for other fields (Task 1).
- A Case with neither field: no empty heading, stray divider or Fingerprint note (Task 2).
- A `thirdParty` Case with no tips: the credit still shows (Task 2).
- A phone 360px wide: long names, the Fingerprint and the command never make the page scroll sideways (Task 4).

---

### Task 1: Catalogue fields and the Category

**Files:**
- Modify: `src/lib/case-catalogue.ts`, `src/lib/catalogue-problems.ts`, `src/lib/info-catalogue.ts:20-36`
- Test: `src/lib/case-catalogue.test.ts`

**Interfaces:**
- Produces: `httpsUrl(example: string)` in `catalogue-problems.ts`, the zod schema now called `articleUrl` in `info-catalogue.ts`, moved with `DOMAIN` and its comment; `info-catalogue.ts` calls `httpsUrl("https://example.com/article")`, so its messages stay the same.
- Produces: `export interface ThirdParty { name: string; author: string; url: string }`; on `Case`: `howTo: string[]` (empty when left out) and `thirdParty?: ThirdParty`.
- Produces: Category `cleanup`, labelled `Windows cleanup`, last in `CATEGORIES`.

- [ ] **Step 1: Write the failing tests** in `describe("resolveCases")`:

```ts
const TOOL = { name: "Win11Debloat", author: "Raphire", url: "https://github.com/Raphire/Win11Debloat" };

it("accepts the Windows cleanup category", () => {
  const [found] = resolveCases([folder({ json: { category: "cleanup" } })], { includeDrafts: false });
  expect(found.categoryLabel).toBe("Windows cleanup");
});

it("passes on howTo and thirdParty, and lets both be left out", () => {
  const [found] = resolveCases([folder({ json: { howTo: ["Open it"], thirdParty: TOOL } })], { includeDrafts: false });
  expect(found.howTo).toEqual(["Open it"]);
  expect(found.thirdParty).toEqual(TOOL);
  const [plain] = resolveCases([folder()], { includeDrafts: false });
  expect(plain.howTo).toEqual([]);
  expect(plain.thirdParty).toBeUndefined();
});

it("rejects an empty howTo and one with placeholder text", () => {
  expect(problemsOf([folder({ json: { howTo: [] } })]).join()).toContain("`howTo` must have at least one item");
  expect(problemsOf([folder({ json: { howTo: ["[To fill in: step]"] } })]).join()).toContain("To fill in");
});

it.each(["http://github.com/x", "javascript:alert(1)", "github.com/x"])("rejects thirdParty url %s", (url) => {
  expect(problemsOf([folder({ json: { thirdParty: { ...TOOL, url } } })]).join()).toContain(
    "`thirdParty.url` must be a full https URL",
  );
});

it("rejects thirdParty without its author", () => {
  expect(problemsOf([folder({ json: { thirdParty: { ...TOOL, author: undefined } } })]).join()).toContain(
    "`thirdParty.author` is required",
  );
});
```

- [ ] **Step 2: Run them.** `npx vitest run src/lib/case-catalogue.test.ts`. Expected: the new tests fail, the old ones pass.
- [ ] **Step 3: Implement.** `howTo: textList(1).optional()`, turned into `[]` in `toCase`. `thirdParty` is an optional `z.strictObject` with the same "must be an object" error as `story`.
- [ ] **Step 4: Run** `npx vitest run src/lib`. Expected: all pass, `info-catalogue.test.ts` unchanged.
- [ ] **Step 5: Commit** "Case catalogue: howTo steps, thirdParty credit, Windows cleanup category".

### Task 2: The Case page

**Files:**
- Modify: `src/pages/scripts/[slug]/index.astro`, `src/components/CaseCard.test.ts` (add `howTo: []` to `sample`)
- Test: create `src/pages/scripts/[slug]/_index.test.ts`

**Interfaces:**
- Consumes: `Case.howTo`, `Case.thirdParty` from Task 1.

- [ ] **Step 1: Write the failing tests.** Render the page with the container as in `src/pages/_404.test.ts`, passing `props: { item }`. `item` comes from `resolveCases` on a small in-test folder, so its Script facts are real. Tests and assertions:
  - "draws the steps before the safety notes": with `howTo: ["Open `x`", "Restart"]`, the `h2` texts are `["How to use it", "Before you run it", "The script"]`, the `ol` under `#how-to-use` has 2 `li`, and the first holds a `code` with text `x`.
  - "credits a third-party tool, even with no tips": with `thirdParty: TOOL`, `tips: []`, `changesSystem: false`, `main` contains "Win11Debloat is made by Raphire. I did not write it.", a link "See the project" with `href` `TOOL.url`, and "This checks this file only, not the version of Win11Debloat it downloads."
  - "leaves both out when they are not set": the `h2` texts are `["Before you run it", "The script"]`, and `main` contains neither "I did not write it" nor "This checks this file only".
  - "opens a Script of 10 lines, not one of 11": the `details` around `#code` has `open` for 10 lines and not for 11.
- [ ] **Step 2: Run them.** `npx vitest run src/pages/scripts`. Expected: FAIL, except "leaves both out".
- [ ] **Step 3: Implement**, with the markup and classes of preview A:
  - "How to use it" (`id="how-to-use"`) goes after the story and before "Before you run it": one `glass-panel` holding an `ol`, each step with the story's numbered circle and `InlineCode`.
  - "Before you run it" takes `mt-16` when a story or `howTo` comes first, else `mt-10`. "How to use it" takes `mt-16` after a story, else `mt-10`.
  - The credit is the first paragraph of the tips block, which shows when there are tips or a `thirdParty`. Its link is underlined, like links on the Contact page.
  - The Fingerprint note is a muted `text-sm` line under the Fingerprint.
- [ ] **Step 4: Run** `npx vitest run`. Expected: all pass.
- [ ] **Step 5: Commit** "Case page: steps, third-party credit, short Scripts start open".

### Task 3: The Case and the docs

**Files:**
- Create: `src/content/cases/win11debloat/case.json`, `src/content/cases/win11debloat/win11debloat.ps1`
- Modify: `docs/adr/0002-case-library-as-build-time-content.md`, `GLOSSARY.md`

- [ ] **Step 1: Write `win11debloat.ps1`:**

```powershell
# Opens Win11Debloat, a free tool by Raphire (MIT licence).
# CHANGES THE SYSTEM once you select "Apply Changes" in its window.
# Downloads the newest version from GitHub and asks for administrator rights.
# Source: https://github.com/Raphire/Win11Debloat

& ([scriptblock]::Create((irm "https://debloat.raphi.re/")))
```

- [ ] **Step 2: Write `case.json`:**

```json
{
  "title": "Remove Windows 11 bloatware with Win11Debloat",
  "category": "cleanup",
  "summary": "Removes preinstalled apps, ads and tracking with one free, open-source tool. You choose what goes.",
  "changesSystem": true,
  "needsAdmin": true,
  "platforms": ["Windows 10 / 11"],
  "howTo": [
    "Save your work and back up important files.",
    "Open PowerShell. Read the short script under “The script” below, then paste it and press Enter.",
    "Accept the administrator prompt. The Win11Debloat window opens. Leave PowerShell open until you finish.",
    "Choose “Custom Mode”. Tick the apps you want to remove, then pick your settings.",
    "Keep both backup options ticked, select “Apply Changes”, then restart the PC."
  ],
  "thirdParty": {
    "name": "Win11Debloat",
    "author": "Raphire",
    "url": "https://github.com/Raphire/Win11Debloat"
  },
  "does": [
    "Removes the preinstalled apps you select",
    "Turns off the telemetry, ads and suggestions you select",
    "Can turn off Copilot and Recall",
    "Offers a registry backup and a restore point before it changes anything"
  ],
  "neverDoes": [
    "Change anything before you select “Apply Changes”",
    "Stay installed: it deletes its program files when you close it, and keeps only logs, backups and saved settings",
    "Bring removed apps back when you restore a backup"
  ],
  "tips": [
    "“Default Mode” ticks a long list of apps for you, including some that many people use, such as Quick Assist, Sticky Notes, Microsoft Teams, Clipchamp and Spotify. Check that list before you apply it.",
    "The command goes through the author’s site, `debloat.raphi.re`, which sends you to the newest version on GitHub each time, so the code can change after this page was written. It runs as administrator: run it only if you trust the project.",
    "To undo settings, run the command again and choose “Restore backup” in the menu at the top right. This does not bring apps back, but you can reinstall almost all of them from the Microsoft Store.",
    "On a work or school PC, ask your IT team first."
  ],
  "order": 5,
  "draft": true
}
```

- [ ] **Step 3: Update the docs.** ADR-0002: add the spec's exception under the "never offer a one-line install" rule, dated 2026-12-22, and adjust the title and last consequence to match. `GLOSSARY.md`: a Case may instead present a third-party tool the Owner recommends, crediting its author; Category gains Diagnostics (missing today) and Windows cleanup; a Script may hold a third-party project's own command.
- [ ] **Step 4: Run** `npm run build`. Expected: exit 0, 0 errors, a warning that `Case "win11debloat"` was left out as `draft`, and no `dist/scripts/win11debloat/`.
- [ ] **Step 5: Commit** "Case library: Win11Debloat, as a draft".

### Task 4: Review and browser check

- [ ] **Step 1:** Run `/code-review medium` on the diff from `case/diagnostics-scripts`. Fix real findings and rerun the build.
- [ ] **Step 2:** On the dev server, with Playwright, open `/scripts/win11debloat/` at 1100px and 360px in both themes. Expected: matches preview A; `document.documentElement.scrollWidth` equals the viewport width; Copy puts the exact Script text on the clipboard; the download's SHA-256 equals the Fingerprint shown.
- [ ] **Step 3:** Open `/scripts/`: the new card and the "Windows cleanup" chip show, and the chip filters. Open `/scripts/windows-update-reset/` and `/scripts/hardware-check/`: no steps, credit or note, and the Script starts closed.
- [ ] **Step 4:** Append entry 05 to `.scratch/case-library/requests.md`, in the format of 02 to 04: status `已生成`, branch, commits, and the virtual-machine check still to do. The file is untracked: leave it uncommitted.
- [ ] **Step 5:** Give the Owner the results and the checklist from the spec's "Before it goes live".
