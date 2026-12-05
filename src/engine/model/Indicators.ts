import type { DecorLight, LightPattern } from "./Decor.js"

/**
 * How a vehicle's direction indicators are set: a state a driver chooses with the stalk, or the hazard switch.
 *
 * - `off`: none blinks.
 * - `left`, `right`: the lamps of that side blink, front and rear.
 * - `hazard`: all four blink together, the hazard warning.
 */
export type IndicatorMode = "off" | "left" | "right" | "hazard"

/** A change of setting at a time, ms from the start of the recording. */
export interface IndicatorKeyframe {
  t: number
  mode: IndicatorMode
}

/**
 * The lamps a vehicle's indicators blink, from what the recording says of them (see DecorObject.indicators): data the scene draws as any other lamp
 * (see DecorLight), at the corners of the body, amber, at the rate the regulations set.
 */
export class Indicators {
  static readonly MODES: readonly IndicatorMode[] = ["off", "left", "right", "hazard"]

  /**
   * Flashes a minute: UN Regulation 48 asks 90 ± 30 of a direction indicator and of the hazard warning, which a flasher unit gives at about its middle.
   * Lit half of each cycle, as a filament flasher is.
   */
  static readonly PER_MINUTE = 90
  static readonly DUTY_CYCLE = 0.5

  /** The size of the car the lamps below were placed on: they are carried to the size the vehicle is drawn at, as a rig's are (see LightRig). */
  static readonly REFERENCE_SIZE_M = { widthM: 1.8, heightM: 1.5, lengthM: 4.5 }

  /** What the ids of these lamps start with, so that they are never taken for lamps of the recording's own. */
  static readonly PREFIX = "indicator-"

  private static readonly AMBER = "#ffa500"

  /** The four lamps, +z the front (see DecorLight.offsetM), and which side each is. */
  private static readonly CORNERS: ReadonlyArray<{ id: string, side: "left" | "right", offsetM: DecorLight["offsetM"] }> = [
    { id: "front-left", side: "left", offsetM: { x: -0.8, y: 0.6, z: 2.15 } },
    { id: "front-right", side: "right", offsetM: { x: 0.8, y: 0.6, z: 2.15 } },
    { id: "rear-left", side: "left", offsetM: { x: -0.8, y: 0.7, z: -2.15 } },
    { id: "rear-right", side: "right", offsetM: { x: 0.8, y: 0.7, z: -2.15 } }
  ]

  static isMode(value: unknown): value is IndicatorMode {
    return typeof value === "string" && (Indicators.MODES as readonly string[]).includes(value)
  }

  static isLamp(id: string): boolean {
    return id.startsWith(Indicators.PREFIX)
  }

  /**
   * The setting at `t`: the latest keyframe at or before it, else the stated one, else off. Before the first keyframe it is the stated one and not the
   * first keyframe's: an indicator put on at some instant blinked not before it.
   */
  static at(vehicle: { indicators?: IndicatorMode, indicatorKeyframes?: readonly IndicatorKeyframe[] }, t: number): IndicatorMode {
    let mode = vehicle.indicators ?? "off"
    for (const keyframe of vehicle.indicatorKeyframes ?? []) {
      if (keyframe.t > t) break
      mode = keyframe.mode
    }
    return mode
  }

  /**
   * The lamps that blink at some instant of the recording, each switched as the settings go. None when the indicators never blink. A flasher starts
   * lit when it is switched on, so each setting starts its cycle at its own instant: the lamps light at once, and not at some beat of the recording's
   * clock.
   */
  static lamps(vehicle: { indicators?: IndicatorMode, indicatorKeyframes?: readonly IndicatorKeyframe[] }): DecorLight[] {
    const keyframes = vehicle.indicatorKeyframes ?? []
    const first = vehicle.indicators ?? "off"
    if (first === "off" && keyframes.every(keyframe => keyframe.mode === "off")) return []
    const blinks = (mode: IndicatorMode, side: "left" | "right") => mode === "hazard" || mode === side
    return Indicators.CORNERS.map(corner => ({
      id: Indicators.PREFIX + corner.id,
      offsetM: { ...corner.offsetM },
      color: Indicators.AMBER,
      radiusM: 0.08,
      intensity: blinks(first, corner.side) ? 1 : 0,
      pattern: Indicators.flashFrom(0),
      ...(keyframes.length ? {
        keyframes: keyframes.map(keyframe => ({ t: keyframe.t, intensity: blinks(keyframe.mode, corner.side) ? 1 : 0, pattern: Indicators.flashFrom(keyframe.t) }))
      } : {})
    }))
  }

  /** The blink of a flasher switched on at `tMs`: lit from that instant (see lightOnFractionBetween's wave, lit while frac(t / period + phase) < duty). */
  private static flashFrom(tMs: number): LightPattern {
    const periodMs = 60_000 / Indicators.PER_MINUTE
    const into = (tMs / periodMs) % 1
    return { kind: "flash", perMinute: Indicators.PER_MINUTE, dutyCycle: Indicators.DUTY_CYCLE, phase: into === 0 ? 0 : 1 - into }
  }
}
