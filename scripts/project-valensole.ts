// node --import tsx scripts/project-valensole.ts
// Bake the animated meshes into the angular shape tracks of the two Valensole accounts.
import { readFileSync, writeFileSync } from "node:fs"
import { AnimationMixer, Euler, LoopOnce, Mesh, Vector3 } from "three"
import { groundOf, projectionModel } from "./projection-model.js"
import { BodyPlacement, type BodyState, type LocalPoint } from "../src/engine/interpretation/BodyPlacement.js"
import { BodyConfrontation } from "../src/engine/interpretation/BodyConfrontation.js"
import { fromSightingJson, type SightingRecordingJson } from "../src/engine/persistence/sightingJson.js"
import { KeyframeCompletion } from "../src/engine/model/KeyframeCompletion.js"
import type { Keyframe } from "../src/engine/model/Keyframe.js"
import type { Shape } from "../src/engine/shape/Shape.js"

const rad = Math.PI / 180
const round = (n: number) => +n.toFixed(5)
const legs = Array.from({ length: 6 }, (_, i) => "pied-" + (i + 1))
const craftParts = [...legs, "pivot", "ufo-1", "coupole"]
const labels: Record<string, string[]> = {
  "ufo-1": ["Engin", "Craft", "Nave", "Veicolo"],
  coupole: ["Coupole transparente", "Transparent dome", "Cúpula transparente", "Cupola trasparente"],
  pivot: ["Tube central", "Central tube", "Tubo central", "Tubo centrale"]
}
function part(id: string) {
  const n = id.slice(-1)
  const [fr, en, es, it] = labels[id] ?? ["Pied " + n, "Leg " + n, "Pata " + n, "Zampa " + n]
  return { fr, en, es, it }
}

async function animatedModel(id: string, craft: boolean) {
  const { scene, animations, centre, size } = await projectionModel(id)
  const mixer = new AnimationMixer(scene)
  const actions = animations.map(clip => {
    const action = mixer.clipAction(clip).setLoop(LoopOnce, 1).play()
    action.clampWhenFinished = action.paused = true
    return action
  })
  const meshes = new Map<string, Mesh[]>()
  scene.traverse(node => {
    if (!(node instanceof Mesh)) return
    const name = craft ? node.name.replace(/^(leg|pad)-/, "pied-").replace("cupola", "coupole").replace("hull", "ufo-1") : "figure"
    if (!meshes.has(name)) meshes.set(name, [])
    meshes.get(name)!.push(node)
  })
  const rotor = scene.getObjectByName("legs")
  return (state: BodyState, eye: LocalPoint, parts: string[]) => {
    for (const action of actions) {
      const clip = action.getClip()
      action.time = (state.motions?.[clip.name] ?? 0) * clip.duration
    }
    mixer.update(0)
    if (rotor) rotor.rotation.y = -(state.turns?.legs ?? 0) * rad
    scene.updateMatrixWorld(true)
    const { widthM, heightM, lengthM } = state.sizeM
    const scale = new Vector3(widthM, heightM, lengthM).divide(size)
    const { headingDeg, pitchDeg, rollDeg } = state.attitude
    const rotation = new Euler(pitchDeg * rad, -headingDeg * rad, -rollDeg * rad, "YXZ")
    const offset = new Vector3(state.eastM - eye.eastM, state.upM - eye.upM, eye.northM - state.northM)
    return parts.map(sourceId => {
      const cloud: Vector3[] = []
      for (const mesh of meshes.get(craft ? sourceId : "figure")!) {
        for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
          const v = mesh.getVertexPosition(i, new Vector3()).applyMatrix4(mesh.matrixWorld)
          cloud.push(v.sub(centre).multiply(scale).applyEuler(rotation).add(offset))
        }
      }
      return { sourceId, ...project(cloud, !craft) }
    })
  }
}

