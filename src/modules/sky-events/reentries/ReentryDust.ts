import { Color } from "three"
import { ForwardDiffraction } from "../../../engine/atmosphere/ForwardDiffraction.js"
import { horizontalToCartesian } from "../../../render3d/skyColors.js"
import { SkyDetection } from "../../../render3d/SkyDetection.js"
import type { SkyEventFrame } from "../SkyEventKind.js"
import { ReentrySighting, type ReentryJson, type SkyPoint } from "./Reentry.js"

export interface DustSample {
  position: SkyPoint
  radiusRad: number
  tint: Color
}

/** A thin column illuminated by the Sun, separate from the prompt luminous wake.
 * Single isotropic scattering. The expansion and subsequent dilution are illustrative.
 * No upper-atmosphere wind profile is available to advect the column. */
export class ReentryDust {
  static samples(event: ReentryJson, now: number, frame: SkyEventFrame): DustSample[] {
    const profile = event.dust
    const sun = frame.sun
    if (!profile || profile.length < 2 || !sun) return []
    const start = profile[0].t
    const end = Math.min(now, profile[profile.length - 1].t)
    if (end <= start) return []
    const light = horizontalToCartesian(sun.altitudeDeg, sun.azimuthDeg, 1)
    const solarLux = ForwardDiffraction.illuminanceOf(sun.magnitude)
    const result: DustSample[] = []
    const step = Math.max(50, (profile[profile.length - 1].t - start) / 320)
    let k = 1
    for (let i = 0; i <= Math.ceil((end - start) / step); i++) {
      const t = Math.min(start + i * step, end)
      const point = ReentrySighting.leadAt(event, t)
      if (!point) continue
      while (k < profile.length - 1 && profile[k].t < t) k++
      const a = profile[k - 1], b = profile[k]
      const f = (t - a.t) / Math.max(1, b.t - a.t)
      const width = Math.max(0, a.widthM + f * (b.widthM - a.widthM))
      const depth = Math.max(0, a.opticalDepth + f * (b.opticalDepth - a.opticalDepth))
      const age = (now - t) / 1000
      // Approximate free expansion in the first seconds, then slower diffusion.
      // Dilute the column inversely with width to conserve particles per unit length.
      // Neighbouring parcels expand at slightly different rates. The perturbations
      // are fixed at deposition and scale with the local column, so seeking is stable.
      const mixing = Math.min(1, age / 3)
      const ripple = Math.sin(t * 0.013) * Math.cos(t * 0.0071) + 0.5 * Math.sin(t * 0.041)
      const expansion = Math.min(1, 0.1 + age * 0.45) * Math.sqrt(1 + age / 45) * (1 + 0.22 * mixing * ripple)
      point.heightM += width * expansion * mixing * 0.12 * Math.sin(t * 0.012) * Math.sin(t * 0.023)
      const position = ReentrySighting.seenFrom(frame.observer, point)
      const radius = width * expansion / (2000 * position.distanceKm)
      const optical = Math.max(radius, frame.detection?.resolutionRad ?? 0)
      const radiusRad = Math.max(optical, frame.pixelRad)
      const tint = new Color(0, 0, 0)
      result.push({ position, radiusRad, tint })
      if (position.altitudeDeg <= 0 || !radius || !depth) continue
      // Altitude of the Sun at the deposit, including the Earth's shadow at twilight.
      const n = horizontalToCartesian(position.altitudeDeg, position.azimuthDeg, 1)
      const cosine = light.x * n.x + light.y * n.y + light.z * n.z
      const earth = 6371000
      const distance = earth + point.heightM
      const sin = ((earth + frame.observer.heightM) * light.y + 1000 * position.distanceKm * cosine) / distance
      const tangent = sin < 0 ? distance * Math.sqrt(Math.max(0, 1 - sin * sin)) - earth : point.heightM
      if (tangent <= 0) continue
      const incident = frame.air.transmittanceFromSpace(tangent, Math.asin(Math.min(1, Math.max(0, sin))) * 180 / Math.PI)
      const outgoing = frame.transmittanceFromSpace(position)
      const scatter = solarLux * (1 - Math.exp(-depth / expansion)) * frame.cloudTransmission(position) / (4 * Math.PI)
      tint.setRGB(incident[0] * outgoing[0], incident[1] * outgoing[1], incident[2] * outgoing[2])
      const visible = frame.detection ? SkyDetection.visibility(scatter * tint.g * radius / optical,
        frame.detection.trainLimitCdM2(position.altitudeDeg, 4 * optical ** 2)) : 1
      tint.multiplyScalar(visible * scatter * frame.relativeScale * radius / radiusRad)
    }
    return result
  }
}
