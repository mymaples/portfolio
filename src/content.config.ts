import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { jsonArrayLoader } from "./lib/json-array-loader";

// Entries arrive unvalidated: the Project catalogue (src/lib/project-catalogue.ts)
// is the only place that checks them, so no entry is dropped before it can object.
const projects = defineCollection({
  loader: jsonArrayLoader("src/data/projects.json"),
  schema: z.object({ raw: z.unknown() }),
});

export const collections = { projects };
