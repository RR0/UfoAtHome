import { describe, expect, it } from "vitest"
import { ObserverMapRenderer } from "../../src/render/ObserverMapRenderer.js"
import type { ObserverMapFrame } from "../../src/render/ObserverMapRenderer.js"
import { ObserverPath } from "../../src/engine/place/ObserverPath.js"
import { Sighting } from "../../src/engine/model/Sighting.js"

const CENTER = { lat: 34.0475, lng: -106.8956 }

interface ArcCall {
  x: number
  y: number
  radius: number
  from: number
  to: number
}

/**
 * A context that records rather than draws — jsdom has no real 2D canvas, and what is worth
 * checking here is geometry, not pixels: which way the cone points and how wide it opens are
 * numbers, and they are exactly the numbers a sign error would flip.
 */
class RecordingContext {
  readonly arcs: ArcCall[] = []
  readonly texts: Array<{ text: string; x: number; y: number }> = []
  /** Every fillStyle in the order it was actually used, which is the only way to check z-order. */
  readonly fills: unknown[] = []
  readonly rects: Array<{ x: number; y: number; width: number; height: number }> = []
  readonly images: Array<{ x: number; y: number; width: number; height: number }> = []
  readonly canvas = { width: 200, height: 200 }
  lineWidth = 0
  strokeStyle: unknown = ""
  fillStyle: unknown = ""
  font = ""
  textAlign = ""
  textBaseline = ""
  lineJoin = ""
  lineCap = ""

  readonly scales: number[] = []
  scale(x: number): void {
    this.scales.push(x)
  }
  save(): void {}
  globalAlpha = 1
  readonly moves: Array<{ x: number; y: number }> = []
  readonly turns: number[] = []
  translate(x: number, y: number): void {
    this.moves.push({ x, y })
  }
  rotate(angle: number): void {
    this.turns.push(angle)
  }
  restore(): void {}
  clearRect(): void {}
  fillRect(): void {
    this.fills.push(this.fillStyle)
  }
  beginPath(): void {}
  closePath(): void {}
  moveTo(): void {}
  lineTo(): void {}
  fill(): void {
    this.fills.push(this.fillStyle)
  }

  rect(x: number, y: number, width: number, height: number): void {
    this.rects.push({ x, y, width, height })
  }
  stroke(): void {}
  fillText(text: string, x: number, y: number): void {
    this.texts.push({ text, x, y })
  }

  strokeText(): void {}

  measureText(text: string): { width: number } {
    return { width: text.length * 5 }
  }

  arc(x: number, y: number, radius: number, from: number, to: number): void {
    this.arcs.push({ x, y, radius, from, to })
  }

  drawImage(_source: unknown, x: number, y: number, width: number, height: number): void {
    this.images.push({ x, y, width, height })
  }

  createRadialGradient(): { addColorStop: () => void } {
    return { addColorStop: () => {} }
  }
}

function frameWith(overrides: Partial<ObserverMapFrame> = {}): { frame: ObserverMapFrame; context: RecordingContext } {
  const sighting = Sighting.create(undefined, [CENTER])
  const path = ObserverPath.of(sighting)!
  return {
    context: new RecordingContext(),
    frame: {
      bounds: path.boundsAround(400, 0.6),
      path,
      position: CENTER,
      headingDeg: 90,
      coneHalfAngleDeg: 20,
      markers: [],
      decor: [],
      ...overrides
    }
  }
}

/** The cone is the widest arc drawn — the milestone dots and the observer are arcs too, at a few
 * pixels' radius. */
function coneOf(context: RecordingContext): ArcCall | undefined {
  return context.arcs.slice().sort((a, b) => b.radius - a.radius)[0]
}

