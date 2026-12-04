/**
 * Makes PlantCatalog's "Realistic HD Rosemary willow" shrubs (Sketchfab, CC BY 4.0) light enough to stand by the dozen in a scene, one GLB
 * per shrub, and prints the catalogue entries to paste in public/models/index.json.
 *
 * Each shrub of the series is its own file of 30 000 to 80 000 triangles, in metres, with a dozen materials: three barks, cut ends, dead wood
 * and twigs, and up to four sheets of leaves drawn blended. A shrub of a scene is seen from a few metres to a few hundred, often fifteen of
 * them at once, so:
 * - every primitive is moved into the shrub's own frame (the file's nodes turn it from z-up to y-up), the shrub stood on y = 0 over the
 *   middle of its stems;
 * - each material keeps its own primitive, since its picture is its own (they cannot share one without an atlas, and the barks repeat
 *   along the stems, which an atlas would not); the triangles are simplified (meshoptimizer) to a budget shared between the materials in
 *   proportion to what they had, a few thousand for the wood and as many for the leaves (a leafless shrub gives its wood both);
 * - the leaves are cut out (alpha test) rather than blended, so that fifteen shrubs need no sorting and throw a leafy shadow;
 * - the pictures are shrunk once by `sips` (macOS) to 512 px at most, the wood's as JPEG, the leaves' as PNG to keep their cut-out; the
 *   normal maps, tangents and second texture coordinates are dropped.
 *
 * The materials are named `bark-…` for every woody part and `leaves-…` for the foliage, so that a catalogue entry binds a colour to each
 * (see ModelParameters.bindings): the leaves of a drought, the charred wood of a burnt shrub.
 *
 * Run from the repository root, each source being an unzipped download (scene.gltf, scene.bin, textures/):
 *   node --import tsx scripts/build-plant-catalog-shrubs.ts <out dir> <slug>=<source dir> [<slug>=<source dir> ...]
 */
import { MeshoptSimplifier } from "meshoptimizer"
import { execFileSync } from "node:child_process"
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"

interface GltfNode { name?: string, mesh?: number, children?: number[], matrix?: number[] }
interface GltfPrimitive { attributes: Record<string, number>, indices: number, material: number }
interface GltfAccessor { bufferView: number, byteOffset?: number, count: number, componentType: number, type: string }
interface GltfView { byteOffset?: number, byteLength: number, byteStride?: number }
interface GltfMaterial { name: string, pbrMetallicRoughness: { baseColorTexture: { index: number } } }
interface SourceGltf {
  nodes: GltfNode[]
  scenes: { nodes: number[] }[]
  scene?: number
  meshes: { primitives: GltfPrimitive[] }[]
  accessors: GltfAccessor[]
  bufferViews: GltfView[]
  materials: GltfMaterial[]
  textures: { source: number }[]
  images: { uri: string }[]
}

/** One material of a shrub: positions in metres, normals, texture coordinates, triangles. */
interface Part {
  material: string
  leaves: boolean
  picture: string
  positions: Float32Array
  normals: Float32Array
  uvs: Float32Array
  indices: Uint32Array
}

class Mat4 {
  static identity(): number[] {
    return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]
  }

  /** Column-major a * b. */
  static multiply(a: number[], b: number[]): number[] {
    const out = new Array<number>(16).fill(0)
    for (let column = 0; column < 4; column++) {
      for (let row = 0; row < 4; row++) {
        for (let k = 0; k < 4; k++) out[column * 4 + row] += a[k * 4 + row] * b[column * 4 + k]
      }
    }
    return out
  }
}

/** A downloaded shrub, read as the parts of its materials. */
class Source {
  private readonly gltf: SourceGltf
  private readonly bin: Buffer
  readonly dir: string

  constructor(dir: string) {
    this.dir = dir
    this.gltf = JSON.parse(readFileSync(path.join(dir, "scene.gltf"), "utf8")) as SourceGltf
    this.bin = readFileSync(path.join(dir, "scene.bin"))
  }

