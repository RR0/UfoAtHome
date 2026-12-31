import { RailwayCuttings } from "../RailwayCuttings.js"
import { AerialFog } from "../AerialFog.js"
import { WoodEdges, type WoodEdgesOptions } from "./WoodEdges.js"
import { BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, MeshLambertMaterial, PlaneGeometry, Texture } from "three"

// Eight cutout variants with overlapping clumps of conifers. Shared by all bearings.
function atlas(random: () => number) {
  const canvas = document.createElement("canvas")
  canvas.width = 2048
  canvas.height = 256
  const ctx = canvas.getContext("2d")
  if (!ctx) return
  for (let tile = 0; tile < 8; tile++) {
    // Uneven groups, with some crowns sharing a gap and others overlapping.
    const split = 2 + Math.floor(random() * 3)
    const gap = 18 + random() * 52
    const span = (196 - gap) / 5
    for (let i = 0; i < 10; i++) {
      const col = i % 5
      const x = 256 * tile + 30 + (col + random()) * span + (col >= split ? gap : 0)
      const h = (i < 5 ? 127 : 100) + random() * 100
      const w = 22 + random() * 11
      const shade = Math.floor(110 + random() * 140)
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`
      ctx.fillRect(x - 2, 256 - h, 4, h)
      for (let n = 1; n <= 17; n++) {
        const y = 256 - h + n * h / 20
        const reach = w * Math.sin(Math.PI * (n + 1) / 21) ** .55
        ctx.beginPath()
        ctx.moveTo(x, y - h * .09)
        ctx.lineTo(x - reach * (.55 + .45 * random()), y + 6)
        ctx.lineTo(x, y)
        ctx.lineTo(x + reach * (.55 + .45 * random()), y + 6)
        ctx.fill()
      }
    }
  }
  return canvas
}

// Ground-anchored variation shared by neighbouring cards, including the
// slope cards that project above the skyline. No camera or frame dependence.
function standDensity(x: number, z: number) {
  const ix = Math.floor(x), iz = Math.floor(z)
  const smooth = (t: number) => t * t * (3 - 2 * t)
  const a = smooth(x - ix), b = smooth(z - iz)
  const sample = (i: number, j: number) => {
    const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453
    return n - Math.floor(n)
  }
  return (1 - b) * ((1 - a) * sample(ix, iz) + a * sample(ix + 1, iz))
    + b * ((1 - a) * sample(ix, iz + 1) + a * sample(ix + 1, iz + 1))
}

interface DistantFootprint {
  x: number
  z: number
  half: number
  inner: number
  texelM: number
}

/** Three compiles hidden meshes with the rest of the terrain. A texture slot
 * selects the program without allocating the atlas or building any cards. */
export function prepareRidgeCanopy(patch: Mesh<BufferGeometry, MeshLambertMaterial>, texelM?: number) {
  const material = new MeshLambertMaterial({ alphaTest: .39, side: DoubleSide, transparent: true })
  material.forceSinglePass = true
  const crowns = new Texture()
  if (texelM !== undefined) {
    material.map = patch.material.map
    material.alphaMap = crowns
    material.alphaMap.channel = 1
    material.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace("#include <alphamap_fragment>", `
        vec4 crown = texture2D(alphaMap, vAlphaMapUv);
        diffuseColor.a *= crown.a;
        diffuseColor.rgb *= vec3(0.52, 0.63, 0.47) * (0.65 + 0.48 * crown.g);
      `)
    }
    material.customProgramCacheKey = () => "distant-woodland"
    AerialFog.ground(material, texelM)
  } else {
    material.map = crowns
    material.color.setHex(0x455536)
  }
  const fade = { value: 1 }
  // Three selects flat shading for an absent normal and a different vertex
  // program for an absent position. Keep the final layout even at zero vertices.
  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new Float32BufferAttribute([], 3))
  geometry.setAttribute("normal", new Float32BufferAttribute([], 3))
  const trees = new Mesh(geometry, material)
  trees.visible = false
  trees.userData.canopyFade = fade
  trees.renderOrder = 1.1
  trees.raycast = () => {}
  trees.onBeforeRender = () => {
    // Scale the discard threshold along with opacity. This keeps the cutout
    // fixed through the fade and reuses the normal terrain shader program.
    material.opacity = patch.material.opacity * fade.value
    material.alphaTest = .39 * Math.max(fade.value, 1e-6)
  }
  patch.add(trees)
  patch.material.addEventListener("dispose", () => {
    trees.removeFromParent()
    trees.geometry.dispose()
    crowns.dispose()
    material.dispose()
  })
  return trees
}

/** Exercise the eventual vertex layout on the first private draw. Borrow
 * only the material. The real forest stays empty and out of the picture. */
export function canopySample(patch?: Mesh) {
  const trees = patch?.children.find(child => child.userData.canopyFade && !child.visible)
  if (!(trees instanceof Mesh) || trees.geometry.attributes.position.count) return
  const geometry = new PlaneGeometry()
  if (trees.material.alphaMap) geometry.setAttribute("uv1", geometry.attributes.uv.clone())
  const sample = new Mesh(geometry, trees.material)
  sample.frustumCulled = false
  return sample
}

/** `edges` adds the woods of level ground (see WoodEdges), and `edgesOnly` leaves the cards of the slopes out: they face the patch's origin,
 * which a witness who goes far leaves.
 *
 * For distant terrain sample only the mapped footprint, in ground coordinates.
 * For a static near patch, find the highest angular terrain sample along each
 * bearing, then batch the vertical cutouts into one visual-only mesh. */
export function* buildCanopySteps(patch: Mesh<BufferGeometry, MeshLambertMaterial>, radius: number,
  confirmedWoodland?: (east: number, south: number, radius: number) => boolean, slopes = false,
  distant?: DistantFootprint, prepared?: Mesh<BufferGeometry, MeshLambertMaterial>, edges?: WoodEdgesOptions, edgesOnly = false) {
  if (!confirmedWoodland || typeof document === "undefined" || radius < 200 || (!distant && !edges && radius > 1500)) return
  // A patch wider than that, whose lattice is coarse, has its level woods alone.
  edgesOnly ||= !distant && radius > 1500
  // Railway cuttings can append vertices between registration and the first pan.
  // Interpolation needs the original square lattice throughout the build.
  const source = RailwayCuttings.sourceGeometry(patch).attributes
  const p = source.position
  const side = Math.sqrt(p.count)
  const last = side - 1
  const sx = last / (p.getX(last) - p.getX(0))
  const sz = last / (p.getZ(p.count - 1) - p.getZ(0))
  let seed = 937
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const xyz: number[] = [], uv: number[] = [], ranges: number[] = []
  function heightAt(i: number, a: number, b: number) {
    return a + b <= 1
      ? (1 - a - b) * p.getY(i) + a * p.getY(i + 1) + b * p.getY(i + side)
      : (a + b - 1) * p.getY(i + side + 1) + (1 - a) * p.getY(i + side) + (1 - b) * p.getY(i + 1)
  }

  function bouquet(x: number, height: number, z: number, tx: number, tz: number, h: number, tilt: number) {
    const u = Math.floor(random() * 8) / 8
    if (confirmedWoodland?.(x, z, Math.hypot(tx, tz)) !== true) return
    // Only thin or shrink a confirmed footprint, never extend it.
    const scale = distant ? 115 : 35
    const density = standDensity(x / scale, z / scale)
    if (density < .22) return
    const width = Math.min(1, .40 + density)
    tx *= width
    tz *= width
    tilt *= width
    h *= Math.min(1, .48 + .82 * density)
    ranges.push(x * x + z * z)
    for (const sign of [-1, 1]) {
      for (const level of [-.42, .78]) {
        xyz.push(x + sign * tx, height + level * h + sign * tilt, z + sign * tz)
        uv.push(u + (sign + 1) / 16, level > 0 ? 1 : 0)
      }
    }
  }

  const step = Math.PI / 150
  for (let k = 0; !distant && !edgesOnly && k < 300; k++) {
    if (k % 32 === 0) yield
    const angle = (k + random() * .85) * step
    const x = Math.cos(angle), z = Math.sin(angle)
    const limit = radius * .79 / Math.max(Math.abs(x), Math.abs(z))
    let best = .015, distance = 0, height = 0
    for (let d = 100; d < limit; d += 5) {
      const c = (x * d - p.getX(0)) * sx, r = (z * d - p.getZ(0)) * sz
      if (c < 0 || r < 0 || c >= last || r >= last) continue
      const i = Math.floor(r) * side + Math.floor(c)
      const a = c % 1, b = r % 1
      const y = heightAt(i, a, b)
      const slope = (y - 1.6) / d
      if (slope > best) {
        best = slope
        distance = d
        height = y
      }
    }
    if (!distance || random() < .19) continue
    const width = distance * step * .92
    const h = Math.min(20, distance * .035) * (.67 + .33 * random())
    bouquet(x * distance, height, z * distance, z * width, -x * width, h, 0)
  }
  // Keep the ridge atlas and its random sequence identical in both modes.
  const ridgeSeed = seed
  if (slopes && !edgesOnly) {
    const { normal } = source
    const range = distant?.half ?? radius * .76
    const cell = distant ? Math.max(35, range / 220) : Math.max(12, range / 60)
    const cx = distant?.x ?? 0, cz = distant?.z ?? 0
    for (let row = cz - range; row < cz + range; row += cell) {
      yield
      for (let col = cx - range; col < cx + range; col += cell) {
        const x = col + random() * cell, z = row + random() * cell
        const d = Math.hypot(x, z)
        const edge = Math.max(Math.abs(x), Math.abs(z))
        if (d < 105 || edge > radius * .76 || (distant && edge < distant.inner + 25)) continue
        if (distant && !confirmedWoodland(x, z, 0)) continue
        const c = (x - p.getX(0)) * sx, r = (z - p.getZ(0)) * sz
        if (c < 0 || r < 0 || c >= last || r >= last) continue
        const i = Math.floor(r) * side + Math.floor(c)
        const a = c % 1, b = r % 1
        const up = (1 - b) * ((1 - a) * normal.getY(i) + a * normal.getY(i + 1))
          + b * ((1 - a) * normal.getY(i + side) + a * normal.getY(i + side + 1))
        if (up > .995 || up < .65) continue
        const y = heightAt(i, a, b)
        const h = Math.min(distant ? 26 : 20, d * .043) * (.58 + .42 * random())
        const width = h * (.67 + .24 * random())
        const tx = z / d * width, tz = -x / d * width
        // Follow the slope across the card to keep the downhill edge grounded.
        const second = a + b > 1
        const base = second ? i + side + 1 : i
        const dir = second ? -1 : 1
        const tilt = dir * (tx * sx * (p.getY(base + dir) - p.getY(base))
          + tz * sz * (p.getY(base + dir * side) - p.getY(base)))
        bouquet(x, y, z, tx, tz, h, tilt)
      }
    }
  }
  seed = ridgeSeed
  if (edges) {
    const { positions, tiles } = yield* WoodEdges.cards({ position: p, normal: source.normal }, confirmedWoodland, edges)
    tiles.forEach((tile, card) => {
      const at = card * 12
      ranges.push(((positions[at] + positions[at + 6]) / 2) ** 2 + ((positions[at + 2] + positions[at + 8]) / 2) ** 2)
      for (const [u, v] of [[0, 0], [0, 1], [1, 0], [1, 1]]) uv.push((tile + u) / 8, v)
    })
    for (const value of positions) xyz.push(value)
  }
  if (!ranges.length) return
  yield
  const canvas = atlas(random)
  if (!canvas) return
  const trees = prepared ?? prepareRidgeCanopy(patch, distant?.texelM)
  const { geometry, material } = trees
  geometry.setAttribute("position", new Float32BufferAttribute(xyz, 3))
  // Three sorts transparent meshes, not the cards in this single draw. A near
  // needle blending with the sky would write depth and mask a farther tree.
  // Cards face the patch origin, so zoom and rotation leave this order intact.
  const order = ranges.map((_, i) => i).sort((a, b) => ranges[b] - ranges[a])
  const indices: number[] = []
  for (const card of order) {
    const j = card * 4
    indices.push(j, j + 1, j + 2, j + 2, j + 1, j + 3)
  }
  geometry.setIndex(indices)
  if (distant) {
    // At long range crowns share the slope's illumination and atmospheric
    // scattering. Applying sky fog to each cutout leaves blue holes on hills.
    const coords: number[] = [], normals: number[] = []
    for (let k = 0; k < xyz.length; k += 3) {
      if (k % 6144 === 0) yield
      const col = (xyz[k] - p.getX(0)) * sx, row = (xyz[k + 2] - p.getZ(0)) * sz
      const i = Math.floor(row) * side + Math.floor(col)
      const a = col % 1, b = row % 1
      coords.push(source.uv.getX(i) + a * (source.uv.getX(i + 1) - source.uv.getX(i)),
        source.uv.getY(i) + b * (source.uv.getY(i + side) - source.uv.getY(i)))
      for (let axis = 0; axis < 3; axis++) {
        const n = source.normal.array
        const base = i * 3 + axis, next = base + side * 3
        normals.push((1 - b) * ((1 - a) * n[base] + a * n[base + 3]) + b * ((1 - a) * n[next] + a * n[next + 3]))
      }
    }
    geometry.setAttribute("uv", new Float32BufferAttribute(coords, 2))
    geometry.setAttribute("uv1", new Float32BufferAttribute(uv, 2))
    geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3))
  } else {
    geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2))
    geometry.deleteAttribute("normal")
    geometry.computeVertexNormals()
  }
  const crowns = distant ? material.alphaMap! : material.map!
  crowns.image = canvas
  crowns.needsUpdate = true
  trees.visible = true
  return trees
}

/** Forced mode can finish immediately, independent of the playback loop. */
export function addRidgeCanopy(...args: Parameters<typeof buildCanopySteps>) {
  const steps = buildCanopySteps(...args)
  let result = steps.next()
  while (!result.done) result = steps.next()
  return result.value
}
