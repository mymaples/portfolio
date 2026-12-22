/**
 * Pieces shared by the catalogues: the text and link schemas, how a
 * schema issue is worded, and the message of the error that lists every
 * problem found. Pure module: no Astro runtime imports.
 */
import { z } from "astro/zod";

export const requiredText = z
  .string({ error: (issue) => (issue.input === undefined ? "is required" : "must be text") })
  .trim()
  .min(1, "must not be empty");

/**
 * A domain name with a dot, as the URL parser hands it over: Chinese names
 * arrive in punycode, so the last label may be letters (com, cn) or `xn--…`
 * (中国 → xn--fiqs8s). Zod's own domain pattern rejects the latter.
 */
const DOMAIN = /^(?:(?!-)[a-z0-9-]{1,63}(?<!-)\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})$/i;

/**
 * A full https link. `example` is the one the error message shows. The slashes
 * are checked apart: the URL parser accepts `https:example.com`, which a
 * browser on an https page reads as a relative link.
 */
export const httpsUrl = (example: string) => {
  const mustBe = (input: unknown) => `must be a full https URL, such as ${example} (got ${JSON.stringify(input)})`;
  return z
    .url({
      protocol: /^https$/,
      hostname: DOMAIN,
      abort: true,
      error: (issue) => (issue.input === undefined ? "is required" : mustBe(issue.input)),
    })
    .refine((url) => /^https:\/\//i.test(url), { error: (issue) => mustBe(issue.input) });
};

/** Words one schema issue for the Owner, e.g. "`tech` item 2 must be text". */
export function describeIssue(issue: z.core.$ZodIssue): string {
  if (issue.code === "unrecognized_keys") {
    const unknown = `unknown field${issue.keys.length === 1 ? "" : "s"} ${issue.keys.map((k) => `\`${k}\``).join(", ")}`;
    return issue.path.length > 0 ? `${describePath(issue.path)} has ${unknown}` : unknown;
  }
  if (issue.path.length === 0) return issue.message;
  return `${describePath(issue.path)} ${issue.message}`;
}

/**
 * Names where an issue is: "`tech`", "`story.symptom`", "`tech` item 2", or,
 * for a field of a list item, "`solution` item 1 `text`".
 */
function describePath(path: readonly PropertyKey[]): string {
  const [field, next, last] = path;
  if (typeof next === "number") {
    const item = `\`${String(field)}\` item ${next + 1}`;
    return typeof last === "string" ? `${item} \`${last}\`` : item;
  }
  return typeof next === "string" ? `\`${String(field)}.${next}\`` : `\`${String(field)}\``;
}

/** "a", "a and b", "a, b and c". */
export function joinNames(names: string[]): string {
  return names.length <= 2
    ? names.join(" and ")
    : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

/** The message for a catalogue error, e.g. "The Case catalogue has 2 problems:\n  - …". */
export function problemsMessage(catalogue: string, problems: readonly string[]): string {
  return (
    `The ${catalogue} catalogue has ${problems.length} problem${problems.length === 1 ? "" : "s"}:\n` +
    problems.map((problem) => `  - ${problem}`).join("\n")
  );
}

/** One message per key that more than one item shares, worded by `describe`. */
export function findDuplicates<T, K>(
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
