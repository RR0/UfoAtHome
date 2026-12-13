import type { GeoBounds } from "../../../render3d/terrain/GeoBounds.js"
import type { RoadProvider, RoadsAsked, RoadWay } from "../../../render3d/terrain/RoadProvider.js"

/** What is kept of an answer on disk: the answer, and the day it was given, to tell an old one. */
interface StoredRoads {
  savedAt: number
  ways: RoadWay[]
}

/**
 * A road provider that answers what it has already been asked from what it said then, as CachedWaterProvider does for the water: for the page (a
 * scene opened again, another recording of the same witness, a lecture of it) and on disk for MAX_AGE_MS (the next visit). Outside France the live
 * source is Overpass, free and donated, which banned this project's address for asking too often (2026-12-12): every recording of a case without
 * frozen roads asked it again at each opening.
 *
 * A failure is not kept: a service that did not answer may answer the next time.
 */
export class CachedRoadProvider implements RoadProvider {
  /** Not "ufoathome…": the site's worker clears every cache of that name it does not know (see sw.js). */
  static readonly CACHE_NAME = "rr0-roads"
  static readonly MAX_AGE_MS = 30 * 24 * 3600 * 1000
  /** Raised when what an answer holds changes, so that one kept before is asked again. */
  static readonly FORMAT = 1
  /** How many answers are kept on disk, the oldest going first. */
  static readonly MAX_STORED = 400

  /** Every answer of this page, by key: shared, since a scene builds its providers anew. */
  private static readonly asked = new Map<string, Promise<RoadWay[]>>()

  constructor(private readonly roads: RoadProvider) {}

  get attribution(): string {
    return this.roads.attribution
  }

  get contemporary(): boolean {
    return this.roads.contemporary
  }

  async getRoads(bounds: GeoBounds, asked?: RoadsAsked): Promise<RoadWay[]> {
    const key = CachedRoadProvider.key(bounds, asked)
    let answer = CachedRoadProvider.asked.get(key)
    if (answer === undefined) {
      answer = this.recalled(key, bounds, asked)
      CachedRoadProvider.asked.set(key, answer)
      answer.catch(() => CachedRoadProvider.asked.delete(key))
    }
    // A copy: what is given is the asker's to change.
    return structuredClone(await answer)
  }

  /** Forgets what this page was told, not what is on disk. For tests. */
  static forget(): void {
    CachedRoadProvider.asked.clear()
  }

  /** The square and what of it was asked, to about a metre (five decimals of a degree): a scene opened again asks for the same. */
  static key(bounds: GeoBounds, asked?: RoadsAsked): string {
    const box = (b: GeoBounds) => [b.north, b.south, b.east, b.west].map(value => value.toFixed(5)).join("/")
    const seen = asked?.seen ? CachedRoadProvider.digest(asked.seen.map(point => `${point.lat.toFixed(5)},${point.lng.toFixed(5)}`).join(";")) : "-"
    const minor = asked?.minorWithin ? box(asked.minorWithin) : "-"
    return `v${CachedRoadProvider.FORMAT}/${box(bounds)}/${seen}/${minor}`
  }

  /** A short and stable digest of a long text (FNV-1a, 32 bits): a key, not a secret. */
  private static digest(text: string): string {
    let hash = 0x811c9dc5
    for (let i = 0; i < text.length; i++) {
      hash ^= text.charCodeAt(i)
      hash = Math.imul(hash, 0x01000193)
    }
    return (hash >>> 0).toString(36)
  }

  private async recalled(key: string, bounds: GeoBounds, asked?: RoadsAsked): Promise<RoadWay[]> {
    const cache = await CachedRoadProvider.openCache()
    const request = CachedRoadProvider.request(key)
    if (cache) {
      try {
        const stored = await cache.match(request)
        if (stored) {
          const { savedAt, ways } = await stored.json() as StoredRoads
          if (Date.now() - savedAt < CachedRoadProvider.MAX_AGE_MS && Array.isArray(ways)) return ways
          await cache.delete(request)
        }
      } catch {
        // An entry that cannot be read is as good as none.
      }
    }
    const ways = await this.roads.getRoads(bounds, asked)
    if (cache) void CachedRoadProvider.store(cache, request, ways)
    return ways
  }

  private static async store(cache: Cache, request: Request, ways: RoadWay[]): Promise<void> {
    try {
      const stored: StoredRoads = { savedAt: Date.now(), ways }
      await cache.put(request, new Response(JSON.stringify(stored), { headers: { "Content-Type": "application/json" } }))
      // The keys come back in the order they were written: the oldest go first.
      const keys = await cache.keys()
      for (const old of keys.slice(0, Math.max(0, keys.length - CachedRoadProvider.MAX_STORED))) await cache.delete(old)
    } catch {
      // Out of room, or a private window: the answer is still the page's.
    }
  }

  /** Where the browser keeps a cache and lets this page open one; nowhere else (a test, a private window). */
  private static async openCache(): Promise<Cache | undefined> {
    try {
      return typeof caches === "undefined" ? undefined : await caches.open(CachedRoadProvider.CACHE_NAME)
    } catch {
      return undefined
    }
  }

  /** A key as the Cache API wants one: a URL of this page's own origin that nothing serves. */
  private static request(key: string): Request {
    const origin = typeof location === "undefined" ? "http://localhost" : location.origin
    return new Request(`${origin}/__roads__/${encodeURIComponent(key)}`)
  }
}
