# Glossary

## Portfolio

The owner's single-page personal site. It has three sections, in this order: Personal background, Projects, Interests. It has no posts.

_Avoid_: blog, website (when you mean this site specifically)

## Owner

The frontend developer the Portfolio presents, and the only person who edits its content.

## Visitor

Anyone reading the Portfolio: a recruiter, a hiring manager or a fellow developer.

## Personal background

The opening section: who the Owner is, ending in the CTA. Its nav label is "About".

_Avoid_: hero, intro, about section

## Photo

The Owner's picture, shown on the right of the Personal background, beside the text (above it on phones). It is optional and decorative: the name nearby already says who it is.

_Avoid_: avatar, headshot, profile picture

## Backdrop

The ambient, purely decorative animated scene behind the Personal background and the nav while the Visitor is at the top of the page. It never carries content.

_Avoid_: hero animation, background, canvas

## Backdrop fallback

The static image shown in place of the Backdrop: on small screens, when the Visitor prefers reduced motion or saves data, when the device can't render the Backdrop, and while the Backdrop loads.

## CTA

The call to action at the end of the Personal background. Its primary action takes the Visitor to the Projects section.

## Interests

The closing section: short phrases about what the Owner pursues outside their Projects, in the order written. Its nav label is "Interests". There is always at least one.

_Avoid_: hobbies, about me

## Profile link

A link to one of the Owner's profiles elsewhere, such as GitHub or LinkedIn. Each one is defined once; the CTA's secondary link refers to one by its id.

_Avoid_: social link, contact

## Project

A piece of the Owner's frontend work shown on the Portfolio. A Project links to something a Visitor can check: its source, a running deployment or both. Work with neither is not a Project.

## Project card

How a single Project is presented in the Projects section: its preview image, title, description, tech and actions.

## Action

A link on a Project card that leaves the Portfolio. There are two kinds: **GitHub** (the Project's source) and **Live demo** (the running deployment). A Project has an Action only if the link it needs exists.

_Avoid_: button (when you mean the concept rather than the widget)

## Tech

The technologies a Project was built with, listed on its Project card. Tech is free text.

_Avoid_: stack, tags
