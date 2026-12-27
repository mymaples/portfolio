import { Window } from "happy-dom";
import { afterEach, describe, expect, it } from "vitest";
import { NAV_PRESS_STORAGE_KEY, initNavPress, navPressInitScript } from "./nav-press";

/**
 * A page with the site nav. `stored` is the href a click on the previous page
 * saved, if any. Nothing runs until the test calls `runInline` (the inline
 * script, before first paint) and `init` (the module script, after parsing).
 */
function page(stored: string | null = null) {
  const window = new Window({ url: "https://example.com/projects/" });
  const { document } = window;
  document.body.innerHTML = `
    <header data-site-nav>
      <a href="/">Home</a><a href="/projects/">Projects</a>
      <button data-theme-toggle>Theme</button>
    </header>
    <main>
      <a href="/scripts/a-case/"><span>A Case</span></a>
      <a href="mailto:someone@example.com">Email</a>
      <a href="https://example.org/" target="_blank">Elsewhere</a>
      <a href="/a-script.ps1" download>Download</a>
    </main>`;
  const storage = window.sessionStorage as unknown as Storage;
  if (stored !== null) storage.setItem(NAV_PRESS_STORAGE_KEY, stored);
  const $ = (s: string) => document.querySelector(s)!;
  const pressed = (s: string) => $(s).hasAttribute("data-pressed");
  const runInline = (sessionStorage: Pick<Storage, "getItem"> = storage) =>
    new Function("document", "sessionStorage", navPressInitScript)(document, sessionStorage);
  const init = () => initNavPress($("[data-site-nav]") as unknown as Element, () => storage);
  return { window, document, storage, $, pressed, runInline, init };
}

const move = (w: Window, target: { dispatchEvent(e: unknown): boolean }) =>
  target.dispatchEvent(new w.PointerEvent("pointermove", { bubbles: true }));

const click = (w: Window, target: { dispatchEvent(e: unknown): boolean }, init: Record<string, boolean> = {}) =>
  target.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true, ...init }));

describe("Nav press highlight", () => {
  it("keeps the clicked link highlighted on the page it loads", () => {
    const { init, pressed } = page("/projects/");
    init();
    expect(pressed('a[href="/projects/"]')).toBe(true);
    expect(pressed('a[href="/"]')).toBe(false);
  });

  it("keeps it while the cursor moves over the link", () => {
    const { window, init, $, pressed } = page("/projects/");
    init();
    move(window, $('a[href="/projects/"]'));
    expect(pressed('a[href="/projects/"]')).toBe(true);
  });

  it("clears it when the cursor leaves the link", () => {
    const { window, init, $, pressed } = page("/projects/");
    init();
    $('a[href="/projects/"]').dispatchEvent(new window.PointerEvent("pointerleave"));
    expect(pressed('a[href="/projects/"]')).toBe(false);
  });

  it("clears it when the cursor first shows up elsewhere", () => {
    const { window, init, $, pressed } = page("/projects/");
    init();
    move(window, $("main"));
    expect(pressed('a[href="/projects/"]')).toBe(false);
  });

  it("remembers a clicked link for the next page, once", () => {
    const { window, storage, init, $ } = page();
    init();
    click(window, $('a[href="/"]'));
    expect(storage.getItem(NAV_PRESS_STORAGE_KEY)).toBe("/");
  });

  it("remembers nothing when a modifier key opens the link elsewhere", () => {
    const { window, storage, init, $ } = page();
    init();
    for (const key of ["ctrlKey", "metaKey", "shiftKey", "altKey"]) {
      click(window, $('a[href="/"]'), { [key]: true });
      expect(storage.getItem(NAV_PRESS_STORAGE_KEY), key).toBeNull();
    }
  });

  it("remembers nothing when the click was cancelled", () => {
    const { window, document, storage, init, $ } = page();
    init();
    document.addEventListener("click", (event) => event.preventDefault(), { capture: true });
    click(window, $('a[href="/"]'));
    expect(storage.getItem(NAV_PRESS_STORAGE_KEY)).toBeNull();
  });

  it("keeps the theme toggle highlighted after a click until the cursor leaves", () => {
    const { window, init, $, pressed } = page();
    init();
    click(window, $("[data-theme-toggle]"));
    expect(pressed("[data-theme-toggle]")).toBe(true);
    $("[data-theme-toggle]").dispatchEvent(new window.PointerEvent("pointerleave"));
    expect(pressed("[data-theme-toggle]")).toBe(false);
  });
});

