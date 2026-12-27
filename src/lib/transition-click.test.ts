import { Window } from "happy-dom";
import { describe, expect, it } from "vitest";
import { csp } from "../integrations/csp";
import { transitionClickInitScript } from "./transition-click";

/** Where things are, once the transition is over: a link in the site nav, one in the page, and neither. */
const LINK = { clientX: 640, clientY: 32 };
const CARD = { clientX: 640, clientY: 300 };
const EMPTY = { clientX: 700, clientY: 32 };
type Point = typeof LINK;

/**
 * A page the browser has just shown, with the script run in its `<head>`.
 * While a View Transition plays, browsers find nothing but `<html>` under the
 * cursor; happy-dom has no layout, so `elementFromPoint` here does the same.
 */
function page({ transition = true } = {}) {
  const window = new Window({ url: "https://example.com/projects/" });
  const { document } = window;
  document.body.innerHTML = `
    <header data-site-nav><a href="/scripts/"><span>Scripts</span></a></header>
    <main><a href="/scripts/a-case/">A Case</a></main>`;
  const root = document.documentElement;
  const nav = document.querySelector("header")!;
  Object.assign(nav, { getBoundingClientRect: () => ({ left: 0, top: 0, right: 1280, bottom: 64 }) });

  let playing = transition;
  let finish = () => {};
  const finished = new Promise<void>((resolve) => (finish = resolve));
  /** The transition reaches its end, or is cut short. */
  const end = async () => {
    playing = false;
    finish();
    await finished;
    await Promise.resolve();
  };
  let skips = 0;
  const viewTransition = transition ? { finished, skipTransition: () => (skips++, void end()) } : null;
  const at = ({ clientX, clientY }: Point) => {
    const is = (point: Point) => !playing && clientX === point.clientX && clientY === point.clientY;
    return is(LINK) ? document.querySelector("span")! : is(CARD) ? document.querySelector("main a")! : root;
  };
  Object.assign(document, { elementFromPoint: (clientX: number, clientY: number) => at({ clientX, clientY }) });

  new Function("addEventListener", "document", "MouseEvent", transitionClickInitScript)(
    window.addEventListener.bind(window),
    document,
    window.MouseEvent,
  );
  window.dispatchEvent(Object.assign(new window.Event("pagereveal"), { viewTransition }));

  const linkClicks: { ctrlKey: boolean }[] = [];
  for (const link of document.querySelectorAll("a")) {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      linkClicks.push({ ctrlKey: (event as unknown as MouseEvent).ctrlKey });
    });
  }

  const init = { bubbles: true, cancelable: true };
  const timed = <E extends object>(event: E, timeStamp: number) => Object.defineProperty(event, "timeStamp", { value: timeStamp });
  const press = (point: Point, isPrimary = true) => {
    const target = at(point);
    target.dispatchEvent(timed(new window.PointerEvent("pointerdown", { ...init, ...point, isPrimary }), 1000));
    return target;
  };
  /** The browser takes the press for a scroll. */
  const scroll = (pressed: ReturnType<typeof press>) => pressed.dispatchEvent(new window.Event("pointercancel", init));
  /** The click a mouse makes: on what holds both the press and the release. */
  const release = (pressed: ReturnType<typeof press>, point: Point, more: { ctrlKey?: boolean; detail?: number } = {}) => {
    const target = at(point) === pressed ? pressed : root;
    target.dispatchEvent(new window.MouseEvent("click", { ...init, ...point, detail: 1, ...more }));
  };
  /** A finger leaving the screen, `held` ms after it landed. True when the browser should still make a click of it. */
  const lift = (pressed: ReturnType<typeof press>, point: Point, held = 80) =>
    pressed.dispatchEvent(
      timed(Object.assign(new window.Event("touchend", init), { changedTouches: [point] }), 1000 + held),
    );
  return { press, release, lift, scroll, end, linkClicks, skips: () => skips };
}

