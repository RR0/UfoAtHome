/**
 * What of a survey of today a scene of another day draws: a way, a line, a building the survey dates stands from its date to its end; one it does
 * not date is today's, and is drawn only for a recording of the time today's network already stands for.
 *
 * A survey describes the ground of the day it was made. A tramway laid in 2018 drawn along the street a crowd stood in in 1897 is not a lesser
 * detail of the scene, it is a false one, as a catenary drawn over a line that has none (see RailwayLine.electrification): missing is better than
 * wrong. OpenStreetMap dates some of what it holds (`start_date`, `end_date`), and that much is kept for any day; the rest is the network of the
 * last decades, whose roads, tracks and buildings were mostly laid after the war, and is not drawn before UNDATED_SINCE_YEAR.
 *
 * Only what comes of a survey by itself is weighed here: what the author states (the decor, a road adopted, a survey asked for at every play) is
 * theirs, of whatever day they say.
 */
export class SurveyEra {
  /** The year from which an undated element of a survey of today is taken to stand already. */
  static readonly UNDATED_SINCE_YEAR = 1945

  /**
   * Whether a surveyed element stood at `date`: between the dates the survey gives it where it gives them, and from UNDATED_SINCE_YEAR otherwise.
   * Every element stood at no date (a recording with no day).
   */
  static stood(date: Date | undefined, since?: string, until?: string): boolean {
    if (!date) return true
    const year = date.getUTCFullYear() + date.getUTCMonth() / 12
    const end = SurveyEra.yearOf(until, true)
    if (end !== undefined && end <= year) return false
    const start = SurveyEra.yearOf(since, false)
    return start !== undefined ? start <= year : date.getUTCFullYear() >= SurveyEra.UNDATED_SINCE_YEAR
  }

  /** The year of the land cover that says where the woods are. */
  static readonly WOODS_SURVEYED_YEAR = 2017
  /** How old a tree of the height the woods are drawn at is, about: what a map of the woods says of the years before it. */
  static readonly WOOD_AGE_YEARS = 40

  /** Whether the woods of the land cover stood at `date`, already tall: a map of 2017 proves nothing of the trees of 1950. */
  static woodsStood(date: Date | undefined): boolean {
    return !date || date.getUTCFullYear() >= SurveyEra.WOODS_SURVEYED_YEAR - SurveyEra.WOOD_AGE_YEARS
  }

  /**
   * The year an OpenStreetMap date says, as a fraction of years, where it says one: "1897", "1897-04", "1897-04-12", "~1900", "before 1900",
   * "1890..1900", "C19". Of a span or a century, the end of it for a start (the element surely stood by then) and its beginning for an end (it surely
   * did not stand after): what is uncertain is not drawn.
   */
  static yearOf(text: string | undefined, isEnd: boolean): number | undefined {
    if (!text) return undefined
    const century = /^\s*C(\d{1,2})\s*$/i.exec(text)
    if (century) {
      const n = Number(century[1])
      return isEnd ? (n - 1) * 100 : n * 100
    }
    const dates = [...text.matchAll(/(\d{4})(?:-(\d{2}))?/g)].map(([, y, m]) => Number(y) + (m ? (Number(m) - 1) / 12 : 0))
    if (dates.length === 0) return undefined
    return isEnd ? Math.min(...dates) : Math.max(...dates)
  }
}
