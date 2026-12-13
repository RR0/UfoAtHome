import { beforeEach, describe, expect, it, vi } from "vitest"
import { OverpassClient } from "../../../../src/modules/providers/terrain/OverpassClient.js"

const NANTERRE = '[out:json][timeout:25];(node["highway"="street_lamp"](48.893500,2.199000,48.897500,2.205000););out geom;'
const SOCORRO = '[out:json][timeout:25];(node["highway"="street_lamp"](34.000000,-106.900000,34.010000,-106.890000););out geom;'

describe("OverpassClient", () => {
  // An instance put to rest by one test would come last in the next.
  beforeEach(() => OverpassClient.wake())

  it("asks OpenStreetMap France's instance first about a place in France, then the general ones", () => {
    const endpoints = OverpassClient.endpointsFor(NANTERRE)
    expect(endpoints[0]).toBe(OverpassClient.FRANCE_ENDPOINT)
    expect(endpoints.length).toBeGreaterThan(1)
    expect(endpoints.filter(endpoint => endpoint === OverpassClient.FRANCE_ENDPOINT)).toHaveLength(1)
  })

  it("asks the general instances alone elsewhere, or where the query says no box", () => {
    expect(OverpassClient.endpointsFor(SOCORRO)).not.toContain(OverpassClient.FRANCE_ENDPOINT)
    expect(OverpassClient.endpointsFor("[out:json];node(1);out;")).not.toContain(OverpassClient.FRANCE_ENDPOINT)
  })

  it("posts a query too long for an address, and sends a short one in it as before", async () => {
    const calls: { url: string, init?: RequestInit }[] = []
    const fetchImpl = vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({ url, init })
      return new Response(JSON.stringify({ elements: [] }))
    }) as unknown as typeof fetch
    const client = new OverpassClient({ fetchImpl, endpoints: ["https://a.example/api/interpreter"] })
    await client.query(SOCORRO)
    const long = SOCORRO.replace("out geom;", `(poly:"${"34.00000 -106.90000 ".repeat(200)}");out geom;`)
    await client.query(long)
    expect(calls[0].url).toContain("?data=")
    expect(calls[0].init?.method).toBeUndefined()
    expect(calls[1].url).toBe("https://a.example/api/interpreter")
    expect(calls[1].init?.method).toBe("POST")
    expect(new URLSearchParams(String(calls[1].init?.body)).get("data")).toBe(long)
  })

  it("goes to the next instance when the first cannot be reached, and is answered by it", async () => {
    const asked: string[] = []
    const fetchImpl = vi.fn(async (url: string) => {
      asked.push(new URL(url).host)
      if (asked.length === 1) throw new TypeError("Failed to fetch")
      return new Response(JSON.stringify({ elements: [{ type: "node", id: 1, lat: 48.895, lon: 2.2, tags: { highway: "street_lamp" } }] }))
    }) as unknown as typeof fetch
    const answer = await new OverpassClient({ fetchImpl, endpoints: ["https://a.example/api/interpreter", "https://b.example/api/interpreter"] }).query(NANTERRE)
    expect(asked).toEqual(["a.example", "b.example"])
    expect(answer.elements).toHaveLength(1)
  })

  it("takes a 200 that is no answer for a refusal, a ban or a query run out of time, and asks the next instance", async () => {
    const answers = [
      { error: "Your queries are permanently banned from this instance." },
      { elements: [], remark: "runtime error: Query timed out in \"query\" at line 1 after 31 seconds." },
      { elements: [{ type: "node", id: 1, lat: 48.895, lon: 2.2, tags: { highway: "street_lamp" } }] }
    ]
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify(answers.shift()))) as unknown as typeof fetch
    const endpoints = ["https://a.example/api/interpreter", "https://b.example/api/interpreter", "https://c.example/api/interpreter"]
    const answer = await new OverpassClient({ fetchImpl, endpoints }).query(NANTERRE)
    expect(answer.elements).toHaveLength(1)
    expect(fetchImpl).toHaveBeenCalledTimes(3)
    expect(OverpassClient.refusalIn({ elements: [] })).toBeUndefined()
  })

  it("asks an instance that did not answer last for a while, then first again", async () => {
    const asked: string[] = []
    const fetchImpl = vi.fn(async (url: string) => {
      asked.push(new URL(url).host)
      if (new URL(url).host === "a.example") throw new TypeError("Failed to fetch")
      return new Response(JSON.stringify({ elements: [] }))
    }) as unknown as typeof fetch
    const client = new OverpassClient({ fetchImpl, endpoints: ["https://a.example/api/interpreter", "https://b.example/api/interpreter"] })
    await client.query(SOCORRO)
    await client.query(SOCORRO)
    // The second query does not wait for the silent one first.
    expect(asked).toEqual(["a.example", "b.example", "b.example"])
    // Its rest over, it is first again.
    expect(OverpassClient.rested(["https://a.example/api/interpreter", "https://b.example/api/interpreter"], Date.now() + OverpassClient.REST_MS + 1))
      .toEqual(["https://a.example/api/interpreter", "https://b.example/api/interpreter"])
  })

  it("puts an instance that refused to rest too, but still asks it when no other answers", async () => {
    OverpassClient.rest("https://a.example/api/interpreter")
    const asked: string[] = []
    const fetchImpl = vi.fn(async (url: string) => {
      asked.push(new URL(url).host)
      return new URL(url).host === "b.example" ? new Response("at capacity", { status: 502 }) : new Response(JSON.stringify({ elements: [] }))
    }) as unknown as typeof fetch
    await new OverpassClient({ fetchImpl, endpoints: ["https://a.example/api/interpreter", "https://b.example/api/interpreter"] }).query(SOCORRO)
    expect(asked).toEqual(["b.example", "a.example"])
  })
})
