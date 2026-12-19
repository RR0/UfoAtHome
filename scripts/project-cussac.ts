// Run with node --import tsx scripts/project-cussac.ts from the repository root.
// Bake the two independent witness readings into editable angular tracks, offline.
import { readFileSync, writeFileSync } from "node:fs"
import { unzipSync } from "fflate"
import { Box3, Mesh, Vector3 } from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import { BodyConfrontation } from "../src/engine/interpretation/BodyConfrontation.js"
import { BodyPlacement, type BodyState, type LocalPoint } from "../src/engine/interpretation/BodyPlacement.js"
import { fromSightingJson, type SightingRecordingJson } from "../src/engine/persistence/sightingJson.js"
import { Provenance } from "../src/engine/persistence/Provenance.js"
import { KeyframeCompletion } from "../src/engine/model/KeyframeCompletion.js"
import type { Keyframe } from "../src/engine/model/Keyframe.js"
import type { Shape } from "../src/engine/shape/Shape.js"
import { localMetersToGeo } from "../src/render3d/terrain/GeoProjection.js"
import { ReliefAnnex, SnapshotElevationProvider } from "../src/render3d/terrain/snapshot/ReliefAnnex.js"

const round = (v: number) => +v.toFixed(5)
const folder = "public/demo-data/"

// Reuse the model's real outline. No image, texture or WebGL context is needed.
async function modelVertices() {
  const catalog = JSON.parse(readFileSync("public/models/index.json", "utf8"))
  const model = catalog.models.find((m: { id: string }) => m.id === "ufoathome-cussac-being")
  const bytes = readFileSync("public/models/" + model.file)
  const loader = new GLTFLoader().register(parser => ({
    name: "geometryOnly",
    async beforeRoot() { parser.json.materials = parser.json.materials.map(() => ({})) }
  }))
  const { scene } = await loader.parseAsync(Uint8Array.from(bytes).buffer, "")
  // Same heading and unit box as BodySystem.fit.
  scene.rotation.y = -model.headingOffsetDeg * Math.PI / 180
  scene.updateMatrixWorld(true)
  const box = new Box3().setFromObject(scene)
  const centre = box.getCenter(new Vector3()), size = box.getSize(new Vector3())
  const vertices: Vector3[] = []
  scene.traverse(mesh => {
    if (!(mesh instanceof Mesh)) return
    const position = mesh.geometry.attributes.position
    for (let i = 0; i < position.count; i++) {
      vertices.push(new Vector3().fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld).sub(centre).divide(size))
    }
  })
  return vertices
}

const vertices = await modelVertices()

// The four figures keep their pose. Take the horizontal extent of the projected
// mesh in thin bands so the head, shoulders and feet survive as an editable polygon.
function silhouette(state: BodyState, eye: LocalPoint) {
  const { widthM, heightM, lengthM } = state.sizeM
  const heading = state.attitude.headingDeg * Math.PI / 180
  const forward = new Vector3(state.eastM - eye.eastM, state.upM - eye.upM, eye.northM - state.northM).normalize()
  const right = forward.clone().cross(new Vector3(0, 1, 0)).normalize()
  const down = forward.clone().cross(right)
  const cloud = vertices.map(vertex => {
    const v = vertex.clone().multiply(new Vector3(widthM, heightM, lengthM)).applyAxisAngle(new Vector3(0, 1, 0), -heading)
    return { x: v.dot(right), y: v.dot(down) }
  })
  const xs = cloud.map(p => p.x), ys = cloud.map(p => p.y)
  const left = Math.min(...xs), top = Math.min(...ys)
  const width = Math.max(...xs) - left, height = Math.max(...ys) - top
  const rows = Array.from({ length: 20 }, () => [] as number[])
  for (const p of cloud) rows[Math.min(rows.length - 1, Math.floor((p.y - top) / height * rows.length))].push((p.x - left) / width)
  const bands = rows.map((row, i) => ({ row, y: round(i / (rows.length - 1)) })).filter(({ row }) => row.length)
  return [...bands.map(({ row, y }) => ({ x: round(Math.min(...row)), y })),
    ...bands.reverse().map(({ row, y }) => ({ x: round(Math.max(...row)), y }))]
}

