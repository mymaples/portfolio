import { Window } from "happy-dom";
import { describe, expect, it } from "vitest";
import { caseCountText, setUpCopy, setUpFilters } from "./case-library-client";

function filterFixture() {
  const window = new Window();
  const document = window.document;
  document.body.innerHTML = `
    <div data-filter-bar data-waiting role="group">
      <button type="button" data-filter="all" aria-pressed="true">All</button>
      <button type="button" data-filter="network" aria-pressed="false">Network</button>
      <button type="button" data-filter="updates" aria-pressed="false">Updates</button>
    </div>
    <ul>
      <li data-category="network">a</li>
      <li data-category="updates">b</li>
      <li data-category="updates">c</li>
    </ul>
    <p role="status">3 cases</p>`;
  const bar = document.querySelector("[data-filter-bar]") as unknown as HTMLElement;
  const cards = Array.from(document.querySelectorAll("li")) as unknown as HTMLElement[];
  const count = document.querySelector("[role=status]") as unknown as HTMLElement;
  const chip = (name: string) =>
    document.querySelector(`button[data-filter=${name}]`) as unknown as HTMLButtonElement;
  return { bar, cards, count, chip };
}

describe("caseCountText", () => {
  it("counts unfiltered", () => {
    expect(caseCountText(1, false)).toBe("1 case");
    expect(caseCountText(3, false)).toBe("3 cases");
  });
  it("counts filtered", () => {
    expect(caseCountText(1, true)).toBe("Showing 1 case");
    expect(caseCountText(3, true)).toBe("Showing 3 cases");
  });
});

describe("setUpFilters", () => {
  it("shows the bar once its chips work", () => {
    const { bar, cards, count } = filterFixture();
    setUpFilters(bar, cards, count);
    expect(bar.hasAttribute("data-waiting")).toBe(false);
  });

  it("filters to the clicked category", () => {
    const { bar, cards, count, chip } = filterFixture();
    setUpFilters(bar, cards, count);
    chip("updates").click();
    expect(cards.map((c) => c.hasAttribute("hidden"))).toEqual([true, false, false]);
    expect(chip("updates").getAttribute("aria-pressed")).toBe("true");
    expect(chip("all").getAttribute("aria-pressed")).toBe("false");
    expect(chip("network").getAttribute("aria-pressed")).toBe("false");
    expect(count.textContent).toBe("Showing 2 cases");
  });

  it("shows everything for all", () => {
    const { bar, cards, count, chip } = filterFixture();
    setUpFilters(bar, cards, count);
    chip("updates").click();
    chip("all").click();
    expect(cards.every((c) => !c.hasAttribute("hidden"))).toBe(true);
    expect(chip("all").getAttribute("aria-pressed")).toBe("true");
    expect(count.textContent).toBe("3 cases");
  });

  it("works without a count element", () => {
    const { bar, cards, chip } = filterFixture();
    setUpFilters(bar, cards, null);
    chip("network").click();
    expect(cards[0]!.hasAttribute("hidden")).toBe(false);
    expect(cards[1]!.hasAttribute("hidden")).toBe(true);
  });
});

function copyFixture() {
  const window = new Window();
  const document = window.document;
  document.body.innerHTML = `<button type="button" hidden>Copy</button><pre>echo hi\n</pre><p role="status"></p>`;
  return {
    button: document.querySelector("button") as unknown as HTMLButtonElement,
    code: document.querySelector("pre") as unknown as HTMLElement,
    status: document.querySelector("p") as unknown as HTMLElement,
  };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("setUpCopy", () => {
  it("leaves the button hidden without a clipboard", () => {
    const { button, code, status } = copyFixture();
    setUpCopy(button, code, status, undefined);
    expect(button.hasAttribute("hidden")).toBe(true);
  });

  it("copies the code and reports success", async () => {
    const { button, code, status } = copyFixture();
    const written: string[] = [];
    setUpCopy(button, code, status, {
      writeText: async (text: string) => {
        written.push(text);
      },
    });
    expect(button.hasAttribute("hidden")).toBe(false);
    button.click();
    await flush();
    expect(written).toEqual(["echo hi\n"]);
    expect(status.textContent).toBe("Copied. Paste it into a text editor and read it before you run it.");
  });

  it("reports failure when the clipboard rejects", async () => {
    const { button, code, status } = copyFixture();
    setUpCopy(button, code, status, { writeText: () => Promise.reject(new Error("denied")) });
    button.click();
    await flush();
    expect(status.textContent).toBe("Couldn’t copy. Open “Show the full script” and select the text instead.");
  });

  it("doesn’t send the Visitor to a text editor or a closed panel when the Script is already open", async () => {
    const ok = copyFixture();
    const denied = copyFixture();
    for (const { code } of [ok, denied]) {
      const panel = code.ownerDocument.createElement("details");
      panel.setAttribute("open", "");
      code.replaceWith(panel);
      panel.append(code);
    }
    setUpCopy(ok.button, ok.code, ok.status, { writeText: async () => {} });
    setUpCopy(denied.button, denied.code, denied.status, { writeText: () => Promise.reject(new Error("denied")) });
    ok.button.click();
    denied.button.click();
    await flush();
    expect(ok.status.textContent).toBe("Copied. Read it before you run it.");
    expect(denied.status.textContent).toBe("Couldn’t copy. Select the text of the script below instead.");
  });

  it("reports in the words it is given, for pages other than a Case", async () => {
    const messages = { copied: "Copied. Read it before you run it.", failed: "Couldn’t copy. Select the text instead." };
    const ok = copyFixture();
    setUpCopy(ok.button, ok.code, ok.status, { writeText: async () => {} }, messages);
    ok.button.click();
    await flush();
    expect(ok.status.textContent).toBe(messages.copied);

    const denied = copyFixture();
    setUpCopy(denied.button, denied.code, denied.status, { writeText: () => Promise.reject(new Error("denied")) }, messages);
    denied.button.click();
    await flush();
    expect(denied.status.textContent).toBe(messages.failed);
  });
});
