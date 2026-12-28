import { prepareRailways, type RailwayRequest } from "./RailwayPreparation.js"

self.onmessage = ({ data }: MessageEvent<RailwayRequest>) => {
  const result = prepareRailways(data)
  const buffers: Transferable[] = []
  for (const geometry of [result.cut, ...result.parts.map(([, part]) => part)]) {
    if (!geometry) continue
    for (const [, array] of geometry.attributes) buffers.push(array.buffer)
    if (geometry.index) buffers.push(geometry.index.buffer)
  }
  if (result.cut) for (const bin of result.cut.bins.values()) buffers.push(bin.buffer)
  for (const { surface, indices } of result.formations) {
    if (surface instanceof Float64Array) buffers.push(surface.buffer)
    if (indices) buffers.push(indices.buffer)
  }
  self.postMessage(result, { transfer: buffers })
}
