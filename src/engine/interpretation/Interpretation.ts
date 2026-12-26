import type { SaidPosition } from "../model/SaidPosition.js"
import type { DecorLight, DecorModelRef } from "../model/Decor.js"
import type { People } from "../model/People.js"
import type { SaidText } from "../model/SaidText.js"
import type { FlareSalvoJson } from "../../modules/interpretations/flares/DecoyFlare.js"
import type { LanternLaunchJson } from "../../modules/interpretations/lanterns/SkyLantern.js"
import type { BirdFlockJson } from "../../modules/interpretations/birds/BirdFlock.js"
import type { DroneFlightJson } from "../../modules/interpretations/drones/DroneFlight.js"
import type { BalloonFlightJson } from "../../modules/interpretations/balloons/BalloonFlight.js"
import type { KiteFlightJson } from "../../modules/interpretations/kites/KiteFlight.js"
import type { AirshipFlightJson } from "../../modules/interpretations/airships/AirshipFlight.js"
import type { AircraftKind } from "../traffic/AircraftModels.js"

/**
 * What somebody believes was there: bodies in metres, standing in the world, that a account's
 * angles are then confronted with.
 *
 * A recording states angles and nothing else (see Sighting), and that stays true: an
 * interpretation is not more of the account, it is a claim ABOUT it, and it is tested by drawing
 * it where it says and seeing whether it looks the way the observer said. Two places hold one:
 *
 * - The recording itself, singular (`SightingRecordingJson.interpretation`): what the OBSERVER took
 *   it to be — "a craft standing on legs in the gully, a hundred feet away". Its author is the
 *   observer, so it names none.
 * - The case, plural: its events of type `interpretation` (see InterpretationEventJson), each by an
 *   identified analyst and naming the recording it interprets by that recording's `id`. The case
 *   points at the account, never the other way round.
 *
 * Both have the same shape, so either can stand in for the other: a reader replays the raw
 * account, or the observer's own reading of it, or any analyst's — one at a time.
 *
 * Nothing here is a default. No recording gets a body it did not state, because a body is a dozen
 * free parameters and a default would be a claim nobody made.
 */
export interface InterpretationJson {
  /** What the claim is, in a few words — "Craft on its legs", "Weather balloon at 3 km". */
  title?: SaidText
  bodies: BodyJson[]
  /** Fires the interpretation lights on the ground, as their smoke — see SmokeSource. */
  smoke?: SmokeSource[]
  /** Salvoes of decoy flares an aircraft dispensed, computed into bodies when shown — see FlareSalvoJson. */
  flares?: FlareSalvoJson[]
  /** Sky lanterns let go from the ground, computed into bodies when shown — see LanternLaunchJson. */
  lanterns?: LanternLaunchJson[]
  /** Birds, alone or in flocks, computed into bodies when shown — see BirdFlockJson. */
  birds?: BirdFlockJson[]
  /** Drones, alone or in groups, computed into bodies when shown — see DroneFlightJson. */
  drones?: DroneFlightJson[]
  /** Balloons, one or let go together, computed into bodies when shown — see BalloonFlightJson. */
  balloons?: BalloonFlightJson[]
  /** Airships, each computed into a body when shown — see AirshipFlightJson. */
  airships?: AirshipFlightJson[]
  /** Kites, each held on its line in the wind, with the lanterns hung on it, computed into bodies when shown — see KiteFlightJson. */
  kites?: KiteFlightJson[]
  /**
   * When this interpretation is a VARIANT of the account: what the observer would have to have erred by for the account to be a
   * misperception of a candidate, as the candidate search found it (see CandidateSearch, docs/witness-error-model.md). The account never
   * changes: the variant is the transformation, kept so it can be replayed and computed again when the error model changes.
   */
  variant?: VariantJson
  /**
   * When this interpretation is another reading played under one scenario of what the case leaves open (a candidate place, a candidate
   * date: see UncertainConditionsJson): which scenario, and which reading it was played from. What it took from that place and date (the
   * wind archived there) is established given the scenario, and only given it. Such a reading is a result of the scenario sweep
   * (ScenarioSweep), which does not play it again.
   */
  scenario?: ScenarioRefJson
  /**
   * What was found when the claim was set against what is known of the observation: each test it was put to and how it came out. A claim
   * that failed one is still a claim that was made, and is kept, with this, to show that it was examined and what that gave: see
   * ReadingVerdict for what the findings come to.
   */
  findings?: ReadingFinding[]
  /**
   * How the claim says the phenomenon came to be in the picture, when it is something of the instrument rather than of the sky: what lets
   * its best case be searched for, within what is known of the observation, and measured against the picture (see BestCaseSearch).
   */
  mechanism?: ReadingMechanism
  /** What a kind of interpretation a module brings states, under that kind's key (see InterpretationKind): computed into bodies when shown. */
  [kind: string]: unknown
}

