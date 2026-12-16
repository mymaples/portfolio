/**
 * The site nav's links, worked out here so `SiteNav.astro` only renders them.
 * Pure module: no Astro runtime imports.
 */
export interface NavLink {
  label: string;
  href: string;
}

const HOME_PAGE = "/";
const PROJECTS_PAGE = "/projects/";
const CASE_LIBRARY_PAGE = "/scripts/";
const INFO_PAGE = "/info/";
const CONTACT_PAGE = "/contact/";

/**
 * Home (the Personal background), Projects, the Case library, the Info page and the Contact
 * page. The links are the same on every page, so the nav is the way home from anywhere.
 */
export function navLinks(): NavLink[] {
  return [
    { label: "Home", href: HOME_PAGE },
    { label: "Projects", href: PROJECTS_PAGE },
    { label: "Scripts", href: CASE_LIBRARY_PAGE },
    { label: "Info", href: INFO_PAGE },
    { label: "Contact", href: CONTACT_PAGE },
  ];
}

/**
 * Where a nav link stands relative to the page at `pathname`:
 * - `"page"`: the link goes to this page (a trailing slash makes no difference).
 * - `"section"`: this page sits under the link's page, as a Case page sits
 *   under the Case library. Home is never a section: every page sits under `/`.
 * - `undefined`: neither.
 */
export function currentState(href: string, pathname: string): "page" | "section" | undefined {
  const trim = (path: string) => (path.length > 1 ? path.replace(/\/+$/, "") : path);
  const link = trim(href);
  const page = trim(pathname);
  if (page === link) return "page";
  if (link !== HOME_PAGE && page.startsWith(`${link}/`)) return "section";
  return undefined;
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
