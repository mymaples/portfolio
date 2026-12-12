import { describe, expect, it } from "vitest";
import { cspHash } from "./csp";
import { cspProblems } from "./csp-check";

const ALERT = "alert(1)";
const POLICY = `default-src 'self'; script-src 'self' '${cspHash(ALERT)}'; style-src 'self' '${cspHash("p{}")}'`;

const meta = (policy: string) => `<meta http-equiv="content-security-policy" content="${policy}">`;
const page = (head: string, body = "") => `<!DOCTYPE html><html><head>${head}</head><body>${body}</body></html>`;

describe("CSP check of a built page", () => {
  it("passes a page whose inline scripts and styles the policy allows", () => {
    const html = page(`${meta(POLICY)}<style>p{}</style>`, `<script>${ALERT}</script><script src="/a.js"></script>`);

    expect(cspProblems(html)).toEqual([]);
  });

  it("reports an inline script the policy doesn't allow", () => {
    expect(cspProblems(page(meta(POLICY), "<script>steal()</script>"))).toEqual([
      "the policy doesn't allow this inline <script>: steal()",
    ]);
  });

  it("reports an inline module script the policy doesn't allow", () => {
    expect(cspProblems(page(meta(POLICY), '<script type="module">steal()</script>'))).toHaveLength(1);
  });

  it("reports an inline style the policy doesn't allow", () => {
    expect(cspProblems(page(`${meta(POLICY)}<style>a{}</style>`))).toEqual([
      "the policy doesn't allow this inline <style>: a{}",
    ]);
  });

  it("reports an event handler attribute, which no hash covers", () => {
    expect(cspProblems(page(meta(POLICY), '<img src="/a.png" onerror="steal()">'))).toEqual([
      'the policy doesn\'t allow the onerror="…" attribute on <img>',
    ]);
  });

  it("reports a script that comes before the policy, which then doesn't cover it", () => {
    expect(cspProblems(page(`<script>${ALERT}</script>${meta(POLICY)}`))).toEqual([
      "this <script> comes before the policy: alert(1)",
    ]);
  });

  it("reports a page with no policy", () => {
    expect(cspProblems(page(""))).toEqual(["no Content Security Policy"]);
  });

  it("ignores tags named in a comment, and data blocks, which don't run", () => {
    const html = page(meta(POLICY), '<!-- see the <script>x</script> --><script type="application/ld+json">{}</script>');

    expect(cspProblems(html)).toEqual([]);
  });
});