/**
 * What a claim says made a phenomenon of the picture, among what an instrument adds to it, and which phenomenon (`explains`, the id of
 * its shapes in the account's timeline):
 * - "fixed-in-frame": standing still in the frame, wherever the camera turns: a speck on the lens or in the gate, a reflection on a pane
 *   the camera is fixed to;
 * - "lens-ghost": a ghost of the Sun in the instrument's own lens, at one of the factors its glass throws them (see LensGhosts);
 * - "stated-ghost": a ghost of the Sun in an optic before the lens, a periscope's, at whatever factor and offset its geometry gives;
 * - "driven-one-way": something on the glass driven across the frame one way, as the airflow drives a drop;
 * - "ghost-of": a ghost in the instrument's own lens of a light the reading places itself (`of`, the id of one of its bodies): a glint of
 *   the Sun on an aircraft's windscreen, say;
 * - "real-object": something really there in the sky, wherever along the line of sight.
 * Each is set, at its most favourable, as near the phenomenon as it can be, and how near that is is a finding (see BestCaseSearch).
 */
export interface ReadingMechanism {
  kind: "fixed-in-frame" | "lens-ghost" | "stated-ghost" | "driven-one-way" | "ghost-of" | "real-object"
  explains: string
  /** For "ghost-of": the body of the reading whose light the ghost is of. */
  of?: string
}

/** How a test of a claim came out: it holds, it fails, or it could not be made with what is known. */
export type FindingOutcome = "holds" | "fails" | "untested"

/**
 * What a claim was set against: an ESTABLISHED element of the observation (a value stated or derived, a measure on the picture, a date
 * that is known), or one that is only SUPPOSED (a value the recording assumed for want of a record). A claim that fails against an
 * established element is in head-on contradiction with the observation; one that fails against a supposition only says the supposition
 * and the claim cannot both hold.
 */
export type FindingGround = "established" | "supposed"

/** One test a claim was put to. */
export interface ReadingFinding {
  /** What was tested and what it gave, in a sentence: "the orb follows the aircraft by −0.39 across and +1.59 up; a ghost has one factor". */
  text: SaidText
  outcome: FindingOutcome
  /** What it was set against. Meaningless for a test that could not be made. */
  against?: FindingGround
  /** Where the measure or the argument comes from, when it is not the text itself. */
  rationale?: SaidText
  /** The value of the recording it is about, as a path ("time", "place.locations.0.lat", "lighting"), when it is about one: the field an
   * editor marks when it fails. */
  path?: string
}

/** The scenario a reading was played under — see InterpretationJson.scenario. */
export interface ScenarioRefJson {
  /** The scenario's id: `<place>@<local instant>` ("pahranagat@2023-10-15T19:00"; "own" for the account's own place). */
  id: string
  /** The address of the reading it was played from, as the case lists it. */
  of?: string
  /** Which verdict of the sweep it shows, when it was kept for that (see ScenarioKeep). */
  verdict?: "robust-plausible" | "robust-exclusion" | "conditional"
}

/** What makes an interpretation a variant of the account — see InterpretationJson.variant. */
export interface VariantJson {
  /** Which candidate: a body of the sky ("Venus"), a satellite, a re-entry, an aircraft, or another interpretation. */
  candidate: string
  /** What the candidate is called, as it was when the variant was kept. */
  label?: string
  /** The known phenomenon of Poher's matrix it is an instance of, when it is one. */
  phenomenon?: string
  /** The witness parameters applied: a clock offset in minutes, a rotation of the heading in degrees, factors on elevation and size. */
  parameters: { clockMinutes: number, headingDeg: number, elevationFactor: number, sizeFactor: number, durationFactor?: number, dateShiftDays?: number, mirrored?: boolean }
  /** The values it moves: what the account says, what the variant reads, the bias and its status. */
  moved: { field: "date" | "time" | "heading" | "elevation" | "size" | "duration" | "sweep", stated: number, variant: number, parameter: string, amount: number, z: number, status: string }[]
  /** The structural readings it uses (see CandidateSearch's StructuralReading), each with what the studies say of it. */
  readings?: { reading: string, status: string }[]
  /** What it costs, in units of the laws' spread (σ), and the verdict it got. */
  cost: number
  verdict: "consolidated" | "contested" | "incompatible"
  /** The error model it was computed with (see WitnessError.MODELS). */
  modelId: string
}

