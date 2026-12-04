# PRD: Portfolio

Status: ready-for-agent

Vocabulary follows `GLOSSARY.md`. Architectural constraints are in `docs/adr/0001-static-astro-with-lazy-threejs-backdrop.md`.

## Problem Statement

I'm a frontend developer with several projects, but there's no single place where a recruiter, hiring manager or fellow developer can see them, try them, read the code, and learn who I am. Right now my work is scattered across GitHub repos and separate deploy URLs. People who find me can't quickly judge my skills, see my projects running, or get a sense of my background, so they move on.

## Solution

A single-page **Portfolio**, hosted at `https://mymaples.com`, with three sections in this order:

1. **Personal background** (nav label "About"): a short introduction to who I am, ending in the **CTA**. Behind it sits the **Backdrop**: a slow 3D Three.js scene of botanically accurate sugar maple leaves drifting down.
2. **Projects**: a grid of **Project cards**. Each card shows a preview image, title, description and **Tech**, and up to two **Actions**: **GitHub** (source) and **Live demo** (the running deployment).
3. **Technical background** (nav label "Skills"): a short narrative plus **Skill groups**.

There is deliberately no contact section and there are no posts. The CTA sends Visitors to my work and my **Profile links** instead of a form.

> **Update 2026-12-04:** the Technical background (Skills) section was removed. The page now has two sections, Personal background and Projects, and the nav links to About and Projects only. The rest of this PRD is kept as originally written.

## User Stories

1. As a recruiter, I want to see who the Portfolio belongs to and what they do as soon as the page loads, so that I know straight away whether this candidate is relevant.
2. As a recruiter, I want a short Personal background, so that I get a sense of the person beyond their code.
3. As a recruiter, I want a clear CTA in the Personal background, so that I know what to do next.
4. As a Visitor, I want the primary CTA ("View my projects") to take me to the Projects section, so that I can see the work straight away.
5. As a Visitor, I want a secondary CTA link to the Owner's GitHub profile, so that I can look through all their public work.
6. As a hiring manager, I want to see the Projects as a grid of Project cards, so that I can compare them at a glance.
7. As a hiring manager, I want each Project card to show a title and a short description (at most 200 characters), so that I understand what the Project does.
8. As a hiring manager, I want each Project card to show a preview image, cropped to one consistent shape, so that I can judge the visual quality and the grid stays even.
9. As a hiring manager, I want each Project card to list 1–6 Tech items (e.g. React, TypeScript, Tailwind), so that I can match the Project against the job's requirements.
10. As a developer reviewing the work, I want a GitHub Action on each Project that has a public repo, so that I can read the source code.
11. As a Visitor, I want a Live demo Action on each Project that is deployed, so that I can use the running app without cloning anything.
12. As a Visitor, I want Actions to open in a new tab, so that I don't lose my place on the Portfolio.
13. As a Visitor, I want a Project with no live deployment to show no Live demo Action, rather than a broken or disabled one, so that I never hit a dead link.
14. As a Visitor, I want a Project with no public repo to show no GitHub Action, so that I never hit a 404.
15. As the Owner, I want every Project to have at least one Action, with the build failing otherwise, so that every card links to something checkable.
16. As the Owner, I want to set the order of Projects explicitly, so that my strongest work comes first and the layout never shuffles between builds.
17. As the Owner, I want to add or edit a Project by changing one structured data entry, without touching layout code, so that the Portfolio is easy to keep current.
18. As the Owner, I want the build to fail with a clear message if a Project entry is invalid (missing required fields, malformed URL, duplicate id or order, no Action, description over 200 characters, Tech count outside 1–6), so that I never deploy a broken card.
19. As a hiring manager, I want a Technical background with Skills grouped (e.g. Languages, Frameworks, Styling, Tooling, Testing), so that I can quickly check the candidate's stack.
20. As a hiring manager, I want a short narrative in the Technical background about how the Owner approaches frontend work, so that I understand their depth, not just a list of keywords.
21. As the Owner, I want to edit the Skill groups, the Personal background text and the Profile links as data, separate from markup, in the order I want them shown, so that updating my profile is quick.
22. As a Visitor, I want a nav fixed to the top of the screen at all times, with links to each section (About, Projects, Skills), so that I can jump to what I care about.
23. As a Visitor, I want the nav to be transparent over the Backdrop at the top of the page and solid once I scroll past the Personal background, so that it stays readable over content.
24. As a Visitor, I want in-page navigation to scroll smoothly to the section, unless I have reduced motion turned on, so that the motion respects my preference.
25. As a mobile Visitor, I want the layout to work on a phone: Project cards stack in one column and Actions are easy to tap, so that I can browse comfortably on the go.
26. As a Visitor using a screen reader, I want Actions, CTA links and the theme toggle to have clear accessible names (e.g. "View source for <Project> on GitHub", "Switch to light theme"), so that I know what each one does.
27. As a keyboard user, I want visible focus states on all interactive elements, so that I can navigate without a mouse.
28. As a Visitor, I want the page to load fast, with optimised and lazy-loaded project images and no Three.js download until the page is usable, so that a slow connection doesn't put me off.
29. As a Visitor, I want the Portfolio to start in a dark theme and to switch to light with a sun/moon toggle in the nav, with my choice remembered on later visits and no flash of the wrong theme, so that it's comfortable to read.
30. As a Visitor on a desktop, I want to see the Backdrop's maple leaves drift slowly behind the Personal background, so that the Portfolio feels crafted.
31. As a Visitor, I want the Backdrop to change to a night or day scene when I toggle the theme, without restarting, so that it always matches the page.
32. As a Visitor on a phone, with reduced motion, with Save-Data on, or without WebGL, I want to see the static Backdrop fallback and not download Three.js, so that the Portfolio stays light and calm for me.
33. As a Visitor, I want the Owner's name and headline to stay readable over the Backdrop, so that the decoration never gets in the way of the content.
34. As someone sharing the link, I want a proper title, description and social preview image, so that the link looks professional when shared on LinkedIn or in chat.
35. As the Owner, I want a footer with my name, the year the site was built and my Profile links, so that the page ends cleanly without a contact section.
36. As the Owner, I want the Portfolio to be fully static and served from `https://mymaples.com`, so that I can host it for free on Cloudflare Pages.

