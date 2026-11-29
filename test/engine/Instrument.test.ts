import { describe, expect, it } from "vitest"
import { INSTRUMENTS, Instruments } from "../../src/engine/instrument/Instrument.js"
import { LimitingMagnitude } from "../../src/engine/instrument/LimitingMagnitude.js"
import type { Instrument } from "../../src/engine/instrument/Instrument.js"

describe("Instruments", () => {
  describe("the star a bright light grows, which belongs to the aperture and not to the style", () => {
    it("gives an eye none at all", () => {
      // The correction this exists for: the scene drew a six-pointed Sun for every sighting,
      // including the ones somebody simply looked up at. An eye has no blades and no straight edge
      // to diffract at, so a bright light in it is ROUND — which is what every photograph taken
      // through a wide-open phone lens shows too, and what the reader was seeing in ours instead.
      expect(Instruments.starPointsOf(Instruments.default)).toBe(0)
      expect(Instruments.default.apertureBlades).toBeUndefined()
    })

    it("counts an even blade count once and an odd one twice, which is what parallel edges do", () => {
      // Each straight blade throws a pair of spikes across itself. With an even count the opposite
      // blades are parallel and their spikes land on each other; with an odd count none are, so
      // every blade keeps its own pair. Six blades, six spikes; five blades, ten.
      expect(Instruments.starPointsOf({ id: "x", category: "camera", name: "x", projection: "rectilinear", apertureBlades: 6 })).toBe(6)
      expect(Instruments.starPointsOf({ id: "x", category: "camera", name: "x", projection: "rectilinear", apertureBlades: 8 })).toBe(8)
      expect(Instruments.starPointsOf({ id: "x", category: "camera", name: "x", projection: "rectilinear", apertureBlades: 5 })).toBe(10)
      expect(Instruments.starPointsOf({ id: "x", category: "camera", name: "x", projection: "rectilinear", apertureBlades: 7 })).toBe(14)
    })

    it("treats an aperture too round to have corners as having none", () => {
      // Two blades cannot close a polygon, and a lens shot wide open has swung its blades clear of
      // the beam entirely — both are round openings, and a round opening has no edge to diffract at.
      expect(Instruments.starPointsOf({ id: "x", category: "camera", name: "x", projection: "rectilinear", apertureBlades: 0 })).toBe(0)
      expect(Instruments.starPointsOf({ id: "x", category: "camera", name: "x", projection: "rectilinear", apertureBlades: 2 })).toBe(0)
    })

    it("gives the camera preset a real count, so a photographed Sun is starred and a seen one is not", () => {
      const camera = INSTRUMENTS.find(instrument => instrument.id === "rectilinear-lens")!
      expect(Instruments.starPointsOf(camera)).toBeGreaterThan(0)
    })
  })
  describe("the format, which is the picture a device actually makes", () => {
    const byId = (id: string): Instrument => INSTRUMENTS.find(instrument => instrument.id === id)!

    it("derives the field from the millimetres rather than being told an angle", () => {
      // 2·atan(h / 2f), and nothing else. The 50 mm lens on a 24 mm-tall frame gives the 27 degrees
      // everybody who has used one knows, and the 43 mm lens on a square 28 mm frame gives 36.
      expect(Instruments.fieldOfViewDeg(byId("slr-35mm-50"))).toBeCloseTo(26.99, 1)
      expect(Instruments.fieldOfViewDeg(byId("instamatic-126"))).toBeCloseTo(36.06, 1)
      // A phone's "26 mm equivalent": 53 degrees tall held sideways, 67 across.
      expect(Instruments.fieldOfViewDeg(byId("phone-landscape"))).toBeCloseTo(53.13, 1)
    })

    it("makes holding a phone upright a different picture, not a rotated one", () => {
      const upright = byId("phone-portrait")
      const sideways = byId("phone-landscape")
      // The same silicon: the two fields are each other's, swapped.
      expect(Instruments.fieldOfViewDeg(upright)).toBeCloseTo(67.38, 1)
      expect(Instruments.aspectOf(upright)).toBeCloseTo(1 / Instruments.aspectOf(sideways), 6)
      // And the upright one is TALLER than it is wide, which no other entry here is.
      expect(Instruments.aspectOf(upright)).toBeLessThan(1)
      expect(Instruments.aspectOf(sideways)).toBeGreaterThan(1)
    })

    it("keeps a square frame square, which is the whole point of stating a format", () => {
      expect(Instruments.aspectOf(byId("instamatic-126"))).toBe(1)
    })

    it("leaves an eye, and a camera nobody identified, with no frame at all", () => {
      // The absence is the statement: an eye has no rectangle, and inventing one for an
      // unidentified camera would be inventing evidence. Both fall back to the scene's own shape.
      expect(Instruments.default.frame).toBeUndefined()
      expect(byId("rectilinear-lens").frame).toBeUndefined()
      expect(Instruments.aspectOf(Instruments.default)).toBeCloseTo(16 / 9, 6)
      expect(Instruments.fieldOfViewDeg(Instruments.default)).toBe(Instruments.UNAIDED_FIELD_DEG)
    })
  })

  describe("the catalogue's dates", () => {
    it("offers nobody a telephone in 1964, and no Instamatic today", () => {
      const ids = (year: number | undefined) => Instruments.availableAt(year).map(instrument => instrument.id)
      expect(ids(1964)).toContain("instamatic-126")
      expect(ids(1964)).toContain("slr-35mm-50")
      expect(ids(1964)).not.toContain("phone-portrait")
      expect(ids(2020)).toContain("phone-portrait")
      expect(ids(2020)).not.toContain("instamatic-126")
      // Before any of them: the eye, and a camera stated so generically that no date bounds it.
      // (plus the generic telescopes, which existed long before).
      expect(ids(1900)).toEqual(["eye", "rectilinear-lens", "telescope-generic-60-700", "telescope-generic-60-1000"])
      // An undated sighting is not an argument for hiding anything.
      expect(ids(undefined).length).toBe(INSTRUMENTS.length)
    })

    it("still resolves a device a file names out of its own time, since the record is the record", () => {
      // availableAt narrows a CHOICE. byId reports what the file claims; correcting it silently
      // would be this project editing account.
      expect(Instruments.byId("phone-portrait").id).toBe("phone-portrait")
    })
  })
})

