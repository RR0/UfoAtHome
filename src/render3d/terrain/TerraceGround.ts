import type { DecorSurfaces } from "../../engine/model/Decor.js"
import type { Color } from "three"

/** A raised level in scene coordinates, including its sloping ends. */
export interface TerraceGround {
  x: number
  z: number
  cos: number
  sin: number
  halfWidthM: number
  halfLengthM: number
  levelY: number
  bankM: number
  ground?: DecorSurfaces["ground"]
  color: Color
}

/** Shared by the observer, objects standing on the level and the near grass. */
export function terraceY(terrace: TerraceGround, x: number, z: number, relief: number): number {
  const dx = x - terrace.x
  const dz = z - terrace.z
  const lx = dx * terrace.cos - dz * terrace.sin
  const lz = dx * terrace.sin + dz * terrace.cos
  if (Math.abs(lx) > terrace.halfWidthM || Math.abs(lz) > terrace.halfLengthM) return -Infinity
  const into = Math.min(1, (terrace.halfWidthM - Math.abs(lx)) / terrace.bankM)
  const eased = into * into * (3 - 2 * into)
  return eased * terrace.levelY + (1 - eased) * Math.min(terrace.levelY, relief)
}
