// Shares the snapshot annexes that the recordings of one case took twice: its readings stand where its account stands, at its time, and
// take the same relief, imagery, roads, water and railways, invariants of the place and of the time. Each annex a recording names that
// holds what another recording of the same case already names for the same group is dropped, and the recording points at that one instead
// (snapshots.<group>.src). Never across cases: the ground of another case, even at the same place, is another time's (dictated 2026-11-29).
// A case is the recordings its case-*.json's events name; a recording no case names is a case of its own.
//
//   node scripts/snapshot/share-annexes.mjs [base…]
//
// With bases (file names without .json), only those recordings' annexes are shared; without, all of them. Prints what it did.
import { execFileSync } from "node:child_process"
import { createHash } from "node:crypto"
import { existsSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"

const folder = resolve(import.meta.dirname, "../../public/demo-data")
const asked = process.argv.slice(2)
const recordings = readdirSync(folder).filter(name => name.endsWith(".json")).sort()
/** The case each recording is one of, by its base name: the case's file, or its own name for one no case names. */
const caseOf = new Map()
for (const name of recordings.filter(file => /^case-.*\.json$/.test(file))) {
  try {
    for (const event of JSON.parse(readFileSync(resolve(folder, name), "utf8")).events ?? []) {
      if (typeof event.url === "string") caseOf.set(event.url.replace(/^.*\//, "").replace(/\.json$/, ""), name)
    }
  } catch {
    // not a case
  }
}
const caseKey = name => caseOf.get(name.replace(/\.json$/, "")) ?? name
/**
 * What an annex holds, as a hash: a zip's entries, names and bytes, not the zip itself, which carries the time each entry was written, so
 * that two takings of the same tiles are one annex.
 */
const hashOf = name => {
  const file = resolve(folder, name)
  const hash = createHash("sha256")
  if (name.endsWith(".zip")) {
    const entries = execFileSync("unzip", ["-Z1", file], { encoding: "utf8" }).split("\n").filter(Boolean).sort()
    for (const entry of entries) hash.update(entry).update(execFileSync("unzip", ["-p", file, entry], { maxBuffer: 1 << 30 }))
  } else if (/\.(roads|water|railways|crops)\.json$/.test(name)) {
    // What a vector annex holds, not how it was written: the same patches with the same items, whatever order Overpass gave them in. A
    // case's readings stand where its account stands, and its roads, water and railways are the account's (an invariant of the place).
    const annex = JSON.parse(readFileSync(file, "utf8"))
    const patches = annex.version === 2
      ? annex.patches.map(({ at, ...patch }) => ({ ...patch, items: at.map(place => annex.items[place]) }))
      : annex.patches
    const canonical = patches
      .map(({ lat, lng, radiusM, items }) => [Math.round(lat * 1e6), Math.round(lng * 1e6), Math.round(radiusM), items.map(item => JSON.stringify(item)).sort()])
      .sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2])
    hash.update(JSON.stringify(canonical))
  } else {
    hash.update(readFileSync(file))
  }
  return hash.digest("hex")
}

/** Every annex some recording names, by its bytes' hash, and the one name it keeps (see below). */
const kept = new Map()
const named = []
for (const name of recordings) {
  let json
  try {
    json = JSON.parse(readFileSync(resolve(folder, name), "utf8"))
  } catch {
    continue
  }
  if (!json?.snapshots || typeof json.snapshots !== "object") continue
  for (const [group, entry] of Object.entries(json.snapshots)) {
    if (typeof entry?.src !== "string" || !existsSync(resolve(folder, entry.src))) continue
    named.push({ name, group, src: entry.src })
  }
}
// The name an annex keeps: one a recording not being shared names first, so that a recording asked for points at an older annex rather
// than the other way round; then an account's rather than a reading's, which reads it.
const base = name => name.replace(/\.json$/, "")
const isAsked = name => asked.length === 0 || asked.includes(base(name))
const rank = ({ name }) => (isAsked(name) ? 2 : 0) + (name.startsWith("interpretation-") ? 1 : 0)
const hashes = new Map()
const hashed = src => hashes.get(src) ?? hashes.set(src, hashOf(src)).get(src)
// The same holding is one annex within one case and one group only: never another case's, never water taken for railways because both are empty.
const keyOf = ({ name, group, src }) => `${caseKey(name)}|${group}|${hashed(src)}`
const EXT = { relief: "relief.zip", imagery: "imagery.zip", map: "map.zip", roads: "roads.json", water: "water.json", railways: "railways.json", crops: "crops.json", decor: "decor.json", upperAir: "upper-air.json" }
/** Whether an annex is of the group that names it: only such a one is kept for others to point at. */
const ownGroup = ({ group, src }) => EXT[group] === undefined || src.endsWith(`.${EXT[group]}`)
for (const entry of [...named].filter(ownGroup).sort((a, b) => rank(a) - rank(b))) {
  const key = keyOf(entry)
  if (!kept.has(key)) kept.set(key, entry.src)
}

let dropped = 0
let saved = 0
const touched = new Map()
for (const { name, group, src } of named) {
  if (!isAsked(name)) continue
  const shared = kept.get(keyOf({ name, group, src }))
  if (!shared || shared === src) continue
  const text = touched.get(name) ?? readFileSync(resolve(folder, name), "utf8")
  touched.set(name, text.replaceAll(`"src":"${src}"`, `"src":"${shared}"`).replaceAll(`"src": "${src}"`, `"src": "${shared}"`))
  console.log(`${name} ${group}: ${src} → ${shared}`)
}
for (const [name, text] of touched) writeFileSync(resolve(folder, name), text)
// An annex no recording names any more is dropped.
const stillNamed = new Set()
for (const name of recordings) {
  try {
    const json = JSON.parse(readFileSync(resolve(folder, name), "utf8"))
    for (const entry of Object.values(json?.snapshots ?? {})) if (typeof entry?.src === "string") stillNamed.add(entry.src)
  } catch {
    // not a recording
  }
}
for (const { src } of named) {
  if (stillNamed.has(src) || !existsSync(resolve(folder, src))) continue
  saved += readFileSync(resolve(folder, src)).length
  unlinkSync(resolve(folder, src))
  dropped++
}
console.log(`${dropped} annexes dropped, ${(saved / 1e6).toFixed(1)} MB`)