// Work in the tangent plane of each part so a raised, off-axis craft follows the
// same sky directions as the 3D model when the witness pans or changes zoom.
function project(cloud: Vector3[], figure: boolean) {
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

for (const name of ["observer-valensole-pv-1965-07-02", "observer-valensole"]) {
  const path = "public/demo-data/" + name + ".json"
  const file: SightingRecordingJson = JSON.parse(readFileSync(path, "utf8"))
  // Expand walk, turn, crouch, rise, spin, ride and vanish with the playback engine.
  const sighting = fromSightingJson(structuredClone(file))
  const ground = groundOf(file.snapshots!.relief!.src!.replace(".relief.zip", ""))
  const eyeAt = (t: number) => BodyPlacement.eyeOf(sighting, t, ground)!
  const end = file.durationSeconds! * 1000
  const frames = new Map<number, Keyframe>()
  const extra: string[] = []
  const checks: { t: number, id: string, shape: Shape }[] = []
  const original = file.timeline.keyframes[0].shapes
  for (const body of sighting.interpretation!.bodies) {
    const craft = body.id === "craft"
    const ids = craft ? craftParts : ["silhouette-" + body.id]
    if (!craft) extra.push(...ids)
    const raw = file.witnessReading!.bodies!.find(b => b.id === body.id)!
    raw.explains = craft ? ["ufo-1"] : ids
    const placement = new BodyPlacement(body, ground, eyeAt)
    const projectAt = await animatedModel(body.model.id!, craft)
    const stop = body.track.find(k => k.present === false)!.t
    const times = new Set([0, stop - 1, stop])
    for (const k of body.track) times.add(k.t)
    for (const e of file.events ?? []) {
      if (!e.until || e.t >= stop || (e.eventType !== "walk" && e.who?.split("/")[0] !== body.id)) continue
      if (e.eventType === "ride") continue // Already expanded into the carrier’s keyframes.
      const step = e.eventType === "walk" ? 500 : e.eventType === "spin" ? 50 : 100
      for (let t = e.t; t <= e.until; t += step) times.add(t)
      times.add(e.until)
    }
    for (const t of [...times].sort((a, b) => a - b)) {
      const at = Math.min(t, stop - 1)
      const state = placement.at(at)!
      const frame = frames.get(t) ?? { t, shapes: [] }
      for (const { sourceId, ...projection } of projectAt(state, eyeAt(at), ids)) {
        const style = original.find(s => s.sourceId === sourceId)?.shape
        const title = craft ? part(sourceId) : raw.title
        const hidden = t >= stop || (sourceId === "pivot" && state.motions?.["pivot-retract"] === 1)
        const shape: Shape = {
          kind: "polygon", bounds: { x: 0, y: 0, width: 1, height: 1 }, ...projection, title,
          color: style?.color ?? (sourceId === "coupole" ? "#cfd6da" : legs.includes(sourceId) || sourceId === "pivot" ? "#8d8779" : state.appearance.color),
          transparency: hidden ? 1 : sourceId === "coupole" ? .45 : 0,
          angle: 0, haloScale: 0, selected: false
        }
        frame.shapes.push({ sourceId, shape })
        checks.push({ t, id: sourceId, shape: { ...shape } })
      }
      frames.set(t, frame)
    }
  }
  frames.set(end, { t: end, shapes: [] })
  const order = [...legs, "pivot", ...extra.filter(id => id.endsWith("passager")), "ufo-1", "coupole", ...extra.filter(id => !id.endsWith("passager"))]
  const keyframes = KeyframeCompletion.thin([...frames.values()].sort((a, b) => a.t - b.t))
  for (const { t, shapes } of keyframes) for (const { shape } of shapes) {
    for (const field of ["aim", "angular"] as const) {
      if (shape[field]) Object.assign(shape, { [field]: { value: shape[field], basis: "fitted", ...(t ? {} : {
        rationale: { fr: "Projection de la lecture 3D de Maurice Masse avec le relief de Valensole et le déplacement du témoin.",
          en: "Projected from Maurice Masse's 3D reading using the Valensole terrain and the witness's movement." }
      }) } })
    }
  }
  const result = { ...file, timeline: { ...file.timeline, order, keyframes } }
  const restored = fromSightingJson({ ...structuredClone(result), witnessReading: undefined } as SightingRecordingJson)
  if (restored.loadIssues.length) throw new Error(JSON.stringify(restored.loadIssues.slice(0, 3)))
  for (const { t, id, shape } of checks) {
    const actual = restored.timeline.getInterpolatedShapeAt(t, id)!
    if (!(BodyConfrontation.separationDeg(actual.aim!, shape.aim!) < .0001) || actual.transparency !== shape.transparency) {
      throw new Error(id + " at " + t)
    }
  }
  console.log(name, order.length, "forms,", keyframes.length, "frames,", checks.length, "checked projections")
  // One line per sample keeps the motion data compact and the rest of the file readable.
  const indent = name.endsWith("07-02") ? 2 : 1
  const text = JSON.stringify({ ...result, timeline: { ...result.timeline, keyframes: "__samples__" } }, null, indent)
  const pad = " ".repeat(3 * indent)
  const samples = keyframes.map(frame => JSON.stringify(frame)).join(",\n" + pad)
  writeFileSync(path, text.replace('"__samples__"', "[\n" + pad + samples + "\n" + " ".repeat(2 * indent) + "]") + "\n")
}
