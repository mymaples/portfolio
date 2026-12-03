/**
 * Project catalogue: owns the Project data schema and turns raw Project
 * entries into the shape UI components render. Components depend only on
 * `Project` (the resolved shape), never on `ProjectEntry`.
 *
 * Every check the Owner relies on to never deploy a broken card lives here:
 * the schema, Projects with no Action, duplicate `id`s and `order`s, and
 * missing image files. It also works out each Project's Actions, so card
 * components hold no conditional link logic. All
 * problems are collected and thrown as one `ProjectCatalogueError`, which
 * fails the build.
 *
 * Pure module: no Astro runtime imports, so it is unit-testable in Vitest.
 * The Astro adapter lives in `./projects.ts`.
 */
import { z } from "astro/zod";

const MAX_DESCRIPTION_LENGTH = 200;
const MIN_TECH = 1;
const MAX_TECH = 6;

const requiredText = z
  .string({ error: (issue) => (issue.input === undefined ? "is required" : "must be text") })
  .trim()
  .min(1, "must not be empty");

const optionalUrl = z
  .url({
    protocol: /^https?$/,
    hostname: z.regexes.domain,
    error: (issue) =>
      `must be a full http(s) URL, such as https://github.com/you/project (got ${JSON.stringify(issue.input)})`,
  })
  .optional();

export const projectEntrySchema = z.strictObject(
  {
    id: requiredText,
    title: requiredText,
    description: requiredText.max(MAX_DESCRIPTION_LENGTH, {
      error: (issue) =>
        `must be at most ${MAX_DESCRIPTION_LENGTH} characters (got ${String(issue.input).length})`,
    }),
    tech: z
      .array(requiredText, {
        error: (issue) => (issue.input === undefined ? "is required" : "must be a list of Tech items"),
      })
      .min(MIN_TECH, { error: (issue) => techCountMessage(issue.input) })
      .max(MAX_TECH, { error: (issue) => techCountMessage(issue.input) }),
    image: requiredText,
    order: z.int({
      error: (issue) => (issue.input === undefined ? "is required" : "must be a whole number"),
    }),
    repoUrl: optionalUrl,
    demoUrl: optionalUrl,
  },
  { error: (issue) => (issue.code === "invalid_type" ? "must be an object" : undefined) },
).refine((entry) => entry.repoUrl !== undefined || entry.demoUrl !== undefined, {
  error: "has no Action: add a `repoUrl`, a `demoUrl` or both",
});

function techCountMessage(input: unknown): string {
  const count = Array.isArray(input) ? input.length : 0;
  return `must list ${MIN_TECH}–${MAX_TECH} Tech items (got ${count})`;
}

export type ProjectEntry = z.infer<typeof projectEntrySchema>;

/** A link on a Project card that leaves the Portfolio. */
export interface Action {
  kind: "github" | "demo";
  /** Visible text, e.g. "GitHub". */
  label: string;
  href: string;
  /** Screen-reader name, including the Project title. */
  accessibleName: string;
}

/** A Project ready to display. `Image` is whatever `resolveImage` returns. */
export interface Project<Image = string> {
  id: string;
  title: string;
  description: string;
  tech: string[];
  image: Image;
  /**
   * Live demo first, then GitHub; only those whose URL exists. Never empty.
   * The first is the card's primary Action.
   */
  actions: Action[];
}

export interface CatalogueOptions<Image> {
  /** Looks up a Project's `image` file name; `undefined` when the file does not exist. */
  resolveImage: (image: string) => Image | undefined;
}

/** Thrown when one or more Project entries are invalid. Lists every problem found. */
export class ProjectCatalogueError extends Error {
  constructor(readonly problems: readonly string[]) {
    super(
      `The Project catalogue has ${problems.length} problem${problems.length === 1 ? "" : "s"}:\n` +
        problems.map((problem) => `  - ${problem}`).join("\n"),
    );
    this.name = "ProjectCatalogueError";
  }
}

