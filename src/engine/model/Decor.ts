import { RotatingBeam, type RotatingPattern } from "./RotatingBeam.js"
import { lerpAngleDeg } from "./ObserverTrack.js"
import { VehicleMotion } from "../movement/VehicleMotion.js"
import type { DecorEngine } from "./Vehicle.js"
import type { AircraftKind } from "../traffic/AircraftModels.js"
import type { SaidText } from "./SaidText.js"
import type { SaidPosition } from "./SaidPosition.js"

/**
 * Static scenery placed around the observer — buildings, trees, streetlights, vehicles, other
 * observers — for context in the 3D reconstruction. Unlike the UFO's own Timeline/Shape or the
 * observer's own ObserverTrack, decor doesn't MOVE over time via keyframes (real buildings/trees
 * don't move during a sighting, so a flat list on Sighting is enough — see Sighting.decor) — but
 * `lit` alone can still change mid-recording (a streetlight's photocell triggering at dusk, a
 * driver switching their headlights on), so it gets its own small keyframe array rather than the
 * rest of DecorObject's fields. See resolveDecorLitAt.
 */
/**
 * "crop" is a ROW and not a field: what a cultivated field is made of, and what a observer walking
 * through one really has beside them. It earns its own kind because a row is the only near thing in
 * an open field, and near is the only distance at which a observer's own movement shows (see Gait) —
 * calling one a tree, the nearest existing kind, would put a trunk and a canopy into a lavender
 * field and say so in the editor.
 */
/**
 * "mound" is a heap: the clapier of stones a Provençal field is cleared into, a pile of earth, a
 * bank. Distinct from a building because it has no walls, no floors and nobody inside it, and worth
 * its own kind because it is exactly the sort of thing a observer hides behind — Masse's own was two
 * metres high and is what kept the craft out of sight until he walked round it.
 */
import { Headlights } from "./Headlights.js"
import type { IndicatorKeyframe, IndicatorMode } from "./Indicators.js"
import type { HeadlightKeyframe, HeadlightMode } from "./Headlights.js"
export type DecorKind =
  /**
   * A terrace: one step of a hillside the people there cut into levels, each held by a dry-stone
   * retaining wall (a "restanque" in Provence, a bancal in Languedoc). `sizeM.widthM` is how far the
   * wall runs, `lengthM` how deep the level goes back from it, `heightM` the height of its flat top above
   * the relief under its centre, `headingDeg` the direction the wall's face looks (down the slope). It
   * earns its own kind because the elevation model cannot say it: a terrace is a step of one or two
   * metres that no height grid at tens of metres resolves, and whoever stands on one (an observer, a
   * body, a building) stands on its top: the ground the scene reads includes it. Steps are several of
   * these side by side; the level is flat, which is what "terrace" means, so on a sloping hillside its
   * wall is as high as the ground falls away from it.
   */
  | "terrace"
  /**
   * A low wall of dry stone, the kind that edges a road or a meadow in the Massif Central: `sizeM.lengthM` is how far it
   * runs, `widthM` how thick it is, `heightM` how high above the ground it stands, `headingDeg` the direction it runs in. Built at
   * its own measurements and wrapped in stones (see DryStoneWall), where a "mound" stretched to the same size was a flat
   * dome that read as a road. It is the thing a witness sits behind, or climbs onto to see over the hedge.
   */
  | "wall"
  | "building" | "tree" | "crop" | "mound" | "streetlight" | "vehicle" | "observer" | "aircraft"
  /**
   * A ship, bow towards `headingDeg`: it floats, a tenth of its `sizeM.heightM` under the level of the sea. A witness on board stands on it by
   * their own place and height above the water (`pose.elevationM`), and its `track` goes with them.
   */
  | "ship"
  /**
   * A traffic light: a head of three lamps (red, amber, green) on a post at the kerb, facing the traffic it stops, or a pedestrian's of two (red, green)
   * facing across the road. `headingDeg` is the direction its lenses look, toward whoever reads it. Its lamps are its `lights`, from the
   * "traffic-signal" or "pedestrian-signal" rig, each lit for its share of the cycle (see LIGHT_RIGS): a red light at night is a light source a
   * witness sees, and it changes.
   */
  | "trafficlight"
  /**
   * A named summit of the relief, or any landmark of it a witness names (a ridge, a crest): `eastM`/`northM` its top, `sizeM.widthM` how
   * broad the mountain is at its foot, and `title` its name. Nothing is drawn: the relief is the mountain, its height is the relief's. It is
   * what the pointer names when it is on that mountain (Mount Rainier and Mount Adams, the landmarks Kenneth Arnold timed his objects
   * by), what the relief alone could not say.
   */
  | "peak"
  /**
   * A pedestrian crossing: the white bands painted across a carriageway, each `sizeM.lengthM` long along the road and half a metre wide, side by
   * side over `sizeM.widthM`, the width of the road. `headingDeg` is the direction of the road, which the bands run along. Laid on the ground under
   * it like the road's own paint (see RoadMarkings).
   */
  | "crossing"
  /** A road sign on its post: what its face says is `sign`. `headingDeg` is the direction its face looks, toward the traffic that reads it. */
  | "roadsign"
  /**
   * A lamp of a room or a terrace: a bulb, bare or in a lampshade, `altitudeM` over the ground. `lamp` says its flux and its colour, `lit` whether
   * it is on. In the room of the window a witness stands at, it lights that room and is seen mirrored in the window's glass, over what is outside.
   */
  | "lamp"
  /** A low bush: the greasewood of a New Mexico wash, the scrub of a garrigue — a clump of rounded
   * crowns on the ground, with no trunk. */
  | "shrub"
  /**
   * A road bridge: a concrete deck over a span, the embankments that carry the road up to it on
   * both sides, and a railing of posts and rails along both edges over the whole length.
   *
   * Built at its own measurements rather than stretched from a stock shape (see BridgeStructure):
   * what makes a bridge worth drawing in a reconstruction is detail at a known size — a slab edge
   * that is a hard grey rectangle, a railing whose openings are rectangles a light behind it would
   * be cut into — and a stretched primitive would turn every post into a plank.
   *
   * `sizeM.lengthM` is the whole length along the road, embankments included; `widthM` the deck's
   * width; `heightM` the height of the ROAD SURFACE on the deck above the ground under it, the
   * railing standing above that.
   */
  | "bridge"
  /**
   * An overhead line, electric or telephone: one or several straight strands hung between poles.
   * The poles are part of it, since a line with nothing holding it up is not one: at both ends by
   * default, at one only where the other end is anchored on a building (see WireStructure.poles).
   *
   * Built at its own measurements, like a bridge, and for the same reason: a strand a centimetre
   * thick stretched from a stock shape would be a plank. `sizeM.lengthM` is the span between the
   * two poles, `heightM` the height of the lowest strand (the default for a single one), along the
   * object's `headingDeg`; `widthM` is not used. Several of these laid end to end make a longer
   * line; a line's own sag is not drawn.
   *
   * It exists because a thing that stands in the way of a photograph, or crosses a sky behind a
   * light, is scenery in every view of a recording and not one interpretation's claim: McMinnville's
   * two wires are in both of Trent's photographs, whoever explains the object between them.
   */
  | "wire"
  /**
   * A being the observer reported seeing — the two figures beside the craft at Valensole, the pair
   * at Socorro.
   *
   * Here rather than anywhere else because the author's own words framed it as a placement: "le
   * format ne sait pas encore PLACER d'entités observées DANS LA SCÈNE" is what Valensole's
   * description had to say instead of showing them. Everything that makes a decor object work is
   * exactly what an entity needs — a place in metres from the observer, a size, a heading, an
   * occlusion relationship with the shapes — and none of it would be better for being written
   * twice.
   *
   * It is its OWN kind and not a "observer" for the one reason that matters: a companion who was
   * there and a being that was seen are the same silhouette and opposite claims, and a
   * classification reading the scene has to tell them apart (see HynekAssessor).
   *
   * Why a decor object at all, when the phenomenon itself is stored as angles and never as metres:
   * because what decides between the two representations is whether optical misperception is still
   * on the table. Angles keep it on the table — a light at an unknown distance could be Venus, and
   * refusing to place it in metres is what lets a reader test that. A being at arm's length is past
   * that question: nobody mistakes a planet for two figures beside a craft, so the metres cost
   * nothing and buy a scene that can actually be walked around. An entity in a recording therefore
   * IMPLIES a close encounter, which is the same thing HynekAssessor concludes from it.
   */
  | "entity"
  /**
   * An animal of the place, not of the phenomenon: a herd in the meadow, a dog beside the witness. Its model says which (a cow, a dog);
   * without one it is drawn as a plain four-legged figure, `sizeM` stretching it. Not an `entity`: a cow in the field implies nothing
   * about the observation, while a being does (see HynekAssessor). Cussac's children were minding about ten of their family's cows.
   */
  | "animal"
  /**
   * A road: what the witness's own plan draws (the gravel track of the Blue Book plan of Socorro) as well as what a survey reports, one model
   * for both, told apart by where it comes from (`origin`, `source`). Along its `path`, a line in metres from the observer's place at t=0, or
   * without one a straight stretch centred on `eastM`/`northM`, running along `headingDeg`, `sizeM.lengthM` long; `sizeM.widthM` is its
   * carriageway and `surface` what it is built of. Drawn on the ground (see RoadSystem), never as a solid: nothing stands on it and it hides
   * nothing. Its traffic is what it emits (see DecorEmission): a road whose cars are not drawn one by one, a black box.
   */
  | "road"

