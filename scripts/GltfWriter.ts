/**
 * Writing a glTF 2.0 file by hand, for the stand-in models this project builds from accounts
 * (see public/models/README.md and the build-*-craft scripts).
 *
 * By hand because three's own exporter needs a browser's FileReader, and a static model needs
 * nothing it offers. One buffer, embedded: meshes of positions, normals and indices, their
 * materials, nodes — some of them groups of others — and the movements of those nodes, which glTF
 * calls animations (see BodyKeyframe.motions for how a recording plays them).
 */
import type { BufferGeometry } from "three"

/** One mesh of a model: a geometry, the name the renderer finds it by, and which material it wears. */
export interface Part {
  name: string
  geometry: BufferGeometry
  material: number
}

/** One moving property of one node, keyframed: glTF's channel and sampler together. */
export interface GltfChannel {
  node: number
  path: "translation" | "rotation" | "scale"
  /** Seconds. */
  times: number[]
  /** Three numbers per time for a translation or a scale, four (a quaternion) for a rotation. */
  values: number[]
}

export interface GltfMaterial {
  name: string
  pbrMetallicRoughness: {
    baseColorFactor: number[]
    baseColorTexture?: { index: number }
    metallicFactor: number
    roughnessFactor: number
  }
  /** What it gives out of itself, linear RGB — a lit window, a glowing panel. */
  emissiveFactor?: number[]
  /** Whether it lets the light through, and how: glTF's own "OPAQUE" or "BLEND". */
  alphaMode?: string
  doubleSided?: boolean
  /** glTF material extensions, by name — KHR_materials_transmission and KHR_materials_ior for glass. */
  extensions?: Record<string, object>
  /** What the renderer reads of it beyond glTF's own (three's loader puts it in the material's userData): see LitFromWithin. */
  extras?: Record<string, unknown>
}

export class GltfWriter {
  private readonly chunks: Buffer[] = []
  private byteLength = 0
  private readonly bufferViews: object[] = []
  private readonly accessors: object[] = []
  private readonly meshes: object[] = []
  private readonly nodes: { name: string, children?: number[], [key: string]: unknown }[] = []
  /** Nodes that are some other node's child, and so not roots of the scene. */
  private readonly children = new Set<number>()
  private readonly animations: object[] = []

  constructor(private readonly materials: GltfMaterial[]) {
  }

  /** A mesh, under `parent` if given. Returns its node. */
  addMesh(part: Part, parent?: number): number {
    const geometry = part.geometry
    const position = geometry.getAttribute("position")
    const normal = geometry.getAttribute("normal")
    const positions = new Float32Array(position.array)
    const min = [Infinity, Infinity, Infinity]
    const max = [-Infinity, -Infinity, -Infinity]
    for (let i = 0; i < position.count; i++) {
      for (let axis = 0; axis < 3; axis++) {
        min[axis] = Math.min(min[axis], positions[i * 3 + axis])
        max[axis] = Math.max(max[axis], positions[i * 3 + axis])
      }
    }
    const POSITION = this.addAccessor(positions, 34962, 5126, "VEC3", position.count, { min, max })
    const NORMAL = this.addAccessor(new Float32Array(normal.array), 34962, 5126, "VEC3", normal.count)
    const color = geometry.getAttribute("color")
    const attributes: Record<string, number> = { POSITION, NORMAL }
    if (color) {
      attributes.COLOR_0 = this.addAccessor(new Float32Array(color.array), 34962, 5126, color.itemSize === 4 ? "VEC4" : "VEC3", color.count)
    }
    const uv = geometry.getAttribute("uv")
    if (uv && this.materials[part.material].pbrMetallicRoughness.baseColorTexture) {
      attributes.TEXCOORD_0 = this.addAccessor(new Float32Array(uv.array), 34962, 5126, "VEC2", uv.count)
    }
    const index = geometry.index!
    const indices = new Uint32Array(index.array)
    const indicesAccessor = this.addAccessor(indices, 34963, 5125, "SCALAR", index.count)
    this.meshes.push({ name: part.name, primitives: [{ attributes, indices: indicesAccessor, material: part.material }] })
    this.nodes.push({ name: part.name, mesh: this.meshes.length - 1 })
    return this.attach(this.nodes.length - 1, parent)
  }

  /** A node that holds others, so that they move as one. Returns it. */
  addGroup(name: string, translation: [number, number, number] = [0, 0, 0], parent?: number): number {
    this.nodes.push({ name, translation })
    return this.attach(this.nodes.length - 1, parent)
  }

  /** A movement, by the name a recording calls it by: its nodes' properties over its own seconds. */
  addAnimation(name: string, channels: GltfChannel[]): void {
    const samplers: object[] = []
    const targets: object[] = []
    for (const channel of channels) {
      const input = this.addAccessor(new Float32Array(channel.times), undefined, 5126, "SCALAR", channel.times.length,
        { min: [Math.min(...channel.times)], max: [Math.max(...channel.times)] })
      const type = channel.path === "rotation" ? "VEC4" : "VEC3"
      const output = this.addAccessor(new Float32Array(channel.values), undefined, 5126, type, channel.times.length)
      samplers.push({ input, output, interpolation: "LINEAR" })
      targets.push({ sampler: samplers.length - 1, target: { node: channel.node, path: channel.path } })
    }
    this.animations.push({ name, channels: targets, samplers })
  }

