import type { DecorObject } from "./Decor.js"

/** Local changes survive both a fresh survey and reloading the same annex. */
export class DecorEdits {
  static surveyed(object: DecorObject): boolean {
    return typeof object.origin === "string" && !object.historicalCorrection && !object.localEdit
  }

  static map(objects: readonly DecorObject[], change: (object: DecorObject) => DecorObject): DecorObject[] {
    return objects.map(object => DecorEdits.edit(object, change(object)))
  }

  static edit(before: DecorObject, after: DecorObject): DecorObject {
    if (before === after || before.kind === "observer" || before.localEdit) return after
    return { ...after, localEdit: { eastM: before.eastM, northM: before.northM } }
  }

  /** Match an adopted way by its surveyed id. Older surveys also used sequential ids,
   * so use the original anchor for reconciling individual nearby objects across surveys. */
  static filter<T extends DecorObject>(incoming: T[], kept: readonly DecorObject[], removed: readonly DecorObject[] = []): T[] {
    const overrides = [...kept.filter(o => o.localEdit || o.historicalCorrection), ...removed]
    if (!overrides.length) return incoming
    const blocked = new Set<number>()
    const byId = new Map(incoming.map((o, i) => [o.id, i]))
    const spatial = new Map<string, number[]>()
    const cell = (v: number) => Math.floor(v / 1.5)
    for (const [i, o] of incoming.entries()) {
      if (o.wayId || !o.origin) continue
      const key = o.kind + ":" + cell(o.eastM) + ":" + cell(o.northM)
      const list = spatial.get(key) ?? []
      list.push(i)
      spatial.set(key, list)
    }
    for (const object of overrides) {
      const byName = byId.get(object.id)
      if (byName !== undefined) {
        blocked.add(byName)
        continue
      }
      if (object.wayId) {
        const match = incoming.findIndex(o => o.wayId === object.wayId)
        if (match >= 0) blocked.add(match)
        continue
      }
      // A new object is an addition, even when placed next to an existing one.
      if (!object.origin && !object.localEdit?.matchSurvey && !object.historicalCorrection?.surveyPosition) continue
      const anchor = object.localEdit ?? object.historicalCorrection?.surveyPosition ?? object
      const x = cell(anchor.eastM), y = cell(anchor.northM)
      let best = 1.5, match = -1
      for (let i = x - 1; i <= x + 1; i++) {
        for (let j = y - 1; j <= y + 1; j++) {
          for (const k of spatial.get(object.kind + ":" + i + ":" + j) ?? []) {
            const candidate = incoming[k]
            if (blocked.has(k)) continue
            const d = Math.hypot(anchor.eastM - candidate.eastM, anchor.northM - candidate.northM)
            if (d < best) { best = d; match = k }
          }
        }
      }
      if (match >= 0) blocked.add(match)
    }
    return incoming.filter((_, i) => !blocked.has(i))
  }
}
