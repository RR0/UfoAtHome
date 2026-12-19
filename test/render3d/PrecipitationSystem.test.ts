import { Color, Group, InstancedBufferGeometry, Mesh } from "three"
import { describe, expect, it, vi } from "vitest"
import { DEFAULT_WEATHER, puddleCoverage } from "../../src/engine/model/Weather.js"
import { WeatherTrack } from "../../src/engine/model/WeatherTrack.js"
import { PrecipitationSystem } from "../../src/render3d/PrecipitationSystem.js"

describe("precipitation", () => {
  it("interpolates stated surface, size and rebound including zero after a recording round trip", () => {
    const track = new WeatherTrack()
    track.addKeyframe(0, { ...DEFAULT_WEATHER, precipitationType: "hail", precipitationIntensity: 1,
      precipitationSize: 1, precipitationBounce: 0, puddles: .6, windDirectionDeg: 350 })
    track.addKeyframe(10000, { ...DEFAULT_WEATHER, precipitationSize: 0, precipitationBounce: .8, puddles: 0, windDirectionDeg: 10 })
    const restored = WeatherTrack.fromJSON(JSON.parse(JSON.stringify(track)))
    expect(restored.getActualWeatherAt(5000)).toMatchObject({
      precipitationSize: .5, precipitationBounce: .4, puddles: .3, windDirectionDeg: 0
    })
    expect(restored.getActualWeatherAt(10000)?.puddles).toBe(0)
  })

  it("uses the current shower only when no surface was stated", () => {
    const rain = { ...DEFAULT_WEATHER, precipitationType: "rain" as const, precipitationIntensity: .8, precipitationAmount: .5 }
    expect(puddleCoverage(rain)).toBeCloseTo(.2)
    expect(puddleCoverage({ ...rain, puddles: 0 })).toBe(0)
    const wet = new PrecipitationSystem("none", 6)
    wet.setWeather({ ...DEFAULT_WEATHER, puddles: .65 })
    expect(wet.group.children).toHaveLength(0)
    expect(wet.particles).toBeUndefined()
    wet.dispose()
  })

  it.each(["snow", "hail"] as const)("changes the amount and wind of %s without rewriting any seed", kind => {
    const fall = new PrecipitationSystem(kind, 6)
    const weather = { ...DEFAULT_WEATHER, precipitationType: kind, precipitationIntensity: 1, windSpeed: 6, windDirectionDeg: 90 }
    fall.setWeather(weather)
    const { geometry, material } = fall.particles!
    const attribute = kind === "snow" ? "position" : "seed"
    const seeds = geometry.getAttribute(attribute)
    const visible = () => geometry instanceof InstancedBufferGeometry ? geometry.instanceCount : geometry.drawRange.count
    const count = visible()
    for (let frame = 0; frame < 60; frame++) fall.advance(1 / 60)
    const drift = material.uniforms.uTravel.value
    expect(drift.x).toBeCloseTo(kind === "snow" ? 6 : 1.98)
    expect(drift.y).toBeCloseTo(0)
    fall.setWeather({ ...weather, precipitationIntensity: .5, precipitationAmount: .5, precipitationBounce: 0, windDirectionDeg: 0 })
    expect(material.uniforms.uBounce.value).toBe(0)
    expect(material.uniforms.uWind.value.y).toBeLessThan(0)
    expect(visible()).toBe(Math.round(count / 4))
    expect(fall.particles!.geometry.getAttribute(attribute)).toBe(seeds)
    expect(material.uniforms.uTime.value).toBeCloseTo(1)
    fall.setWeather({ ...weather, precipitationIntensity: 0 })
    expect(fall.particles!.visible).toBe(false)
    fall.dispose()
  })

  it("moves the impact surface with the relief and only samples again outside the margin", () => {
    const system = new PrecipitationSystem("hail", 6)
    const patch = new Mesh()
    const sample = vi.fn((x: number, z: number) => 7 + .05*x + .01*z)
    const prepare = () => system.prepare(new Color(), 0, 8.6, 900, patch, sample)
    prepare()
    expect(system.particles!.material.uniforms.uCentre.value.y).toBe(7)
    const calls = sample.mock.calls.length
    patch.position.x = -.3
    prepare()
    expect(sample).toHaveBeenCalledTimes(calls)
    expect(system.particles!.material.uniforms.uCentre.value.x).toBeCloseTo(-.3)
    patch.position.x = -5
    prepare()
    expect(sample).toHaveBeenCalledTimes(calls * 2)
    const parent = new Group().add(system.group)
    const dispose = vi.spyOn(system.particles!.geometry, "dispose")
    system.dispose()
    expect(parent.children).toHaveLength(0)
    expect(dispose).toHaveBeenCalledOnce()
  })
})
