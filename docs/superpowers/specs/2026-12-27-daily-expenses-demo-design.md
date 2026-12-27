# Daily Expenses demo on the Portfolio: design

Date: 2026-12-27. Status: the demo is online, and the Daily Expenses card links to it.

## Goal

A Visitor opens the Projects page, presses **Live demo** on the Daily Expenses card and tries the app with sample data. No account is needed.

Before this, the button opened the Owner's real app. Its sign-ups are off, so a Visitor got stuck at the sign-in screen.

## What the Visitor sees

1. The Daily Expenses card, with the same picture, text and position as before. Only its link is new.
2. The button opens `https://mymaples.github.io/daily-expenses/demo/` in a new tab.
3. The app's Add screen, already filled with sample spending. There is no start screen.
4. A line at the top, "Demo with sample data. Changes stay in this tab.", with a **Reset** button.
5. Everything works except the password and signing out, which need a real account, and the CSV backup, which the Owner took out of the demo on 2026-12-27. All three are hidden. Changes survive a reload and are gone when the tab is closed.

## How the demo is built

| Option | Decision |
|---|---|
| **A separate page, `demo/`, in the `mymaples/daily-expenses` repo** | Chosen by the Owner. It runs the real app's code and styles over a stand-in for Supabase, and the real app isn't changed |
| A `?demo` switch in the real app | Would put demo code in the app the Owner uses every day |
| A shared Supabase demo account | Public login, everyone edits the same data, and the free project pauses after a week without use |

## What changes

- **Portfolio:** one line in `src/data/projects.json`, the demo's address. The glossary now says a Live demo may use sample data.
- **`daily-expenses` repo:** the `demo/` folder and a "Demo" section in its `README.md`. GitHub Pages already publishes that repo's `main` branch.

The Portfolio's security policy, build and other cards don't change. The real app stays at `https://mymaples.github.io/daily-expenses/`.

## Going live

1. Push `daily-expenses` and check the demo at its public address. Done on 2026-12-27.
2. Then push the Portfolio, so the button never leads to a missing page. Done on 2026-12-27.
3. Check the button on the live Projects page.

## Updating the demo later

The demo picks up changes to the app's `app.js` and `style.css` by itself. After changing the app's `index.html`, or using a new Supabase call, follow "Demo" in the `daily-expenses` README. The address stays the same, so the Portfolio doesn't change.
