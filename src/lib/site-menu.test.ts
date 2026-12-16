import { Window } from "happy-dom";
import { describe, expect, it } from "vitest";
import { initSiteMenu } from "./site-menu";

function setup({ open = true } = {}) {
  const { document } = new Window();
  document.body.innerHTML = `
    <button data-menu-button aria-expanded="false" popovertarget="site-menu"></button>
    <div id="site-menu" popover></div>`;
  const menu = document.getElementById("site-menu") as unknown as HTMLElement;
  const button = document.querySelector("[data-menu-button]") as unknown as HTMLElement;
  let hidden = 0;
  menu.hidePopover = () => {
    hidden++;
  };
  Object.defineProperty(menu, "matches", { value: (selector: string) => selector === ":popover-open" && open });
  let onWiden: ((event: { matches: boolean }) => void) | undefined;
  const wide = {
    addEventListener: (_type: "change", listener: (event: { matches: boolean }) => void) => {
      onWiden = listener;
    },
  };
  initSiteMenu(menu, button, wide);
  const toggle = (newState: "open" | "closed") =>
    menu.dispatchEvent(Object.assign(new document.defaultView!.Event("toggle"), { newState }) as unknown as Event);
  return { button, toggle, hiddenCount: () => hidden, widen: (matches: boolean) => onWiden?.({ matches }) };
}

describe("Site menu", () => {
  it("tells assistive tech whether the menu is open", () => {
    const { button, toggle } = setup();

    toggle("open");
    expect(button.getAttribute("aria-expanded")).toBe("true");
    toggle("closed");
    expect(button.getAttribute("aria-expanded")).toBe("false");
  });

  it("closes the menu when the screen widens to the inline nav", () => {
    const { widen, hiddenCount } = setup();

    widen(false);
    expect(hiddenCount()).toBe(0);
    widen(true);
    expect(hiddenCount()).toBe(1);
  });

  it("leaves a closed menu alone when the screen widens", () => {
    const { widen, hiddenCount } = setup({ open: false });

    widen(true);
    expect(hiddenCount()).toBe(0);
  });

  it("does nothing where the browser has no Popover API", () => {
    const { document } = new Window();
    document.body.innerHTML = `<button data-menu-button></button><div id="site-menu"></div>`;
    const menu = document.getElementById("site-menu") as unknown as HTMLElement;
    Object.defineProperty(menu, "hidePopover", { value: undefined });
    let listened = false;
    const wide = { addEventListener: () => void (listened = true) };

    initSiteMenu(menu, document.querySelector("[data-menu-button]") as unknown as HTMLElement, wide);
    expect(listened).toBe(false);
  });
});
