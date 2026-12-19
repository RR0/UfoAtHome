import type { GeoBounds } from "./GeoBounds.js"
import type { CropKind } from "../../engine/place/CropCalendar.js"

/** A field, and what grew on it that year. */
export interface CropField {
  crop: CropKind
  /** The harvest it was grown for: a register holds one crop a field and a year. */
  year: number
  /** Its outline, then what is left out of it (a pond, a pylon's foot): rings closed implicitly, as a WaterSurface's. */
  rings: { lat: number, lng: number }[][]
}

/**
 * Where the crops round a scene come from: a register of what each field was sown with, year after year.
 *
 * The photograph laid on the relief was taken on another day, often of another year: a wheat field photographed in April is a lawn in a scene of the
 * end of June. Nothing in the picture can say so; the register does, for the years it was kept.
 *
 * What the fields are, not how they looked: that is supposed from the date (see CropCalendar). A provider with nothing for that year or that place
 * answers with nothing, and the ground stays as photographed.
 */
export interface CropProvider {
  /** Shown to the reader wherever these crops are (see ImageryProvider.attribution). */
  readonly attribution: string
  getCrops(bounds: GeoBounds, year: number): Promise<CropField[]>
}
