# Glossary

## Portfolio

The owner's personal site: a home page, a Projects page at `/projects/`, the Case library, the Info page and the Contact page. The home page is the Personal background. It has no posts.

_Avoid_: blog, website (when you mean this site specifically)

## Owner

The IT Support Engineer the Portfolio presents, and the only person who edits its content.

## Visitor

Anyone reading the Portfolio: a recruiter, a hiring manager, a fellow developer or a potential client.

## Personal background

The home page's content: who the Owner is, ending in the CTA. The nav's "Home" link leads to it from every page.

_Avoid_: hero, intro, about section

## Photo

The Owner's picture, shown on the right of the Personal background, beside the text (above it on phones). It is optional and decorative: the name nearby already says who it is.

_Avoid_: avatar, headshot, profile picture

## Entrance

How the Personal background arrives when the home page loads: the name rises word by word, the headline follows, a short maple rule draws under them, then the Photo, intro and CTA fade in. With reduced motion there is none. The Backdrop's own fade-in is not part of it.

_Avoid_: intro animation, hero animation

## Backdrop

The ambient, purely decorative animated scene behind the Personal background, including the nav at its top. It never carries content. Most of the year it shows falling maple leaves; in Winter it shows falling snow (ADR-0003). Both are Canvas 2D scenes (ADR-0004).

## Winter

December, January and February, by the Visitor's local date: when the Backdrop shows snow instead of leaves.

_Avoid_: season (for the rest of the year, say "the leaves")

_Avoid_: hero animation, background, canvas

## Backdrop fallback

The static image shown in place of the Backdrop: when the Visitor prefers reduced motion or saves data, and when a scene fails to load. Phones get the scene, not the image. Where a scene is expected, a plain sky stands in while it loads.

## CTA

The call to action at the end of the Personal background. Its primary action takes the Visitor to the Projects page.

## Profile link

A link to one of the Owner's profiles elsewhere, such as GitHub or LinkedIn. Each one is defined once; the CTA's secondary link refers to one by its id.

_Avoid_: social link, contact

## Project

A piece of software the Owner built, shown on the Portfolio. A Project links to its running deployment when it has one.

## Project card

How a single Project is presented on the Projects page (`/projects/`): its preview image, title, description, Tech and Action.

## Action

The link on a Project card that leaves the Portfolio: **Live demo**, the running deployment. A Project with no deployment has no Action. Project cards never link to source code; the Owner's GitHub is a Profile link.

_Avoid_: button (when you mean the concept rather than the widget)

## Tech

The technologies a Project was built with, listed on its Project card. Tech is free text.

_Avoid_: stack, tags

## Case

A real IT problem the Owner solved, with its Script. Its story is told as symptom, how it was tracked down and result; a Case may be published before its story is written, and then shows its Script and safety notes only. A Case is a folder of content: `case.json` and one Script.

A Case may instead present a Third-party tool the Owner recommends, with numbered steps for using it.

_Avoid_: ticket, example

## Case library

The part of the Portfolio at `/scripts/`: every Case, with a page per Case. Its nav label is "Scripts".

_Avoid_: script library, blog

## Case CTA

The panel that ends every Case's page: "Have a similar problem?", with a link to the Contact page. The home page's own is the CTA.

_Avoid_: banner, contact section

## Case card

How a single Case is presented in the Case library: its Category, title, outcome (once written), summary and tags, linking to the Case's page.

## Category

The kind of IT problem a Case is about: Network, Printing, Windows Update, Login & accounts, Diagnostics or Windows cleanup. Each Case has exactly one. The Case library offers filter chips by Category once its Cases span two or more.

_Avoid_: topic, type

## Script

The one `.ps1` or `.sh` file that belongs to a Case. A Visitor can read, copy and download it. In a Case about a Third-party tool, it holds that project's own command.

_Avoid_: snippet, tool

## Third-party tool

A tool someone other than the Owner made, such as Win11Debloat, that a Case's Script downloads and opens. The Case's page names its author, links its source and says the Owner did not write it.

_Avoid_: external tool, app

## Fingerprint

The SHA-256 shown for a Script, so a Visitor can check that the file they downloaded is the one on the page. It is computed from the same bytes as the download.

_Avoid_: checksum, hash (in copy shown to Visitors)

## Info page

The part of the Portfolio at `/info/`: IT news the Owner has been reading, as a list of Articles, newest first. Its nav label is "Info".

_Avoid_: news feed, blog

## Article

A piece of IT news on another site that the Owner shares on the Info page: its original title, its source, the date the Owner shared it and, optionally, a one-line note from the Owner. It links to the full text on its own site, in a new tab; the Portfolio keeps no copy of it. It may have a Solution.

_Avoid_: post, news item, link

## Solution

The Owner's short fix for the problem an Article reports: up to eight numbered steps in plain English, any of which may carry a command the Visitor can copy. It is optional, written on the Info page under its Article, and opens from "View solution". The Owner writes it; Claude never invents one.

_Avoid_: workaround, answer, guide

## Contact page

The part of the Portfolio at `/contact/`: how to reach the Owner, by email or through a Profile link. Contact details only, with no form. Its nav label is "Contact".

_Avoid_: contact form, contact section

## Site menu

Below 640px, the drawer that holds the nav's links. The Menu button at the top left opens it; it slides in from the left over the dimmed page. From 640px up the links sit inline in the nav and there is no Site menu.

_Avoid_: hamburger menu, sidebar