## Implementation Decisions

- **Architecture:** a statically generated single page (see ADR-0001). All content (Projects, Personal background, Technical background, Profile links) is structured data, kept separate from presentation and read at build time. No backend, no CMS, no runtime data fetching.
- **Stack:** Astro + TypeScript + Tailwind CSS + Three.js. Schemas use Zod (Astro content collections). Tests use Vitest.
- **Hosting:** Cloudflare Pages. The `site` URL is `https://mymaples.com` (apex), set in one config value. `www.mymaples.com` and `*.pages.dev` 301-redirect to the apex.
- **Project catalogue (deep module):** owns the Project data schema and exposes one simple interface that returns the list of Projects ready to display. Behind that interface it:
  - checks each entry against the schema. Required: `id`, `title`, `description` (≤ 200 chars), `tech` (1–6 strings), `image`, `order` (integer). Optional: `repoUrl`, `demoUrl`;
  - rejects malformed URLs, duplicate `id`s, duplicate `order`s, a missing image file, and entries with neither `repoUrl` nor `demoUrl`, failing the build with a descriptive error that names the entry;
  - sorts Projects by `order` only, ascending. There is no featured flag;
  - works out which Actions each Project shows (GitHub and/or Live demo), so UI components never contain conditional link logic.
  The UI depends only on the resolved shape (`title`, `description`, `tech`, `image`, `actions[]`), never on the raw data.
- **Profile content module:** structured data for:
  - the Personal background: name, headline, intro paragraphs, primary CTA, and the secondary CTA as a reference to a Profile link;
  - the Technical background: a narrative paragraph and named Skill groups, each a list of Skills, rendered in the order written;
  - Profile links: a single list (GitHub, LinkedIn, …), each defined once and used by both the CTA and the footer.
  It is checked against a schema the same way as Projects.
- **CTA:** the primary CTA is "View my projects", which scrolls to the Projects section. The secondary CTA is the GitHub Profile link. A résumé download is deferred; it can be added later as another CTA link without schema changes.
- **Tech vs Skills:** separate free-text vocabularies with no cross-linking or cross-validation.
- **Page sections (presentation):** the Personal background (with the CTA and Backdrop), the Projects grid of Project cards, and the Technical background. Each section takes already-resolved data as input and holds no business logic.
- **Project card:** the preview image is cropped to 16:10 with CSS (`object-fit: cover`) and lazy-loaded through Astro's image optimisation. Its dimensions are not checked at build time.
- **Site shell:**
  - a fixed nav, always visible at the top, with section links and the theme toggle. It is transparent over the Backdrop while at the top and turns solid after scrolling past the Personal background;
  - a footer with the Owner's name, the build year and the Profile links;
  - SEO/Open Graph metadata, using a single static 1200×630 social preview image supplied by the Owner.
