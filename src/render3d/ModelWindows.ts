import type { Material, Mesh, MeshStandardMaterial, Object3D } from "three"
import type { FacadeWindow, FacadeWindowPlace } from "../engine/model/Decor.js"
import { FacadeWindows } from "../engine/model/FacadeLayout.js"

/** What the material of a building's model says, among its extras, when it is the panes of a window: which one (three's loader puts it in the material's userData). */
export interface ModelWindowExtras {
  window?: FacadeWindowPlace
}

/**
 * The windows of a building that is drawn as a model. They are lit one by one, by what the recording states of each (see DecorFacade.windows) and by the
 * hour for the others, as those of a facade the renderer draws are.
 */
export class ModelWindows {
  /** Gives the panes of each window of a model what they give out, linear RGB in the scene's light, from what is stated of it, if anything is, and its rank among the lit. */
  static light(model: Object3D, windows: readonly FacadeWindow[] | undefined, glow: (window: FacadeWindow | undefined, rank: number) => readonly [number, number, number]): void {
    model.traverse(part => {
      const material = (part as Mesh).material as Material | Material[] | undefined
      for (const pane of Array.isArray(material) ? material : material ? [material] : []) {
        const place = (pane.userData as ModelWindowExtras).window
        if (!place) continue
        const stated = windows?.find(window => FacadeWindows.same(window, place))
        ;(pane as MeshStandardMaterial).emissive.setRGB(...glow(stated, ModelWindows.rankOf(place)))
      }
    })
  }

  /** Always the same for a window, from 0 to 1. */
  private static rankOf({ face, floor, bay }: FacadeWindowPlace): number {
    const value = Math.sin(face.charCodeAt(0) * 12.9898 + floor * 78.233 + bay * 37.719) * 43758.5453
    return value - Math.floor(value)
  }
}
