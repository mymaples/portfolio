# 04: Personal background, CTA, Profile links and footer

**What to build:** A **Profile content** module: structured, schema-checked data for the Personal background (name, headline, intro paragraphs, primary CTA, and the secondary CTA as a reference to a Profile link) and a single list of **Profile links** (GitHub, LinkedIn, …), each defined once. The Personal background section renders the name, headline and intro, ending in the CTA: the primary "View my projects" goes to the Projects section; the secondary links to the Owner's GitHub Profile link. A footer shows the Owner's name, the build year and the Profile links. External links open in a new tab with `rel="noopener noreferrer"` and clear accessible names.

**Blocked by:** 01 (Walking skeleton)

**Status:** ready-for-agent

- [ ] Personal background content and Profile links are edited as data, separate from markup, rendered in the order written
- [ ] The name and headline are visible as soon as the page loads
- [ ] Primary CTA "View my projects" navigates to the Projects section
- [ ] Secondary CTA resolves from a Profile link reference; a reference to a non-existent Profile link fails the build
- [ ] Footer shows the Owner's name, the build year and the same Profile links
- [ ] External links open in a new tab with `rel="noopener noreferrer"`
- [ ] Schema test: CTA present and the secondary CTA refers to an existing Profile link
- [ ] Adding a later CTA link (e.g. résumé) would need no schema change
