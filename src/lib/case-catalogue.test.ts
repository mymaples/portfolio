import { describe, expect, it } from "vitest";
import {
  CaseCatalogueError,
  filterCategories,
  resolveCases,
  type CaseFolder,
} from "./case-catalogue";
import { fingerprint, lineCount } from "./script-highlight";

const encode = (text: string) => new TextEncoder().encode(text);
const SCRIPT_TEXT = "Write-Output 'hi'\nWrite-Output 'bye'\n";

function caseJson(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    title: "Reset Windows Update",
    outcome: "Updates install again",
    summary: "Resets the Windows Update components.",
    category: "updates",
    story: { symptom: "Stuck", trackedDown: "Cache", result: "Fixed" },
    changesSystem: true,
    needsAdmin: true,
    platforms: ["Windows 11"],
    does: ["Stops the `wuauserv` service"],
    neverDoes: ["Deletes your files"],
    tips: ["Run `-WhatIf` first"],
    order: 1,
    ...overrides,
  };
}

function folder(overrides: Partial<CaseFolder> & { json?: Record<string, unknown> } = {}): CaseFolder {
  const { json, ...rest } = overrides;
  return {
    slug: "windows-update-reset",
    jsonText: JSON.stringify(caseJson(json)),
    files: [{ name: "windows-update-reset.ps1", bytes: encode(SCRIPT_TEXT) }],
    ...rest,
  };
}

function problemsOf(folders: CaseFolder[], includeDrafts = false): readonly string[] {
  try {
    resolveCases(folders, { includeDrafts });
  } catch (error) {
    if (error instanceof CaseCatalogueError) return error.problems;
    throw error;
  }
  return [];
}

const TOOL = { name: "Win11Debloat", author: "Raphire", url: "https://github.com/Raphire/Win11Debloat" };

