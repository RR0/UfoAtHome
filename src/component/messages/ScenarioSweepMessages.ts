/** What the sweep of a case's uncertain conditions says (see ScenarioSweep, ScenarioSweepElement, scripts/scenario-sweep.ts). Each `{name}` is filled where it is said. */
export interface ScenarioSweepMessages {
  /** The panel's heading, and what it does, in the (?) beside it. */
  heading: string
  hint: string
  /** A case that states no uncertain condition: nothing to sweep. */
  noConditions: string
  /** What the case leaves open: `{places}` candidate places, `{dates}` (its interval, from `{from}` to `{to}`). */
  open: string
  /** The button that plays every reading over every scenario. */
  run: string
  /** While it runs: `{done}` steps of `{total}`. */
  running: string
  failed: string
  /** The verdicts the same in the `{played}` scenarios explored: never said robust, which would claim more than the scenarios explored. */
  robustPlausible: string
  robustExclusion: string
  /** Conditional, `{where}` saying where it holds. */
  conditional: string
  /** Where a conditional verdict holds: at `{places}`, on `{dates}`, in `{scenarios}`; what joins two of a list. */
  atPlaces: string
  onDates: string
  inScenarios: string
  or: string
  /** What sets a verdict apart from how it moved, with the spaces the language puts round it. */
  colon: string
  /** At the account's own place, where a conditional verdict holds. */
  atOwnPlace: string
  /** The account's own place, where it is played as written. */
  ownPlace: string
  /** How a verdict moved from the verdict as written. */
  asWrittenPlausible: string
  asWrittenExcluded: string
  /** plausible as written, robust plausible; excluded as written, robust exclusion; plausible → excluded everywhere; excluded → plausible
   * everywhere; plausible → conditional; excluded → conditional. */
  becomesRobust: string
  becomesRobustExclusion: string
  excludedEverywhere: string
  plausibleEverywhere: string
  becomesConditional: string
  plausibleOnlyIf: string
  /** A reading that depends on nothing the scenarios move. */
  independent: string
  /** It holds in `{holds}` scenarios of `{played}`. */
  holdsIn: string
  /** What the reading depends on: the wind, the relief of the place. */
  dependsWind: string
  dependsRelief: string
  /** In a scenario: `{n}` of the comparisons the relief of the place hides. */
  hiddenByRelief: string
  /** The alerts of the sky: a candidate incompatible, compatible, or compatible only `{where}`, in every scenario of an account. */
  alertsHeading: string
  alertExcluded: string
  alertPlausible: string
  alertConditional: string
  noAlert: string
  /** The column heads of the table, and of the scenarios of one reading. */
  account: string
  reading: string
  verdict: string
  scenario: string
  wind: string
  said: string
  drawn: string
  /** The row of a reading as written. */
  asWritten: string
  /** A judge's summary: `{agreed}` of `{compared}` reproduced, median `{median}`. */
  summary: string
  /** The ground wind of a scenario: towards `{toward}`°, `{speed}` m/s. */
  windValue: string
  /** Keeps the scenarios ticked as readings of the case; says how many were added. */
  keep: string
  kept: string
  /** What the candidates of the sky are called. */
  bodies: { Moon: string, Venus: string, Mars: string, Jupiter: string, Saturn: string, ISS: string }
  /** The title of a reading played under a scenario: `{title}`, `{place}` with its preposition (see atPlaces, atOwnPlace), on `{date}`. */
  scenarioTitle: string
  /** The form of the conditions themselves (see UncertainConditionsForm). */
  form: ScenarioSweepFormMessages
}

/** What the form of a case's uncertain conditions says. */
export interface ScenarioSweepFormMessages {
  /** Its fold, and what the case's conditions are, before the fields. */
  heading: string
  intro: string
  dates: string
  from: string
  to: string
  /** Whether a candidate date is a day, played at each account's own time of day, or an instant. */
  each: string
  eachInstant: string
  eachDay: string
  /** How the candidates are gone through, dates and places. */
  sweep: string
  modes: { bounds: string, step: string, points: string, deltas: string }
  placeModes: { bounds: string, step: string, points: string, deltas: string }
  stepMinutes: string
  points: string
  pointsHint: string
  deltasMinutes: string
  deltasMinutesHint: string
  rationale: string
  places: string
  add: string
  remove: string
  name: string
  lat: string
  lng: string
  /** The accounts a place is a candidate for, every one when none is ticked. */
  for: string
  forHint: string
  /** Whether each account's own place is played as well. */
  own: string
  stepKm: string
  placePoints: string
  placePointsHint: string
  deltasKm: string
  deltasKmHint: string
  /** Which scenarios are offered as readings once judged. */
  keep: string
  keepHint: string
  keeps: { telling: string, robust: string, conditional: string, all: string, none: string }
}
