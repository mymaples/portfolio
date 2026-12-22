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
