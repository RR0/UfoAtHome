/** What Overpass answers with, reduced to the parts read by the callers. */
export interface OverpassResponse {
  elements?: {
    type?: string
    id?: number
    tags?: Record<string, string>
    lat?: number
    lon?: number
    geometry?: { lat: number; lon: number }[]
    /** The parts of a relation (a building with a courtyard is one), with the outline of each where the query asked for it. */
    members?: { type?: string, ref?: number, role?: string, geometry?: { lat: number; lon: number }[] }[]
  }[]
  /** What the answer is of: the day of the OpenStreetMap data behind it. */
  osm3s?: { timestamp_osm_base?: string }
  /** A refusal answered 200: an instance that banned the address says so here, with no elements. */
  error?: string
  /** A note on the answer: "runtime error: ..." when the query ran out of time or memory, and the elements are then only some or none. */
  remark?: string
}

export interface OverpassClientOptions {
  fetchImpl?: typeof fetch
  /** Where to send the query, in order. Mainly for tests, and for pointing at one instance only. */
  endpoints?: string[]
}

/**
 * Asks OpenStreetMap's Overpass instances politely: one request at a time for the whole page, several instances in turn, one retry for a busy
 * answer. Shared by everything of this project that reads OpenStreetMap (its roads, its street lamps), since the politeness is owed by the PAGE.
 */
