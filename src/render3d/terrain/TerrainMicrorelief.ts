import { BufferAttribute, BufferGeometry, Mesh, type MeshLambertMaterial } from "three"

// Height variation in metres, anchored to the ground. Interpolating a
// hashed lattice avoids repeating a silhouette along the ridgeline.
function hash(x: number, z: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(z, 668265263)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

function noise(x: number, z: number): number {
  const i = Math.floor(x), j = Math.floor(z)
  const u = smooth(x - i), v = smooth(z - j)
  return (1 - v) * ((1 - u) * hash(i, j) + u * hash(i + 1, j))
    + v * ((1 - u) * hash(i, j + 1) + u * hash(i + 1, j + 1))
}

function smooth(t: number): number {
  return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)
}

/** A continuous visual skin over coarse hills. Leave the surveyed grid, its
 * heights, ray intersections and railway cuts alone. Only for static patches. */
export function addMicrorelief(patch: Mesh<BufferGeometry, MeshLambertMaterial>, image: CanvasImageSource, radius: number): void {
  if (typeof document === "undefined" || typeof CanvasRenderingContext2D === "undefined") return
  const { position, normal, uv } = patch.geometry.attributes
  const side = Math.sqrt(position.count)
  const spacing = 2 * radius / (side - 1)
  if (radius < 220 || radius > 1500 || spacing < 8) return
  let steep = 0
  for (let i = 0; i < position.count; i++) if (normal.getY(i) < .989) steep++
  if (steep < .035 * position.count) return
  // Sample once per patch, outside the render loop. The canvas covers the
  // provider's actual tile bounds, so use the ground's UVs below.
  const canvas = document.createElement("canvas")
  const size = 512
  canvas.width = canvas.height = size
  const ctx = canvas.getContext("2d", { willReadFrequently: true })
  if (!ctx) return
  let photo: Uint8ClampedArray
  try {
    ctx.drawImage(image, 0, 0, size, size)
    photo = ctx.getImageData(0, 0, size, size).data
  } catch { return }
  // Match the source diagonal in every subcell. Never bridge two surveyed
  // triangles with a chord. Stop before the transparent rim of the patch.
  const divisions = Math.min(Math.floor(512 / (side - 1)), Math.ceil(spacing / 3))
  const margin = Math.ceil((side - 1) * .112)
  const width = (side - 1 - 2 * margin) * divisions + 1
  const count = width * width
  const xyz = new Float32Array(count * 3), tex = new Float32Array(count * 2)
  const colors = new Uint8Array(count * 4)
  const indices = new Uint32Array(6 * (width - 1) ** 2)
  let length = 0
  for (let r = 0; r < width; r++) {
    const row = margin + Math.floor(r / divisions)
    const b = (r % divisions) / divisions
    for (let c = 0; c < width; c++) {
      const col = margin + Math.floor(c / divisions)
      const a = (c % divisions) / divisions
      const i = row * side + col, j = r * width + c
      const x = position.getX(i) + a * (position.getX(i + 1) - position.getX(i))
      const z = position.getZ(i) + b * (position.getZ(i + side) - position.getZ(i))
      const y = a + b <= 1
        ? (1 - a - b) * position.getY(i) + a * position.getY(i + 1) + b * position.getY(i + side)
        : (a + b - 1) * position.getY(i + side + 1) + (1 - a) * position.getY(i + side) + (1 - b) * position.getY(i + 1)
      const u = uv.getX(i) + a * (uv.getX(i + 1) - uv.getX(i))
      const v = uv.getY(i) + b * (uv.getY(i + side) - uv.getY(i))
      const up = (1 - b) * ((1 - a) * normal.getY(i) + a * normal.getY(i + 1))
        + b * ((1 - a) * normal.getY(i + side) + a * normal.getY(i + side + 1))
      const weight = smooth((.997 - up) / .012) * smooth((Math.max(Math.abs(x), Math.abs(z)) - 55) / 65)
        * smooth(Math.min(r, c, width - 1 - r, width - 1 - c) * spacing / divisions / 42)
      let lift = 0, tint = 1
      if (weight > 0) {
        const k = 4 * (Math.floor(v * size) * size + Math.floor(u * size))
        const red = photo[k], green = photo[k + 1], blue = photo[k + 2]
        const forest = smooth((2 * green - red - blue - 12) / 40) * smooth((120 - green) / 50)
        const broad = noise((.8 * x + .6 * z) / 19, (.8 * z - .6 * x) / 19)
        const fine = noise((x - .35 * z) / 6, (z + .35 * x) / 6)
        const grain = hash(c, r)
        const crown = Math.sqrt(fine) * (3.4 + 3.5 * broad) + 1.65 * grain
        const rock = smooth((.993 - up) / .032) * (1.45 * Math.abs(2 * broad - 1) + 1.25 * fine + .55 * grain)
        lift = weight * (forest * crown + (1 - forest) * rock)
        tint += weight * (.48 * (fine - .5) + .25 * (grain - .5))
      }
      xyz[3 * j] = x
      xyz[3 * j + 1] = y + lift - .055
      xyz[3 * j + 2] = z
      tex[2 * j] = u
      tex[2 * j + 1] = v
      colors[4 * j] = colors[4 * j + 1] = colors[4 * j + 2] = Math.round(255 * Math.min(1, tint))
      colors[4 * j + 3] = lift > .055 ? 255 : 0
      if (r && c) {
        const p = j - width - 1
        if (colors[4 * p + 3] || colors[4 * (p + 1) + 3] || colors[4 * (j - 1) + 3] || colors[4 * j + 3]) {
          indices[length++] = p
          indices[length++] = j - 1
          indices[length++] = p + 1
          indices[length++] = p + 1
          indices[length++] = j - 1
          indices[length++] = j
        }
      }
    }
  }
  if (!length) return
  for (let i = 3; i < colors.length; i += 4) colors[i] = 255
  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new BufferAttribute(xyz, 3))
  geometry.setAttribute("uv", new BufferAttribute(tex, 2))
  geometry.setAttribute("color", new BufferAttribute(colors, 4, true))
  geometry.setIndex(new BufferAttribute(indices.slice(0, length), 1))
  geometry.computeVertexNormals()
  const skin = new Mesh(geometry, patch.material)
  skin.raycast = () => { }
  skin.receiveShadow = patch.receiveShadow
  skin.renderOrder = 1
  patch.add(skin)
  patch.material.addEventListener("dispose", () => {
    skin.removeFromParent()
    geometry.dispose()
  })
}
