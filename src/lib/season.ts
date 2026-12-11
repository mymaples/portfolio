/**
 * Which scene the Backdrop shows (ADR-0003): snow in winter, the maple
 * leaves the rest of the year.
 */
export type BackdropSeason = "winter" | "autumn";

/** Months (0 = January) that get snow: December, January, February. */
export const WINTER_MONTHS: readonly number[] = [11, 0, 1];

/**
 * Pure: the season for the Visitor's local `date`. A `?season=winter` or
 * `?season=autumn` in `search` (a `location.search` string) overrides the
 * date, so either scene can be previewed at any time of year.
 */
export function backdropSeason(date: Date, search = ""): BackdropSeason {
  const forced = new URLSearchParams(search).get("season");
  if (forced === "winter" || forced === "autumn") return forced;
  return WINTER_MONTHS.includes(date.getMonth()) ? "winter" : "autumn";
}
