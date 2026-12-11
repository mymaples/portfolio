import { resolveCases, type Case, type CaseFolder } from "./case-catalogue";

/**
 * Each Case is a folder in `src/content/cases/<slug>/`: a `case.json` and
 * exactly one `.ps1` or `.sh` Script.
 *
 * Vite bundles the files at build time, so no file system is needed when
 * pages render. On Cloudflare the adapter renders pages inside workerd, where
 * `node:fs` cannot read the repo. Files come in as text: a Script must be
 * ASCII, so encoding the text gives back the exact bytes on disk, and a
 * non-ASCII Script still fails the catalogue's ASCII check.
 */
const FILES = import.meta.glob<string>("../content/cases/*/*", {
  query: "?raw",
  import: "default",
  eager: true,
});

let cases: Case[] | undefined;

/**
 * The Cases to show in the Case library, read at build time.
 * Drafts appear in `npm run dev` only; a build that leaves one out logs a
 * warning. Invalid Cases throw a `CaseCatalogueError`, which fails the build.
 * Resolved once, so the three routes that ask share one result and one warning.
 */
export function getCases(): Case[] {
  cases ??= resolveCases(readFolders(), { includeDrafts: import.meta.env.DEV });
  return cases;
}

function readFolders(): CaseFolder[] {
  const folders = new Map<string, Map<string, string>>();
  for (const [key, text] of Object.entries(FILES)) {
    const [slug, name] = key.split("/").slice(-2);
    const files = folders.get(slug) ?? new Map<string, string>();
    files.set(name, text);
    folders.set(slug, files);
  }

  const encoder = new TextEncoder();
  return [...folders.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([slug, files]) => ({
      slug,
      jsonText: files.get("case.json"),
      files: [...files.entries()]
        .filter(([name]) => name !== "case.json")
        .map(([name, text]) => ({ name, bytes: encoder.encode(text) })),
    }));
}
