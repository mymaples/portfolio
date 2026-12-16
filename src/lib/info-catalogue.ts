/**
 * Info catalogue: owns the Article data schema and turns raw entries from
 * `src/data/info.json` into the shape the Info page renders. Components
 * depend only on `Article`, never on `ArticleEntry`.
 *
 * Every check lives here: the schema (https links only, real dates, short
 * notes, no unknown fields) and duplicate `id`s or links. All problems are
 * collected and thrown as one `InfoCatalogueError`, which fails the build.
 *
 * Pure module: no Astro runtime imports, so it is unit-testable in Vitest.
 * The Astro adapter lives in `./info.ts`.
 */
import { z } from "astro/zod";
import { describeIssue, findDuplicates, joinNames, problemsMessage, requiredText } from "./catalogue-problems";

const MAX_NOTE_LENGTH = 160;
const MAX_STEPS = 8;
const MAX_STEP_LENGTH = 240;
const MAX_COMMAND_LINES = 20;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * A domain name with a dot, as the URL parser hands it over: Chinese names
 * arrive in punycode, so the last label may be letters (com, cn) or `xn--…`
 * (中国 → xn--fiqs8s). Zod's own domain pattern rejects the latter.
 */
const DOMAIN = /^(?:(?!-)[a-z0-9-]{1,63}(?<!-)\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})$/i;

const articleUrl = z.url({
  protocol: /^https$/,
  hostname: DOMAIN,
  error: (issue) =>
    issue.input === undefined
      ? "is required"
      : `must be a full https URL, such as https://example.com/article (got ${JSON.stringify(issue.input)})`,
});

const sharedOnDate = requiredText.refine(isRealDate, {
  error: (issue) => `must be a real date written YYYY-MM-DD (got ${JSON.stringify(issue.input)})`,
});

/**
 * One step of a Solution: plain English (backtick pairs mark inline code) and,
 * optionally, a command the Visitor can copy. The command keeps its exact
 * text, indentation included, except blank lines before and after it: a
 * copied command that ends in a line break runs as soon as it is pasted.
 */
const solutionStep = z.strictObject({
  text: requiredText.max(MAX_STEP_LENGTH, {
    error: (issue) => `must be at most ${MAX_STEP_LENGTH} characters (got ${String(issue.input).length})`,
  }),
  command: z
    .string({ error: "must be text" })
    .transform((command) => command.replace(/^(?:[ \t]*\r?\n)+/, "").replace(/(?:\r?\n[ \t]*)+$/, ""))
    .refine((command) => command.trim() !== "", { error: "must not be empty" })
    .refine((command) => lineCount(command) <= MAX_COMMAND_LINES, {
      error: (issue) => `must be at most ${MAX_COMMAND_LINES} lines (got ${lineCount(String(issue.input))})`,
    })
    .optional(),
});

const solution = z
  .array(solutionStep, { error: "must be a list of steps" })
  .min(1, { error: (issue) => `must have 1 to ${MAX_STEPS} steps (got ${(issue.input as unknown[]).length})` })
  .max(MAX_STEPS, { error: (issue) => `must have 1 to ${MAX_STEPS} steps (got ${(issue.input as unknown[]).length})` });

export const articleEntrySchema = z.strictObject(
  {
    id: requiredText,
    title: requiredText,
    url: articleUrl,
    source: requiredText,
    sharedOn: sharedOnDate,
    note: requiredText
      .max(MAX_NOTE_LENGTH, {
        error: (issue) =>
          `must be at most ${MAX_NOTE_LENGTH} characters (got ${String(issue.input).length})`,
      })
      .optional(),
    solution: solution.optional(),
  },
  { error: (issue) => (issue.code === "invalid_type" ? "must be an object" : undefined) },
);

export type ArticleEntry = z.infer<typeof articleEntrySchema>;

/** An Article ready to display on the Info page. */
export interface Article {
  id: string;
  /** In the Article's own language; often Chinese. */
  title: string;
  /** `"zh"` when the title contains Chinese text; otherwise the page's language applies. */
  titleLang?: "zh";
  url: string;
  source: string;
  sourceLang?: "zh";
  /** `YYYY-MM-DD`, for `<time datetime>`. */
  sharedOn: string;
  /** e.g. "12 Dec 2026". */
  sharedOnLabel: string;
  note?: string;
  /** The Owner's fix, in order. Absent when the Article has none. */
  solution?: SolutionStep[];
}

/** One step of a Solution, as written in `src/data/info.json`. */
export interface SolutionStep {
  /** Plain English; backtick pairs mark inline code. */
  text: string;
  /** Copied exactly; may span lines. */
  command?: string;
}

/** Thrown when one or more Article entries are invalid. Lists every problem found. */
export class InfoCatalogueError extends Error {
  constructor(readonly problems: readonly string[]) {
    super(problemsMessage("Info", problems));
    this.name = "InfoCatalogueError";
  }
}

/**
 * Checks every raw entry and returns the Articles to display, newest first.
 * On the same day, the entry further down the file (added later) comes first.
 * Throws an `InfoCatalogueError` naming each offending entry if anything is invalid.
 */
export function resolveArticles(entries: readonly unknown[]): Article[] {
  const problems: string[] = [];
  const valid: { entry: ArticleEntry; position: number }[] = [];

  entries.forEach((raw, index) => {
    const position = index + 1;
    const result = articleEntrySchema.safeParse(raw);
    if (!result.success) {
      const name = describeEntry(raw, position);
      for (const issue of result.error.issues) problems.push(`${name}: ${describeIssue(issue)}`);
      return;
    }
    valid.push({ entry: result.data, position });
  });

  problems.push(
    ...findDuplicates(valid, ({ entry }) => entry.id, (id, clashing) =>
      `Duplicate \`id\` ${JSON.stringify(id)} in entries ${joinNames(clashing.map((c) => `#${c.position}`))}`,
    ),
    ...findDuplicates(valid, ({ entry }) => entry.url, (url, clashing) =>
      `Duplicate \`url\` ${JSON.stringify(url)} in entries ${joinNames(clashing.map((c) => `#${c.position}`))}`,
    ),
  );

  if (problems.length > 0) throw new InfoCatalogueError(problems);

  return valid
    .sort((a, b) => b.entry.sharedOn.localeCompare(a.entry.sharedOn) || b.position - a.position)
    .map(({ entry: { id, title, url, source, sharedOn, note, solution } }) => ({
      id,
      title,
      titleLang: chineseLang(title),
      url,
      source,
      sourceLang: chineseLang(source),
      sharedOn,
      sharedOnLabel: formatDate(sharedOn),
      note,
      solution,
    }));
}

/** CJK Unified Ideographs, Extension A and Compatibility Ideographs. */
const CHINESE = /[㐀-䶿一-鿿豈-﫿]/;

function chineseLang(text: string): "zh" | undefined {
  return CHINESE.test(text) ? "zh" : undefined;
}

function lineCount(text: string): number {
  return text.split(/\r?\n/).length;
}

function isRealDate(text: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!match) return false;
  const [year, month, day] = match.slice(1).map(Number) as [number, number, number];
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

/** "2026-12-12" → "12 Dec 2026", without Intl, so it reads the same on every build machine. */
function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number) as [number, number, number];
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

/** Names an entry by its `id` when it has a usable one, otherwise by its position. */
function describeEntry(raw: unknown, position: number): string {
  const id = typeof raw === "object" && raw !== null ? (raw as { id?: unknown }).id : undefined;
  return typeof id === "string" && id.trim() !== "" ? `Article "${id}"` : `entry #${position}`;
}
