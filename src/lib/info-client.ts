/**
 * Browser code for the Info page. Pure DOM: no Astro runtime imports, so it
 * is unit-testable in Vitest with happy-dom.
 */
import { setUpCopy } from "./case-library-client";

/**
 * Wires every `button[data-copy]` in one Solution to copy the command in its
 * own block. The Solution's one status line names the step, so copying a
 * second command changes the text and a screen reader announces it again.
 */
export function setUpSolutionCopy(
  solution: HTMLElement,
  clipboard: Pick<Clipboard, "writeText"> | undefined,
): void {
  const status = solution.querySelector<HTMLElement>("[role=status]");
  for (const button of solution.querySelectorAll<HTMLButtonElement>("button[data-copy]")) {
    const code = button.parentElement?.querySelector<HTMLElement>("pre code");
    if (!code) continue;
    const step = `the command in step ${button.dataset.step ?? ""}`.trimEnd();
    setUpCopy(button, code, status, clipboard, {
      copied: `Copied ${step}. Read it before you run it.`,
      failed: `Couldn’t copy ${step}. Select the text instead.`,
    });
  }
}
