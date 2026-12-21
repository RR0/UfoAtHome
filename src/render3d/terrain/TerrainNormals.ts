import { BufferAttribute, type BufferGeometry } from "three"

/** Fast path for the packed, indexed grids and ribbons built during playback.
 * Keep Three's triangle order, area weighting, Float32 rounding after each
 * contribution and final reciprocal multiplication, including zero normals. */
export function computeTerrainNormals(geometry: BufferGeometry): void {
  const position = geometry.getAttribute("position")
  const normal = geometry.getAttribute("normal")
  const index = geometry.index
  if (!(position instanceof BufferAttribute) || !(position.array instanceof Float32Array) || position.itemSize !== 3 ||
    !index || index.normalized || index.itemSize !== 1 || !(index.array instanceof Uint32Array || index.array instanceof Uint16Array) ||
    (normal && (!(normal instanceof BufferAttribute) || !(normal.array instanceof Float32Array) ||
      normal.itemSize !== 3 || normal.count !== position.count))) {
    geometry.computeVertexNormals()
    return
  }

  const p = position.array
  const indices = index.array
  const attribute = normal ?? new BufferAttribute(new Float32Array(p.length), 3)
  if (!normal) geometry.setAttribute("normal", attribute)
  const n = attribute.array
  if (normal) n.fill(0)
  for (let i = 0; i < indices.length; i += 3) {
    const a = 3 * indices[i], b = 3 * indices[i + 1], c = 3 * indices[i + 2]
    const cx = p[c] - p[b], cy = p[c + 1] - p[b + 1], cz = p[c + 2] - p[b + 2]
    const ax = p[a] - p[b], ay = p[a + 1] - p[b + 1], az = p[a + 2] - p[b + 2]
    const x = cy * az - cz * ay, y = cz * ax - cx * az, z = cx * ay - cy * ax
    n[a] += x
    n[a + 1] += y
    n[a + 2] += z
    n[b] += x
    n[b + 1] += y
    n[b + 2] += z
    n[c] += x
    n[c + 1] += y
    n[c + 2] += z
  }
  for (let i = 0; i < n.length; i += 3) {
    const x = n[i], y = n[i + 1], z = n[i + 2]
    const scale = 1 / (Math.sqrt(x * x + y * y + z * z) || 1)
    n[i] = x * scale
    n[i + 1] = y * scale
    n[i + 2] = z * scale
  }
  attribute.needsUpdate = true
}
