import { Parameters } from "../interpretation/Parameters.js"
import type { ChoiceParameter, NumberParameter, ParameterHolder, ParameterNote, ParameterSet, ParameterSpec } from "../interpretation/Parameters.js"
import type { DecorObject, DecorSide } from "./Decor.js"
import { decorSidesFor, DEFAULT_BUILDING_FLOORS, FIXED_WINDOW_MIN_OPACITY_PERCENT, isWindowOpenable } from "./Decor.js"
import { FacadeLayout } from "./FacadeLayout.js"
import { DecorTraits } from "./DecorTraits.js"
import type { ModelParameters } from "./DecorTraits.js"
import type { SaidText } from "./SaidText.js"

/** What the editor knows of the building on show that its fields need: the facade it is drawn with, and whether its windows can be stated one by one. */
export interface DecorParameterContext {
  facade?: FacadeLayout
  windows?: boolean
  /** Whether one of the building's windows is picked (clicked in the scene): its fields are shown only then. */
  windowPicked?: boolean
}

/**
 * What a decor object lets an author set beyond where it stands and how big it is, said as a
 * description the editor draws generically (see ParameterSet): a building's floors and windows, a
 * car's windows, a bridge's deck and railing, an overhead line's poles.
 *
 * What applies to an object is what it is: its kind, and what it is drawn as (a model keeps the
 * materials, floors and windows of its file, so the shape's own do not apply: see DecorTraits). A
 * catalogue model can add parameters of its own (see ModelParameters.parameters), which is how an
 * asset brings a setting the editor has never heard of.
 *
 * Each key is a path into the object, so a value is written where the renderer reads it
 * (`windows.front`, `bridge.railing.heightM`). A field left empty states nothing, and the renderer's
 * own default stands: the form shows it greyed.
 */
export class DecorParameterSets {

  /** What a side of an object is called, relative to its heading — used by windows and by the seat of an observer alike. */
  static sideLabel(side: DecorSide): SaidText {
    return DecorParameterSets.SIDE_LABELS[side]
  }

  private static readonly SIDE_LABELS: Record<DecorSide, string> = {
    front: "front",
    behind: "behind",
    left: "left",
    right: "right",
    "front-left": "frontLeft",
    "front-right": "frontRight",
    "behind-left": "behindLeft",
    "behind-right": "behindRight"
  }

  private static readonly WINDOWS = "windows"
  private static readonly INTERIOR = "interior"
  private static readonly BUILDING = "building"
  private static readonly BRIDGE = "bridge"
  private static readonly RAILING = "railing"
  private static readonly WIRE = "overheadLine"

  /** Two keys as one text ("windows" and "front" are "Windows Front", "Fenêtres Avant": see ParameterTexts.resolve). */
  private static together(first: string, second: string): string {
    return `${first} ${second}`
  }

  /** The parameters of this decor object, or none: the kinds the editor needs nothing more for. */
  static of(object: Pick<DecorObject, "kind" | "model" | "observerSide">, published?: ModelParameters): ParameterSet | undefined {
    const parameters: ParameterSpec[] = []
    const model = DecorTraits.drawnAsModel(object)
    if (!model && object.kind === "building") parameters.push(...DecorParameterSets.floors(), ...DecorParameterSets.walls(), ...DecorParameterSets.roof(), ...DecorParameterSets.interior())
    if (!model && object.kind === "vehicle") parameters.push(...DecorParameterSets.windows(object.kind))
    if (object.kind === "vehicle") parameters.push(...DecorParameterSets.engine())
    if (object.kind === "observer") parameters.push(...DecorParameterSets.observerRecording())
    if (object.kind === "aircraft") parameters.push(...DecorParameterSets.aircraftSound(published))
    if (object.kind === "bridge") parameters.push(...DecorParameterSets.bridge())
    if (object.kind === "wire") parameters.push(...DecorParameterSets.wire())
    // What the model publishes is written under `modelParameters`, so that no key of its can be taken for one of the object's own.
    if (published?.parameters) parameters.push(...published.parameters.map(spec => ({ ...spec, key: `modelParameters.${spec.key}` })))
    if (parameters.length === 0) return undefined
    const notes = !model && object.kind === "building" ? [DecorParameterSets.noWindowPicked()] : undefined
    return { kind: `decor-${object.kind}`, title: "properties", parameters, ...(notes ? { notes } : {}) }
  }

  /** What a building's Window part says until one of its windows is clicked in the scene: none is picked by itself. */
  private static noWindowPicked(): ParameterNote {
    return {
      group: DecorParameterSets.INTERIOR, subgroup: "window", text: "noWindowPicked",
      visibleWhen: (_element, context) => {
        const known = context as DecorParameterContext | undefined
        return known?.windows === true && known.windowPicked !== true
      }
    }
  }

