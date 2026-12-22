/**
 * Case catalogue: validates each Case folder and turns it into the display-ready
 * `Case` the Case library pages render. Pure module (no Astro runtime imports);
 * the adapter that reads folders from disk lives elsewhere.
 *
 * Every problem found is collected and thrown as one `CaseCatalogueError`,
 * which fails the build.
 */
import { z } from "astro/zod";
import { describeIssue, httpsUrl, joinNames, problemsMessage, requiredText } from "./catalogue-problems";
import {
  fingerprint,
  highlight,
  languageLabel,
  languageOf,
  lineCount,
  verifyDownload,
  type ScriptLanguage,
} from "./script-highlight";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SCRIPT_NAME_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*\.(ps1|sh)$/;
const PLACEHOLDER = "[To fill in";

/** Every Category, in the order the filter chips show them. */
const CATEGORIES = ["network", "printing", "updates", "login", "diagnostics", "cleanup"] as const;

export type CaseCategory = (typeof CATEGORIES)[number];

export const CATEGORY_LABELS: Record<CaseCategory, string> = {
  network: "Network",
  printing: "Printing",
  updates: "Windows Update",
  login: "Login & accounts",
  diagnostics: "Diagnostics",
  cleanup: "Windows cleanup",
};

/** A Case folder as read from disk: every file except `case.json`. */
export interface CaseFolder {
  slug: string;
  jsonText: string | undefined;
  files: { name: string; bytes: Uint8Array }[];
}

export interface CaseTag {
  label: string;
  warn: boolean;
}

export interface Script {
  fileName: string;
  language: ScriptLanguage;
  html: string;
  lines: number;
  fingerprint: string;
  verifyCommands: string[];
  /** What to compare the commands' result with, e.g. "must match … exactly". */
  verifyHint: string;
  bytes: Uint8Array;
}

/** One step of a Case's story; the result step is highlighted. */
export interface StoryStep {
  heading: string;
  text: string;
  result: boolean;
}

/** The tool a Case's Script opens, when someone else made it (ADR-0002). */
export interface ThirdParty {
  name: string;
  author: string;
  /** Where its source is; https only. */
  url: string;
}

export interface Case {
  slug: string;
  title: string;
  category: CaseCategory;
  categoryLabel: string;
  /** Left out until the Owner writes the story; the card then skips the outcome line. */
  outcome?: string;
  summary: string;
  /** Symptom, how it was tracked down, result. Empty until the Owner writes the story; the Case page then starts at "Before you run it". */
  steps: StoryStep[];
  /** How to use it, step by step. Empty when left out; the Case page then has no such section. */
  howTo: string[];
  /** Set only when the Script opens a tool the Owner did not write; the Case page then credits it. */
  thirdParty?: ThirdParty;
  tags: CaseTag[];
  does: string[];
  neverDoes: string[];
  tips: string[];
  draft: boolean;
  /** Whether search engines may list the Case's page. False for a published Case the Owner wants seen only by way of the site. */
  searchable: boolean;
  script: Script;
}

const requiredFlag = z.boolean({
  error: (issue) => (issue.input === undefined ? "is required" : "must be true or false"),
});

const textList = (min: number) =>
  z.array(requiredText, {
    error: (issue) => (issue.input === undefined ? "is required" : "must be a list of texts"),
  }).min(min, { error: "must have at least one item" });

