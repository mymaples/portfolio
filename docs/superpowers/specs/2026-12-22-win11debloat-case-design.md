# Win11Debloat Case: design

Status: approved by the Owner, 2026-12-22.

## Intent

A short page in the Case library that shows the general public how to remove Windows bloatware with [Win11Debloat](https://github.com/Raphire/Win11Debloat), a third-party tool (MIT). Asked for by the Owner on 2026-12-22, with the project's own one-line command and simple steps.

## Approaches

- **A. A Case with an optional steps section (chosen by the Owner, 2026-12-22).** Reuses the Case page, Copy and Download. Trade-off: the command sits at the bottom of the page.
- **B. A new Guide page type.** The command sits inside step 2. Trade-off: a new data format, page and tests for one page.
- **C. A Case that sends Visitors to the official ZIP.** Keeps ADR-0002 as it is. Trade-off: more steps, and not the command the Owner asked for.

The chosen look is preview A: https://claude.ai/artifact/P2vr1tn2ozJy5s7h9TEp5t (private to the Owner).

## What gets built

1. **Case:** `src/content/cases/win11debloat/`, with `case.json` and `win11debloat.ps1` (four comment lines, a blank line, the command). Text as in preview A, corrected against the tool's source after review. `changesSystem` and `needsAdmin` are true, no story, `order` 5.
2. **`howTo` (optional list of texts):** shown as numbered steps under "How to use it", above "Before you run it". Without it, a Case page does not change.
3. **`thirdParty` (optional, `{ name, author, url }`, https only):** shows who wrote the tool, with a link to it, and a line under the Fingerprint: "This checks this file only, not the version of Win11Debloat it downloads."
4. **Category:** `cleanup`, labelled "Windows cleanup".
5. **Script panel:** a Script of 10 lines or fewer starts open. Longer ones stay closed.
6. **Docs:** an exception in ADR-0002; Case, Category and Script updated in `GLOSSARY.md`.

Button names are written in quotes, because Case text supports inline code but not bold.

## The ADR-0002 exception

A Case may offer a one-line command only when it is the third-party project's own documented command, the Case names the author and links the source, and the page says that the code is downloaded fresh each time and is not covered by the Fingerprint. Our own Scripts still never use one.

## Not included

A Guide page type, screenshots, command-line parameters, and any change to noindex, the CTA or the other Cases.

## Before it goes live

On 2026-12-22 the Owner chose to publish without this check. The list still stands as what nobody has tried by running the tool; the text was checked against its source at release 2026.12.09.

The Case stays `draft: true`, so it shows in `npm run dev` only, until these are checked in a virtual machine or on a spare PC:

- The order of the steps, and that the button names match.
- “Custom Mode” starts with no apps ticked, and “Default Mode” ticks its own list.
- Both backup options are ticked by default.
- Nothing changes before "Apply Changes" is selected.
- Closing the window deletes the tool's program files, and keeps only logs, backups and saved settings.
- "Restore backup" undoes the settings.

## Tests

- Catalogue: `howTo` and `thirdParty` are accepted, may be left out, and are rejected when empty, malformed or not https; the new Category works.
- Page: the steps, credit and Fingerprint note show only when set; the short Script starts open.
- `npm run build`, `/code-review medium`, then a browser check at desktop and phone widths, in both themes, and on an existing Case that must look the same.