  /** The floors of a building. */
  private static floors(): NumberParameter[] {
    return [{
      type: "number", key: "floors", min: 0, max: 20, step: 1, effective: () => DEFAULT_BUILDING_FLOORS,
      label: "floors",
      hint: "upperStoriesAboveTheGround",
      group: DecorParameterSets.BUILDING
    }]
  }

  /** What a face of a building is called: its sides' names (see sideLabel). */
  private static readonly FACE_CHOICES = FacadeLayout.FACES.map(face => ({ value: face, label: DecorParameterSets.SIDE_LABELS[face] as SaidText }))

  /** The facade the editor shows the building with, when it is drawn from one (see DecorParameterContext). */
  private static layoutOf(context: unknown): FacadeLayout | undefined {
    return (context as DecorParameterContext | undefined)?.facade
  }

  /** The floors of a facade, from 0, or of the box's floors where it has none. */
  private static floorBounds(element: ParameterHolder, context: unknown): { max: number } {
    const layout = DecorParameterSets.layoutOf(context)
    return { max: layout ? layout.levels - 1 : (Parameters.read(element, "floors") as number | undefined) ?? DEFAULT_BUILDING_FLOORS }
  }

  /** The bays of a face, from 1. */
  private static bayBounds(face: unknown, context: unknown): { max: number } {
    const layout = DecorParameterSets.layoutOf(context)
    const known = FacadeLayout.FACES.find(candidate => candidate === face)
    return { max: layout && known ? layout.faces[known].bays : 20 }
  }

  /**
   * The inside of a building: where the witness stands (at which window, on which face, floor and bay, looking which way), and the windows of
   * the facade one at a time (see DecorFacade.windows), the one shown named by its face, floor and bay (picked in the scene, or typed). The
   * editor's view of the building carries the one shown as `window` (see FacadeWindowView).
   */
  private static interior(): ParameterSpec[] {
    const group: SaidText = DecorParameterSets.INTERIOR
    const inside = (element: ParameterHolder) => Parameters.read(element, "observerSide") !== undefined
    const settable = (_element: ParameterHolder, context?: unknown) => {
      const known = context as DecorParameterContext | undefined
      return known?.windows === true && known.windowPicked === true
    }
    const lampOn = (element: ParameterHolder, context?: unknown) => settable(element, context) && Parameters.read(element, "window.lamp") !== "off"
    return [
      {
        type: "choice", key: "observerSide", group, label: "witnessAtAWindowOn", empty: "notPresent",
        hint: "theFaceOfTheWindowThe",
        choices: DecorParameterSets.FACE_CHOICES
      },
      {
        type: "number", key: "occupiedFloor", min: 0, max: 200, step: 1, effective: () => 0, group,
        bounds: DecorParameterSets.floorBounds,
        label: "occupiedFloor",
        hint: "theFloorTheWitnessIs",
        visibleWhen: inside
      },
      {
        type: "number", key: "observerBay", min: 1, max: 200, step: 1, group,
        effective: (element, context) => {
          const layout = DecorParameterSets.layoutOf(context)
          const face = FacadeLayout.FACES.find(candidate => candidate === Parameters.read(element, "observerSide"))
          return layout && face ? layout.middleBay(face) : undefined
        },
        bounds: (element, context) => ({ min: 1, ...DecorParameterSets.bayBounds(Parameters.read(element, "observerSide"), context) }),
        label: "bay",
        hint: "theBayCountedFromThe",
        visibleWhen: (element, context) => inside(element) && DecorParameterSets.layoutOf(context) !== undefined
      },
      {
        type: "choice", key: "observerFacing", group, label: "looksToward", empty: "throughThatWindow",
        choices: DecorParameterSets.FACE_CHOICES,
        visibleWhen: inside
      },
      {
        type: "choice", key: "window.face", group, subgroup: "window", required: true, label: "windowOn",
        hint: "theWindowShownPickIt",
        choices: DecorParameterSets.FACE_CHOICES,
        visibleWhen: settable
      },
      {
        type: "number", key: "window.floor", min: 0, max: 200, step: 1, required: true, group, subgroup: "window",
        bounds: DecorParameterSets.floorBounds,
        label: "windowFloor",
        visibleWhen: settable
      },
      {
        type: "number", key: "window.bay", min: 1, max: 200, step: 1, required: true, group, subgroup: "window",
        bounds: (element, context) => ({ min: 1, ...DecorParameterSets.bayBounds(Parameters.read(element, "window.face"), context) }),
        label: "windowBay",
        visibleWhen: settable
      },
      { type: "boolean", key: "window.open", group, subgroup: "window", label: "open", visibleWhen: settable },
      {
        type: "choice", key: "window.shutters", group, subgroup: "window", label: "shutters", empty: "shuttersOpen",
        hint: "closedShuttersHideThe",
        choices: [{ value: "closed", label: "shuttersClosed" }],
        visibleWhen: settable
      },
      {
        type: "choice", key: "window.curtains", group, subgroup: "window", label: "curtains", empty: "curtainsAssumed",
        hint: "aSheerOneLetsThe",
        choices: [
          { value: "none", label: "noCurtains" },
          { value: "sheer", label: "sheer" },
          { value: "opaque", label: "opaque" }
        ],
        visibleWhen: settable
      },
      {
        type: "choice", key: "window.lamp", group, subgroup: "window", label: "lamp", empty: "byTheHour",
        hint: "whetherALampIsOn",
        choices: [
          { value: "on", label: "on" },
          { value: "off", label: "off" }
        ],
        visibleWhen: settable
      },
      {
        type: "choice", key: "window.light.level", group, subgroup: "window", label: "brightness", empty: "varied",
        choices: [
          { value: "dim", label: "dim" },
          { value: "normal", label: "normal" },
          { value: "bright", label: "bright" }
        ],
        visibleWhen: lampOn
      },
      {
        type: "choice", key: "window.light.tint", group, subgroup: "window", label: "lightColour", empty: "varied",
        hint: "aBulbSWarmLight",
        choices: [
          { value: "warm", label: "warm" },
          { value: "cold", label: "cold" }
        ],
        visibleWhen: lampOn
      }
    ]
  }

