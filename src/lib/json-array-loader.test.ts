import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import type { LoaderContext } from "astro/loaders";
import { jsonArrayLoader } from "./json-array-loader";

async function load(json: string): Promise<unknown[]> {
  const dir = await mkdtemp(join(tmpdir(), "json-array-loader-"));
  await writeFile(join(dir, "items.json"), json);

  const stored = new Map<string, { raw: unknown }>();
  const context = {
    config: { root: pathToFileURL(`${dir}/`) },
    store: {
      clear: () => stored.clear(),
      set: ({ id, data }: { id: string; data: { raw: unknown } }) => {
        stored.set(id, data);
        return true;
      },
    },
  } as unknown as LoaderContext;

  await jsonArrayLoader("items.json").load(context);
  return [...stored.values()].map((data) => data.raw);
}

describe("JSON array loader", () => {
  it("hands over every item untouched, including ones a catalogue must reject", async () => {
    const items = [
      { id: "a", title: "First" },
      { title: "No id" },
      { id: "a", title: "Duplicate id" },
    ];

    expect(await load(JSON.stringify(items))).toEqual(items);
  });

  it("fails when the file is not a JSON array", async () => {
    await expect(load(`{ "id": "a" }`)).rejects.toThrow("must contain a JSON array");
  });

  it("fails when the file is not valid JSON", async () => {
    await expect(load(`[{ "id": `)).rejects.toThrow("Could not read items.json as JSON");
  });
});
