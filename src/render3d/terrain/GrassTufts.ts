import {
  Color,
  Float32BufferAttribute,
  DataTexture,
  DoubleSide,
  DynamicDrawUsage,
  InstancedBufferGeometry,
  InstancedInterleavedBuffer,
  InterleavedBufferAttribute,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshLambertMaterial,
  type BufferAttribute,
  type Group,
  type Object3D,
  type Vector3
} from "three"
import { terraceY, type TerraceGround } from "./TerraceGround.js"
import GrassMaskWorker from "./GrassMaskWorker.ts?worker&inline"
import { GrassDetail } from "./GrassDetail.js"
import type { ImageryTexture } from "./ImageryProvider.js"
import { localMetersToGeo } from "./GeoProjection.js"
import { fractionWithinBounds } from "./TileMath.js"
import type { RoadSystem } from "../RoadSystem.js"

const DENSE = 5,
  REACH = 15,
  MOVE = 2.5,
  STEP = 0.119
const HALF = 26,
  SCALE = 8,
  SIZE = 2 * HALF * SCALE
const STRIDE = 12
const images = new WeakMap<Mesh, GrassPhoto>()

/** Fixed to the photograph, even when the terrain lattice is moved or cut for a railway. */
export function registerGrass(patch: Mesh, photo: ImageryTexture, lat: number, lng: number): void {
  images.set(patch, { photo, lat, lng })
}