  /** The walls of a building: their colour, and the kind of facade they are. Drawn only where all three sizes are stated (see DecorFacade). */
  private static walls(): ParameterSpec[] {
    const group: SaidText = "walls"
    return [
      {
        type: "colour", key: "facade.color", group, fallback: "#d3cab8",
        label: "wallColour",
        hint: "theColourOfTheWalls"
      },
      {
        type: "choice", key: "facade.openings", group,
        label: "facade",
        empty: "aHouseS",
        hint: "aHouseSAWindowEvery",
        choices: [
          { value: "tall", label: "oldBuilding" },
          { value: "lancet", label: "church" },
          { value: "plain", label: "bareWall" },
          { value: "none", label: "noFacade" }
        ]
      }
    ]
  }

  /** The roof of a building: its shape, how far it rises, which way its ridge runs, its colour. */
  private static roof(): ParameterSpec[] {
    const group: SaidText = "roof"
    const pitched = (element: ParameterHolder): boolean => ["gable", "hip", "dome"].includes(String(Parameters.read(element, "roof.shape")))
    return [
      {
        type: "choice", key: "roof.shape", group,
        label: "roof",
        empty: "flat",
        hint: "flatTheBoxTwoSlopes",
        choices: [
          { value: "flat", label: "flat" },
          { value: "gable", label: "twoSlopes" },
          { value: "hip", label: "fourSlopes" },
          { value: "dome", label: "dome" }
        ]
      },
      {
        type: "number", key: "roof.riseM", min: 0, max: 15, step: 0.1, unit: "m", group, effective: () => 3,
        label: "rise",
        hint: "howFarTheRidgeStands",
        visibleWhen: pitched
      },
      {
        type: "choice", key: "roof.ridge", group, required: false,
        label: "ridgeAlong",
        empty: "theWidth",
        choices: [
          { value: "width", label: "theWidth" },
          { value: "depth", label: "theDepth" }
        ],
        visibleWhen: element => Parameters.read(element, "roof.shape") === "gable"
      },
      {
        type: "colour", key: "roof.color", group, fallback: "#7a5a4a",
        label: "roofColour"
      }
    ]
  }

  /** The opacity of a vehicle's window on each side, 0 (open) to 100 (shut), empty for no window there. A fixed pane never opens. */
  private static windows(kind: DecorObject["kind"]): NumberParameter[] {
    return decorSidesFor(kind).map((side): NumberParameter => ({
      type: "number", key: `windows.${side}`, step: 5, unit: "%",
      min: isWindowOpenable(kind, side) ? 0 : FIXED_WINDOW_MIN_OPACITY_PERCENT, max: 100,
      label: DecorParameterSets.SIDE_LABELS[side],
      summary: DecorParameterSets.together(DecorParameterSets.WINDOWS, DecorParameterSets.SIDE_LABELS[side]),
      hint: "opacityOfTheWindowOn",
      group: DecorParameterSets.WINDOWS
    }))
  }

  /**
   * Whether a decor vehicle is heard running, and what it sounds like (see DecorEngine): no engine is a parked car, silent. Choosing
   * a sound states one, and emptying the choice takes the engine away with its noise.
   */
  private static engine(): ParameterSpec[] {
    const group: SaidText = "engineSound"
    return [
      {
        type: "choice", key: "engine.kind", group,
        label: "engine",
        hint: "whetherTheVehicleIsHeard",
        empty: "silentParked",
        choices: [
          { value: "car", label: "car" },
          { value: "van", label: "van" },
          { value: "truck", label: "truck" },
          { value: "motorcycle", label: "motorcycle" },
          { value: "generic", label: "unknown" }
        ]
      },
      {
        type: "number", key: "engine.noise", min: 0.1, max: 3, step: 0.1, group, effective: () => 1,
        label: "loudness",
        hint: "againstAnOrdinaryOneOf",
        visibleWhen: element => Parameters.read(element, "engine.kind") !== undefined || (element as { engine?: unknown }).engine !== undefined
      }
    ]
  }

