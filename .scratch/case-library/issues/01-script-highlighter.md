# 01: Script highlighter

**What to build:** A pure module that colours a Script as HTML (PowerShell and shell), counts its lines and computes its Fingerprint, ported from the mockup's build tool. Stripping the tags and unescaping gives the source back, byte for byte.

**Blocked by:** none (Task 1 in `.scratch/case-library/plan.md`)

**Status:** done

- [x] Highlighter classes match the mockup (`t-com`, `t-str`, `t-kw`, `t-var`, `t-fn`), output HTML-escaped
- [x] Markup with tags stripped and unescaped equals the source byte for byte, tested on the mockup's four scripts
- [x] SHA-256 is upper case for `.ps1` and lower case for `.sh`
- [x] Line count is exposed

## Comments

**2026-12-11 (agent):** Done. Commits: 6486857 (`Case library: script highlighter ported from the mockup's build tool`). Module: `src/lib/script-highlight.ts`, tests beside it.
