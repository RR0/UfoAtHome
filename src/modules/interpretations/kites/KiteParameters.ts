import { ParameterRegistry, Parameters } from "../../../engine/interpretation/Parameters.js"
import type { ParameterHolder, ParameterSet, ParameterSpec } from "../../../engine/interpretation/Parameters.js"
import { DroneParameters } from "../drones/DroneParameters.js"
import { KiteFlight } from "./KiteFlight.js"
import type { KiteFlightJson, KiteLanterns, KiteLeds, KiteWind } from "./KiteFlight.js"
import { KiteTypes } from "./KiteType.js"
import type { KiteType, KiteTypeId } from "./KiteType.js"

/** What the form of a kite needs of the editor: the shapes it may stand for. */
export interface KiteContext {
  shapes: { value: string, label: string }[]
}

/**
 * A kite's flight as its form edits it (see KiteEditor), where what the recording keeps in lists or in either of two forms is said in fields a
 * form can write: its type by name, and the figures of it the recording changes apart (`figures`); whether its LEDs are lit (`lit`); its
 * lanterns as a count, none being 0; the first wind aloft as `windAloft`.
 */
export interface KiteView extends Omit<KiteFlightJson, "kite" | "windsAloft" | "leds" | "lanterns" | "turbulence"> {
  kite: KiteTypeId
  figures?: Partial<Omit<KiteType, "id">>
  lit: boolean
  leds?: Partial<KiteLeds>
  lanterns?: Partial<KiteLanterns>
  windAloft?: Partial<KiteWind & { atM: number }>
  turbulence?: Partial<NonNullable<KiteFlightJson["turbulence"]>>
}

/**
 * What a kite's flight lets its author set (see KiteFlightJson): the kite and what of it differs from its type, where it is held and on how
 * much line, when it is let out and reeled in, the wind it flies in, its LEDs and the lanterns on its line. The kite kind's whole contribution
 * to the editor: the form is built from it (see ParameterForm). Where it flies is computed from it (see KiteFlight.trajectory), never offered.
 */
export class KiteParameters {
  private static readonly KITE = "kite"
  private static readonly HELD = "held"
  private static readonly AIR = "air"
  private static readonly LIGHTS = "lights"
  private static readonly FLIGHT = "flight"
  /** How bright a kite's LEDs are when it is lit and the recording says no more, candela (see KiteLeds: SUPPOSED). */
  static readonly LED_CANDELA = 20
  static readonly LED_COLOR = "#ffffff"
  static readonly GUST_S = 8

  /** The form's view of a flight (see KiteView). */
  static viewOf(flight: KiteFlightJson): KiteView {
    const { kite, windsAloft, ...rest } = structuredClone(flight)
    const view: KiteView = { ...rest, kite: typeof kite === "string" ? kite : kite.id, lit: flight.leds !== undefined }
    if (typeof kite === "object") {
      const { id: _id, ...figures } = kite
      if (Object.keys(figures).length > 0) view.figures = figures
    }
    if (windsAloft?.[0]) view.windAloft = { ...windsAloft[0] }
    return view
  }

  /**
   * The flight a view states, keeping what the form does not edit of `was`: the winds aloft past the first. LEDs put out are dropped; lit
   * again, they come back as bright and as coloured as they were. Lanterns down to none are dropped, their colours kept for as long as some are.
   */
  static fromView(view: KiteView, was: KiteFlightJson): KiteFlightJson {
    const { kite, figures, lit, leds, lanterns, windAloft, turbulence, ...rest } = structuredClone(view)
    const flight: KiteFlightJson = { ...rest, kite: figures && Object.keys(figures).length > 0 ? { ...figures, id: kite } : kite }
    if (lit) flight.leds = { candela: leds?.candela ?? was.leds?.candela ?? KiteParameters.LED_CANDELA, color: leds?.color ?? was.leds?.color ?? KiteParameters.LED_COLOR }
    if (lanterns?.count !== undefined && lanterns.count > 0) flight.lanterns = { ...lanterns, count: lanterns.count }
    const aloft = was.windsAloft?.slice(1) ?? []
    if (windAloft && Object.values(windAloft).some(value => value !== undefined)) {
      flight.windsAloft = [{ atM: windAloft.atM ?? 100, towardDeg: windAloft.towardDeg ?? 0, speedMS: windAloft.speedMS ?? 0 }, ...aloft]
    } else if (aloft.length > 0) flight.windsAloft = aloft
    if (turbulence && Object.values(turbulence).some(value => value !== undefined)) {
      const gust = KiteParameters.gustOf(flight.wind)
      flight.turbulence = { alongMS: turbulence.alongMS ?? gust, acrossMS: turbulence.acrossMS ?? gust, timescaleS: turbulence.timescaleS ?? KiteParameters.GUST_S }
    }
    if (flight.wind && flight.wind.towardDeg === undefined && flight.wind.speedMS === undefined) delete flight.wind
    else if (flight.wind) {
      flight.wind.towardDeg ??= 0
      flight.wind.speedMS ??= 0
    }
    if (flight.flown && flight.flown.fromT === undefined && flight.flown.untilT === undefined) delete flight.flown
    return flight
  }

