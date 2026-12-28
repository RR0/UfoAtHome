/**
 * Where a recording's annexes are read from (see Snapshots): beside its file, or from the editor that has just taken them and not saved
 * them yet.
 *
 * One page-wide table, by absolute address, because a page may hold several scenes of the same recording (the scene, its seek preview, a
 * case's other observers) and each would otherwise fetch the same files again.
 */
export class SnapshotAnnexes {
  /** What an editor holds and has not saved, by the address the annex will have: read before the network. */
  private static readonly held = new Map<string, Uint8Array>()
  /** Room for a large terrain and the next scene's preload. Unsaved editor data is never evicted. */
  static readonly MAX_NETWORK_BYTES = 16 * 1024 * 1024
  /** Oldest request first. A pending read has no size yet and must stay available for other readers. */
  private static readonly loaded = new Map<string, { promise: Promise<Uint8Array>; size: number }>()
  private static retainedBytes = 0
  /** Changes at every change of what is held, so that a scene can tell its annexes are not the ones it read. */
  static generation = 0

  /** The annex's absolute address, `src` read against the recording's (the page's, for a recording with no address of its own). */
  static address(src: string, documentUrl: string | undefined): string {
    const base = documentUrl ?? (typeof location === "undefined" ? "http://localhost/" : location.href)
    return new URL(src, base).href
  }

  /** Holds `bytes` as the annex at `url`, in place of anything read there before. */
  static hold(url: string, bytes: Uint8Array): void {
    SnapshotAnnexes.held.set(url, bytes)
    SnapshotAnnexes.forget(url)
    SnapshotAnnexes.generation++
  }

  /** Forgets every annex held: a new recording is open. */
  static release(): void {
    if (SnapshotAnnexes.held.size === 0) return
    SnapshotAnnexes.held.clear()
    SnapshotAnnexes.generation++
  }

  private static forget(url: string): void {
    const entry = SnapshotAnnexes.loaded.get(url)
    if (!entry) return
    SnapshotAnnexes.retainedBytes -= entry.size
    SnapshotAnnexes.loaded.delete(url)
  }

  static bytes(url: string, fetchImpl: typeof fetch = fetch.bind(globalThis)): Promise<Uint8Array> {
    const held = SnapshotAnnexes.held.get(url)
    if (held) return Promise.resolve(held)
    const cached = SnapshotAnnexes.loaded.get(url)
    if (cached) {
      SnapshotAnnexes.loaded.delete(url)
      SnapshotAnnexes.loaded.set(url, cached)
      return cached.promise
    }
    const promise = fetchImpl(url).then(async response => {
      if (!response.ok) throw new Error(`Frozen data not found (${response.status}): ${url}`)
      return new Uint8Array(await response.arrayBuffer())
    })
    const entry = { promise, size: 0 }
    SnapshotAnnexes.loaded.set(url, entry)
    void promise.then(bytes => {
      // The editor may have replaced this read while it was in flight.
      if (SnapshotAnnexes.loaded.get(url) !== entry) return
      if (!bytes.byteLength || bytes.byteLength > SnapshotAnnexes.MAX_NETWORK_BYTES) {
        SnapshotAnnexes.forget(url)
        return
      }
      entry.size = bytes.byteLength
      SnapshotAnnexes.retainedBytes += entry.size
      for (const [key, other] of SnapshotAnnexes.loaded) {
        if (SnapshotAnnexes.retainedBytes <= SnapshotAnnexes.MAX_NETWORK_BYTES) break
        if (other.size) SnapshotAnnexes.forget(key)
      }
    }, () => {
      // A transient failure must be retried, without dropping a newer read.
      if (SnapshotAnnexes.loaded.get(url) === entry) SnapshotAnnexes.forget(url)
    })
    return promise
  }

  /** The next scene's network data, at lower priority than visible resources.
   * Kept in the same table as ordinary reads, so selecting it does not fetch twice. */
  static preload(url: string): Promise<Uint8Array> {
    return SnapshotAnnexes.bytes(url, (input, init) => fetch(input, { ...init, priority: "low" }))
  }

  static async json<T>(url: string): Promise<T> {
    return JSON.parse(new TextDecoder().decode(await SnapshotAnnexes.bytes(url))) as T
  }

  /** The files of a zip annex, by name. fflate is fetched with the first one: a recording without one never needs it. */
  static async zip(url: string): Promise<Record<string, Uint8Array>> {
    const bytes = await SnapshotAnnexes.bytes(url)
    const { unzipSync } = await import("fflate")
    return unzipSync(bytes)
  }
}
