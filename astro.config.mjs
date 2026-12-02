// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  // The one place the Portfolio's public URL is defined. Read it elsewhere via Astro.site.
  site: "https://mymaples.com",
  output: "static",
  vite: {
    plugins: [tailwindcss()],
  },
});
