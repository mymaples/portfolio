/**
 * Inline code in Case text: backtick pairs mark code, as in `-WhatIf`.
 * Pure module: no Astro runtime imports.
 */

/** Splits text on backtick pairs so `code` spans can be rendered as code. */
export function splitInlineCode(text: string): { code: boolean; text: string }[] {
  return text
    .split("`")
    .map((part, index) => ({ code: index % 2 === 1, text: part }))
    .filter((part) => part.text !== "");
}
