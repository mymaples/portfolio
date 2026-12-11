/**
 * The site nav's links, worked out here so `SiteNav.astro` only renders them.
 * Pure module: no Astro runtime imports.
 */
export interface NavLink {
  label: string;
  href: string;
}

/**
 * On the home page the section links jump within the page; on other pages they
 * go back to the home page's sections. The Case library is a page of its own,
 * so its link is the same everywhere.
 */
export function navLinks({ home }: { home: boolean }): NavLink[] {
  const prefix = home ? "" : "/";
  return [
    { label: "About", href: `${prefix}#about` },
    { label: "Projects", href: `${prefix}#projects` },
    { label: "Interests", href: `${prefix}#interests` },
    { label: "Scripts", href: "/scripts/" },
  ];
}