- **Theme:**
  - dark by default on first visit, regardless of the system preference;
  - a single icon button in the nav, on all screen sizes, shows a sun in dark theme and a moon in light theme, with an accessible name describing the action;
  - the choice is persisted in `localStorage` and applied by a small inline `<head>` script before first paint, so the wrong theme never flashes;
  - this replaces the earlier "follow system preference" decision.
- **Backdrop (Three.js; constrained by ADR-0001):**
  - covers the Personal background and sits behind the transparent nav at the top of the page. It is never fixed behind other sections;
  - shows a few botanically accurate **sugar maple** leaves drifting and tumbling slowly downward, kept clear of the central name and headline;
  - leaf geometry is generated in code from a traced sugar maple outline (5 lobes, U-shaped gaps between lobes, real edge teeth), slightly extruded and curled, with a lightweight vein texture. There is no imported 3D model file;
  - the leaves keep natural autumn colours in both themes. The theme toggle changes only the scene's lighting and background (night vs day), in place, with no restart;
  - it is ambient only: no pointer or scroll interaction. It pauses when off-screen (IntersectionObserver) or when the tab is hidden;
  - it loads as a lazy island (`client:idle` / `client:visible`) after the page is usable;
  - **fallback decision:** before the dynamic Three.js import, the page checks viewport ≥ 768px, no `prefers-reduced-motion`, no Save-Data, and WebGL available. If any check fails, only the Backdrop fallback is shown and Three.js is never downloaded;
  - the **Backdrop fallback** is a static image in light and dark variants, also shown while the Backdrop loads.
- **External links:** open in a new tab with `rel="noopener noreferrer"`. Accessible names for Actions include the Project title.

## Testing Decisions

- A good test checks external behaviour through a module's public interface (inputs → resolved output or thrown error), not internal helpers or markup structure.
- **Project catalogue:** unit-tested, as the main deep module. Cases:
  - valid entries resolve;
  - missing required fields, bad URLs, a description over 200 characters, and Tech counts of 0 or 7 each throw a descriptive error;
  - duplicate `id`s and duplicate `order`s are rejected;
  - an entry with neither `repoUrl` nor `demoUrl` is rejected;
  - ordering follows `order` ascending;
  - Actions include GitHub only when `repoUrl` exists and Live demo only when `demoUrl` exists.
- **Profile content:** a light schema test: CTA present, the secondary CTA refers to an existing Profile link, at least one Skill group, and no empty groups.
- **Backdrop fallback decision:** the "should the Backdrop load?" check is a pure function of (viewport width, reduced motion, Save-Data, WebGL support) and is unit-tested across each fallback condition and the all-clear case.
- **Project card:** one component-level test, if the stack supports it cheaply. It checks that Actions render with the correct href, `target="_blank"` and accessible names, and that a missing Action renders no button.
- The Three.js scene itself is checked visually, not unit-tested.
- Prior art: none. This is a new repo, so these tests set the pattern (Vitest).

## Out of Scope

- A contact section or contact form (explicitly excluded).
- Posts/articles, tags, RSS, comments and search. This is a Portfolio, not a blog.
- A CMS or admin UI; content is edited as data in the repo.
- Analytics, newsletter and i18n.
- Per-Project detail pages; Project cards link out through their Actions only.
- Pulling Project data automatically from the GitHub API.
- A résumé download (deferred).
- Any 3D beyond the Backdrop (would reopen ADR-0001).
- Pointer or scroll interaction with the Backdrop.

## Further Notes

- The Owner needs to supply real content:
  - Project entries with screenshots and repo/demo URLs;
  - Skill groups, the narrative and the Personal background text;
  - Profile links (GitHub, LinkedIn);
  - the 1200×630 social preview image;
  - the light and dark Backdrop fallback images.
- The sugar maple outline should be traced from a public-domain botanical reference.
- Cloudflare Pages needs the `mymaples.com` custom domain and the `www` and `*.pages.dev` redirects set up in its dashboard. Only the Owner can do this.
