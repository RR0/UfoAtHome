import { MilkyWay } from "./MilkyWay.js"
import { ZodiacalLight } from "./ZodiacalLight.js"

/** The two glows of a dark sky, their maps made. */
export interface GlowModels {
  galaxy: MilkyWay
  dust: ZodiacalLight
}

/**
 * The maps of the Milky Way and of the zodiacal light as the site ships them (src/assets/sky-glows.bin.gz, made by
 * scripts/build-sky-glows.ts): every line of sight of both models walked once, at build time, rather than on every page that shows a
 * night sky.
 *
 * Walked in a page, they were some nine million steps: two seconds of a worker, or of the page's own thread where there is none, on each
 * page; and the editor's sky line, which reads both in six hundred directions each time it is stated, walked those too, a hundred and
 * forty milliseconds at every selection of an observation. Shipped, they are some fifty kilobytes, fetched once by the page, and ONLY
 * when a sky dark enough to show them asks (see SkyGlowMaps and the editor's glowClause): a daylight sighting does not download a Galaxy
 * it will not draw.
 *
 * One file for both, since nothing wants one without the other. Half floats, little-endian: the Galaxy's map, then the dust's, each row
 * after row from the south pole as their walk goes. Three significant figures, a thousandth of a magnitude. The models' own values,
 * before their anchor and before their floor is taken out (see MilkyWay.harvest), so that the scene's glows and the editor's sentence
 * come out of the same maps.
 */
export class GlowMapFile {
  /** Where the page finds it. */
  static readonly URL = new URL("../../assets/sky-glows.bin.gz", import.meta.url).href

  private static readonly GALAXY_VALUES = MilkyWay.LONGITUDE_STEPS * MilkyWay.LATITUDE_STEPS
  private static readonly DUST_VALUES = ZodiacalLight.LONGITUDE_STEPS * ZodiacalLight.LATITUDE_STEPS

  private static readonly cache = new Map<string, Promise<GlowModels | undefined>>()

  /** Both glows, their maps read from `url`, once per page; undefined when they could not be had, which the caller makes do without. */
  static load(url = GlowMapFile.URL): Promise<GlowModels | undefined> {
    let cached = GlowMapFile.cache.get(url)
    if (!cached) {
      cached = GlowMapFile.fetchMaps(url).catch(() => undefined)
      GlowMapFile.cache.set(url, cached)
    }
    return cached
  }

  static encode(models: GlowModels): Uint8Array {
    const values = [...models.galaxy.map, ...models.dust.map]
    const bytes = new Uint8Array(values.length * 2)
    const view = new DataView(bytes.buffer)
    values.forEach((value, at) => view.setUint16(at * 2, GlowMapFile.toHalf(value), true))
    return bytes
  }

  static decode(bytes: Uint8Array): GlowModels {
    const count = bytes.byteLength / 2
    if (count !== GlowMapFile.GALAXY_VALUES + GlowMapFile.DUST_VALUES) throw new Error(`${count} values are not the two glows' maps`)
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    const values = new Float32Array(count)
    for (let at = 0; at < count; at++) values[at] = GlowMapFile.fromHalf(view.getUint16(at * 2, true))
    return {
      galaxy: MilkyWay.fromMap(values.subarray(0, GlowMapFile.GALAXY_VALUES)),
      dust: ZodiacalLight.fromMap(values.subarray(GlowMapFile.GALAXY_VALUES))
    }
  }

  private static async fetchMaps(url: string): Promise<GlowModels | undefined> {
    const response = await fetch(url)
    if (!response.ok) return undefined
    let bytes = new Uint8Array(await response.arrayBuffer())
    // Gzipped on disk, and left so by a host that does not know to say so (see LunarReliefLoader).
    if (bytes[0] === 0x1f && bytes[1] === 0x8b) {
      if (typeof DecompressionStream === "undefined") return undefined
      const unpacked = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))
      bytes = new Uint8Array(await new Response(unpacked).arrayBuffer())
    }
    return GlowMapFile.decode(bytes)
  }

  /** IEEE 754 half precision, rounded to nearest. The values are positive and well inside its range. */
  static toHalf(value: number): number {
    const bits = new Uint32Array(new Float32Array([value]).buffer)[0]
    const sign = (bits >>> 16) & 0x8000
    const exponent = ((bits >>> 23) & 0xff) - 127 + 15
    const mantissa = bits & 0x7fffff
    if (exponent <= 0) return sign
    if (exponent >= 31) return sign | 0x7c00
    const half = sign | (exponent << 10) | (mantissa >>> 13)
    // Rounded on the thirteen bits dropped; a carry into the exponent is still the right number.
    return mantissa & 0x1000 ? half + 1 : half
  }

  static fromHalf(half: number): number {
    const sign = half & 0x8000 ? -1 : 1
    const exponent = (half >>> 10) & 0x1f
    const mantissa = half & 0x3ff
    if (exponent === 0) return sign * 2 ** -14 * (mantissa / 1024)
    if (exponent === 31) return mantissa ? Number.NaN : sign * Number.POSITIVE_INFINITY
    return sign * 2 ** (exponent - 15) * (1 + mantissa / 1024)
  }
}
