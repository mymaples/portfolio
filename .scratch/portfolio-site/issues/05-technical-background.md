# 05: Technical background

**What to build:** The Technical background section (nav label "Skills"): a short narrative about how the Owner approaches frontend work, plus named Skill groups (e.g. Languages, Frameworks, Styling, Tooling, Testing), each a list of Skills. Content lives in the Profile content data and renders in the order written. Skills are free text with no link to any Project's Tech.

**Blocked by:** 04 (Personal background, CTA, Profile links and footer)

**Status:** done

- [x] The narrative and Skill groups are edited as data, separate from markup
- [x] Skill groups and their Skills render in the order written
- [x] The schema rejects zero Skill groups and rejects an empty group (schema test)
- [x] No cross-validation between Skills and Tech

## Comments

**2026-12-02 (agent):** Done. `npm test`: 59 passing. `npm run build`: 0 check errors.
- **Data shape:** `technicalBackground { narrative[], skillGroups[] { name, skills[] } }` in `src/data/profile.json`, checked by the same strict schema in `src/lib/profile-content.ts`. `narrative` is a list of paragraphs (at least one), the same as `personalBackground.intro`. `resolveProfile` passes it through unchanged as `Profile.technicalBackground`, in the order written.
- **Checks:** at least one Skill group, each with a non-empty `name` and at least one non-empty Skill. There is no check against Project Tech. Checked end to end: with an empty `skills` list, `astro build` exits 1 with: `` `technicalBackground.skillGroups item 5.skills` must list at least one Skill ``. Duplicate group names are not rejected, because the issue didn't ask for it.
- **Rendering:** `TechnicalBackground.astro` renders `section#skills` with a visible "Skills" `<h2>` (it was a placeholder `sr-only` heading), the narrative, and one `<h3>` per Skill group with its Skills as a list. It uses the same pill style as the Tech on Project cards.
- **Tests:** schema cases in `src/lib/profile-content.test.ts`. The component test in `src/components/TechnicalBackground.test.ts` checks the order. A mutation check (reversing the groups) made it fail.
- The narrative and Skills are placeholders, to be replaced in issue 12.