/** A side of a decor object, relative to its own headingDeg ("front" is whichever way the object
 * itself faces) rather than a compass direction — a decor object can be rotated, so "north"
 * wouldn't stay meaningful. Used both for which side a window sits on and which side the recording
 * observer is positioned at inside the object — see hasWindows/isWindowOpenable/canHoldObserver
 * below for which kinds each concept applies to.
 *
 * The 4 "front-X"/"behind-X" corners exist because a vehicle's LEFT (or right) side actually has
 * TWO windows in real life — a front-door window and a rear-door window, one per seat — not one:
 * "left" alone couldn't say which of the two a observer sitting inside was actually looking
 * through. A building has no such split (see decorSidesFor/observerSidesFor below) — a wall is a
 * wall, its own left/right side isn't naturally divided into two separately-seated positions the
 * way a car's is. */
export type DecorSide = "front" | "behind" | "left" | "right" | "front-left" | "front-right" | "behind-left" | "behind-right"

/** Every DecorSide value, kind-agnostic — used where a field (e.g. DecorObject.windows,
 * DecorObject.observerSide) needs to be resynced/cleared regardless of which of them the current
 * kind actually uses; a side outside decorSidesFor(kind) is simply unused/hidden for that kind,
 * not invalid to iterate. See decorSidesFor for which subset is actually meaningful per kind. */
export const DECOR_SIDES: DecorSide[] = ["front", "behind", "left", "right", "front-left", "front-right", "behind-left", "behind-right"]

/** Which DecorSide values a window can meaningfully sit at for this kind — a building's 4 flat
 * walls (front/behind/left/right), or a vehicle's own 6 openings: a fixed windshield/rear window
 * (front/behind — see isWindowOpenable) plus its 2 pairs of door windows (front-left/front-right/
 * behind-left/behind-right) instead of a single left/right — see DecorSide's own doc comment on
 * why. Every other kind has no windows at all (hasWindows already gates that), so the exact list
 * returned for them doesn't matter; front/behind/left/right is returned as a harmless default. */
export function decorSidesFor(kind: DecorKind): DecorSide[] {
  return kind === "vehicle"
    ? ["front", "behind", "front-left", "front-right", "behind-left", "behind-right"]
    : ["front", "behind", "left", "right"]
}

/** Which DecorSide values the recording observer can actually be positioned AT for this kind — a
 * subset of decorSidesFor: a vehicle's occupant sits in one of its 4 door/seat positions
 * (front-left/front-right/behind-left/behind-right), never "at the windshield" or "at the rear
 * window" the way decorSidesFor's own front/behind entries name a fixed pane, not a seat. Every
 * other kind (today: building) has no such distinction — every side decorSidesFor returns for it
 * is equally "a wall you could stand next to" — so this is identical to decorSidesFor there. */
export function observerSidesFor(kind: DecorKind): DecorSide[] {
  if (kind === "vehicle") return ["front-left", "front-right", "behind-left", "behind-right"]
  // A passenger at a window: on the airframe's left or its right.
  if (kind === "aircraft") return ["left", "right"]
  return decorSidesFor(kind)
}

/** Minimum window opacity for a side that isWindowOpenable says can't be opened (e.g. a vehicle's
 * fixed windshield/rear window) — clamped to at write time (see SightingEditorElement.
 * updateDecorWindows), so that side can still be present at a normal glazed look but can never be
 * dialed down toward "open". */
export const FIXED_WINDOW_MIN_OPACITY_PERCENT = 90

/** Opacity a freshly created building/vehicle's own windows start at, on every side that
 * hasWindows applies to — a plain windowless box isn't a very useful starting point for
 * something real buildings/cars normally have windows on every side of (the user had to
 * manually set every single side by hand before this existed). A side that isWindowOpenable
 * says is fixed (e.g. a vehicle's windshield/rear window) starts at
 * FIXED_WINDOW_MIN_OPACITY_PERCENT instead — still present and glazed-looking, just never below
 * the floor that side is clamped to anyway. See defaultWindows, which builds the whole
 * DecorObject.windows record a freshly created decor object starts with. */
export const DEFAULT_WINDOW_OPACITY_PERCENT = 50

/** The DecorObject.windows record a freshly created decor object of this kind should start
 * with — every side hasWindows applies to, each at DEFAULT_WINDOW_OPACITY_PERCENT (or
 * FIXED_WINDOW_MIN_OPACITY_PERCENT for a side isWindowOpenable says is fixed). Returns undefined
 * for a kind with no windows at all, so callers (SightingEditorElement.addDecor) can spread it in
 * unconditionally without an extra hasWindows check of their own. */
export function defaultWindows(kind: DecorKind): Partial<Record<DecorSide, number>> | undefined {
  // A building's windows are its facade's, each stated where it is not as the renderer assumes (see DecorFacade.windows).
  if (kind !== "vehicle") return undefined
  const windows: Partial<Record<DecorSide, number>> = {}
  for (const side of decorSidesFor(kind)) {
    windows[side] = isWindowOpenable(kind, side) ? DEFAULT_WINDOW_OPACITY_PERCENT : FIXED_WINDOW_MIN_OPACITY_PERCENT
  }
  return windows
}

/** Upper stories a freshly created building starts with (before the ground floor) — see
 * DecorObject.floors's own doc comment for the French "étages" convention this matches. Shared by
 * SightingEditorElement.addDecor (the default a new building is created with) and
 * DecorSystem.build (the fallback for older/hand-edited data with no floors field at all), so the
 * two can never drift apart. */
export const DEFAULT_BUILDING_FLOORS = 2

/** Which kinds have any window at all — a tree/streetlight/other-observer has none. Shared by the
 * recorder UI (which fields to show) and DecorSystem (what geometry to build). */
export function hasWindows(kind: DecorKind): boolean {
  return kind === "building" || kind === "vehicle"
}

/** Whether the given side's window opacity can go all the way down to 0 (fully open) for this
 * kind — a building's windows all can; a vehicle's front/behind (windshield/rear window) are
 * fixed, only its 4 door windows (front-left/front-right/behind-left/behind-right) open (see
 * FIXED_WINDOW_MIN_OPACITY_PERCENT for the floor a non-openable side is clamped to instead).
 * Meaningless (returns false) for a kind with no windows at all. */
export function isWindowOpenable(kind: DecorKind, side: DecorSide): boolean {
  if (kind === "building") return true
  if (kind === "vehicle") return side !== "front" && side !== "behind"
  return false
}

/** Which kinds the recording observer can be positioned inside of — a tree/streetlight/other-
 * observer can't be "inside". An aircraft holds its passengers, at a window seat (see observerSidesFor). */
export function canHoldObserver(kind: DecorKind): boolean {
  return kind === "building" || kind === "vehicle" || kind === "aircraft"
}

/**
 * A decor object's real size in meters — the one thing the scenery was missing.
 *
 * Every building used to be six meters square, every car the same 1.8 x 4.2 box, whatever the
 * account said they were. In a project that refuses to draw an angle by eye (see Shape.angular,
 * which stores what reached the observer's eye and nothing else), that was the last place a number
 * was invented rather than stated: Zamora's patrol car and a delivery van were the same object, and
 * "the dynamite shack" was a six-by-six warehouse.
 *
 * Along the object's OWN axes, not the compass: `widthM` across it, `lengthM` along the direction
 * its `headingDeg` faces, `heightM` up. A car is longer than it is wide by definition; which way
 * that length points is what heading says.
 *
 * Every axis is separately optional, and an absent one means "nobody measured this" — the built-in
 * shape's own proportion is then kept for that axis alone (see DecorSystem.naturalSize). Stating a
 * length must not oblige anyone to invent a width; that is the same distinction the rest of this
 * data model is built on, and the reason a recording made before this field existed shows exactly
 * what it always did.
 */
export interface DecorSize {
  widthM?: number
  lengthM?: number
  heightM?: number
}

/** A size with every axis known — what the built-in shape itself measures (see
 * DecorSystem.naturalSize), and what a DecorSize resolves to once its unmeasured axes fall back to
 * it (see DecorSystem.sizeOf). Distinct from DecorSize above precisely because that one is allowed
 * to be partial: a observer who paced out the length of a shed and not its width has stated one
 * number, and writing the other two in beside it would turn the primitive's own arbitrary
 * proportions into a measurement nobody made. */