/**
 * Something burning on the ground from an instant on — brush a flame set alight — seen by its
 * smoke, carried off by the wind. Where, and from when, in the recording's own frame and time.
 */
export interface SmokeSource {
  eastM: number
  northM: number
  fromT: number
  untilT?: number
  /** How fast it dies down, seconds to half its thickness — brush flares and smoulders. 20 when
   * absent; it never quite stops before `untilT`, a tenth of it lingering. */
  halfLifeS?: number
}

/**
 * Who made a claim: a reference when one exists, a description when it does not.
 *
 * `{ people: "HynekJosefAllen" }` or `{ org: "ProjectBlueBook" }` name an entry that lives
 * elsewhere (on RR0, a people or an org directory); a person with no id yet is described in value,
 * with the fields of a People.
 */
export type AgentRef = { people: string } | { org: string } | People

/**
 * One interpretation of a sighting, as an event of a case — beside the `sighting` events it interprets.
 *
 * An interpretation is another observation: the one that was, as whoever interprets holds it. So it
 * is an event of type `sighting` like the original, with a recording at its `url` (the same format,
 * its `interpretation` holding the bodies), marked by `interpretationOf` — the `id` of the case's event
 * (or the ids of the several) it interprets (see CaseEventJson.id; the older form names the recording's own `id`) — and dated when the interpretation was elaborated
 * (`time`), by whom (`by`). A case lists the recordings that are observers' accounts by the events
 * with no `interpretationOf`, and those that are readings of them by the ones that have.
 *
 * The older form is still read: an event of type `interpretation` naming the sighting in `sighting`,
 * its bodies inline or in a file of their own at `url`.
 */
export interface InterpretationEventJson {
  type?: "event"
  eventType: "sighting" | "interpretation"
  /** The `id` of the event of the case (or the ids of the events) this interprets — see CaseEventJson.id; the older form: of the recording, see Sighting.id. */
  interpretationOf?: string | string[]
  /** Older form: the `id` of the recording this interprets. */
  sighting?: string
  /** Who claims it. */
  by?: AgentRef[]
  /** When it was elaborated, as RR0 writes a time. */
  time?: string
  title?: SaidText
  url?: string
  bodies?: BodyJson[]
  smoke?: SmokeSource[]
  flares?: FlareSalvoJson[]
  lanterns?: LanternLaunchJson[]
  /** What a kind of interpretation a module brings states, under that kind's key (see InterpretationKind). */
  [kind: string]: unknown
}

/** The shapes this project builds itself. "figure" is a standing human silhouette — the decor's own
 * (see DecorKind "entity"), for a being an interpretation places: the pair at Socorro. Anything else a model names is a catalogue entry or a
 * file — see BodyJson.model. */
export const BODY_PRIMITIVES = ["ellipsoid", "sphere", "disc", "cylinder", "cone", "box", "torus", "figure"] as const
export type BodyPrimitive = typeof BODY_PRIMITIVES[number]

/**
 * One thing in the world: a craft, a balloon, an aircraft, a figure.
 *
 * Several phenomena seen at once are several bodies. Its `track` says where it stands and what it
 * looks like at each instant, in the recording's own milliseconds.
 */
/** See BodyJson.thermal. */
export interface BodyThermal {
  /** Its surface's temperature over the air's where it is, kelvins (negative under it). */
  excessK?: number
  /** @minimum 0 @maximum 1 */
  emissivity?: number
}

