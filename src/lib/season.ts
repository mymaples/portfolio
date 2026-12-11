/**
 * Which scene the Backdrop shows (ADR-0003): snow in Winter, the maple
 * leaves the rest of the year.
 */
export type SceneName = "leaves" | "snow";

/** Winter: December, January and February (0 = January), by the Visitor's local date. */
const WINTER_MONTHS: readonly number[] = [11, 0, 1];

/**
 * Runs inline as the Backdrop's last child, so before first paint. It sets
 * the Backdrop's `data-scene` from the Visitor's local date; `?scene=snow`
 * or `?scene=leaves` in the URL overrides it, so either scene can be
 * previewed at any time of year. It also marks `data-save-data` when the
 * Visitor saves data. CSS uses both to show the plain sky rather than the
 * fallback image while the snow loads, which on a phone it otherwise would.
 * The island then reads the scene with `sceneOf`. Kept as a string because
 * it is inlined verbatim and cannot import anything.
 */
export const sceneInitScript = `(function(b){try{var p=new URLSearchParams(location.search).get("scene");b.dataset.scene=p==="snow"||p==="leaves"?p:${JSON.stringify(WINTER_MONTHS)}.indexOf(new Date().getMonth())>=0?"snow":"leaves";var c=navigator.connection;if(c&&c.saveData)b.dataset.saveData=""}catch(e){}})(document.currentScript.parentElement)`;

/** The scene `sceneInitScript` picked for `backdrop`: leaves if it never ran. */
export function sceneOf(backdrop: HTMLElement): SceneName {
  return backdrop.dataset.scene === "snow" ? "snow" : "leaves";
}