export type MeasuredDecorSize = Required<DecorSize>

/**
 * The model a kind of object is drawn as when it names none: the catalogue's generic airliner for an
 * aircraft, whose built-in shape is a stand-in with nothing of an aeroplane's silhouette. A kind not
 * listed has no default and is drawn as its built-in shape. A model of the catalogue, so its credit
 * is shown with the scene's like any other.
 */
export const DEFAULT_DECOR_MODEL: Partial<Record<DecorKind, DecorModelRef>> = {
  aircraft: { id: "poly-google-airliner" },
  tree: { id: "jungle-jim-tree-large-a" },
  observer: { id: "makehuman-farmer-40s" },
  entity: { id: "makehuman-farmer-40s" }
}

/**
 * The people an observer or an entity that names no model is drawn as, one per object, by its id (like
 * TREE_MODEL_VARIANTS): a person is never the built-in shape, and two of them standing side by side are
 * not the same one. A recording that knows who it was (a child, a being described in a statement) names a model.
 */
export const PERSON_MODEL_VARIANTS: readonly string[] = [
  "makehuman-farmer-40s", "makehuman-man-overalls", "makehuman-man-jacket", "makehuman-old-man", "makehuman-woman"
]

function variantOf(variants: readonly string[], id: string): DecorModelRef {
  let hash = 0
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return { id: variants[hash % variants.length] }
}

/**
 * The broadleaf trees a tree names no model for is drawn as, one per tree: a row of a hundred trees that
 * are all the same one is the tell of a pasted model, so each takes its own by its id, which keeps it the
 * same one at every reload. A tree that is a conifer says so, by naming one (`jagobo-tree-pine-a`, `jagobo-tree-pine-b`, `jagobo-tree-juniper`).
 */
export const TREE_MODEL_VARIANTS: readonly string[] = [
  "jungle-jim-tree-large-a", "jungle-jim-tree-medium-a", "jungle-jim-tree-large-b",
  "jungle-jim-tree-medium-b", "jungle-jim-tree-large-c", "jungle-jim-tree-medium-c",
  "jagobo-tree-maple-a", "jagobo-tree-maple-b", "jagobo-tree-aspen-a", "jagobo-tree-aspen-b",
  "nicholas-3d-tree-a", "nicholas-3d-tree-b", "nicholas-3d-tree-c"
]

/** The model an object is drawn as: the one it names, or else the default of its kind (a tree's or a person's by its id, see TREE_MODEL_VARIANTS and PERSON_MODEL_VARIANTS). */
export function decorModelOf(object: Pick<DecorObject, "kind" | "model"> & { id?: string }): DecorModelRef | undefined {
  if (object.model) return object.model
  if (object.kind === "tree" && object.id !== undefined) return variantOf(TREE_MODEL_VARIANTS, object.id)
  if ((object.kind === "observer" || object.kind === "entity") && object.id !== undefined) return variantOf(PERSON_MODEL_VARIANTS, object.id)
  return DEFAULT_DECOR_MODEL[object.kind]
}

/**
 * Which real 3D model stands in for this object, if one does.
 *
 * Named rather than embedded, and named in TWO ways on purpose. `id` is a catalogue entry resolved
 * by whichever DecorModelProvider is live, so a recording that says "a 1960s American sedan" today
 * can be shown by a better model tomorrow — including one re-hosted by this project when its
 * original source turns out not to be permanent — without the recording changing at all. `url`
 * points straight at a glTF/GLB file and wins over `id` when both are given: the escape hatch for
 * a model no catalogue has yet, which is why the editor keeps it out of sight until asked for.
 *
 * A model NEVER decides how big the object is: it is fitted to the DecorSize above (see
 * DecorSystem.fitToSize). The measurement stays in the data; the model only says what shape fills
 * it. That way swapping the model can never quietly change an angle a reader is measuring.
 */
export interface DecorModelRef {
  /** Catalogue entry, resolved by the live DecorModelProvider. */
  id?: string
  /** Direct glTF/GLB address, taking precedence over `id`. Must be readable cross-origin. */
  url?: string
  /** Degrees to turn the loaded model about its own vertical axis so its nose points the way this
   * scene's heading convention expects (0 faces -Z — see DecorSystem's build). A property of the
   * model, not of the sighting: a catalogue entry carries its own, and this is here for the `url`
   * escape hatch, where nothing else can. */
  headingOffsetDeg?: number
  /** Who made it and under what licence. Supplied by the catalogue for an `id`; REQUIRED beside a
   * bare `url`, since no provider can vouch for a file the recording found on its own. Shown to
   * the reader with the recording's other credits. */
  credit?: DecorModelCredit
}

/** What has to be shown for a model to be usable at all — same standing as an imagery or elevation
 * provider's own attribution (see ImageryProvider.attribution): a credit that isn't displayed isn't
 * a licence, it's a hope. */
export interface DecorModelCredit {
  title: string
  author?: string
  /** Licence name as its author states it, e.g. "CC0 1.0", "CC BY 4.0". */
  license: string
  /** Where it came from, so the claim can be checked. */
  sourceUrl?: string
}

export interface DecorLitKeyframe {
  t: number
  lit: boolean
}

/**
 * How one lamp behaves over time.
 *
 * A square wave, never a fade, but for a beam that turns (see RotatingBeam): a beacon is on or it is off, and the sharpness is the whole point.
 * It is what puts distinct DOTS along a long-exposure streak instead of a soft gradient, and the
 * spacing of those dots — angular speed divided by flash rate — is how a photograph of an aircraft can
 * be told from a photograph of something else. A blink stated as keyframes of an interpolated
 * value could never produce it.
 */
export type LightPattern =
  /** Always on: navigation lights, headlights, a streetlamp. */
  | { kind: "steady" }
  /** Flashing at a fixed rate. `perMinute` is how the specifications for real lights are written
   * (aircraft anticollision lights are required to flash between 40 and 100 times a minute; a
   * vehicle's hazard flashers between 60 and 120), `dutyCycle` is the fraction of each cycle the
   * lamp is actually lit — around 0.5 for a filament flasher, a hundredth or less for a strobe,
   * which is why a strobe's dots are so much sharper. `phase` (0 to 1) offsets one lamp from
   * another: an aircraft's two wingtip strobes do not fire together. */
  | { kind: "flash"; perMinute: number; dutyCycle: number; phase?: number }
  /** An optic that turns, a lighthouse's: its beams sweep by whoever looks, whose light rises and falls (see RotatingBeam). */
  | RotatingPattern

/**
 * One lamp on a decor object — an aircraft's wingtip strobe, a car's hazard flasher, a streetlamp.
 *
 * Deliberately not an aircraft-specific concept. The mechanism that makes an airliner's beacon
 * dot a long exposure is the same one that makes a car's hazards dot it, at a different rate; the
 * only thing that differs is the rig (see LIGHT_RIGS).
 */
export interface DecorLight {
  id: string
  /** Where it sits on the object, in meters relative to the object's own centre and heading:
   * +x is its right, +y up, +z its front. A wingtip is ±half the span; a tail light is behind. */
  offsetM: { x: number; y: number; z: number }
  /** CSS hex colour, as emitted — the regulated red/green/white of navigation lights, the amber of
   * a hazard flasher. */
  color: string
  /** Peak luminous intensity as a ratio to an ordinary navigation light's (1, about a hundred
   * candela — see DecorSystem's LAMP_CANDELA); the airliner rig (LIGHT_RIGS) gives its beacon 1.5 and
   * its wingtip strobes 20. */
  intensity?: number
  pattern: LightPattern
  /** The radius of what shines, metres, where it is not a quarter of a metre: the lens of a traffic light is ten centimetres. */
  radiusM?: number
  /**
   * Where the lamp is seen from, when it is not from everywhere: the angle off the object's front (−z, where its heading points) at which it gives half its light, degrees. A
   * traffic light's lens throws its light down the road it faces and is dark from behind. Absent: a lamp seen alike from every side.
   */
  beamDeg?: number
  /**
   * How it is switched during the recording, sorted by t: from each keyframe's instant on, it is at that `intensity` (0: off) and blinks by
   * that `pattern`, each its own when the keyframe says none; before the first, as its own fields say. At once, as a lamp is switched: a
   * landing light put out, strobes switched on. What the events about it give (`light`, `blink`, see RecordingEvents), or stated as they are.
   */
  keyframes?: DecorLightKeyframe[]
}

/** How a lamp is switched from an instant on (see DecorLight.keyframes). */
export interface DecorLightKeyframe {
  t: number
  intensity?: number
  pattern?: LightPattern
}

/** Parts of an object taken together, so that one event is about them all: an aircraft's strobes, by its lamps' ids, or other groups. */
export interface PartGroupJson {
  id: string
  title?: SaidText
  members: string[]
}

