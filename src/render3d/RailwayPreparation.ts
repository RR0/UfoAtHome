import { BufferAttribute, BufferGeometry, Mesh, Sphere, Vector3 } from "three"
import { RailwaySystem } from "./RailwaySystem.js"
import { RailwayCuttings, type PreparedCut, type RailwayFormation } from "./RailwayCuttings.js"
import { heightGridOf } from "./terrain/HeightGrid.js"
import type { RoadWay } from "./terrain/RoadProvider.js"
import type { RailwayLine } from "./terrain/RailwayProvider.js"

interface GeometryData {
  attributes: [string, Float32Array, number][]
  index?: Uint16Array | Uint32Array
  sphere?: [number, number, number, number]
}

export interface RailwayRequest {
  ground: GeometryData
  lines: RailwayLine[]
  roads: RoadWay[]
  lat: number
  lng: number
  reach: number
  spacing: number
}

export interface RailwayResult {
  parts: [string, GeometryData][]
  centres: RailwaySystem["centres"]
  formations: RailwayFormation[]
  cut?: GeometryData & { bins: PreparedCut["bins"] }
}

/** Only detached rolling grids with ordinary, tightly packed attributes use the worker. */
export function geometryData(geometry: BufferGeometry): GeometryData {
  const attributes: GeometryData["attributes"] = []
  for (const [name, a] of Object.entries(geometry.attributes)) {
    if (!(a instanceof BufferAttribute) || a.normalized || !(a.array instanceof Float32Array)) throw Error("Unsupported rolling attribute")
    attributes.push([name, a.array, a.itemSize])
  }
  const index = geometry.index?.array
  if (index && !(index instanceof Uint16Array || index instanceof Uint32Array)) throw Error("Unsupported rolling index")
  const bound = geometry.boundingSphere
  return { attributes, index, sphere: bound && !bound.isEmpty() ? [bound.center.x, bound.center.y, bound.center.z, bound.radius] : undefined }
}

export function geometryOf({ attributes, index, sphere }: GeometryData): BufferGeometry {
  const geometry = new BufferGeometry()
  for (const [name, data, size] of attributes) geometry.setAttribute(name, new BufferAttribute(data, size))
  if (index) geometry.setIndex(new BufferAttribute(index, 1))
  if (sphere) geometry.boundingSphere = new Sphere(new Vector3(sphere[0], sphere[1], sphere[2]), sphere[3])
  return geometry
}

export function prepareRailways({ ground, lines, roads, lat, lng, reach, spacing }: RailwayRequest): RailwayResult {
  const geometry = geometryOf(ground)
  const patch = new Mesh(geometry)
  const lattice = geometry.getAttribute("position")
  const system = new RailwaySystem()
  system.setGroundSpacing(spacing, lattice.getX(0), lattice.getZ(0))
  system.setCrossingRoads(roads, lat, lng)
  system.set(lines, lat, lng, heightGridOf(lattice, 0).sample, reach)
  // Compute the bounds Three would otherwise walk at the first visible frame.
  for (const child of system.group.children) {
    const part = (child as Mesh).geometry
    if (child.name === "railways bank rims") RailwayCuttings.copyGroundAppearance(patch, part)
    part.computeBoundingSphere()
  }
  RailwayCuttings.apply(patch, system.formations)
  if (patch.geometry !== geometry) patch.geometry.computeBoundingSphere()
  // Keep the double-precision faces for height queries and later refits.
  for (const formation of system.formations) if (formation.surface) formation.surface = new Float64Array(formation.surface)
  return {
    parts: system.group.children.map(child => [child.name, geometryData((child as Mesh).geometry)]),
    centres: system.centres, formations: system.formations,
    cut: geometry === patch.geometry ? undefined : { ...geometryData(patch.geometry), bins: RailwayCuttings.packHeights(patch) }
  }
}
