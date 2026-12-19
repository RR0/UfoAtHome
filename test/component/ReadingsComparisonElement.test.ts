import { afterEach, describe, expect, it, vi } from "vitest"
import { ReadingsComparisonElement, type ComparedReading } from "../../src/component/ReadingsComparisonElement.js"
import type { SightingRecordingJson } from "../../src/engine/persistence/sightingJson.js"

const DEG = Math.PI / 180

/** A phenomenon a degree across, 10° up, due north at two instants, its directions said as a report gives them. */
const account = (): SightingRecordingJson => ({
  version: 5,
  place: { locations: [{ lat: 48, lng: 2 }] },
  timeline: {
    keyframes: [0, 1000].map(t => ({
      t,
      shapes: [{
        sourceId: "ufo",
        shape: {
          kind: "oval", bounds: { x: 0, y: 0, width: 1, height: 1 }, color: "#fff", angle: 0, transparency: 0, haloScale: 0, selected: false,
          angular: { widthDeg: 1, heightDeg: 1 },
          aim: { value: { azimuthDeg: 0, altitudeDeg: 10 }, basis: "stated", rationale: "the report" }
        }
      }]
    }))
  },
  observerTrack: { keyframes: [{ t: 0, pose: { lat: 48, lng: 2, elevationM: 0, headingDeg: 0, pitchDeg: 10, fovDeg: 60 } }] }
} as unknown as SightingRecordingJson)

const diameter = 2 * 100 * Math.tan(0.5 * DEG)

/** A reading placing a sphere `offDeg` east of where it was said, its track supposed; or one that explains nothing. */
const reading = (offDeg = 0, explains = ["ufo"]): SightingRecordingJson => ({
  version: 5,
  timeline: { keyframes: [] },
  interpretation: {
    bodies: [{
      id: "b", model: { id: "ellipsoid" }, explains,
      track: {
        value: [0, 1000].map(t => ({ t, azimuthDeg: offDeg, altitudeDeg: 10, distanceM: 100, sizeM: { widthM: diameter, lengthM: diameter, heightM: diameter } })),
        basis: "assumed"
      }
    }]
  }
} as unknown as SightingRecordingJson)

const table = async (rows: ComparedReading[], load?: () => Promise<ComparedReading[]>) => {
  const element = ReadingsComparisonElement.create()
  document.body.append(element)
  element.show(rows, load)
  await expect.poll(() => element.shadowRoot!.querySelector("details")).not.toBeNull()
  return element
}
const unfold = (element: ReadingsComparisonElement) => {
  const details = element.shadowRoot!.querySelector("details")!
  details.open = true
  details.dispatchEvent(new Event("toggle"))
}
const cells = (element: ReadingsComparisonElement) =>
  [...element.shadowRoot!.querySelectorAll("tbody tr")].map(row => [...(row as HTMLTableRowElement).cells].map(cell => cell.textContent))

describe("A case's readings side by side, as its player and its editor show them", () => {
  afterEach(() => document.body.replaceChildren())

  it("shows a separate title and result for each reading even when two share a title", async () => {
    const openA = vi.fn(), openB = vi.fn()
    const shared = account()
    const element = await table([
      { title: "Balloon", witness: "A", account: shared, reading: reading(0), open: openA },
      { title: "Bird", witness: "A", account: shared, reading: reading(0, []) },
      { title: "Balloon", witness: "B", account: shared, reading: reading(44), open: openB }
    ])
    expect(element.shadowRoot!.querySelector("summary")!.textContent).toMatch(/^Readings compared \(3\)/)
    expect(cells(element)).toEqual([
      ["Balloon", "A", "2 / 2", "0°", "sufficient", "1"],
      ["Balloon", "B", "2 / 2", expect.stringMatching(/^4\d(\.\d)?°$/), "fine-tuned (direction)", "1"],
      ["Bird", "A", "nothing to compare", "1"]
    ])
    const titles = element.shadowRoot!.querySelectorAll<HTMLButtonElement>("tbody td:first-child button.link")
    expect(titles).toHaveLength(2)
    titles[1].click()
    expect(openB).toHaveBeenCalledOnce()
    expect(openA).not.toHaveBeenCalled()
    titles[0].click()
    expect(openA).toHaveBeenCalledOnce()
  })

  it("keeps independent details with their readings through a refresh and reordering", async () => {
    const shared = account()
    const rows = ["A", "B", "C"].map(witness => ({ key: {}, title: "Balloon", witness, account: shared, reading: reading() }))
    const element = await table(rows)
    element.unfold()
    const buttons = () => element.shadowRoot!.querySelectorAll<HTMLButtonElement>("button.inspect")
    buttons()[0].click()
    buttons()[2].click()
    element.show(rows.map(row => ({ ...row, reading: reading() })).reverse())
    const expanded = () => Array.from(element.shadowRoot!.querySelectorAll("tr.sensitivity"), row => row.previousElementSibling?.children[1].textContent)
    expect(expanded()).toEqual(["C", "A"])
    buttons()[0].click()
    expect(expanded()).toEqual(["A"])
  })

  it("loads its recordings only when it is unfolded, and opens a reading from its witness", async () => {
    const open = vi.fn()
    const load = vi.fn(async () => [{ title: "Balloon", witness: "A", account: account(), reading: reading(), open }])
    const element = await table([{ title: "Balloon", witness: "A", open }], load)
    expect(load).not.toHaveBeenCalled()
    expect(cells(element)[0].slice(2)).toEqual(["…", "…", "…", "…"])
    unfold(element)
    await expect.poll(() => cells(element)[0][2]).toBe("2 / 2")
    expect(load).toHaveBeenCalledOnce()
    ;(element.shadowRoot!.querySelector("td:nth-child(2) button.link") as HTMLButtonElement).click()
    expect(open).toHaveBeenCalledOnce()
  })

  it("puts the best readings first, and orders by a column when its head is pressed, again the other way", async () => {
    const shared = account()
    const element = await table([
      { title: "Far", witness: "A", account: shared, reading: reading(44) },
      { title: "Bird", witness: "A", account: shared, reading: reading(0, []) },
      { title: "Near", witness: "A", account: shared, reading: reading(0) }
    ])
    const titles = () => cells(element).map(row => row[0])
    expect(titles()).toEqual(["Near", "Far", "Bird"])
    const head = (n: number) => element.shadowRoot!.querySelectorAll<HTMLButtonElement>("th button.sort")[n]
    // By the median gap: the nearest first; pressed again, the farthest; what has none is last either way.
    head(2).click()
    expect(titles()).toEqual(["Near", "Far", "Bird"])
    head(2).click()
    expect(titles()).toEqual(["Far", "Near", "Bird"])
    expect(element.shadowRoot!.querySelector("th[aria-sort]")!.textContent).toMatch(/▴|▾/)
    // The reading's head: the case's own order.
    head(0).click()
    expect(titles()).toEqual(["Far", "Bird", "Near"])
  })

  it("is hidden for a case without readings", async () => {
    const element = ReadingsComparisonElement.create()
    document.body.append(element)
    element.show([])
    expect(element.hidden).toBe(true)
  })
})