  /** Every primitive of the scene in the shrub's frame, those of one material joined. */
  parts(): Part[] {
    const found = new Map<number, Part[]>()
    const visit = (index: number, parent: number[]): void => {
      const node = this.gltf.nodes[index]
      const matrix = Mat4.multiply(parent, node.matrix ?? Mat4.identity())
      if (node.mesh !== undefined) {
        for (const primitive of this.gltf.meshes[node.mesh].primitives) {
          const list = found.get(primitive.material) ?? []
          list.push(this.read(primitive, matrix))
          found.set(primitive.material, list)
        }
      }
      node.children?.forEach(child => visit(child, matrix))
    }
    this.gltf.scenes[this.gltf.scene ?? 0].nodes.forEach(node => visit(node, Mat4.identity()))
    return [...found.entries()].map(([index, parts]) => Source.join(parts, this.gltf.materials[index], this.picture(index)))
  }

  private picture(material: number): string {
    const texture = this.gltf.textures[this.gltf.materials[material].pbrMetallicRoughness.baseColorTexture.index]
    return path.join(this.dir, this.gltf.images[texture.source].uri)
  }

  private read(primitive: GltfPrimitive, m: number[]): Omit<Part, "material" | "leaves" | "picture"> {
    const source = this.floats(primitive.attributes.POSITION, 3)
    const sourceNormals = this.floats(primitive.attributes.NORMAL, 3)
    const positions = new Float32Array(source.length)
    const normals = new Float32Array(source.length)
    for (let i = 0; i < source.length; i += 3) {
      const x = source[i], y = source[i + 1], z = source[i + 2]
      positions[i] = m[0] * x + m[4] * y + m[8] * z + m[12]
      positions[i + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]
      positions[i + 2] = m[2] * x + m[6] * y + m[10] * z + m[14]
      const nx = sourceNormals[i], ny = sourceNormals[i + 1], nz = sourceNormals[i + 2]
      const tx = m[0] * nx + m[4] * ny + m[8] * nz, ty = m[1] * nx + m[5] * ny + m[9] * nz, tz = m[2] * nx + m[6] * ny + m[10] * nz
      const length = Math.hypot(tx, ty, tz) || 1
      normals[i] = tx / length
      normals[i + 1] = ty / length
      normals[i + 2] = tz / length
    }
    return { positions, normals, uvs: this.floats(primitive.attributes.TEXCOORD_0, 2), indices: this.indices(primitive.indices) }
  }

  private floats(accessor: number, components: number): Float32Array {
    const { bufferView, count, byteOffset = 0 } = this.gltf.accessors[accessor]
    const view = this.gltf.bufferViews[bufferView]
    const stride = view.byteStride ?? components * 4
    const out = new Float32Array(count * components)
    for (let i = 0; i < count; i++) {
      for (let c = 0; c < components; c++) out[i * components + c] = this.bin.readFloatLE((view.byteOffset ?? 0) + byteOffset + i * stride + c * 4)
    }
    return out
  }

  private indices(accessor: number): Uint32Array {
    const { bufferView, count, componentType, byteOffset = 0 } = this.gltf.accessors[accessor]
    const view = this.gltf.bufferViews[bufferView]
    const size = componentType === 5125 ? 4 : componentType === 5123 ? 2 : 1
    const out = new Uint32Array(count)
    for (let i = 0; i < count; i++) {
      const at = (view.byteOffset ?? 0) + byteOffset + i * size
      out[i] = size === 4 ? this.bin.readUInt32LE(at) : size === 2 ? this.bin.readUInt16LE(at) : this.bin.readUInt8(at)
    }
    return out
  }

  private static join(parts: Omit<Part, "material" | "leaves" | "picture">[], material: GltfMaterial, picture: string): Part {
    const vertices = parts.reduce((sum, part) => sum + part.positions.length / 3, 0)
    const corners = parts.reduce((sum, part) => sum + part.indices.length, 0)
    const leaves = /leaf/i.test(material.name)
    const name = `${leaves ? "leaves" : "bark"}-${material.name.replace(/^Salix_+elaeag_+/i, "").toLowerCase()}`
    const joined: Part = { material: name, leaves, picture, positions: new Float32Array(vertices * 3), normals: new Float32Array(vertices * 3), uvs: new Float32Array(vertices * 2), indices: new Uint32Array(corners) }
    let vertex = 0, index = 0
    for (const part of parts) {
      joined.positions.set(part.positions, vertex * 3)
      joined.normals.set(part.normals, vertex * 3)
      joined.uvs.set(part.uvs, vertex * 2)
      for (let i = 0; i < part.indices.length; i++) joined.indices[index + i] = part.indices[i] + vertex
      vertex += part.positions.length / 3
      index += part.indices.length
    }
    return joined
  }
}