describe("The highlight while a page transition plays", () => {
  /**
   * Until the transition ends, the browser finds only `<html>` under the
   * cursor. Home sits at 100–140px and Projects at 190–250px, each with an 84px
   * hover background; the theme toggle at 900–944px. All are 44px high.
   */
  const playing = (stored: string | null = null) => {
    const p = page(stored);
    const place = (selector: string, left: number, right: number) =>
      Object.assign(p.$(selector), {
        getBoundingClientRect: () => ({ left, right, top: 10, bottom: 54, width: right - left, height: 44 }),
      });
    place('a[href="/"]', 100, 140);
    place('a[href="/projects/"]', 190, 250);
    place("[data-theme-toggle]", 900, 944);
    const computed = p.window.getComputedStyle.bind(p.window);
    p.window.getComputedStyle = ((el: never, pseudo?: string) =>
      pseudo === "::after" ? { width: (el as Element).localName === "a" ? "84px" : "auto" } : computed(el)) as never;
    p.init();
    const moveTo = (clientX: number, clientY = 32, pointerType = "mouse") =>
      p.document.documentElement.dispatchEvent(
        new p.window.PointerEvent("pointermove", { bubbles: true, clientX, clientY, pointerType }),
      );
    const lit = () => [...p.document.querySelectorAll("[data-pressed]")].map((el) => el.textContent);
    return { ...p, moveTo, lit };
  };

  it("follows the cursor from link to link", () => {
    const { moveTo, lit } = playing("/projects/");
    moveTo(120);
    expect(lit()).toEqual(["Home"]);
    moveTo(220);
    expect(lit()).toEqual(["Projects"]);
  });

  it("stays on the clicked link while the cursor moves over it", () => {
    const { moveTo, lit } = playing("/projects/");
    moveTo(225);
    expect(lit()).toEqual(["Projects"]);
  });

  it("covers the link's hover background, which is wider than its word", () => {
    const { moveTo, lit } = playing();
    moveTo(80);
    expect(lit()).toEqual(["Home"]);
    moveTo(76);
    expect(lit()).toEqual([]);
  });

  it("goes when the cursor leaves the nav", () => {
    const { moveTo, lit } = playing("/projects/");
    moveTo(220, 300);
    expect(lit()).toEqual([]);
  });

  // The nav is at the top of the page, so this is a short way up.
  it("goes when the cursor leaves the window", () => {
    const { window, document, moveTo, lit } = playing();
    moveTo(120);
    document.documentElement.dispatchEvent(new window.PointerEvent("pointerleave"));
    expect(lit()).toEqual([]);
  });

  it("shows on the theme toggle too", () => {
    const { moveTo, lit } = playing();
    moveTo(910);
    expect(lit()).toEqual(["Theme"]);
  });

  it("doesn't follow a finger, which has no hover", () => {
    const { moveTo, lit } = playing();
    moveTo(120, 32, "touch");
    expect(lit()).toEqual([]);
  });

  it("goes when the cursor leaves the link after the transition", () => {
    const { window, moveTo, lit, $ } = playing();
    moveTo(120);
    move(window, $("main"));
    expect(lit()).toEqual([]);
  });
});