/** The lamp of a streetlight or of a lamp (see DecorObject.lamp). */
export interface StreetLampSpec {
  /** The colour of its light, kelvins: 2 000 a sodium lamp's orange, 2 700 to 3 000 a warm white LED's, 4 000 a cold one. */
  colorTemperatureK?: number
  /** Its luminous flux, lumens. */
  lumens?: number
  /** "wall": a bracket on a facade, with no column of its own. Absent: a column. */
  mount?: "column" | "wall"
  /**
   * True when nobody surveyed where it stands: it was put there because a map says the street is lit, at the spacing of a town's lamps (see
   * OsmStreetLamps). It is drawn at the kerb of the street as the scene lays it, the one thing known of where such a lamp is; and it says nothing
   * of where the street runs, unlike a lamp that was surveyed (see RoadSystem). Absent: it stands where it was surveyed or placed.
   */
  supposed?: boolean
  /** Kind "lamp" only: in a lampshade, which hides the bulb and glows over its cloth. Absent: a bare bulb. */
  shade?: boolean
}

/** What the face of a road sign says (see DecorObject.sign). */
export interface RoadSignFace {
  /** "stop" is the red octagon, "give-way" the triangle point down, "speed-limit" the disc ringed in red; "other" a sign whose face is not drawn. */
  face: "stop" | "give-way" | "speed-limit" | "other"
  /** The sign as the map codes it, where it does ("FR:B14[50]"). */
  code?: string
  /** The limit, km/h, for a "speed-limit". */
  value?: number
}

/** What a building's roof is: the plain box a building is drawn as has a flat one. */
export interface DecorRoof {
  /** "flat" is the box; "gable" rises to a ridge along the building's longer side; "hip" slopes down on all four; "dome" is a cupola over the ellipse the walls hold. Absent is flat. */
  shape?: "flat" | "gable" | "hip" | "dome"
  /** Which side of the building a gable's ridge runs along: "width" (the longer side, the default) or "depth". Ignored for the other shapes. */
  ridge?: "width" | "depth"
  /** How far the ridge stands above the eaves, metres. `sizeM.heightM` is the height to the ridge, so the walls are that less. Zero for a flat roof; a pitched roof that states none rises 3 m. */
  riseM?: number
  /** The colour of the roof seen from above, "#rrggbb", where it was measured (see RoofShapes): the walls keep their own. */
  color?: string
  /** What its top is made of, where it shows up close: "stone", a terrace paved with slabs, their grain and their joints (see StoneSurface).
   * Absent is a plain surface of its colour. */
  material?: "stone"
}

/** The kinds of facade, besides a house's (see DecorFacade.openings). */
export type DecorFacadeKind = "tall" | "lancet" | "plain" | "none"

/** What the walls of a building look like: their colour, and the kind of facade they are (see DecorFacade.openings). */
export interface DecorFacade {
  /** The colour of the wall, "#rrggbb": plaster, stone, brick. The roof has its own (see DecorRoof). Absent is a pale plaster. */
  color?: string
  /** @deprecated The first way of saying `openings: "plain"`, still read as it. */
  plain?: boolean
  /**
   * The kind of facade, which is how its walls are opened. Absent is a house's or a block of flats': a window every three metres of every
   * floor, a door. "tall": an older building's, a tall French window with its railing in each bay. "lancet": a church's, a tall narrow bay
   * every six metres in walls without a door. "plain": a bare wall, no window and no door (a warehouse, a shed, a monument). "none": no
   * facade drawn at all, the plain box of the built-in shape, whatever the building's height (see DecorSystem.facadeOf).
   */
  openings?: DecorFacadeKind
  /** The height of a storey, metres, where it is known (the floors a survey states, or those of an old building): absent is three. Ignored for "lancet". */
  storeyM?: number
  /**
   * The windows of a place nobody is in at night (a shop, an office, a pool, a gymnasium): it has windows, but a fifth as many of them lit as a home
   * has at the same hour (see DecorSystem.CLOSED_AT_NIGHT_SHARE). Absent is false: people live behind the windows of a building that says nothing.
   */
  closedAtNight?: boolean
  /**
   * The windows of the facade that are not as the renderer assumes them, each named by its face, its floor and its bay: open, shuttered,
   * curtained, lit or dark whatever the hour. A window not listed is a closed one, curtained, lit at night as the share of a town's windows
   * lit at that hour says (see WindowLighting). For a building drawn as a model, the windows its file names are lit so (see ModelWindows).
   */
  windows?: FacadeWindow[]
}

/** A face of a building's walls, as the building's heading turns it: its front is the one it faces. */
export type FacadeFace = "front" | "behind" | "left" | "right"

/** Where a window of a facade is: on which face, on which floor, in which bay. */
export interface FacadeWindowPlace {
  /** The face it is on. */
  face: FacadeFace
  /** The floor, from 0 (the ground floor). */
  floor: number
  /** The bay, from 1, counted from the left of someone outside facing the wall. */
  bay: number
}

/** How a lit window is lit, where it is not as the renderer varies it from one window to the next. */
export interface FacadeWindowLight {
  /** How bright the room is: "dim" a third of the usual, "bright" twice. Absent varies from one window to the next. */
  level?: "dim" | "normal" | "bright"
  /** The colour of its lamp: "warm" a bulb's, "cold" a white LED's or a screen's. Absent: one window in seven is cold. */
  tint?: "warm" | "cold"
}

/** One window of a facade, as it was: see DecorFacade.windows. */
export interface FacadeWindow extends FacadeWindowPlace {
  /** Whether it is open: no glass between the room and the street. Absent is closed. */
  open?: boolean
  /** Its shutters: closed, they hide the window and its light. Absent is open, or none. */
  shutters?: "open" | "closed"
  /** Its curtains: a sheer veil lets the light through, an opaque one keeps most of it in and hides the room. Absent is the renderer's
   * assumption, a curtain between the two. */
  curtains?: "none" | "sheer" | "opaque"
  /** Whether a lamp is on in the room: true lights it whatever the hour, false keeps it dark. Absent is as the hour has it. */
  lit?: boolean
  /** How it is lit, when it is. */
  light?: FacadeWindowLight
}

