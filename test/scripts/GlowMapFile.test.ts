import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { gunzipSync } from "node:zlib"
import { describe, expect, it } from "vitest"
import { MilkyWay } from "../../src/engine/astronomy/MilkyWay.js"
import { ZodiacalLight } from "../../src/engine/astronomy/ZodiacalLight.js"
import { GlowMapFile } from "../../src/engine/astronomy/GlowMapFile.js"

const MAP_FILE = resolve(process.cwd(), "src/assets/sky-glows.bin.gz")
const shipped = GlowMapFile.decode(new Uint8Array(gunzipSync(readFileSync(MAP_FILE))))

/** Magnitudes between two brightnesses. */
const apart = (a: number, b: number) => Math.abs(2.5 * Math.log10(a / b))

/** The worst of each map against the walk of today's model: a thousandth of a magnitude is what half floats keep. */
const worstAgainstWalk = (shippedMap: Float32Array, walkedMap: Float32Array) => {
  let worst = 0
  walkedMap.forEach((value, at) => { worst = Math.max(worst, apart(shippedMap[at], value)) })
  return worst
}

/** Two thousand directions, half of them near the plane where the edges are: the median and the worst, in magnitudes. */
const readAgainstModel = (read: (a: number, b: number) => number, model: (a: number, b: number) => number, longitudeSpan: number) => {
  let seed = 1
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const errors: number[] = []
  for (let i = 0; i < 2000; i++) {
    const a = random() * longitudeSpan
    const b = i % 2 ? (random() - 0.5) * 20 : Math.asin(2 * random() - 1) * 180 / Math.PI
    errors.push(apart(read(a, b), model(a, b)))
  }
  errors.sort((x, y) => x - y)
  return { median: errors[1000], worst: errors[1999] }
}

describe("the maps of the two glows as the site ships them", () => {
  it("are the models', as they walk today: run npm run build:sky-glows again if this fails", () => {
    const galaxy = new MilkyWay()
    galaxy.walk(MilkyWay.LATITUDE_STEPS)
    const dust = new ZodiacalLight()
    dust.walk(ZodiacalLight.LATITUDE_STEPS)
    expect(worstAgainstWalk(shipped.galaxy.map, galaxy.map)).toBeLessThan(0.001)
    expect(worstAgainstWalk(shipped.dust.map, dust.map)).toBeLessThan(0.001)
  })

  it("answer for any direction as the models do, to a few thousandths of a magnitude", () => {
    const galaxy = new MilkyWay()
    const band = readAgainstModel((l, b) => shipped.galaxy.mappedS10(l, b), (l, b) => galaxy.surfaceBrightnessS10(l, b), 360)
    expect(band.median).toBeLessThan(0.001)
    expect(band.worst).toBeLessThan(0.02)
    const dust = new ZodiacalLight()
    // From eleven degrees of the Sun: no sky dark enough to ask is closer to it than that (a Sun six degrees under the horizon, and a
    // sweep that looks no lower than five above it, see SkyGlowVisibility). Within six degrees of the Sun and one of the ecliptic, where
    // the glow is the steepest, the map is up to a tenth of a magnitude off: inside a glare no eye looks into.
    const cone = readAgainstModel((gap, b) => shipped.dust.mappedS10(11 + gap, b), (gap, b) => dust.surfaceBrightnessS10(11 + gap, b), 169)
    expect(cone.median).toBeLessThan(0.001)
    expect(cone.worst).toBeLessThan(0.02)
  })

  it("keep three figures of every value through their half floats", () => {
    for (const value of [0.2639, 1, 3.14159, 6.266, 140]) expect(GlowMapFile.fromHalf(GlowMapFile.toHalf(value)) / value).toBeCloseTo(1, 3)
  })

  it("are refused when they are not the two glows' size", () => {
    expect(() => GlowMapFile.decode(new Uint8Array(20))).toThrow()
    expect(() => MilkyWay.fromMap(new Float32Array(10))).toThrow()
    expect(() => ZodiacalLight.fromMap(new Float32Array(10))).toThrow()
  })
})
