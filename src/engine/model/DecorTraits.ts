import type { DecorKind, DecorObject } from "./Decor.js"
import { canHoldObserver, decorModelOf, hasWindows } from "./Decor.js"
import type { ParameterSpec } from "../interpretation/Parameters.js"
import { LightRigs } from "./LightRig.js"
import type { LightRig } from "./LightRig.js"
import type { AircraftKind } from "../traffic/AircraftModels.js"

/**
 * What can be set on a decor object, as the object itself says it: the one answer to "which of the
 * editor's fields mean anything for this?", asked by the form instead of each field guessing from the
 * kind. A field that changes nothing on screen is not offered.
 */
export interface DecorParameters {
  /** A colour, which paints the built-in shape only: a model keeps the materials of its file. */
  color: boolean
  /** The single lit/unlit switch (a lamp head, a car's headlights). */
  lit: boolean
  /** The setting of a vehicle's lights (see HeadlightMode): a beam lights the ground whatever the vehicle is drawn as. */
  headlights: boolean
  /** A rig of individual lamps, which are laid on the object wherever it is drawn as. */
  lights: boolean
  /** Windows with their own opacity, of the built-in shape. */
  windows: boolean
  /** A floor count and the floor the observer stands on, of the built-in building. */
  floors: boolean
  /** The observer may be placed inside it. */
  observerSide: boolean
}

/**
 * What a catalogue model publishes about itself, over the defaults of its kind (see DecorTraits.of):
 * a model that carries its own emissive lamp head says `lit`, one built to be repainted says
 * `color`, one whose lamps must not be laid over it says `lights: false`. Stated in the catalogue,
 * beside the model's size and credit, so that a new model brings its own answer.
 */
export type ModelParameters = Partial<Pick<DecorParameters, "color" | "lit" | "lights">> & {
  /**
   * Settings of its own, which no kind knows: a model that opens its doors says how far, one with a
   * variable height of mast says its limits. Drawn by the editor like those of a kind (see
   * DecorParameterSets), and written onto the object at their `key`.
   */
  parameters?: ReadonlyArray<ParameterSpec>
  /**
   * The ready-made sets of lamps (see LightRigs) that suit what the model depicts, by id. A kind says only "aircraft" or "vehicle":
   * an airliner's lights are not a helicopter's, nor a saloon's an ambulance's, and only the model knows which it is. Absent means every
   * set of the kind, which is right for a model whose file says nothing (one at an address).
   */
  lightRigs?: ReadonlyArray<string>
  /**
   * The noise the machine makes in flight, when it is not an airliner's (see DecorObject.aircraftSound): "silent" for a stand-in for something
   * whose noise nobody reported. Only the model knows what it depicts.
   */
  sound?: AircraftKind | "silent"
  /**
   * How each of those settings reaches the model, by key (see ModelBinding): a colour tints some of its materials, a switch
   * shows or hides some of its parts. A colour for the whole of a model makes no sense — it carries its own, which is why
   * the plain colour is offered for the built-in shapes only — but the part of it that is a costume, or the leaves of a
   * tree, can take one; and the file says what its parts are called, which is what this is for.
   */
  bindings?: Record<string, ModelBinding>
}

/**
 * Where a published setting goes in the model's file: the parts of it, found by the names the file gives them (regular
 * expressions).
 *
 * - `materials`: a colour setting. The materials whose names match are tinted, on copies of them.
 * - `nodes`: a switch setting. The nodes whose names match are hidden when the switch equals `hideWhen` (true when
 *   absent), and shown otherwise — an aircraft's landing gear, retracted.
 */
export type ModelBinding =
  | { materials: string[] }
  | { nodes: string[], hideWhen?: boolean }

export class DecorTraits {
  /**
   * The parameters of a decor object, from what it is (its kind), what it is drawn as (the built-in
   * shape, or a model, which the observer being inside it turns back into the shape: see
   * DecorSystem.usesModel) and what that model publishes.
   */
  static of(object: Pick<DecorObject, "kind" | "model" | "observerSide">, published?: ModelParameters): DecorParameters {
    const model = DecorTraits.drawnAsModel(object)
    return {
      color: published?.color ?? (!model && DecorTraits.hasShape(object.kind)),
      lit: published?.lit ?? DecorTraits.litByDefault(object.kind, model),
      headlights: object.kind === "vehicle",
      lights: (published?.lights ?? true) && DecorTraits.rigsFor(object.kind, published).length > 0,
      windows: !model && hasWindows(object.kind),
      floors: !model && object.kind === "building",
      observerSide: canHoldObserver(object.kind)
    }
  }

  /** The sets of lamps that suit an object of this kind drawn as this model. */
  static rigsFor(kind: DecorKind, published?: ModelParameters): LightRig[] {
    return LightRigs.forKind(kind).filter(rig => published?.lightRigs === undefined || published.lightRigs.includes(rig.id))
  }

  /**
   * Whether a kind is drawn as a shape of its own, which a colour paints and a model can stand for: not a road, laid on the ground with the
   * others (see DecorRoads), nor a summit, which is the relief's.
   */
  static hasShape(kind: DecorKind): boolean {
    return kind !== "road" && kind !== "peak"
  }

  /** Whether the object is drawn as a loaded model rather than as its built-in shape. */
  static drawnAsModel(object: Pick<DecorObject, "kind" | "model" | "observerSide">): boolean {
    return decorModelOf(object) !== undefined && !(object.observerSide !== undefined && canHoldObserver(object.kind))
  }

  /** A street lamp's or a room lamp's real light switches with the object whatever it is drawn as; a car's headlights
   * are parts of the built-in shape. Nothing else has anything to switch. */
  private static litByDefault(kind: DecorKind, model: boolean): boolean {
    return kind === "streetlight" || kind === "lamp" || (kind === "vehicle" && !model)
  }
}
