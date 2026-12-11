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
 * The Personal background is on the home page: on the home page its link jumps
 * within the page; on other pages it goes back to the home page. Projects and
 * the Case library are pages of their own, so their links are the same
 * everywhere.
 */
export function navLinks({ home }: { home: boolean }): NavLink[] {
  return [
    { label: "About", href: home ? "#about" : "/#about" },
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
