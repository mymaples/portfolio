/// <reference types="vitest/config" />
import { getViteConfig } from "astro/config";

// `getViteConfig` lets tests import `.astro` components and `astro:*` modules,
// so components can be rendered with Astro's container API.
export default getViteConfig({
  test: {
    include: ["src/**/*.test.ts"],
  },
});
