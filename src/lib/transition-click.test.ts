import { Window } from "happy-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { csp } from "../integrations/csp";
import { switchThemeFrom } from "./theme-transition";
import { transitionClickInitScript } from "./transition-click";

/** Where things are, once the transition is over: a link and the theme button in the site nav, a link in the page, and none of them. */
const LINK = { clientX: 640, clientY: 32 };
const TOGGLE = { clientX: 1240, clientY: 32 };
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
    <header data-site-nav><a href="/scripts/"><span>Scripts</span></a><button>Theme</button></header>
    <main><a href="/scripts/a-case/">A Case</a></main>`;
  const root = document.documentElement;
  const nav = document.querySelector("header")!;
  Object.assign(nav, { getBoundingClientRect: () => ({ left: 0, top: 0, right: 1280, bottom: 64 }) });

  let playing = false;
  let skips = 0;
  /** The transition reaches its end, or is cut short. */
  let end = async () => {};
  const play = () => {
    let finish = () => {};
    const finished = new Promise<void>((resolve) => (finish = resolve));
    const endThis = async () => {
      if (end === endThis) playing = false;
      finish();
      await finished;
      await Promise.resolve();
    };
    playing = true;
    end = endThis;
    return { ready: Promise.resolve(), finished, skipTransition: () => (skips++, void endThis()) };
  };
  const viewTransition = transition ? play() : null;
  const at = ({ clientX, clientY }: Point) => {
    const is = (point: Point) => !playing && clientX === point.clientX && clientY === point.clientY;
    if (is(LINK)) return document.querySelector("span")!;
    if (is(TOGGLE)) return document.querySelector("button")!;
    return is(CARD) ? document.querySelector("main a")! : root;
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
  return { window, play, press, release, lift, scroll, end: () => end(), linkClicks, skips: () => skips };
}

/** A page at rest, in the dark theme, whose theme button was just clicked: the light theme is growing out of it. */
async function pageSwitchingTheme() {
  const shown = page({ transition: false });
  const { document } = shown.window;
  const root = document.documentElement as unknown as HTMLElement;
  root.dataset.theme = "dark";
  vi.stubGlobal("window", shown.window);
  vi.stubGlobal("document", document);
  /** What the page did to the switch, in order. */
  const log: string[] = [];
  Object.assign(document, {
    startViewTransition: (update: () => void) => {
      // The browser changes the page a little later, even when the transition is skipped.
      queueMicrotask(update);
      const transition = shown.play();
      log.push("start");
      return { ...transition, skipTransition: () => (log.push("skip"), transition.skipTransition()) };
    },
  });
  Object.assign(root, { animate: () => (log.push("animate"), { cancel: () => log.push("cancel") }) });
  const button = document.querySelector("button")!;
  button.addEventListener("click", () => void switchThemeFrom(button as unknown as Element));
  const theme = async () => {
    await new Promise((resolve) => setTimeout(resolve));
    return root.dataset.theme;
  };
  shown.release(shown.press(TOGGLE), TOGGLE);
  expect(await theme()).toBe("light");
  expect(log.splice(0)).toEqual(["start", "animate"]);
  return { ...shown, theme, log, pressEnter: () => button.click() };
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

describe("while the theme switch plays", () => {
  afterEach(() => vi.unstubAllGlobals());

  // A quick one is the second half of a double-click; here both halves are meant.
  it.each([1, 2])("a second click on the theme button switches the theme back (click count %i)", async (detail) => {
    const { press, release, theme } = await pageSwitchingTheme();
    release(press(TOGGLE), TOGGLE, { detail });
    expect(await theme()).toBe("dark");
  });

  it("a second tap on the theme button switches the theme back, and the browser makes no third click of it", async () => {
    const { press, lift, theme } = await pageSwitchingTheme();
    const browserClicks = lift(press(TOGGLE), TOGGLE);
    expect(await theme()).toBe("dark");
    expect(browserClicks).toBe(false);
  });

  it("a third click switches it again", async () => {
    const { press, release, theme } = await pageSwitchingTheme();
    release(press(TOGGLE), TOGGLE, { detail: 2 });
    expect(await theme()).toBe("dark");
    release(press(TOGGLE), TOGGLE, { detail: 3 });
    expect(await theme()).toBe("light");
  });

  // Chromium 159 crashes the page when a transition ends while a script still animates its picture and another starts.
  it.each(["mouse", "keyboard"])("ends the circle before the transition it is drawn on (%s)", async (how) => {
    const { press, release, theme, log, pressEnter } = await pageSwitchingTheme();
    if (how === "mouse") release(press(TOGGLE), TOGGLE);
    else pressEnter();
    expect(await theme()).toBe("dark");
    expect(log).toEqual(["cancel", "skip", "start", "animate"]);
  });

  it("a click on a nav link reaches it", async () => {
    const { press, release, linkClicks } = await pageSwitchingTheme();
    release(press(LINK), LINK);
    expect(linkClicks).toHaveLength(1);
  });

  it("a click elsewhere on the page leaves the switch playing", async () => {
    const { press, release, theme, skips } = await pageSwitchingTheme();
    release(press(CARD), CARD);
    expect(skips()).toBe(0);
    expect(await theme()).toBe("light");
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