export interface DecorObject {
  id: string
  kind: DecorKind
  /** Optional display name, same role as Shape.title — falls back to a generic "{kind} {n}"
   * label (see SightingEditorElement.decorLabel) when absent. Translatable — see SaidText: "the
   * shack" and "la cabane" are the same shack. */
  title?: SaidText
  /** What else is to be known of it, said only when asked (with Alt over it, see SceneElement.decorTooltip): what stands in for what was
   * there when no model of it is to be had, say. Translatable — see SaidText. */
  note?: SaidText
  /**
   * Whether the account is about this object (a building it names, the car the witness was in) rather than it being part of the setting.
   * The map of the witness draws what is of interest plainly, and the rest faintly and in the editor only; the scene draws both alike. Absent, it is assumed: an
   * object placed by hand is of interest, what a survey brought is not, nor are vegetation and street furniture (see DecorInterest).
   */
  ofInterest?: boolean
  /**
   * Meters from the observer's own position — eastM positive = east, northM positive = north.
   * Deliberately a flat local offset, not a lat/lng: decor is scenery for a single sighting, not
   * expected to survive the observer moving far enough away for that to matter (unlike
   * terrain/astronomy, which do need real geo coordinates — see terrain/GeoProjection.ts).
   */
  eastM: number
  northM: number
  /** How `eastM`/`northM` were said, when it was not as they are kept: from another object, or as a latitude and a longitude (see SaidPosition). */
  saidPosition?: SaidPosition
  /** Degrees clockwise from true north, same convention as ObserverPose.headingDeg — which way a
   * vehicle is facing, or a observer looking. Ignored for building/tree/streetlight. */
  headingDeg?: number
  /** Streetlight lamp / vehicle headlights switched on. Ignored for building/tree/observer. Also
   * the fallback used when litKeyframes is empty/absent — see resolveDecorLitAt — and the value a
   * freshly added decor object starts with before its first keyframe, if any, is ever recorded. */
  lit?: boolean
  /** Sorted by t. Absent/empty means `lit` above never changes — see resolveDecorLitAt. Kept as a
   * plain array here rather than a full Track class (ObserverTrack/WeatherTrack's own
   * sorted-insert/binary-search machinery): a single boolean that changes a handful of times at
   * most doesn't need that, and DecorObject already isn't a class of its own to hang methods off. */
  litKeyframes?: DecorLitKeyframe[]
  /**
   * For a vehicle: how its lights are set (see HeadlightMode). Absent means what `lit` says: lit is the dipped beam, unlit is off. Not every driver puts
   * the lights on, nor as they should: position lights only, a main beam on a road that has oncoming traffic.
   */
  headlights?: HeadlightMode | "auto"
  /** Sorted by t. When the setting changes during the recording; absent means `headlights` (or `lit`) holds throughout. "auto" is the dipped beam
   * from the dusk on and nothing by day, which is what a driver does (see Headlights.auto). */
  headlightKeyframes?: Array<HeadlightKeyframe | { t: number, mode: "auto" }>
  /**
   * For a vehicle: which side its steering wheel is on, which is where its driver sits and reads the dashboard. "right" where traffic keeps to the
   * left (the United Kingdom, Ireland, Japan, Australia, India and others), "left" elsewhere. Absent means left.
   */
  steering?: "left" | "right"
  /** For a vehicle: how its direction indicators are set (see IndicatorMode). Absent means off. */
  indicators?: IndicatorMode
  /** Sorted by t. When the setting changes during the recording, `indicators` holding until the first; absent means it holds throughout. */
  indicatorKeyframes?: IndicatorKeyframe[]
  /** The object's individual lamps, each with its own place on the body and its own rhythm — see
   * DecorLight, and LIGHT_RIGS for the ready-made sets. Absent means none.
   *
   * Distinct from `lit`/`litKeyframes` above, which is a single switch for the whole object and
   * stays for what it already drove (a streetlamp, a car's headlights). A rig of lamps is the
   * finer statement, and the only one that can carry a flash rate. */
  lights?: DecorLight[]
  /** Its lamps taken together (see PartGroupJson), named in an event as one lamp is, `id/group`: "f-hobs/strobes". Optional. */
  groups?: PartGroupJson[]
  /** Where the object is over time, when it moves — an aircraft crossing the sky, a car driving
   * past. Sorted by t, interpolated (see resolveDecorPlacementAt). Absent means it stays at the
   * `eastM`/`northM`/`headingDeg` above, which is what scenery normally does.
   *
   * This is what turns a lamp into a streak: a flash rate alone draws dots on top of each other. */
  track?: DecorPlacementKeyframe[]
  /** For kind "observer" only: the URL of that observer's own sighting.json recording, if known —
   * lets the 3D scene's own context menu offer "view this observer's account" (loading it the
   * same way SightingEditorElement.importFromUrl already does). Undefined means no known recording
   * for that observer, or not applicable for any other kind. */
  sightingUrl?: string
  /**
   * For kind "observer" only: the id of the event of the case that lists this witness's own observation (see WitnessLinks). Their own account
   * then says where they stand, which way they look and where they go, and the place stated here is derived from it whenever the case is at
   * hand. In place of `sightingUrl`, which named a file and not the case's own entry.
   */
  sighting?: string
  /**
   * For kind "observer" only: when they are inside something that hides them (a car they get out of), sorted by t. They are not drawn while they
   * are, a standing figure being none that sits. Absent means they stand in the open all along. With `aboard`, it is the other way round: the figure
   * is that of the person sitting inside, drawn only while they are.
   */
  insideKeyframes?: { t: number, inside: boolean }[]
  /** Kind "vehicle": per-side window opacity, 0 (fully open — the pane is invisible, and DecorSystem.addRoom's own
   * interior wall panel is skipped there too, same as no window at all) to 100 (fully closed — a
   * solid-looking pane). Replaces an earlier discrete "none"/"closed"/"open" choice — an "open"
   * pane rendered as a flat OPAQUE dark rectangle, reading as a physically-blocked-up window
   * rather than an actual opening, since "open" never actually meant "transparent" (see this
   * project's own memory notes) — with a single continuous value that genuinely IS the pane's own
   * transparency. A side absent from this record has no window structure there at all — a plain
   * wall, same rendering as opacity 0 (nothing) but a distinct concept: absent means "there's
   * never a window here", whereas a present entry at 0 still means "there's an opening here, it's
   * just wide open right now". See hasWindows/isWindowOpenable above for which sides even CAN have
   * a window at all for this kind, and which of those can go all the way down to 0 (e.g. a
   * vehicle's front/behind windshield/rear window are fixed — see
   * FIXED_WINDOW_MIN_OPACITY_PERCENT). Not keyframed (unlike lit): a window doesn't change during
   * a sighting the way a streetlight's photocell does. A building's windows are its facade's (see
   * DecorFacade.windows): what an older recording states here for one is read without error, and
   * no longer drawn. */
  windows?: Partial<Record<DecorSide, number>>
  /** Which side of this object the recording observer is positioned at, looking outward through
   * that side, if they're inside this object at all — see canHoldObserver above for which kinds
   * this applies to (building/vehicle; a tree/streetlight/other-observer can't be "inside"), and
   * observerSidesFor for which DecorSide values are actually valid seats/positions for that kind
   * (a vehicle's occupant is always at one of its 4 door positions, never "at the windshield").
   * Absent means the observer isn't inside this object. At most one decor object in a sighting is
   * expected to have this set at a time — the recording observer can only be in one place — but
   * that's a UI convention, not enforced here. */
  /**
   * What colour this object actually is, as a CSS colour — the same way a shape states its own (see
   * Shape.color), because a recording is written and read by people and "#8f86a8" is a colour a
   * person can type.
   *
   * Absent means the kind's own, which is what every recording written before this said by saying
   * nothing. It exists because a kind cannot carry a colour honestly: "crop row" is lavender in
   * Masse's field and green in the vine ten metres from it, and one of those two had to be wrong as
   * long as the colour lived in the primitive.
   *
   * Paints the object's own body and never its lights: a streetlight's lamp head and a vehicle's
   * headlights are light sources whose colour says whether they are ON (see setLit), and a recording
   * repainting the car would otherwise put out its headlights. A lamp (kind "lamp") is the exception: its
   * colour is its lampshade's cloth, which its glow is seen through, or its bulb's glass, which all its
   * light goes through (see DecorSystem.filtered).
   */
  color?: string
  observerSide?: DecorSide
  /** Which window the observer looks through, when it is not the one at their own seat: a driver sits
   * at "front-left" and looks through the windshield ("front"). Absent means the window of the seat
   * itself, which is what every recording written before this said by saying nothing. Meaningful
   * only while the observer is inside (observerSide, or a seat from observerKeyframes). */
  observerFacing?: DecorSide
  /** Where the observer sits over time, when they do not stay where they are: a driver is in the car
   * until the moment they get out of it. Sorted by t, hold-last-value (see resolveDecorSeatAt); a
   * keyframe without `side` means outside the object from then on. Absent means `observerSide` above
   * holds for the whole recording, which is what a parked car or a room needs.
   *
   * Without this, a vehicle that DRIVES could not be inhabited at all: the seat was a fixed fact of
   * the object, so the observer was either always in the car or never, and a recording of someone
   * who drives up to what they saw and gets out had to leave them standing beside a car they were
   * supposed to be in. */
  observerKeyframes?: DecorSeatKeyframe[]
  /**
   * The doors of a vehicle opened and shut, sorted by t: the door beside a seat, from the instant it starts to move. A door left open while somebody
   * stands behind it is said here. A door with none is opened for the witness when they get out or in, and shut behind them (see Boarding).
   * Drawn by a model whose catalogue entry says which of its parts are doors.
   */
  doorKeyframes?: DecorDoorKeyframe[]
  /** A vehicle heard running — see DecorEngine: its engine turning with its own `track`, heard less
   * the further it is from the observer. Absent means silent (parked, or nobody said). */
  engine?: DecorEngine
  /** An aircraft heard while it flies — what sort of noise it makes (see AircraftHearing.noiseOfKind), or "silent" for one that
   * makes none (a glider's cousin, a stand-in for something nobody heard). Absent means what its model says, else an airliner's:
   * like a vehicle's engine, an aircraft in flight is not silent unless someone said so. Ignored for every other kind. */
  aircraftSound?: AircraftKind | "silent"
  /**
   * The day (YYYY-MM-DD) of the survey this object was taken from, where it comes from one (see `origin`): the latest of the days of everything it was drawn
   * from (the laser flight, the aerial photograph, the map's edition). A scenery later than the observation it stands in is not the observation's, and is warned of.
   */
  surveyedOn?: string
  /** Original anchor at first local edit. The object itself holds the author's changes. */
  localEdit?: {
    eastM: number
    northM: number
    /** Legacy reconstructions predate survey ids. Match one nearby measurement of the same kind. */
    matchSurvey?: boolean
  }
  /** Author's reconstruction for the date stated, independent of the survey and publication dates.
   * Dates may be a year, year-month or calendar day. The original survey anchor follows an edited object. */
  historicalCorrection?: {
    date: string
    source: string
    sourceDate?: string
    surveyPosition?: { eastM: number, northM: number }
  }
  /** Kind "building" only: the colour of its walls, and the windows and door drawn on them. Absent is the grey box a building was before this existed. */
  facade?: DecorFacade
  /** Surface finishes of the built-in shape. Omit for the usual materials. Models keep their own. */
  surfaces?: DecorSurfaces
  /** Kind "building" only: the shape and colour of its roof. Absent is a flat roof the colour of the walls, which is what a building was before this existed. */
  roof?: DecorRoof
  /** Kind "bridge" only: how it is built, where that is known — see BridgeStructure. Absent means
   * the defaults, which are those of an ordinary French overpass. Ignored for every other kind. */
  bridge?: BridgeStructure
  /** Kind "wire" only: how many strands, where they hang, and which ends stand on a pole — see
   * WireStructure. Absent means one strand at `sizeM.heightM`, a pole at each end. Ignored for every
   * other kind. */
  wire?: WireStructure
  /**
   * Kind "streetlight" or "lamp": the lamp it carries, where it is known (a town's inventory says it). Absent is the 10 000 lumen warm white road
   * lamp on a column every streetlight was before this existed, and a lamp's 800 lumen warm bulb.
   */
  lamp?: StreetLampSpec
  /**
   * Kinds "lamp" and "observer" only: the vehicle that carries it, by its `id`, and where it is in it, metres from the middle of the vehicle on the
   * ground: `acrossM` to the right of someone facing forward, `forwardM` ahead, `heightM` up. A car's dome light, a reading lamp, a phone's screen:
   * it goes where the vehicle goes, and lights its cabin. A person on one of its seats (the middle of their figure, and its lowest point); the one whose head the
   * witness's eye is in is the witness, who sees their own body and not its head. Its own
   * `eastM`/`northM` are then not read, and of its `track` only where it looks.
   */
  aboard?: { id: string, acrossM?: number, forwardM?: number, heightM?: number }
  /** Kind "roadsign" only: what its face says. Absent is a sign whose face is not known. */
  sign?: RoadSignFace
  /** Kind "building" only: number of upper stories above the ground floor, set when the building
   * is created (default 2, see SightingEditorElement.addDecor) and editable afterward. Drives the
   * window rows in the 3D model and the valid range for occupiedFloor (0 = ground floor, up to and
   * including this value). Ignored for every other kind. */
  floors?: number
  /** Kind "building" only, meaningful once observerSide is set: which floor the observer is on, 0
   * (ground floor) up to floors. Ignored for every other kind, and while observerSide is absent. */
  occupiedFloor?: number
  /** Kind "building" only, meaningful once observerSide is set: the bay of the window the witness stands at, from 1, counted from the left
   * of someone outside facing that face (see FacadeWindowPlace). Absent is the middle bay. */
  observerBay?: number
  /** Kind "building" only, meaningful once observerSide is set: where the witness stands in the room behind their window, metres, `acrossM` to
   * the right of the window's middle for whoever faces it from inside, `backM` back from its glass. Absent is before the middle of the window,
   * 1.2 m back. A step back from a glass is what a lamp's image in it moves with. */
  observerStand?: { acrossM?: number, backM?: number }
  /** Shape sourceIds (see Timeline.sourceIds/Shape) this decor object sits in front of, from the
   * observer's own reported viewpoint — occluding that shape wherever their screen positions line
   * up (see SceneRenderer.isScreenPointOccluded). Absent/empty (what every new decor object starts
   * at) means this decor object never occludes anything: every shape stays visible in front of it,
   * the same as before this field existed. Per-shape, not a single "in front of the UFO" flag,
   * because a recording can have more than one shape (see Timeline.sourceIds) and the same building
   * might genuinely pass in front of one and behind another — e.g. two independently moving lights
   * reported by the same observer. There's also no way to derive this from geometry alone: the same
   * account could equally report either physical relationship for a given shape, a judgment call
   * that isn't recorded anywhere else in the data model — so it's a deliberate per-shape choice set
   * by hand (see SightingEditorElement's own "masks" checkbox list) rather than an automatic rule. */
  occludesSourceIds?: string[]
  /** How big it really is, in meters, along its own axes — see DecorSize. Absent means unmeasured,
   * and the primitive keeps its own natural size, so no recording made before this existed moves. */
  sizeM?: DecorSize
  /**
   * The settings of the model this object is drawn as, by the key the model publishes them under (see
   * ModelParameters.parameters): a being's costume colour, say. Which of them applies, and how, is the model's own
   * to say (ModelParameters.bindings); an object drawn as a built-in shape has none, since it is painted by `color`.
   */
  modelParameters?: Record<string, string | number | boolean>
  /** The real 3D model that stands in for the primitive, if one does — see DecorModelRef. Absent
   * means the built-in primitive, which is also what a failed or unreachable model falls back to. */
  model?: DecorModelRef
  /**
   * The survey this object was taken from, by the id of its provider ("ign-lidar-hd"), when the author did not place it
   * by hand: the trees the editor plants from a canopy survey (see CanopyProvider). Absent is the usual case, an object the
   * author placed or measured.
   *
   * It says two things nothing else does. Where the object came from, which is a statement about how far to trust it: a
   * survey is of the day it was flown, and a recording is of some other. And which objects a new planting replaces, since
   * planting again where the same survey has already planted must not double them, and must never touch what the author
   * placed. Editing one by hand does not remove the mark: the object is still the survey's, moved.
   */
  origin?: string
  /**
   * Kind "road": its centre line, in metres east and north of the observer's place at t=0, when it bends. Absent, it is the straight stretch
   * its place, heading and length say (see DecorRoads.pathOf).
   */
  path?: { eastM: number; northM: number }[]
  /** Kind "road": what it is built of, which decides how it is drawn. Absent: paved. */
  surface?: DecorRoadSurface
  /**
   * Kind "crop": the share of its plants that stand, from 0 to 1: a young, thinned or failing field has gaps along its rows. Absent: all of them.
   * Which ones are missing follows from the object's id, so that a field is the same at every play.
   */
  standing?: number
  /**
   * Kind "road": the way of a survey of roads it was taken from (see RoadWay.id), when the author adopted one rather than drew it: the survey's
   * network, drawn faint as of its own day, then no longer draws that way, which is this road now, the author's to correct and to give a traffic.
   */
  wayId?: string
  /** Where this object comes from, when a document says so: the plan, the report it was read off. Shown with the other credits. */
  source?: SaidText
  /**
   * What the object gives off by itself, as a black box: what it is made of inside (the cars on a road, the people in a crowd) is not drawn
   * one by one, and what they give off together is said of the object. Every kind of object may say it; what is heard or seen of it at the
   * witness's place, and at the instant, is worked out from where it is (see DecorNoise). Absent: nothing, or nothing but what its own kind
   * gives off (an aircraft's engines, a lamp).
   */
  emits?: DecorEmission
}

