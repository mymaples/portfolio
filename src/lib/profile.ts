import rawProfile from "../data/profile.json";
import { resolveProfile, type Profile } from "./profile-content";

/**
 * The Owner's Profile content, read from `src/data/profile.json` at build time.
 * Invalid content throws a `ProfileContentError`, which fails the build.
 */
export const profile: Profile = resolveProfile(rawProfile);
