import type { SaidText } from "../model/SaidText.js"

/**
 * Where a value in a recording came from.
 *
 * "stated" is the default and the reason there IS a default: for the whole life of this format
 * every value was the observer's own, so a file that says nothing says "stated", and every recording
 * ever written stays true without being touched.
 *
 * The weaker ones are what let a reconstruction be run at all. A observer who says "a few minutes"
 * has not given a duration, and a timeline needs one; one who says the thing barred the road has
 * not given an angle, though a road's width and a plausible distance bound one. Refusing to write
 * those left a recording that could not play, which is a worse answer than a marked guess.
 *
 * The two at the ends were asked for by the GEIPAN (A. Cousyn, November 2026), and they are about one danger: a reconstruction
 * that is made to fit and then read as a validation. "established" names what was settled away from both the account and the
 * simulation, the only thing worth judging a reconstruction against; "fitted" names what was turned to make a hypothesis fit, and
 * nothing may be judged against it.
 */
export type Basis =
  /** Settled away from the observation and away from the reconstruction: a document, a register, a survey, a measurement made by
   * others away from the event (a crane's permit, a cadastre, a radar, a published orbit). It owes nothing to the account and
   * nothing to the simulation. It comes first for that independence, not for any precision: a document may be wrong or vague, and
   * how precise it is goes in `range`. `rationale` names the source. */
  | "established"
  /** Read off an instrument during the observation, by the observer or an investigator: a clock, a compass, an arm's-length gauge,
   * a picture. Part of the account still, but its error is the instrument's and not a memory's (see docs/witness-error-model.md). */
  | "measured"
  /** The observer said it. The default when a file states no basis at all. */
  | "stated"
  /** Worked out from what the observer said plus something checkable — a road's width, a place's
   * coordinates, the geometry of a bend. `rationale` carries the working. */
  | "derived"
  /** Chosen so the reconstruction has a value at all, on nothing the observer said. The list of
   * these IS the list of what to go back to the source for. */
  | "assumed"
  /** Moved, within what is known, to see whether a hypothesis can be made to fit — the knob a reading turns.
   *
   * It is the weakest of all, and deliberately so: the more of these a reconstruction holds, the easier it is to produce a
   * likeness, so a likeness obtained on them proves nothing. Nothing judges a reading against a fitted value (see ReadingCheck):
   * agreement there is the fitting, not a finding. `rationale` says which hypothesis it was turned for. */
  | "fitted"

/**
 * Where the observer said it: the passage of an interview a value comes from (see InterviewJson).
 *
 * The mirror of InterviewSightingRef, which points the other way, from a passage to the moment of
 * the observation it tells of. Both halves exist because an investigator reads in both directions:
 * from the account to what was said, and from what was said to the account.
 *
 * It is also, and this is the point, the whole history of what the observer said. A witness gone
 * back to corrects some things and leaves the rest standing, so a value corrected cites the LATER
 * interview and one nobody revisited goes on citing the FIRST: which interview each value cites IS
 * the record of what changed and what did not, and nothing has to keep successive versions of the
 * reconstruction to show it. Asked for by the GEIPAN (A. Cousyn, November 2026), whose worry is a
 * witness's memory contaminated by what was shown to them: what a value rests on is then a dated
 * statement, not "the account" in general.
 */
export interface SaidIn {
  /** The `id` of the case's interview event. Absent: the only interview the case holds. */
  interview?: string
  /** Which turn of speech, as an index into the transcript's `segments`. */
  segment: number
  /** The part of that segment's text it is about, as `[from, to)` character offsets. */
  range?: [number, number]
}

/**
 * What a value rests on, named: the thing an investigator would go and look at.
 *
 * A basis says what KIND of thing a value is (see Basis); this says WHICH thing, and the two answer
 * different questions. "derived" with the working in its `rationale` is honest and still leaves a
 * reader with nowhere to go; "established" is worth nothing at all until it names the register it
 * was established in. The GEIPAN put it plainly (A. Cousyn, November 2026): every determining
 * parameter should be tied to its origin — testimony, questionnaire, photograph, measurement,
 * outside calculation or working hypothesis — and the traceability has to be beyond reproach.
 *
 * One of these at a time, in the order they are declared. An assumed value has one too: a guess is
 * known by why it was made (its rationale) and by what it was made from, the night a book gives
 * when the hour it does not give is the one assumed. A fitted value has none: it was turned by the
 * author of a reading to test a hypothesis, which is all there is to say of where it comes from.
 */