  /** The gusts a wind has when the recording states none: a fifth of its speed (see KiteFlightJson.turbulence). */
  private static gustOf(wind: Partial<KiteWind> | undefined): number {
    return Math.round((wind?.speedMS ?? 0) / 5 * 10) / 10
  }

  private static typeOf(element: ParameterHolder): KiteType {
    const view = element as unknown as KiteView
    return KiteFlight.typeOf({ kite: view.figures ? { ...view.figures, id: view.kite } : view.kite })
  }

  private static lit(element: ParameterHolder): boolean {
    return Parameters.read(element, "lit") === true
  }

  private static hasLanterns(element: ParameterHolder): boolean {
    return Number(Parameters.read(element, "lanterns.count") ?? 0) > 0
  }

  /** An instant of the recording, optional: stored in milliseconds, typed in seconds. */
  private static instant(key: string, label: string, hint: string): ParameterSpec {
    return { type: "number", key, min: -36000, max: 36000, step: 1, unit: "s", scale: 0.001, label, hint, group: KiteParameters.HELD }
  }

  static readonly SET: ParameterSet = {
    kind: "kites",
    title: "kites",
    parameters: ([
      { type: "said", key: "title", label: "name", group: KiteParameters.KITE },
      {
        type: "choice", key: "kite", required: true, group: KiteParameters.KITE, label: "type",
        choices: KiteTypes.ALL.map(type => ({ value: type.id, label: DroneParameters.textKey(type.id) }))
      },
      { type: "colour", key: "color", group: KiteParameters.KITE, label: "sailColour", effective: element => KiteParameters.typeOf(element).color },
      {
        type: "colour", key: "tailColor", group: KiteParameters.KITE, label: "tailColour", effective: element => KiteParameters.typeOf(element).tailColor,
        visibleWhen: element => KiteParameters.typeOf(element).tailM !== undefined
      },
      {
        type: "number", key: "figures.areaM2", min: 0.01, max: 1000, step: 0.01, unit: "m²", group: KiteParameters.KITE,
        label: "sailArea", hint: "whatTheWindPushesOn", effective: element => KiteParameters.typeOf(element).areaM2
      },
      {
        type: "number", key: "figures.massKg", min: 0.001, max: 100, step: 0.001, unit: "kg", group: KiteParameters.KITE,
        label: "weight", hint: "withoutItsLine", effective: element => KiteParameters.typeOf(element).massKg
      },
      {
        type: "set", key: "explains", group: KiteParameters.KITE, label: "standForTheShapes",
        // A shape named that the recording no longer holds is still listed: dropping it silently would be an edit nobody made.
        options: (kite, context) => {
          const shapes = (context as KiteContext | undefined)?.shapes ?? []
          const named = ((kite as unknown as KiteView).explains ?? []).filter(id => !shapes.some(shape => shape.value === id))
          return [...shapes, ...named.map(value => ({ value, label: value }))]
        },
        empty: "noShape"
      },
      {
        type: "position", key: "site.eastM", secondKey: "site.northM", saidKey: "site.saidPosition", native: "local", step: 1, rangeM: 100000,
        group: KiteParameters.HELD, label: "heldFrom"
      },
      {
        type: "number", key: "site.altitudeM", min: -1000, max: 9000, step: 0.1, unit: "m", group: KiteParameters.HELD, effective: () => 0,
        label: "heightOfTheSite", hint: "aboveTheGroundOfThePlace"
      },
      {
        type: "number", key: "site.originElevationM", min: -500, max: 6000, step: 1, unit: "m", group: KiteParameters.HELD, effective: () => 0,
        label: "thePlaceAboveTheSea", hint: "whatSetsHowThinTheAir"
      },
      { type: "number", key: "lineM", min: 1, max: 5000, step: 1, unit: "m", group: KiteParameters.HELD, effective: () => KiteFlight.LINE_M, label: "line" },
      {
        type: "number", key: "lineMassKgM", min: 0, max: 0.1, step: 0.0001, unit: "kg/m", group: KiteParameters.HELD,
        effective: () => KiteFlight.LINE_MASS_KG_M, label: "lineWeight", hint: "aBraidedLineOrATwine"
      },
      KiteParameters.instant("flown.fromT", "letOutAt", "upFromTheStart"),
      KiteParameters.instant("flown.untilT", "reeledInFrom", "stillUpAtTheEnd"),
      {
        type: "number", key: "payOutMS", min: 0.1, max: 20, step: 0.1, unit: "m/s", group: KiteParameters.HELD, effective: () => KiteFlight.PAY_OUT_MS,
        label: "paidOutAt"
      },
      {
        type: "number", key: "reelInMS", min: 0.1, max: 20, step: 0.1, unit: "m/s", group: KiteParameters.HELD, effective: () => KiteFlight.REEL_IN_MS,
        label: "reeledInAt"
      },
      { type: "number", key: "wind.towardDeg", min: 0, max: 360, step: 1, unit: "°", group: KiteParameters.AIR, label: "windTowards", hint: "atTenMetres", effective: () => 0 },
      { type: "number", key: "wind.speedMS", min: 0, max: 50, step: 0.1, unit: "m/s", group: KiteParameters.AIR, label: "windSpeed", hint: "noKiteFliesInACalm", effective: () => 0 },
      { type: "number", key: "windAloft.atM", min: 10, max: 5000, step: 10, unit: "m", group: KiteParameters.AIR, label: "windAloftAt", hint: "aboveTheSite" },
      { type: "number", key: "windAloft.towardDeg", min: 0, max: 360, step: 1, unit: "°", group: KiteParameters.AIR, label: "windAloftTowards" },
      { type: "number", key: "windAloft.speedMS", min: 0, max: 100, step: 0.1, unit: "m/s", group: KiteParameters.AIR, label: "windAloftSpeed" },
      {
        type: "number", key: "airTemperatureC", min: -60, max: 50, step: 0.5, unit: "°C", group: KiteParameters.AIR, effective: () => 15,
        label: "airTemperature", hint: "atTheSite"
      },
      {
        type: "number", key: "turbulence.alongMS", min: 0, max: 20, step: 0.1, unit: "m/s", group: KiteParameters.AIR, label: "gustsAlong",
        hint: "aFifthOfTheWind", effective: element => KiteParameters.gustOf((element as unknown as KiteView).wind)
      },
      {
        type: "number", key: "turbulence.acrossMS", min: 0, max: 20, step: 0.1, unit: "m/s", group: KiteParameters.AIR, label: "gustsAcross",
        hint: "whatMakesItWeave", effective: element => KiteParameters.gustOf((element as unknown as KiteView).wind)
      },
      {
        type: "number", key: "turbulence.timescaleS", min: 0.5, max: 120, step: 0.5, unit: "s", group: KiteParameters.AIR, label: "gustLasts",
        effective: () => KiteParameters.GUST_S
      },
      { type: "boolean", key: "lit", group: KiteParameters.LIGHTS, label: "ledsLit", hint: "alongItsSparsAndEdges" },
      {
        type: "number", key: "leds.candela", min: 0.01, max: 10000, step: 0.01, unit: "cd", group: KiteParameters.LIGHTS, label: "ledsBrightness",
        hint: "seenFaceOn", effective: () => KiteParameters.LED_CANDELA, visibleWhen: KiteParameters.lit
      },
      {
        type: "colour", key: "leds.color", group: KiteParameters.LIGHTS, label: "ledsColour", effective: () => KiteParameters.LED_COLOR,
        visibleWhen: KiteParameters.lit
      },
      {
        type: "number", key: "lanterns.count", min: 0, max: 50, step: 1, group: KiteParameters.LIGHTS, effective: () => 0,
        label: "lanternsOnTheLine", hint: "paperLanternsCandleInEach"
      },
      {
        type: "number", key: "lanterns.fromKiteM", min: 0, max: 1000, step: 0.5, unit: "m", group: KiteParameters.LIGHTS, effective: () => 5,
        label: "firstLanternBelow", visibleWhen: KiteParameters.hasLanterns
      },
      {
        type: "number", key: "lanterns.spacingM", min: 0.5, max: 1000, step: 0.5, unit: "m", group: KiteParameters.LIGHTS, effective: () => 5,
        label: "lanternsEvery", visibleWhen: KiteParameters.hasLanterns
      },
      {
        type: "number", key: "lanterns.candela", min: 0.01, max: 100, step: 0.01, unit: "cd", group: KiteParameters.LIGHTS,
        effective: () => KiteFlight.LANTERN_CD, label: "lanternBrightness", visibleWhen: KiteParameters.hasLanterns
      },
      {
        type: "number", key: "lanterns.massKg", min: 0.001, max: 10, step: 0.001, unit: "kg", group: KiteParameters.LIGHTS,
        effective: () => KiteFlight.LANTERN_KG, label: "lanternWeight", hint: "pullsTheLineDown", visibleWhen: KiteParameters.hasLanterns
      },
      {
        type: "number", key: "seed", min: 0, max: 4294967295, step: 1, group: KiteParameters.FLIGHT,
        effective: element => KiteFlight.seedOf(element as unknown as KiteView),
        label: "draw", hint: "whatTheGustsStartFrom"
      },
      {
        type: "number", key: "durationS", min: 1, max: 86400, step: 1, unit: "s", group: KiteParameters.FLIGHT,
        effective: () => KiteFlight.DURATION_S, label: "computedFor", hint: "fromWhenItIsLetOut"
      }
    ] satisfies ParameterSpec[])
  }

  /** Makes the kite kind known to the editor. */
  static publish(): void {
    ParameterRegistry.publish(KiteParameters.SET)
  }
}
