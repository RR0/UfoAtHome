import type { CropStage } from "../model/Crops.js"

/** The crops a land register names that a scene can draw on a given day (see CropCalendar). The others leave the ground as photographed. */
export type CropKind = "wheat" | "winter-barley" | "spring-cereal" | "maize"

/** What a crop looks like on a day: how high it stands, and the light it gives back. */
export interface CropLook {
  heightM: number
  /** Its diffuse reflectance in red, green and blue light (linear, not sRGB). */
  albedo: [red: number, green: number, blue: number]
}

/** A day of a crop's year, as a day of the year at CropCalendar.REFERENCE_LATITUDE. */
interface CropDay {
  day: number
  heightM: number
  albedo: [number, number, number]
}

/**
 * What a field of a given crop looks like on a given day: what a register of crops does not say, and a scene has to suppose.
 *
 * A register (see CropProvider) says that a field was in wheat that year: a fact. Whether the wheat of 29 June was green, yellowing or cut is not in
 * it, and is worked out here from the date: an ASSUMPTION, right to a week or two, since sowing, variety and the weather of the year move it. It
 * says wheat at the end of June is tall and turning, not a lawn; it does not date a harvest.
 *
 * THE COLOURS are measured: the reflectance spectra of winter wheat, normally fertilised, at heading, soft dough and harvest maturity, read at 450,
 * 550 and 650 nm (Hinzman, Bauer and Daughtry, "Growth and Reflectance Characteristics of Winter Wheat Canopies",
 * Purdue/NASA 1984, figure 2, ntrs.nasa.gov/citations/19850011184). Its chlorophyll gone, a wheat five per cent green and three red becomes
 * eleven and seventeen: gold. The other straw cereals are given the same, and maize the same green while it is green.
 *
 * THE HEIGHTS: the maize's is the FAO's (Irrigation and Drainage Paper 56, table 12: 2 m). It gives 1 m for wheat and barley, whose short-strawed
 * varieties of today, the only ones a register of 2010 on can speak of, stand somewhat lower: 0.85 m here.
 *
 * THE DATES are the usual ones of the Paris basin, moved by four days a degree of latitude (Hopkins' bioclimatic law, 1918): earlier south, later
 * north. Altitude, which delays too, is not accounted for.
 *
 * Before a straw cereal is taller than a lawn the photograph of the ground does as well, and once its stubble may have been ploughed in nothing says
 * what the field became: no look then, and the ground stays as photographed.
 */
export class CropCalendar {
  static readonly REFERENCE_LATITUDE = 49
  static readonly DAYS_PER_DEGREE = 4
  /** No calendar is moved by more than this: past it the law says nothing of these crops. */
  private static readonly MAX_SHIFT_DAYS = 40

  private static readonly GREEN: [number, number, number] = [0.03, 0.055, 0.02]
  private static readonly DOUGH: [number, number, number] = [0.07, 0.09, 0.03]
  private static readonly RIPE: [number, number, number] = [0.17, 0.115, 0.055]

  private static readonly STUBBLE_M = 0.12

  /** A straw cereal, from the day it heads, the days it takes to the soft dough, to maturity and to its harvest, and how long its stubble is sure. */
  private static straw(heading: number, dough: number, ripe: number, harvest: number): CropDay[] {
    const { GREEN, DOUGH, RIPE, STUBBLE_M } = CropCalendar
    return [
      { day: heading - 55, heightM: 0.15, albedo: GREEN },
      { day: heading - 25, heightM: 0.4, albedo: GREEN },
      { day: heading, heightM: 0.75, albedo: GREEN },
      { day: heading + 12, heightM: 0.85, albedo: GREEN },
      { day: dough, heightM: 0.85, albedo: DOUGH },
      { day: ripe, heightM: 0.85, albedo: RIPE },
      { day: harvest, heightM: 0.85, albedo: RIPE },
      { day: harvest, heightM: STUBBLE_M, albedo: RIPE },
      { day: harvest + 45, heightM: STUBBLE_M, albedo: RIPE }
    ]
  }

  /** Days of the year: 141 is 21 May, 182 1 July, 206 25 July. */
  private static readonly DAYS: Readonly<Record<CropKind, readonly CropDay[]>> = {
    wheat: CropCalendar.straw(141, 182, 196, 206),
    "winter-barley": CropCalendar.straw(125, 161, 176, 184),
    "spring-cereal": CropCalendar.straw(156, 189, 203, 211),
    // Sown late in April; from mid-September on it may have been cut for silage.
    maize: [
      { day: 152, heightM: 0.2, albedo: CropCalendar.GREEN },
      { day: 182, heightM: 1, albedo: CropCalendar.GREEN },
      { day: 201, heightM: 2, albedo: CropCalendar.GREEN },
      { day: 253, heightM: 2, albedo: CropCalendar.GREEN }
    ]
  }

  /** The look of a straw cereal somebody says the state of: the one the calendar gives on the day of that state. */
  private static readonly STAGES: Readonly<Record<CropStage, CropLook>> = {
    green: { heightM: 0.85, albedo: CropCalendar.GREEN },
    turning: { heightM: 0.85, albedo: CropCalendar.DOUGH },
    ripe: { heightM: 0.85, albedo: CropCalendar.RIPE },
    harvested: { heightM: CropCalendar.STUBBLE_M, albedo: CropCalendar.RIPE }
  }

  /**
   * The look of `kind` on `date` at `latitude`, or undefined on a day nothing can be said of it. `stage`, what the recording states of the fields
   * (see Crops), comes before what the date makes one suppose; a young crop the calendar has shorter keeps its height, and maize its own look.
   */
  static look(kind: CropKind, date: Date, latitude: number, stage?: CropStage): CropLook | undefined {
    if (!stage || kind === "maize") return CropCalendar.lookByDate(kind, date, latitude)
    const { heightM, albedo } = CropCalendar.STAGES[stage]
    const dated = stage === "green" ? CropCalendar.lookByDate(kind, date, latitude) : undefined
    return { heightM: dated && dated.heightM > CropCalendar.STUBBLE_M ? dated.heightM : heightM, albedo: [...albedo] }
  }

  private static lookByDate(kind: CropKind, date: Date, latitude: number): CropLook | undefined {
    // The south's seasons are the other half of the year, and no register of it is read.
    if (latitude <= 0) return undefined
    const shift = (latitude - CropCalendar.REFERENCE_LATITUDE) * CropCalendar.DAYS_PER_DEGREE
    if (Math.abs(shift) > CropCalendar.MAX_SHIFT_DAYS) return undefined
    const day = CropCalendar.dayOfYear(date) - shift
    const days = CropCalendar.DAYS[kind]
    if (day < days[0].day || day > days[days.length - 1].day) return undefined
    const next = days.findIndex(entry => entry.day > day)
    if (next < 0) return { heightM: days[days.length - 1].heightM, albedo: [...days[days.length - 1].albedo] }
    const a = days[next - 1]
    const b = days[next]
    const share = (day - a.day) / (b.day - a.day)
    const between = (from: number, to: number) => from + (to - from) * share
    return {
      heightM: between(a.heightM, b.heightM),
      albedo: [between(a.albedo[0], b.albedo[0]), between(a.albedo[1], b.albedo[1]), between(a.albedo[2], b.albedo[2])]
    }
  }

  private static dayOfYear(date: Date): number {
    return Math.floor((date.getTime() - Date.UTC(date.getUTCFullYear(), 0, 1)) / 86_400_000) + 1
  }
}
