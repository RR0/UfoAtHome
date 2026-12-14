import { Vector3 } from "three"
import type { BufferGeometry, Mesh } from "three"

/**
 * How thin a lit part of a model is, and points spread along it: what its light is drawn through when it is thinner than a pixel.
 *
 * A light is drawn by its shape when it is pixels across, and as a star is, by the light it sends, when it is under a pixel or two (see
 * BodySystem.shineLights). How wide it is used to be taken as the disc of the area it shows. A strip of LEDs 1.5 cm wide and 15 m long round
 * a kite shows the area of a disc half a metre wide, four pixels at a hundred metres: it was drawn by its shape, but the strip itself was a
 * fifteenth of a pixel wide, and the rasteriser lit it where it happened to cross a pixel's centre and nowhere else. The ring came out as
 * dots, which moved as it did. A light is thin by its narrowest side, not by its area.
 *
 * Its narrowest side is taken from its faces: each triangle's smallest height, averaged by area. A strip's faces are as high as it is
 * wide; a panel's as its side; a ball's are a fraction of its diameter (a fifth for sixteen segments), which only has a small one drawn
 * through its points a little sooner, its light spread over its own outline either way.
 *
 * Its points are spread over its faces by area, so that each carries the same share of its light, in the order of its faces, so that any
 * stride through them still covers it.
 */
export class ThinLight {
  /** The most points a light is ever spread over. */
  static readonly MAX_POINTS = 256

  private static readonly cache = new WeakMap<BufferGeometry, { widthM: number, area: number, points: Float32Array }>()

  /** The narrowest side of `meshes`' faces, area-weighted, in their own frame, and points spread over them, as many per mesh as its share of the area. */
  static of(meshes: readonly Mesh[]): { widthM: number, points: { mesh: Mesh, local: Vector3 }[] } {
    const each = meshes.map(mesh => ({ mesh, ...ThinLight.ofGeometry(mesh.geometry) }))
    const area = each.reduce((sum, part) => sum + part.area, 0)
    if (!(area > 0)) return { widthM: 0, points: [] }
    const widthM = each.reduce((sum, part) => sum + part.widthM * part.area, 0) / area
    const points: { mesh: Mesh, local: Vector3 }[] = []
    for (const part of each) {
      const wanted = Math.max(1, Math.round(ThinLight.MAX_POINTS * part.area / area))
      const count = part.points.length / 3
      for (let k = 0; k < wanted && count > 0; k++) {
        const i = Math.min(count - 1, Math.floor((k + 0.5) * count / wanted))
        points.push({ mesh: part.mesh, local: new Vector3(part.points[i * 3], part.points[i * 3 + 1], part.points[i * 3 + 2]) })
      }
    }
    return { widthM, points }
  }

  /** `widthM` scaled as `mesh` is in the world, by the least of its axes' stretches. */
  static widthInWorld(widthM: number, mesh: Mesh): number {
    const e = mesh.matrixWorld.elements
    const sx = Math.hypot(e[0], e[1], e[2]), sy = Math.hypot(e[4], e[5], e[6]), sz = Math.hypot(e[8], e[9], e[10])
    return widthM * Math.min(sx, sy, sz)
  }

  /** `count` of `points`, every so many, in their order: as many as the light is wide in pixels needs, no more. */
  static every<T>(points: readonly T[], count: number): T[] {
    if (count >= points.length) return [...points]
    return Array.from({ length: Math.max(1, count) }, (_, k) => points[Math.floor((k + 0.5) * points.length / Math.max(1, count))])
  }

  private static ofGeometry(geometry: BufferGeometry): { widthM: number, area: number, points: Float32Array } {
    const known = ThinLight.cache.get(geometry)
    if (known) return known
    const position = geometry.getAttribute("position")
    const index = geometry.index
    const count = index ? index.count : position.count
    const a = new Vector3(), b = new Vector3(), c = new Vector3(), ab = new Vector3(), ac = new Vector3(), bc = new Vector3()
    const triangles: { area: number, corners: number[] }[] = []
    let area = 0, weighted = 0
    for (let i = 0; i + 2 < count; i += 3) {
      const [ia, ib, ic] = [0, 1, 2].map(k => index ? index.getX(i + k) : i + k)
      a.fromBufferAttribute(position, ia)
      b.fromBufferAttribute(position, ib)
      c.fromBufferAttribute(position, ic)
      ab.subVectors(b, a)
      ac.subVectors(c, a)
      bc.subVectors(c, b)
      const twice = ab.clone().cross(ac).length()
      if (!(twice > 0)) continue
      // Its smallest height is over its longest side.
      const longest = Math.max(ab.length(), ac.length(), bc.length())
      const height = twice / longest
      area += twice / 2
      weighted += height * twice / 2
      triangles.push({ area: twice / 2, corners: [ia, ib, ic] })
    }
    const points = new Float32Array((triangles.length > 0 ? ThinLight.MAX_POINTS : 0) * 3)
    const wanted = points.length / 3
    // Each point at the middle of its share of the area, on the triangle it falls in, a little along it so that one long face of a strip
    // gives points along its length rather than all at its middle.
    let reached = 0, t = 0
    for (let k = 0; k < wanted && triangles.length > 0; k++) {
      const at = (k + 0.5) * area / wanted
      while (t < triangles.length - 1 && reached + triangles[t].area < at) reached += triangles[t++].area
      const triangle = triangles[t]
      const share = Math.min(1, Math.max(0, (at - reached) / triangle.area))
      const [ia, ib, ic] = triangle.corners
      a.fromBufferAttribute(position, ia)
      b.fromBufferAttribute(position, ib)
      c.fromBufferAttribute(position, ic)
      // Along the triangle's longest side, from one end to the other as its share runs, and a third of its height in, towards its far corner.
      const sides: [Vector3, Vector3, Vector3][] = [[a, b, c], [a, c, b], [b, c, a]]
      const [p, q, r] = sides.reduce((best, side) => side[0].distanceTo(side[1]) > best[0].distanceTo(best[1]) ? side : best)
      const along = new Vector3().lerpVectors(p, q, share)
      const side = new Vector3().subVectors(q, p)
      const foot = new Vector3().copy(p).addScaledVector(side, new Vector3().subVectors(r, p).dot(side) / side.lengthSq())
      const point = along.addScaledVector(new Vector3().subVectors(r, foot), 1 / 3)
      points.set([point.x, point.y, point.z], k * 3)
    }
    const result = { widthM: area > 0 ? weighted / area : 0, area, points }
    ThinLight.cache.set(geometry, result)
    return result
  }
}