describe("ObserverMapRenderer", () => {
  it("keeps the licence line and the scale clear of each other", () => {
    // They shared the bottom strip, and whichever was drawn second covered the other — which is how
    // the scale disappeared under a two-line Esri credit. The bar and its own label must sit above
    // every wrapped line of the credit, not on top of one.
    const { frame, context } = frameWith()
    new ObserverMapRenderer(context as unknown as CanvasRenderingContext2D).paint({
      ...frame,
      attribution: "Imagery © Esri, Maxar, Earthstar Geographics, and the GIS User Community"
    })
    const credit = context.texts.filter(t => t.text.includes("Esri") || t.text.includes("Community"))
    const scale = context.texts.find(t => /^\d+ (m|km)$/.test(t.text))!
    expect(credit.length).toBeGreaterThan(1) // it wraps at this width
    expect(scale.y).toBeLessThan(Math.min(...credit.map(t => t.y)) - 10)
  })

  it("draws the moment being played over the ones it sits on top of", () => {
    // Zamora stopped where he stood, so Socorro's E and F are fifteen metres apart and their two
    // markers overlap. Whichever is drawn last is the readable one, and that has to be the moment
    // the recording is actually in — not whichever happens to come later in the account.
    const { frame, context } = frameWith({
      markers: [
        { label: "E", t: 0, lat: CENTER.lat, lng: CENTER.lng, current: true },
        { label: "F", t: 0, lat: CENTER.lat, lng: CENTER.lng, current: false }
      ]
    })
    new ObserverMapRenderer(context as unknown as CanvasRenderingContext2D).paint(frame)
    const letters = context.texts.filter(t => t.text === "E" || t.text === "F").map(t => t.text)
    expect(letters).toEqual(["F", "E"])
  })

  it("goes back to a plain dot the moment it leaves a named moment's own spot", () => {
    // The moment stays CURRENT long after he has left its spot — that is what a milestone is, held
    // until the next one — so only distance can say he has moved off it. Testing against the
    // marker's own radius kept the ring up while he was plainly walking away inside the disc.
    const { frame, context } = frameWith({
      // Fifteen metres north of the marker — Zamora's own run — which at this map's scale is
      // barely two pixels and sits well inside the disc drawn for the moment.
      markers: [{ label: "E", t: 0, lat: CENTER.lat - 0.000135, lng: CENTER.lng, current: true }]
    })
    new ObserverMapRenderer(context as unknown as CanvasRenderingContext2D).paint(frame)
    const marks = context.arcs.filter(a => a.radius < 20).map(a => a.radius)
    expect(Math.max(...marks)).toBeLessThan(9) // the marker itself, no ring around the observer
  })

  it("rings the moment it is standing on instead of covering its letter", () => {
    // A milestone IS a moment of the observer's own account, so the playhead lands exactly on one
    // every time the recording reaches it — and a filled dot there hid the letter naming it.
    const { frame, context } = frameWith({
      markers: [{ label: "E", t: 0, lat: CENTER.lat, lng: CENTER.lng, current: true }]
    })
    new ObserverMapRenderer(context as unknown as CanvasRenderingContext2D).paint(frame)
    const marks = context.arcs.filter(a => a.radius < 20).map(a => a.radius)
    expect(Math.max(...marks)).toBeGreaterThan(7) // rings the marker rather than sitting inside it
    expect(context.texts.some(t => t.text === "E")).toBe(true)
  })

  it("washes the borrowed daytime photograph down for a night sighting", () => {
    // The imagery is somebody's daylight photograph of that ground whatever hour the account is
    // about. Chiles & Whitted is 02:45; laying it unchanged under that says the crew could see a
    // sunlit countryside.
    const { frame, context } = frameWith({ nightFraction: 1 })
    new ObserverMapRenderer(context as unknown as CanvasRenderingContext2D).paint(frame)
    expect(context.fills.some(fill => String(fill).startsWith("rgba(6, 12, 30"))).toBe(true)

    const day = frameWith({ nightFraction: 0 })
    new ObserverMapRenderer(day.context as unknown as CanvasRenderingContext2D).paint(day.frame)
    expect(day.context.fills.some(fill => String(fill).startsWith("rgba(6, 12, 30"))).toBe(false)
  })

  it("draws the scenery over the cone, not under it", () => {
    // Scenery is what the cone is CHECKED AGAINST — "was the shack inside what they could see" — so
    // it has to survive the wedge passing over it. Drawn underneath, the cyan came out green
    // wherever the cone crossed it, which is how it shipped invisible the first time.
    const { frame, context } = frameWith({
      decor: [{ lat: CENTER.lat - 0.001, lng: CENTER.lng, headingDeg: 225 }]
    })
    new ObserverMapRenderer(context as unknown as CanvasRenderingContext2D).paint(frame)
    const cone = context.fills.findIndex(fill => typeof fill === "object")
    const scenery = context.fills.findIndex(fill => String(fill).startsWith("rgba(120, 220, 255"))
    expect(scenery).toBeGreaterThan(cone)
    expect(context.rects).toHaveLength(1)
  })

  it("points the cone the way the observer faced, north up", () => {
    // Due east, on a north-up map, is straight to the right of screen — mid-arc angle 0 in canvas
    // terms. Getting this wrong is a quiet, plausible-looking error: a cone mirrored or turned a
    // quarter is still a cone over a landscape, and would silently clear or convict whatever
    // landmark it happened to land on.
    const { frame, context } = frameWith({ headingDeg: 90 })
    new ObserverMapRenderer(context as unknown as CanvasRenderingContext2D).paint(frame)
    const cone = coneOf(context)!
    expect((cone.from + cone.to) / 2).toBeCloseTo(0, 6)
    expect(cone.to - cone.from).toBeCloseTo((40 * Math.PI) / 180, 6)
  })

  it("puts north at the top", () => {
    const { frame, context } = frameWith({ headingDeg: 0 })
    new ObserverMapRenderer(context as unknown as CanvasRenderingContext2D).paint(frame)
    expect((coneOf(context)!.from + coneOf(context)!.to) / 2).toBeCloseTo(-Math.PI / 2, 6)
  })

  it("draws no cone at all when the recording never said which way they looked", () => {
    // An undefined heading is "nobody wrote it down" (see ObserverPose.headingDeg). Drawing a cone
    // due north for it would have the map assert the very thing it is being consulted about.
    const { frame, context } = frameWith({ headingDeg: undefined })
    new ObserverMapRenderer(context as unknown as CanvasRenderingContext2D).paint(frame)
    expect(coneOf(context)!.radius).toBeLessThan(20)
  })

  it("places the photograph by its own extent rather than stretching it to the map", () => {
    // The imagery covers three times the map's span here, as a real tile grid does. It must
    // therefore be drawn three times the canvas's size and offset by one canvas outside it — not
    // squeezed into the frame, which is the bug ImageryTexture.bounds exists to prevent.
    const { frame, context } = frameWith()
    const latSpan = frame.bounds.north - frame.bounds.south
    const lngSpan = frame.bounds.east - frame.bounds.west
    new ObserverMapRenderer(context as unknown as CanvasRenderingContext2D).paint({
      ...frame,
      imagery: {
        source: {} as CanvasImageSource,
        width: 768,
        height: 768,
        bounds: {
          south: frame.bounds.south - latSpan,
          north: frame.bounds.north + latSpan,
          west: frame.bounds.west - lngSpan,
          east: frame.bounds.east + lngSpan
        }
      }
    })
    const drawn = context.images[0]
    expect(drawn.width).toBeCloseTo(600, 0)
    expect(drawn.x).toBeCloseTo(-200, 0)
    expect(drawn.height).toBeCloseTo(600, 0)
    expect(drawn.y).toBeCloseTo(-200, 0)
  })

  it("draws the map with no photograph at all", () => {
    // What an offline embed, a blocked tile host and a test all get. The path, the cone and the
    // scale come from the recording itself, so the map still says everything it is for.
    const { frame, context } = frameWith()
    expect(() => new ObserverMapRenderer(context as unknown as CanvasRenderingContext2D).paint(frame)).not.toThrow()
    expect(context.images).toHaveLength(0)
    expect(coneOf(context)!.radius).toBeGreaterThan(200)
  })
})