describe("The highlight when the cursor moves on before the next page arrives", () => {
  const over = (w: Window, target: { dispatchEvent(e: unknown): boolean }, type: "pointerenter" | "pointerleave") =>
    target.dispatchEvent(new w.PointerEvent(type));

  it("goes to the link the cursor is on by then", () => {
    const { window, storage, init, $ } = page();
    init();
    click(window, $('a[href="/projects/"]'));
    over(window, $('a[href="/projects/"]'), "pointerleave");
    over(window, $('a[href="/"]'), "pointerenter");
    expect(storage.getItem(NAV_PRESS_STORAGE_KEY)).toBe("/");
  });

  it("goes to no link once the cursor has left them", () => {
    const { window, storage, init, $ } = page();
    init();
    click(window, $('a[href="/projects/"]'));
    over(window, $('a[href="/projects/"]'), "pointerleave");
    expect(storage.getItem(NAV_PRESS_STORAGE_KEY)).toBeNull();
  });

  // Starting the transition, the browser stops finding the link and says the cursor left it.
  it("stays on the clicked link while the cursor is still there", () => {
    const { window, storage, init, $ } = page();
    const link = Object.assign($('a[href="/projects/"]'), {
      getBoundingClientRect: () => ({ left: 190, right: 250, top: 10, bottom: 54, width: 60, height: 44 }),
    });
    init();
    click(window, link);
    link.dispatchEvent(new window.PointerEvent("pointerleave", { clientX: 220, clientY: 32 }));
    expect(storage.getItem(NAV_PRESS_STORAGE_KEY)).toBe("/projects/");
    link.dispatchEvent(new window.PointerEvent("pointerleave", { clientX: 220, clientY: 90 }));
    expect(storage.getItem(NAV_PRESS_STORAGE_KEY)).toBeNull();
  });

  it("doesn't follow a finger: a tap is a click, and a long press opens nothing", () => {
    const { window, storage, init, $ } = page();
    init();
    click(window, $('a[href="/projects/"]'));
    for (const type of ["pointerenter", "pointerleave"]) {
      $('a[href="/"]').dispatchEvent(new window.PointerEvent(type, { pointerType: "touch" }));
      expect(storage.getItem(NAV_PRESS_STORAGE_KEY), type).toBe("/projects/");
    }
  });

  it("remembers nothing while no page is on its way", () => {
    const { window, storage, init, $ } = page();
    init();
    over(window, $('a[href="/"]'), "pointerenter");
    expect(storage.getItem(NAV_PRESS_STORAGE_KEY)).toBeNull();
  });
});

describe("A click on the link to this page", () => {
  /** The nav with Projects marked `current`, as SiteNav.astro renders it on Projects ("page") or under it ("true"). */
  const onPage = (current: "page" | "true") => {
    const p = page();
    p.$('a[href="/projects/"]').setAttribute("aria-current", current);
    p.init();
    return p;
  };

  // dispatchEvent returns false once a listener has cancelled the event.
  it("doesn't load the page again", () => {
    const { window, $ } = onPage("page");
    expect(click(window, $('a[href="/projects/"]'))).toBe(false);
  });

  it("remembers nothing for the next page", () => {
    const { window, storage, $ } = onPage("page");
    click(window, $('a[href="/projects/"]'));
    expect(storage.getItem(NAV_PRESS_STORAGE_KEY)).toBeNull();
  });

  it("still loads it while another page is on its way, so the Visitor can change their mind", () => {
    const { window, storage, $ } = onPage("page");
    click(window, $('a[href="/"]'));
    expect(click(window, $('a[href="/projects/"]'))).toBe(true);
    expect(storage.getItem(NAV_PRESS_STORAGE_KEY)).toBe("/projects/");
  });

  it("still loads it while a page opened from outside the nav is on its way", () => {
    const { window, $ } = onPage("page");
    click(window, $("main span"));
    expect(click(window, $('a[href="/projects/"]'))).toBe(true);
  });

  it.each(["a[href^=mailto]", "a[target]", "a[download]"])("doesn't load it after a click on %s, which leaves this page open", (other) => {
    const { window, $ } = onPage("page");
    click(window, $(other));
    expect(click(window, $('a[href="/projects/"]'))).toBe(false);
  });

  it("doesn't load it again once Back has brought this page back", () => {
    const { window, $ } = onPage("page");
    click(window, $("main span"));
    window.dispatchEvent(Object.assign(new window.Event("pageshow"), { persisted: true }));
    expect(click(window, $('a[href="/projects/"]'))).toBe(false);
  });

  it("still opens it elsewhere with a modifier key", () => {
    const { window, $ } = onPage("page");
    for (const key of ["ctrlKey", "metaKey", "shiftKey", "altKey"]) {
      expect(click(window, $('a[href="/projects/"]'), { [key]: true }), key).toBe(true);
    }
  });

  it("leaves links to other pages alone", () => {
    const { window, $ } = onPage("page");
    expect(click(window, $('a[href="/"]'))).toBe(true);
  });

  it("still goes up to the section's page from a page under it", () => {
    const { window, $ } = onPage("true");
    expect(click(window, $('a[href="/projects/"]'))).toBe(true);
  });
});

