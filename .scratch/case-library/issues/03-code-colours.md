# 03: Code colours

**What to build:** Code colour tokens for both themes, mapped into Tailwind, each meeting 4.5:1 against the code background.

**Blocked by:** none (Task 3 in the plan)

**Status:** done

- [x] Tokens `--theme-code-bg`, `-com`, `-str`, `-kw`, `-var`, `-fn` exist for dark and light
- [x] Tokens are mapped in `@theme inline` and the mono font stack is set
- [x] A node contrast check shows every colour at 4.5:1 or better in both themes

## Comments

**2026-12-11 (agent):** Done. Commits: 671e5b3 (`Case library: code colours for both themes`). Tokens in `src/styles/global.css`.
