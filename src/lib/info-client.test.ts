import { Window } from "happy-dom";
import { describe, expect, it } from "vitest";
import { setUpSolutionCopy } from "./info-client";

function solutionFixture() {
  const window = new Window();
  const document = window.document;
  document.body.innerHTML = `
    <details data-solution open>
      <ol>
        <li><p>Open PowerShell.</p></li>
        <li><p>Stop:</p><div><pre><code>Stop-Service Spooler</code></pre><button type="button" hidden data-copy data-step="2">Copy</button></div></li>
        <li><p>Start:</p><div><pre><code>Start-Service Spooler</code></pre><button type="button" hidden data-copy data-step="3">Copy</button></div></li>
      </ol>
      <p role="status" aria-live="polite"></p>
    </details>`;
  const solution = document.querySelector("[data-solution]") as unknown as HTMLElement;
  const buttons = Array.from(document.querySelectorAll("button")) as unknown as HTMLButtonElement[];
  const status = document.querySelector("[role=status]") as unknown as HTMLElement;
  return { solution, buttons, status };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("setUpSolutionCopy", () => {
  it("leaves every Copy button hidden without a clipboard", () => {
    const { solution, buttons } = solutionFixture();
    setUpSolutionCopy(solution, undefined);
    expect(buttons.every((b) => b.hasAttribute("hidden"))).toBe(true);
  });

  it("copies each button's own command", async () => {
    const { solution, buttons } = solutionFixture();
    const written: string[] = [];
    setUpSolutionCopy(solution, { writeText: async (text: string) => void written.push(text) });
    buttons[1]!.click();
    buttons[0]!.click();
    await flush();
    expect(written).toEqual(["Start-Service Spooler", "Stop-Service Spooler"]);
  });

  it("names the step in the status line, so a second copy is announced too", async () => {
    const { solution, buttons, status } = solutionFixture();
    setUpSolutionCopy(solution, { writeText: async () => {} });
    buttons[0]!.click();
    await flush();
    expect(status.textContent).toBe("Copied the command in step 2. Read it before you run it.");
    buttons[1]!.click();
    await flush();
    expect(status.textContent).toBe("Copied the command in step 3. Read it before you run it.");
  });

  it("says when the copy fails", async () => {
    const { solution, buttons, status } = solutionFixture();
    setUpSolutionCopy(solution, { writeText: () => Promise.reject(new Error("denied")) });
    buttons[0]!.click();
    await flush();
    expect(status.textContent).toBe("Couldn’t copy the command in step 2. Select the text instead.");
  });
});