const caseSchema = z.strictObject(
  {
    title: requiredText,
    outcome: requiredText.optional(),
    summary: requiredText,
    category: z.enum(CATEGORIES, {
      error: (issue) =>
        issue.input === undefined ? "is required" : `must be one of ${CATEGORIES.join(", ")}`,
    }),
    story: z.strictObject(
      { symptom: requiredText, trackedDown: requiredText, result: requiredText },
      { error: (issue) => (issue.code === "invalid_type" ? "must be an object" : undefined) },
    ).optional(),
    howTo: textList(1).optional(),
    thirdParty: z.strictObject(
      { name: requiredText, author: requiredText, url: httpsUrl("https://github.com/owner/project") },
      { error: (issue) => (issue.code === "invalid_type" ? "must be an object" : undefined) },
    ).optional(),
    changesSystem: requiredFlag,
    needsAdmin: requiredFlag,
    platforms: textList(1),
    does: textList(1),
    neverDoes: textList(1),
    tips: textList(0).default([]),
    order: z.int({
      error: (issue) => (issue.input === undefined ? "is required" : "must be a whole number"),
    }),
    draft: requiredFlag.default(false),
    searchable: requiredFlag.default(true),
  },
  { error: (issue) => (issue.code === "invalid_type" ? "must be an object" : undefined) },
);

type CaseEntry = z.infer<typeof caseSchema>;

/** Thrown when one or more Case folders are invalid. Lists every problem found. */
export class CaseCatalogueError extends Error {
  constructor(readonly problems: readonly string[]) {
    super(problemsMessage("Case", problems));
    this.name = "CaseCatalogueError";
  }
}

/**
 * Checks every folder and returns the Cases to display, ordered by `order`.
 * Drafts are validated too, then left out unless `includeDrafts`, with one
 * `warn` naming them. Throws a `CaseCatalogueError` naming each problem if
 * anything is invalid.
 */
export function resolveCases(
  folders: readonly CaseFolder[],
  { includeDrafts, warn = console.warn }: { includeDrafts: boolean; warn?: (message: string) => void },
): Case[] {
  const problems: string[] = [];
  // `script` is undefined only when its folder added a problem, so after the throw below every one is set.
  const parsed: { entry: CaseEntry; folder: CaseFolder; name: string; script: Script | undefined }[] = [];

  for (const folder of folders) {
    const name = `Case "${folder.slug}"`;
    const entry = parseEntry(folder, name, problems);
    const script = checkScript(folder, name, problems);

    if (!SLUG_PATTERN.test(folder.slug)) {
      problems.push(`${name}: slug must be lower-case words joined by hyphens, such as "wifi-reset"`);
    }

    if (entry !== undefined) {
      if (entry.changesSystem && !entry.needsAdmin) {
        problems.push(`${name}: \`needsAdmin\` must be true when \`changesSystem\` is true`);
      }
      if (entry.changesSystem && entry.tips.length === 0) {
        problems.push(`${name}: \`tips\` must have at least one item when \`changesSystem\` is true`);
      }
      if (!entry.draft && allStrings(entry).some((text) => text.includes(PLACEHOLDER))) {
        problems.push(`${name}: still contains "${PLACEHOLDER}" placeholder text; finish it or set \`draft\` to true`);
      }
      parsed.push({ entry, folder, name, script });
    }
  }

  const byOrder = new Map<number, string[]>();
  for (const { entry, name } of parsed) {
    byOrder.set(entry.order, [...(byOrder.get(entry.order) ?? []), name]);
  }
  for (const [order, names] of byOrder) {
    if (names.length > 1) problems.push(`Duplicate \`order\` ${order}: ${joinNames(names)}`);
  }

  if (problems.length > 0) throw new CaseCatalogueError(problems);

  const leftOut = includeDrafts ? [] : parsed.filter(({ entry }) => entry.draft).map(({ name }) => name);
  if (leftOut.length > 0) {
    warn(`Case library: left out ${joinNames(leftOut)}, marked \`draft\` (shown in \`npm run dev\` only)`);
  }

  return parsed
    .filter(({ entry }) => includeDrafts || !entry.draft)
    .sort((a, b) => a.entry.order - b.entry.order)
    .map(({ entry, folder, script }) => toCase(folder.slug, entry, script!));
}