class Shrub {
  /** Triangles kept for all the wood, and for all the leaves: a shrub seen from metres away has no use for the rest. */
  static readonly WOOD_TRIANGLES = 3000
  static readonly LEAF_TRIANGLES = 3000
  /** A material with fewer triangles than this keeps them all: the cut end of a stem is a handful, and would vanish. */
  static readonly SMALL_PART = 60

  /** The parts with their share of the budget each, stood on y = 0 over the middle of the stems. */
  static lighten(parts: Part[]): Part[] {
    Shrub.stand(parts)
    const triangles = (leaves: boolean): number => parts.filter(part => part.leaves === leaves).reduce((sum, part) => sum + part.indices.length / 3, 0)
    // A leafless shrub is all twigs: the leaves' budget it has no use for goes to its wood, whose thin stems otherwise break up.
    const leafTriangles = Math.min(Shrub.LEAF_TRIANGLES, triangles(true))
    const budget = (leaves: boolean): Map<Part, number> => {
      const group = parts.filter(part => part.leaves === leaves)
      const total = triangles(leaves)
      const allowed = leaves ? leafTriangles : Shrub.WOOD_TRIANGLES + Shrub.LEAF_TRIANGLES - leafTriangles
      return new Map(group.map(part => [part, Math.max(Math.min(part.indices.length / 3, Shrub.SMALL_PART), Math.round(allowed * (part.indices.length / 3) / total))]))
    }
    const targets = new Map([...budget(false), ...budget(true)])
    return parts.map(part => Shrub.reduce(part, targets.get(part)!))
  }

  /** Moves the parts so that the lowest wood stands at y = 0, centred on the stems within 5 cm of it. */
  private static stand(parts: Part[]): void {
    const wood = parts.filter(part => !part.leaves)
    let minY = Infinity
    for (const part of wood) for (let i = 1; i < part.positions.length; i += 3) minY = Math.min(minY, part.positions[i])
    let sumX = 0, sumZ = 0, n = 0
    for (const part of wood) {
      for (let i = 0; i < part.positions.length; i += 3) {
        if (part.positions[i + 1] < minY + 0.05) {
          sumX += part.positions[i]
          sumZ += part.positions[i + 2]
          n++
        }
      }
    }
    const cx = sumX / n, cz = sumZ / n
    for (const part of parts) {
      for (let i = 0; i < part.positions.length; i += 3) {
        part.positions[i] -= cx
        part.positions[i + 1] -= minY
        part.positions[i + 2] -= cz
      }
    }
  }

  /** The part with about `triangles` triangles left, its vertices renumbered. */
  private static reduce(part: Part, triangles: number): Part {
    let indices = part.indices
    if (indices.length / 3 > triangles) {
      const attributes = new Float32Array((part.positions.length / 3) * 5)
      for (let i = 0; i < part.positions.length / 3; i++) {
        attributes.set(part.normals.subarray(i * 3, i * 3 + 3), i * 5)
        attributes.set(part.uvs.subarray(i * 2, i * 2 + 2), i * 5 + 3)
      }
      ;[indices] = MeshoptSimplifier.simplifyWithAttributes(part.indices, part.positions, 3, attributes, 5, [0.5, 0.5, 0.5, 1, 1], null, triangles * 3, 0.2, ["Permissive"])
    }
    const remap = new Map<number, number>()
    const used: number[] = []
    const out = new Uint32Array(indices.length)
    for (let i = 0; i < indices.length; i++) {
      let to = remap.get(indices[i])
      if (to === undefined) {
        to = used.length
        remap.set(indices[i], to)
        used.push(indices[i])
      }
      out[i] = to
    }
    const positions = new Float32Array(used.length * 3), normals = new Float32Array(used.length * 3), uvs = new Float32Array(used.length * 2)
    used.forEach((from, to) => {
      positions.set(part.positions.subarray(from * 3, from * 3 + 3), to * 3)
      normals.set(part.normals.subarray(from * 3, from * 3 + 3), to * 3)
      uvs.set(part.uvs.subarray(from * 2, from * 2 + 2), to * 2)
    })
    return { ...part, positions, normals, uvs, indices: out }
  }

