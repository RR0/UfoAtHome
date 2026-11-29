/** The units a quantity of the interface can be shown in (see QuantityInputElement, QuantityElement). */
export type UnitSymbol = "m" | "km" | "ft" | "mi" | "m/s" | "km/h" | "mph" | "kt" | "km/s" | "mi/s" | "K" | "°C" | "°F"

/** What a unit measures: units of one dimension convert into each other, and are shown alike once one of them is chosen. */
export type UnitDimension = "length" | "speed" | "temperature"

/** Which way of measuring a unit belongs to, for a field that cannot show the very unit chosen elsewhere (a field in metres, feet chosen in miles). */
export type UnitSystem = "metric" | "imperial" | "nautical"

interface UnitDefinition {
  dimension: UnitDimension
  system: UnitSystem
  /** How many of the dimension's base unit (m, m/s, K) one of it is. */
  factor: number
  /** What is added, in the base unit, once multiplied: a temperature's zero, for a temperature that is not a difference of two. */
  offset?: number
}

/**
 * The units a quantity is shown in, and how one converts into another.
 *
 * A value is always kept in the unit its format states it in (metres, metres a second, kelvins): this is only how it is SHOWN, and what it
 * is typed in. Each unit a field is in has a cycle of units it can be shown in instead, from the one it is stored in; a field may give
 * its own (`units`), a long distance being better said in kilometres or miles than in metres or feet.
 */
export class Units {
  private static readonly DEFINITIONS: Readonly<Record<UnitSymbol, UnitDefinition>> = {
    "m": { dimension: "length", system: "metric", factor: 1 },
    "km": { dimension: "length", system: "metric", factor: 1000 },
    "ft": { dimension: "length", system: "imperial", factor: 0.3048 },
    "mi": { dimension: "length", system: "imperial", factor: 1609.344 },
    "m/s": { dimension: "speed", system: "metric", factor: 1 },
    "km/h": { dimension: "speed", system: "metric", factor: 1 / 3.6 },
    "mph": { dimension: "speed", system: "imperial", factor: 0.44704 },
    "kt": { dimension: "speed", system: "nautical", factor: 1852 / 3600 },
    "km/s": { dimension: "speed", system: "metric", factor: 1000 },
    "mi/s": { dimension: "speed", system: "imperial", factor: 1609.344 },
    "K": { dimension: "temperature", system: "metric", factor: 1 },
    "°C": { dimension: "temperature", system: "metric", factor: 1, offset: 273.15 },
    "°F": { dimension: "temperature", system: "imperial", factor: 5 / 9, offset: 273.15 - 32 * 5 / 9 }
  }

  /** The units a value stored in a unit is shown in by default, the stored one first. */
  private static readonly CYCLES: Readonly<Record<UnitSymbol, readonly UnitSymbol[]>> = {
    "m": ["m", "ft"],
    "km": ["km", "mi"],
    "ft": ["ft", "m"],
    "mi": ["mi", "km"],
    "m/s": ["m/s", "km/h", "mph", "kt"],
    "km/h": ["km/h", "mph", "kt", "m/s"],
    "mph": ["mph", "km/h", "kt"],
    "kt": ["kt", "km/h", "mph"],
    "km/s": ["km/s", "mi/s"],
    "mi/s": ["mi/s", "km/s"],
    "K": ["K", "°C", "°F"],
    "°C": ["°C", "°F"],
    "°F": ["°F", "°C"]
  }

  /** Whether a unit is one this knows how to convert. */
  static known(unit: string): unit is UnitSymbol {
    return Object.prototype.hasOwnProperty.call(Units.DEFINITIONS, unit)
  }

  static dimensionOf(unit: UnitSymbol): UnitDimension {
    return Units.DEFINITIONS[unit].dimension
  }

  static systemOf(unit: UnitSymbol): UnitSystem {
    return Units.DEFINITIONS[unit].system
  }

  /**
   * The units a value stored in `stored` is shown in: `listed` (a field's own, space-separated) when it gives some of the same dimension,
   * the stored one's cycle otherwise. The stored unit always comes first.
   */
  static cycleOf(stored: UnitSymbol, listed?: string | null, difference = false): readonly UnitSymbol[] {
    const own = (listed ?? "").split(/\s+/).filter((unit): unit is UnitSymbol => Units.known(unit) && Units.dimensionOf(unit) === Units.dimensionOf(stored))
    const cycle = own.length === 0 ? Units.CYCLES[stored] : [stored, ...own.filter(unit => unit !== stored)]
    if (!difference) return cycle
    // A difference of temperatures is the same in kelvins as in degrees Celsius: one of the two only.
    return cycle.filter((unit, index) => cycle.findIndex(other => Units.DEFINITIONS[other].factor === Units.DEFINITIONS[unit].factor) === index)
  }

  /**
   * `value`, in `from`, in `to`. A difference of two temperatures (`difference`) has no zero to shift: 10 K of span is 18 °F of it, not
   * -441.67 °F.
   */
  static convert(value: number, from: UnitSymbol, to: UnitSymbol, difference = false): number {
    if (from === to) return value
    const source = Units.DEFINITIONS[from]
    const target = Units.DEFINITIONS[to]
    const base = value * source.factor + (difference ? 0 : source.offset ?? 0)
    return (base - (difference ? 0 : target.offset ?? 0)) / target.factor
  }

