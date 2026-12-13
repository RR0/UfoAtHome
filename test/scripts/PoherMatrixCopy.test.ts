import { existsSync, readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"
import { PoherMatrix } from "../../src/engine/witness/PoherMatrix.js"
import type { PoherMatrixVersion } from "../../src/engine/witness/PoherMatrix.js"

/** rr0.org beside this repository, whose files the copy is taken from: checked when it is there. */
const RR0 = resolve(process.cwd(), "../rr0.org")
const present = existsSync(resolve(RR0, PoherMatrix.VERSIONS["rr0-2026"]))

describe("The copy of the Poher matrix the scenes read", () => {
  for (const version of Object.keys(PoherMatrix.FILES) as PoherMatrixVersion[]) {
    it.skipIf(!present)(`holds rr0.org's ${version} unchanged (copy src/assets/poher/${version} again from ${PoherMatrix.VERSIONS[version]} if not)`, () => {
      const files = PoherMatrix.FILES[version]
      for (const url of [files.matrix, ...Object.values(files.labels), ...(files.reasons ? [files.reasons] : [])]) {
        // The address is the test page's or a file's, as the environment gives import.meta.url: the copy is found by its path in assets.
        const copy = resolve(process.cwd(), "src", url.slice(url.indexOf("assets/poher/")))
        const name = copy.slice(copy.lastIndexOf("/") + 1)
        expect(readFileSync(copy, "utf8"), name).toBe(readFileSync(resolve(RR0, PoherMatrix.VERSIONS[version], name), "utf8"))
      }
    })
  }
})