export interface ValueSource {
  /** What the observer said, and where — see SaidIn. */
  said?: SaidIn
  /** A document: the questionnaire, a report, a paper, a register. Translatable, as a title is. */
  document?: SaidText
  /** Where in it: a page, a question's number, a line. */
  at?: string
  /** Its address, where it has one. */
  url?: string
  /** The `id` of a picture of the recording it was measured on (see Reference): a photograph lined
   * up on the scene, which is a measurement and not an illustration. */
  picture?: string
  /** The tool the measurement or the calculation was made in: "IPACO", "QGIS", "a theodolite". */
  tool?: string
}

/** What is wrong between a basis and the source it names (see Provenance.incoherence). */
export type Incoherence = "established-on-said" | "fitted-with-source"

/** A value with its provenance beside it — what any field of a recording may be written as, in
 * place of the bare value. */
export interface StatedValue<T = unknown> {
  value: T
  /** Absent means "stated": see Basis. */
  basis?: Basis
  /** Why this value, and why that basis — the working for a derivation ("a 5.5 m carriageway at
   * 20-100 m spans 15 to 3 degrees; 8 taken"), or what a guess was chosen for. Optional because a
   * stated value's justification is the account itself, which is already in the recording.
   *
   * A plain string, or one per language as a title is (see SaidText): a report on a case is read in its reader's language, and a
   * justification left in the language its author wrote it in is the one part of it that reader cannot read. */
  rationale?: SaidText
  /**
   * How it was obtained, from a closed list per kind of value (see WitnessError.HOW): a time read on a `clock`, `anchored` to a dated
   * event or `estimated`; a size `shown-on-the-spot`, through an `arm-length-gauge` or a `recalled-object`; an elevation on a
   * `clinometer`, a heading on a `compass`, either on a `phone` or an `instrument` not named, from a `landmark` or `estimated`; a distance from `occlusion`, a `known-size`, `triangulation` or `estimated`. It
   * is what selects the law of its error. Absent means an unqualified estimate.
   */
  how?: string
  /**
   * How far what is known lets it be, when that is less than nothing and more than the value: a number's least and greatest
   * (`[50.5, 51.6]`), or a time's EDTF interval (`"1976-06/1976-07"`, the sources' June or July). A bound nothing sets is `null`:
   * `[350, null]` is "at least 350", a distance behind the first obstacle, open to infinity and never brought back onto it (S. Baron's
   * HVS protocol, November 2026). Not both. The value is the one chosen within it
   * to draw the scene; a reading of the observation may move it anywhere within it, and contradicts what is known beyond (see
   * ReadingCheck). Absent: a stated, derived or measured value is what is known; an assumed one is free.
   */
  range?: ValueRange
  /** What it rests on — see ValueSource. */
  source?: ValueSource
}

/** See StatedValue.range. */
export type ValueRange = NumberRange | string

/** A number's least and greatest, either of them `null` when nothing bounds it on that side (see StatedValue.range). */
export type NumberRange = [number | null, number | null]

/** What is known about one path, once the value has been taken out of it. */
export interface ProvenanceEntry {
  basis: Basis
  /** See StatedValue.rationale. */
  rationale?: SaidText
  /** See StatedValue.how. */
  how?: string
  /** See StatedValue.range. */
  range?: ValueRange
  /** See StatedValue.source. */
  source?: ValueSource
  /**
   * The value this was said ABOUT, kept so the saying can expire.
   *
   * A basis describes one value, not one field. The moment an author types over a guessed duration,
   * the guess is gone and "assumed, because the account only said a few minutes" is no longer true
   * of what is there — it would credit the author's own work to a machine. Comparing on the way out
   * catches that without every one of the editor's field handlers having to remember to say so, and
   * without a fortieth place for the rule to be forgotten.
   */
  of?: unknown
}

