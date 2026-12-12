import { SoundInAir } from "./SoundInAir.js"
import { AroundNoise } from "./AroundNoise.js"
import { Arounds } from "../model/Around.js"

/**
 * What is heard of the things that make a noise, at one place and one instant: the energy each kind of noise brings there, A-weighted, as
 * 10^(dB(A)/10). Kept by kind and not as one level because they do not sound alike: the vehicles in CNOSSOS-EU's spectrum (most of it from
 * 500 Hz to 2 kHz), light and heavy apart, and the rest (voices, a sound power said of an object) in an ordinary outdoor one.
 */
export interface HeardNoise {
  /** Cars and vans. */
  light: number
  /** Trucks and buses. */
  heavy: number
  /** People talking: in the level heard, never played (a noise cannot play them). */
  voices: number
  /** Whatever else: a sound power said of an object. */
  other: number
}

export class HeardNoises {
  /** Nothing heard. */
  static readonly NONE: HeardNoise = Object.freeze({ light: 0, heavy: 0, voices: 0, other: 0 })

  /** What several things bring together: their energies added. */
  static sum(...noises: readonly HeardNoise[]): HeardNoise {
    return noises.reduce((sum, noise) => ({
      light: sum.light + noise.light, heavy: sum.heavy + noise.heavy, voices: sum.voices + noise.voices, other: sum.other + noise.other
    }), HeardNoises.NONE)
  }

  /** The energy of a level, dB(A); none for minus infinity. */
  static energy(dbA: number): number {
    return Number.isFinite(dbA) ? 10 ** (dbA / 10) : 0
  }

  /** The level of an energy, dB(A); minus infinity for none. */
  static level(energy: number): number {
    return energy > 0 ? 10 * Math.log10(energy) : -Infinity
  }

  /** How loud it all is, dB(A); minus infinity when nothing is heard. `voices` false leaves out the people talking, which a noise cannot play. */
  static dbA(noise: HeardNoise | undefined, voices = true): number {
    if (!noise) return -Infinity
    return HeardNoises.level(noise.light + noise.heavy + noise.other + (voices ? noise.voices : 0))
  }

  /** How loud the vehicles are, dB(A). */
  static vehiclesDbA(noise: HeardNoise | undefined): number {
    return noise ? HeardNoises.level(noise.light + noise.heavy) : -Infinity
  }

  /**
   * The shape of what the vehicles sound like, one amplitude per octave of SoundInAir.OCTAVES whose root sum of squares is 1, as the air carries
   * it and not A-weighted: the cars' spectrum and the trucks' in the shares of their energies, at a town's speed. Nothing when no vehicle is heard.
   */
  static vehicleShape(noise: HeardNoise | undefined): number[] | undefined {
    if (!noise || noise.light + noise.heavy === 0) return undefined
    const speed = Arounds.DEFAULT_SPEED_KMH
    const energies = SoundInAir.OCTAVES.map(() => 0)
    for (const [weight, heavy] of [[noise.light, false], [noise.heavy, true]] as const) {
      if (weight === 0) continue
      const bands = AroundNoise.vehiclePowerBands(heavy, speed)
      const total = SoundInAir.sumDb(bands.map((level, band) => level + SoundInAir.aWeightingDb(SoundInAir.OCTAVES[band])))
      bands.forEach((level, band) => energies[band] += weight * 10 ** ((level - total) / 10))
    }
    const norm = Math.sqrt(energies.reduce((sum, energy) => sum + energy, 0))
    return energies.map(energy => Math.sqrt(energy) / norm)
  }
}
