import RailwayWorker from "./RailwayWorker.ts?worker&inline"
import { geometryData, geometryOf, type RailwayRequest, type RailwayResult } from "./RailwayPreparation.js"
import type { RailwaySystem } from "./RailwaySystem.js"
import type { Mesh } from "three"
import { RailwayCuttings } from "./RailwayCuttings.js"

/** One speculative patch. Keep the original buffers on the page so a seek,
 * a missed deadline or a blocked worker can use the normal path immediately. */
export async function prepareRailwaysAhead(system: RailwaySystem, patch: Mesh, request: Omit<RailwayRequest, "ground">, signal: AbortSignal) {
  const prepared = await prepareRailwayParts(system, patch, request, signal)
  if (prepared) return system.fitGroundInSteps(patch, prepared.cut)
}

/** A visible patch keeps its old cut until the replacement materials
 * and height queries are ready. Only populate the detached system here. */
export async function prepareRailwayParts(system: RailwaySystem, patch: Mesh, request: Omit<RailwayRequest, "ground">, signal: AbortSignal) {
  const result = await build(patch, request, signal)
  if (!result || signal.aborted) return undefined
  system.adopt(result.centres, result.formations, new Map(result.parts.map(([name, part]) => [name, geometryOf(part)])))
  return { cut: result.cut && { geometry: geometryOf(result.cut), bins: result.cut.bins } }
}

function build(patch: Mesh, request: Omit<RailwayRequest, "ground">, signal: AbortSignal): Promise<RailwayResult | undefined> {
  return new Promise(resolve => {
    if (signal.aborted) return resolve(undefined)
    let worker: Worker | undefined
    const finish = (result?: RailwayResult) => {
      signal.removeEventListener("abort", cancel)
      worker?.terminate()
      resolve(result)
    }
    const cancel = () => finish()
    try {
      const ground = geometryData(RailwayCuttings.sourceGeometry(patch))
      worker = new RailwayWorker()
      signal.addEventListener("abort", cancel)
      worker.onmessage = ({ data }: MessageEvent<RailwayResult>) => finish(data)
      worker.onerror = event => { event.preventDefault(); cancel() }
      worker.onmessageerror = cancel
      worker.postMessage({ ...request, ground })
    } catch {
      cancel()
    }
  })
}
