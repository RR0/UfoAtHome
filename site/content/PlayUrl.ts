/**
 * What the Player page's address asks of the player, as the attributes of the `<rr0-sighting>` it holds.
 *
 * The page script that does it is written out here once, as the page carries it (the same text is what the tests run), so that what a link says and
 * what the element is given cannot drift apart. An attribute is set only for what the address says: a link that says nothing of the map leaves the
 * map as it is by default, and one that says `labels=0` is the only one that turns the chips off.
 *
 * - `d=` a LENGTH of time from the start of the observation, as durations are said: `d=90`, `d=1:30`, `d=1m30s`, `d=PT1M30S` (attribute `start-time`);
 * - `t=` a TIME said during the observation, `t=02:33:15` or with its day `t=2026-08-11T02:33:15` (attribute `start-clock`), which the recording
 *   places once it is loaded. `t=125`, which links shared before the two were told apart say, is still a number of seconds from the start; a
 *   `d=` beside it wins over that;
 * - `observer=` which recording of a case opens first;
 * - `labels=0` hides the summary chips, `map=1` opens the observer map, `moments=0` hides the named moments, `compare=1` sets the account beside
 *   the interpretation;
 * - `info=1` opens what the recording — or the case — says of itself; on a case, `timeline=0` hides its history and `events=all` opens every
 *   event it holds, which is how this site's own demos of a case are linked: everything the case has, in the order of time, no list to pick from.
 *   `events=` also takes the events to open by name, separated by commas: the id of their event in the case, else their file's name
 *   (`events=1947-06-24-ArnoldKennethE-aaf`, `events=interpretation-mont-rainier-pelicans`), which is what the case's share dialog writes for a
 *   reading chosen (see CaseElement's open-events). `analysis=1` opens the case on its analysis (see CaseAnalysisElement), `render=0` without what is open.
 *
 * Whether a value is a length or a time of day that can be read is the element's to say (see PlaybackPosition): this only tells a time of day
 * from a length by its shape, to put it in the right attribute, and passes the text on as it was written.
 */
export class PlayUrl {

  /** The page script's `playAttributes(search)`: the `[name, value]` pairs to set on the player, from the address's query string. */
  static readonly SCRIPT = `const playAttributes = search => {
  const params = new URLSearchParams(search)
  const said = name => (params.get(name) ?? "").trim()
  const attributes = []
  const length = said("d")
  const time = said("t")
  if (length !== "") attributes.push(["start-time", length])
  // A time of day (hours and minutes, with its day perhaps) is not a length: t=02:33 and t=2026-08-11T02:33:15. A bare number is the seconds links
  // shared before the two were told apart say, and an explicit d= outranks it.
  if (time !== "") {
    if (/^(\\d{4}-\\d{2}-\\d{2}[T ])?T?\\d{1,2}:\\d{2}(:\\d{2}([.,]\\d+)?)?$/.test(time)) attributes.push(["start-clock", time])
    else if (length === "") attributes.push(["start-time", time])
  }
  // The chips are on unless told off; the others are off unless asked.
  if (params.get("labels") !== "0") attributes.push(["show-labels", ""])
  if (params.get("map") === "1") attributes.push(["show-observer-map", ""])
  if (params.get("moments") === "0") attributes.push(["hide-milestones", ""])
  if (params.get("compare") === "1") attributes.push(["compare-account", ""])
  if (params.get("info") === "1") attributes.push(["show-info", ""])
  // A case's own two: its history, and what of it is open. Harmless on a recording, which has neither.
  if (params.get("timeline") === "0") attributes.push(["show-timeline", "false"])
  if (params.get("analysis") === "1") attributes.push(["show-analysis", ""])
  if (params.get("render") === "0") attributes.push(["show-render", "false"])
  const events = said("events")
  if (events !== "") attributes.push(["open-events", events])
  const observer = said("observer")
  if (observer !== "") attributes.push(["observer", observer])
  return attributes
}
/* Where a file of this site is read, on a copy of the site served from one's own machine: there first, since a link to one always carries the
   public address, and a demo being worked on was shown as last published. The public address stays the one asked for, and the one shared. */
const addressesOf = (requested, page) => {
  const published = "https://ufoathome.org/"
  const local = /^(localhost|127\\.0\\.0\\.1|\\[::1\\]|.+\\.localhost)$/.test(page.hostname)
  return local && requested.startsWith(published) ? [page.origin + "/" + requested.slice(published.length), requested] : [requested]
}`
}