it("points the way the phenomenon was, and names it all along, without a place for it", () => {
  const { frame, context } = frameWith({ headingDeg: undefined, bearings: [{ azimuthDeg: 90, altitudeDeg: 12, halfWidthDeg: 0.1, label: "Craft" }] })
  const renderer = new ObserverMapRenderer(context as unknown as CanvasRenderingContext2D)
  renderer.paint(frame)
  // East is to the right, from the witness in the middle.
  expect(renderer.hitTest(130, 100)).toMatchObject({ kind: "phenomenon", label: "Craft", azimuthDeg: 90, altitudeDeg: 12 })
  expect(renderer.hitTest(70, 100)).toBeUndefined()
  expect(renderer.hitTest(130, 115)).toBeUndefined()
})

it("draws a phenomenon as wide as it was seen, and lets the marks that stand in it be pointed at", () => {
  const { frame, context } = frameWith({
    headingDeg: undefined, bearings: [{ azimuthDeg: 90, altitudeDeg: 12, halfWidthDeg: 30, label: "Craft" }],
    decor: [{ ...CENTER, lng: CENTER.lng + 0.0008, label: "car" }]
  })
  const renderer = new ObserverMapRenderer(context as unknown as CanvasRenderingContext2D)
  renderer.paint(frame)
  expect(renderer.hitTest(130, 115)?.label).toBe("Craft")
  expect(renderer.hitTest(130, 85)?.label).toBe("Craft")
  expect(renderer.hitTest(130, 120)).toBeUndefined()
  const car = context.rects[0]
  expect(renderer.hitTest(car.x + 3.5, car.y + 3.5)?.label).toBe("car")
})

