/**
 * Script highlighter: turns a Case's Script (PowerShell or Bash) into HTML
 * with `<span class="t-com|t-str|t-kw|t-var|t-fn">` tokens, and works out the
 * facts shown beside it (Fingerprint, line count). Ported from the mockup's
 * build tool (`scripts_to_web/tools/build-pages.py`) so the output is
 * identical to the approved mockup.
 *
 * Pure module for build time only: no Astro runtime imports, and never
 * shipped to the browser. When a Bash Script uses a command not coloured yet,
 * add its name to `SH_FN`.
 */
import { createHash } from "node:crypto";

export type ScriptLanguage = "powershell" | "bash";

export function languageOf(fileName: string): ScriptLanguage | undefined {
  if (fileName.endsWith(".ps1")) return "powershell";
  if (fileName.endsWith(".sh")) return "bash";
  return undefined;
}

/** Escapes `&`, `<` and `>` only, like Python's `html.escape(quote=False)`. */
function plain(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function span(cls: string, text: string): string {
  return `<span class="t-${cls}">${plain(text)}</span>`;
}

// --- PowerShell ---------------------------------------------------------------
const PS_KW = new Set(["if", "else", "elseif", "foreach", "in", "param", "exit", "try", "catch", "finally", "return"]);
const PS_OPS = new Set(["-not", "-in", "-f", "-eq", "-ne", "-like", "-notlike", "-join", "-and", "-or", "-match"]);
const PS_TOK = new RegExp(
  [
    String.raw`(?<bcom><#.*?#>)`,
    String.raw`(?<com>#[^\n]*)`,
    String.raw`(?<str>'(?:[^']|'')*'|"[^"]*")`,
    String.raw`(?<var>\$(?:env:)?[A-Za-z_]\w*)`,
    String.raw`(?<type>\[[A-Za-z][\w.]*\])`,
    String.raw`(?<op>(?<![\w-])-[A-Za-z]+)`,
    String.raw`(?<num>(?<![\w.])\d+(?:KB|MB|GB|TB)?(?![\w.]))`,
    String.raw`(?<word>(?<![.\w])[A-Za-z_][A-Za-z0-9_]*(?:-[A-Za-z][A-Za-z0-9]*)?)`,
    String.raw`(?<other>[\s\S])`,
  ].join("|"),
  "gs",
);

function highlightPowerShell(src: string): string {
  let out = "";
  for (const m of src.matchAll(PS_TOK)) {
    const text = m[0];
    const kind = Object.entries(m.groups!).find(([, v]) => v !== undefined)![0];
    if (kind === "bcom" || kind === "com") out += span("com", text);
    else if (kind === "str") out += span("str", text);
    else if (kind === "var" || kind === "num") out += span("var", text);
    else if (kind === "type") out += span("fn", text);
    else if (kind === "op") out += PS_OPS.has(text) ? span("kw", text) : plain(text);
    else if (kind === "word" && PS_KW.has(text)) out += span("kw", text);
    else if (kind === "word" && text.includes("-")) out += span("fn", text); // Verb-Noun cmdlet
    else out += plain(text);
  }
  return out;
}

// --- Bash ---------------------------------------------------------------------
const SH_KW = new Set([
  "if", "then", "else", "elif", "fi", "for", "in", "do", "done", "case", "esac", "set", "local", "return", "while",
]);
// Commands and functions coloured as t-fn. Add new names here when a Script uses them.
const SH_FN = new Set([
  "echo", "printf", "getent", "dscacheutil", "timeout", "bash", "stat", "basename", "ssh",
  "grep", "sed", "sort", "awk", "sleep", "kill", "wait", "command",
  "ssh_cmd", "resolves", "port_open", "mode_of", "is_ip",
]);
const SH_TOK = new RegExp(
  [
    String.raw`(?<com>(?:(?<=\s)|^)#[^\n]*)`,
    String.raw`(?<str>'[^']*'|"[^"]*")`,
    String.raw`(?<var>\$(?:[A-Za-z_]\w*|[!?#@*0-9]))`,
    String.raw`(?<word>(?<![\w$-])[A-Za-z_][A-Za-z0-9_]*(?![\w=-]))`,
    String.raw`(?<num>(?<![\w.*!/-])\d+(?![\w.]))`,
    String.raw`(?<other>[\s\S])`,
  ].join("|"),
  "gm",
);

function highlightBash(src: string): string {
  let out = "";
  for (const m of src.matchAll(SH_TOK)) {
    const text = m[0];
    const kind = Object.entries(m.groups!).find(([, v]) => v !== undefined)![0];
    if (kind === "com") out += span("com", text);
    else if (kind === "str") out += span("str", text);
    else if (kind === "var" || kind === "num") out += span("var", text);
    else if (kind === "word" && SH_KW.has(text)) out += span("kw", text);
    else if (kind === "word" && SH_FN.has(text)) out += span("fn", text);
    else out += plain(text);
  }
  return out;
}

export function highlight(source: string, language: ScriptLanguage): string {
  return language === "powershell" ? highlightPowerShell(source) : highlightBash(source);
}

/** SHA-256 hex of the Script's bytes: upper case for PowerShell (Get-FileHash), lower for Bash (sha256sum). */
export function fingerprint(bytes: Uint8Array, language: ScriptLanguage): string {
  const hex = createHash("sha256").update(bytes).digest("hex");
  return language === "powershell" ? hex.toUpperCase() : hex;
}

export function lineCount(bytes: Uint8Array): number {
  let count = 0;
  for (const byte of bytes) if (byte === 0x0a) count++;
  return count;
}

/** Inverse of `highlight`: removes the span markup and unescapes `&amp; &lt; &gt;`. */
export function stripMarkup(html: string): string {
  return html
    .replace(/<\/?span[^>]*>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}