  /** A value as converted, without the noise of the conversion's arithmetic (10 ft is 3.048 m, not 3.0480000000000005). */
  static clean(value: number): number {
    return Number(value.toPrecision(12))
  }

  /**
   * A step in `to` for a step in `from`: as far as the converted step, down to its power of ten, so that an arrow moves a field in feet by
   * one foot rather than by 3.28084 of them.
   */
  static stepIn(step: number, from: UnitSymbol, to: UnitSymbol): number {
    if (from === to) return step
    const converted = Math.abs(Units.convert(step, from, to, true))
    if (!(converted > 0) || !Number.isFinite(converted)) return step
    return Units.clean(10 ** Math.floor(Math.log10(converted)))
  }

  /**
   * How many decimals a field with this step holds, as NumberFields holds it: none for a whole step, its own but never under two
   * otherwise, never over six.
   */
  static decimalsOf(step: string): number {
    if (step === "" || step === "any") return 2
    if (!step.includes(".") && !step.includes("e-")) return 0
    const point = step.indexOf(".")
    const exponent = /e-(\d+)$/.exec(step)
    const decimals = exponent ? Number(exponent[1]) : point < 0 ? 0 : step.length - point - 1
    return Math.min(6, Math.max(2, decimals))
  }

  /** A value as a field shows it: no more decimals than `decimals`, and no trailing zero. */
  static shown(value: number, decimals: number): string {
    return String(Number(value.toFixed(decimals)))
  }
}

/** Something shown in a unit of a dimension, that shows it again in another when another is chosen. */
export interface UnitShower {
  readonly dimension: UnitDimension | undefined
  unitChosen(): void
}

/**
 * Which unit the reader chose for each dimension: chosen once, every quantity of that dimension shown in the interface follows it (a speed
 * read in knots reads in knots everywhere), and the choice is kept for the next visit. A quantity that cannot show the very unit chosen
 * shows the one of its own of the same system (feet where miles were chosen), and its stored unit when it has none.
 */
export class UnitPreferences {
  private static readonly KEY = "rr0-unit-"
  private static readonly showers = new Set<UnitShower>()
  private static readonly chosen = new Map<UnitDimension, UnitSymbol>()

  /** The unit chosen for a dimension, if any: kept in the page, and across visits where storage is allowed. */
  static chosenFor(dimension: UnitDimension): UnitSymbol | undefined {
    const held = UnitPreferences.chosen.get(dimension)
    if (held) return held
    let stored: string | null = null
    try {
      stored = globalThis.localStorage?.getItem(UnitPreferences.KEY + dimension) ?? null
    } catch {
      // Storage refused (a sandboxed frame): the choice holds for the page only.
    }
    return stored !== null && Units.known(stored) && Units.dimensionOf(stored) === dimension ? stored : undefined
  }

  /** Of the units a quantity can be shown in, the one it is shown in now. */
  static shownOf(cycle: readonly UnitSymbol[]): UnitSymbol {
    const chosen = UnitPreferences.chosenFor(Units.dimensionOf(cycle[0]))
    if (!chosen) return cycle[0]
    if (cycle.includes(chosen)) return chosen
    return cycle.find(unit => Units.systemOf(unit) === Units.systemOf(chosen)) ?? cycle[0]
  }

  /**
   * A value stored in `stored`, in the unit the reader chose for its dimension: for a text that cannot be clicked (a tooltip, an overlay),
   * which says it as every quantity around it does. A unit that does not convert comes back as it is.
   */
  static inShown(value: number, stored: string, units?: string): { value: number, unit: string } {
    if (!Units.known(stored)) return { value, unit: stored }
    const unit = UnitPreferences.shownOf(Units.cycleOf(stored, units))
    return { value: Units.convert(value, stored, unit), unit }
  }

  /** Chooses a unit for its dimension, and shows every quantity of it in it. */
  static choose(unit: UnitSymbol): void {
    const dimension = Units.dimensionOf(unit)
    UnitPreferences.chosen.set(dimension, unit)
    try {
      globalThis.localStorage?.setItem(UnitPreferences.KEY + dimension, unit)
    } catch {
      // See chosenFor.
    }
    for (const shower of [...UnitPreferences.showers]) if (shower.dimension === dimension) shower.unitChosen()
  }

  /** Forgets every choice, kept or not: for tests, which each start from the stored units. */
  static reset(): void {
    UnitPreferences.chosen.clear()
    for (const dimension of ["length", "speed", "temperature"] as const) {
      try {
        globalThis.localStorage?.removeItem(UnitPreferences.KEY + dimension)
      } catch {
        // See chosenFor.
      }
    }
  }

  static listen(shower: UnitShower): void {
    UnitPreferences.showers.add(shower)
  }

  static forget(shower: UnitShower): void {
    UnitPreferences.showers.delete(shower)
  }
}
