import { CropStages } from "../engine/model/Crops.js"
import { BasisInputElement, type BasisInputMessages } from "./BasisInputElement.js"
import { HintElement } from "./HintElement.js"
import { ValueBasis, type ValuePanelHost } from "./ValueBasis.js"
import type { CropsMessages } from "./messages/CropsMessages.js"

/** The section of the editor that says what state the fields were in (see Crops), with what that rests on: blank, it is supposed from the date. */
export class CropsPanel {
  private messages?: CropsMessages
  private basisMessages?: BasisInputMessages

  constructor(private readonly root: HTMLElement, private readonly host: ValuePanelHost) {}

  /** Its words, and those of the basis window it shares with the other values of the editor. */
  localize(messages: CropsMessages, basis: BasisInputMessages): void {
    this.messages = messages
    this.basisMessages = basis
    this.render()
  }

  /** Draws it again from the recording: a recording read, an undo. */
  render(): void {
    const { messages } = this
    if (!messages) return
    this.root.querySelector(".section-title")!.replaceChildren(messages.title, " ", HintElement.of(messages.hint))
    const label = document.createElement("label")
    const name = document.createElement("span")
    name.textContent = messages.stage
    const select = document.createElement("select")
    select.dataset.path = "crops.stage"
    select.append(new Option(messages.supposed, ""), ...CropStages.ALL.map(stage => new Option(messages.stages[stage], stage)))
    select.value = this.host.sighting().crops?.stage ?? ""
    const basis = ValueBasis.of("crops.stage", this.host, this.basisMessages)
    // What a value rests on is said of a value: one supposed by the scene has none of the author's.
    basis.hidden = select.value === ""
    select.addEventListener("change", () => {
      this.host.editing()
      const sighting = this.host.sighting()
      sighting.crops = CropStages.read({ stage: select.value })
      if (!sighting.crops) sighting.provenance.clear("crops.stage")
      this.host.changed()
      this.render()
    })
    label.append(BasisInputElement.labelled(name, basis), select)
    this.root.querySelector(".crops-body")!.replaceChildren(label)
  }
}
