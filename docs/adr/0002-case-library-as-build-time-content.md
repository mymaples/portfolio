# Case library: Cases are build-time content, with no third parties and no one-line installs

The Case library at `/scripts/` stays inside the static Astro site. Each Case is a folder, `src/content/cases/<slug>/`, holding `case.json` and one Script. At build time `src/lib/case-catalogue.ts` validates every Case, the same way `project-catalogue.ts` validates Projects, and the build fails with one message listing every problem. The Fingerprint shown on a page and the file offered for download come from the same bytes, so they cannot drift apart. Rules that follow from this:

- Pages are static and make no third-party request: no CDN, font service, analytics or browser-side highlighter. The Content Security Policy (`src/lib/csp.ts`) makes the browser enforce this. Code is coloured at build time by `src/lib/script-highlight.ts`.
- We never offer a one-line install (`irm ... | iex`, `curl ... | bash`). A Visitor downloads the Script, reads it and runs it on purpose.
- A Case with `draft: true` appears in `npm run dev` only. It is never in `npm run build`, so unfinished text cannot reach production, and the build logs a warning naming each draft it leaves out. A non-draft Case containing `[To fill in` also fails the build.
- Scripts are served as `text/plain; charset=utf-8`, so a browser shows them rather than running them. The `script-headers` integration (`src/integrations/script-headers.ts`) adds an exact-path block per Script to `dist/_headers` at build time, because extension globs in `_headers` (such as `/scripts/*.ps1`) are not confirmed to work on Cloudflare Pages.

## Consequences

- A new Script language (beyond PowerShell and shell) means extending `script-highlight.ts` and its tests. The "markup with tags stripped equals the source" test must keep passing.
- Adding a Case is adding a folder. There is no CMS and no runtime step.
- `src/lib/cases.ts` reads the folders through Vite's `import.meta.glob` with `?raw`, not `node:fs`: on Cloudflare the adapter renders pages inside workerd, where `node:fs` cannot read the repo. The files arrive as text and are encoded back to bytes. That gives the exact bytes on disk because a Script must be ASCII. A BOM, a CR or a non-ASCII byte survives the round trip (checked 2026-12-11), so the catalogue's checks still catch it. Dropping the ASCII rule would mean reading the Scripts as bytes some other way.
- A Script saved with CRLF line endings or a byte order mark fails the build, for three reasons. With git's `core.autocrlf` the bytes, and so the Fingerprint, would depend on the machine that checked the Script out (`.gitattributes` `-text` plus the build check pin them). A CRLF `.sh` breaks in bash (`$'\r': command not found`). Non-ASCII text without a BOM is misread by Windows PowerShell 5.1.
- Anyone adding analytics, a hosted highlighter or an "install in one line" button is reopening this decision, not extending it.