  /** Where another observer's own account is, for the scene's menu to open it (see DecorObject.sightingUrl). */
  private static observerRecording(): ParameterSpec[] {
    return [{
      type: "text", key: "sightingUrl", placeholder: "https://…/sighting.json",
      label: "theirOwnRecordingURL"
    }]
  }

  /**
   * What an aircraft in flight sounds like (see DecorObject.aircraftSound). It is heard like the traffic of a record, from its distance, late by
   * the time sound takes, and shifted as it comes and goes: the choice is the sort of noise it makes at the source.
   */
  private static aircraftSound(published?: ModelParameters): ParameterSpec[] {
    const modelSays = published?.sound
    return [{
      type: "choice", key: "aircraftSound",
      group: "sound",
      label: "noiseInFlight",
      hint: "whatItSoundsLikeWhile",
      empty: modelSays === "silent"
        ? "silentAsTheModel"
        : "asTheModel",
      choices: [
        { value: "airliner-narrow", label: "aircraftNarrowBodyAirliner" },
        { value: "airliner-wide", label: "aircraftWideBodyAirliner" },
        { value: "airliner-supersonic", label: "aircraftSupersonicAirliner" },
        { value: "regional-jet", label: "aircraftRegionalJet" },
        { value: "regional-turboprop", label: "aircraftTurboprop" },
        { value: "business-jet", label: "aircraftBusinessJet" },
        { value: "light-piston", label: "aircraftLightPistonAircraft" },
        { value: "piston-heavy", label: "aircraftHeavyPistonAircraft" },
        { value: "helicopter-light", label: "aircraftLightHelicopter" },
        { value: "helicopter-medium", label: "aircraftMediumHelicopter" },
        { value: "helicopter-heavy", label: "aircraftHeavyHelicopter" },
        { value: "military-jet", label: "aircraftMilitaryJet" },
        { value: "ultralight", label: "aircraftUltralight" },
        { value: "unmanned", label: "aircraftDrone" },
        { value: "glider", label: "aircraftGlider" },
        { value: "silent", label: "aircraftSilent" }
      ]
    }]
  }

  /** How a bridge is built: the defaults are those of an ordinary French overpass (see BridgeStructure). */
  private static bridge(): ParameterSpec[] {
    const field = (key: string, label: SaidText, min: number, max: number, step: number, unit: string, effective: number | undefined,
      group: SaidText, hint?: SaidText): NumberParameter => ({ type: "number", key, label, min, max, step, unit, group, hint, effective: effective === undefined ? undefined : () => effective })
    return [
      field("bridge.spanM", "span", 0.1, 5000, 0.1, "m", undefined, DecorParameterSets.BRIDGE,
        "metresOfOpenSpanUnder"),
      field("bridge.deckThicknessM", "deckThickness", 0.1, 20, 0.1, "m", 1.2, DecorParameterSets.BRIDGE),
      field("bridge.railing.heightM", "height", 0.1, 5, 0.05, "m", 1.05, DecorParameterSets.RAILING),
      field("bridge.railing.postSpacingM", "postSpacing", 0.2, 20, 0.1, "m", 1.5, DecorParameterSets.RAILING),
      field("bridge.railing.rails", "rails", 0, 8, 1, "", 2, DecorParameterSets.RAILING)
    ]
  }

  /** How an overhead line is built: the strands are a table, stated in the file; the rest is set here. */
  private static wire(): ParameterSpec[] {
    const poles: ChoiceParameter = {
      type: "choice", key: "wire.poles", group: DecorParameterSets.WIRE,
      label: "poles",
      hint: "whichEndsStandOnA",
      choices: [
        { value: "both", label: "both" },
        { value: "start", label: "start" },
        { value: "end", label: "end" },
        { value: "none", label: "noPoles" }
      ],
      effective: () => "both"
    }
    return [
      poles,
      {
        type: "number", key: "wire.diameterM", min: 0.001, max: 0.2, step: 0.001, unit: "m", effective: () => 0.008, group: DecorParameterSets.WIRE,
        label: "strandThickness"
      },
      {
        type: "number", key: "wire.poleHeightM", min: 0.5, max: 100, step: 0.1, unit: "m", group: DecorParameterSets.WIRE,
        label: "poleHeight",
        hint: "emptyHalfAMetreOver"
      }
    ]
  }
}