export interface BodyJson {
  id: string
  title?: SaidText
  /**
   * The phenomena of the account (their `sourceId`s) this body claims to be — what its projected
   * outline is measured against at each instant, and what is drawn as a ghost beside it. Absent
   * means it explains nothing the observer drew: scenery the interpreter needed, say.
   */
  explains?: string[]
  /**
   * What it is shaped like. A primitive this project builds (`{ "id": "ellipsoid" }`, see
   * BODY_PRIMITIVES), a model of the catalogue (`{ "id": "poly-google-airliner" }`), or a glTF file
   * (`{ "url": …, "credit": … }`). Stretched to `sizeM` whichever it is: a sphere given three
   * different lengths IS an ellipsoid, and a model is fitted to the size stated rather than trusted
   * to have been made at it.
   */
  model: DecorModelRef
  /**
   * Whether it is a being the witness reports, and not a thing: what the evaluation methods count as occupants (see ReportedBeings). Read
   * in the witness's own reading only. When absent, true of the `figure` primitive alone.
   */
  being?: boolean
  /**
   * The settings of its model, by the key the model publishes them under (see ModelParameters.parameters): the colour of a sky lantern's
   * paper, say. Which of them applies, and how, is the model's own to say (ModelParameters.bindings), as for a decor object's
   * (see DecorObject.modelParameters); a primitive has none.
   */
  modelParameters?: Record<string, string | number | boolean>
  /**
   * The point of the ground its keyframes' `altitudeM` are counted from, metres east and north of the recording's origin, instead of the
   * ground at that origin: a sky lantern let go from a lawn fifteen metres off starts on that lawn, whatever the relief makes of it. The
   * height of that ground is read from the relief as it is drawn.
   */
  altitudeFrom?: { eastM: number, northM: number }
  /**
   * Whether its track was written drifting with the ground wind, as gossamer or a leaf does: its drift is then that of its track's first
   * and last keyframes, and a scenario of another place or date (see ScenarioSweep) moves it with that scenario's wind instead, its height,
   * attitude and look kept. Absent, its track is where it is, whatever the wind.
   */
  drifting?: boolean
  /**
   * How much its light wavers, as a flame's does, as a share of it: 0.15 has it go some 15 % above and below what its track states, a few
   * times a second, alike every time the recording is played. Steady when absent.
   */
  flicker?: number
  /**
   * Whether it casts a shadow. True when absent. A bird a hundred metres up throws none anyone could see, and eighty of them cast cost
   * three quarters of the time of a frame: what a flock says false (see BirdFlock).
   */
  shadow?: boolean
  /**
   * The bodies that together are what they explain: a flock of birds taken for one craft, whose outline is the flock's and not any one
   * bird's. Bodies of the same `ensemble` are measured as one against what they explain (see BodyConfrontation), under this id. Each on its
   * own when absent.
   */
  ensemble?: string
  /**
   * The light that comes up at it from below, from a lit ground under it (a town's streets at night), as the illuminance it gives a
   * surface facing down, lux, and its colour, CSS (white when absent): what lights the belly of a bird flying over a town. Only the scene's
   * own light when absent (see LightFromBelow).
   */
  lightFromBelow?: { lux: number, color?: string }
  /**
   * What it is to a thermal camera (see Thermal): how much warmer its surface is than the air it is in, kelvins, and how nearly black it is
   * there (0 to 1). A bird's plumage is a few kelvins over the air, its body inside at forty degrees; a balloon's skin is at the air's;
   * an engine's casing far over it. The air's temperature, and a 0.95 emissivity, when absent.
   */
  thermal?: BodyThermal
  /**
   * Whether the observer carries it: its keyframes, stated FROM THE OBSERVER, are offsets from their eye that go with the eye, instead
   * of points of the world fixed where the eye was at each keyframe's instant. What a thing that is part of the place they stand in
   * needs — a spot of light on the glass of a flight deck, half a metre from an airline pilot's eye, which the relief under an
   * airliner ten kilometres on would otherwise carry up and down by a metre.
   */
  withObserver?: boolean
  /**
   * The node of the model that IS what the observer drew — "hull" for a craft on legs the observer
   * drew as an oval — and so what its outline is measured by (see BodyConfrontation). The whole
   * model when absent, and always for a primitive.
   */
  outlineNode?: string
  /**
   * Parts of its model taken together, so that one event is about them all: its two rear lights that blink together ("rear", of
   * `rear-left` and `rear-right`), an aircraft's strobes. Named in an event as any part is, `id/group` (see RecordingEventJson.who). Its
   * members are parts of the model, a light by its name, or other groups of the body's; their ids are the body's own, apart from the
   * recording's. Optional: a part is named alone as well.
   */
  groups?: BodyPartGroupJson[]
  /**
   * The lamps it carries, as an aircraft's or a vehicle's of the decor are said (see DecorLight): where each is on it, how bright, how it
   * blinks, which way it throws its light. What it shows an eye at night is these, not its outline: an airliner's landing lights seen head-on
   * from twenty kilometres are a light as large as the Moon, its airframe a tenth of that (see BodyGlare, which the confrontation measures them
   * by). Optional: a body that carries none shows its outline, or its own glow (`appearance.luminanceCdM2`).
   *
   * Measured, not drawn: the scene draws the lamps of the decor object or the recorded aircraft such a body stands for (see TrafficDecor), and a
   * drone's LEDs as its model's lights (see BodyKeyframe.lights). A body that is the only thing there and carries lamps is not lit by them yet.
   */
  lamps?: DecorLight[]
  track: BodyKeyframe[]
  /**
   * What it sounds like: heard from where the observer stands, late by the time sound takes to come, shifted in pitch as it comes and goes, and
   * masked by the noise of the place (see BodyHearing). Silent when absent: nothing here is a default, and a body is a claim.
   */
  sound?: BodySound
}

