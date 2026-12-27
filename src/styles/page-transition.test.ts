import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("./global.css", import.meta.url), "utf8");
const projectsPage = readFileSync(new URL("../pages/projects/index.astro", import.meta.url), "utf8");
const caseLibraryPage = readFileSync(new URL("../pages/scripts/index.astro", import.meta.url), "utf8");
const casePage = readFileSync(new URL("../pages/scripts/[slug]/index.astro", import.meta.url), "utf8");
const infoPage = readFileSync(new URL("../pages/info/index.astro", import.meta.url), "utf8");
const contactPage = readFileSync(new URL("../pages/contact/index.astro", import.meta.url), "utf8");

describe("page change transitions", () => {
  it("opt every page in only when reduced motion is off, tagged page-enter", () => {
    const optIn = css.match(
      /@media \(prefers-reduced-motion: no-preference\) \{\s*@view-transition \{([^}]*)\}\s*\}/,
    );
    expect(optIn).not.toBeNull();
    expect(optIn?.[1]).toMatch(/navigation:\s*auto;/);
    expect(optIn?.[1]).toMatch(/types:\s*page-enter;/);
    // Exactly one opt-in, the one above.
    expect(css.match(/@view-transition\s*\{/g)).toHaveLength(1);
  });

  it("swap pages at once by default, with every part's animation off", () => {
    expect(css).toMatch(
      /:root:active-view-transition-type\(page-enter\)::view-transition-group\(\*\),\s*:root:active-view-transition-type\(page-enter\)::view-transition-old\(\*\),\s*:root:active-view-transition-type\(page-enter\)::view-transition-new\(\*\)\s*\{\s*animation: none;/,
    );
  });

  it("show the hand cursor over a highlighted nav link, which the browser can't find meanwhile", () => {
    expect(css).toMatch(
      /:root:active-view-transition-type\(page-enter\):has\(\[data-site-nav\] a\[data-pressed\]\)\s*\{\s*cursor: pointer;/,
    );
  });

  it("animate only on the Projects page, which marks its card list", () => {
    expect(projectsPage).toContain("<ul data-projects-page");
    expect(projectsPage).toMatch(/:has\(\[data-projects-page\]\)::view-transition-new\(root\)/);
  });

  it("animate on the Case library list page, which marks its intro, and not on a Case's page", () => {
    expect(caseLibraryPage).toMatch(/<p data-case-library-intro/);
    expect(caseLibraryPage).toMatch(/:has\(\[data-case-library-intro\]\)::view-transition-new\(root\)/);
    expect(caseLibraryPage).toMatch(/:has\(\[data-case-library-intro\]\)::view-transition-old\(\*\)/);
    expect(casePage).not.toMatch(/view-transition/);
  });

  it("animate on the Info page, which marks its intro", () => {
    expect(infoPage).toMatch(/<p data-info-intro/);
    expect(infoPage).toMatch(/:has\(\[data-info-intro\]\)::view-transition-new\(root\)/);
    expect(infoPage).toMatch(/:has\(\[data-info-intro\]\)::view-transition-old\(\*\)/);
  });

  it("animate on the Contact page, which marks its intro", () => {
    expect(contactPage).toMatch(/<p data-contact-intro/);
    expect(contactPage).toMatch(/:has\(\[data-contact-intro\]\)::view-transition-new\(root\)/);
    expect(contactPage).toMatch(/:has\(\[data-contact-intro\]\)::view-transition-old\(\*\)/);
  });
});
