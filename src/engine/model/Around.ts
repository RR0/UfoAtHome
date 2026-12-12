/**
 * What was around the observer that makes a noise, as a witness can say it: what was there at once, so many cars and people within so many
 * metres. What it sounds like is worked out from it (see AroundNoise), and an aircraft is heard against that, as against the wind and the rain.
 * A road heard at a distance is a road of the decor, which gives off its traffic (see AroundRoads, DecorNoise).
 *
 * Every figure has its provenance, at `around.cars` and so on: said by the witness, estimated, or assumed.
 * Absent means nothing is said, which is what every recording made before this existed gets: a quiet place (see AmbientNoise.BASE_DB_A).
 */
export interface Around {
  /** Cars on the move at once within `withinM`. */
  cars?: number
  /** Trucks and buses on the move at once within `withinM`. */
  trucks?: number
  /** People at once within `withinM`. */
  people?: number
  /** How many of those people were talking. Absent: none. */
  talking?: number
  /** The radius the cars, trucks and people were counted within, m. Absent: 200. */
  withinM?: number
}

export class Arounds {
  /** The radius counts are within when none is said, m. */
  static readonly DEFAULT_WITHIN_M = 200
  /** How fast traffic goes when nothing says, km/h. */
  static readonly DEFAULT_SPEED_KMH = 50

  /** A copy of what a file says, with what is not a finite figure of at least zero left out, and nothing at all when nothing is left. */
  static read(json: unknown): Around | undefined {
    if (!json || typeof json !== "object") return undefined
    const source = json as Record<string, unknown>
    const figure = (value: unknown) => typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined
    const around: Around = {}
    for (const key of ["cars", "trucks", "people", "talking", "withinM"] as const) {
      const value = figure(source[key])
      if (value !== undefined) around[key] = value
    }
    return Object.keys(around).length > 0 ? around : undefined
  }

  /** Whether it says anything at all. */
  static says(around: Around | undefined): around is Around {
    return around !== undefined && Object.keys(around).length > 0
  }
}
