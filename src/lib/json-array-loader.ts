import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import type { Loader, LoaderContext } from "astro/loaders";

/**
 * Content loader that hands every item of a JSON array to its consumer,
 * untouched and in file order.
 *
 * Astro's built-in `file()` loader drops items with no `id` and lets a
 * duplicate `id` overwrite the first, before any catalogue sees them. This
 * loader keys each item by its array position instead, so validation
 * (missing fields, duplicates, …) stays with the catalogue that owns the data.
 *
 * Each item is stored as `{ raw: <item> }`.
 */
export function jsonArrayLoader(relativePath: string): Loader {
  return {
    name: "json-array-loader",
    load: async (context) => {
      const filePath = fileURLToPath(new URL(relativePath, context.config.root));
      await sync(filePath, relativePath, context);

      context.watcher?.add(filePath);
      context.watcher?.on("change", async (changed) => {
        if (changed === filePath) await sync(filePath, relativePath, context);
      });
    },
  };
}

async function sync(
  filePath: string,
  relativePath: string,
  { store }: Pick<LoaderContext, "store">,
): Promise<void> {
  let items: unknown;
  try {
    items = JSON.parse(await readFile(filePath, "utf8"));
  } catch (error) {
    throw new Error(`Could not read ${relativePath} as JSON: ${(error as Error).message}`);
  }
  if (!Array.isArray(items)) {
    throw new Error(`${relativePath} must contain a JSON array.`);
  }

  store.clear();
  items.forEach((raw, index) => {
    store.set({ id: String(index), data: { raw } });
  });
}
