import { createHash } from "node:crypto";
import { navPressInitScript } from "./nav-press";
import { sceneInitScript } from "./season";

/** The source expression that lets a policy allow one inline script or style, by its exact text. */
export function cspHash(text: string): `sha256-${string}` {
  return `sha256-${createHash("sha256").update(text).digest("base64")}`;
}

/**
 * The Content Security Policy of every page: only the Portfolio's own files,
 * which also makes the browser enforce ADR-0002 (no third-party request).
 * Astro writes it as a <meta> tag and adds 'self' and the hashes of the
 * scripts and styles it processes. It doesn't hash `is:inline` scripts, so
 * those are listed here; src/integrations/csp.ts fails the build if one is missing.
 *
 * `frame-ancestors` is in public/_headers, because browsers ignore it in a <meta>.
 */
export const contentSecurityPolicy = {
  directives: [
    "default-src 'self'" as const,
    "object-src 'none'" as const,
    "base-uri 'none'" as const,
    "form-action 'self'" as const,
  ],
  scriptDirective: {
    hashes: [sceneInitScript, navPressInitScript].map(cspHash),
  },
  styleDirective: {
    // For style="…" attributes only (the Entrance's order, the Backdrop's fallback images).
    // No hash covers those. A <style> still needs its hash.
    resources: [{ resource: "'unsafe-inline'", kind: "attribute" as const }],
  },
};
