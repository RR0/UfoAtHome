import type { CropStage } from "../../engine/model/Crops.js"
import type { OpticsFeatureId } from "../../engine/atmosphere/HaloFeatures.js"
import type { DecorKind } from "../../engine/model/Decor.js"
import type { RailwayKind } from "../../render3d/terrain/RailwayProvider.js"
import { Compass } from "../../engine/astronomy/Compass.js"
import { Messages } from "../../i18n/MessageCatalog.js"
import type { GhostCause } from "../../engine/instrument/LensGhost.js"
import type { MoonPhaseName } from "../../engine/astronomy/SkyBodyAspect.js"

/**
 * What the things a scene and its catalogues hold are CALLED, for one language other than English.
 *
 * English is not a module of this kind: it is the language the catalogues are generated in (a
 * star's, a comet's, a shower's `name`), and the few names the code gives itself (a planet, a decor
 * kind, the tooltip sentences) stay beside the code that uses them. So a page read in English never
 * downloads a table that would only map every name onto itself, and a page read in French downloads
 * the French one alone (see loadSceneNames).
 *
 * Catalogue entries are keyed by the stable id the catalogue gives them (a star, which has none, by
 * its English name). A key absent from a table is not a gap: most star names and every comet named
 * after its discoverers read the same in every language, and are then shown as the catalogue has
 * them.
 */
/** The words of the label of a railway pointed at, with their {fields}: see RailwayTooltip. */
export interface RailwayTexts {
  /** What runs on it, by kind, where the map names the line nothing. */
  readonly kinds: Readonly<Record<RailwayKind, string>>
  readonly highSpeed: string
  readonly service: string
  /** How many tracks: one, or {count}. */
  readonly singleTrack: string
  readonly tracks: string
  /** How it takes its current: a wire {height} m over the rail, a third rail, none. */
  readonly overhead: string
  /** The same where its voltage is known: {voltage}, {height}; and a third rail's, {voltage}. */
  readonly overheadVoltage: string
  readonly thirdRail: string
  readonly thirdRailVoltage: string
  readonly notElectrified: string
  /** A gauge that is not the standard one: {mm}, or the metre gauge. */
  readonly gauge: string
  readonly metreGauge: string
  /** How far it is from the eye: {distance}. */
  readonly distance: string
}

/** The sentences of the label of an aircraft pointed at, with their {fields}: see TrafficTooltip. */
/** The words of what the Sun, the Moon or a planet pointed at says with Alt held (see SkyBodyTooltip). */
export interface SkyBodyTexts {
  /** Where it stands and how big it looks: {name}, {alt} (degrees), {az} (degrees), {point} (of the compass), {size}. */
  readonly above: string
  /** The same for a body below the horizontal. */
  readonly below: string
  /** A body the Sun lights from aside: {name}, {lit} (per cent of its disc). */
  readonly lit: string
  /** The Moon, its phase said: {name}, {phase}, {lit}. */
  readonly moon: string
  /** Which way its lit side faces, as on a clock face seen by the witness (12 the top, 3 the right): {clock}, said after its lit share. */
  readonly litSide: string
  /** The Moon's eight phases. */
  readonly phases: Readonly<Record<MoonPhaseName, string>>
}

/** The words of what a shape pointed at says with Alt held (see ShapeTooltip). */
export interface ShapeTooltipTexts {
  /** Where it stands and how big it looks: {name}, {alt} (degrees), {az} (degrees), {point} (of the compass), {size}. */
  readonly above: string
  /** The same for a shape below the horizontal. */
  readonly below: string
  /** A size of two different sides: {width} × {height}. */
  readonly size: string
  /** How far the scene established it was: farther than {min}, nearer than {max}, or both. */
  readonly atLeast: string
  readonly atMost: string
  readonly between: string
}