describe("digital SLR catalogue (Stellarium sensors)", () => {
  it("gives a full-frame body the film SLR's field and an APS-C body a narrower one", () => {
    const fullFrame = Instruments.byId("eos-5d-iii")
    const apsc = Instruments.byId("eos-70d")
    expect(fullFrame.id).toBe("eos-5d-iii")
    expect(Instruments.fieldOfViewDeg(fullFrame)).toBeCloseTo(Instruments.fieldOfViewDeg(Instruments.byId("slr-35mm-50")), 6)
    expect(Instruments.fieldOfViewDeg(apsc)).toBeLessThan(Instruments.fieldOfViewDeg(fullFrame))
  })

  it("keeps the pixel pitch as the detail the receptor keeps, and dates the body", () => {
    const body = Instruments.byId("nikon-d7000")
    expect(body.detailUm).toBe(4.78)
    expect(Instruments.availableAt(2005).map(i => i.id)).not.toContain("nikon-d7000")
    expect(Instruments.availableAt(2012).map(i => i.id)).toContain("nikon-d7000")
  })
})

describe("binoculars and telescopes (Stellarium catalogue)", () => {
  it("takes the true field of binoculars as the field, and a telescope's from focal length and field stop", () => {
    expect(Instruments.fieldOfViewDeg(Instruments.byId("binoculars-nikon-10x42-edg"))).toBe(6.5)
    const c8 = Instruments.fieldOfViewDeg(Instruments.byId("telescope-celestron-c8"))
    // 26 mm Plossl of 52 degrees behind 2032 mm: about 52 · 26 / 2032 = 0.67 degrees.
    expect(c8).toBeGreaterThan(0.6)
    expect(c8).toBeLessThan(0.75)
  })

  it("reaches the textbook depth: about 4 magnitudes for 10x50 and 7.3 for a 203 mm aperture", () => {
    const binoculars = LimitingMagnitude.gainOverEye(Instruments.byId("binoculars-jenoptem-10x50"))
    expect(binoculars).toBeGreaterThan(4)
    expect(binoculars).toBeLessThan(4.5)
    expect(LimitingMagnitude.gainOverEye(Instruments.byId("telescope-celestron-c8"))).toBeCloseTo(7.3, 0)
  })

  it("takes a dashcam's field through its fisheye, h/f, and a security camera's through its rectilinear lens", () => {
    // Through r = f·θ the 3.24 mm of a dashcam's sensor behind 3.2 mm is 58 degrees up and down; the rectilinear 2·atan(h/2f) would say 54.
    const dashcam = Instruments.byId("dashcam")
    expect(Instruments.fieldOfViewDeg(dashcam)).toBeCloseTo(58.0, 1)
    expect(Instruments.focalLengthMmFor(dashcam, Instruments.fieldOfViewDeg(dashcam))).toBeCloseTo(3.2, 9)
    expect(Instruments.fieldOfViewDeg(Instruments.byId("cctv"))).toBeCloseTo(53.1, 1)
  })

  it("gives the video cameras an exposure that follows the light late, and no star", () => {
    for (const id of ["dashcam", "cctv"]) {
      const camera = Instruments.byId(id)
      expect(camera.category).toBe("video")
      expect(camera.medium?.autoExposure).toBe(true)
      expect(camera.medium?.exposureFollowMs).toBe(500)
      expect(Instruments.starPointsOf(camera)).toBe(0)
    }
  })

  describe("the finest detail an instrument keeps of the sky", () => {
    it("is its thermal image's blur, through a turret", () => {
      // 3.9 pixels of 1280 across a frame 9.6 mm wide behind 650 mm: 0.0025°, above the diffraction of its 162 mm opening at 4 µm.
      const turret = Instruments.byId("airborne-thermal-turret")
      const fov = Instruments.fieldOfViewDeg(turret)
      const resolution = Instruments.resolutionDeg(turret, fov)!
      const widthDeg = 2 * Math.atan(9.6 / 1300) * 180 / Math.PI
      expect(resolution).toBeCloseTo(widthDeg / 1280 * 3.9, 6)
    })

    it("is its film's grain behind the focal its field means, and grows as the field widens", () => {
      const camera = INSTRUMENTS.find(instrument => instrument.detailUm !== undefined && instrument.frame && instrument.medium?.kind !== "thermal")!
      const fov = Instruments.fieldOfViewDeg(camera)
      const resolution = Instruments.resolutionDeg(camera, fov)!
      expect(resolution).toBeGreaterThanOrEqual(camera.detailUm! * 1e-3 / camera.frame!.focalLengthMm * 180 / Math.PI * 0.999)
      expect(Instruments.resolutionDeg(camera, fov * 2)!).toBeGreaterThan(resolution)
    })

    it("is not known through an eye", () => {
      expect(Instruments.resolutionDeg(Instruments.byId(undefined), 60)).toBeUndefined()
    })
  })
})
