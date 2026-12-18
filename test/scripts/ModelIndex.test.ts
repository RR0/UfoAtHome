import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, beforeEach, describe, expect, it } from "vitest"
import { ModelIndex } from "../../site/ModelIndex.js"
import { UfoAtHomeModelCatalogue } from "../../src/modules/models/UfoAtHomeModelCatalogue.js"

describe("ModelIndex", () => {
  let dir: string

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "models-"))
    await mkdir(join(dir, "craft"))
  })

  afterEach(() => rm(dir, { recursive: true }))

  const served = async (content: string): Promise<string> => {
    await writeFile(join(dir, "craft", "craft.gltf"), content)
    await writeFile(join(dir, "index.json"), JSON.stringify({ version: 1, models: [{ id: "craft", file: "craft/craft.gltf" }] }))
    await new ModelIndex(dir).stamp()
    return readFile(join(dir, "index.json"), "utf8")
  }

  it("gives a model drawn again another address, and an unchanged one the same", async () => {
    const before = await served("folding legs")
    expect(await served("folding legs")).toBe(before)
    expect(await served("sliding legs")).not.toBe(before)
  })

  it("is followed by the components' catalogue", async () => {
    const index = await served("sliding legs")
    const catalogue = new UfoAtHomeModelCatalogue({
      indexUrls: ["https://example.org/models/index.json?v=1"],
      fetchImpl: async () => new Response(index)
    })
    expect((await catalogue.entry("craft"))!.url).toMatch(/^https:\/\/example\.org\/models\/craft\/craft\.gltf\?v=[0-9a-f]{12}$/)
  })
})
