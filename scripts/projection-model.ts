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