/** Independent finishes for the parts of a primitive. Colour remains a separate tint. */
export interface DecorSurfaces {
  /** Exterior wall of a building (plaster), free-standing or retaining wall (stone), or bridge supports (concrete). */
  wall?: "plaster" | "concrete" | "brick" | "rubble" | "stone"
  /** Terrace top or, for dirt and gravel, a mound. An unspecified terrace retains its colour-based vegetation. */
  ground?: "grass" | "leafLitter" | "dirt" | "gravel" | "concrete" | "slabs"
  /** Bridge carriageway. Roads use their existing surface field. */
  deck?: DecorRoadSurface
  /** Floor inside a building. */
  floor?: "concrete" | "slabs" | "wood"
}

/** How a road is built (see the "road" kind). */
export type DecorRoadSurface = "paved" | "gravel" | "dirt"

/** What a decor object gives off by itself (see DecorObject.emits). Only sound for now. */
export interface DecorEmission {
  sound?: DecorSoundEmission
}

/**
 * The sound a decor object gives off by itself, either from what makes it (the traffic of a road, worked out by CNOSSOS-EU, see AroundNoise)
 * or as a sound power: from where the object is, a point, or the line of a road.
 */
export interface DecorSoundEmission {
  /** The traffic along it: a road's, or any line's. */
  traffic?: DecorTraffic
  /** Its sound power, dB(A), when it is said directly: a generator, a pump, a crowd. Along a road, per metre of it. */
  powerDbA?: number
}

/** The vehicles along a road, as counted or supposed (see AroundNoise). */
export interface DecorTraffic {
  /** How many vehicles went by in a minute, both ways, trucks included. */
  vehiclesPerMinute: number
  /** How many of them were trucks or buses. Absent: none. */
  trucksPerMinute?: number
  /** How fast they went, km/h. Absent: a town's 50. */
  speedKmh?: number
}

/**
 * How a bridge is built (see the "bridge" kind), every field optional.
 *
 * The span is what separates a bridge from an embankment: over the span there is a deck with open
 * air under it; beyond it, on both sides, the road runs on a bank of earth sloping down to the
 * ground at the ends of `sizeM.lengthM`. A span as long as the whole length is a bridge with no
 * approach at all.
 */
export interface BridgeStructure {
  /** Metres of open span under the deck, centred on the object. Default: the whole length. */
  spanM?: number
  /** Thickness of the deck slab, metres. Default 1.2, a prestressed-concrete overpass of this span. */
  deckThicknessM?: number
  /** The railing along both edges: its height above the road, the spacing of its posts, and how
   * many horizontal rails it has — two rails make two rows of rectangular openings. Defaults 1.05 m,
   * 1.5 m and 2, a French S8 railing. */
  railing?: { heightM?: number; postSpacingM?: number; rails?: number }
}

