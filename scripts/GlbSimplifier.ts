/**
 * Thins the triangles of a GLB whose primitives are plain (float positions, normals and, where it has them, texture coordinates, tightly packed, as
 * extract-ferguson-te20.py writes them), keeping every image and everything else of the file as it is.
 *
 * Each primitive is simplified by meshoptimizer to at most `ratio` of its triangles, and never past `error` (relative to the part's own
 * size): a part already simple stays as it is, which is why a tractor's flat mudguards lose most and its tyre treads little. The normals
 * and texture coordinates weigh in the simplification, so a seam of the texture is not dragged across the surface.
 *
 * Usage: npx tsx scripts/GlbSimplifier.ts <in.glb> <out.glb> [ratio = 0.4] [error = 0.004]
 */
import { readFileSync, writeFileSync } from "node:fs"
import { MeshoptSimplifier } from "meshoptimizer"

interface Accessor { bufferView: number; byteOffset?: number; componentType: number; count: number; type: string; min?: number[]; max?: number[] }
interface BufferView { buffer: number; byteOffset?: number; byteLength: number; byteStride?: number; target?: number }
interface Primitive { attributes: Record<string, number>; indices: number; material?: number }
interface Gltf {
  accessors: Accessor[]
  bufferViews: BufferView[]
  buffers: { byteLength: number }[]
  meshes: { primitives: Primitive[] }[]
  images?: { bufferView?: number }[]
}

class GlbSimplifier {
  static readonly NORMAL_WEIGHT = 0.5
  static readonly UV_WEIGHT = 1

  private readonly gltf: Gltf
  private readonly binary: Buffer
  private readonly chunks: Buffer[] = []
  private length = 0
  private readonly views: BufferView[] = []
  private readonly accessors: Accessor[] = []

  constructor(file: Buffer, private readonly ratio: number, private readonly error: number) {
    const jsonLength = file.readUInt32LE(12)
    this.gltf = JSON.parse(file.subarray(20, 20 + jsonLength).toString("utf8"))
    const binaryStart = 20 + jsonLength
    this.binary = file.subarray(binaryStart + 8, binaryStart + 8 + file.readUInt32LE(binaryStart))
  }

  async simplified(): Promise<{ glb: Buffer; before: number; after: number }> {
    await MeshoptSimplifier.ready
    let before = 0, after = 0
    for (const mesh of this.gltf.meshes) {
      for (const primitive of mesh.primitives) {
        const [triangles, kept] = this.simplify(primitive)
        before += triangles
        after += kept
      }
    }
    for (const image of this.gltf.images ?? []) {
      if (image.bufferView !== undefined) image.bufferView = this.push(this.slice(this.gltf.bufferViews[image.bufferView]))
    }
    this.gltf.accessors = this.accessors
    this.gltf.bufferViews = this.views
    this.gltf.buffers = [{ byteLength: this.length }]
    return { glb: this.pack(), before, after }
  }

  private simplify(primitive: Primitive): [number, number] {
    const positions = this.floats(primitive.attributes.POSITION)
    const normals = this.floats(primitive.attributes.NORMAL)
    const textured = primitive.attributes.TEXCOORD_0 !== undefined
    const uvs = textured ? this.floats(primitive.attributes.TEXCOORD_0) : new Float32Array(positions.length / 3 * 2)
    const indices = this.indices(primitive.indices)
    const vertexCount = positions.length / 3
    const attributes = new Float32Array(vertexCount * 5)
    for (let v = 0; v < vertexCount; v++) {
      attributes.set(normals.subarray(v * 3, v * 3 + 3), v * 5)
      attributes.set(uvs.subarray(v * 2, v * 2 + 2), v * 5 + 3)
    }
    const weights = [GlbSimplifier.NORMAL_WEIGHT, GlbSimplifier.NORMAL_WEIGHT, GlbSimplifier.NORMAL_WEIGHT, GlbSimplifier.UV_WEIGHT, GlbSimplifier.UV_WEIGHT]
    const target = Math.max(3, Math.floor(indices.length * this.ratio / 3) * 3)
    const [thinned] = MeshoptSimplifier.simplifyWithAttributes(indices, positions, 3, attributes, 5, weights, null, target, this.error)
    const [remap, kept] = MeshoptSimplifier.compactMesh(thinned)
    const compact = (source: Float32Array, size: number): Float32Array => {
      const out = new Float32Array(kept * size)
      for (let v = 0; v < vertexCount; v++) {
        const to = remap[v]
        if (to !== 0xffffffff && to < kept) out.set(source.subarray(v * size, v * size + size), to * size)
      }
      return out
    }
    const newPositions = compact(positions, 3)
    primitive.attributes = {
      POSITION: this.addFloats(newPositions, "VEC3", true),
      NORMAL: this.addFloats(compact(normals, 3), "VEC3", false),
      ...(textured ? { TEXCOORD_0: this.addFloats(compact(uvs, 2), "VEC2", false) } : {})
    }
    primitive.indices = this.addIndices(thinned, kept)
    return [indices.length / 3, thinned.length / 3]
  }