  /** The shrub's extent in metres, to a centimetre. */
  static size(parts: Part[]): { widthM: number, lengthM: number, heightM: number } {
    const extent = (axis: number): number => {
      let min = Infinity, max = -Infinity
      for (const part of parts) {
        for (let i = axis; i < part.positions.length; i += 3) {
          min = Math.min(min, part.positions[i])
          max = Math.max(max, part.positions[i])
        }
      }
      return Math.round((max - min) * 100) / 100
    }
    return { widthM: extent(0), lengthM: extent(2), heightM: extent(1) }
  }
}

/** The pictures, shrunk once by sips: the wood's as JPEG, the leaves' as PNG with their cut-out. */
class Pictures {
  static readonly MAX_PX = 512
  private readonly scratch = mkdtempSync(path.join(tmpdir(), "plant-catalog-"))
  private readonly done = new Map<string, Buffer>()

  shrunk(part: Part): { data: Buffer, mimeType: string } {
    const mimeType = part.leaves ? "image/png" : "image/jpeg"
    const key = `${part.picture}|${mimeType}`
    let data = this.done.get(key)
    if (!data) {
      const out = path.join(this.scratch, `${this.done.size}.${part.leaves ? "png" : "jpg"}`)
      execFileSync("sips", ["-s", "format", part.leaves ? "png" : "jpeg", ...(part.leaves ? [] : ["-s", "formatOptions", "80"]), "-Z", String(Pictures.MAX_PX), part.picture, "--out", out], { stdio: "ignore" })
      data = readFileSync(out)
      this.done.set(key, data)
    }
    return { data, mimeType }
  }
}

class GlbWriter {
  static readonly FLOAT = 5126
  static readonly UNSIGNED_SHORT = 5123
  static readonly UNSIGNED_INT = 5125
  static readonly ARRAY_BUFFER = 34962
  static readonly ELEMENT_ARRAY_BUFFER = 34963

  private readonly chunks: Buffer[] = []
  private length = 0
  readonly views: object[] = []
  readonly accessors: object[] = []

  /** Adds a 4-byte aligned block of the binary chunk and returns the index of its buffer view. */
  view(data: Buffer, target?: number): number {
    this.views.push({ buffer: 0, byteOffset: this.length, byteLength: data.length, ...(target ? { target } : {}) })
    const padded = Buffer.concat([data, Buffer.alloc((4 - (data.length % 4)) % 4)])
    this.chunks.push(padded)
    this.length += padded.length
    return this.views.length - 1
  }

  accessor(data: Float32Array | Uint16Array | Uint32Array, type: "VEC3" | "VEC2" | "SCALAR", componentType: number, target: number): number {
    const components = type === "VEC3" ? 3 : type === "VEC2" ? 2 : 1
    const bufferView = this.view(Buffer.from(data.buffer, data.byteOffset, data.byteLength), target)
    const bounds: { min?: number[], max?: number[] } = {}
    if (type === "VEC3") {
      bounds.min = [Infinity, Infinity, Infinity]
      bounds.max = [-Infinity, -Infinity, -Infinity]
      for (let i = 0; i < data.length; i += 3) {
        for (let c = 0; c < 3; c++) {
          bounds.min[c] = Math.min(bounds.min[c], data[i + c])
          bounds.max[c] = Math.max(bounds.max[c], data[i + c])
        }
      }
    }
    this.accessors.push({ bufferView, componentType, count: data.length / components, type, ...bounds })
    return this.accessors.length - 1
  }

