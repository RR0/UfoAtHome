import { describe, expect, it } from "vitest"
import scene from "../../src/component/SceneElement.ts?raw"

describe("vehicleRuntime", () => {
  it("is brought in by a scene only when it has a vehicle to hear, never by its static imports", () => {
    const statics = scene.split("\n").filter((line: string) => /^import (?!type)/.test(line))

    expect(statics.filter((line: string) => /VehicleAudio|VehicleHearing|VehicleDrive|vehicleRuntime/.test(line))).toEqual([])
    expect(scene).toContain("import(\"./vehicleRuntime.js\")")
  })
})
