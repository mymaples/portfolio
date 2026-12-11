# 05: Filter and copy behaviour

**What to build:** Client behaviour for the library: filter chips by category and a Copy button for the Script. Text is written with `textContent` only. Without JavaScript all cards show, the filters and Copy stay hidden and the code stays selectable.

**Blocked by:** none (Task 5 in the plan)

**Status:** done

- [x] Filter chips show only when Cases span two or more categories, and the count reads "N cases"
- [x] Copy writes the Script to the clipboard and shows a status message
- [x] No `innerHTML` or `eval`
- [x] Behaviour is unit-tested

## Comments

**2026-12-11 (agent):** Done. Commits: 1aa6f74 (`Case library: filter and copy behaviour`). Module: `src/lib/case-library-client.ts`.