describe("resolveCases", () => {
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

  it.each(["http://github.com/x", "javascript:alert(1)", "github.com/x", "https:github.com/x"])("rejects thirdParty url %s", (url) => {
    expect(problemsOf([folder({ json: { thirdParty: { ...TOOL, url } } })]).join()).toContain(
      "`thirdParty.url` must be a full https URL",
    );
  });

  it("rejects thirdParty without its author", () => {
    expect(problemsOf([folder({ json: { thirdParty: { ...TOOL, author: undefined } } })]).join()).toContain(
      "`thirdParty.author` is required",
    );
  });

  it("lets search engines list a Case unless `searchable` is false", () => {
    const [plain] = resolveCases([folder()], { includeDrafts: false });
    expect(plain.searchable).toBe(true);
    const [kept] = resolveCases([folder({ json: { searchable: false } })], { includeDrafts: false });
    expect(kept.searchable).toBe(false);
    expect(problemsOf([folder({ json: { searchable: "no" } })]).join()).toContain("`searchable` must be true or false");
  });

  it("accepts the Diagnostics category", () => {
    const [found] = resolveCases([folder({ json: { category: "diagnostics" } })], { includeDrafts: false });
    expect(found.category).toBe("diagnostics");
    expect(found.categoryLabel).toBe("Diagnostics");
  });

  it("resolves a valid folder with derived values", () => {
    const [found, ...others] = resolveCases([folder()], { includeDrafts: false });
    expect(others).toEqual([]);
    expect(found.slug).toBe("windows-update-reset");
    expect(found.categoryLabel).toBe("Windows Update");
    expect(found.draft).toBe(false);
    expect(found.tags).toEqual([
      { label: "Changes system", warn: true },
      { label: "Needs admin", warn: true },
      { label: "Windows 11", warn: false },
      { label: "PowerShell", warn: false },
    ]);
    expect(found.script.fileName).toBe("windows-update-reset.ps1");
    expect(found.script.language).toBe("powershell");
    expect(found.script.verifyCommands).toEqual([
      "Get-FileHash .\\windows-update-reset.ps1 -Algorithm SHA256",
    ]);
    expect(found.script.verifyHint).toBe("The result must match the fingerprint above exactly.");
    expect(found.steps).toEqual([
      { heading: "Symptom", text: "Stuck", result: false },
      { heading: "How I tracked it down", text: "Cache", result: false },
      { heading: "Result", text: "Fixed", result: true },
    ]);
    const bytes = encode(SCRIPT_TEXT);
    expect(found.script.fingerprint).toBe(fingerprint(bytes, "powershell"));
    expect(found.script.lines).toBe(lineCount(bytes));
    expect(found.script.html).toContain("Write-Output");
  });

  it("derives read-only tags and bash verify commands", () => {
    const [found] = resolveCases(
      [
        folder({
          json: { changesSystem: false, needsAdmin: false, tips: undefined },
          files: [{ name: "x.sh", bytes: encode("echo hi\n") }],
        }),
      ],
      { includeDrafts: false },
    );
    expect(found.tags.map((t) => [t.label, t.warn])).toEqual([
      ["Read-only", false],
      ["No admin needed", false],
      ["Windows 11", false],
      ["Bash", false],
    ]);
    expect(found.script.verifyCommands).toEqual(["sha256sum x.sh", "shasum -a 256 x.sh"]);
    expect(found.script.verifyHint).toContain("upper or lower case doesn’t matter");
    expect(found.tips).toEqual([]);
  });

  it("sorts by order", () => {
    const cases = resolveCases(
      [
        folder({ slug: "b-case", json: { order: 2 } }),
        folder({ slug: "a-case", json: { order: 1 } }),
      ],
      { includeDrafts: false },
    );
    expect(cases.map((c) => c.slug)).toEqual(["a-case", "b-case"]);
  });

  it("rejects a CRLF Script", () => {
    const problems = problemsOf([
      folder({ files: [{ name: "windows-update-reset.ps1", bytes: encode("a\r\nb\r\n") }] }),
    ]);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain("windows-update-reset.ps1");
    expect(problems[0]).toContain("LF");
  });

  it("rejects a Script with a BOM", () => {
    const bytes = new Uint8Array([0xef, 0xbb, 0xbf, ...encode("a\n")]);
    const problems = problemsOf([folder({ files: [{ name: "windows-update-reset.ps1", bytes }] })]);
    expect(problems.some((p) => p.includes("ASCII"))).toBe(true);
  });

  it("rejects a Script file name that is not lower-case words joined by hyphens", () => {
    const problems = problemsOf([
      folder({ files: [{ name: "Reset WU.ps1", bytes: encode(SCRIPT_TEXT) }] }),
    ]);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('Script "Reset WU.ps1" must be lower-case words joined by hyphens');
  });

  it("words an unknown field inside story with its location", () => {
    const problems = problemsOf([
      folder({ json: { story: { symptom: "a", trackedDown: "b", result: "c", foo: 1 } } }),
    ]);
    expect(problems).toEqual(['Case "windows-update-reset": `story` has unknown field `foo`']);
  });

  it("accepts a case.json saved with a UTF-8 BOM", () => {
    const [found] = resolveCases(
      [folder({ jsonText: "\uFEFF" + JSON.stringify(caseJson()) })],
      { includeDrafts: false },
    );
    expect(found.slug).toBe("windows-update-reset");
  });

  it("tells the Owner how to fix CRLF and non-ASCII Scripts", () => {
    const crlf = problemsOf([folder({ files: [{ name: "windows-update-reset.ps1", bytes: encode("a\r\n") }] })]);
    expect(crlf.join()).toContain("click CRLF in the status bar");
    const bom = problemsOf([
      folder({ files: [{ name: "windows-update-reset.ps1", bytes: new Uint8Array([0xef, 0xbb, 0xbf, 97, 10]) }] }),
    ]);
    expect(bom.join()).toContain("UTF-8 without BOM");
  });

  it("rejects zero and two Scripts, naming the count", () => {
    const none = problemsOf([folder({ files: [{ name: "notes.txt", bytes: encode("x") }] })]);
    expect(none.join()).toContain("found 0");
    const two = problemsOf([
      folder({
        files: [
          { name: "a.ps1", bytes: encode("a\n") },
          { name: "b.sh", bytes: encode("b\n") },
        ],
      }),
    ]);
    expect(two.join()).toContain("found 2");
  });

  it("rejects changesSystem without admin, or without tips", () => {
    expect(problemsOf([folder({ json: { changesSystem: true, needsAdmin: false } })]).join()).toContain(
      "needsAdmin",
    );
    expect(problemsOf([folder({ json: { tips: [] } })]).join()).toContain("tips");
  });

  it("fails a non-draft Case with a [To fill in placeholder, but not a draft", () => {
    const story = { symptom: "s", trackedDown: "t", result: "[To fill in: the result]" };
    const problems = problemsOf([folder({ json: { story } })]);
    expect(problems.join()).toContain("To fill in");
    expect(problemsOf([folder({ json: { story, draft: true } })], true)).toEqual([]);
  });

  it("publishes a Case without its outcome and story, so the story can come later", () => {
    const json = caseJson();
    delete json.outcome;
    delete json.story;
    const [found] = resolveCases([folder({ jsonText: JSON.stringify(json) })], { includeDrafts: false });

    expect(found.outcome).toBeUndefined();
    expect(found.steps).toEqual([]);
  });

  it("still needs all three story steps once a story is given", () => {
    expect(problemsOf([folder({ json: { story: { symptom: "s" } } })]).join()).toContain("trackedDown");
  });

  it("reports missing case.json, invalid JSON, schema issues and bad slugs", () => {
    expect(problemsOf([folder({ jsonText: undefined })]).join()).toContain("case.json");
    expect(problemsOf([folder({ jsonText: "{" })]).join()).toContain("not valid JSON");
    expect(problemsOf([folder({ json: { title: "" } })]).join()).toContain("`title`");
    expect(problemsOf([folder({ slug: "Bad_Slug" })]).join()).toContain("slug");
  });

  it("reports duplicate order", () => {
    const problems = problemsOf([folder({ slug: "a-case" }), folder({ slug: "b-case" })]);
    expect(problems.join()).toContain("Duplicate `order`");
  });

  it("checks duplicate order even when a folder has another problem", () => {
    const problems = problemsOf([
      folder({
        slug: "a-case",
        files: [{ name: "a-case.ps1", bytes: encode("a\r\nb\r\n") }],
      }),
      folder({ slug: "b-case" }),
    ]);
    expect(problems.some((p) => p.includes("LF"))).toBe(true);
    expect(problems.some((p) => p.includes("Duplicate `order`"))).toBe(true);
  });

  it("leaves drafts out unless includeDrafts, with a warning naming them", () => {
    const warnings: string[] = [];
    const warn = (message: string) => warnings.push(message);
    const draft = folder({ json: { draft: true } });

    expect(resolveCases([draft], { includeDrafts: false, warn })).toEqual([]);
    expect(warnings).toEqual([
      'Case library: left out Case "windows-update-reset", marked `draft` (shown in `npm run dev` only)',
    ]);

    warnings.length = 0;
    expect(resolveCases([draft], { includeDrafts: true, warn }).map((c) => c.slug)).toEqual([
      "windows-update-reset",
    ]);
    expect(warnings).toEqual([]);
  });

  it("lists problems from two folders in one error", () => {
    const folders = [
      folder({ slug: "a-case", json: { order: 1, title: "" } }),
      folder({ slug: "b-case", json: { order: 2 }, files: [] }),
    ];
    const problems = problemsOf(folders);
    expect(problems).toHaveLength(2);
    expect(problems[0]).toContain('Case "a-case"');
    expect(problems[1]).toContain('Case "b-case"');
    try {
      resolveCases(folders, { includeDrafts: false });
    } catch (error) {
      expect((error as Error).message).toContain("has 2 problems");
    }
  });
});

describe("filterCategories", () => {
  it("is empty with no Cases or one category", () => {
    expect(filterCategories([])).toEqual([]);
    expect(filterCategories([{ category: "network" }, { category: "network" }])).toEqual([]);
  });

  it("lists present categories in catalogue order when there are two or more", () => {
    expect(
      filterCategories([{ category: "login" }, { category: "network" }, { category: "login" }]),
    ).toEqual(["network", "login"]);
  });

  it("offers Diagnostics after Windows Update", () => {
    expect(filterCategories([{ category: "diagnostics" }, { category: "updates" }])).toEqual([
      "updates",
      "diagnostics",
    ]);
  });
});
