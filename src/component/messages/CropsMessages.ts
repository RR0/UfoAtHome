import type { CropStage } from "../../engine/model/Crops.js"

/** The words of the panel that says what state the fields were in (see CropsPanel, Crops). */
export interface CropsMessages {
  /** The section's title. */
  title: string
  /** What the section is for, in a (?). */
  hint: string
  /** The label of the state. */
  stage: string
  /** Nothing said: the scene supposes it. */
  supposed: string
  stages: Record<CropStage, string>
}
