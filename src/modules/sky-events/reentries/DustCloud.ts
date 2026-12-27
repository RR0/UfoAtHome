import { BufferAttribute, BufferGeometry, DataTexture, LinearFilter, Mesh, Vector3 } from "three"
import { SkyRibbons } from "../../../render3d/SkyRibbons.js"
import { horizontalToCartesian } from "../../../render3d/skyColors.js"
import type { DustSample } from "./ReentryDust.js"

/** Optically thin Gaussian parcels, projected onto the sky. A rising pocket can
 * detach from the main column without stretching a polygon between them. */
export class DustCloud {
  readonly mesh = new Mesh(new BufferGeometry(), SkyRibbons.material())
  private capacity = 0
  /** In the order of the quads actually emitted, including detached lobes. */
  private readonly drawn: DustSample[] = []

  constructor() {
    this.mesh.frustumCulled = false
    this.mesh.geometry.setDrawRange(0, 0)
    SkyRibbons.track(this.mesh)
  }

  private allocate(count: number): void {
    if (count <= this.capacity) return
    this.capacity = 2 ** Math.ceil(Math.log2(count))
    if (!this.mesh.material.map) {
      // Unit peak, half maximum at one radius, cut at three radii.
      const pixels = new Uint8Array(64 * 64 * 4)
      for (let i = 0; i < 4096; i++) {
        const x = ((i % 64) - 31.5) * 6 / 64
        const y = (Math.floor(i / 64) - 31.5) * 6 / 64
        pixels.fill(Math.round(255 * 2 ** (-x * x - y * y)), i * 4, i * 4 + 3)
        pixels[i * 4 + 3] = 255
      }
      const map = new DataTexture(pixels, 64, 64)
      map.minFilter = map.magFilter = LinearFilter
      map.needsUpdate = true
      this.mesh.material.map = map
      this.mesh.material.needsUpdate = true
    }
    const geometry = new BufferGeometry()
    const uv = new Float32Array(this.capacity * 8)
    const indices = []
    for (let j = 0; j < this.capacity; j++) {
      const v = 4 * j
      uv.set([0, 0, 1, 0, 0, 1, 1, 1], j * 8)
      indices.push(v, v + 1, v + 2, v + 2, v + 1, v + 3)
    }
    geometry.setIndex(indices)
    geometry.setAttribute("uv", new BufferAttribute(uv, 2))
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(this.capacity * 12), 3))
    geometry.setAttribute("color", new BufferAttribute(new Float32Array(this.capacity * 12), 3))
    this.mesh.geometry.dispose()
    this.mesh.geometry = geometry
  }

  set(columns: DustSample[][], radius: number): void {
    this.drawn.length = 0
    this.allocate(columns.reduce((sum, rows) => sum + rows.length, 0))
    const geometry = this.mesh.geometry
    geometry.setDrawRange(0, 0)
    if (!this.capacity) return
    const positions = geometry.getAttribute("position") as BufferAttribute
    const colours = geometry.getAttribute("color") as BufferAttribute
    const normal = new Vector3(), along = new Vector3(), vertex = new Vector3()
    let count = 0
    for (const column of columns) {
      const centres = column.map(({ position: p }) => new Vector3().copy(horizontalToCartesian(p.altitudeDeg, p.azimuthDeg, 1)))
      for (let i = 0; i < column.length; i++) {
        const { radiusRad: width, tint } = column[i]
        if (!(width > 0) || !(tint.r + tint.g + tint.b > 0)) continue
        const centre = centres[i]
        const a = centres[i - 1] ?? centre, b = centres[i + 1] ?? centre
        along.subVectors(b, a)
        normal.crossVectors(centre, along)
        if (!normal.lengthSq()) normal.set(0, 1, 0).cross(centre)
        if (!normal.lengthSq()) normal.set(1, 0, 0)
        normal.normalize()
        along.crossVectors(normal, centre)
        // Convolve with the sampling interval along the path. Normalize by
        // the integral of the Gaussian, so refining the grid cannot add light.
        const spacing = (centre.distanceTo(a) + centre.distanceTo(b)) / 2
        const length = Math.hypot(width, 0.6 * spacing)
        // Stretching in wind shear spreads the same mass over a longer arc.
        const scale = column[i].pathRad / (Math.sqrt(Math.PI / Math.LN2) * length)
        if (!(scale > 0)) continue
        this.drawn.push(column[i])
        for (let corner = 0; corner < 4; corner++) {
          vertex.copy(centre).addScaledVector(normal, (corner & 1 ? 3 : -3) * width)
            .addScaledVector(along, (corner & 2 ? 3 : -3) * length).multiplyScalar(radius)
          positions.setXYZ(count, vertex.x, vertex.y, vertex.z)
          colours.setXYZ(count++, tint.r * scale, tint.g * scale, tint.b * scale)
        }
      }
    }
    geometry.setDrawRange(0, count / 4 * 6)
    for (const attribute of [positions, colours]) {
      attribute.clearUpdateRanges()
      attribute.addUpdateRange(0, count * 3)
      attribute.needsUpdate = true
    }
  }

  /** Project the ray onto each parcel's tangent plane. The two axes of the drawn
   * quad include stretching along the path. Its transparent corners are not dust. */
  pick(aim: Vector3, toleranceRad: number): DustSample | undefined {
    if (!this.drawn.length) return undefined
    const positions = this.mesh.geometry.getAttribute("position")
    const colours = this.mesh.geometry.getAttribute("color")
    const corner = new Vector3(), centre = new Vector3(), delta = new Vector3()
    const across = new Vector3(), along = new Vector3()
    let best: DustSample | undefined
    let bestLight = 0
    for (let i = 0; i < this.drawn.length; i++) {
      const parcel = this.drawn[i]
      const v = 4 * i
      corner.fromBufferAttribute(positions, v)
      centre.fromBufferAttribute(positions, v + 3).add(corner).multiplyScalar(0.5)
      const depth = centre.dot(aim)
      if (depth <= 0) continue
      delta.copy(aim).multiplyScalar(centre.lengthSq() / depth).sub(centre)
      across.fromBufferAttribute(positions, v + 1).sub(corner)
      along.fromBufferAttribute(positions, v + 2).sub(corner)
      // Each side spans six half-maximum radii. Allow a few pixels for a thin filament.
      const width = across.length(), length = along.length()
      const x = delta.dot(across) / width, y = delta.dot(along) / length
      const margin = toleranceRad * centre.length()
      if ((x / (width / 2 + margin)) ** 2 + (y / (length / 2 + margin)) ** 2 > 1) continue
      const r2 = (6 * x / width) ** 2 + (6 * y / length) ** 2
      const light = (colours.getX(v) + colours.getY(v) + colours.getZ(v)) * 2 ** (-r2)
      if (light > bestLight) {
        best = parcel
        bestLight = light
      }
    }
    return best
  }

  dispose(): void {
    this.mesh.geometry.dispose()
    this.mesh.material.map?.dispose()
    this.mesh.material.dispose()
  }
}
