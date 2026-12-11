/**
 * Script highlighter: turns a Case's Script (PowerShell or Bash) into HTML
 * with `<span class="t-com|t-str|t-kw|t-var|t-fn">` tokens, and works out the
 * facts shown beside it (Fingerprint, line count, how to check a download).
 * The highlighters are ported from the mockup's build tool
 * (`scripts_to_web/tools/build-pages.py`) so the output is identical to the
 * approved mockup. Everything that differs by language is in `LANGUAGES`.
 *
 * Pure module for build time only: no Astro runtime imports, and never
 * shipped to the browser. When a Bash Script uses a command not coloured yet,
 * add its name to `SH_FN`.
 */
import { createHash } from "node:crypto";

export type ScriptLanguage = "powershell" | "bash";

interface Language {
  extension: string;
  /** The tag shown on the Case card and page. */
  label: string;
  highlight: (source: string) => string;
  /** Get-FileHash prints upper case; sha256sum and shasum print lower case. */
  upperCaseFingerprint: boolean;
  verifyCommands: (fileName: string) => string[];
  /** Follows "run this in the same folder" under "How to check your download". */
  verifyHint: string;
}

const LANGUAGES: Record<ScriptLanguage, Language> = {
  powershell: {
    extension: ".ps1",
    label: "PowerShell",
    highlight: highlightPowerShell,
    upperCaseFingerprint: true,
    verifyCommands: (fileName) => [`Get-FileHash .\\${fileName} -Algorithm SHA256`],
    verifyHint: "The result must match the fingerprint above exactly.",
  },
  bash: {
    extension: ".sh",
    label: "Bash",
    highlight: highlightBash,
    upperCaseFingerprint: false,
    verifyCommands: (fileName) => [`sha256sum ${fileName}`, `shasum -a 256 ${fileName}`],
    verifyHint: "The result must match the fingerprint above; upper or lower case doesn’t matter.",
  },
};

export function languageOf(fileName: string): ScriptLanguage | undefined {
  return (Object.keys(LANGUAGES) as ScriptLanguage[]).find((language) =>
    fileName.endsWith(LANGUAGES[language].extension),
  );
}

/** The tag text for a Script's language, e.g. "PowerShell". */
export function languageLabel(language: ScriptLanguage): string {
  return LANGUAGES[language].label;
}

/** The commands a Visitor runs to check a download, and what to compare. */
export function verifyDownload(fileName: string, language: ScriptLanguage): { commands: string[]; hint: string } {
  return { commands: LANGUAGES[language].verifyCommands(fileName), hint: LANGUAGES[language].verifyHint };
}

/** Escapes `&`, `<` and `>` only, like Python's `html.escape(quote=False)`. */
function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function span(cls: string, text: string): string {
  return `<span class="t-${cls}">${escapeHtml(text)}</span>`;
}

/**
 * Runs a language's token pattern over the source. `classify` names the
 * colour class for a token, or undefined to leave it uncoloured.
 */
function colourTokens(
  source: string,
  pattern: RegExp,
  classify: (kind: string, text: string) => string | undefined,
): string {
  let out = "";
  for (const match of source.matchAll(pattern)) {
    const text = match[0];
    const kind = Object.entries(match.groups!).find(([, value]) => value !== undefined)![0];
    const cls = classify(kind, text);
    out += cls === undefined ? escapeHtml(text) : span(cls, text);
  }
  return out;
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

function highlightPowerShell(source: string): string {
  return colourTokens(source, PS_TOK, (kind, text) => {
    if (kind === "bcom" || kind === "com") return "com";
    if (kind === "str") return "str";
    if (kind === "var" || kind === "num") return "var";
    if (kind === "type") return "fn";
    if (kind === "op") return PS_OPS.has(text) ? "kw" : undefined;
    if (kind === "word" && PS_KW.has(text)) return "kw";
    if (kind === "word" && text.includes("-")) return "fn"; // Verb-Noun cmdlet
    return undefined;
  });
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

function highlightBash(source: string): string {
  return colourTokens(source, SH_TOK, (kind, text) => {
    if (kind === "com") return "com";
    if (kind === "str") return "str";
    if (kind === "var" || kind === "num") return "var";
    if (kind === "word" && SH_KW.has(text)) return "kw";
    if (kind === "word" && SH_FN.has(text)) return "fn";
    return undefined;
  });
}

export function highlight(source: string, language: ScriptLanguage): string {
  return LANGUAGES[language].highlight(source);
}

/** SHA-256 hex of the Script's bytes: upper case for PowerShell (Get-FileHash), lower for Bash (sha256sum). */
export function fingerprint(bytes: Uint8Array, language: ScriptLanguage): string {
  const hex = createHash("sha256").update(bytes).digest("hex");
  return LANGUAGES[language].upperCaseFingerprint ? hex.toUpperCase() : hex;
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
