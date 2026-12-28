import { afterEach, describe, expect, it, vi } from "vitest"
import { SnapshotAnnexes } from "../../../../src/render3d/terrain/snapshot/SnapshotAnnexes.js"

const budget = SnapshotAnnexes.MAX_NETWORK_BYTES

function response(size: number): Response {
  return { ok: true, arrayBuffer: async () => new ArrayBuffer(size) } as Response
}

function pendingRead() {
  let finish!: (value: Response) => void
  const pending = new Promise<Response>(resolve => { finish = resolve })
  return { pending, finish }
}

afterEach(() => {
  SnapshotAnnexes.release()
  vi.unstubAllGlobals()
})

describe("SnapshotAnnexes", () => {
  it("evicts by bytes and last use, preserving pending preloads and sharing them with visible scenes", async () => {
    const slow = pendingRead()
    const network = vi.fn(async (url: string) => {
      if (url === "slow") return slow.pending
      return response(url === "relief" ? budget - 2 : url === "roads" ? 2 : 1)
    })
    vi.stubGlobal("fetch", network)
    const preload = SnapshotAnnexes.preload("slow")
    const relief = SnapshotAnnexes.preload("relief")
    await relief
    await SnapshotAnnexes.bytes("roads")
    expect(SnapshotAnnexes.bytes("relief")).toBe(relief)
    await SnapshotAnnexes.bytes("imagery")
    expect(SnapshotAnnexes.bytes("relief")).toBe(relief)
    expect(SnapshotAnnexes.bytes("slow")).toBe(preload)
    slow.finish(response(1))
    await preload
    expect(SnapshotAnnexes.bytes("slow")).toBe(preload)
    expect(network).toHaveBeenCalledTimes(4)
    await SnapshotAnnexes.bytes("roads")
    expect(network).toHaveBeenCalledTimes(5)
  })

  it("serves oversized annexes once without displacing other data or losing unsaved editor bytes", async () => {
    const network = vi.fn(async (url: string) => response(url === "large" ? budget + 1 : 1))
    vi.stubGlobal("fetch", network)
    const held = new Uint8Array([9])
    SnapshotAnnexes.hold("edited", held)
    const small = SnapshotAnnexes.bytes("small")
    await small
    expect((await SnapshotAnnexes.bytes("large")).byteLength).toBe(budget + 1)
    expect(SnapshotAnnexes.bytes("small")).toBe(small)
    expect(await SnapshotAnnexes.bytes("edited")).toBe(held)
    await SnapshotAnnexes.bytes("large")
    expect(network).toHaveBeenCalledTimes(3)
  })

  it.each([true, false])("ignores an obsolete fetch after an editor replacement (success = %s)", async ok => {
    const old = pendingRead()
    const url = `edited-${ok}`
    const obsolete = SnapshotAnnexes.bytes(url, () => old.pending)
    const held = new Uint8Array([7])
    SnapshotAnnexes.hold(url, held)
    expect(await SnapshotAnnexes.bytes(url)).toBe(held)
    SnapshotAnnexes.release()
    const fresh = SnapshotAnnexes.bytes(url, async () => response(1))
    await fresh
    old.finish(ok ? response(budget) : { ok, status: 404 } as Response)
    if (ok) await obsolete
    else await expect(obsolete).rejects.toThrow("404")
    expect(SnapshotAnnexes.bytes(url)).toBe(fresh)
  })
})
