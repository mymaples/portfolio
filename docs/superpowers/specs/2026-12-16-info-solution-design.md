# View solution on Info Articles: design

Date: 2026-12-16. Size: a small change. Status: approved by the Owner (layout chosen in the playground).

## Intent

The Owner wants a Visitor reading an Article about an IT problem to see how to fix it, right on the Info page. It shows the Owner's hands-on skill next to the news they share.

## Owner's decisions

- The Solution is a **short fix written on `/info/`**, shown in the Article's row. There is no new page and no link to another site.
- A Solution is **numbered steps in plain English**. A step may carry a **command**, shown in a code block with a **Copy** button.
- A Solution is **optional**. Only rows with one show "View solution". Rows without one look as they do today.
- Layout **A · Below** from `playground/info-solution/` (branch `prototype/info-solution`). A quiet accent-coloured "View solution ⌄" sits under the source and note, and the steps open below it in the title column. There is no animation.

## Approaches considered

- **A · Below** (chosen): a text control under the row. It is the quietest, and the row keeps its look.
- B · Side pill: a pill at the right of the row. It is more visible, but it moves the arrow and needs different rules on phones.
- C · Panel: a tinted strip that slides open. It is the heaviest look, and its animation uses CSS that Safari may not support yet.

## Design

- **Data:** `src/data/info.json` gains an optional `solution`: 1–8 steps. Each step has `text` (required, at most 240 characters; backtick pairs mark inline code) and an optional `command` (at most 20 lines, copied exactly, except blank lines before and after it: a command that ends in a line break would run as soon as it is pasted). Unknown fields fail the build, as now.
- **Markup:** each row stays one `<li>`. The Article link keeps the date, title, source, note and arrow, and still opens a new tab. A native `<details>` follows the link, outside it. Its `<summary>` reads "View solution"; hidden text adds "for <title>", so a screen reader can tell several apart. It opens without JavaScript and by keyboard, and screen readers announce whether it is open.
- **Fix body:** an `<ol>` of steps. Step text uses `InlineCode.astro`. Each command is a `<pre><code>`, with a Copy button at its top right; the block leaves room above the command, so the button never covers it. Copy buttons start `hidden` and are shown only when the clipboard can be used (`setUpCopy`, `src/lib/case-library-client.ts`). Each Solution has one status line, which names the step: "Copied the command in step 2. Read it before you run it." A second copy changes the text, so it is announced too (`setUpSolutionCopy`, `src/lib/info-client.ts`).
- **Content workflow:** `.scratch/info/requests.md` gains an optional "解决方案" field. Claude writes the steps in English, copies commands exactly, and never invents a Solution.

## Non-goals

- No Solution page, no search, no syntax colouring in commands.
- No change to the page's enter transition.

## Left to the builder

- Exact spacing, matched to the playground.