it("draws the setting as faint dots, first, and what is of interest as plain squares over them", () => {
  const { frame, context } = frameWith({
    position: undefined,
    decor: [{ ...CENTER, label: "car" }, { lat: CENTER.lat + 0.001, lng: CENTER.lng, label: "tree", setting: true }]
  })
  const renderer = new ObserverMapRenderer(context as unknown as CanvasRenderingContext2D)
  renderer.paint(frame)
  expect(context.rects).toHaveLength(1)
  const dot = context.arcs[0]
  expect(dot.radius).toBeLessThan(3)
  expect(context.fills.indexOf("rgba(120, 220, 255, 0.35)")).toBeLessThan(context.fills.indexOf("rgba(120, 220, 255, 0.85)"))
  // Still named by a pointer right on it.
  expect(renderer.hitTest(dot.x, dot.y)?.label).toBe("tree")
  expect(renderer.hitTest(100, 100)?.label).toBe("car")
})

it("reuses painted markers and invalidates their hit targets for edits, zoom and resize", () => {
  const marker = { ...CENTER, t: 10, label: "B", current: false }
  const { frame, context } = frameWith({ position: undefined, markers: [marker, { ...marker, label: "A", current: true }] })
  const layer = new RecordingContext()
  Object.assign(context.canvas, { ownerDocument: { createElement: () => ({ getContext: () => layer }) } })
  const renderer = new ObserverMapRenderer(context as unknown as CanvasRenderingContext2D)
  renderer.paint(frame)
  renderer.paint({ ...frame, markers: frame.markers.map(m => ({ ...m })) })
  expect(layer.texts.map(t => t.text)).toEqual(["B", "A"])
  const { x, y } = layer.texts[0]
  expect(renderer.hitTest(x, y)?.label).toBe("A")
  marker.current = true
  frame.markers[1].current = false
  Object.assign(marker, { note: "turn", t: 20 })
  renderer.paint(frame)
  expect(renderer.hitTest(x, y)).toMatchObject({ label: "B — turn", t: 20 })
  frame.bounds.west -= 0.02
  renderer.paint(frame)
  expect(renderer.hitTest(x, y)).toBeUndefined()
  context.canvas.width *= 2
  renderer.paint(frame)
  expect(layer.canvas.width).toBe(400)
  expect(layer.texts).toHaveLength(8)
  const last = layer.texts.at(-1)!
  expect(renderer.hitTest(last.x, last.y)?.t).toBe(20)
  renderer.paint({ ...frame, markers: [] })
  expect(renderer.hitTest(last.x, last.y)).toBeUndefined()
})

it("measures in the page's pixels on a dense screen, and is still pointed at in the canvas's own", () => {
  const marker = { ...CENTER, t: 10, label: "B", current: false }
  const { frame, context } = frameWith({ position: undefined, markers: [marker] })
  context.canvas.width = context.canvas.height = 400
  const renderer = new ObserverMapRenderer(context as unknown as CanvasRenderingContext2D)
  renderer.pixelRatio = 2
  renderer.paint(frame)
  expect(context.scales).toEqual([2])
  // The mark is at the centre: 100 of the page's 200 pixels, 200 of the canvas's 400.
  expect(context.texts.find(t => t.text === "B")).toMatchObject({ x: expect.closeTo(100, 1), y: expect.closeTo(100, 1) })
  expect(renderer.hitTest(200, 200)?.label).toBe("B")
  expect(renderer.hitTest(100, 100)).toBeUndefined()
})

describe("a picture laid over it", () => {
  const image = { id: "plan", src: "plan.jpg", ...CENTER, widthM: 200, headingDeg: 90, opacity: 0.5 }
  const painted = (placedPicture?: string) => {
    const { frame, context } = frameWith({ pictures: [{ image, source: {} as CanvasImageSource, aspect: 2 }], placedPicture })
    const renderer = new ObserverMapRenderer(context as unknown as CanvasRenderingContext2D)
    renderer.paint(frame)
    return { renderer, context, centre: context.moves[0] }
  }

  it("is at its place, in its proportions, its top turned clockwise from north", () => {
    const { context, centre } = painted()
    const { width, height, x, y } = context.images[0]
    // 200 m of the 400 m or more the 200 px of the map show.
    expect(width).toBeGreaterThan(20)
    expect(width).toBeLessThanOrEqual(100)
    expect(height).toBeCloseTo(width / 2, 6)
    expect([x, y]).toEqual([-width / 2, -height / 2])
    expect(centre.x).toBeCloseTo(100, 0)
    expect(context.turns).toEqual([Math.PI / 2])
  })

  it("is found under a point as it is turned, not as it is in its file", () => {
    const { renderer, context, centre } = painted()
    const along = context.images[0].width / 2 - 2
    // Turned a quarter, it is taller than wide.
    expect(renderer.pictureAt(centre.x, centre.y + along)?.id).toBe("plan")
    expect(renderer.pictureAt(centre.x + along, centre.y)).toBeUndefined()
  })

  it("has the corner it is sized by where that corner is once turned", () => {
    const { renderer, context, centre } = painted("plan")
    const { width, height } = context.images[0]
    // The top right corner, a quarter clockwise: bottom right.
    expect(renderer.onPictureCorner("plan", centre.x + height / 2, centre.y + width / 2)).toBe(true)
    expect(renderer.onPictureCorner("plan", centre.x - height / 2, centre.y - width / 2)).toBe(false)
    expect(renderer.onPictureCorner("other", centre.x + height / 2, centre.y + width / 2)).toBe(false)
  })
})