  /** The shrub as one GLB: a primitive and a material per part, the pictures embedded. */
  static shrub(slug: string, parts: Part[], pictures: Pictures, credit: { source: string, author: string }): Buffer {
    const writer = new GlbWriter()
    const images: { bufferView: number, mimeType: string }[] = []
    const imageOf = new Map<Buffer, number>()
    const primitives = parts.map((part, material) => {
      const { data, mimeType } = pictures.shrunk(part)
      if (!imageOf.has(data)) {
        images.push({ bufferView: writer.view(data), mimeType })
        imageOf.set(data, images.length - 1)
      }
      const small = part.positions.length / 3 < 65536
      return {
        attributes: {
          POSITION: writer.accessor(part.positions, "VEC3", GlbWriter.FLOAT, GlbWriter.ARRAY_BUFFER),
          NORMAL: writer.accessor(part.normals, "VEC3", GlbWriter.FLOAT, GlbWriter.ARRAY_BUFFER),
          TEXCOORD_0: writer.accessor(part.uvs, "VEC2", GlbWriter.FLOAT, GlbWriter.ARRAY_BUFFER)
        },
        indices: writer.accessor(small ? Uint16Array.from(part.indices) : part.indices, "SCALAR", small ? GlbWriter.UNSIGNED_SHORT : GlbWriter.UNSIGNED_INT, GlbWriter.ELEMENT_ARRAY_BUFFER),
        material
      }
    })
    const textureOf = parts.map(part => imageOf.get(pictures.shrunk(part).data)!)
    const json = {
      asset: { version: "2.0", generator: "UFO@home scripts/build-plant-catalog-shrubs.ts", extras: { source: credit.source, author: credit.author, license: "CC-BY-4.0" } },
      scene: 0,
      scenes: [{ nodes: [0] }],
      nodes: [{ name: slug, mesh: 0 }],
      meshes: [{ name: slug, primitives }],
      materials: parts.map((part, index) => ({
        name: part.material,
        pbrMetallicRoughness: { baseColorTexture: { index }, metallicFactor: 0, roughnessFactor: 0.9 },
        doubleSided: true,
        ...(part.leaves ? { alphaMode: "MASK", alphaCutoff: 0.5 } : {})
      })),
      textures: textureOf.map(source => ({ source })),
      images,
      accessors: writer.accessors,
      bufferViews: writer.views,
      buffers: [{ byteLength: writer.length }]
    }
    return GlbWriter.pack(json, Buffer.concat(writer.chunks))
  }

  private static pack(json: object, bin: Buffer): Buffer {
    const text = Buffer.from(JSON.stringify(json))
    const jsonChunk = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 0x20)])
    const header = Buffer.alloc(12)
    header.writeUInt32LE(0x46546c67, 0)
    header.writeUInt32LE(2, 4)
    header.writeUInt32LE(12 + 8 + jsonChunk.length + 8 + bin.length, 8)
    const chunk = (size: number, type: number): Buffer => {
      const buffer = Buffer.alloc(8)
      buffer.writeUInt32LE(size, 0)
      buffer.writeUInt32LE(type, 4)
      return buffer
    }
    return Buffer.concat([header, chunk(jsonChunk.length, 0x4e4f534a), jsonChunk, chunk(bin.length, 0x004e4942), bin])
  }
}

class PlantCatalogShrubs {
  static async main(): Promise<void> {
    const [outDir, ...sources] = process.argv.slice(2)
    if (!outDir || sources.length === 0) throw new Error("Usage: node --import tsx scripts/build-plant-catalog-shrubs.ts <out dir> <slug>=<source dir> ...")
    await MeshoptSimplifier.ready
    mkdirSync(outDir, { recursive: true })
    const pictures = new Pictures()
    for (const argument of sources) {
      const [slug, dir] = argument.split("=")
      const license = readFileSync(path.join(dir, "license.txt"), "utf8")
      const source = license.match(/source:\s*(\S+)/)![1]
      const title = license.match(/title:\s*(.+)/)![1].trim()
      const raw = new Source(dir).parts()
      const parts = Shrub.lighten(raw)
      const file = `${slug}.glb`
      const glb = GlbWriter.shrub(slug, parts, pictures, { source, author: "PlantCatalog" })
      writeFileSync(path.join(outDir, file), glb)
      const before = raw.reduce((sum, part) => sum + part.indices.length / 3, 0), after = parts.reduce((sum, part) => sum + part.indices.length / 3, 0)
      console.log(`${slug}: ${before} -> ${after} triangles, ${parts.length} materials, ${(glb.length / 1e6).toFixed(2)} MB, ${JSON.stringify(Shrub.size(parts))}, ${title}, ${source}`)
    }
  }
}

await PlantCatalogShrubs.main()
