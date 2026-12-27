/**
 * Inline code in Case text: backtick pairs mark code, as in `-WhatIf`.
 * Also finds the long names in it that may need to break on a small phone.
 * Pure module: no Astro runtime imports.
 */

/** Splits text on backtick pairs so `code` spans can be rendered as code. */
export function splitInlineCode(text: string): { code: boolean; text: string }[] {
  return text
    .split("`")
    .map((part, index) => ({ code: index % 2 === 1, text: part }))
    .filter((part) => part.text !== "");
}

/**
 * Splits plain text around its long joined-up names, such as SoftwareDistribution:
 * from 16 characters, a name can be wider than a small phone with larger text.
 * Each comes as the words it is made of, the places where it may break; the
 * rest stays as strings.
 */
export function splitLongNames(text: string): (string | string[])[] {
  return text
    .split(/(\S{16,})/)
    .map((part, index) => {
      const words = index % 2 === 1 ? part.split(/(?<=[a-z])(?=[A-Z])/) : [part];
      return words.length > 1 ? words : part;
    })
    .filter((part) => part !== "");
}