function random(i: number, j: number, n: number): number {
  let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(n + 1, 1274126177)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

// Successive triangles of a road or field usually lie near one another.
// Reject whole runs outside the mask without changing the order or winding
// of any path that reaches it. Keep double precision at the clipping edge.
const RUN = 3 * 64
type Position = BufferAttribute | InterleavedBufferAttribute
const runs = new WeakMap<Position, { version: number, index: BufferAttribute | null, indexVersion?: number, bounds: Float64Array }>()

function runBounds(p: Position, index: BufferAttribute | null, count: number): Float64Array | undefined {
  if (count <= RUN) return
  const version = "version" in p ? p.version : p.data.version
  const cached = runs.get(p)
  if (cached && cached.version === version && cached.index === index && cached.indexVersion === index?.version) return cached.bounds
  const bounds = new Float64Array(Math.ceil(count / RUN) * 4)
  for (let first = 0, at = 0; first < count; first += RUN, at += 4) {
    let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity
    const end = Math.min(count, first + RUN)
    for (let k = first; k < end; k++) {
      const i = index ? index.getX(k) : k
      const x = p.getX(i), z = p.getZ(i)
      left = Math.min(left, x)
      right = Math.max(right, x)
      top = Math.min(top, z)
      bottom = Math.max(bottom, z)
    }
    bounds[at] = left
    bounds[at + 1] = right
    bounds[at + 2] = top
    bounds[at + 3] = bottom
  }
  runs.set(p, { version, index, indexVersion: index?.version, bounds })
  return bounds
}

// A small top view of the actual triangles, including flared junctions, pavements,
// holes in fields and islands. Stroke the outline to leave room for leaning tips.
function exclude(ctx: CanvasRenderingContext2D, group: Object3D, x: number, z: number): void {
  group.traverse((object) => {
    if (!(object instanceof Mesh) || "isInstancedMesh" in object) return
    const { index, attributes } = object.geometry
    const core = object.userData.trackCore
    const p = core ?? attributes.position
    const ox = object.position.x - x,
      oz = object.position.z - z
    const count = index?.count ?? p.count
    const bounds = runBounds(p, index, count)
    ctx.beginPath()
    for (let k = 0; k < count; k += 3) {
      if (bounds && k % RUN === 0) {
        const at = k / RUN * 4
        if (bounds[at] + ox > HALF || bounds[at + 1] + ox < -HALF ||
          bounds[at + 2] + oz > HALF || bounds[at + 3] + oz < -HALF) {
          k += RUN - 3
          continue
        }
      }
      const a = index ? index.getX(k) : k,
        b = index ? index.getX(k + 1) : k + 1,
        c = index ? index.getX(k + 2) : k + 2
      const ax = p.getX(a) + ox,
        bx = p.getX(b) + ox,
        cx = p.getX(c) + ox
      if (Math.min(ax, bx, cx) > HALF || Math.max(ax, bx, cx) < -HALF) continue
      const az = p.getZ(a) + oz,
        bz = p.getZ(b) + oz,
        cz = p.getZ(c) + oz
      if (Math.min(az, bz, cz) > HALF || Math.max(az, bz, cz) < -HALF) continue
      ctx.moveTo(ax, az)
      ctx.lineTo(bx, bz)
      ctx.lineTo(cx, cz)
      ctx.closePath()
    }
    ctx.fill()
    // Sparse tufts on the last handbreadth before the bare centre of a
    // dirt track. Solid surfaces keep enough clearance for the leaning tips.
    if (core) {
      ctx.lineWidth = 0.5
      ctx.globalAlpha = 0.64
      ctx.stroke()
      ctx.globalAlpha = 1
    }
    // Half a pixel diagonal covers cells straddling the worn strip.
    ctx.lineWidth = core ? Math.SQRT2 / SCALE : 0.38
    ctx.stroke()
  })
}

type GrassPhoto = { photo: ImageryTexture; lat: number; lng: number }
type Layers = (Object3D | undefined)[]

function drawMask(source: GrassPhoto, layers: Layers, x: number, z: number) {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = SIZE
  const ctx = canvas.getContext("2d", { willReadFrequently: true })
  if (!ctx) return
  const { photo, lat, lng } = source
  const corner = (offset: number) => {
    const point = localMetersToGeo(x + offset, z + offset, lat, lng)
    return fractionWithinBounds(photo.bounds, point.lng, point.lat)
  }
  const a = corner(-HALF), b = corner(HALF)
  ctx.drawImage(photo.source, a.x * photo.width, a.y * photo.height, (b.x - a.x) * photo.width, (b.y - a.y) * photo.height, 0, 0, SIZE, SIZE)
  ctx.setTransform(SCALE, 0, 0, SCALE, SIZE / 2, SIZE / 2)
  ctx.globalCompositeOperation = "destination-out"
  ctx.lineJoin = "round"
  for (const layer of layers) if (layer) exclude(ctx, layer, x, z)
  return ctx
}

// Match the inputs of exclude, including in-place edits between prediction and use.
function maskInputs(layers: Layers): unknown[] {
  const inputs: unknown[] = []
  for (const layer of layers) layer?.traverse(object => {
    if (!(object instanceof Mesh) || "isInstancedMesh" in object) return
    const { index, attributes } = object.geometry
    const core = object.userData.trackCore
    const p = core ?? attributes.position
    inputs.push(object.position.x, object.position.z, !!core, p, "version" in p ? p.version : p.data.version, index, index?.version)
  })
  return inputs
}

interface PreparedMask {
  id: number
  source: GrassPhoto
  x: number
  z: number
  inputs: unknown[]
  pixels?: Uint8ClampedArray
}

const linear = Float32Array.from({ length: 256 }, (_, i) => new Color().setHex(i * 0x010101).r)

/** One draw of randomly turned blade clusters, rooted in the same metres as GrassDetail.
 * The CPU keeps a margin around the eye. The shader lets each tuft down into the
 * ground before it can leave that margin, including between two placement updates. */
export class GrassTufts {
  private patch?: Mesh
  private roads?: RoadSystem
  private levels: TerraceGround[] = []
  private roadVersion = -1
  private water?: number
  private crops?: number
  private ballast?: number
  private mapX = Infinity
  private mapZ = Infinity
  private pixels?: Uint8ClampedArray
  private lastX = Infinity
  private lastZ = Infinity
  private mesh?: Mesh<InstancedBufferGeometry, MeshLambertMaterial>
  private instances?: InstancedInterleavedBuffer
  private readonly bare = { value: 1 }

  private worker?: Worker
  private disabled = false
  private predicted?: PreparedMask
  private serial = 0
  private steps = 0

  private stopWorker(): void {
    this.worker?.terminate()
    this.worker = undefined
    this.predicted = undefined
  }

  private prepareMask(source: GrassPhoto, layers: Layers, x: number, z: number): void {
    if (this.disabled || typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined" || typeof createImageBitmap === "undefined") return
    const fail = () => {
      this.disabled = true
      this.stopWorker()
    }
    try {
      if (!this.worker) {
        this.worker = new GrassMaskWorker()
        this.worker.onerror = e => {
          e.preventDefault()
          fail()
        }
        this.worker.onmessageerror = fail
        this.worker.onmessage = ({ data }) => {
          const pending = this.predicted
          if (pending && pending.id === data.id) pending.pixels = data.pixels
        }
      }
      const ctx = drawMask(source, layers, x, z)
      if (!ctx) return
      const id = ++this.serial
      const worker = this.worker
      const prediction = { id, x, z, source, inputs: maskInputs(layers) }
      this.predicted = prediction
      void createImageBitmap(ctx.canvas).then(bitmap => {
        if (this.predicted !== prediction) return bitmap.close()
        try {
          worker.postMessage({ id, bitmap }, [bitmap])
        } catch {
          bitmap.close()
          fail()
        }
      }, () => {
        if (this.predicted === prediction) fail()
      })
    } catch {
      fail()
    }
  }

  /** A probe texel already covers a clump of blades. Use the underlying albedo there. */
  get detail(): Mesh | undefined {
    return this.mesh?.visible ? this.mesh : undefined
  }

  update(
    patch: Mesh | undefined,
    eye: Vector3,
    snow: number,
    roads: RoadSystem,
    water: Group | undefined,
    crops: Group | undefined,
    rails: Group | undefined,
    heights: (patch: Mesh) => (x: number, z: number) => number,
    terraces: readonly TerraceGround[] = [],
    playback = false
  ): void {
    if (!playback || patch !== this.patch) {
      this.predicted = undefined
      this.steps = 0
    }
    if (patch !== this.patch) {
      this.mesh?.removeFromParent()
      this.patch = patch
      this.pixels = undefined
      this.mapX = Infinity
      this.roads = undefined
    }
    const source = patch && images.get(patch)
    if (!patch?.visible || !source || typeof CanvasRenderingContext2D === "undefined") return
    const x = eye.x - patch.position.x,
      z = eye.z - patch.position.z
    // Keep the levels in patch coordinates. Walking moves both the relief and
    // the decor in the camera frame, without moving one relative to the other.
    const moved = terraces.length !== this.levels.length || terraces.some((t, i) => {
      const old = this.levels[i]
      return t.ground !== old.ground || t.color !== old.color || t.cos !== old.cos || t.sin !== old.sin ||
        t.halfWidthM !== old.halfWidthM || t.halfLengthM !== old.halfLengthM ||
        Math.abs(t.x - patch.position.x - old.x) > .001 || Math.abs(t.z - patch.position.z - old.z) > .001 ||
        Math.abs(t.levelY - patch.position.y - old.levelY) > .001
    })
    if (moved) {
      this.levels = terraces.map(t => ({ ...t, x: t.x - patch.position.x, z: t.z - patch.position.z, levelY: t.levelY - patch.position.y }))
      this.lastX = Infinity
    }
    const relief = heights(patch)
    const height = this.levels.length ? (u: number, v: number) => {
      const base = relief(u, v)
      let y = base
      for (const level of this.levels) y = Math.max(y, terraceY(level, u, v, base))
      return y
    } : relief
    this.bare.value = Math.max(0, 1 - snow)
    if (snow >= 1 || eye.y - patch.position.y - height(x, z) > REACH) {
      if (this.mesh) this.mesh.visible = false
      return
    }
    if (this.mesh) this.mesh.visible = this.mesh.geometry.instanceCount > 0
    // Surfaces can arrive after the photo. The water, field and track systems
    // replace their meshes as a batch, the roads have two independent batches.
    const ballast = rails?.children.find((child) => child.name === "railways ballast")
    const changed =
      roads !== this.roads ||
      roads.surfaceVersion !== this.roadVersion ||
      water?.children[0]?.id !== this.water ||
      crops?.children[0]?.id !== this.crops ||
      ballast?.id !== this.ballast
    const dx = x - this.lastX, dz = z - this.lastZ
    const limit = HALF - REACH - MOVE
    if (!changed && dx * dx + dz * dz < MOVE * MOVE) {
      // Extrapolate just one placement on a moving track. No time, pose or
      // rounding decision from the prediction enters the actual placement.
      if (!playback || this.disabled || this.predicted) return
      const distance = Math.hypot(dx, dz)
      this.steps++
      if (distance >= MOVE / 4) {
        // The first sample beyond MOVE typically overshoots by half a frame.
        const travel = MOVE + distance / (2 * this.steps)
        const nextX = this.lastX + dx * travel / distance, nextZ = this.lastZ + dz * travel / distance
        if (Math.max(Math.abs(nextX - this.mapX), Math.abs(nextZ - this.mapZ)) >= limit) {
          this.prepareMask(source, [roads.group, water, crops, ballast], Math.round(nextX), Math.round(nextZ))
        }
      }
      return
    }
    this.steps = 0
    const prepared = this.predicted
    this.predicted = undefined
    this.lastX = x
    this.lastZ = z
    if (changed || Math.max(Math.abs(x - this.mapX), Math.abs(z - this.mapZ)) > limit) {
      this.roads = roads
      this.roadVersion = roads.surfaceVersion
      this.water = water?.children[0]?.id
      this.crops = crops?.children[0]?.id
      this.ballast = ballast?.id
      this.mapX = Math.round(x)
      this.mapZ = Math.round(z)
      this.pixels = undefined
      const layers = [roads.group, water, crops, ballast]
      if (!changed && prepared?.pixels && prepared.source === source && prepared.x === this.mapX && prepared.z === this.mapZ) {
        const inputs = maskInputs(layers)
        if (inputs.length === prepared.inputs.length && inputs.every((v, i) => v === prepared.inputs[i])) this.pixels = prepared.pixels
      }
      if (!this.pixels) {
        try {
          this.pixels = drawMask(source, layers, this.mapX, this.mapZ)?.getImageData(0, 0, SIZE, SIZE).data
        } catch {
          /* An unreadable photograph keeps its shader grain alone. */
        }
      }
    }
    const origin = (patch.material as MeshLambertMaterial).userData.grassOrigin
    const count = this.pixels ? this.lay(this.pixels, x, z, origin.x, origin.y, height, relief) : 0
    if (!this.mesh || !this.instances) return
    this.mesh.visible = count > 0
    this.mesh.geometry.instanceCount = count
    if (!count) return
    if (this.mesh.parent !== patch) patch.add(this.mesh)
    this.instances.clearUpdateRanges()
    this.instances.addUpdateRange(0, count * STRIDE)
    this.instances.needsUpdate = true
  }

  private lay(pixels: Uint8ClampedArray, x: number, z: number, ox: number, oz: number, height: (x: number, z: number) => number, relief: (x: number, z: number) => number): number {
    const radius = Math.ceil((REACH + MOVE) / STEP) + 1
    const col = Math.floor((x + ox) / STEP),
      row = Math.floor((z + oz) / STEP)
    let n = 0
    for (let i = col - radius; i <= col + radius; i++)
      for (let j = row - radius; j <= row + radius; j++) {
        const px = (i + random(i, j, 0)) * STEP - ox,
          pz = (j + random(i, j, 1)) * STEP - oz
        const end = DENSE + 2 + (REACH - DENSE - 2) * random(i, j, 2) ** 2
        if ((px - x) ** 2 + (pz - z) ** 2 > (end + MOVE) ** 2) continue
        const k = 4 * (Math.floor((px - this.mapX + HALF) * SCALE) + SIZE * Math.floor((pz - this.mapZ + HALF) * SCALE))
        if (pixels[k + 3] < 255 && pixels[k + 3] <= 255 * random(i, j, 9)) continue
        let r = linear[pixels[k]],
          g = linear[pixels[k + 1]],
          b = linear[pixels[k + 2]]
        // The visible level supersedes the older aerial photograph. A bare
        // earth platform also masks grass that would grow through it.
        let ground: TerraceGround["ground"]
        if (this.levels.length) {
          const base = relief(px, pz)
          let highest = base
          for (const level of this.levels) {
            const y = terraceY(level, px, pz, base)
            if (y < highest) continue
            highest = y
            ground = level.ground
            r = level.color.r
            g = level.color.g
            b = level.color.b
          }
        }
        const light = r + g + b
        if (light < 0.035) continue
        const green = (2 * g - r - b) / light
        if (ground !== undefined ? ground !== "grass" : green < GrassDetail.GREEN_FROM + random(i, j, 3) * (GrassDetail.GREEN_FULL - GrassDetail.GREEN_FROM)) continue
        const angle = random(i, j, 4) * 2 * Math.PI
        const width = 0.205 + 0.075 * random(i, j, 5)
        const dx = width * Math.cos(angle),
          dz = width * Math.sin(angle)
        const left = height(px - dx / 2, pz - dz / 2),
          right = height(px + dx / 2, pz + dz / 2)
        const across = height(px - dz / 2, pz + dx / 2) - height(px + dz / 2, pz - dx / 2)
        if ((left - right) ** 2 + across ** 2 > (width * 0.65) ** 2) continue
        const h = 0.09 + 0.105 * random(i, j, 6)
        const tint = 1.28 + 0.78 * random(i, j, 7)
        const warm = random(i, j, 8) - 0.5
        // Even a fully green disc fits in the square containing its candidate cells.
        const data = (this.instances ?? this.create((2 * radius + 1) ** 2)).array
        data[n++] = px
        data[n++] = (left + right) * 0.5 - 0.009
        data[n++] = pz
        data[n++] = end
        data[n++] = dx
        data[n++] = right - left
        data[n++] = dz
        data[n++] = h
        data[n++] = r * tint * (1 + 0.15 * warm)
        data[n++] = g * tint
        data[n++] = b * tint * (1 - 0.15 * warm)
        data[n++] = across
      }
    return n / STRIDE
  }

  private create(capacity: number): InstancedInterleavedBuffer {
    const instances = new InstancedInterleavedBuffer(new Float32Array(capacity * STRIDE), STRIDE).setUsage(DynamicDrawUsage)
    // Two small fans, open in different directions even seen straight down.
    const points: number[] = [],
      uv: number[] = [],
      normals: number[] = []
    for (let fan = 0; fan < 2; fan++) {
      const angle = fan * Math.PI * 0.57
      for (let j = 0; j < 4; j++) {
        const u = j % 2,
          v = j < 2 ? 1 : 0
        const across = u - 0.5,
          lean = 0.06 + 0.35 * v
        normals.push(0, 1, 0)
        points.push(across * Math.cos(angle) - lean * Math.sin(angle), v, across * Math.sin(angle) + lean * Math.cos(angle))
        uv.push(fan === 1 ? 1 - u : u, v)
      }
    }
    const geometry = new InstancedBufferGeometry()
    geometry.setIndex([0, 4].flatMap((a) => [a, a + 2, a + 1, a + 2, a + 3, a + 1]))
    geometry.setAttribute("position", new Float32BufferAttribute(points, 3))
    geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3))
    geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2))
    // Centre and fade distance, first tangent and height, albedo and second tangent's rise.
    geometry.setAttribute("root", new InterleavedBufferAttribute(instances, 4, 0))
    geometry.setAttribute("span", new InterleavedBufferAttribute(instances, 4, 4))
    geometry.setAttribute("tint", new InterleavedBufferAttribute(instances, 4, 8))
    const material = new MeshLambertMaterial({ map: blades(), alphaTest: 0.48, side: DoubleSide })
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uBare = this.bare
      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          `#include <common>
attribute vec4 root, span;
attribute vec4 tint;
uniform float uBare;
varying vec3 vTint;`
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
vec3 offset = (modelMatrix * vec4(root.xyz, 1.)).xyz - cameraPosition;
float kept = uBare * (1. - smoothstep(root.w - 2., root.w, length(offset)));
float up = position.y * span.w * kept;
transformed = root.xyz + kept * (position.x * span.xyz + vec3(-span.z,tint.w,span.x)*position.z);
transformed.y += up;
vTint = tint.rgb;`
        )
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vTint;")
        .replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.rgb *= vTint;")
        .replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal *= faceDirection;\nnonPerturbedNormal = normal;")
    }
    material.customProgramCacheKey = () => "rr0-grass-tufts"
    const mesh = this.mesh = new Mesh(geometry, material)
    mesh.name = "grass tufts"
    mesh.raycast = () => {}
    mesh.receiveShadow = true
    mesh.frustumCulled = false
    this.instances = instances
    return instances
  }

  dispose(): void {
    this.stopWorker()
    this.mesh?.removeFromParent()
    this.mesh?.geometry.dispose()
    this.mesh?.material.map?.dispose()
    this.mesh?.material.dispose()
    this.levels = []
    this.patch = undefined
    this.roads = undefined
    this.pixels = undefined
    this.mesh = undefined
    this.instances = undefined
  }
}

/** Tapered blades in little fans. Dark roots overlap, sunlit tips bend apart. */
function blades(): DataTexture {
  const width = 256,
    height = 128
  const pixels = new Uint8Array(width * height * 4)
  for (let i = 0; i < pixels.length; i += 4) pixels[i] = pixels[i + 1] = pixels[i + 2] = 155
  for (let i = 0; i < 31; i++) {
    const foot = 28 + Math.floor(i / 4) * 27 + random(i, 0, 0) * 15
    const lean = 89 * (random(i, 0, 1) - 0.5)
    const top = height * (0.37 + 0.61 * random(i, 0, 2))
    const shade = 0.55 + 0.45 * random(i, 0, 3)
    const half = 1.95 + random(i, 0, 4) * 2.4
    for (let y = 0; y < top; y++) {
      const t = y / top
      const x = foot + lean * t * (0.4 + 0.6 * t)
      const radius = half * (1 - t * t)
      for (let col = Math.max(0, Math.ceil(x - radius)); col <= Math.min(width - 1, x + radius); col++) {
        const at = 4 * (y * width + col)
        const light = 255 * shade * (0.36 + 0.64 * t) * (col < x ? 0.83 : 1)
        pixels[at] = pixels[at + 1] = pixels[at + 2] = light
        pixels[at + 3] = 255
      }
    }
  }
  const map = new DataTexture(pixels, width, height)
  map.magFilter = LinearFilter
  map.minFilter = LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}
