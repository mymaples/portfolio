import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  fingerprint,
  highlight,
  languageOf,
  lineCount,
  stripMarkup,
} from "./script-highlight";

const FIXTURES = new URL("./__fixtures__/scripts/", import.meta.url);
const readFixture = (name: string) => readFileSync(new URL(name, FIXTURES), "utf-8");
const readFixtureBytes = (name: string) => new Uint8Array(readFileSync(new URL(name, FIXTURES)));

const SCRIPTS = [
  "network-check.ps1",
  "printer-queue.ps1",
  "windows-update-report.ps1",
  "windows-update-reset.ps1",
  "ssh-login-check.sh",
];

describe("Script highlighter", () => {
  it.each(SCRIPTS)("matches the approved mockup output for %s", (name) => {
    const source = readFixture(name);
    const expected = readFixture(name.replace(/\.\w+$/, ".html"));
    expect(highlight(source, languageOf(name)!)).toBe(expected);
  });

  it.each(SCRIPTS)("gives back the source byte for byte once markup is stripped (%s)", (name) => {
    const source = readFixture(name);
    expect(stripMarkup(highlight(source, languageOf(name)!))).toBe(source);
  });

  it("escapes markup in scripts", () => {
    const src = "Write-Host '</code><b>&'\n";
    const html = highlight(src, "powershell");
    expect(html).not.toContain("<b>");
    expect(html).toContain("&lt;/code&gt;&lt;b&gt;&amp;");
    expect(stripMarkup(html)).toBe(src);
  });

  it("prints the fingerprint upper case for PowerShell and lower case for Bash", () => {
    const bytes = new TextEncoder().encode("abc");
    expect(fingerprint(bytes, "powershell")).toBe(
      "BA7816BF8F01CFEA414140DE5DAE2223B00361A396177A9CB410FF61F20015AD",
    );
    expect(fingerprint(bytes, "bash")).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });

  it("matches the mockup fingerprint for windows-update-reset.ps1", () => {
    expect(fingerprint(readFixtureBytes("windows-update-reset.ps1"), "powershell")).toBe(
      "6ECCDB8DE357805105BD8EF8706B988C9E0CAF87EAD1EE7EEF1F4B0ADA4292FB",
    );
  });

  it("counts lines as newline characters", () => {
    expect(lineCount(new TextEncoder().encode("a\nb\n"))).toBe(2);
  });

  it("knows .ps1 and .sh only", () => {
    expect(languageOf("x.ps1")).toBe("powershell");
    expect(languageOf("x.sh")).toBe("bash");
    expect(languageOf("x.py")).toBeUndefined();
  });
});