/**
 * The element of a list a path goes through, said otherwise than by its place: what it is known by (`id=…`, `sourceId=…`, `t=…`,
 * whichever it has first), and how long the list was. A keyframe has nothing to be known by but its instant, which moving it changes;
 * the length tells such a move, the list as long as it was, from a keyframe taken away.
 */
export interface StepAnchor {
  /** What the element is known by, or undefined for an element that has nothing to be: its place is then all there is. */
  identity?: string
  /** How many elements the list held. */
  length: number
}

/** A plain JSON object — what the walk descends into. Arrays are walked too, by index. */
type JsonObject = Record<string, unknown>

/**
 * Takes provenance out of a recording on the way in, and puts it back on the way out.
 *
 * Any field of a recording may be written either bare or as {@link StatedValue}. That is a decision
 * about the FILE, not about the model: every consumer in this project — the astronomy, the
 * renderers, the six thousand lines of editor — reads plain numbers and strings, and making each of
 * them unwrap would be a change to everything in exchange for a fact none of them use.
 *
 * So the wrapper lives exactly as long as the file does. {@link strip} runs before the recording is
 * read and hands back a plain one plus a table of what it removed; {@link restore} puts it back
 * before the recording is written. In between, the model is what it has always been, and the
 * provenance rides along on the Sighting as one map rather than as a thousand wrappers.
 *
 * Paths are dot-joined with array indices as steps ("time", "place.locations.0.lat",
 * "timeline.keyframes.1.shapes.0.shape.angular.widthDeg"), which is also how a provider names them
 * (see NarrativeClaim.path) — one vocabulary, so a claim can be stored without translation.
 */
export class Provenance {

  /** The bases from the weakest to the strongest: what a value worked out of several is said on is the weakest of theirs. */
  static readonly WEAKEST_FIRST: readonly Basis[] = ["fitted", "assumed", "derived", "stated", "measured", "established"]

  /** Whether `basis` is weaker than `than` (see WEAKEST_FIRST). */
  static weaker(basis: Basis, than: Basis): boolean {
    return Provenance.WEAKEST_FIRST.indexOf(basis) < Provenance.WEAKEST_FIRST.indexOf(than)
  }

  /**
   * Which element of each list on its way a path goes through, kept so the path can follow it (see follow): one per step of the path,
   * set only at the steps that are an index. Never written to the file, where what a value rests on sits on the value itself; it is only
   * the path in memory that an index can leave behind. Apart from the entries, which are what was said and are handed out as they are.
   */
  private readonly anchors = new Map<string, (StepAnchor | undefined)[]>()

  private constructor(private readonly entries: Map<string, ProvenanceEntry>) {
  }