export class OverpassClient {
  /**
   * The instances asked, in order.
   *
   * Several, because one is a single point of failure in the most literal way: the main instance
   * stopped accepting connections from the address this was written on partway through a day of
   * asking, and every scene lost its roads at once. They are independent servers run by different
   * people over the same data, so the second answers what the first will not.
   */
  private static readonly ENDPOINTS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
    // VK Maps' instance (the OpenStreetMap wiki lists it among the public ones), for the whole planet, slower but answering a page: on
    // 2026-11-29 the three above were at capacity or silent all afternoon, and no recording could be snapshot, while this one answered.
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter"
  ]

  /**
   * OpenStreetMap France's own instance, which holds France and answers a page (CORS), asked first for a place in it: on 2026-10-19 the three
   * above hung or answered 500 all morning, and the lamps of every French scene came a minute late or never, while this one answered at once.
   */
  static readonly FRANCE_ENDPOINT = "https://overpass.openstreetmap.fr/api/interpreter"

  /** Metropolitan France and Corsica, as south, west, north, east: where FRANCE_ENDPOINT is asked first. */
  private static readonly FRANCE = { south: 41.3, west: -5.2, north: 51.1, east: 9.6 }

  /**
   * The instances to ask for this query, in order: the French one first when the box the query asks about (the first `(south,west,north,east)` in it,
   * which is how every query of this project says where it looks) is in France, the general ones after it; the general ones alone elsewhere.
   */
  static endpointsFor(query: string, general: readonly string[] = OverpassClient.ENDPOINTS): string[] {
    const box = /\((-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)\)/.exec(query)
    if (!box) return [...general]
    const [south, west, north, east] = box.slice(1).map(Number)
    const lat = (south + north) / 2
    const lng = (west + east) / 2
    const france = OverpassClient.FRANCE
    const inFrance = lat >= france.south && lat <= france.north && lng >= france.west && lng <= france.east
    return inFrance ? [OverpassClient.FRANCE_ENDPOINT, ...general.filter(endpoint => endpoint !== OverpassClient.FRANCE_ENDPOINT)] : [...general]
  }

  private readonly fetchImpl: typeof fetch
  /** The instances a test or a caller pointed this client at, in place of those chosen by place (see endpointsFor). */
  private readonly endpoints?: string[]

  constructor(options: OverpassClientOptions = {}) {
    // fetch.bind(globalThis) — an unbound fetch loses the `this` it requires once called as a
    // field (see AwsTerrariumElevationProvider, which learned the same thing).
    this.fetchImpl = options.fetchImpl ?? fetch.bind(globalThis)
    this.endpoints = options.endpoints
  }

  /**
   * One request at a time, for everybody.
   *
   * Overpass is free, donated, and it says so: a page holding several scenes fired one query per
   * scene the moment it loaded, and the service answered 429 and 504 — rightly. The queue is
   * static because the politeness is owed by the PAGE, not by a provider instance, and a page makes
   * one instance per scene.
   */
  private static queue: Promise<unknown> = Promise.resolve()
  /** How long an instance is waited for before the next one is asked: the queries ask for 25 s of the server's time, and the answer takes its way back. */
  private static readonly HANG_MS = 40000
  /** The longest query sent in the address; a longer one is posted (servers refuse addresses past a few kilobytes). */
  static readonly LONGEST_GET = 1800
  /** How long to wait before the one retry a busy or rate-limited answer gets. */
  private static readonly RETRY_MS = 4000
  /**
   * How long an instance that did not answer, or refused, is asked last rather than first: an instance at capacity or silent stays so for
   * hours (2026-11-29, all afternoon), and asking it first again cost every query of a scene 80 s of waiting before the one that answered.
   */
  static readonly REST_MS = 10 * 60 * 1000
  /** Until when each instance that failed rests, page time (see REST_MS). */
  private static readonly resting = new Map<string, number>()

  /** Runs the query after whatever is already waiting, whoever asked for it. */
  query(query: string): Promise<OverpassResponse> {
    return this.queued(() => this.ask(query))
  }

  /** Runs `work` after whatever is already waiting, whoever asked for it — see queue. */
  private queued<T>(work: () => Promise<T>): Promise<T> {
    const run = OverpassClient.queue.then(work, work)
    // The chain must survive a failed link: a refusal for one scene is not a reason to stop
    // answering for the next.
    OverpassClient.queue = run.catch(() => undefined)
    return run
  }

  /**
   * One query, with one retry.
   *
   * 429 is "you are asking too often" and 504 is "I am busy right now": both are answered by
   * waiting, and both were seen on the first page that asked. Anything else is a real refusal and
   * is passed on as one, for the caller to turn into a scene with no roads.
   */
  private async ask(query: string): Promise<OverpassResponse> {
    let last: Error | undefined
    for (const endpoint of OverpassClient.rested(this.endpoints ?? OverpassClient.endpointsFor(query))) {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          // An instance that hangs is no answer: past the query's own timeout, it is let go and the next one asked.
          // A long query (the ground a scene sees, as a ring of points: see OverpassRoadProvider) is posted: an address that long is refused.
          const signal = AbortSignal.timeout(OverpassClient.HANG_MS)
          const response = query.length > OverpassClient.LONGEST_GET
            ? await this.fetchImpl(endpoint, { method: "POST", body: new URLSearchParams({ data: query }), signal })
            : await this.fetchImpl(`${endpoint}?data=${encodeURIComponent(query)}`, { signal })
          if (response.ok) {
            const body = (await response.json()) as OverpassResponse
            const refusal = OverpassClient.refusalIn(body)
            if (!refusal) {
              OverpassClient.resting.delete(endpoint)
              return body
            }
            // A 200 that is no answer (a ban, a query run out of time) read as one froze a scene with no roads: the next instance is asked.
            last = new Error(`${new URL(endpoint).host} refused (${refusal})`)
            OverpassClient.rest(endpoint)
            break
          }
          last = new Error(`${new URL(endpoint).host} refused (${response.status})`)
          if (response.status !== 429 && response.status !== 504) {
            OverpassClient.rest(endpoint)
            break
          }
          if (attempt === 1) OverpassClient.rest(endpoint)
        } catch (error) {
          // Not answering at all — down, or refusing this address's connections outright, which is
          // what a day of asking earns. The next instance is a different server run by different
          // people, so it is worth asking; waiting first is not.
          last = new Error(`${new URL(endpoint).host} unreachable (${String(error)})`)
          OverpassClient.rest(endpoint)
          break
        }
        await new Promise(resolve => setTimeout(resolve, OverpassClient.RETRY_MS))
      }
    }
    throw last ?? new Error("No Overpass instance answered")
  }

  /** Why a 200 answer is none, or undefined when it is one: an error in place of elements, or elements cut short by a runtime error. */
  static refusalIn(body: OverpassResponse): string | undefined {
    if (body.error) return body.error
    if (!Array.isArray(body.elements)) return "no elements"
    if (body.remark && /runtime error/i.test(body.remark)) return body.remark
    return undefined
  }

  /** `endpoints` in their order, those resting after the others: still asked, last, when no other answers. */
  static rested(endpoints: readonly string[], now = Date.now()): string[] {
    const resting = (endpoint: string) => (OverpassClient.resting.get(endpoint) ?? 0) > now
    return [...endpoints.filter(endpoint => !resting(endpoint)), ...endpoints.filter(resting)]
  }

  /** Puts `endpoint` last for REST_MS. */
  static rest(endpoint: string, now = Date.now()): void {
    OverpassClient.resting.set(endpoint, now + OverpassClient.REST_MS)
  }

  /** Forgets every instance's rest: a test's, or a page's that knows the service is back. */
  static wake(): void {
    OverpassClient.resting.clear()
  }

}
