## Agent skills

### Issue tracker

Issues live as local markdown files under `.scratch/<feature>/`. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

## Review and verify every change

Do these in order after each change, before saying it is done. Report what each step showed; name any step that was skipped or could not run.

1. **Before code, for motion or visual changes:** build a playground in `playground/<name>/` first and let the Owner choose (`mattpocock-skills:prototype`). For page transitions, draw a real View Transition's layers: the new page's picture above the old, the two blending with `plus-lighter`, named parts above both. Keep the playground on a `prototype/<name>` branch, out of main.
2. **Test first** (`superpowers:test-driven-development`): write the test, watch it fail, then make it pass.
3. **Build:** `npm run build`. It runs `astro check`, every vitest test and the build; it must exit 0 with 0 errors.
4. **Review the diff:** `/code-review medium`. Add `security-review` when a change touches security headers, the Content Security Policy, forms or anything a Visitor sends. Use `max` or `ultra` only when the Owner asks.
5. **Check it in a browser:** drive the dev server with Playwright (`run` or `playwright-dev`). If a dev server is already running on http://localhost:4321, use it. Check the change itself, the cases it must not affect, both themes when colours change, and reduced motion when motion changes.
6. **Evidence before claims** (`superpowers:verification-before-completion`): every "passes" or "works" needs output from this session.
7. **Push only when the Owner says so.** Pushing `main` deploys to https://mymaples.com in about a minute or two. Then check the change on the live site.