export interface TrafficTexts {
  /** An aircraft the record does not name: {hex}. */
  readonly unnamed: string
  /** The fields of the line of flight: {value}, with its unit, in the one the reader chose (see UnitPreferences). */
  readonly altitude: string
  readonly speed: string
  readonly heading: string
  /** Where it is in the sky: {distance} with its unit, {elevation}, {bearing}. */
  readonly position: string
  /** Its sound when it is heard: {level}, {delay}, {lag}, {character}, {pitch}. */
  readonly heard: string
  /** How it sounds, by how far up the sound goes: {cutoff}. */
  readonly rumble: string
  readonly muffled: string
  readonly broad: string
  /** The pitch heard against the pitch made: {percent}. */
  readonly pitchHigher: string
  readonly pitchLower: string
  /** When it is not heard: {level}, {ambient}. */
  readonly inaudible: string
  /** When its sound cannot be worked out. */
  readonly soundUnknown: string
  /** What the air makes of its exhaust: {rhi}, the humidity over ice, in per cent. */
  readonly contrailPersistent: string
  readonly contrailShort: string
  readonly military: string
  readonly restricted: string
  /** What a record of aircraft says, and does not. */
  readonly candidate: string
}

export interface SceneNames {
  /** The Sun, the Moon and the planets, by SceneRenderer's own body key ("sun", "moon", "Venus"…). */
  readonly bodies: Readonly<Record<string, string>>
  /** Star proper names written differently in this language, by their English name. */
  readonly stars: Readonly<Record<string, string>>
  /** Comet apparitions by id — WITHOUT a leading article: the readout supplies it. */
  readonly comets: Readonly<Record<string, string>>
  /** Novae and supernovae by id — without a leading article either. */
  readonly novae: Readonly<Record<string, string>>
  /** The classes of satellite a sky could hold, by id — WITH their article, as they are listed. */
  readonly satelliteClasses: Readonly<Record<string, string>>
  /** Meteor showers by id. */
  readonly showers: Readonly<Record<string, string>>
  /** Instruments by id. */
  readonly instruments: Readonly<Record<string, string>>
  /** The light rigs a decor object can be given, by id (see LightRigs). */
  readonly lightRigs: Readonly<Record<string, string>>
  /** What an untitled decor object is, by its kind. */
  readonly decorKinds: Readonly<Record<DecorKind, string>>
  /** The sixteen points of the compass, clockwise from north (see Compass). */
  readonly compassPoints: readonly string[]
  /** A point with its preposition already on it ("au NO", "à l'OSO") — see Compass.towards. */
  towards(point: string): string
  /** A star's hover tooltip: {name}, {mag}, {alt}. */
  readonly starTooltip: string
  /** The same for a star standing below the horizontal. */
  readonly starTooltipBelow: string
  /** What the Sun, the Moon or a planet says with Alt held: see SkyBodyTexts. */
  readonly skyBodyTooltip: SkyBodyTexts
  /** What a shape says with Alt held: see ShapeTooltipTexts. */
  readonly shapeTooltip: ShapeTooltipTexts
  /** A decor object's hover tooltip: {name}, {size} (width × length × height, metres) and {distance} from the eye. */
  readonly decorTooltip: string
  /** A satellite's hover tooltip: {name}, {mag}, {height}. */
  readonly satelliteTooltip: string
  /** What is said of the eye's afterimage pointed at: its name, and with Alt what it is ({name}). */
  readonly afterimageTooltip: { readonly name: string; readonly detail: string }
  /** What is said of the image of a lamp of the room in the window's glass pointed at (see SceneRenderer.pickLampAt): {name} is the lamp's. */
  readonly reflectionTooltip: { readonly name: string; readonly detail: string }
  /** What is said of a ghost of the lens pointed at: see GhostTooltipTexts. */
  readonly ghostTooltip: GhostTooltipTexts
  /** What an optical feature of the ice display says when pointed at, by feature, as "name — explanation": the name alone is the tooltip, the whole of it is what Alt adds. {angle} is a ring's radius. */
  readonly opticsTooltips: Readonly<Record<OpticsFeatureId, string>>
  /** What is said of an aircraft pointed at: see TrafficTooltip. */
  readonly trafficTooltip: TrafficTexts
  /** What is said of a railway pointed at: see RailwayTooltip. */
  readonly railwayTooltip: RailwayTexts
  /** Said after the crops' credit: which half of what is drawn the register says, and which it does not (see CropCalendar). */
  readonly cropsAssumed: string
  /** The same where the recording states the state of the fields: `{stage}` is one of cropStages. */
  readonly cropsStated: string
  readonly cropStages: Readonly<Record<CropStage, string>>
  /** The scene's credits button. */
  readonly credits: string
  /** Accessible name of the first frame progress bar. */
  readonly loadingScene: string
  /** Said above the spinner while the picture loads: what it shows is not a video. */
  readonly notAVideo: string
  /** Said below the spinner, answering it: what it is, instead. */
  readonly isASimulation: string
}

