import { Window } from "happy-dom";
import { describe, expect, it } from "vitest";
import { initNavPress } from "./nav-press";

function page(stored: string | null = null) {
  const window = new Window();
  const { document } = window;
  document.body.innerHTML = `
    <header data-site-nav>
      <a href="/">Home</a><a href="/projects/">Projects</a>
      <button data-theme-toggle>Theme</button>
    </header>
    <main>Body</main>`;
  if (stored !== null) window.sessionStorage.setItem("site-nav:pressed", stored);
  const nav = document.querySelector("[data-site-nav]")!;
  initNavPress(nav as unknown as Element, window.sessionStorage as unknown as Storage);
  const $ = (s: string) => document.querySelector(s)!;
  return { window, document, $ };
}

const move = (w: Window, target: { dispatchEvent(e: unknown): boolean }) =>
  target.dispatchEvent(new w.PointerEvent("pointermove", { bubbles: true }));

describe("Nav press highlight", () => {
  it("keeps the clicked link highlighted on the page it loads", () => {
    const { $ } = page("/projects/");
    expect($('a[href="/projects/"]').hasAttribute("data-pressed")).toBe(true);
    expect($('a[href="/"]').hasAttribute("data-pressed")).toBe(false);
  });

  it("keeps it while the cursor moves over the link", () => {
    const { window, $ } = page("/projects/");
    move(window, $('a[href="/projects/"]'));
    expect($('a[href="/projects/"]').hasAttribute("data-pressed")).toBe(true);
  });

  it("clears it when the cursor leaves the link", () => {
    const { window, $ } = page("/projects/");
    $('a[href="/projects/"]').dispatchEvent(new window.PointerEvent("pointerleave"));
    expect($('a[href="/projects/"]').hasAttribute("data-pressed")).toBe(false);
  });

  it("clears it when the cursor first shows up elsewhere", () => {
    const { window, $ } = page("/projects/");
    move(window, $("main"));
    expect($('a[href="/projects/"]').hasAttribute("data-pressed")).toBe(false);
  });

  it("remembers a clicked link for the next page, once", () => {
    const { window, $ } = page();
    ($('a[href="/"]') as unknown as HTMLElement).click();
    expect(window.sessionStorage.getItem("site-nav:pressed")).toBe("/");
  });

  it("keeps the theme toggle highlighted after a click until the cursor leaves", () => {
    const { window, $ } = page();
    const toggle = $("[data-theme-toggle]") as unknown as HTMLElement;
    toggle.click();
    expect(toggle.hasAttribute("data-pressed")).toBe(true);
    toggle.dispatchEvent(new window.PointerEvent("pointerleave") as unknown as Event);
    expect(toggle.hasAttribute("data-pressed")).toBe(false);
  });
});
