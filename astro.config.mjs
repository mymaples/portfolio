// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  // The one place the Portfolio's public URL is defined. Read it elsewhere via Astro.site.
  site: "https://mymaples.com",
  output: "static",
  vite: {
    plugins: [tailwindcss()],
    build: {
      // The Backdrop scene chunk (Three.js, ~130 kB gzipped) is over Vite's
      // 500 kB default. It is fetched lazily and only on desktops that pass the
      // load decision (ADR-0001), so its size never blocks the page.
      chunkSizeWarningLimit: 600,
    },
  },
});
