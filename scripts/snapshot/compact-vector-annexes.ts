/**
 * Rewrites the roads, water and railways annexes of public/demo-data from version 1 (every patch's items whole) to version 2 (each item
 * once, each patch the places of its own: see VectorAnnex), without asking anybody for anything: the same items, held once.
 *
 *     npx tsx scripts/snapshot/compact-vector-annexes.ts
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { VectorAnnex, type VectorAnnexData } from "../../src/render3d/terrain/snapshot/VectorAnnex.js"

const folder = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "public", "demo-data")
let before = 0
let after = 0
for (const name of readdirSync(folder).filter(file => /\.(roads|water|railways|crops)\.json$/.test(file)).sort()) {
  const file = path.join(folder, name)
  const text = readFileSync(file, "utf8")
  const annex = JSON.parse(text) as VectorAnnexData<unknown>
  if (annex.version !== 1) continue
  const { patches, version: _version, ...head } = annex
  const compact = JSON.stringify(VectorAnnex.of(head, patches))
  writeFileSync(file, compact)
  before += text.length
  after += compact.length
  if (text.length > 200_000) console.log(`${name}: ${(text.length / 1e6).toFixed(1)} → ${(compact.length / 1e6).toFixed(1)} MB`)
}
console.log(`all: ${(before / 1e6).toFixed(1)} → ${(after / 1e6).toFixed(1)} MB`)
