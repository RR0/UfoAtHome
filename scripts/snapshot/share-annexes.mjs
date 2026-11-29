// Shares the snapshot annexes that recordings of public/demo-data took twice: a case's readings take the same relief, imagery and map as
// the account they read, byte for byte. Each annex a recording names that is identical to one another recording already names is dropped,
// and the recording points at that one instead (snapshots.<group>.src), as the variants of a place already do.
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
for (const { src } of [...named].sort((a, b) => rank(a) - rank(b))) {
  const hash = hashed(src)
  if (!kept.has(hash)) kept.set(hash, src)
}

let dropped = 0
let saved = 0
const touched = new Map()
for (const { name, group, src } of named) {
  if (!isAsked(name)) continue
  const shared = kept.get(hashed(src))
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
