/** FNV-1a over the exact bytes of a reference texture or geometry attribute. */
export function bufferChecksum(data: ArrayBufferView): number {
  const bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
  return bytes.reduce((h, b) => Math.imul(h ^ b, 16777619), 2166136261) >>> 0
}