describe("When the browser blocks storage", () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");
  afterEach(() => {
    if (original) Object.defineProperty(globalThis, "sessionStorage", original);
    else Reflect.deleteProperty(globalThis, "sessionStorage");
  });

  /** The nav wired as SiteNav.astro wires it, on a page whose `sessionStorage` is whatever `get` returns or throws. */
  const wire = (get: () => unknown) => {
    Object.defineProperty(globalThis, "sessionStorage", { configurable: true, get });
    const p = page();
    const errors: string[] = [];
    p.window.addEventListener("error", (event) => errors.push((event as unknown as ErrorEvent).message));
    initNavPress(p.$("[data-site-nav]") as unknown as Element);
    return { ...p, errors };
  };

  /** Site data blocked: reading `window.sessionStorage` itself throws. */
  const denied = () => {
    throw new DOMException("Access is denied for this document.", "SecurityError");
  };
  /** Storage that can be read, but is full. */
  const full = () => ({
    getItem: () => null,
    removeItem: () => {},
    setItem: () => {
      throw new DOMException("The quota has been exceeded.", "QuotaExceededError");
    },
  });

  it("still wires the nav when reading storage throws", () => {
    const { window, $, pressed } = wire(denied);
    click(window, $("[data-theme-toggle]"));
    expect(pressed("[data-theme-toggle]")).toBe(true);
  });

  it.each([
    ["reading storage throws", denied],
    ["writing to storage throws", full],
  ])("still follows a clicked link, with no error, when %s", (_, get) => {
    const { window, $, errors } = wire(get);
    expect(click(window, $('a[href="/"]'))).toBe(true);
    expect(errors).toEqual([]);
  });
});

describe("Nav press inline script", () => {
  it("marks the clicked link before the module script runs", () => {
    const { runInline, pressed } = page("/projects/");
    runInline();
    expect(pressed('a[href="/projects/"]')).toBe(true);
    expect(pressed('a[href="/"]')).toBe(false);
  });

  it("leaves the mark in storage for initNavPress", () => {
    const { runInline, storage } = page("/projects/");
    runInline();
    expect(storage.getItem(NAV_PRESS_STORAGE_KEY)).toBe("/projects/");
  });

  it("marks nothing when no link was clicked", () => {
    const { runInline, document } = page();
    runInline();
    expect(document.querySelectorAll("[data-pressed]").length).toBe(0);
  });

  it("does not throw when storage is blocked", () => {
    const { runInline, document } = page();
    const blocked = {
      getItem: () => {
        throw new Error("SecurityError");
      },
    };
    expect(() => runInline(blocked)).not.toThrow();
    expect(document.querySelectorAll("[data-pressed]").length).toBe(0);
  });

  it("hands the mark to initNavPress, which clears it when the cursor leaves", () => {
    const { window, runInline, init, storage, $, pressed } = page("/projects/");
    runInline();
    expect(pressed('a[href="/projects/"]')).toBe(true);
    init();
    expect(pressed('a[href="/projects/"]')).toBe(true);
    expect(storage.getItem(NAV_PRESS_STORAGE_KEY)).toBeNull();
    $('a[href="/projects/"]').dispatchEvent(new window.PointerEvent("pointerleave"));
    expect(pressed('a[href="/projects/"]')).toBe(false);
  });
});
