# 02: Case catalogue

**What to build:** A pure module that validates each Case folder (`case.json` plus one Script) and returns sorted, display-ready Cases, or throws one error listing every problem, in the same pattern as the Project catalogue.

**Blocked by:** 01 (Task 2 in the plan)

**Status:** done

- [x] Required fields, known category, unique slug and order are checked
- [x] Exactly one `.ps1` or `.sh` per Case; ASCII and LF only (a CRLF or BOM Script fails naming the file)
- [x] `changesSystem: true` requires `needsAdmin` and at least one tip
- [x] A non-draft Case containing `[To fill in` fails; a draft one does not
- [x] All problems are collected into one `CaseCatalogueError`

## Comments

**2026-12-11 (agent):** Done. Commits: ea3f813 (`Case library: Case catalogue validates folders and fails the build`) and ad787be (`Case library: catalogue problem helpers shared, duplicate order always checked`). Modules: `src/lib/case-catalogue.ts`, `src/lib/catalogue-problems.ts`.
