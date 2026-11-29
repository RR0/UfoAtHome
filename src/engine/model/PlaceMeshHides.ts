/** Reads and writes Sighting.placeMeshHides: a map of a mesh's source id to the ids of the surveys it hides. */
export class PlaceMeshHides {
  /** What a file says, keeping only lists of names; undefined when it says nothing. */
  static read(value: unknown): Record<string, string[]> | undefined {
    if (typeof value !== "object" || value === null || Array.isArray(value)) return undefined
    const read: Record<string, string[]> = {}
    for (const [mesh, surveys] of Object.entries(value)) {
      if (!Array.isArray(surveys)) continue
      const names = surveys.filter((survey): survey is string => typeof survey === "string" && survey !== "")
      if (names.length > 0) read[mesh] = [...new Set(names)]
    }
    return Object.keys(read).length > 0 ? read : undefined
  }

  /** What is written: nothing for an empty map or an empty list. */
  static written(hides: Record<string, string[]> | undefined): Record<string, string[]> | undefined {
    return PlaceMeshHides.read(hides)
  }

  /** The surveys hidden while the mesh `meshId` is drawn. */
  static of(hides: Record<string, string[]> | undefined, meshId: string | undefined): ReadonlySet<string> {
    return new Set(meshId === undefined ? [] : hides?.[meshId] ?? [])
  }
}