function groundOf(name: string) {
  const [patch] = ReliefAnnex.decode(unzipSync(readFileSync(folder + name + ".relief.zip"))).patches
  const elevation = (east: number, north: number) => {
    const { lat, lng } = localMetersToGeo(east, -north, patch.lat, patch.lng)
    return SnapshotElevationProvider.resample(patch.grid, { north: lat, south: lat, west: lng, east: lng }, { width: 1, height: 1 }).heights[0]
  }
  const origin = elevation(0, 0)
  return { heightAt: (east: number, north: number) => elevation(east, north) - origin }
}

for (const name of ["observer-cussac", "observer-cussac-anne-marie"]) {
  const path = folder + name + ".json"
  const file: SightingRecordingJson = JSON.parse(readFileSync(path, "utf8"))
  const sighting = fromSightingJson(structuredClone(file))
  const ground = groundOf(name)
  const eyeAt = (t: number) => BodyPlacement.eyeOf(sighting, t, ground)!
  const frames = new Map<number, Keyframe>()
  const order: string[] = []
  const end = file.durationSeconds! * 1000
  frames.set(end, { t: end, shapes: [] })
  for (const body of file.witnessReading!.bodies!) {
    const sphere = body.id === "sphere"
    const sourceId = sphere ? "boule" : "silhouette-" + body.id.slice(-1)
    body.explains = [sourceId]
    order.push(sourceId)
    const plain = Provenance.strip(body).recording
    const placement = new BodyPlacement(plain, ground, eyeAt)
    const times = new Set(plain.track.map(key => key.t))
    // Preserve François's original brightness/halo animation and its timing.
    if (sphere && name === "observer-cussac") {
      for (const frame of file.timeline.keyframes) if (frame.shapes.some(s => s.sourceId === sourceId)) times.add(frame.t)
    }
    const stop = plain.track.at(-1)!.t
    if (sphere) {
      // Interpolating azimuth and altitude differs slightly from the 3D segment
      // between two helix samples. Subdivide only where that difference matters.
      const aimAt = (t: number) => BodyConfrontation.projectionOf(placement.at(t)!, eyeAt(t))!.aim
      const refine = (a: number, b: number) => {
        if (b - a < 2) return
        const m = Math.floor((a + b) / 2), f = (m - a) / (b - a)
        const start = aimAt(a), finish = aimAt(b)
        const linear = {
          azimuthDeg: start.azimuthDeg + (finish.azimuthDeg - start.azimuthDeg) * f,
          altitudeDeg: start.altitudeDeg + (finish.altitudeDeg - start.altitudeDeg) * f
        }
        if (BodyConfrontation.separationDeg(linear, aimAt(m)) <= .01) return
        times.add(m)
        refine(a, m)
        refine(m, b)
      }
      const keys = plain.track.filter(key => key.t < stop)
      keys.slice(1).forEach((key, i) => refine(keys[i].t, key.t))
    } else {
      const [, start, arrival] = plain.track
      for (let t = start.t; t < arrival.t; t += 200) times.add(t)
      times.add(stop - 1)
    }
    const points = sphere ? undefined : silhouette(placement.at(0)!, eyeAt(0))
    const n = body.id.slice(-1)
    const title = sphere ? { fr: "Sphère brillante", en: "Bright sphere", es: "Esfera brillante", it: "Sfera luminosa" }
      : { fr: "Silhouette " + n, en: "Silhouette " + n, es: "Silueta " + n, it: "Sagoma " + n }
    for (const t of [...times].sort((a, b) => a - b)) {
      const sample = Math.min(t, stop - 1)
      const state = placement.at(sample)!
      const { aim, angular } = BodyConfrontation.projectionOf(state, eyeAt(sample))!
      const old = sphere && name === "observer-cussac" ? sighting.timeline.getInterpolatedShapeAt(t, sourceId) : undefined
      const light = Math.log1p(state.appearance.luminanceCdM2) / Math.log1p(1.6e9)
      const shape: Shape = {
        ...(points ? { kind: "polygon", points } : { kind: "oval" }),
        title, bounds: { x: 0, y: 0, width: 1, height: 1 }, selected: false, angle: 0,
        aim: { azimuthDeg: round(aim.azimuthDeg), altitudeDeg: round(aim.altitudeDeg) },
        angular: { widthDeg: round(angular.widthDeg), heightDeg: round(angular.heightDeg) },
        color: old?.color ?? state.appearance.color,
        haloScale: old?.haloScale ?? (sphere ? round(1 + 5 * light) : 0),
        brightness: old?.brightness ?? (sphere ? round(.45 + .55 * light) : 0),
        transparency: t >= stop ? 1 : old?.transparency ?? state.appearance.transparency
      }
      const frame = frames.get(t) ?? { t, shapes: [] }
      frame.shapes.push({ sourceId, shape })
      frames.set(t, frame)
    }
  }
  const keyframes = KeyframeCompletion.thin([...frames.values()].sort((a, b) => a.t - b.t))
  for (const frame of keyframes) for (const { sourceId, shape } of frame.shapes) {
    // The loader derives the pixel box from the angles. Polygon points are in the initial unit box.
    // These are projections of a hypothesis, not independent evidence for testing it.
    for (const field of ["aim", "angular"] as const) {
      if (!shape[field]) continue
      Object.assign(shape, { [field]: { value: shape[field], basis: "fitted", ...(frame.t === 0 ? {
        rationale: { fr: "Projection de la lecture 3D du témoin depuis son point de vue, avec le relief de Cussac.",
          en: "Projected from the witness's 3D reading using their viewpoint and the Cussac terrain." }
      } : {}) } })
    }
    if (frame.t === 0) console.log(name, sourceId, JSON.stringify(Provenance.strip(shape).recording.aim))
  }
  // All five sources lie behind the same foreground hedge.
  for (const item of file.decor ?? []) {
    if (item.occludesSourceIds?.includes("boule")) item.occludesSourceIds = [...new Set([...item.occludesSourceIds, ...order])]
  }
  const result = { ...file, timeline: { ...file.timeline, order, keyframes } }
  const restored = fromSightingJson(structuredClone(result) as SightingRecordingJson)
  if (restored.loadIssues.length) throw new Error(JSON.stringify(restored.loadIssues))
  for (const id of order) {
    if (restored.timeline.getInterpolatedShapeAt(end, id)?.transparency !== 1) throw new Error("Still visible: " + id)
  }
  // Check intermediate playback positions too, not just the samples written above.
  for (const body of file.witnessReading!.bodies!) {
    const placement = new BodyPlacement(Provenance.strip(body).recording, ground, eyeAt)
    let error = 0
    for (let t = 0; t <= end; t += 20) {
      const state = placement.at(t)
      const shape = restored.timeline.getInterpolatedShapeAt(t, body.explains![0])!
      if (!state) {
        if (shape.transparency !== 1) throw new Error(body.id + " visible after departure at " + t)
        continue
      }
      const expected = BodyConfrontation.projectionOf(state, eyeAt(t))!
      error = Math.max(error, BodyConfrontation.separationDeg(expected.aim, shape.aim!))
    }
    if (!(error < .015)) throw new Error(body.id + " projection error: " + error)
    console.log(body.id, "maximum angular residual (deg)", round(error))
  }
  writeFileSync(path, JSON.stringify(result, null, 1) + "\n")
}
