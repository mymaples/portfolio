# Info page (资讯分享) design

Date: 2026-12-16. Status: approved by the Owner (2026-12-16), with layout B.

## Intent

Visitors to the Portfolio see the IT news the Owner follows. The Owner shares links to Articles on other platforms. Each Article shows on the Info page at `/info/`; a click opens the full Article on its own site, in a new tab.

## Goals

- One page, `/info/`, listing Articles newest first.
- Each Article shows its original title, its source platform, the date the Owner shared it and, optionally, a one-line note from the Owner.
- Adding an Article is cheap: the Owner pastes a link into `.scratch/info/requests.md` and tells Claude, who fills in the rest.

## Non-goals

- No copy of the Article's text on the Portfolio: the Visitor reads it at the source.
- No thumbnails, categories, search or feed for now.
- No comments, likes or counters.

## Anti-goals

- Any request to a third party from the page (feeds, thumbnails, embeds, analytics). ADR-0002 and the Content Security Policy rule these out.
- Calling Articles "posts": the Portfolio has no posts.

## Constraints

- Static Astro site; content checked at build time, like Projects (`src/lib/project-catalogue.ts`).
- Page text is English. Article titles stay in their original language, often Chinese, so they match the page they open. Notes are English.
- Outbound links use `target="_blank"` and `rel="noopener noreferrer"`, and their accessible name says they open a new tab.

## Approaches

1. **Build-time JSON, checked by a pure catalogue module (chosen).** `src/data/info.json`, loaded as a collection and checked by `src/lib/info-catalogue.ts`. Same shape as Projects, so nothing new to learn, and a bad entry fails the build.
2. One Markdown file per Article in a content collection. More files and front matter for four short fields; no gain.
3. Fetch feeds or link previews at runtime. Breaks ADR-0002 and the CSP; ruled out.

## Decided

- Route `/info/`, nav label "Info", after Scripts.
- Fields: `id`, `title`, `url` (https only), `source`, `sharedOn` (`YYYY-MM-DD`), optional `note` (at most 160 characters). Duplicate `id` or `url` fails the build.
- Newest first by `sharedOn`. Indexed by search engines, like Projects.
- Titles containing Chinese text carry `lang="zh"`.
- Enter transition: the calm rise used by Projects and the Case library.
- Empty state: "Nothing shared yet."
- Layout B, "Index" (chosen from `playground/info-page/` on branch `prototype/info-page`): one column with quiet dividers; the date in a left column from 640px up, above the title on phones; title, then source, then the note; a small arrow on the right. The whole row is one link, and its accessible name ends "(opens in a new tab)".

## Left to the builder

- Intro line wording under the heading.
- Display date format, matching the rest of the site.
