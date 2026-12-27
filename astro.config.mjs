// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import { assetHeaders } from "./src/integrations/asset-headers";
import { csp } from "./src/integrations/csp";
import { scriptHeaders } from "./src/integrations/script-headers";
import { sitemap } from "./src/integrations/sitemap";
import { contentSecurityPolicy } from "./src/lib/csp";

export default defineConfig({
  // The one place the Portfolio's public URL is defined. Read it elsewhere via Astro.site.
  site: "https://mymaples.com",
  output: "static",
  // Hides Astro's dev toolbar in `astro dev`. It never ships in builds anyway.
  devToolbar: { enabled: false },
  // Serves each Case's Script download as text/plain and caches each built file for a year (dist/_headers).
  // assetHeaders() goes after scriptHeaders(): it checks that Cloudflare reads all the rules.
  // Then checks each built page against its Content Security Policy, and writes sitemap.xml.
  integrations: [scriptHeaders(), assetHeaders(), csp(), sitemap()],
  // Astro puts the policy in each built page. `astro dev` has none.
  security: { csp: contentSecurityPolicy },
  // No page is written in Markdown. Left on, Astro warns that Shiki's inline styles don't fit the policy.
  markdown: { syntaxHighlight: false },
  vite: {
    plugins: [tailwindcss()],
  },
});
