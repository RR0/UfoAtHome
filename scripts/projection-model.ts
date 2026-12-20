import { readFileSync } from "node:fs"
import { unzipSync } from "fflate"
import { Box3, Vector3 } from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import { localMetersToGeo } from "../src/render3d/terrain/GeoProjection.js"
import { ReliefAnnex, SnapshotElevationProvider } from "../src/render3d/terrain/snapshot/ReliefAnnex.js"

// Load geometry and animation only, normalized just as in BodySystem.fit.
export async function projectionModel(id: string) {
  // Three's FileLoader reports progress for embedded glTF buffers even in Node.
  if (!globalThis.ProgressEvent) Object.assign(globalThis, { ProgressEvent: Event })
  const catalog = JSON.parse(readFileSync("public/models/index.json", "utf8"))
  const model = catalog.models.find((m: { id: string }) => m.id === id)
  const bytes = readFileSync("public/models/" + model.file)
  const loader = new GLTFLoader().register(parser => ({
    name: "geometryOnly",
    async beforeRoot() { parser.json.materials = parser.json.materials.map(() => ({})) }
  }))
  const { scene, animations } = await loader.parseAsync(Uint8Array.from(bytes).buffer, "")
  scene.rotation.y = -model.headingOffsetDeg * Math.PI / 180
  scene.updateMatrixWorld(true)
  const box = new Box3().setFromObject(scene)
  const centre = box.getCenter(new Vector3()), size = box.getSize(new Vector3())
  return { scene, animations, centre, size }
}

export function groundOf(name: string) {
  const [patch] = ReliefAnnex.decode(unzipSync(readFileSync("public/demo-data/" + name + ".relief.zip"))).patches
  const elevation = (east: number, north: number) => {
    const { lat, lng } = localMetersToGeo(east, -north, patch.lat, patch.lng)
    return SnapshotElevationProvider.resample(patch.grid, { north: lat, south: lat, west: lng, east: lng }, { width: 1, height: 1 }).heights[0]
  }
  const origin = elevation(0, 0)
  return { heightAt: (east: number, north: number) => elevation(east, north) - origin }
}

const rad = Math.PI / 180
const round = (n: number) => +n.toFixed(5)

// Work in the tangent plane of each part so a raised, off-axis craft follows the
// same sky directions as the 3D model when the witness pans or changes zoom.
export function project(cloud: Vector3[], figure: boolean) {
  const forward = new Vector3()
  for (const p of cloud) forward.add(p)
  forward.normalize()
  const right = forward.clone().cross(new Vector3(0, 1, 0)).normalize()
  const down = forward.clone().cross(right)
  const plane = cloud.map(p => {
    const depth = p.dot(forward)
    return { x: p.dot(right) / depth, y: p.dot(down) / depth }
  })
  const xs = plane.map(p => p.x), ys = plane.map(p => p.y)
  const x = Math.min(...xs), y = Math.min(...ys)
  const w = Math.max(...xs) - x, h = Math.max(...ys) - y
  const centre = forward.addScaledVector(right, x + w / 2).addScaledVector(down, y + h / 2).normalize()
  const aim = { azimuthDeg: round((360 + Math.atan2(centre.x, -centre.z) / rad) % 360), altitudeDeg: round(Math.asin(centre.y) / rad) }
  const angular = { widthDeg: round((Math.atan(x + w) - Math.atan(x)) / rad), heightDeg: round((Math.atan(y + h) - Math.atan(y)) / rad) }
  const points = plane.map(p => ({ x: (p.x - x) / w, y: (p.y - y) / h }))
  // Fixed vertex counts keep silhouettes interpolable as a figure stands and turns.
  if (figure) {
    const rows = Array.from({ length: 20 }, () => [] as number[])
    for (const p of points) rows[Math.min(rows.length - 1, Math.floor(p.y * rows.length))].push(p.x)
    const edge = (outer: (...values: number[]) => number) => rows.map((row, i) => ({
      x: round(row.length ? outer(...row) : .5), y: round(i / (rows.length - 1))
    }))
    return { aim, angular, points: [...edge(Math.min), ...edge(Math.max).reverse()] }
  }
  const count = cloud.length > 1000 ? 24 : 10
  const outline = Array.from({ length: count }, (_, i) => {
    const a = i * Math.PI * 2 / count
    const dx = Math.cos(a), dy = Math.sin(a)
    const p = points.reduce((best, p) => (p.x - best.x) * dx + (p.y - best.y) * dy > 0 ? p : best)
    return { x: round(p.x), y: round(p.y) }
  })
  return { aim, angular, points: outline }
}
