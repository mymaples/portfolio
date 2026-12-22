import { Window } from "happy-dom";
import { describe, expect, it } from "vitest";
import { initSiteMenu } from "./site-menu";

function setup({ open = true, keepsClosingPopover = true } = {}) {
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
  // The drawer's slide: finishes when the test says so.
  const slides: (() => void)[] = [];
  menu.getAnimations = () => [{ finished: new Promise<void>((resolve) => slides.push(resolve)) } as unknown as Animation];
  let onWiden: ((event: { matches: boolean }) => void) | undefined;
  const wide = {
    addEventListener: (_type: "change", listener: (event: { matches: boolean }) => void) => {
      onWiden = listener;
    },
  };
  initSiteMenu(menu, button, wide, keepsClosingPopover);
  const fire = (type: "beforetoggle" | "toggle", newState: "open" | "closed") => {
    if (type === "toggle") open = newState === "open";
    menu.dispatchEvent(Object.assign(new document.defaultView!.Event(type), { newState }) as unknown as Event);
  };
  const toggle = (newState: "open" | "closed") => fire("toggle", newState);
  return {
    menu,
    button,
    fire,
    toggle,
    finishSlide: async (which = slides.length - 1) => {
      slides[which]?.();
      await new Promise((resolve) => setTimeout(resolve));
    },
    hiddenCount: () => hidden,
    widen: (matches: boolean) => onWiden?.({ matches }),
  };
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

  // The link to this page loads nothing (lib/nav-press.ts cancels the click), so no new page takes the drawer away.
  describe("when a link in it is clicked", () => {
    const clickLink = (menu: HTMLElement, cancelled: boolean) => {
      const link = menu.ownerDocument.createElement("a");
      menu.append(link);
      if (cancelled) link.addEventListener("click", (event) => event.preventDefault());
      const { MouseEvent } = menu.ownerDocument.defaultView!;
      link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    };

    it("closes the menu if the click stays on this page", () => {
      const { menu, hiddenCount } = setup();
      clickLink(menu, true);
      expect(hiddenCount()).toBe(1);
    });

    it("leaves the menu open if the click loads a page", () => {
      const { menu, hiddenCount } = setup();
      clickLink(menu, false);
      expect(hiddenCount()).toBe(0);
    });

    it("leaves a closed menu alone: the inline nav", () => {
      const { menu, hiddenCount } = setup({ open: false });
      clickLink(menu, true);
      expect(hiddenCount()).toBe(0);
    });
  });

  it("does nothing where the browser has no Popover API", () => {
    const { document } = new Window();
    document.body.innerHTML = `<button data-menu-button></button><div id="site-menu"></div>`;
    const menu = document.getElementById("site-menu") as unknown as HTMLElement;
    Object.defineProperty(menu, "hidePopover", { value: undefined });
    let listened = false;
    const wide = { addEventListener: () => void (listened = true) };

    initSiteMenu(menu, document.querySelector("[data-menu-button]") as unknown as HTMLElement, wide, true);
    expect(listened).toBe(false);
  });

  // Safari drops a popover the moment it closes, so the drawer couldn't slide away there.
  describe("where the browser drops a closing popover at once", () => {
    it("keeps the drawer shown, marked as closing, until its slide ends", async () => {
      const { menu, fire, finishSlide } = setup({ keepsClosingPopover: false });

      fire("beforetoggle", "closed");
      expect(menu.hasAttribute("data-closing")).toBe(true);
      fire("toggle", "closed");
      expect(menu.hasAttribute("data-closing")).toBe(true);
      await finishSlide();
      expect(menu.hasAttribute("data-closing")).toBe(false);
    });

    it("drops the mark at once when the drawer opens again while closing", async () => {
      const { menu, fire, finishSlide } = setup({ keepsClosingPopover: false });

      fire("beforetoggle", "closed");
      fire("toggle", "closed");
      fire("beforetoggle", "open");
      expect(menu.hasAttribute("data-closing")).toBe(false);
      fire("toggle", "open");
      await finishSlide();
      expect(menu.hasAttribute("data-closing")).toBe(false);
    });

    it("keeps the mark through a second close, when the first slide was cut short", async () => {
      const { menu, fire, finishSlide } = setup({ keepsClosingPopover: false });

      fire("beforetoggle", "closed");
      fire("toggle", "closed");
      fire("beforetoggle", "open");
      fire("toggle", "open");
      fire("beforetoggle", "closed");
      fire("toggle", "closed");
      await finishSlide(0);
      expect(menu.hasAttribute("data-closing")).toBe(true);
      await finishSlide(1);
      expect(menu.hasAttribute("data-closing")).toBe(false);
    });
  });

  it("leaves the closing to the browser where it keeps a closing popover", () => {
    const { menu, fire } = setup({ keepsClosingPopover: true });

    fire("beforetoggle", "closed");
    expect(menu.hasAttribute("data-closing")).toBe(false);
  });
});
