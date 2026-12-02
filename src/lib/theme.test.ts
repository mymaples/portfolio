import { Window } from "happy-dom";
import { describe, expect, it } from "vitest";
import { THEME_STORAGE_KEY, currentTheme, themeInitScript, toggleTheme } from "./theme";

/** A page as the server sends it: dark. */
function page() {
  const { document } = new Window();
  document.documentElement.dataset.theme = "dark";
  return document.documentElement as unknown as HTMLElement;
}

function memoryStorage(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    items,
  };
}

const brokenStorage = {
  getItem: () => {
    throw new Error("SecurityError");
  },
  setItem: () => {
    throw new Error("SecurityError");
  },
};

/** Runs the inline `<head>` script against a page and a storage. */
function runInitScript(root: HTMLElement, storage: unknown) {
  new Function("document", "localStorage", themeInitScript)({ documentElement: root }, storage);
}

describe("theme init script", () => {
  it("leaves a first visit dark", () => {
    const root = page();
    runInitScript(root, memoryStorage());
    expect(currentTheme(root)).toBe("dark");
  });

  it("ignores the system preference: it never reads matchMedia", () => {
    expect(themeInitScript).not.toContain("matchMedia");
  });

  it("applies a remembered light theme", () => {
    const root = page();
    runInitScript(root, memoryStorage({ [THEME_STORAGE_KEY]: "light" }));
    expect(currentTheme(root)).toBe("light");
  });

  it("stays dark for a remembered dark theme or an unknown value", () => {
    for (const stored of ["dark", "sepia"]) {
      const root = page();
      runInitScript(root, memoryStorage({ [THEME_STORAGE_KEY]: stored }));
      expect(currentTheme(root)).toBe("dark");
    }
  });

  it("stays dark when storage is unavailable", () => {
    const root = page();
    expect(() => runInitScript(root, brokenStorage)).not.toThrow();
    expect(currentTheme(root)).toBe("dark");
  });
});

describe("toggleTheme", () => {
  it("switches dark to light and back, remembering each choice", () => {
    const root = page();
    const storage = memoryStorage();

    expect(toggleTheme(root, () => storage)).toBe("light");
    expect(currentTheme(root)).toBe("light");
    expect(storage.items.get(THEME_STORAGE_KEY)).toBe("light");

    expect(toggleTheme(root, () => storage)).toBe("dark");
    expect(currentTheme(root)).toBe("dark");
    expect(storage.items.get(THEME_STORAGE_KEY)).toBe("dark");
  });

  it("a remembered choice is restored on the next visit", () => {
    const storage = memoryStorage();
    toggleTheme(page(), () => storage);

    const nextVisit = page();
    runInitScript(nextVisit, storage);
    expect(currentTheme(nextVisit)).toBe("light");
  });

  it("still switches when storage is unavailable", () => {
    const root = page();
    expect(toggleTheme(root, () => brokenStorage)).toBe("light");
    expect(currentTheme(root)).toBe("light");

    const blocked = () => {
      throw new Error("SecurityError: localStorage is not available");
    };
    expect(toggleTheme(root, blocked)).toBe("dark");
    expect(currentTheme(root)).toBe("dark");
  });
});
