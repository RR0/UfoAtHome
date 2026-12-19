/** A point in a patch's own frame: x east, z south (see GeoProjection). */
export type Flat = { x: number, z: number }

/** The outlines of what a map draws as a surface (a river, a field), in a patch's own frame. */
export class Outlines {
  /** A ring cut to the square of the patch (Sutherland and Hodgman's clipping, one side of the square after the other). */
  static clip(ring: Flat[], radiusM: number): Flat[] {
    let points = ring
    const sides: { inside: (p: Flat) => boolean, cross: (a: Flat, b: Flat) => Flat }[] = [
      { inside: p => p.x >= -radiusM, cross: (a, b) => Outlines.atX(a, b, -radiusM) },
      { inside: p => p.x <= radiusM, cross: (a, b) => Outlines.atX(a, b, radiusM) },
      { inside: p => p.z >= -radiusM, cross: (a, b) => Outlines.atZ(a, b, -radiusM) },
      { inside: p => p.z <= radiusM, cross: (a, b) => Outlines.atZ(a, b, radiusM) }
    ]
    for (const side of sides) {
      const kept: Flat[] = []
      for (let i = 0; i < points.length; i++) {
        const current = points[i]
        const previous = points[(i + points.length - 1) % points.length]
        if (side.inside(current)) {
          if (!side.inside(previous)) kept.push(side.cross(previous, current))
          kept.push(current)
        } else if (side.inside(previous)) {
          kept.push(side.cross(previous, current))
        }
      }
      points = kept
      if (points.length === 0) break
    }
    return points
  }

  private static atX(a: Flat, b: Flat, x: number): Flat {
    return { x, z: a.z + (b.z - a.z) * (x - a.x) / (b.x - a.x) }
  }

  private static atZ(a: Flat, b: Flat, z: number): Flat {
    return { x: a.x + (b.x - a.x) * (z - a.z) / (b.z - a.z), z }
  }
}
