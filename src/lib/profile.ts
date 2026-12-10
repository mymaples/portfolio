import type { ImageMetadata } from "astro";
import rawProfile from "../data/profile.json";
import { resolveProfile, type Profile } from "./profile-content";

/**
 * The Photo lives in `src/img/`. `personalBackground.photo` is a file name in
 * that folder, e.g. `"me.jpg"`.
 */
const PHOTO_DIR = "../img/";
const photos = new Map(
  Object.entries(
    import.meta.glob<ImageMetadata>("../img/*.{png,jpg,jpeg,webp,avif}", { eager: true, import: "default" }),
  ).map(([path, image]) => [path.slice(PHOTO_DIR.length), image]),
);

/**
 * The Owner's Profile content, read from `src/data/profile.json` at build time.
 * Invalid content throws a `ProfileContentError`, which fails the build.
 */
export const profile: Profile<ImageMetadata> = resolveProfile(rawProfile, {
  resolveImage: (file) => photos.get(file),
});
