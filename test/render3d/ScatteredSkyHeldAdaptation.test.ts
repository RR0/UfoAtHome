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
  expect(readSkyViews).toHaveBeenCalledWith(false)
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
