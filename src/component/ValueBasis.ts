import type { Sighting } from "../engine/model/Sighting.js"
import { BasisInputElement, register as registerBasisInput, type BasisEntry, type BasisInputMessages, type BasisSourceMessages, type SourceChoices } from "./BasisInputElement.js"

/** What a panel of values of the recording needs of the editor holding it. */
export interface ValuePanelHost {
  sighting(): Sighting
  /** A value is about to be edited: the recording as it stands is what an undo goes back to. */
  editing(): void
  /** A value was edited: an edit of the recording, which the scene is to play. */
  changed(): void
  /** The words and lists the basis window needs to say what a value rests on (see BasisInputElement). */
  valueSources?(): { messages: BasisSourceMessages, choices: SourceChoices } | undefined
}

/** What a value of a panel rests on, said and edited beside it. */
export class ValueBasis {
  static of(path: string, host: ValuePanelHost, messages: BasisInputMessages | undefined): BasisInputElement {
    registerBasisInput()
    const element = document.createElement(BasisInputElement.TAG) as BasisInputElement
    element.anchorKey = path
    if (messages) element.messages = messages
    const sources = host.valueSources?.()
    element.sourceMessages = sources?.messages
    element.choices = sources?.choices ?? {}
    element.entry = host.sighting().provenance.at(path)
    element.addEventListener("basischange", event => {
      const entry = (event as CustomEvent<{ entry?: BasisEntry }>).detail.entry
      host.editing()
      if (entry) host.sighting().provenance.set(path, entry)
      else host.sighting().provenance.clear(path)
      host.changed()
    })
    return element
  }
}
