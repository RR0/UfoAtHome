import { DustSource } from "./DustSource.js"
import { DustMotion } from "./DustMotion.js"
import { Color } from "three"
import { ForwardDiffraction } from "../../../engine/atmosphere/ForwardDiffraction.js"
import { horizontalToCartesian } from "../../../render3d/skyColors.js"
import { SkyDetection } from "../../../render3d/SkyDetection.js"
import type { SkyEventFrame } from "../SkyEventKind.js"
import { ReentrySighting, type ReentryJson, type SkyPoint, type GeoPoint } from "./Reentry.js"

export interface DustSample {
  reentryId: string
  position: SkyPoint
  radiusRad: number
  /** Original path length represented by this parcel, divided by its current range. */
  pathRad: number
  tint: Color
}

/** Sunlit dust, distinct from prompt emission. Two rising vortex cores and an
 * optional hotter fraction approximate a convecting column. No fluid solver:
 * the displacement and diffusion laws below describe the first few minutes.
 * See Borovička et al. (2013), doi:10.1038/nature12671, Extended Data Figs 6–9. */
export class ReentryDust {
  /** Smooth deterministic fluctuations along the plume, independent of frame rate. */
  private static fluctuation(x: number): number {
    const knot = (i: number) => {
      const n = Math.sin(i * 12.9898) * 43758.5453
      return 2 * (n - Math.floor(n)) - 1
    }
    const i = Math.floor(x), f = x - i
    const a = knot(i)
    return a + (knot(i + 1) - a) * f * f * (3 - 2 * f)
  }

  static columns(event: ReentryJson, now: number, frame: SkyEventFrame): DustSample[][] {
    if (!frame.sun) return []
    return DustSource.of(event).flatMap(source => ReentryDust.plume(event, source, now, frame))
  }

  private static plume(event: ReentryJson, source: DustSource, now: number, frame: SkyEventFrame): DustSample[][] {
    const { profile, start, stop, at, step, points } = source
    const sun = frame.sun!

    const end = Math.min(now, stop)
    if (end <= start) return []
    const light = horizontalToCartesian(sun.altitudeDeg, sun.azimuthDeg, 1)
    const solarLux = ForwardDiffraction.illuminanceOf(sun.magnitude)
    const cooling = Math.max(0.01, event.dustCoolingS ?? 60)
    const hot = profile.some(row => (row.hotRiseMS ?? 0) > 0)
    const columns: DustSample[][] = hot ? [[], [], []] : [[], []]
    const last = Math.min(points.length - 1, Math.ceil((end - start) / step))
    const tip = end === stop ? points[last] : at(end)
    let k = 1, phase = 0
    for (let i = 0; i <= last; i++) {
      const t = i === last ? end : start + i * step
      const point = i === last ? tip : points[i]
      if (!point) continue
      while (k < profile.length - 1 && profile[k].t < t) k++
      const a = profile[k - 1], b = profile[k]
      const f = b.t > a.t ? (t - a.t) / (b.t - a.t) : 0
      const mix = (x: number, y: number) => Math.max(0, x + f * (y - x))
      const width = mix(a.widthM, b.widthM)
      const depth = mix(a.opticalDepth, b.opticalDepth)
      const age = (now - t) / 1000
      // In the absence of a measured rise speed use sqrt(g' D), assuming a
      // 1% density deficit. A cold deposit can specify zero at either end.
      const speed = mix(a.riseMS ?? Math.sqrt(0.0981 * Math.max(0, a.widthM)), b.riseMS ?? Math.sqrt(0.0981 * Math.max(0, b.widthM)))
      const warmSpeed = Math.max(speed, mix(a.hotRiseMS ?? 0, b.hotRiseMS ?? 0))
      const rise = DustMotion.rise(speed, age, cooling)
      const fallback = event.dustWind?.length ? { eastM: 0, northM: 0 } : DustMotion.sceneDrift(frame, t, now)
      const drift = DustMotion.drift(event.dustWind, point.heightM, speed, cooling, age, fallback)

      // In a vertical entry gravity acts along the track, so the transverse
      // component driving the vortex pair vanishes. For a shallow entry the
      // two cores roll outwards in the horizontal normal to the path.
      const before = points[i - 1] ?? point
      const after = (i + 1 >= last ? tip : points[i + 1]) ?? point
      const east = 111195 * Math.cos(point.lat * Math.PI / 180) * (((after.lng - before.lng + 540) % 360) - 180)
      const north = 111195 * (after.lat - before.lat)
      const pathM = Math.hypot(east, north, after.heightM - before.heightM) / 2
      const length = 2 * pathM || 1
      const horizontal = Math.hypot(east, north) / length
      // A turnover requires travel across a fraction of the fresh diameter.
      // Thus neither the onset time nor the separation is fixed for all trails.
      const turnover = 6 * horizontal * rise / Math.max(1, width)
      const split = 1 - Math.exp(-turnover * turnover)
      const offset = 0.62 * width * split
      const mixing = Math.min(1, rise / Math.max(1, width * 0.3))
      const expansion = Math.min(1, 0.1 + age * 0.45)
      // Approximate turbulent diffusivity (m²/s). Gaussian FWHM² grows as
      // 16 ln(2) K t. Share the original cross-section among the branches.
      const diffusivity = 2 + 0.003 * speed * width
      const diffusion = 16 * Math.LN2 * diffusivity * age
      const core = width * expansion * (1 - 0.64 * split)
      const radius = 0.5 * Math.sqrt(core * core + diffusion)
      const hotShare = warmSpeed > speed ? 0.5 * (1 - speed / warmSpeed) : 0
      // Anchor irregularities to the material rather than to playback time.
      // Use local diameters as the scale of the eddies. Limit frequencies
      // on sparse paths. The two sides evolve separately as they roll up.
      phase += Math.min(0.9, 2.4 * pathM / Math.max(1, width))
      const eddy = ReentryDust.fluctuation(phase * 0.4) + 0.4 * ReentryDust.fluctuation(phase + 0.2 * turnover)
      // Unresolved turbulent displacements grow on the diffusion scale,
      // including after the bulk rise slows. Cold dust stays unsplit.
      const stirring = mixing * Math.sqrt(2 * diffusivity * age)
      const wobble = (0.12 * width * mixing + stirring) * eddy
      for (let side = 0; side < 2; side++) {
        const sign = side ? 1 : -1
        const roll = split * ReentryDust.fluctuation(sign * phase + 0.3 * turnover)
        const shifted = DustMotion.move(point, drift.eastM + sign * offset * north / length,
          drift.northM - sign * offset * east / length, rise + wobble + (0.24 * width * mixing + stirring) * roll)
        const size = radius * (1 + 0.35 * mixing * (0.5 * eddy + roll))
        columns[side].push(ReentryDust.project(event.id, frame, shifted, size, pathM, depth * width * (1 - hotShare) / 4, light, solarLux))
      }
      if (hot) {
        const up = DustMotion.rise(warmSpeed, age, cooling)
        const flow = DustMotion.drift(event.dustWind, point.heightM, warmSpeed, cooling, age, fallback)
        const shifted = DustMotion.move(point, flow.eastM, flow.northM, up + wobble)
        const size = 0.5 * Math.sqrt((width * expansion) ** 2 + diffusion + (up - rise) ** 2 * 0.06)
        columns[2].push(ReentryDust.project(event.id, frame, shifted, size, pathM, depth * width * hotShare / 2, light, solarLux))
      }
    }
    return columns
  }

