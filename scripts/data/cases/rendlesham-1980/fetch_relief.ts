/**
 * Writes relief.json, the ground of the Rendlesham case as the scene draws it (AWS Terrain Tiles, Terrarium encoding, zoom 14): metres above
 * the sea every 10 m, east and north of the East Gate of RAF Woodbridge. The directions of what stands on the ground are worked out with it.
 * Run with: node --import tsx scripts/data/cases/rendlesham-1980/fetch_relief.ts
 */
import { execFileSync } from "node:child_process"
import { writeFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { PngPixels } from "../../../PngPixels.js"

class ReliefFetch {
  static readonly GATE = { lat: 52.090096, lng: 1.427525 }
  static readonly ZOOM = 14
  static readonly STEP_M = 10
  static readonly FROM = { e: 900, n: -420 }
  static readonly COLUMNS = 151
  static readonly ROWS = 61
  private static readonly tiles = new Map<string, Uint8Array>()

  private static tile(x: number, y: number): Uint8Array {
    const key = `${x}/${y}`
    if (!ReliefFetch.tiles.has(key)) {
      const png = execFileSync("curl", ["-s", "--fail", "-m", "60", `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${ReliefFetch.ZOOM}/${key}.png`], { maxBuffer: 1 << 24 })
      ReliefFetch.tiles.set(key, PngPixels.decode(png.buffer.slice(png.byteOffset, png.byteOffset + png.byteLength) as ArrayBuffer).rgba)
    }
    return ReliefFetch.tiles.get(key)!
  }

  private static pixel(px: number, py: number): number {
    const rgba = ReliefFetch.tile(Math.floor(px / 256), Math.floor(py / 256))
    const i = ((py % 256) * 256 + (px % 256)) * 4
    return rgba[i]! * 256 + rgba[i + 1]! + rgba[i + 2]! / 256 - 32768
  }

  static height(lat: number, lng: number): number {
    const size = 256 * 2 ** ReliefFetch.ZOOM
    const x = (lng + 180) / 360 * size - 0.5
    const phi = lat * Math.PI / 180
    const y = (1 - Math.asinh(Math.tan(phi)) / Math.PI) / 2 * size - 0.5
    const [x0, y0] = [Math.floor(x), Math.floor(y)]
    const [fx, fy] = [x - x0, y - y0]
    const at = ReliefFetch.pixel
    return (at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy
  }

  static write(): void {
    const { GATE, STEP_M, FROM, COLUMNS, ROWS } = ReliefFetch
    const perLng = 111320 * Math.cos(GATE.lat * Math.PI / 180)
    const rows = Array.from({ length: ROWS }, (_, r) => Array.from({ length: COLUMNS }, (_, c) =>
      Number(ReliefFetch.height(GATE.lat + (FROM.n + r * STEP_M) / 111320, GATE.lng + (FROM.e + c * STEP_M) / perLng).toFixed(1))))
    writeFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "relief.json"),
      `{ "source": "AWS Terrain Tiles (Terrarium, zoom ${ReliefFetch.ZOOM})", "stepM": ${STEP_M}, "fromE": ${FROM.e}, "fromN": ${FROM.n}, "rows": [\n${rows.map(row => JSON.stringify(row)).join(",\n")}\n] }\n`)
    const at = (e: number, n: number) => rows[Math.round((n - FROM.n) / STEP_M)]![Math.round((e - FROM.e) / STEP_M)]
    console.log("along the walk:", Array.from({ length: 24 }, (_, i) => `${1000 + i * 60}:${at(1000 + i * 60, -100 - i * 6)}`).join(" "))
    console.log("lighthouse:", ReliefFetch.height(52.083858, 1.574242).toFixed(1))
  }
}

ReliefFetch.write()