/**
 * How an overhead line is built (see the "wire" kind), every field optional.
 */
export interface WireStructure {
  /** The strands: each one's height above the ground and, for a crossarm, how far it hangs to one
   * side of the line (positive to the right of its heading). Stacked wires, as at McMinnville, are
   * two strands at the same `acrossM`. Default: one, at `sizeM.heightM`. */
  strands?: { heightM: number; acrossM?: number }[]
  /** Which ends stand on a pole: both (default), the one the object's heading points away from
   * (`start`) or towards (`end`), or none, for a line anchored on buildings at both ends. */
  poles?: "both" | "start" | "end" | "none"
  /** How thick a strand is, metres. Default 8 mm. */
  diameterM?: number
  /** How tall a pole is, metres. Default half a metre over the highest strand. */
  poleHeightM?: number
}

/** Where the observer sits in a decor object from an instant on — see DecorObject.observerKeyframes. */
export interface DecorSeatKeyframe {
  t: number
  /** The seat they are in from this instant; absent means they are outside the object. */
  side?: DecorSide
  /** The window they look through from this instant, when it is not the one at their seat. */
  facing?: DecorSide
  /**
   * How far their eye is from the seat's own, metres, x to the right, y up, z towards the front: somebody in the middle of a bench, a child, who sits
   * lower, or one crouched on the floor. Absent: an adult sitting in the seat.
   */
  eyeOffsetM?: { x: number; y: number; z: number }
}

/** A vehicle's door that starts to open or to shut (see DecorObject.doorKeyframes). */
export interface DecorDoorKeyframe {
  t: number
  /** The seat it is beside. */
  side: DecorSide
  open: boolean
}

/** Where a moving decor object is at one instant — see DecorObject.track. */
export interface DecorPlacementKeyframe {
  t: number
  eastM: number
  northM: number
  /** How this place was said (see DecorObject.saidPosition). */
  saidPosition?: SaidPosition
  /** Meters above the observer's own elevation. Absent/0 is level with them, which is where all
   * scenery sits; an aircraft is the reason this exists. */
  altitudeM?: number
  headingDeg?: number
  /**
   * Where a figure looks, as a compass azimuth: its head turns to face it, as far as a neck turns (85 degrees either side of where its body points),
   * if its model has a node named "head" (scripts/people/split_head.py). Blended the short way round between keyframes, and held after the last.
   * Absent: the head stays as it was modelled.
   */
  gazeAzimuthDeg?: number
  /**
   * How high a figure looks, degrees over the horizon: its head leans back (or down) towards it, as far as a neck does. Read with gazeAzimuthDeg only,
   * blended between keyframes, and held after the last. Absent: its head stays level.
   */
  gazeElevationDeg?: number
  /**
   * Where the hips of a figure on a chair point, as a compass azimuth, when it turns on its seat to look farther than its head and back can: the chair
   * stays as headingDeg has it. Blended like gazeAzimuthDeg. Absent: the figure sits straight.
   */
  bodyAzimuthDeg?: number
}

/** Hold-last-value resolution of a decor object's current lit state at time t — same semantics as
 * Sighting.ts's resolveObserverPoseAt/resolveWeatherAt, just inlined here since a single boolean
 * doesn't warrant a dedicated Track class (see litKeyframes' own doc comment). Falls back to the
 * object's own static `lit` field whenever there are no keyframes yet — a freshly added decor
 * object, or one loaded from before this feature existed. */
/**
 * How the lights of a vehicle are set at time t (see HeadlightMode): its own setting, with the keyframes' hold-last semantics as resolveDecorLitAt has,
 * or, where it states none, what its `lit` switch says (lit is the dipped beam, as a car's headlights have always meant here).
 */
export function resolveDecorHeadlightsAt(decor: DecorObject, t: number, sunAltitudeDeg?: number): HeadlightMode {
  const stated = Headlights.at<HeadlightMode | "auto">(decor.headlights, decor.headlightKeyframes, t)
  // "auto" goes by the Sun where it is known, and by what the lamps' own switch says where it is not.
  if (stated === "auto" && sunAltitudeDeg !== undefined) return Headlights.auto(sunAltitudeDeg)
  if (stated !== undefined && stated !== "auto") return stated
  return resolveDecorLitAt(decor, t) ? "dipped" : "off"
}

/**
 * What a decor aircraft is heard as, which is the rule both the scene's sound and the player's sound button go by: a machine that flies
 * is not silent unless someone said so (see DecorObject.aircraftSound). Here rather than beside the hearing it feeds (see
 * DecorAircraftHearing), so that asking whether there is anything to hear costs nothing: the code that works a sound out is loaded
 * only once one is played.
 */
export class DecorAircraft {

  /** The sound of a machine nobody said anything of: an airliner's, which is most of what flies. */
  static readonly DEFAULT_KIND: AircraftKind = "airliner-narrow"

  /**
   * What an aircraft sounds like in flight: what it says itself, else what its model says, else an airliner's. Undefined when it is
   * silent, or not an aircraft, or does not fly (nothing is heard from a parked one, or from a craft sitting on the ground).
   */
  static kindOf(decor: DecorObject, modelSays?: AircraftKind | "silent"): AircraftKind | undefined {
    if (decor.kind !== "aircraft" || !DecorAircraft.flies(decor)) return undefined
    const says = decor.aircraftSound ?? modelSays ?? DecorAircraft.DEFAULT_KIND
    return says === "silent" ? undefined : says
  }

  /** Whether the aircraft is ever off the ground: a trajectory, one keyframe long if it only sits up there, that leaves it. */
  static flies(decor: Pick<DecorObject, "track">): boolean {
    return (decor.track ?? []).some(keyframe => (keyframe.altitudeM ?? 0) > 0)
  }
}

/** The sun's altitude below which a public lamp's photocell has switched it on. */
export const PHOTOCELL_SUN_ALTITUDE_DEG = -0.5

/** A public lamp a survey brought is switched by its photocell, which the dark is: nobody wrote when it is on. One the author set or keyed is theirs. */
export function switchedByPhotocell(decor: DecorObject): boolean {
  return decor.kind === "streetlight" && decor.origin !== undefined && decor.lit === undefined && !decor.litKeyframes?.length
}

/**
 * Whether the object's lamp is on at `t`: as its keyframes or its switch say, or, for a lamp on its photocell (see switchedByPhotocell), as the
 * Sun at that instant says, when it is given — which is what the scene draws and what the editor's switch must show.
 */
export function resolveDecorLitAt(decor: DecorObject, t: number, sunAltitudeDeg?: number): boolean {
  if (sunAltitudeDeg !== undefined && switchedByPhotocell(decor)) return sunAltitudeDeg < PHOTOCELL_SUN_ALTITUDE_DEG
  const keyframes = decor.litKeyframes
  if (!keyframes || keyframes.length === 0) return decor.lit ?? false
  let latest = keyframes[0]
  for (const keyframe of keyframes) {
    if (keyframe.t > t) break
    latest = keyframe
  }
  return latest.lit
}

/**
 * Where the observer sits in this object at time t: the keyframes' latest seat at or before t (the
 * first one before any of them), or the object's own fixed `observerSide`/`observerFacing` when it
 * has no keyframes. Same hold-last-value resolution as resolveDecorLitAt, for the same reason: a seat
 * is a state that changes a handful of times, not a quantity that is interpolated.
 */
export function resolveDecorSeatAt(decor: DecorObject, t: number): { side?: DecorSide, facing?: DecorSide } {
  const keyframes = decor.observerKeyframes
  if (!keyframes || keyframes.length === 0) return { side: decor.observerSide, facing: decor.observerFacing }
  let latest = keyframes[0]
  for (const keyframe of keyframes) {
    if (keyframe.t > t) break
    latest = keyframe
  }
  return { side: latest.side, facing: latest.facing }
}

/** Whether a figure is inside something that hides it at `t` (see DecorObject.insideKeyframes): as its latest keyframe says, the first before any. */
export function isDecorInsideAt(decor: DecorObject, t: number): boolean {
  const keyframes = decor.insideKeyframes
  if (!keyframes?.length) return false
  let latest = keyframes[0]
  for (const keyframe of keyframes) {
    if (keyframe.t > t) break
    latest = keyframe
  }
  return latest.inside
}

/** Whether `insideKeyframes` leaves a figure undrawn at `t`: who stands is hidden while they are inside, who sits `aboard` while they are not. */
export function isDecorAwayAt(decor: DecorObject, t: number): boolean {
  return !!decor.insideKeyframes?.length && isDecorInsideAt(decor, t) !== (decor.aboard !== undefined)
}

