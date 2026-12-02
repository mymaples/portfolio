# 12: Replace placeholder content with real content

**What to build:** Swap every placeholder for the Owner's real content, so the Portfolio is ready to share.

**Blocked by:** 03 (Project card complete), 05 (Technical background), 08 (Backdrop fallback and the load decision), 10 (SEO and Open Graph metadata)

**Status:** done

- [x] Real Project entries with screenshots, repo URLs and demo URLs, in the intended `order`
- [x] Real Personal background text (name, headline, intro)
- [x] Real Technical background narrative and Skill groups
- [x] Real Profile links ~~(GitHub, LinkedIn)~~ Changed: GitHub only, no LinkedIn. See comments.
- [x] Real 1200×630 social preview image (replace `public/social-preview.png`, same path and size)
- [x] Real SEO description (`seo.description` in `src/data/profile.json`, at most 160 characters)
- [x] Real light and dark Backdrop fallback images
- [x] The build passes all catalogue and profile checks with the real content

## Comments

**2026-12-02 (agent):** First pass done. Not committed. The text is a draft for the Owner to review. Choices made with the Owner: the GitHub Profile link is `https://github.com/mymaples`; the agent generates the images; the agent drafts the text and the Owner edits it.

Done:
- **Projects** (`src/data/projects.json`): Daily Expenses (1), This Portfolio (2), Calculator (3). All are public `mymaples` repos with live demos. The Owner didn't pick Projects, so these are the agent's choice: every `mymaples` repo that has a demo. Swap any of them for `yfyjupiter-my` work (e.g. corp-management, web-file) if preferred.
- **Screenshots** (`src/assets/projects/*.png`, 1600×1000): rendered in headless Chromium from the live demos.
  - Daily Expenses: two phone screens (Add, light; Month, dark). The demo ran against a stubbed Supabase backend with sample rows and a fake session, so no real account or data was touched.
  - Calculator: shows `5 + 3 × 2 = 11`.
  - This Portfolio: the built site's hero. It shows the name, so redo it if the name changes.
- **Backdrop fallbacks** (`src/assets/backdrop/fallback-{dark,light}.webp`, 1600×900, 10 KB and 19 KB). These replace the placeholder SVGs; `Backdrop.astro` imports updated.
  - Made from the real Three.js scene: its real sky, plus whole leaves taken from 16 rendered frames per theme.
  - Leaves are kept out of the text column, the phone's centre text band and the nav. The compositing script checks this. A plain frame put leaves on the name on phones.
  - On phones the image is cover-cropped to the centre strip. So three small leaves are moved into the gap between the nav and the name, and phones get some too.
  - Checked at 390px and at 1440px with reduced motion, in both themes.
- **Social preview** (`public/social-preview.png`, 1200×630): a dark scene frame with the name, headline and `mymaples.com`.
- **Tests:** the Project card test used `sample-project.png`, which is gone. It now imports its own fixture, `src/components/__fixtures__/card-image.png`, so tests don't depend on real content. The Backdrop test now accepts any image format instead of only `.svg`.
- **Checks:** `npm test` 101 passing. `npm run build` 0 errors, with the catalogue and profile checks on the real content. The built page's meta and `og:` tags carry the new description.

Waiting on the Owner (boxes left unticked):
- ~~**Name:**~~ Confirmed by the Owner: "Chris Goh".
- **Personal background, Technical background narrative and SEO description:** drafts in `src/data/profile.json`, written from the repos. Edit them to taste. The SEO description is 146/160 characters.
- **Skill groups:** taken from the repos' dependencies: Languages, Frameworks, Styling, Data, Testing, Hosting.
- **LinkedIn:** removed, because the real URL is unknown. Add `{ "id": "linkedin", "label": "LinkedIn", "url": "…" }` to `profileLinks`.

**2026-12-02 (agent):** Done. The Owner accepted the drafted Personal background, Technical background, Skill groups and SEO description as they are, and the three Projects as chosen. There is no LinkedIn: the Owner doesn't want one, so GitHub (`https://github.com/mymaples`) is the only Profile link.
