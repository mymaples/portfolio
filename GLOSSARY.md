# Glossary

## Portfolio

The owner's single-page personal site. It has three sections, in this order: Personal background, Projects, Technical background. It has no posts.

_Avoid_: blog, website (when you mean this site specifically)

## Owner

The frontend developer the Portfolio presents, and the only person who edits its content.

## Visitor

Anyone reading the Portfolio: a recruiter, a hiring manager or a fellow developer.

## Personal background

The opening section: who the Owner is, ending in the CTA. Its nav label is "About".

_Avoid_: hero, intro, about section

## Backdrop

The ambient, purely decorative animated scene behind the Personal background and the nav while the Visitor is at the top of the page. It never carries content.

_Avoid_: hero animation, background, canvas

## Backdrop fallback

The static image shown in place of the Backdrop: on small screens, when the Visitor prefers reduced motion or saves data, when the device can't render the Backdrop, and while the Backdrop loads.

## CTA

The call to action at the end of the Personal background. Its primary action takes the Visitor to the Projects section.

## Profile link

A link to one of the Owner's profiles elsewhere, such as GitHub or LinkedIn. Each one is defined once and reused wherever the Portfolio points to the Owner's profiles: the CTA's secondary link and the footer.

_Avoid_: social link, contact

## Project

A piece of the Owner's frontend work shown on the Portfolio. A Project links to something a Visitor can check: its source, a running deployment or both. Work with neither is not a Project.

## Project card

How a single Project is presented in the Projects section: its preview image, title, description, tech and actions.

## Action

A link on a Project card that leaves the Portfolio. There are two kinds: **GitHub** (the Project's source) and **Live demo** (the running deployment). A Project has an Action only if the link it needs exists.

_Avoid_: button (when you mean the concept rather than the widget)

## Tech

The technologies a Project was built with, listed on its Project card. Tech is free text, separate from Skills.

_Avoid_: stack, tags

## Technical background

The section that describes the Owner's skills: a short narrative plus Skill groups. Its nav label is "Skills".

_Avoid_: skills section, tech stack

## Skill group

A named set of Skills in the Technical background, such as "Languages" or "Testing".

## Skill

A single technology or practice the Owner claims, listed within a Skill group. Skills are not linked to a Project's Tech.
