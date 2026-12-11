/**
 * The site nav's links, worked out here so `SiteNav.astro` only renders them.
 * Pure module: no Astro runtime imports.
 */
export interface NavLink {
  label: string;
  href: string;
}

const PROJECTS_PAGE = "/projects/";
const CASE_LIBRARY_PAGE = "/scripts/";

/**
 * Projects and the Case library are pages of their own, so their links are the
 * same on every page. The Personal background has no link: it is the home page,
 * and every page off it (Projects, the Case library and each Case) has its own
 * "Back to portfolio" link.
 */
export function navLinks(): NavLink[] {
  return [
    { label: "Projects", href: PROJECTS_PAGE },
    { label: "Scripts", href: CASE_LIBRARY_PAGE },
  ];
}

/**
 * Projects used to be a section of the home page. Old links such
 * as `/#projects` reach the home page with that hash; this gives the page that
 * replaced the section, or `undefined` for any other hash.
 */
const MOVED_SECTIONS = new Map([
  ["#projects", PROJECTS_PAGE],
]);

export function movedSectionHref(hash: string): string | undefined {
  return MOVED_SECTIONS.get(hash);
}