it("marks a phenomenon whose place is known there, with the way it was seen for a click to turn to", () => {
  const { frame, context } = frameWith({ phenomena: [{ ...CENTER, azimuthDeg: 40, altitudeDeg: 3, label: "The craft" }] })
  const renderer = new ObserverMapRenderer(context as unknown as CanvasRenderingContext2D)
  renderer.paint({ ...frame, position: undefined, markers: [] })
  expect(renderer.hitTest(100, 100)).toMatchObject({ kind: "phenomenon", label: "The craft", azimuthDeg: 40, altitudeDeg: 3 })
})

describe("the other witnesses", () => {
  const painted = (witnesses: ObserverMapFrame["witnesses"]) => {
    const { frame, context } = frameWith({ headingDeg: undefined, witnesses, observerLabel: "Betty", observerAccount: "betty.json" })
    Object.assign(context, { roundRect() {}, measureText: () => ({ width: 12 }) })
    const renderer = new ObserverMapRenderer(context as unknown as CanvasRenderingContext2D)
    renderer.paint(frame)
    const markOf = (initials: string) => context.texts.find(({ text }) => text === initials)!
    return { renderer, markOf }
  }

  it("are each found by their own mark when they share one car with the observer", () => {
    const { renderer, markOf } = painted([
      { ...CENTER, label: "Vickie", initials: "VL", account: "vickie.json" }, { ...CENTER, label: "Colby", initials: "CL", account: "colby.json" }
    ])
    const [vickie, colby] = [markOf("VL"), markOf("CL")]
    expect(renderer.hitTest(vickie.x, vickie.y)).toMatchObject({ kind: "witness", label: "Vickie", account: "vickie.json" })
    expect(renderer.hitTest(colby.x, colby.y)).toMatchObject({ kind: "witness", label: "Colby", account: "colby.json" })
    expect(renderer.hitTest(100, 100)).toMatchObject({ kind: "observer", account: "betty.json" })
  })

  it("are marked on the edge when they stand beyond it", () => {
    const { renderer, markOf } = painted([{ lat: CENTER.lat, lng: CENTER.lng - 1, label: "Cabansag", initials: "EC" }])
    const mark = markOf("EC")
    expect(mark.x).toBe(15)
    expect(renderer.hitTest(mark.x, mark.y)?.label).toBe("Cabansag")
  })
})

describe("turned the way the witness looks", () => {
  const turned = (overrides: Partial<ObserverMapFrame> = {}) => {
    const { frame, context } = frameWith({ headingDeg: 90, upDeg: 90, northLabel: "North up", bearings: [{ azimuthDeg: 90, altitudeDeg: 5, halfWidthDeg: 1, label: "Craft" }], ...overrides })
    const renderer = new ObserverMapRenderer(context as unknown as CanvasRenderingContext2D)
    renderer.paint(frame)
    return { renderer, context }
  }

  it("has the gaze up, and with it the cone and what was seen there", () => {
    const { renderer, context } = turned()
    const cone = coneOf(context)!
    expect((cone.from + cone.to) / 2).toBeCloseTo(-Math.PI / 2, 6)
    expect(renderer.hitTest(100, 60)?.label).toBe("Craft")
    expect(renderer.hitTest(140, 100)).toBeUndefined()
  })

  it("has what stood east of the witness above them", () => {
    const { context } = turned({ decor: [{ ...CENTER, lng: CENTER.lng + 0.0008, label: "car" }] })
    const car = context.rects[0]
    expect(car.x + 3.5).toBeCloseTo(100, 0)
    expect(car.y).toBeLessThan(90)
  })

  it("offers its north mark to be pressed only when there is a gaze to turn to", () => {
    expect(turned().renderer.hitTest(186, 18)).toMatchObject({ kind: "north", label: "North up" })
    expect(turned({ northLabel: undefined }).renderer.hitTest(186, 18)).toBeUndefined()
  })
})
