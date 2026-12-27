import { QuantityElement } from "../../../component/QuantityElement.js"
import type { SkyEventKind } from "../SkyEventKind.js"
import type { ReentryPick } from "./ReentrySystem.js"
import type { ReentryJson } from "./Reentry.js"
import { REENTRY_KIND_MESSAGES } from "./messages/ReentryKindMessages.js"
import type { ReentryKindMessages } from "./messages/ReentryKindMessages.js"
import { ReentryTypes } from "./types/ReentryTypes.js"


/**
 * Atmospheric re-entries, a meteor, a fireball or what was put in orbit (see ReentryType), placed on the Earth and not round the observer (see ReentryJson). Its drawing (ReentrySimulation) and its
 * editor's part (ReentryEditor) are chunks of their own, loaded when first needed. The scene adds to the recording's own the fireballs a
 * camera network recorded while it runs (see FireballArchive).
 */
export const REENTRY_KIND: SkyEventKind<ReentryJson, ReentryKindMessages> = {
  key: "reentries",
  messages: REENTRY_KIND_MESSAGES,
  pickKind: "reentry",
  pickedAfterSatellites: true,
  simulation: () => import("./ReentrySimulation.js").then(({ ReentrySimulation }) => () => new ReentrySimulation()),
  editor: () => import("./ReentryEditor.js").then(({ ReentryEditor }) => (container, host, language) => new ReentryEditor(container, host, language)),
  describe: (reentry, hit, { said, texts }) => {
    const picked = hit.detail as ReentryPick
    // Its type's name once the editor has loaded them (see ReentryTypes.load); the kind's own before.
    const typeName = reentry.type !== undefined && ReentryTypes.language !== undefined ? ReentryTypes.nameOf(reentry.type) : ""
    const name = (reentry.title ? said.read(reentry.title) : "") || reentry.object?.name || typeName || texts.name
    const point = picked.part === "head" ? picked.view.head : picked.position
    // Its height above the ground under it, through the Earth's curvature: a piece 500 km off at 5° is some 60 km up, not 40.
    const earthKm = 6371
    const heightKm = Math.sqrt(earthKm ** 2 + point.distanceKm ** 2 + 2 * earthKm * point.distanceKm * Math.sin((point.altitudeDeg * Math.PI) / 180)) - earthKm
    const part = picked.part === "head"
      ? (picked.view.fragmentId.includes(".") ? texts.fragment : undefined)
      : texts[picked.part]
    const detail = picked.part === "head"
      ? texts.headDetail.replace("{mag}", picked.magnitude.toLocaleString(undefined, { maximumFractionDigits: 1 }))
      : texts.trailDetail
    return {
      name: part ?? name,
      detail: detail.replace("{name}", part ? [part, name].join(" — ") : name)
        .replace("{height}", QuantityElement.say(heightKm, "km"))
        .replace("{distance}", QuantityElement.say(point.distanceKm, "km"))
    }
  }
}
