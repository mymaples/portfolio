import { getCollection } from "astro:content";
import { resolveArticles, type Article } from "./info-catalogue";

/**
 * The Articles to show on the Info page, read from the `info` collection at
 * build time, newest first. Entries are keyed by their position in
 * `src/data/info.json` (json-array-loader), so sorting by that key hands them
 * to the catalogue in file order, which settles Articles shared on the same day.
 */
export async function getArticles(): Promise<Article[]> {
  const entries = await getCollection("info");
  return resolveArticles(
    entries.toSorted((a, b) => Number(a.id) - Number(b.id)).map((entry) => entry.data.raw),
  );
}