function parseEntry(folder: CaseFolder, name: string, problems: string[]): CaseEntry | undefined {
  if (folder.jsonText === undefined) {
    problems.push(`${name}: \`case.json\` is missing`);
    return undefined;
  }
  let raw: unknown;
  try {
    raw = JSON.parse(folder.jsonText.replace(/^\uFEFF/, ""));
  } catch (error) {
    problems.push(`${name}: \`case.json\` is not valid JSON (${(error as Error).message})`);
    return undefined;
  }
  const result = caseSchema.safeParse(raw);
  if (!result.success) {
    for (const issue of result.error.issues) problems.push(`${name}: ${describeIssue(issue)}`);
    return undefined;
  }
  return result.data;
}

/** Finds the one Script and checks its bytes; highlights only a clean one. */
function checkScript(folder: CaseFolder, name: string, problems: string[]): Script | undefined {
  const scripts = folder.files.filter((file) => languageOf(file.name) !== undefined);
  if (scripts.length !== 1) {
    problems.push(`${name}: must have exactly one .ps1 or .sh Script (found ${scripts.length})`);
    return undefined;
  }
  const { name: fileName, bytes } = scripts[0];
  const language = languageOf(fileName) as ScriptLanguage;

  let clean = true;
  if (!SCRIPT_NAME_PATTERN.test(fileName)) {
    problems.push(
      `${name}: Script "${fileName}" must be lower-case words joined by hyphens, like the slug (e.g. reset-wu.ps1)`,
    );
    clean = false;
  }
  if (bytes.some((byte) => byte > 127)) {
    problems.push(`${name}: Script ${fileName} must be ASCII (a UTF-8 BOM or non-ASCII character was found); save it as UTF-8 without BOM and replace non-ASCII characters`);
    clean = false;
  }
  if (bytes.includes(13)) {
    problems.push(`${name}: Script ${fileName} must use LF line endings, not CRLF (in VS Code: click CRLF in the status bar and choose LF)`);
    clean = false;
  }
  if (!clean) return undefined;

  const verify = verifyDownload(fileName, language);
  return {
    fileName,
    language,
    html: highlight(new TextDecoder().decode(bytes), language),
    lines: lineCount(bytes),
    fingerprint: fingerprint(bytes, language),
    verifyCommands: verify.commands,
    verifyHint: verify.hint,
    bytes,
  };
}

function toCase(slug: string, entry: CaseEntry, script: Script): Case {
  return {
    slug,
    title: entry.title,
    category: entry.category,
    categoryLabel: CATEGORY_LABELS[entry.category],
    outcome: entry.outcome,
    summary: entry.summary,
    steps: entry.story
      ? [
          { heading: "Symptom", text: entry.story.symptom, result: false },
          { heading: "How I tracked it down", text: entry.story.trackedDown, result: false },
          { heading: "Result", text: entry.story.result, result: true },
        ]
      : [],
    howTo: entry.howTo ?? [],
    thirdParty: entry.thirdParty,
    tags: [
      entry.changesSystem
        ? { label: "Changes system", warn: true }
        : { label: "Read-only", warn: false },
      entry.needsAdmin
        ? { label: "Needs admin", warn: true }
        : { label: "No admin needed", warn: false },
      ...entry.platforms.map((label) => ({ label, warn: false })),
      { label: languageLabel(script.language), warn: false },
    ],
    does: entry.does,
    neverDoes: entry.neverDoes,
    tips: entry.tips,
    draft: entry.draft,
    searchable: entry.searchable,
    script,
  };
}

/**
 * The categories to offer as filter chips, in `CATEGORIES` order. Empty unless
 * the Cases span two or more categories: one chip would filter nothing.
 */
export function filterCategories(cases: readonly { category: CaseCategory }[]): CaseCategory[] {
  const present = new Set(cases.map((item) => item.category));
  const categories = CATEGORIES.filter((category) => present.has(category));
  return categories.length >= 2 ? categories : [];
}

function allStrings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(allStrings);
  if (typeof value === "object" && value !== null) return Object.values(value).flatMap(allStrings);
  return [];
}