/**
 * Whether one lamp is lit at an instant.
 *
 * Exact, not sampled: the pattern is arithmetic, so there is no reason to approximate it. For
 * anything integrating over time — a long exposure above all — use lightOnFractionBetween instead,
 * which cannot miss a flash between two samples.
 */
export function isLightOnAt(light: DecorLight, t: number): boolean {
  return lightShareAt(light, t) > 0
}

/**
 * What share of its light a lamp gives at an instant towards a bearing, degrees clockwise from its object's front: all or none of it for one that is
 * switched, what the beam sends there for one that turns (see RotatingBeam).
 */
export function lightShareAt(light: DecorLight, t: number, bearingDeg?: number): number {
  const { intensity, pattern } = lightStateAt(light, t)
  if (intensity <= 0) return 0
  if (pattern.kind === "rotating") return RotatingBeam.shareAt(pattern, t, bearingDeg)
  return patternOnFractionBetween(pattern, t, t + 1) > 0.5 ? 1 : 0
}

/** A lamp's luminous intensity at `intensity` 1, candela: an ordinary navigation light's, which every `intensity` is a ratio of (see DecorLight.intensity). */
export const DECOR_LAMP_CANDELA = 100

/** How a lamp is switched at `t` (see DecorLight.keyframes): its intensity, 0 when off, and the pattern it blinks by. */
export function lightStateAt(light: DecorLight, t: number): { intensity: number, pattern: LightPattern } {
  let key: DecorLightKeyframe | undefined
  for (const candidate of light.keyframes ?? []) {
    if (candidate.t > t) break
    key = candidate
  }
  return { intensity: key?.intensity ?? light.intensity ?? 1, pattern: key?.pattern ?? light.pattern }
}

/**
 * What fraction of the interval `[t0, t1)` the lamp was lit — the primitive an exposure integrates,
 * and the reason a strobe survives being simulated at all.
 *
 * A strobe is lit for perhaps a hundredth of its cycle. Ask "is it on?" at a series of instants and
 * you will almost always miss it, and the few times you do not, you will have drawn a dot whose
 * position depends on your sampling rather than on the light. Asking instead how much of each
 * interval it was lit is exact at any sampling rate: the flash lands in the right place with the
 * right energy, and a slow sampling merely spreads it, exactly as a real sensor would.
 *
 * Closed form: the wave is `frac(t/period + phase) < dutyCycle`, whose integral up to `u` is
 * `floor(u)·duty + min(frac(u), duty)`.
 */
export function lightOnFractionBetween(light: DecorLight, t0: number, t1: number, bearingDeg?: number): number {
  const keys = light.keyframes ?? []
  if (keys.length === 0) return patternOnFractionBetween(light.pattern, t0, t1, bearingDeg)
  // Each stretch of the interval as it was switched then: off counts for nothing.
  const cuts = [t0, ...keys.map(key => key.t).filter(t => t > t0 && t < t1), t1]
  if (t1 <= t0) return lightStateAt(light, t0).intensity > 0 ? patternOnFractionBetween(lightStateAt(light, t0).pattern, t0, t1, bearingDeg) : 0
  let lit = 0
  for (let index = 0; index < cuts.length - 1; index++) {
    const state = lightStateAt(light, cuts[index])
    if (state.intensity > 0) lit += patternOnFractionBetween(state.pattern, cuts[index], cuts[index + 1], bearingDeg) * (cuts[index + 1] - cuts[index])
  }
  return lit / (t1 - t0)
}

/** What fraction of `[t0, t1)` a lamp blinking by `pattern` is lit (see lightOnFractionBetween). */
function patternOnFractionBetween(pattern: LightPattern, t0: number, t1: number, bearingDeg?: number): number {
  if (pattern.kind === "steady") return 1
  if (pattern.kind === "rotating") return RotatingBeam.meanBetween(pattern, t0, t1, bearingDeg)
  const { perMinute, dutyCycle, phase = 0 } = pattern
  const duty = Math.min(Math.max(dutyCycle, 0), 1)
  if (duty === 0 || perMinute <= 0) return 0
  const periodMs = 60_000 / perMinute
  const u0 = t0 / periodMs + phase
  const u1 = t1 / periodMs + phase
  if (u1 <= u0) return Math.min(Math.max(u0 - Math.floor(u0), 0), duty) < duty ? 1 : 0
  const integral = (u: number): number => Math.floor(u) * duty + Math.min(u - Math.floor(u), duty)
  return (integral(u1) - integral(u0)) / (u1 - u0)
}

/**
 * Where a decor object stands at time t — its track, interpolated, or the fixed place it was given
 * when it has none.
 *
 * Clamped at both ends, and straight between keyframes: scenery that moves is scenery whose position was stated at a few instants. At a constant
 * speed from one to the next, but for a vehicle, which gathers speed and brakes (see VehicleMotion).
 */
export function resolveDecorPlacementAt(
  decor: DecorObject,
  t: number
): { eastM: number; northM: number; altitudeM: number; headingDeg?: number } {
  const track = decor.track
  const still = { eastM: decor.eastM, northM: decor.northM, altitudeM: 0, headingDeg: decor.headingDeg }
  if (!track || track.length === 0) return still
  if (track.length === 1 || t <= track[0].t) return placementOf(track[0], decor)
  const last = track[track.length - 1]
  if (t >= last.t) return placementOf(last, decor)
  for (let i = 0; i < track.length - 1; i++) {
    const a = track[i]
    const b = track[i + 1]
    if (t < a.t || t > b.t) continue
    const span = b.t - a.t
    const f = span === 0 ? 0 : (t - a.t) / span
    const along = decor.kind === "vehicle" ? VehicleMotion.shareAt(track, i, t) : f
    return {
      eastM: a.eastM + (b.eastM - a.eastM) * along,
      northM: a.northM + (b.northM - a.northM) * along,
      altitudeM: (a.altitudeM ?? 0) + ((b.altitudeM ?? 0) - (a.altitudeM ?? 0)) * along,
      // Keep the cabin and its occupant on the same angular interpolation through a turn.
      // A person turns round too, rather than facing another way all at once.
      // Other tracks retain their stated heading, including ambiguous aircraft manoeuvres.
      headingDeg: (decor.kind === "vehicle" || decor.kind === "observer") && a.headingDeg !== undefined && b.headingDeg !== undefined
        ? lerpAngleDeg(a.headingDeg, b.headingDeg, f)
        : a.headingDeg ?? decor.headingDeg
    }
  }
  return still
}

/** Where a figure looks at `t` (a compass azimuth), from the keyframes of its track that say so — see DecorPlacementKeyframe.gazeAzimuthDeg — or undefined. */
export function resolveDecorGazeAt(decor: DecorObject, t: number): number | undefined {
  return trackAzimuthAt(decor, "gazeAzimuthDeg", t)
}

/** Where the hips of a figure on a chair point at `t` (see DecorPlacementKeyframe.bodyAzimuthDeg), or undefined. */
export function resolveDecorBodyAzimuthAt(decor: DecorObject, t: number): number | undefined {
  return trackAzimuthAt(decor, "bodyAzimuthDeg", t)
}

function trackAzimuthAt(decor: DecorObject, field: "gazeAzimuthDeg" | "bodyAzimuthDeg", t: number): number | undefined {
  const stated = (decor.track ?? []).filter(key => key[field] !== undefined)
  if (stated.length === 0) return undefined
  if (t <= stated[0].t) return stated[0][field]
  for (let i = 0; i < stated.length - 1; i++) {
    const a = stated[i]
    const b = stated[i + 1]
    if (t > b.t) continue
    const span = b.t - a.t
    const f = span === 0 ? 0 : (t - a.t) / span
    const turn = ((((b[field]! - a[field]!) % 360) + 540) % 360) - 180
    return (((a[field]! + turn * f) % 360) + 360) % 360
  }
  return stated[stated.length - 1][field]
}

/** How high a figure looks at `t`, degrees over the horizon (see DecorPlacementKeyframe.gazeElevationDeg), or undefined. */
export function resolveDecorGazeElevationAt(decor: DecorObject, t: number): number | undefined {
  const stated = (decor.track ?? []).filter(key => key.gazeElevationDeg !== undefined)
  if (stated.length === 0) return undefined
  const after = stated.findIndex(key => key.t >= t)
  if (after === 0) return stated[0].gazeElevationDeg
  if (after < 0) return stated[stated.length - 1].gazeElevationDeg
  const [a, b] = [stated[after - 1], stated[after]]
  return a.gazeElevationDeg! + (b.gazeElevationDeg! - a.gazeElevationDeg!) * (t - a.t) / (b.t - a.t)
}

function placementOf(keyframe: DecorPlacementKeyframe, decor: DecorObject) {
  return {
    eastM: keyframe.eastM,
    northM: keyframe.northM,
    altitudeM: keyframe.altitudeM ?? 0,
    headingDeg: keyframe.headingDeg ?? decor.headingDeg
  }
}
