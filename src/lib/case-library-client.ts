/** "3 cases", or "Showing 3 cases" once a filter is applied. */
export function caseCountText(shown: number, filtered: boolean): string {
  const noun = shown === 1 ? "1 case" : `${shown} cases`;
  return filtered ? `Showing ${noun}` : noun;
}

/**
 * Shows the filter bar, which waits unseen in its place until now, and makes
 * its `button[data-filter]` chips filter the `cards` by their `data-category`
 * ("all" matches every card). Updates `aria-pressed` on the chips and the text
 * of `count`. One click listener on the bar; text is written with textContent
 * only.
 */
export function setUpFilters(bar: HTMLElement, cards: HTMLElement[], count: HTMLElement | null): void {
  const chips = Array.from(bar.querySelectorAll<HTMLButtonElement>("button[data-filter]"));
  bar.removeAttribute("data-waiting");

  bar.addEventListener("click", (event) => {
    const target = event.target as Element | null;
    const chip = target && typeof target.closest === "function" ? target.closest("button[data-filter]") : null;
    if (!chip) return;

    const filter = chip.getAttribute("data-filter");
    for (const other of chips) other.setAttribute("aria-pressed", String(other === chip));

    let shown = 0;
    for (const card of cards) {
      const match = filter === "all" || card.getAttribute("data-category") === filter;
      card.hidden = !match;
      if (match) shown += 1;
    }
    if (count) count.textContent = caseCountText(shown, filter !== "all");
  });
}

/** What the Copy status line says after a copy works or fails. */
export interface CopyMessages {
  copied: string;
  failed: string;
}

/** The Case page's wording while the Script's panel is closed, so the Visitor may not have read it. */
const CLOSED_SCRIPT_MESSAGES: CopyMessages = {
  copied: "Copied. Paste it into a text editor and read it before you run it.",
  failed: "Couldn’t copy. Open “Show the full script” and select the text instead.",
};

/** The Case page's wording while the panel is open: a short Script starts that way. */
const OPEN_SCRIPT_MESSAGES: CopyMessages = {
  copied: "Copied. Read it before you run it.",
  failed: "Couldn’t copy. Select the text of the script below instead.",
};

/**
 * Shows the Copy button only when a clipboard exists (pass `undefined` when
 * the page is not a secure context). Clicking writes the text of `code` and
 * reports the outcome in `status`, in the words of `messages`, or in the Case
 * page's own when none are given.
 */
export function setUpCopy(
  button: HTMLButtonElement,
  code: HTMLElement,
  status: HTMLElement | null,
  clipboard: Pick<Clipboard, "writeText"> | undefined,
  messages?: CopyMessages,
): void {
  if (!clipboard) return;
  button.hidden = false;

  button.addEventListener("click", () => {
    const words = messages ?? (code.closest("details[open]") ? OPEN_SCRIPT_MESSAGES : CLOSED_SCRIPT_MESSAGES);
    clipboard.writeText(code.textContent ?? "").then(
      () => {
        if (status) status.textContent = words.copied;
      },
      () => {
        if (status) status.textContent = words.failed;
      },
    );
  });
}
