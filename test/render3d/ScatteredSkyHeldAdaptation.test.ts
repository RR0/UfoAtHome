import { Vector2, Vector3 } from "three"
import { expect, test, vi } from "vitest"
import { ScatteredSky, type ScatteredSkyState } from "../../src/render3d/ScatteredSky.js"

/** A sky without a graphics card, whose views are read back as they are asked for. */
function skyWithoutCard() {
  const sky = Object.create(ScatteredSky.prototype) as ScatteredSky & Record<string, any>
  const readSkyViews = vi.fn(() => Promise.resolve([new Float32Array(0), new Float32Array(0)]))
  const onChange = vi.fn()
  Object.assign(sky, {
    onChange, hasViews: true, ambientColours: {}, drawnKey: "", readKey: "", adaptationHeld: false, reading: false, readAgain: false,
    drawnSunScale: 1, drawnGlow: 0, drawnFlareScale: 0,
    effectiveSunScale: () => 1, adaptFromViews: vi.fn(),
    tables: { ready: true, renderSkyViews: vi.fn(), readSkyViews },
    material: { uniforms: new Proxy({} as Record<string, any>, {
      get: (target, name: string) => target[name] ??= { value: name.endsWith("Azimuth") ? new Vector2() : new Vector3() }
    }) }
  })
  vi.spyOn(ScatteredSky as any, "excessOf").mockReturnValue([])
  return { sky, readSkyViews, onChange }
}

const at = (moonAltitudeDeg: number): ScatteredSkyState => ({
  altitudeM: 30, sun: { altitudeDeg: -15.4, azimuthDeg: 270 }, moon: { altitudeDeg: moonAltitudeDeg, azimuthDeg: 60, magnitude: -11.8 }
} as ScatteredSkyState)

test("the instants of a pose are not adapted to: reading them back asked for the pose again, for ever", async () => {
  const { sky, readSkyViews } = skyWithoutCard()
  sky.update(at(-0.68))
  expect(readSkyViews).toHaveBeenCalledWith(false, false)
  expect(readSkyViews).toHaveBeenCalledTimes(1)
  await new Promise(resolve => setTimeout(resolve))
  sky.holdAdaptation(true)
  sky.update(at(-0.74))
  sky.update(at(-0.68))
  sky.holdAdaptation(false)
  await new Promise(resolve => setTimeout(resolve))
  expect(readSkyViews).toHaveBeenCalledTimes(1)
})

test("an instant first drawn within a pose is adapted to once it is the one shown", async () => {
  const { sky, readSkyViews } = skyWithoutCard()
  sky.update(at(-0.68))
  await new Promise(resolve => setTimeout(resolve))
  sky.holdAdaptation(true)
  sky.update(at(-0.74))
  sky.holdAdaptation(false)
  sky.update(at(-0.74))
  expect(readSkyViews).toHaveBeenCalledTimes(2)
})

test("turning the source at constant height reuses the views and updates the angular light", () => {
  const { sky, readSkyViews } = skyWithoutCard()
  const state = at(5)
  sky.update(state)
  Object.assign(sky, { views: { sun: new Float32Array(), moon: new Float32Array() }, airlightAzimuths: [270, 60, 0] })
  const turned = { ...state, sun: { ...state.sun, azimuthDeg: 90 } }
  sky.holdAdaptation(true)
  sky.update(turned)
  expect((sky as any).adaptFromViews).not.toHaveBeenCalled()
  sky.holdAdaptation(false)
  sky.update(turned)
  expect((sky as any).adaptFromViews).toHaveBeenCalledOnce()
  expect(readSkyViews).toHaveBeenCalledTimes(1)
})

test("the loader waits for the asynchronous sky without reading the same pixels twice", async () => {
  const { sky, readSkyViews } = skyWithoutCard()
  const readSkyViewNow = vi.fn()
  Object.assign(sky.tables, { readSkyViewNow })
  Object.assign(sky, { hasViews: false, ambientColours: undefined, behindLoader: () => true })
  sky.update(at(4))
  expect(readSkyViewNow).not.toHaveBeenCalled()
  expect(sky.ambient).toBeUndefined()
  expect(readSkyViews).toHaveBeenCalledWith(false, true)
  expect(readSkyViews).toHaveBeenCalledOnce()
  expect((sky as any).adaptFromViews).not.toHaveBeenCalled()
  await Promise.resolve()
  expect((sky as any).adaptFromViews).toHaveBeenCalledOnce()
})

test("the first sky reading cannot release the loader with views from a superseded altitude", async () => {
  const { sky, readSkyViews } = skyWithoutCard()
  Object.assign(sky, { hasViews: false, ambientColours: undefined, behindLoader: () => true })
  const low = at(4)
  const high = { ...low, altitudeM: 1200 }
  sky.update(low)
  sky.update(high)
  await Promise.resolve()
  expect((sky as any).adaptFromViews).not.toHaveBeenCalled()
  expect(readSkyViews).toHaveBeenCalledTimes(2)
  await Promise.resolve()
  expect((sky as any).adaptFromViews).toHaveBeenCalledExactlyOnceWith(expect.any(Float32Array), expect.any(Float32Array), high, undefined)
})

test.each([false, true])("a first immediate draw has its light synchronously, including in a held exposure (%s)", held => {
  const { sky, readSkyViews } = skyWithoutCard()
  const readSkyViewNow = vi.fn(() => new Float32Array(0))
  Object.assign(sky.tables, { readSkyViewNow })
  Object.assign(sky, { hasViews: false, ambientColours: undefined, behindLoader: () => held })
  sky.holdAdaptation(held)
  sky.update(at(4))
  expect(readSkyViewNow.mock.calls).toEqual([["sun"], ["moon"]])
  expect((sky as any).adaptFromViews).toHaveBeenCalledOnce()
  expect(readSkyViews).toHaveBeenCalledTimes(held ? 0 : 1)
})
