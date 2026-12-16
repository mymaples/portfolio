/**
 * Profile content: owns the schema for the Owner's own content (the Personal
 * background, the Profile links and the email address) and turns the raw data into
 * the shape the page renders. Components depend only on `Profile`, never on `ProfileEntry`.
 *
 * Every check lives here: the schema, duplicate Profile link `id`s, CTA
 * links that refer to a Profile link that does not exist, and a missing Photo
 * file. All problems are
 * collected and thrown as one `ProfileContentError`, which fails the build.
 *
 * Pure module: no Astro runtime imports, so it is unit-testable in Vitest.
 * The Astro adapter lives in `./profile.ts`.
 */
import { z } from "astro/zod";

const requiredText = z
  .string({ error: (issue) => (issue.input === undefined ? "is required" : "must be text") })
  .trim()
  .min(1, "must not be empty");

/** A strict object whose own type error reads "is required" or "must be an object". */
function object<Shape extends z.core.$ZodLooseShape>(shape: Shape) {
  return z.strictObject(shape, {
    error: (issue) =>
      issue.code === "invalid_type" ? (issue.input === undefined ? "is required" : "must be an object") : undefined,
  });
}

const externalUrl = z.url({
  protocol: /^https?$/,
  hostname: z.regexes.domain,
  error: (issue) =>
    `must be a full http(s) URL, such as https://github.com/you (got ${JSON.stringify(issue.input)})`,
});

/** The address Visitors write to, shown on the Contact page. */
const emailAddress = z.email({
  error: (issue) =>
    issue.input === undefined
      ? "is required"
      : `must be an email address, such as you@example.com (got ${JSON.stringify(issue.input)})`,
});

/** Search engines cut a meta description at roughly this many characters. */
export const MAX_SEO_DESCRIPTION_LENGTH = 160;

const profileLinkSchema = object({
  /** How CTA links refer to this Profile link, e.g. "github". */
  id: requiredText,
  /** Visible text, e.g. "GitHub". */
  label: requiredText,
  url: externalUrl,
});

/**
 * A CTA link is either a reference to a Profile link (`{ "profileLink": "github" }`,
 * optionally with its own `label`) or a plain link (`{ "label": "…", "href": "…" }`),
 * so a later link such as a résumé needs no schema change.
 */
const ctaLinkSchema = z.union(
  [
    object({ profileLink: requiredText, label: requiredText.optional() }),
    object({ label: requiredText, href: requiredText }),
  ],
  {
    error: () =>
      'must be either { "profileLink": "<Profile link id>" } or { "label": "…", "href": "…" }',
  },
);

export const profileEntrySchema = object({
  personalBackground: object({
    name: requiredText,
    headline: requiredText,
    /** The Photo's file name in `src/img/`, e.g. "me.jpg". Optional. */
    photo: requiredText.optional(),
    intro: z
      .array(requiredText, { error: "must be a list of paragraphs" })
      .min(1, "must have at least one paragraph"),
    cta: object({
      primary: object({ label: requiredText, href: requiredText }),
      secondary: z.array(ctaLinkSchema, { error: "must be a list of CTA links" }),
    }),
  }),
  profileLinks: z
    .array(profileLinkSchema, { error: "must be a list of Profile links" })
    .min(1, "must list at least one Profile link"),
  email: emailAddress,
  /** How the Portfolio describes itself to search engines and link previews. */
  seo: object({
    description: requiredText.max(MAX_SEO_DESCRIPTION_LENGTH, {
      error: (issue) =>
        `must be at most ${MAX_SEO_DESCRIPTION_LENGTH} characters (got ${String(issue.input).length})`,
    }),
  }),
});

export type ProfileEntry = z.infer<typeof profileEntrySchema>;

/** A link the page renders. External links open in a new tab. */
export interface Link {
  label: string;
  href: string;
  /** True for absolute http(s) URLs: render with `target="_blank"` and `rel="noopener noreferrer"`. */
  external: boolean;
  /** Screen-reader name; includes the visible `label`. */
  accessibleName: string;
}

/** A link to one of the Owner's profiles elsewhere, such as GitHub. */
export interface ProfileLink extends Link {
  id: string;
}