describe("a click on the site nav while a page transition plays", () => {
  it("ends the transition and reaches the link under the cursor", () => {
    const { press, release, linkClicks, skips } = page();
    release(press(LINK), LINK);
    expect(skips()).toBe(1);
    expect(linkClicks).toHaveLength(1);
  });

  it("keeps its modifier keys, so Ctrl still opens a new tab", () => {
    const { press, release, linkClicks } = page();
    release(press(LINK), LINK, { ctrlKey: true });
    expect(linkClicks).toEqual([{ ctrlKey: true }]);
  });

  it("reaches the link when the transition ends between press and release", async () => {
    const { press, release, end, linkClicks } = page();
    const pressed = press(LINK);
    await end();
    release(pressed, LINK);
    expect(linkClicks).toHaveLength(1);
  });

  // The first half opened this page. A second click there would cut its transition short for nothing.
  it("is left alone when it is the second half of a double-click", () => {
    const { press, release, linkClicks, skips } = page();
    release(press(LINK), LINK, { detail: 2 });
    expect(linkClicks).toHaveLength(0);
    expect(skips()).toBe(0);
  });

  it("opens nothing on an empty part of the nav", () => {
    const { press, release, linkClicks } = page();
    release(press(EMPTY), EMPTY);
    expect(linkClicks).toHaveLength(0);
  });

  it("opens nothing when the cursor was dragged onto the link", () => {
    const { press, release, linkClicks, skips } = page();
    release(press(EMPTY), LINK);
    expect(linkClicks).toHaveLength(0);
    expect(skips()).toBe(0);
  });
});

describe("a tap on the site nav while a page transition plays", () => {
  it("reaches the link as the finger lifts, and the browser makes no second click of it", () => {
    const { press, lift, linkClicks, skips } = page();
    const browserClicks = lift(press(LINK), LINK);
    expect(skips()).toBe(1);
    expect(linkClicks).toHaveLength(1);
    expect(browserClicks).toBe(false);
  });

  it("is left alone once the browser scrolls with it", () => {
    const { press, lift, scroll, linkClicks, skips } = page();
    const pressed = press(LINK);
    scroll(pressed);
    expect(lift(pressed, LINK)).toBe(true);
    expect(linkClicks).toHaveLength(0);
    expect(skips()).toBe(0);
  });

  it("is left alone when it is a long press", () => {
    const { press, lift, linkClicks, skips } = page();
    expect(lift(press(LINK), LINK, 700)).toBe(true);
    expect(linkClicks).toHaveLength(0);
    expect(skips()).toBe(0);
  });

  it("is left alone when a second finger lands", () => {
    const { press, lift, linkClicks } = page();
    press(LINK);
    lift(press(LINK, false), LINK);
    expect(linkClicks).toHaveLength(0);
  });

  it("is left alone when the finger moved", () => {
    const { press, lift, linkClicks, skips } = page();
    const browserClicks = lift(press(EMPTY), LINK);
    expect(linkClicks).toHaveLength(0);
    expect(skips()).toBe(0);
    expect(browserClicks).toBe(true);
  });
});

describe("any other click", () => {
  // The second half of a double-click would open a card the Visitor hasn't seen yet.
  it("elsewhere on the page opens nothing, and the transition plays on", () => {
    const { press, release, lift, linkClicks, skips } = page();
    release(press(CARD), CARD);
    expect(lift(press(CARD), CARD)).toBe(true);
    expect(linkClicks).toHaveLength(0);
    expect(skips()).toBe(0);
  });

  it("after the transition, happens once", async () => {
    const { press, release, lift, end, linkClicks } = page();
    await end();
    release(press(LINK), LINK);
    expect(linkClicks).toHaveLength(1);
    expect(lift(press(LINK), LINK)).toBe(true);
    expect(linkClicks).toHaveLength(1);
  });

  it("after the transition, opens nothing when a drag from empty space ends on the link", async () => {
    const { press, release, end, linkClicks } = page();
    await end();
    release(press(EMPTY), LINK);
    expect(linkClicks).toHaveLength(0);
  });

  it("on a page shown without a transition, is left as it is", () => {
    const { press, release, linkClicks } = page({ transition: false });
    release(press(EMPTY), LINK);
    expect(linkClicks).toHaveLength(0);
    release(press(LINK), LINK);
    expect(linkClicks).toHaveLength(1);
  });
});

it("runs in every page's <head>", () => {
  const injected: string[] = [];
  const setup = csp().hooks["astro:config:setup"] as unknown as (options: {
    injectScript: (stage: string, content: string) => void;
  }) => void;
  setup({ injectScript: (stage, content) => stage === "head-inline" && injected.push(content) });
  expect(injected).toContain(transitionClickInitScript);
});
