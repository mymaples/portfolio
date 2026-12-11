import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { resolveCases, type Case, type CaseFolder } from "./case-catalogue";

/**
 * Each Case is a folder in `src/content/cases/<slug>/`: a `case.json` and
 * exactly one `.ps1` or `.sh` Script.
 */
const CASES_DIR = path.resolve(process.cwd(), "src/content/cases");

/**
 * The Cases to show in the Case library, read from disk at build time.
 * Drafts appear in `npm run dev` only. Invalid Cases throw a
 * `CaseCatalogueError`, which fails the build.
 */
export function getCases(): Case[] {
  return resolveCases(readFolders(), { includeDrafts: import.meta.env.DEV });
}

function readFolders(): CaseFolder[] {
  const entries = readdirSync(CASES_DIR, { withFileTypes: true }).filter((entry) => entry.isDirectory());

  return entries.map((entry) => {
    const dir = path.join(CASES_DIR, entry.name);
    const fileNames = readdirSync(dir, { withFileTypes: true })
      .filter((file) => file.isFile())
      .map((file) => file.name);

    return {
      slug: entry.name,
      jsonText: fileNames.includes("case.json") ? readFileSync(path.join(dir, "case.json"), "utf8") : undefined,
      files: fileNames
        .filter((name) => name !== "case.json")
        .map((name) => ({ name, bytes: new Uint8Array(readFileSync(path.join(dir, name))) })),
    };
  });
}
