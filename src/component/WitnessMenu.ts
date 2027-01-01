/** Asked by the picture or the map when a witness on it is clicked, or held under a finger: cancelled by whoever opens a menu on them, and the click does nothing else. */
export const WITNESS_MENU_EVENT = "witnessmenu"
/** Fired by `<rr0-sighting>` before it shows what was picked in that menu: cancelled by a case that already shows it beside. */
export const WITNESS_OPEN_EVENT = "witnessopen"

export interface WitnessMenuDetail {
  /** Their account (see WitnessAccount.key). */
  key: string
  clientX: number
  clientY: number
}

export interface WitnessOpenDetail {
  /** The address of what is to be shown: the recording of their account, or of their reading when it has its own. */
  url: string
}