  /**
   * Whether a value is one a reading may move freely: one the account never settled ("assumed"), or one turned to make a
   * hypothesis fit ("fitted").
   *
   * Moving it is not a contradiction, and agreeing with it is not a finding: it was put there to be moved. Nothing is tested
   * against such a value (see ReadingCheck), which is the whole point of marking it — a likeness obtained by turning knobs is a
   * likeness and no more.
   */
  /**
   * Whether two values are the same, a number being the same as another a rounding away: what a value is read and written back as through a
   * change of unit (0.05° read as 0.049999999999999996) was not typed over, and keeps what was said of it.
   */
  static same(a: unknown, b: unknown): boolean {
    if (typeof a === "number" && typeof b === "number") return a === b || Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b))
    if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((item, index) => Provenance.same(item, b[index]))
    if (typeof a === "object" && a !== null && typeof b === "object" && b !== null && !Array.isArray(a) && !Array.isArray(b)) {
      const keys = new Set([...Object.keys(a), ...Object.keys(b)])
      return [...keys].every(key => Provenance.same((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]))
    }
    return a === b
  }

  static free(entry: ProvenanceEntry | undefined): boolean {
    return entry?.basis === "assumed" || entry?.basis === "fitted"
  }

  /**
   * What is wrong between a basis and the source it names, when something is: the two answer different questions (see ValueSource), but
   * not every pair of answers holds together.
   *
   * `established-on-said`: an established value that rests on what the witness said. Established is what owes nothing to the account
   * (see Basis); what the witness said is the account itself, so it is stated, or derived when worked out of what was said.
   *
   * `fitted-with-source`: a fitted value that names a source. It was turned by the author of a reading to test a hypothesis, and that is
   * where it comes from; a value that rests on something else is stated, derived, measured or assumed.
   *
   * Every other pair holds: a measured value may rest on what was said (a witness who read a watch and says so), a stated one on a
   * document (the questionnaire filled in), and an assumed one on what bounds the guess (the night of August 31 that a book gives, when
   * the hour it does not give is the one assumed: Lubbock, 1951).
   */
  static incoherence(entry: { basis?: Basis, source?: ValueSource } | undefined): Incoherence | undefined {
    const source = entry?.source
    if (entry?.basis === "established" && source?.said) return "established-on-said"
    if (entry?.basis === "fitted" && source && Object.keys(source).length > 0) return "fitted-with-source"
    return undefined
  }

  /**
   * The basis a source proposes in place of `basis`, when `basis` does not hold with it (see incoherence): what the witness said makes an
   * established or a fitted value stated. Nothing when the pair holds together, or when the source settles nothing.
   */
  static basisFor(source: ValueSource | undefined, basis: Basis): Basis | undefined {
    const incoherence = Provenance.incoherence({ basis, source })
    return incoherence === "established-on-said" || (incoherence === "fitted-with-source" && source?.said) ? "stated" : undefined
  }

  static empty(): Provenance {
    return new Provenance(new Map())
  }

  get size(): number {
    return this.entries.size
  }

  /** What is known about `path`, or undefined for a value nobody said anything about — which means
   * "stated", the same as if the file had said so. */
  at(path: string): ProvenanceEntry | undefined {
    return this.entries.get(path)
  }

  /** Every path with a basis, in insertion order. */
  paths(): string[] {
    return [...this.entries.keys()]
  }

  /** Every value that names what it rests on, with its path and its basis — what a report's
   * traceability table is made of (see ValueSource). */
  sourced(): { path: string, basis: Basis, source: ValueSource }[] {
    return [...this.entries]
      .filter(([, entry]) => entry.source !== undefined)
      .map(([path, entry]) => ({ path, basis: entry.basis, source: entry.source! }))
  }

  /**
   * The interviews this recording cites, in the order they are first cited.
   *
   * What each one accounts for is the history of what the observer said: a value corrected by a
   * later interview cites that one, and one nobody went back over goes on citing the first (see
   * SaidIn). Which is the later is the CASE's to say, from the dates of its interview events;
   * nothing here knows them, and nothing here guesses. A citation that names no interview (the only
   * one a case holds) is not listed, since there is nothing to tell apart.
   */
  interviewsCited(): string[] {
    const cited: string[] = []
    for (const { source } of this.sourced()) {
      const id = source.said?.interview
      if (id !== undefined && !cited.includes(id)) cited.push(id)
    }
    return cited
  }

  /** The paths whose value was said in that interview — what it accounts for. With no `id`, the
   * paths said in the interview a citation names none of. */
  pathsFromInterview(id?: string): string[] {
    return this.sourced().filter(({ source }) => source.said !== undefined && source.said.interview === id).map(({ path }) => path)
  }

  /** Records what is known about `path`. A "stated" entry with no rationale is dropped rather than
   * stored: it is the default, and writing it would put noise in every file. */
  set(path: string, entry: ProvenanceEntry): void {
    if (entry.basis === "stated" && entry.rationale === undefined && entry.how === undefined && entry.range === undefined
      && entry.source === undefined) {
      this.entries.delete(path)
    } else {
      this.entries.set(path, entry)
    }
    // Said anew by a caller that named the place it holds now: anchored there at the next follow.
    this.anchors.delete(path)
  }

  /**
   * Moves every path to where its value now is in `json`, the recording as it is about to be written, and forgets the paths whose value
   * is gone.
   *
   * A path names the elements of a list by their place ("timeline.keyframes.3"), and the place of an element changes whenever one is put
   * before it or taken away: a keyframe added at the start would hand the colour said of the fourth to the fifth. So each entry keeps what
   * the elements on its way are known by (see StepAnchor) and the path is put back on them here: an element found elsewhere in its list
   * takes its path there; one with nothing to be known by keeps its place; one known by nothing found any more is the same element moved
   * (a keyframe moved in time) when its list is as long as it was, and gone with its provenance otherwise. An entry not yet anchored (just
   * set, by a caller that named the place it holds now) is anchored on what is there.
   *
   * Paths stay what everything else names a value by, the file, the claims of a draft and a report's table alike: only the index in them
   * moves.
   */
  follow(json: unknown): void {
    const followed: [string, ProvenanceEntry, (StepAnchor | undefined)[]][] = []
    for (const [path, entry] of this.entries) {
      const steps = path.split(".")
      const anchors: (StepAnchor | undefined)[] = []
      let at: unknown = json
      let gone = false
      for (let index = 0; index < steps.length && !gone; index++) {
        if (Array.isArray(at) && /^\d+$/.test(steps[index])) {
          const kept = this.anchors.get(path)?.[index]
          const place = Provenance.placeOf(at, Number(steps[index]), kept)
          if (place === undefined) {
            gone = true
            break
          }
          steps[index] = String(place)
          anchors[index] = { identity: Provenance.identityOf(at[place]), length: at.length }
        }
        at = typeof at === "object" && at !== null ? (at as JsonObject)[steps[index]] : undefined
      }
      if (gone) continue
      followed.push([steps.join("."), entry, anchors])
    }
    this.entries.clear()
    this.anchors.clear()
    for (const [path, entry, anchors] of followed) {
      this.entries.set(path, entry)
      if (anchors.length > 0) this.anchors.set(path, anchors)
    }
  }

  /** Where in `list` the element `anchor` knew at `place` is now, or undefined when it is gone (see follow). */
  private static placeOf(list: unknown[], place: number, anchor: StepAnchor | undefined): number | undefined {
    if (anchor === undefined || anchor.identity === undefined) return place
    if (place < list.length && Provenance.identityOf(list[place]) === anchor.identity) return place
    const found = list.findIndex(element => Provenance.identityOf(element) === anchor.identity)
    if (found >= 0) return found
    return list.length === anchor.length && place < list.length ? place : undefined
  }

  /** What an element of a list is known by, whatever moves it: its `id`, its `sourceId` (a shape in a keyframe), or its instant `t`. */
  private static identityOf(element: unknown): string | undefined {
    if (typeof element !== "object" || element === null || Array.isArray(element)) return undefined
    const held = element as JsonObject
    if (typeof held.id === "string") return `id=${held.id}`
    if (typeof held.sourceId === "string") return `sourceId=${held.sourceId}`
    if (typeof held.t === "number") return `t=${held.t}`
    return undefined
  }

  /** Forgets everything known about `path` and everything under it — what an author editing a
   * field by hand does to a guess that was there: the value is now theirs, whatever it was before. */
  clear(path: string): void {
    for (const known of this.entries.keys()) {
      if (known === path || known.startsWith(`${path}.`)) {
        this.entries.delete(known)
        this.anchors.delete(known)
      }
    }
  }

  /**
   * `json` with every {@link StatedValue} replaced by its own value, and a Provenance holding what
   * was taken out.
   *
   * Returns a new object; the argument is untouched. A recording that carries no provenance at all
   * comes back deep-equal to what went in, which is every recording written before this existed.
   */
  static strip<T>(json: T): { recording: T, provenance: Provenance } {
    const provenance = new Provenance(new Map())
    const recording = Provenance.stripValue(json, [], provenance) as T
    provenance.follow(recording)
    return { recording, provenance }
  }

  /** `json` with each path `provenance` knows about written back as a {@link StatedValue}. Returns
   * a new object; the argument is untouched. */
  static restore<T>(json: T, provenance: Provenance): T {
    if (provenance.size === 0) {
      return json
    }
    // Copied only along the paths it writes to, each object once: the rest is the recording's own, shared, and never written to.
    // A whole copy made a fourteen-megabyte recording cost a clone at every save and every edit, for a few wrapped values.
    const restored = { ...json } as unknown as JsonObject
    const copies = new Set<object>([restored])
    for (const path of provenance.paths()) {
      const entry = provenance.at(path)!
      const steps = path.split(".")
      const holder = Provenance.writableHolderOf(restored, steps, copies)
      if (!holder) {
        // The path no longer exists: a shape deleted, a keyframe removed. Its provenance goes with
        // it rather than resurrecting an empty wrapper where the value used to be.
        continue
      }
      const last = steps[steps.length - 1]
      const value = holder[last]
      if (value === undefined) {
        continue
      }
      // The value this basis was said about has been replaced since — by an author typing over it,
      // most likely. It is theirs now, and it goes out bare. See ProvenanceEntry.of.
      if (entry.of !== undefined && !Provenance.same(entry.of, value)) {
        continue
      }
      holder[last] = {
        value,
        ...(entry.basis === "stated" ? {} : { basis: entry.basis }),
        ...(entry.rationale === undefined ? {} : { rationale: entry.rationale }),
        ...(entry.how === undefined ? {} : { how: entry.how }),
        ...(entry.range === undefined ? {} : { range: entry.range }),
        ...(entry.source === undefined ? {} : { source: entry.source })
      } satisfies StatedValue
    }
    return restored as unknown as T
  }

  /**
   * What `json` holds once the wrappers around it are taken off, and only those: the very object of the file, not a copy, so that a field
   * written to it is written where a reader of the file finds it. An interpretation may say on what it rests as a whole
   * ({ value: { bodies… }, basis, source }): its fields are then under `value`, and one written beside `value` is lost on reading (see
   * strip). What it holds is left as it is, wrapped values and all.
   */
  static within<T>(json: T | StatedValue<T>): T {
    let held: unknown = json
    while (Provenance.isWrapper(held)) held = held.value
    return held as T
  }

  /** True when `value` is a wrapper rather than a plain object of the recording's own.
   *
   * The test is the presence of a `value` key, and it is deliberately not cleverer than that: no
   * field of a recording is an object with a `value` key of its own, and a rule that also demanded
   * a `basis` would silently drop a rationale written without one. */
  static isWrapper(value: unknown): value is StatedValue {
    return typeof value === "object" && value !== null && !Array.isArray(value) && "value" in value
  }

  private static stripValue(value: unknown, at: string[], into: Provenance): unknown {
    if (Provenance.isWrapper(value)) {
      into.set(at.join("."), {
        basis: value.basis ?? "stated",
        ...(value.rationale === undefined ? {} : { rationale: value.rationale }),
        ...(value.how === undefined ? {} : { how: value.how }),
        ...(value.range === undefined ? {} : { range: value.range }),
        ...(value.source === undefined ? {} : { source: value.source }),
        of: value.value
      })
      // Recur: a wrapped object may hold wrapped fields of its own.
      return Provenance.stripValue(value.value, at, into)
    }
    if (Array.isArray(value)) {
      return value.map((item, index) => Provenance.stripValue(item, [...at, String(index)], into))
    }
    if (typeof value === "object" && value !== null) {
      return Object.fromEntries(
        Object.entries(value).map(([key, held]) => [key, Provenance.stripValue(held, [...at, key], into)])
      )
    }
    return value
  }

  /**
   * The object holding the last step of `steps`, as a copy of its own that may be written to: each object on the way is copied the
   * first time a path goes through it (`copies` remembers which are), so that nothing of the recording itself is ever written to.
   * Creates nothing: a path into something that is no longer there returns undefined.
   */
  private static writableHolderOf(root: JsonObject, steps: string[], copies: Set<object>): JsonObject | undefined {
    let at = root
    for (const step of steps.slice(0, -1)) {
      const next: unknown = at[step]
      if (typeof next !== "object" || next === null) return undefined
      if (copies.has(next)) {
        at = next as JsonObject
        continue
      }
      const copy = (Array.isArray(next) ? [...next] : { ...next }) as JsonObject
      copies.add(copy)
      at[step] = copy
      at = copy
    }
    return at
  }
}
