import type { Vector3 } from "three"
import type { CloudUniforms } from "./CloudSystem.js"
import { VolumetricCloudLayer } from "./VolumetricClouds.js"

/** Inputs to the direct transmission, expressed on a metre scale for
 * caching. Compare with the last DRAW, so small changes cannot accumulate.
 * Unitless coverage and density changes of 0.001 count as two metres.
 * The motion budget is a sampling criterion, not a bound on radiance. */
export function extinctionState(layer: VolumetricCloudLayer | CloudUniforms): number[] {
  if (!(layer instanceof VolumetricCloudLayer)) {
    const scale = layer.fieldScale.value
    const state = [layer.fieldOffset.value.x/scale, layer.fieldOffset.value.z/scale,
      layer.layerHeight.value/scale, 350/scale, layer.uBelowM.value, layer.coverage.value*2000,
      layer.opticalDensity.value*2000, layer.fibrous.value*2000, layer.gapCount.value*2000]
    for (let j = 0; j < layer.gapCount.value; ++j) {
      for (const v of [...layer.gapCenters.value[j].toArray(), ...layer.gapAxes.value[j].toArray()]) state.push(v*1e6)
    }
    return state
  }
  const u = layer.uniforms, size = u.sizeM.value
  const state = [u.eyeM.value, u.seaM.value, u.baseM.value, u.thicknessM.value,
    u.density.value*2000, size, u.flatness.value*2000, u.coverage.value*2000,
    ...u.seedOffset.value.toArray().map(x => x*1e5), ...u.offsetM.value.toArray(),
    u.evolution.value*size*4, u.lens.value*2000, u.lensPlates.value*2000, u.holeCount.value*2000]
  const shape = (center: Vector3, extent: Vector3, angle: number) => {
    state.push(center.x, center.y, center.z, extent.x, extent.y, extent.z, angle*Math.max(extent.x, extent.z))
  }
  shape(u.localCenter.value, u.localSize.value, u.localRotation.value)
  for (let j = 0; j < u.holeCount.value; ++j) shape(u.holeCenter.value[j], u.holeSize.value[j], u.holeRotation.value[j])
  return state
}

export function withinDrift(state: number[], last: number[], tolerance: number): boolean {
  return last.length === state.length && state.every((v,i) => Math.abs(v-last[i]) <= tolerance)
}
