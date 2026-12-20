// node --import tsx scripts/project-trans-en-provence.ts
// Bake the witness's reading into editable angles. Neither the GEPAN's placement
// nor any 3D model is needed to play the resulting observation.
import { readFileSync, writeFileSync } from "node:fs"
import { Euler, Mesh, Vector3 } from "three"
import { groundOf, project, projectionModel } from "./projection-model.js"
import { BodyPlacement } from "../src/engine/interpretation/BodyPlacement.js"
import { fromSightingJson, type SightingRecordingJson } from "../src/engine/persistence/sightingJson.js"
import { Provenance } from "../src/engine/persistence/Provenance.js"
import { KeyframeCompletion } from "../src/engine/model/KeyframeCompletion.js"
import type { Keyframe } from "../src/engine/model/Keyframe.js"

const name = "observer-trans-en-provence"
const path = "public/demo-data/" + name + ".json"
const text = readFileSync(path, "utf8")
const file: SightingRecordingJson = JSON.parse(text)
const sighting = fromSightingJson(structuredClone(file))
const body = sighting.interpretation!.bodies[0]
const rad = Math.PI / 180

// The witness walks across terraces. Their flat tops raise the relief at both
// the eye and the landing site, as in SceneRenderer.groundYUnder.
const relief = groundOf(name)
const terraces = sighting.decor.filter(o => o.kind === "terrace").map(o => {
  const theta = -(o.headingDeg ?? 0) * rad
  return { ...o, cos: Math.cos(theta), sin: Math.sin(theta), level: relief.heightAt(o.eastM, o.northM) + o.sizeM!.heightM }
})
function elevation(east: number, north: number) {
  let y = relief.heightAt(east, north)
  for (const o of terraces) {
    const dx = east - o.eastM, dz = o.northM - north
    const x = Math.abs(dx * o.cos - dz * o.sin), z = Math.abs(dx * o.sin + dz * o.cos)
    const { widthM, lengthM } = o.sizeM!
    if (x > widthM / 2 || z > lengthM / 2) continue
    const f = Math.min(1, (widthM / 2 - x) / Math.min(10, widthM / 4))
    y += Math.max(0, o.level - y) * f * f * (3 - 2 * f)
  }
  return y
}
const origin = elevation(0, 0)
const ground = { heightAt: (east: number, north: number) => elevation(east, north) - origin }
const eyeAt = (t: number) => BodyPlacement.eyeOf(sighting, t, ground)!
const placement = new BodyPlacement(body, ground, eyeAt)
const { scene, centre, size } = await projectionModel(body.model.id!)
const parts = new Map<string, Vector3[]>()
scene.traverse(mesh => {
  if (!(mesh instanceof Mesh)) return
  const vertices = Array.from({ length: mesh.geometry.attributes.position.count }, (_, i) =>
    mesh.getVertexPosition(i, new Vector3()).applyMatrix4(mesh.matrixWorld).sub(centre).divide(size))
  parts.set(mesh.name, vertices)
})
const hull = "silhouette"
parts.set(hull, ["upper", "ledge", "lower"].flatMap(id => parts.get(id)!))
const titles = {
  silhouette: body.title,
  ledge: { fr: "Nervure", en: "Ridge", es: "Reborde", it: "Nervatura" },
  foot: { fr: "Pied", en: "Foot", es: "Pata", it: "Piede" },
  pod: { fr: "Ouverture", en: "Opening", es: "Abertura", it: "Apertura" }
}
const order = [hull, "ledge", ...[...parts.keys()].filter(id => /^(foot|pod)-/.test(id))]
const stop = body.track.find(k => k.present === false)!.t
const lift = body.track.findLast(k => k.onGround)!.t
const times = new Set([...body.track.map(k => k.t), stop - 1])
for (const k of sighting.observerTrack.allKeyframes) if (k.t < stop) times.add(k.t)
// The changing viewpoint matters even while the craft is stationary.
for (let t = 4500; t < 16500; t += 250) times.add(t)
const frames: Keyframe[] = []
for (const t of [...times].sort((a, b) => a - b)) {
  const at = Math.min(t, stop - 1)
  const eye = eyeAt(at), state = placement.at(at)!
  const { widthM, heightM, lengthM } = state.sizeM
  const scale = new Vector3(widthM, heightM, lengthM)
  const { headingDeg, pitchDeg, rollDeg } = state.attitude
  const rotation = new Euler(pitchDeg * rad, -headingDeg * rad, -rollDeg * rad, "YXZ")
  const offset = new Vector3(state.eastM - eye.eastM, state.upM - eye.upM, eye.northM - state.northM)
  const below = offset.dot(new Vector3(0, 1, 0).applyEuler(rotation)) > heightM / 2 + offset.length() * .1
  const shapes: Keyframe["shapes"] = []
  for (const sourceId of order) {
    const part = sourceId.split("-")[0] as keyof typeof titles
    const underside = part === "pod" || part === "foot"
    if (underside && t < lift) continue
    const cloud = parts.get(sourceId)!.map(v => v.clone().multiply(scale).applyEuler(rotation).add(offset))
    const outline = project(cloud, false)
    shapes.push({ sourceId, shape: {
      kind: "polygon", bounds: { x: 0, y: 0, width: 1, height: 1 }, ...outline, title: titles[part],
      color: part === hull ? state.appearance.color : part === "pod" ? "#383a3d" : "#4d5155",
      transparency: t >= stop || (underside && !below) ? 1 : 0, angle: 0, haloScale: 0, selected: false
    } })
  }
  frames.push({ t, shapes })
}
frames.push({ t: Provenance.within(file.durationSeconds!) * 1000, shapes: [] })
const keyframes = KeyframeCompletion.thin(structuredClone(frames))
const seen = new Set<string>()
for (const frame of keyframes) for (const { sourceId, shape } of frame.shapes) {
  for (const key of ["aim", "angular"] as const) {
    if (shape[key]) Object.assign(shape, { [key]: { value: shape[key], basis: "fitted", ...(seen.has(sourceId) ? {} : {
      rationale: {
        fr: "Projection de la reconstitution de la déposition de Renato Nicolaï avec le relief, les restanques et le déplacement du témoin. Les angles ne sont pas mesurés.",
        en: "Projected from the reconstruction of Renato Nicolaï’s statement using the terrain, terraces and witness movement. The angles were not measured."
      }
    }) } })
  }
  seen.add(sourceId)
}
const timeline = { keyframes, order, groups: [{ id: "engin", title: body.title, members: order }] }
const restored = fromSightingJson({ ...file, witnessReading: undefined, timeline } as SightingRecordingJson)
if (restored.loadIssues.length) throw new Error(JSON.stringify(restored.loadIssues.slice(0, 3)))
for (const { t, shapes } of frames) for (const { sourceId, shape } of shapes) {
  const actual = restored.timeline.getInterpolatedShapeAt(t, sourceId)!
  if (actual.transparency !== shape.transparency || actual.aim?.azimuthDeg !== shape.aim?.azimuthDeg) throw new Error(sourceId + " at " + t)
}
// Preserve the recording's compact decor and write one line per sample.
const samples = keyframes.map(frame => JSON.stringify(frame)).join(",\n      ")
const encoded = JSON.stringify({ ...timeline, keyframes: "__samples__" }, null, 2).replaceAll("\n", "\n  ")
  .replace('"__samples__"', "[\n      " + samples + "\n    ]")
writeFileSync(path, text.slice(0, text.indexOf('  "timeline":')) + '  "timeline": ' + encoded + ',\n' + text.slice(text.indexOf('  "observerTrack":')))
