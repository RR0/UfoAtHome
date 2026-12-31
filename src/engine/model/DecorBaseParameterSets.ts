import type { NumberParameter, ParameterSet, ParameterSpec } from "../interpretation/Parameters.js"
import type { DecorKind } from "./Decor.js"
import { observerSidesFor } from "./Decor.js"
import type { DecorBaseContext } from "./DecorBase.js"
import { DecorParameterSets } from "./DecorParameterSets.js"
import type { SaidText } from "./SaidText.js"
import { Headlights } from "./Headlights.js"
import { DecorTraits } from "./DecorTraits.js"
import { Indicators } from "./Indicators.js"
import type { DecorBaseView } from "./DecorBase.js"
import type { IndicatorMode } from "./Indicators.js"
import type { HeadlightMode } from "./Headlights.js"

/**
 * The properties every decor object has, said as descriptions the editor draws (see ParameterSet): its name, where it
 * stands and which way it faces, its colour and its measures; and what it can be, at an instant: lit, carrying a rig
 * of lamps, with an observer sitting in it.
 *
 * Which of them mean anything for an object is what the object says (see DecorTraits): a colour paints only the
 * built-in shape, a lamp switch needs something to switch, a seat needs a room. The editor gives that as the context
 * (see DecorBaseContext) and the field is drawn or not.
 *
 * Kept in two sets because the model an object is drawn as is chosen between them, in a window of pictures that stays
 * the editor's own; and because the properties its kind has (floors, windows, a bridge's railing) come between the
 * two (see DecorParameterSets).
 */
export class DecorBaseParameterSets {

  private static number(key: string, label: SaidText, min: number, max: number, step: number, unit: string, options: Partial<NumberParameter> = {}): NumberParameter {
    return { type: "number", key, label, min, max, step, unit, required: true, ...options }
  }

  private static natural(axis: "widthM" | "lengthM" | "heightM"): NumberParameter["effective"] {
    return (_view, context) => (context as DecorBaseContext | undefined)?.natural?.[axis]
  }

  /** Whether the object is drawn as a shape of its own (see DecorTraits.hasShape): only such a one has a height and a model. */
  private static readonly shaped: NonNullable<ParameterSpec["visibleWhen"]> = (_view, context) => {
    const kind = (context as DecorBaseContext | undefined)?.kind
    return kind === undefined || DecorTraits.hasShape(kind)
  }

  /** Name, place, heading, colour, measures. */
  static readonly BASE: ParameterSet = {
    kind: "decor-base",
    title: "object",
    parameters: ([
      { type: "said", key: "title", required: true, label: "name" },
      {
        // Ticked or not as is assumed of such an object until its author says otherwise (see DecorInterest).
        type: "boolean", key: "ofInterest", label: "ofInterest", hint: "ofInterestHint",
        effective: (_view, context) => (context as DecorBaseContext | undefined)?.assumedOfInterest
      },
      // From the observer by default, or from another object, or as degrees: one field that says it any of these ways (see PositionInputElement).
      { type: "position", key: "eastM", secondKey: "northM", saidKey: "saidPosition", native: "local", step: 0.5, label: "position" },
      DecorBaseParameterSets.number("altitudeM", "altitude", -1000, 30000, 1, "m"),
      DecorBaseParameterSets.number("headingDeg", "heading", 0, 360, 1, "°"),
      {
        // Grey while the object states none, which is what "the kind's own colour" looks like in a control with no empty value of its own.
        type: "colour", key: "color", label: "colour", fallback: "#808080",
        visibleWhen: (_view, context) => (context as DecorBaseContext | undefined)?.traits.color === true
      },
      // Left EMPTY when the recording states no size, with the built-in shape's own measure as the placeholder: a real number typed
      // into a field nobody measured would be a measurement invented by the form, which is the one thing this project's data refuses
      // to hold (see DecorSize).
      DecorBaseParameterSets.number("sizeM.widthM", "width", 0.1, 1000, 0.1, "m", { required: false, effective: DecorBaseParameterSets.natural("widthM") }),
      // A road runs for kilometres; nothing else stands that long.
      DecorBaseParameterSets.number("sizeM.lengthM", "length", 0.1, 100_000, 0.1, "m", {
        required: false, effective: DecorBaseParameterSets.natural("lengthM"), visibleWhen: (_view, context) => (context as DecorBaseContext | undefined)?.bends !== true
      }),
      DecorBaseParameterSets.number("sizeM.heightM", "height", 0.1, 1000, 0.1, "m", { required: false, effective: DecorBaseParameterSets.natural("heightM"), visibleWhen: DecorBaseParameterSets.shaped }),
      {
        // The catalogue's models for the kind, drawn in a window of pictures (the editor turns the choice into one). The empty choice is the
        // kind's default model where it has one, and the built-in shape where it does not; a model at an address is no choice of the list.
        type: "choice", key: "model.id", label: "n3DModel", choices: [],
        empty: "noModelBuiltInShape",
        visibleWhen: DecorBaseParameterSets.shaped,
        optionsOf: (_view, context) => [...((context as DecorBaseContext | undefined)?.models ?? [])],
        effective: (_view, context) => (context as DecorBaseContext | undefined)?.defaultModelId
      }
    ] satisfies ParameterSpec[])
  }

