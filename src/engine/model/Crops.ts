/** The states of a field of straw cereals (wheat, barley, oats, rye) a recording can say it was in, in the order a summer takes them. */
export type CropStage = "green" | "turning" | "ripe" | "harvested"

/**
 * What a recording says of the fields round the observer: what a witness or an investigator saw of them, where a scene can only suppose it from the
 * date (see CropCalendar). Which field was sown with what stays the register's (see CropProvider): this says how it looked, not what it was.
 *
 * It has its provenance, at `crops.stage`. Absent, the state is supposed from the date and the latitude.
 */
export interface Crops {
  /** The state the fields of straw cereals were in. Maize, which is green until long after them, keeps the look of the date. */
  stage?: CropStage
}

export class CropStages {
  static readonly ALL: readonly CropStage[] = ["green", "turning", "ripe", "harvested"]

  static of(value: unknown): CropStage | undefined {
    return CropStages.ALL.find(stage => stage === value)
  }

  /** What a file says, with a state nobody knows left out, and nothing at all when nothing is left. */
  static read(json: unknown): Crops | undefined {
    const stage = json && typeof json === "object" ? CropStages.of((json as Record<string, unknown>).stage) : undefined
    return stage ? { stage } : undefined
  }
}
