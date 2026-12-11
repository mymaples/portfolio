// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import { scriptHeaders } from "./src/integrations/script-headers";

export default defineConfig({
  // The one place the Portfolio's public URL is defined. Read it elsewhere via Astro.site.
  site: "https://mymaples.com",
  output: "static",
  // Hides Astro's dev toolbar in `astro dev`. It never ships in builds anyway.
  devToolbar: { enabled: false },
  // Serves each Case's Script download as text/plain on Cloudflare Pages (dist/_headers).
  integrations: [scriptHeaders()],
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
