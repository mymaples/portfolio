/**
 * Case catalogue: validates each Case folder and turns it into the display-ready
 * `Case` the Case library pages render. Pure module (no Astro runtime imports);
 * the adapter that reads folders from disk lives elsewhere.
 *
 * Every problem found is collected and thrown as one `CaseCatalogueError`,
 * which fails the build.
 */
import { z } from "astro/zod";
import {
  fingerprint,
  highlight,
  languageOf,
  lineCount,
  type ScriptLanguage,
} from "./script-highlight";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PLACEHOLDER = "[To fill in";

export type CaseCategory = "network" | "printing" | "updates" | "login";

export const CATEGORY_LABELS: Record<CaseCategory, string> = {
  network: "Network",
  printing: "Printing",
  updates: "Windows Update",
  login: "Login & accounts",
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
  bytes: Uint8Array;
}

export interface Case {
  slug: string;
  title: string;
  category: CaseCategory;
  categoryLabel: string;
  outcome: string;
  summary: string;
  story: { symptom: string; trackedDown: string; result: string };
  tags: CaseTag[];
  does: string[];
  neverDoes: string[];
  tips: string[];
  draft: boolean;
  script: Script;
}

const requiredText = z
  .string({ error: (issue) => (issue.input === undefined ? "is required" : "must be text") })
  .trim()
  .min(1, "must not be empty");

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
    outcome: requiredText,
    summary: requiredText,
    category: z.enum(["network", "printing", "updates", "login"], {
      error: (issue) =>
        issue.input === undefined
          ? "is required"
          : "must be one of network, printing, updates, login",
    }),
    story: z.strictObject(
      { symptom: requiredText, trackedDown: requiredText, result: requiredText },
      { error: (issue) => (issue.code === "invalid_type" ? "must be an object" : undefined) },
    ),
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
  },
  { error: (issue) => (issue.code === "invalid_type" ? "must be an object" : undefined) },
);

type CaseEntry = z.infer<typeof caseSchema>;

/** Thrown when one or more Case folders are invalid. Lists every problem found. */
export class CaseCatalogueError extends Error {
  constructor(readonly problems: readonly string[]) {
    super(
      `The Case catalogue has ${problems.length} problem${problems.length === 1 ? "" : "s"}:\n` +
        problems.map((problem) => `  - ${problem}`).join("\n"),
    );
    this.name = "CaseCatalogueError";
  }
}

/**
 * Checks every folder and returns the Cases to display, ordered by `order`.
 * Drafts are validated too, then dropped unless `includeDrafts`. Throws a
 * `CaseCatalogueError` naming each problem if anything is invalid.
 */
export function resolveCases(
  folders: readonly CaseFolder[],
  { includeDrafts }: { includeDrafts: boolean },
): Case[] {
  const problems: string[] = [];
  const valid: { entry: CaseEntry; folder: CaseFolder; name: string; script: Script | undefined }[] = [];

  for (const folder of folders) {
    const name = `Case "${folder.slug}"`;
    const before = problems.length;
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
      if (problems.length === before) valid.push({ entry, folder, name, script });
    }
  }

  const byOrder = new Map<number, string[]>();
  for (const { entry, name } of valid) {
    byOrder.set(entry.order, [...(byOrder.get(entry.order) ?? []), name]);
  }
  for (const [order, names] of byOrder) {
    if (names.length > 1) problems.push(`Duplicate \`order\` ${order}: ${joinNames(names)}`);
  }

  if (problems.length > 0) throw new CaseCatalogueError(problems);

  return valid
    .filter(({ entry }) => includeDrafts || !entry.draft)
    .sort((a, b) => a.entry.order - b.entry.order)
    .map(({ entry, folder, script }) => toCase(folder.slug, entry, script as Script));
}

function parseEntry(folder: CaseFolder, name: string, problems: string[]): CaseEntry | undefined {
  if (folder.jsonText === undefined) {
    problems.push(`${name}: \`case.json\` is missing`);
    return undefined;
  }
  let raw: unknown;
  try {
    raw = JSON.parse(folder.jsonText);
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
  if (bytes.some((byte) => byte > 127)) {
    problems.push(`${name}: Script ${fileName} must be ASCII (a UTF-8 BOM or non-ASCII character was found)`);
    clean = false;
  }
  if (bytes.includes(13)) {
    problems.push(`${name}: Script ${fileName} must use LF line endings, not CRLF`);
    clean = false;
  }
  if (!clean) return undefined;

  return {
    fileName,
    language,
    html: highlight(new TextDecoder().decode(bytes), language),
    lines: lineCount(bytes),
    fingerprint: fingerprint(bytes, language),
    verifyCommands:
      language === "powershell"
        ? [`Get-FileHash .\\${fileName} -Algorithm SHA256`]
        : [`sha256sum ${fileName}`, `shasum -a 256 ${fileName}`],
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
    story: entry.story,
    tags: [
      entry.changesSystem
        ? { label: "Changes system", warn: true }
        : { label: "Read-only", warn: false },
      entry.needsAdmin
        ? { label: "Needs admin", warn: true }
        : { label: "No admin needed", warn: false },
      ...entry.platforms.map((label) => ({ label, warn: false })),
      { label: script.language === "powershell" ? "PowerShell" : "Bash", warn: false },
    ],
    does: entry.does,
    neverDoes: entry.neverDoes,
    tips: entry.tips,
    draft: entry.draft,
    script,
  };
}

/** Splits text on backtick pairs so `code` spans can be rendered as code. */
export function splitInlineCode(text: string): { code: boolean; text: string }[] {
  return text
    .split("`")
    .map((part, index) => ({ code: index % 2 === 1, text: part }))
    .filter((part) => part.text !== "");
}

function allStrings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(allStrings);
  if (typeof value === "object" && value !== null) return Object.values(value).flatMap(allStrings);
  return [];
}

function describeIssue(issue: z.core.$ZodIssue): string {
  if (issue.code === "unrecognized_keys") {
    return `unknown field${issue.keys.length === 1 ? "" : "s"} ${issue.keys.map((k) => `\`${k}\``).join(", ")}`;
  }
  if (issue.path.length === 0) return issue.message;

  const [field, ...rest] = issue.path;
  const item = rest.length > 0 && typeof rest[0] === "number" ? ` item ${rest[0] + 1}` : "";
  const nested = rest.length > 0 && typeof rest[0] === "string" ? `.${rest[0]}` : "";
  return `\`${String(field)}${nested}\`${item} ${issue.message}`;
}

function joinNames(names: string[]): string {
  return names.length <= 2
    ? names.join(" and ")
    : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}