  /**
   * A part sliding in a straight line — a landing leg drawn into its housing — as one channel of a movement: from where the model has it
   * (the movement's 0) to `byM` further (its 1).
   *
   * @param from The node's own translation (see addGroup), which the movement replaces while it plays.
   */
  static slide(node: number, from: [number, number, number], byM: [number, number, number]): GltfChannel {
    return { node, path: "translation", times: [0, 1], values: [...from, ...from.map((value, axis) => value + byM[axis])] }
  }

  private attach(node: number, parent?: number): number {
    if (parent !== undefined) {
      const holder = this.nodes[parent]
      holder.children = [...(holder.children ?? []), node]
      this.children.add(node)
    }
    return node
  }

  /**
   * A node with no mesh: a place on the model something else is hung from — where a flame comes
   * out, and, with `rotation`, which way it points (see BodyFlame).
   *
   * @param rotation A quaternion, x, y, z, w, as glTF writes one. None means the model's own axes.
   */
  addNode(name: string, translation: [number, number, number], rotation?: [number, number, number, number]): void {
    this.nodes.push(rotation ? { name, translation, rotation } : { name, translation })
  }

  toJSON(generator: string): object {
    const buffer = Buffer.concat(this.chunks)
    const extensionsUsed = [...new Set(this.materials.flatMap(material => Object.keys(material.extensions ?? {})))]
    return {
      asset: { version: "2.0", generator },
      ...(extensionsUsed.length > 0 ? { extensionsUsed } : {}),
      scene: 0,
      scenes: [{ nodes: this.nodes.map((_, index) => index).filter(index => !this.children.has(index)) }],
      nodes: this.nodes,
      ...(this.animations.length > 0 ? { animations: this.animations } : {}),
      meshes: this.meshes,
      materials: this.materials,
      accessors: this.accessors,
      bufferViews: this.bufferViews,
      buffers: [{ byteLength: buffer.length, uri: `data:application/octet-stream;base64,${buffer.toString("base64")}` }]
    }
  }

  /** A glTF material from an sRGB colour, which glTF wants linear. */
  static material(name: string, css: string, metallic: number, roughness: number, extra: Partial<GltfMaterial> = {}): GltfMaterial {
    return { name, pbrMetallicRoughness: { baseColorFactor: [...GltfWriter.linear(css), 1], metallicFactor: metallic, roughnessFactor: roughness }, ...extra }
  }

  /** An sRGB colour as glTF's linear three. */
  static linear(css: string): number[] {
    const value = parseInt(css.slice(1), 16)
    return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
      .map(channel => channel / 255)
      .map(c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  }

  private addAccessor(data: Float32Array | Uint32Array, target: number | undefined, componentType: number, type: string, count: number, bounds: object = {}): number {
    const bytes = Buffer.from(data.buffer, data.byteOffset, data.byteLength)
    const offset = this.byteLength
    this.chunks.push(bytes)
    this.byteLength += bytes.length
    // Every view starts on a four-byte boundary, which glTF requires.
    const padding = (4 - (this.byteLength % 4)) % 4
    if (padding > 0) {
      this.chunks.push(Buffer.alloc(padding))
      this.byteLength += padding
    }
    this.bufferViews.push(target === undefined ? { buffer: 0, byteOffset: offset, byteLength: bytes.length } : { buffer: 0, byteOffset: offset, byteLength: bytes.length, target })
    this.accessors.push({ bufferView: this.bufferViews.length - 1, componentType, count, type, ...bounds })
    return this.accessors.length - 1
  }
}

/** What a builder writes out: the file's size along each axis, for the catalogue entry. */
export class GltfBounds {
  static sizeOf(gltf: object): number[] {
    // Positions only: an animation's times carry bounds of their own, of one number.
    const accessors = (gltf as { accessors: { min?: number[], max?: number[] }[] }).accessors.filter(a => a.min?.length === 3 && a.max?.length === 3)
    return [0, 1, 2].map(axis => Math.max(...accessors.map(a => a.max![axis])) - Math.min(...accessors.map(a => a.min![axis])))
  }

  /**
   * The size of the model at rest along each axis, metres: its meshes where their nodes' translations put them, which sizeOf (each mesh
   * in its own frame) does not do. What the catalogue states for a model whose moving parts hang from joints, and what a body stretches
   * to its own size (see BodySystem.fit). Rotations and scales of nodes are not applied: a model at rest has none on its meshes.
   */
  static restSizeOf(gltf: object): number[] {
    const file = gltf as { scenes: { nodes: number[] }[], nodes: { translation?: number[], mesh?: number, children?: number[] }[],
      meshes: { primitives: { attributes: { POSITION: number } }[] }[], accessors: { min: number[], max: number[] }[] }
    const min = [Infinity, Infinity, Infinity]
    const max = [-Infinity, -Infinity, -Infinity]
    const visit = (index: number, at: number[]) => {
      const node = file.nodes[index]
      const here = at.map((value, axis) => value + (node.translation?.[axis] ?? 0))
      if (node.mesh !== undefined) {
        for (const primitive of file.meshes[node.mesh].primitives) {
          const accessor = file.accessors[primitive.attributes.POSITION]
          for (let axis = 0; axis < 3; axis++) {
            min[axis] = Math.min(min[axis], accessor.min[axis] + here[axis])
            max[axis] = Math.max(max[axis], accessor.max[axis] + here[axis])
          }
        }
      }
      for (const child of node.children ?? []) visit(child, here)
    }
    for (const root of file.scenes[0].nodes) visit(root, [0, 0, 0])
    return [0, 1, 2].map(axis => max[axis] - min[axis])
  }
}