  private slice(view: BufferView): Buffer {
    const start = view.byteOffset ?? 0
    return this.binary.subarray(start, start + view.byteLength)
  }

  private floats(index: number): Float32Array {
    const accessor = this.gltf.accessors[index]
    const size = accessor.type === "VEC3" ? 3 : 2
    const start = (this.gltf.bufferViews[accessor.bufferView].byteOffset ?? 0) + (accessor.byteOffset ?? 0)
    const copy = Buffer.from(this.binary.subarray(start, start + accessor.count * size * 4))
    return new Float32Array(copy.buffer, copy.byteOffset, accessor.count * size)
  }

  private indices(index: number): Uint32Array {
    const accessor = this.gltf.accessors[index]
    const start = (this.gltf.bufferViews[accessor.bufferView].byteOffset ?? 0) + (accessor.byteOffset ?? 0)
    const out = new Uint32Array(accessor.count)
    const wide = accessor.componentType === 5125
    for (let i = 0; i < accessor.count; i++) out[i] = wide ? this.binary.readUInt32LE(start + i * 4) : this.binary.readUInt16LE(start + i * 2)
    return out
  }

  private addFloats(values: Float32Array, type: string, bounded: boolean): number {
    const size = type === "VEC3" ? 3 : 2
    const accessor: Accessor = { bufferView: this.push(Buffer.from(values.buffer, values.byteOffset, values.byteLength)), componentType: 5126, count: values.length / size, type }
    if (bounded) {
      const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity]
      for (let i = 0; i < values.length; i++) {
        min[i % 3] = Math.min(min[i % 3], values[i])
        max[i % 3] = Math.max(max[i % 3], values[i])
      }
      accessor.min = min
      accessor.max = max
    }
    this.accessors.push(accessor)
    return this.accessors.length - 1
  }

  private addIndices(indices: Uint32Array, vertexCount: number): number {
    const narrow = vertexCount < 65536
    const data = narrow ? Buffer.from(new Uint16Array(indices).buffer) : Buffer.from(indices.buffer, indices.byteOffset, indices.byteLength)
    this.accessors.push({ bufferView: this.push(data, 34963), componentType: narrow ? 5123 : 5125, count: indices.length, type: "SCALAR" })
    return this.accessors.length - 1
  }

  private push(data: Buffer, target?: number): number {
    const pad = (4 - this.length % 4) % 4
    if (pad) {
      this.chunks.push(Buffer.alloc(pad))
      this.length += pad
    }
    this.views.push({ buffer: 0, byteOffset: this.length, byteLength: data.length, ...(target ? { target } : {}) })
    this.chunks.push(Buffer.from(data))
    this.length += data.length
    return this.views.length - 1
  }

  private pack(): Buffer {
    let text = Buffer.from(JSON.stringify(this.gltf))
    text = Buffer.concat([text, Buffer.alloc((4 - text.length % 4) % 4, 0x20)])
    let binary = Buffer.concat(this.chunks)
    binary = Buffer.concat([binary, Buffer.alloc((4 - binary.length % 4) % 4)])
    const header = Buffer.alloc(12)
    header.writeUInt32LE(0x46546c67, 0)
    header.writeUInt32LE(2, 4)
    header.writeUInt32LE(12 + 8 + text.length + 8 + binary.length, 8)
    const chunk = (data: Buffer, kind: number) => {
      const head = Buffer.alloc(8)
      head.writeUInt32LE(data.length, 0)
      head.writeUInt32LE(kind, 4)
      return Buffer.concat([head, data])
    }
    return Buffer.concat([header, chunk(text, 0x4e4f534a), chunk(binary, 0x004e4942)])
  }
}

const [input, output, ratio = "0.4", error = "0.004"] = process.argv.slice(2)
const result = await new GlbSimplifier(readFileSync(input), Number(ratio), Number(error)).simplified()
writeFileSync(output, result.glb)
console.log(`${output}: ${result.before} triangles to ${result.after}, ${(result.glb.length / 1e6).toFixed(1)} MB`)
