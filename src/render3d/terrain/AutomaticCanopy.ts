import { type Mesh, type PerspectiveCamera, Quaternion, Vector3 } from "three"
import { geoToLocalMeters } from "./GeoProjection.js"
import type { WoodlandGrid } from "./Woodland.js"

interface Sample { x: number; y: number; z: number; cover: number }
type Steps = Generator<void, Mesh | undefined>
type Build = () => Mesh | Steps | undefined
interface Layer {
  steps?: Steps
  settling?: boolean
  opacity?: number
  samples: Sample[]
  build?: Build
  trees?: Mesh
  came?: boolean
  height: number
  lastEye: Vector3
  lastAim: Quaternion
  focal: number
  aspect: number
}

const layers = new WeakMap<Mesh, Layer>()
const eye = new Vector3(), point = new Vector3(), inverse = new Quaternion()

/** Keep a small, georeferenced sample of the forest. No atlas, canopy geometry
 * or full-resolution grid decoding until it can contribute to the view.
 * `built` is a canopy that came with its patch: shown at once as the view asks, with no fade. */
export function registerCanopy(patch: Mesh, grid: WoodlandGrid, lat: number, lng: number,
  radius: number, inner: number, prepare: () => Build, built?: Mesh): void {
  const { rows, cellM } = grid
  if (!Array.isArray(rows) || !rows.length || rows.length > 1024 || !(cellM > 0) || !Number.isFinite(cellM)) return
  const centre = geoToLocalMeters(grid.lat, grid.lng, lat, lng)
  const p = patch.geometry.attributes.position
  const side = Math.sqrt(p.count), last = side - 1
  const sx = last / (p.getX(last) - p.getX(0)), sz = last / (p.getZ(p.count - 1) - p.getZ(0))
  const samples: Sample[] = []
  const stride = Math.max(1, Math.ceil(rows.length / 64))
  for (let r = Math.floor(stride / 2); r < rows.length; r += stride) {
    if (typeof rows[r] !== "string") return
    const z = centre.z + (r + .5 - rows.length / 2) * cellM
    for (let c = Math.floor(stride / 2); c < rows.length; c += stride) {
      const x = centre.x + (c + .5 - rows.length / 2) * cellM
      const edge = Math.max(Math.abs(x), Math.abs(z))
      if (edge < inner || edge > radius * .79) continue
      const cover = parseInt(rows[r].slice(c * 2, c * 2 + 2), 16)
      if (!(cover >= 20 && cover <= 100)) continue
      const col = (x - p.getX(0)) * sx, row = (z - p.getZ(0)) * sz
      if (!(col >= 0 && col < last && row >= 0 && row < last)) continue
      const i = Math.floor(row) * side + Math.floor(col)
      const a = col % 1, b = row % 1
      const y = a + b <= 1
        ? (1 - a - b) * p.getY(i) + a * p.getY(i + 1) + b * p.getY(i + side)
        : (a + b - 1) * p.getY(i + side + 1) + (1 - a) * p.getY(i + side) + (1 - b) * p.getY(i + 1)
      if (Number.isFinite(y)) samples.push({ x, y, z, cover: cover / 100 })
    }
  }
  if (!samples.length) return
  layers.set(patch, {
    samples, ...(built ? { trees: built, came: true } : { build: prepare() }), height: inner > 0 ? 20 : 15, lastEye: new Vector3(), lastAim: new Quaternion(), focal: 0, aspect: 0
  })
}

/** How many pixels tall a stand must show. Sparse stands need more, because only a fraction of each cell contains crowns. */
const threshold = (cover: number) => 3 + 2 * Math.min(1, Math.max(0, (.4 - cover) / .1))

/** Called before drawing the main view, never for a mirrored camera. `pixels` is the height of the picture on the display, not of what is
 * drawn for it: the drawing gets coarser when the machine is late, and the woods must not go for that. */
export function updateCanopy(patch: Mesh | undefined, camera: PerspectiveCamera, pixels: number): boolean | undefined {
  if (!patch?.visible) return
  const layer = layers.get(patch)
  if (!layer) return
  const focal = pixels * .5 * camera.zoom / Math.tan(camera.fov * Math.PI / 360)
  eye.copy(camera.position).sub(patch.position)
  if (!layer.steps && !layer.settling && layer.focal === focal && layer.aspect === camera.aspect &&
    layer.lastEye.distanceToSquared(eye) < 4 && Math.abs(layer.lastAim.dot(camera.quaternion)) > .999999) return
  layer.focal = focal
  layer.aspect = camera.aspect
  layer.lastEye.copy(eye)
  layer.lastAim.copy(camera.quaternion)
  inverse.copy(camera.quaternion).invert()
  const tan = pixels / (2 * focal)
  let seen = 0, tallest = 0
  for (const s of layer.samples) {
    point.set(s.x, s.y, s.z).sub(eye).applyQuaternion(inverse)
    const apparent = focal * layer.height * s.cover / point.length() / threshold(s.cover)
    tallest = Math.max(tallest, apparent)
    if (point.z >= 0 || Math.abs(point.x) > -point.z * tan * camera.aspect ||
      Math.abs(point.y) > -point.z * tan + layer.height) continue
    // Taper samples at the field edge rather than abruptly changing the tallest.
    const weight = Math.min(1, 6 * (1 - Math.abs(point.x) / (-point.z * tan * camera.aspect)),
      6 * (1 - Math.abs(point.y) / (-point.z * tan + layer.height)))
    seen = Math.max(seen, apparent * weight)
  }
  // The stand that shows tallest decides, never the mean of them all: woods twenty kilometres away do not take away those at one.
  // They are prepared once one in view asks for it. Then turning the head does not change how they show.
  const ratio = layer.trees && seen > 0 ? tallest : seen
  // Prefetch just below the visible range, spreading CPU work over frames.
  if (ratio > .66 && layer.build) {
    const result = layer.build()
    layer.build = undefined
    if (result && "next" in result) layer.steps = result
    else layer.trees = result
  }
  if (layer.steps) {
    const deadline = performance.now() + 2
    do {
      const result = layer.steps.next()
      if (result.done) {
        layer.trees = result.value
        layer.steps = undefined
        break
      }
    } while (performance.now() < deadline)
    if (layer.steps) return true
  }
  if (!layer.trees) {
    if (!layer.build) layers.delete(patch)
    return
  }
  const t = Math.min(1, Math.max(0, (ratio - .88) / .52))
  const target = t * t * (3 - 2 * t)
  // Trees that came with their patch take over from those of the last one: they do not fade in.
  const previous = layer.opacity ?? (layer.came ? target : 0)
  // Limit a sudden FOV change as well as a continuously moving zoom.
  const opacity = Math.max(previous - .045, Math.min(previous + .045, target))
  layer.opacity = opacity
  layer.settling = opacity !== target
  const fade = layer.trees.userData.canopyFade
  if (fade) fade.value = opacity
  layer.trees.visible = opacity > 0
  return layer.settling
}
