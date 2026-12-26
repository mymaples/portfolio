# Onboard demo on the Portfolio: design

Date: 2026-12-26. Status: the demo is online, and the Onboard card links to it.

## Goal

A Visitor opens the Projects page, presses **Live demo** on the Onboard card and tries the app with sample data. No account is needed.

## What the Visitor sees

1. The Onboard card has the same **Live demo** button as the other three Projects. Its picture, text and position stay the same.
2. The button opens `https://mymaples.github.io/onboard/` in a new tab.
3. The start screen has one button, **Start the demo**. The Visitor continues as Ben, a new joiner who is part-way through the checklist.
4. They can open materials, take quizzes and reset the demo. Their progress stays in their own browser.

## Where the demo lives

| Option | Decision |
|---|---|
| **The `mymaples/onboard` repo, on GitHub Pages** | Chosen by the Owner, who made the repo public on 2026-12-26. One repo, and no copying step |
| A separate public repo, `mymaples/onboard-demo` | The first plan, while `onboard` was private. Never created |
| The private `onboard` repo, on Cloudflare | Not needed once the repo was public |
| Inside the Portfolio, at `/demos/onboard/` | Turned down by the Owner |

## What changes

- **Portfolio:** one line in `src/data/projects.json`, the demo's address.
- **`onboard` repo:** `.github/workflows/publish-demo.yml`, on the `static-demo` branch. It publishes `demo/dist/` as it is. GitHub Pages can only publish a branch's top folder or `/docs` without one. Only `static-demo` is allowed to publish.

The Portfolio's security policy, build and other cards don't change.

## Going live

1. Publish the demo and check it at its public address. Done on 2026-12-26.
2. Then push the Portfolio, so the button never leads to a missing page. Done on 2026-12-26.
3. Check the button on the live Projects page.

## Updating the demo later

On the `static-demo` branch of `onboard`, rebuild the demo (`demo/README.md` there says how), commit `demo/dist/` and push. GitHub publishes it in under a minute. The address stays the same, so the Portfolio doesn't change.

Keep the `onboard` repo public: on GitHub's free plan, making it private takes the demo offline.