/** Parts of a body's model, or other groups of it, taken together (see BodyJson.groups). */
export interface BodyPartGroupJson {
  id: string
  title?: SaidText
  members: string[]
}

/**
 * The noise a body makes, as a class of aircraft makes it (see AircraftHearing's classes), and how much quieter the interpretation claims it
 * was than any machine of that class: what a hypothesis of an unknown, quieter machine has to state for its silence to be weighed.
 */
export interface BodySound {
  kind: AircraftKind
  /** Decibels less than the class's own sound power, across its spectrum. 0 when absent. */
  quieterDb?: number
}

/**
 * Where a body is and what it looks like at one instant.
 *
 * Its position is stated one of two ways, never both:
 *
 * - IN THE WORLD, as scenery is: `eastM`/`northM` from where the observer stood at the start of the
 *   recording (the same origin as DecorObject), and `onGround` or `altitudeAboveGroundM` over the ground
 *   there.
 * - FROM THE OBSERVER, as a observer says it: `azimuthDeg`/`altitudeDeg` (the conventions of
 *   BaseShape.aim), from where they stood at THIS instant, and `distanceM` along it. Turned into the
 *   world with their pose at this instant, and fixed there: between two keyframes a body moves in
 *   the world, not with the observer's head.
 *
 * With `onGround`, the body stands on the relief (see BodyPlacement). A direction with no distance
 * then says "where that line meets the ground"; a direction WITH a distance keeps the distance and
 * puts the body on the ground there — and if the ground is not where the direction said, what the
 * observer sees no longer matches what they said, which is the contradiction the reading exists to
 * show (see BodyConfrontation).
 *
 * Every other field holds from one keyframe to the next until a later one restates it, and blends
 * between two that both state it.
 */
export interface BodyKeyframe {
  t: number
  eastM?: number
  northM?: number
  /** How `eastM`/`northM` were said, when not as metres from the observer: from a decor object, or as degrees (see SaidPosition). */
  saidPosition?: SaidPosition
  azimuthDeg?: number
  altitudeDeg?: number
  distanceM?: number
  /** Standing on the ground. */
  onGround?: boolean
  /** Gone from here on — `false` — or back — `true`. A being seen at first glance and not there a
   * minute later is a body whose track says so. */
  present?: boolean
  /** Metres between the ground under it and its lowest point. Ignored with `onGround`. */
  altitudeAboveGroundM?: number
  /**
   * Metres between its lowest point and the ground at the recording's own origin (where the observer
   * stands at the start) — a height in the air that does NOT follow what is under the body. For
   * something that flies over a wall, a terrace or a ridge: with `altitudeAboveGroundM` it rises and
   * falls with the ground it passes over, so crossing the edge of a 2 m wall is a 2 m jump in the air.
   * Ignored with `onGround`, and with `altitudeAboveGroundM`.
   */
  altitudeM?: number
  sizeM?: BodySize
  attitude?: BodyAttitude
  appearance?: BodyAppearance
  /** A flame coming out of it, from here on — see BodyFlame. `luminanceCdM2: 0` puts it out. */
  flame?: BodyFlame
  /**
   * How far along each of its model's own movements it is, by the movement's name in the model
   * (a glTF animation): 0 at its start, 1 at its end, and on past 1 for one that repeats — a turn
   * made three times is 3. The model says WHAT moves and how (a pivot drawn up into the hull, a set
   * of legs turning); the track says when, and how far: blended between two keyframes that state
   * it, held at the last one that did.
   */
  motions?: Record<string, number>
  /**
   * How far each named part of its model (a node of the glTF, a bone of a figure's skeleton: `legs`, `head`) has turned about its own
   * upright axis (its Y), degrees, from where the model has it: positive clockwise seen from its top, as a heading turns. What moves
   * one part and not the rest (the legs turning under the hull, a head turning while the body does not), from an event about that part
   * (`who` "craft/legs", see RecordingEventJson). Blended between two keyframes that state it, held at the last one that did.
   */
  turns?: Record<string, number>
  /**
   * The luminance of each of its model's own lights, cd/m², by the name of the light's material in
   * the model: what lets one body carry lights that behave each their own way — a steady white at
   * each end, a red one flashing between. The model says where each light is, how big and of what
   * colour; the track says how bright, and when. Blended between two keyframes that state it (two
   * a millisecond apart switch it), held after the last; a light no keyframe names glows at its
   * share of the body's own `appearance.luminanceCdM2`, as before this field existed.
   */
  lights?: Record<string, number>
}