/** The Owner's content, ready to display. `Image` is whatever `resolveImage` returns. */
export interface Profile<Image = unknown> {
  name: string;
  headline: string;
  /** Shown beside the name; absent when the Owner has no Photo. */
  photo?: Image;
  intro: string[];
  cta: { primary: Link; secondary: Link[] };
  /** In the order written. The CTA links to them. */
  profileLinks: ProfileLink[];
  /** The address Visitors write to, e.g. on the Contact page. */
  email: string;
  /** The page's meta and link-preview description. */
  seo: { description: string };
}

export interface ProfileOptions<Image> {
  /** Looks up the Photo's file name; `undefined` when the file does not exist. */
  resolveImage: (file: string) => Image | undefined;
}

/** Thrown when the Profile content is invalid. Lists every problem found. */
export class ProfileContentError extends Error {
  constructor(readonly problems: readonly string[]) {
    super(
      `The Profile content has ${problems.length} problem${problems.length === 1 ? "" : "s"}:\n` +
        problems.map((problem) => `  - ${problem}`).join("\n"),
    );
    this.name = "ProfileContentError";
  }
}

/**
 * Checks the raw Profile content and returns it ready to display. Throws a
 * `ProfileContentError` naming each problem if anything is invalid. Without
 * `resolveImage`, the Photo stays its file name.
 */
export function resolveProfile(raw: unknown): Profile<string>;
export function resolveProfile<Image>(raw: unknown, options: ProfileOptions<Image>): Profile<Image>;
export function resolveProfile(
  raw: unknown,
  { resolveImage }: ProfileOptions<unknown> = { resolveImage: (file) => file },
): Profile {
  const result = profileEntrySchema.safeParse(raw);
  if (!result.success) {
    throw new ProfileContentError(result.error.issues.map(describeIssue));
  }
  const { personalBackground, profileLinks: rawLinks, email, seo } = result.data;
  const { name } = personalBackground;
  const problems: string[] = [];

  const photo = personalBackground.photo === undefined ? undefined : resolveImage(personalBackground.photo);
  if (personalBackground.photo !== undefined && photo === undefined) {
    problems.push(
      `\`personalBackground.photo\` file ${JSON.stringify(personalBackground.photo)} does not exist in src/img/`,
    );
  }

  const profileLinks = rawLinks.map(({ id, label, url }) => ({
    id,
    label,
    href: url,
    external: true,
    accessibleName: `${name} on ${label} (opens in a new tab)`,
  }));

  const ids = profileLinks.map((link) => link.id);
  for (const id of new Set(ids.filter((id, index) => ids.indexOf(id) !== index))) {
    problems.push(`Duplicate Profile link \`id\` ${JSON.stringify(id)}`);
  }

  const secondary: Link[] = [];
  personalBackground.cta.secondary.forEach((ctaLink, index) => {
    if ("href" in ctaLink) {
      secondary.push(link(ctaLink.label, ctaLink.href));
      return;
    }
    const target = profileLinks.find((profileLink) => profileLink.id === ctaLink.profileLink);
    if (target === undefined) {
      problems.push(
        `\`personalBackground.cta.secondary\` item ${index + 1} refers to Profile link ` +
          `${JSON.stringify(ctaLink.profileLink)}, which does not exist ` +
          `(known: ${ids.map((id) => JSON.stringify(id)).join(", ")})`,
      );
      return;
    }
    const { id: _id, ...asLink } = target;
    secondary.push(ctaLink.label === undefined ? asLink : link(ctaLink.label, target.href));
  });

  if (problems.length > 0) throw new ProfileContentError(problems);

  return {
    name,
    headline: personalBackground.headline,
    ...(photo === undefined ? {} : { photo }),
    intro: personalBackground.intro,
    cta: {
      primary: link(personalBackground.cta.primary.label, personalBackground.cta.primary.href),
      secondary,
    },
    profileLinks,
    email,
    seo,
  };
}

function link(label: string, href: string): Link {
  const external = /^https?:\/\//i.test(href);
  return {
    label,
    href,
    external,
    accessibleName: external ? `${label} (opens in a new tab)` : label,
  };
}

function describeIssue(issue: z.core.$ZodIssue): string {
  const where = issue.path
    .map((part, index) => (typeof part === "number" ? ` item ${part + 1}` : `${index === 0 ? "" : "."}${String(part)}`))
    .join("");
  const message =
    issue.code === "unrecognized_keys"
      ? `has unknown field${issue.keys.length === 1 ? "" : "s"} ${issue.keys.map((k) => `\`${k}\``).join(", ")}`
      : issue.message;
  return where === "" ? message : `\`${where}\` ${message}`;
}