  /** Single isotropic scattering. As a column spreads, its optical depth falls
   * inversely with its radius. Project the moved parcel before testing visibility. */
  private static project(reentryId: string, frame: SkyEventFrame, point: GeoPoint, size: number, pathM: number, load: number,
    light: { x: number, y: number, z: number }, solarLux: number): DustSample {
    const position = ReentrySighting.seenFrom(frame.observer, point)
    const radius = size / (1000 * position.distanceKm)
    const optical = Math.max(radius, frame.detection?.resolutionRad ?? 0)
    const radiusRad = Math.max(optical, frame.pixelRad)
    const tint = new Color(0, 0, 0)
    const sample = { reentryId, position, radiusRad, tint, pathRad: pathM / (1000 * position.distanceKm) }
    if (position.altitudeDeg <= 0 || !radius || !load) return sample
    const depth = load / size
    // Altitude of the Sun at the deposit, including the Earth's shadow at twilight.
    const n = horizontalToCartesian(position.altitudeDeg, position.azimuthDeg, 1)
    const cosine = light.x * n.x + light.y * n.y + light.z * n.z
    const earth = 6371000
    const distance = earth + point.heightM
    const sin = ((earth + frame.observer.heightM) * light.y + 1000 * position.distanceKm * cosine) / distance
    const tangent = sin < 0 ? distance * Math.sqrt(Math.max(0, 1 - sin * sin)) - earth : point.heightM
    if (tangent <= 0) return sample
    const incident = frame.air.transmittanceFromSpace(tangent, Math.asin(Math.min(1, Math.max(0, sin))) * 180 / Math.PI)
    const outgoing = frame.transmittanceFromSpace(position)
    const scatter = solarLux * (1 - Math.exp(-depth)) * frame.cloudTransmission(position) / (4 * Math.PI)
    tint.setRGB(incident[0] * outgoing[0], incident[1] * outgoing[1], incident[2] * outgoing[2])
    // Dust is part of the sunlit scene. For a camera, sum the overlapping parcels
    // before exposure and tone mapping, like any cloud. Applying a stellar detection
    // limit to each parcel erased fine structure even brighter than the sky.
    const visible = frame.detection?.visual ? SkyDetection.visibility(scatter * tint.g * radius / optical,
      frame.detection.trainLimitCdM2(position.altitudeDeg, 4 * optical ** 2)) : 1
    tint.multiplyScalar(visible * scatter * frame.relativeScale * radius / radiusRad)
    return sample
  }
}