/**
 * A flame a body throws: an exhaust, a jet, a flare.
 *
 * Not a part of the body and not a shape of its own: an effect, anchored to a NAMED NODE of the
 * body's model (`node`, "exhaust" by default), so that the model says where it comes out and the
 * track says when and how strongly. A primitive has no nodes, and throws it from the middle of its
 * underside. It points along the body's own downward axis, turning with it.
 *
 * Seen by the light it gives out, not by any it receives: `luminanceCdM2` is what the scene's own
 * photometry turns into how bright it looks against the sky of that instant (see
 * EyeAdaptation.displayOf). A flame bright enough to read clearly in daylight is some tens of
 * thousands; a candle's is ten thousand, a gas flame's blue a few thousand.
 */
export interface BodyFlame {
  node?: string
  /** How far it reaches from the node, metres. */
  lengthM: number
  /** How wide it is at its widest, metres. */
  widthM: number
  /** Its colour where it leaves the node, CSS. */
  color: string
  /** Its colour at its far end; the same as `color` when absent. */
  tipColor?: string
  luminanceCdM2: number
  /** Whether it raises dust where it meets the ground — a flame reaching loose, dry soil does, the
   * more the nearer it gets. */
  raisesDust?: boolean
}

/** Metres along its own three axes: across, fore and aft, and up. */
export interface BodySize {
  widthM: number
  lengthM: number
  heightM: number
}

/** How it is turned, degrees — the conventions of ObserverPose: heading clockwise from true north,
 * pitch nose-up, roll right side down. */
export interface BodyAttitude {
  headingDeg?: number
  pitchDeg?: number
  rollDeg?: number
}

/** What its surface is like: what it sends back of the light that falls on it, and what it gives
 * out of itself. */
export interface BodyAppearance {
  /** Its surface colour, CSS. */
  color?: string
  /** How much of the light falling on it it sends back, 0-1: aluminium ~0.7, a matt dark hull ~0.1. */
  albedo?: number
  /**
   * How it sends that light back: "matt" (the default), the same all round; "mirror", polished, as what it faces sends it: the sky when it
   * faces the sky, the ground when it faces the ground, the Sun's glint when it faces the Sun (a flash, which `luminanceCdM2` states).
   * Kenneth Arnold's "Mirror Bright", which in level flight were "just a black thin line": a polished plate seen from below shows the
   * ground under it, and a matt one, whatever its albedo, is lit by the Sun to about the brightness of the sky behind it.
   */
  finish?: "matt" | "mirror"
  /**
   * What it gives out of itself, candela per square metre — read through the scene's own photometry
   * exactly as a flame's is (see BodyFlame), so that the same figure is a lamp at night and nothing
   * at all against a noon sky.
   *
   * Absent or zero means it glows not at all and is seen only by the light that falls on it, which
   * is what most bodies are. A observer who says a thing was "as bright as the Sun at noon" has said
   * something about this number and not about `albedo`: sunlit snow is some 20 000 cd/m², an
   * overcast sky 2 000, a fluorescent tube 10 000, and the Sun's own disc 1.6 × 10⁹.
   *
   * On a model rather than a primitive it sets the brightness of whatever the model already says
   * glows — its lit windows, its glowing hull — keeping each one's own colour, and leaves the rest
   * of it dark.
   */
  luminanceCdM2?: number
  /**
   * How much of what is behind it shows through, 0 (opaque, the default) to 1 (gone): the same
   * statement a drawn shape's transparency makes, for a body of the scene. Blended between keyframes,
   * so a body that fades out does it over the interval that says so.
   */
  transparency?: number
  /**
   * How far the glare it throws round itself reaches, as a multiple of what its light gives (1, the
   * default): 0 puts the glare out, 2 doubles its width. Only a body that gives out light of its own
   * has a glare to scale. Blended between keyframes.
   */
  haloScale?: number
}
