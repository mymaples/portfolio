import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("./global.css", import.meta.url), "utf8");

const NAMES = ["bg", "fg", "com", "str", "kw", "var", "fn"] as const;
const TEXT_NAMES = NAMES.filter((n) => n !== "bg");

/** The body of the first rule whose selector contains `selector`. */
function block(selector: string): string {
  const start = css.indexOf(selector);
  if (start === -1) return "";
  const open = css.indexOf("{", start);
  const close = css.indexOf("}", open);
  return css.slice(open + 1, close);
}

function colours(selector: string): Record<string, string> {
  const body = block(selector);
  const out: Record<string, string> = {};
  for (const m of body.matchAll(/--theme-code-(\w+):\s*(#[0-9a-fA-F]{6})\s*;/g)) {
    out[m[1]] = m[2];
  }
  return out;
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe.each(["dark", "light"])("code colours in the %s theme", (theme) => {
  const set = colours(`[data-theme="${theme}"] {`);

  it("defines all seven colours", () => {
    expect(Object.keys(set).sort()).toEqual([...NAMES].sort());
  });

  it.each(TEXT_NAMES)("%s has contrast of at least 4.5:1 on the code background", (name) => {
    expect(contrast(set[name], set.bg)).toBeGreaterThanOrEqual(4.5);
  });
});

describe("code colour wiring", () => {
  it.each(NAMES)("--theme-code-%s is registered and transitioned", (name) => {
    expect(css).toContain(`@property --theme-code-${name} {`);
    const transition = css.match(/transition-property:([^;]*);/)?.[1] ?? "";
    expect(transition).toContain(`--theme-code-${name}`);
  });

  it("maps Tailwind colours and the mono font", () => {
    expect(css).toContain("--color-code: var(--theme-code-bg)");
    expect(css).toContain("--color-code-fg: var(--theme-code-fg)");
    expect(css).toContain("--font-mono:");
  });
});
