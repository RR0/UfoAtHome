import { DataTexture, Float32BufferAttribute, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, type BufferGeometry, type Vector3, type Mesh, type MeshLambertMaterial } from "three"
import type { DecorSurfaces } from "../engine/model/Decor.js"
import { StoneSurface } from "./StoneSurface.js"

export type WallFinish = NonNullable<DecorSurfaces["wall"]>
type Finish = Exclude<NonNullable<DecorSurfaces["ground" | "wall" | "floor"]>, "grass">

// A repeatable three-metre tile. The same scalar pattern also fits a bay of the facade atlas.
// All dimensions are fractions of a tile. The last row joins the first one.
function pattern(finish: Exclude<Finish, "slabs">, size: number): Uint8Array {
  let seed = 7243
  const random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296
  const grid = Float32Array.from({ length: 64 * 64 }, random)
  function noise(x: number, y: number, cells: number): number {
    const u = x * cells, v = y * cells
    const i = Math.floor(u), j = Math.floor(v)
    const a = i % cells, b = (i + 1) % cells
    const c = j % cells * 64, d = (j + 1) % cells * 64
    const s = u - i, t = v - j
    return (grid[c+a]*(1-s) + grid[c+b]*s)*(1-t) + (grid[d+a]*(1-s) + grid[d+b]*s)*t
  }
  const pixels = new Uint8Array(size * size)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x + .5) / size, v = (y + .5) / size
    const speck = random(), patch = noise(u, v, 8), fine = noise(u, v, 64)
    let shade: number
    switch (finish) {
      case "plaster": shade = .055 * speck + .026 * patch; break
      case "concrete": shade = .08 * speck + .09 * patch + .05 * fine + (speck < .012 ? .24 : 0); break
      case "rubble": {
        // Jittered, horizontally elongated cells. Wrap the sites, keeping distances continuous across tile edges.
        const sx = u * 9 + .32 * (fine - .5), sy = v * 15 + .44 * (fine - .5) + .36 * patch
        const ix = Math.floor(sx), iy = Math.floor(sy)
        let first = Infinity, second = Infinity, tone = 0
        for (let j = iy - 1; j <= iy + 1; j++) for (let i = ix - 1; i <= ix + 1; i++) {
          const site = (j + 15) % 15 * 64 + (i + 9) % 9
          const dx = i + .14 + .72 * grid[site] - sx
          const dy = j + .14 + .72 * grid[site + 16] - sy
          const d = dx * dx + dy * dy
          if (d < first) {
            second = first
            first = d
            tone = grid[site + 32]
          } else if (d < second) second = d
        }
        const joint = Math.max(0, 1 - (second - first) / .16)
        shade = Math.min(.9, .3 * tone + .13 * speck + .12 * fine + .17 * first + .56 * joint)
        break
      }
      case "leafLitter":
      case "dirt": shade = .15 * speck + .24 * patch + .22 * fine; break
      case "gravel": shade = .34 * speck + .12 * patch + .28 * fine; break
      default: {
        const wood = finish === "wood", brick = finish === "brick"
        const rows = wood ? 20 : brick ? 32 : 12
        const columns = wood ? 2 : brick ? 12 : 6
        const row = Math.floor(v * rows)
        const across = u * columns + (row % 2) * .5
        const block = grid[row * 64 + Math.floor(across) % columns]
        const joint = Math.min((across % 1) / columns, ((v * rows) % 1) / rows)
        const width = Math.max(.6 / size, wood ? .001 : brick ? .003 : .006)
        const grain = wood ? noise(u, v * 8, 32) : fine
        shade = .16 * block + .1 * grain + .07 * speck + .42 * Math.max(0, 1 - joint / width)
        break
      }
    }
    pixels[y * size + x] = Math.round(255 * (1 - shade))
  }
  if (finish === "leafLitter") {
    // Bake scattered leaves into the soil once. The folded halves catch light differently.
    const wrap = (v: number) => (v + size) % size
    for (let i = 0; i < 1450; i++) {
      const cx = Math.floor(random() * size), cy = Math.floor(random() * size)
      const angle = random() * Math.PI, c = Math.cos(angle), s = Math.sin(angle)
      const radius = (2 + 3 * random()) * size / 256, extent = Math.ceil(radius)
      const tone = 65 + random() * 175
      for (let y = -extent; y <= extent; y++) for (let x = -extent; x <= extent; x++) {
        const a = (x * c + y * s) / radius, b = (y * c - x * s) / radius
        if (a * a + 2.4 * Math.abs(b) < 1) pixels[wrap(cy + y) * size + wrap(cx + x)] = tone * (b < 0 ? .78 : 1)
      }
    }
  }
  return pixels
}

/** Shared surface detail for opaque shapes. Prepare only the finishes the scene uses. */
export class SurfaceTile {
  private static readonly tiles = new Map<Finish, DataTexture>()

  static texture(finish: Finish): DataTexture {
    if (finish === "slabs") return StoneSurface.texture()
    const known = this.tiles.get(finish)
    if (known) return known
    const size = 256
    const pixels = pattern(finish, size)
    const data = new Uint8Array(size * size * 4)
    for (let i = 0; i < pixels.length; i++) {
      data[4*i] = pixels[i]
      data[4*i+1] = finish === "wood" ? Math.round(.68 * pixels[i]) : pixels[i]
      data[4*i+2] = finish === "wood" ? Math.round(.4 * pixels[i]) : pixels[i]
      data[4*i+3] = 255
    }
    const map = new DataTexture(data, size, size)
    map.wrapS = map.wrapT = RepeatWrapping
    map.magFilter = LinearFilter
    map.minFilter = LinearMipmapLinearFilter
    map.generateMipmaps = true
    map.needsUpdate = true
    this.tiles.set(finish, map)
    return map
  }

  /** Paint before adding openings. The atlas is sRGB, whereas the tiles store linear reflectance. */
  static facade(finish: WallFinish, size: number): Uint8Array {
    return pattern(finish, size).map(value => Math.round(255 * Math.pow(value / 255, 1 / 2.2)))
  }

  static apply(mesh: Mesh, finish: Finish, scale?: Vector3, plan = false): void {
    const material = mesh.material as MeshLambertMaterial
    material.map = SurfaceTile.texture(finish)
    SurfaceTile.layOn(mesh.geometry, finish, scale, mesh.position, plan)
  }

  /** Project flat faces in local metres. A mound or continuous pavement uses one plan projection. */
  static layOn(geometry: BufferGeometry, finish: Finish, scale?: Vector3, offset?: Vector3, plan = false): void {
    if (finish === "slabs" && !scale && !offset) return StoneSurface.layOn(geometry)
    const tile = finish === "slabs" ? StoneSurface.SLAB_M * StoneSurface.SLABS : 3
    const p = geometry.getAttribute("position"), n = geometry.getAttribute("normal")
    const uv = new Float32BufferAttribute(new Float32Array(2 * p.count), 2)
    for (let i = 0; i < p.count; i++) {
      const x = (p.getX(i) + (offset?.x ?? 0)) * (scale?.x ?? 1)
      const y = (p.getY(i) + (offset?.y ?? 0)) * (scale?.y ?? 1)
      const z = (p.getZ(i) + (offset?.z ?? 0)) * (scale?.z ?? 1)
      const top = plan || Math.abs(n.getY(i)) > .7
      uv.setXY(i, (!top && Math.abs(n.getX(i)) > .7 ? z : x) / tile, (top ? z : y) / tile)
    }
    geometry.setAttribute("uv", uv)
  }
}
