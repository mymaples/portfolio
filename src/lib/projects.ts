import type { ImageMetadata } from "astro";
import { getCollection } from "astro:content";
import { resolveProjects, type Project } from "./project-catalogue";

/**
 * Project preview images live in `src/assets/projects/`. A Project's `image`
 * is a file name in that folder, e.g. `"my-project.png"`.
 */
const PROJECT_IMAGE_DIR = "../assets/projects/";
const projectImages = new Map(
  Object.entries(
    import.meta.glob<ImageMetadata>("../assets/projects/*.{png,jpg,jpeg,webp,avif}", {
      eager: true,
      import: "default",
    }),
  ).map(([path, image]) => [path.slice(PROJECT_IMAGE_DIR.length), image]),
);

/** A Project ready to display, with its preview image ready for Astro's `<Image>`. */
export type DisplayProject = Project<ImageMetadata>;

/** The Projects to show on the Portfolio, read from the `projects` collection at build time. */
export async function getProjects(): Promise<DisplayProject[]> {
  const entries = await getCollection("projects");
  return resolveProjects(
    entries.map((entry) => entry.data.raw),
    { resolveImage: (image) => projectImages.get(image) },
  );
}
