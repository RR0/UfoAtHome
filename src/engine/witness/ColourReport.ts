/** The colour names a witness reaches for, the basic categories of Berlin & Kay (1969) that a light at night can be given. */
export type ColourCategory = "white" | "red" | "orange" | "yellow" | "green" | "blue" | "violet"

/**
 * What a colour a witness gives to a light seen at night says of the light's true colour: the categories it may truly have been in, from the
 * confusions the literature finds (see docs/witness-error-model.md, "Colour").
 *
 * - Below a certain brightness a point light has no hue at all (the photochromatic interval: Holmes 1941, Hill 1947), so a light called white
 *   may have been any colour; red is recognised down to the faintest lights, green, blue and yellow far less (Holmes 1941).
 * - A small dim light's green and blue are not told apart (US Navy 1947 on coloured signals; small-field tritanopia, Willmer & Wright 1945),
 *   which is why an aircraft's green navigation light is so often reported blue (Hendry 1979) and a GEIPAN investigator finds witnesses
 *   saying blue of a green light (A. Cousyn, November 2026).
 * - The rods' share at night moves hues toward blue-green (Purkinje; Pokorny et al. 2006), intensity moves them toward yellow or blue
 *   (Bezold-Brücke; Purdy 1931), and memory pulls a colour toward its category's centre, away from the boundaries (Bae et al. 2015).
 *
 * A confusion between opposites (red and green) is not admitted: it takes a colour-blind witness, or the scintillation of a star or planet
 * near the horizon, each a case of its own. There is no published confusion matrix of colour names for point lights at night: these sets are
 * the mechanisms' consequences, argued, and their extent is to be calibrated on Hill's tables.
 */
export class ColourReport {

  /** The categories a light called by each may truly have been in, the named one first. */
  private static readonly CONFUSABLE: Record<ColourCategory, ColourCategory[]> = {
    white: ["white", "blue", "yellow", "red", "orange", "green", "violet"],
    red: ["red", "orange"],
    orange: ["orange", "red", "yellow"],
    yellow: ["yellow", "white", "orange"],
    green: ["green", "blue"],
    blue: ["blue", "green", "violet", "white"],
    violet: ["violet", "blue"]
  }

  /** The category of a colour as a recording draws it (`#rrggbb`); undefined for anything else. */
  static category(color: string): ColourCategory | undefined {
    const match = /^#([0-9a-f]{6})$/i.exec(color)
    if (!match) return undefined
    const value = parseInt(match[1], 16)
    const [r, g, b] = [(value >> 16) & 255, (value >> 8) & 255, value & 255].map(channel => channel / 255)
    const max = Math.max(r, g, b)
    const min = Math.min(r, g, b)
    if (max === 0 || (max - min) / max < 0.16) return "white"
    const delta = max - min
    const hue = (max === r ? ((g - b) / delta + 6) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4) * 60
    if (hue < 15 || hue >= 330) return "red"
    if (hue < 40) return "orange"
    if (hue < 70) return "yellow"
    if (hue < 165) return "green"
    if (hue < 255) return "blue"
    return "violet"
  }

  /** The categories a light reported as `reported` may truly have been in, the reported one first. */
  static truthOf(reported: ColourCategory): readonly ColourCategory[] {
    return ColourReport.CONFUSABLE[reported]
  }

  /**
   * Whether a reported colour keeps the truth within one class of `classOf`: firm only then. A class scheme that puts red and orange
   * together is told red for sure; one that puts green apart from blue is never told green for sure.
   */
  static firmIn(reported: ColourCategory, classOf: (category: ColourCategory) => string | undefined): boolean {
    const stated = classOf(reported)
    return stated !== undefined && ColourReport.truthOf(reported).every(category => classOf(category) === stated)
  }
}