/**
 * Checks every raw entry and returns the Projects to display, ordered by
 * `order` ascending. Throws a `ProjectCatalogueError` naming each offending
 * entry if anything is invalid.
 */
export function resolveProjects<Image>(
  entries: readonly unknown[],
  { resolveImage }: CatalogueOptions<Image>,
): Project<Image>[] {
  const problems: string[] = [];
  // `image` is undefined only when its file is missing, which is reported as a problem.
  const valid: { entry: ProjectEntry; image: Image | undefined; name: string; position: number }[] = [];

  entries.forEach((raw, index) => {
    const position = index + 1;
    const name = describeEntry(raw, position);
    const result = projectEntrySchema.safeParse(raw);

    if (!result.success) {
      for (const issue of result.error.issues) {
        problems.push(`${name}: ${describeIssue(issue)}`);
      }
      return;
    }

    const image = resolveImage(result.data.image);
    if (image === undefined) {
      problems.push(`${name}: \`image\` file ${JSON.stringify(result.data.image)} does not exist`);
    }
    valid.push({ entry: result.data, image, name, position });
  });

  problems.push(
    ...findDuplicates(valid, ({ entry }) => entry.id, (id, clashing) =>
      `Duplicate \`id\` ${JSON.stringify(id)} in entries ${joinNames(clashing.map((c) => `#${c.position}`))}`,
    ),
    ...findDuplicates(valid, ({ entry }) => entry.order, (order, clashing) =>
      `Duplicate \`order\` ${order}: ${joinNames(clashing.map((c) => `${c.name} (entry #${c.position})`))}`,
    ),
  );

  if (problems.length > 0) throw new ProjectCatalogueError(problems);

  return valid
    .sort((a, b) => a.entry.order - b.entry.order)
    .map(({ entry: { id, title, description, tech, repoUrl, demoUrl }, image }) => ({
      id,
      title,
      description,
      tech,
      image: image as Image,
      actions: actionsFor(title, repoUrl, demoUrl),
    }));
}

function actionsFor(title: string, repoUrl?: string, demoUrl?: string): Action[] {
  const actions: Action[] = [];
  if (demoUrl !== undefined) {
    actions.push({
      kind: "demo",
      label: "Live demo",
      href: demoUrl,
      accessibleName: `Open the live demo of ${title} (opens in a new tab)`,
    });
  }
  if (repoUrl !== undefined) {
    actions.push({
      kind: "github",
      label: "GitHub",
      href: repoUrl,
      accessibleName: `View source for ${title} on GitHub (opens in a new tab)`,
    });
  }
  return actions;
}

/** Names an entry by its `id` when it has a usable one, otherwise by its position. */
function describeEntry(raw: unknown, position: number): string {
  const id = typeof raw === "object" && raw !== null ? (raw as { id?: unknown }).id : undefined;
  return typeof id === "string" && id.trim() !== "" ? `Project "${id}"` : `entry #${position}`;
}

function describeIssue(issue: z.core.$ZodIssue): string {
  if (issue.code === "unrecognized_keys") {
    return `unknown field${issue.keys.length === 1 ? "" : "s"} ${issue.keys.map((k) => `\`${k}\``).join(", ")}`;
  }
  if (issue.path.length === 0) return issue.message;

  const [field, ...rest] = issue.path;
  const item = rest.length > 0 && typeof rest[0] === "number" ? ` item ${rest[0] + 1}` : "";
  return `\`${String(field)}\`${item} ${issue.message}`;
}

function findDuplicates<T, K>(
  items: readonly T[],
  keyOf: (item: T) => K,
  describe: (key: K, clashing: T[]) => string,
): string[] {
  const groups = new Map<K, T[]>();
  for (const item of items) {
    const key = keyOf(item);
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return [...groups]
    .filter(([, group]) => group.length > 1)
    .map(([key, group]) => describe(key, group));
}

function joinNames(names: string[]): string {
  return names.length <= 2
    ? names.join(" and ")
    : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}