/**
 * Names things for one reader: from their language's SceneNames where it has a name, else as the catalogue has it (in English, the
 * language the catalogues are generated in).
 *
 * Without names, before the reader's have come, everything it says is blank (see Messages.blank): nothing is named before the words.
 */
export class SceneNaming {
  readonly names: SceneNames

  constructor(names?: SceneNames) {
    this.names = names ?? Messages.blank<SceneNames>()
    this.loaded = names !== undefined
  }

  /** Whether the reader's names have come. */
  readonly loaded: boolean

  body(key: string): string {
    return this.names.bodies[key] ?? key
  }

  star(star: { name: string }): string {
    return this.names.stars[star.name] ?? star.name
  }

  comet(apparition: { id: string, name: string }): string {
    return this.names.comets[apparition.id] ?? apparition.name
  }

  nova(outburst: { id: string, name: string }): string {
    return this.names.novae[outburst.id] ?? outburst.name
  }

  satelliteClass(entry: { id: string, name: string }): string {
    return this.names.satelliteClasses[entry.id] ?? entry.name
  }

  shower(shower: { id: string, name: string }): string {
    return this.names.showers[shower.id] ?? shower.name
  }

  lightRig(rig: { id: string, name: string }): string {
    return this.names.lightRigs[rig.id] ?? rig.name
  }

  instrument(instrument: { id: string, name: string }): string {
    return this.names.instruments[instrument.id] ?? instrument.name
  }

  decorKind(kind: DecorKind): string {
    return this.names.decorKinds[kind]
  }

  /** The compass point `azimuthDeg` falls in — see Compass.point. */
  point(azimuthDeg: number): string {
    return Compass.point(azimuthDeg, this.loaded ? this.names.compassPoints : undefined)
  }

  /** The same with its preposition — see Compass.towards. */
  towards(azimuthDeg: number): string {
    return Compass.towards(azimuthDeg, this.loaded ? this.names : undefined)
  }
}

/**
 * The words of the label of a ghost of the lens pointed at (see SceneElement.ghostPick): what kind of ghost it is and, as {name}, what light
 * makes it — or `unnamed` for a light the scene cannot name — and with Alt why it is there ({cause}) and where, against its light ({where}).
 */
export interface GhostTooltipTexts {
  /** An image the glass reflects: "Ghost: {name}". */
  readonly ghost: string
  /** Light scattered round its light by what is on the glass: "Halo: {name}". */
  readonly halo: string
  /** A twin of its light from a pane of glass in front: "Double: {name}". */
  readonly double: string
  readonly unnamed: string
  /** "{name}. {cause}, {where}." */
  readonly detail: string
  readonly causes: Readonly<Record<GhostCause, string>>
  /** Across the centre of the picture from its light. */
  readonly opposite: string
  /** On the same side of the centre as its light, nearer to or further from it. */
  readonly sameSide: string
  /** Round its light, or just beside it. */
  readonly around: string
  /** A drop on the glass pointed at, by the glass it is on (see LensStateJson.glass; "lens" when there is none in front). */
  readonly drop: Readonly<Record<"lens" | "filter" | "window" | "windscreen", string>>
  /** What a drop does to what is seen through it: "{name}. …". */
  readonly dropDetail: string
}