  /** What each setting of a vehicle's lights is called, by the reader's language. */
  static readonly HEADLIGHT_LABELS: Readonly<Record<HeadlightMode, SaidText>> = {
    off: "off",
    position: "positionLights",
    dipped: "dippedBeam",
    main: "mainBeam",
    fog: "fogLamps"
  }

  /** What each setting of a vehicle's indicators is called, by the reader's language. */
  static readonly INDICATOR_LABELS: Readonly<Record<IndicatorMode, SaidText>> = {
    off: "off",
    left: "indicatorLeft",
    right: "indicatorRight",
    hazard: "hazardWarning"
  }

  /** Lit, lamps, and where the observer sits. */
  static readonly STATE: ParameterSet = {
    kind: "decor-state",
    title: "state",
    parameters: ([
      {
        // A vehicle's lights are a setting, not a switch (see HeadlightMode): the switch is for what has none, a street lamp.
        type: "boolean", key: "lit", required: true, label: "lit",
        visibleWhen: (_view, context) => (context as DecorBaseContext | undefined)?.traits.lit === true && (context as DecorBaseContext | undefined)?.traits.headlights !== true
      },
      {
        type: "choice", key: "headlights", required: true, label: "headlights",
        choices: [{ value: "auto", label: "headlightsAuto" }, ...Headlights.MODES.map(mode => ({ value: mode, label: DecorBaseParameterSets.HEADLIGHT_LABELS[mode] }))],
        visibleWhen: (_view, context) => (context as DecorBaseContext | undefined)?.traits.headlights === true
      },
      {
        // Where the driver sits: the dashboard's tell-tales are in front of them (see Indicators).
        type: "choice", key: "steering", required: true, label: "steering",
        choices: [{ value: "left", label: "steeringLeft" }, { value: "right", label: "steeringRight" }],
        visibleWhen: (_view, context) => (context as DecorBaseContext | undefined)?.traits.headlights === true
      },
      {
        type: "choice", key: "indicators", required: true, label: "indicators",
        choices: Indicators.MODES.map(mode => ({ value: mode, label: DecorBaseParameterSets.INDICATOR_LABELS[mode] })),
        visibleWhen: (_view, context) => (context as DecorBaseContext | undefined)?.traits.headlights === true
      },
      {
        // Started or stopped from the playhead on, once the vehicle is heard at all (see the engine's sound, DecorParameterSets).
        type: "choice", key: "engine", required: true, label: "engine",
        choices: [{ value: "running", label: "engineRunning" }, { value: "stopped", label: "engineStopped" }],
        visibleWhen: view => (view as unknown as DecorBaseView).engine !== ""
      },
      {
        // The rigs that make sense on this object's kind, plus none; the one its own lamps came from is selected.
        type: "choice", key: "lightRig", label: "lights", choices: [],
        empty: "noLights",
        optionsOf: (_view, context) => ((context as DecorBaseContext | undefined)?.lightRigs ?? []).map(rig => ({ value: rig.value, label: rig.label })),
        visibleWhen: (_view, context) => (context as DecorBaseContext | undefined)?.traits.lights === true
      },
      {
        type: "choice", key: "observerSide", label: "witnessLocation",
        choices: [], empty: "notPresent",
        optionsOf: (_view, context) => [...((context as DecorBaseContext | undefined)?.seats ?? [])],
        // A building's is the window the witness stands at, with the inside of the building (see DecorParameterSets.interior).
        visibleWhen: (_view, context) => (context as DecorBaseContext | undefined)?.traits.observerSide === true && (context as DecorBaseContext | undefined)?.kind !== "building"
      }
    ] satisfies ParameterSpec[])
  }

  /**
   * The seats an observer can have in this kind of object: a subset of where a window can be (see observerSidesFor — a
   * vehicle's occupant sits at one of its four doors, never "at the windshield").
   */
  static seatsFor(kind: DecorKind): Array<{ value: string, label: SaidText }> {
    return observerSidesFor(kind).map(side => ({ value: side, label: DecorParameterSets.sideLabel(side) }))
  }
}
