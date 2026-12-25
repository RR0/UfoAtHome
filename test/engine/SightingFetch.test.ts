import { afterEach, describe, expect, it, vi } from "vitest"
import { SightingFetch, SightingFetchError } from "../../src/engine/net/SightingFetch.js"

/**
 * The point of these is the diagnosis, not the happy path: a browser hands back one opaque
 * TypeError for every kind of cross-origin failure, and what this class does is narrow it.
 */
describe("SightingFetch", () => {

  const OWN = "http://localhost:3000"
  const OTHER = "https://elsewhere.example"

  const respond = (body: unknown, ok = true, status = 200): Response => ({
    ok, status, json: async () => body
  } as unknown as Response)

  afterEach(() => vi.unstubAllGlobals())

  /** Asserts the fetch failed and hands back the diagnosis — a `catch` alone would quietly pass a
   * test whose call unexpectedly succeeded. */
  const failure = async (url: string): Promise<SightingFetchError> => {
    try {
      await SightingFetch.json(url)
    } catch (error) {
      return error as SightingFetchError
    }
    throw new Error(`expected ${url} to fail`)
  }

  it("returns the recording when the fetch succeeds", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => respond({ version: 1 })))
    expect(await SightingFetch.json(`${OTHER}/s.json`)).toEqual({ version: 1 })
  })

  it("puts back in a recording the weather it keeps beside it, and plays with its own when that cannot be read", async () => {
    const weatherTrack = { keyframes: [{ t: 0, weather: { cloudCover: 0.4 } }] }
    const files: Record<string, unknown> = {
      [`${OTHER}/d/s.json`]: { version: 5, snapshots: { weather: { src: "s.weather.json" } } },
      [`${OTHER}/d/s.weather.json`]: { version: 5, weatherTrack, weatherSource: { id: "era5", name: "ERA5", url: "u" } },
      [`${OTHER}/d/t.json`]: { version: 5, weatherTrack: { keyframes: [] }, snapshots: { weather: { src: "gone.json" } } }
    }
    vi.stubGlobal("fetch", vi.fn(async (url: string) => url in files ? respond(files[url]) : respond(undefined, false, 404)))
    expect(await SightingFetch.recording(`${OTHER}/d/s.json`)).toMatchObject({ weatherTrack, weatherSource: { id: "era5" } })
    expect(await SightingFetch.recording(`${OTHER}/d/t.json`)).toMatchObject({ weatherTrack: { keyframes: [] } })
  })

  it("requests independent sections together and assembles them in the original order", async () => {
    const finishes = new Map<string, (response: Response) => void>()
    const json = { version: 5, snapshots: { weather: { src: "weather.json" }, place: { src: "place.json" }, decor: { src: "decor.json" } } }
    const fetch = vi.fn((url: string) => url.endsWith("/s.json") ? Promise.resolve(respond(json))
      : new Promise<Response>(resolve => finishes.set(url, resolve)))
    vi.stubGlobal("fetch", fetch)
    const loading = SightingFetch.recording(`${OTHER}/s.json`)
    await vi.waitFor(() => expect(finishes.size).toBe(3))
    finishes.get(`${OTHER}/decor.json`)!(respond({ version: 5, decor: [{ id: "tree", kind: "tree" }] }))
    finishes.get(`${OTHER}/place.json`)!(respond({ version: 5, place: [{ lat: 1, lng: 2 }] }))
    finishes.get(`${OTHER}/weather.json`)!(respond({ version: 5, weatherTrack: { keyframes: [] } }))
    const loaded = await loading as Record<string, unknown>
    expect(Object.keys(loaded)).toEqual(["version", "snapshots", "weatherTrack", "place", "decor"])
    expect(loaded).toMatchObject({ place: [{ lat: 1, lng: 2 }], decor: [{ id: "tree" }] })
  })

  it("puts the surveyed scenery it keeps beside it after the scenery the recording states itself", async () => {
    const van = { id: "van", kind: "car", eastM: 0, northM: 0 }
    const tree = { id: "ign-lidar-topo-1", kind: "tree", eastM: 9, northM: 15, origin: "ign-lidar-topo" }
    const files: Record<string, unknown> = {
      [`${OTHER}/d/s.json`]: { version: 5, decor: [van], snapshots: { decor: { src: "s.decor.json", takenOn: "2026-10-23" } } },
      [`${OTHER}/d/s.decor.json`]: { version: 5, decor: [tree] }
    }
    vi.stubGlobal("fetch", vi.fn(async (url: string) => url in files ? respond(files[url]) : respond(undefined, false, 404)))
    expect((await SightingFetch.recording(`${OTHER}/d/s.json`) as { decor: unknown[] }).decor).toEqual([van, tree])
  })

  it("calls a cross-origin failure CORS when the server answers an opaque request", async () => {
    // The real signature of a refused origin: the readable request fails, the unreadable one does
    // not — so something is there, and the browser simply would not hand it over.
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      if (init?.mode === "no-cors") return respond(undefined)
      throw new TypeError("Failed to fetch")
    })
    vi.stubGlobal("fetch", fetchMock)

    const error = await failure(`${OTHER}/s.json`)

    expect(error.kind).toBe("cors")
    expect(fetchMock.mock.calls[1]?.[1]).toEqual({ mode: "no-cors" })
  })

  it("calls it unreachable when even the opaque request fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("Failed to fetch") }))
    const error = await failure(`${OTHER}/s.json`)
    expect(error.kind).toBe("unreachable")
  })

  it("never blames CORS for a SAME-origin failure, whatever the probe would say", async () => {
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      if (init?.mode === "no-cors") return respond(undefined)
      throw new TypeError("Failed to fetch")
    })
    vi.stubGlobal("fetch", fetchMock)

    const error = await failure(`${OWN}/s.json`)

    expect(error.kind).toBe("unreachable")
    // And it does not waste a request finding that out.
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it("reports a bad status as itself, since the server did answer", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => respond(undefined, false, 404)))
    const error = await failure(`${OTHER}/missing.json`)
    expect(error.kind).toBe("status")
    expect(error.status).toBe(404)
  })

  it("reports a file that arrived but is not JSON", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({
      ok: true, status: 200, json: async () => { throw new SyntaxError("Unexpected token <") }
    } as unknown as Response)))
    const error = await failure(`${OTHER}/page.html`)
    expect(error.kind).toBe("malformed")
  })
})
