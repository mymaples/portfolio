# 03: Project card complete: image, Tech and Actions

**What to build:** Each Project card shows its preview image, title, description, Tech and up to two Actions. The Project catalogue works out each Project's Actions — **GitHub** only when `repoUrl` exists, **Live demo** only when `demoUrl` exists — so card components hold no conditional link logic. An entry with neither URL fails the build. The preview image is cropped to 16:10 with CSS (`object-fit: cover`) and lazy-loaded through Astro's image optimisation. Actions open in a new tab with `rel="noopener noreferrer"` and have accessible names that include the Project title (e.g. "View source for <Project> on GitHub"). The grid stacks to one column on a phone, with Actions easy to tap.

**Blocked by:** 02 (Project catalogue: validation, errors and ordering)

**Status:** done

- [x] The catalogue's resolved shape is `title`, `description`, `tech`, `image`, `actions[]`
- [x] Actions include GitHub only with `repoUrl` and Live demo only with `demoUrl` (unit-tested)
- [x] An entry with neither `repoUrl` nor `demoUrl` fails the build with an error naming the entry (unit-tested)
- [x] A missing Action renders nothing — no disabled or broken button
- [x] Preview images display at a consistent 16:10 crop, are optimised and lazy-loaded
- [x] Tech items are listed on the card
- [x] Actions open in a new tab with `rel="noopener noreferrer"` and accessible names including the Project title
- [x] Cards stack in one column on phone widths; Actions meet comfortable tap-target size
- [x] One component-level test (if cheap with the stack) checks Action href, `target="_blank"`, accessible names, and that a missing Action renders no button

## Comments

**2026-12-02 (agent):** Done. `npm test`: 39 passing. `npm run build`: 0 check errors.
- **Catalogue** (`src/lib/project-catalogue.ts`): the resolved `Project` is now `{ id, title, description, tech, image, actions[] }`. Each `Action` is `{ kind, label, href, accessibleName }`. The order is GitHub first, then Live demo. The card just loops over them.
- **No-Action rule:** this is a schema refinement. Its error is `Project "<id>": has no Action: add a \`repoUrl\`, a \`demoUrl\` or both`. Checked end to end: `astro build` exits 1.
- **Image:** `imageExists` became `resolveImage(name) => Image | undefined`, and `resolveProjects` is generic over `Image`. The adapter (`src/lib/projects.ts`) uses an eager glob, so cards receive `ImageMetadata` (`DisplayProject = Project<ImageMetadata>`). Unit tests use a plain stand-in object.
- **Accessible names:** "View source for <title> on GitHub (opens in a new tab)" and "Open the live demo of <title> (opens in a new tab)". Each name includes its visible label (WCAG 2.5.3).
- **Card:** `<Image>` uses `aspect-[16/10] object-cover`, `loading="lazy"`, and 400/640/960w webp `srcset`. Tech is a list labelled "Tech". Actions are at least 44px tall (`min-h-11`) and have a visible focus outline. The grid was already one column below `md`.
- **Component test** (`src/components/ProjectCard.test.ts`): it renders the card with Astro's container API, then parses the HTML with `happy-dom` (new dev dependency) as a plain parser. The `happy-dom` *environment* breaks Astro's server render, so the test runs in the node environment. `vitest.config.ts` now uses `getViteConfig` so tests can import `.astro` files. A mutation check (`target="_self"`) made 2 tests fail, as it should.
