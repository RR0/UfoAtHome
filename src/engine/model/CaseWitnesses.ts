import type { Sighting } from "./Sighting.js"
import type { DecorObject } from "./Decor.js"
import { isDecorAwayAt, resolveDecorPlacementAt } from "./Decor.js"
import type { SaidText } from "./SaidText.js"
import { WitnessLinks } from "./WitnessLinks.js"

/** One witness's account among those of a case. */
export interface WitnessAccount {
  /** What whoever holds the accounts knows this one by (its address). */
  key: string
  /** Who gave it: the same person may have given several. */
  observer?: Sighting["observer"]
  /** The ids a figure may be linked to it by (see DecorObject.sighting): those of the events of the case that list it. */
  ids: readonly string[]
  /** Read when it is first asked for. */
  sighting: () => Sighting | undefined
}

/** A witness of a scene other than the one whose eyes it is seen through, at one instant. */
export interface PresentWitness {
  /** Their account, when the case has one. */
  account?: WitnessAccount
  name?: SaidText
  /** From the observer of the scene at its start, as DecorObject.eastM. */
  eastM: number
  northM: number
  headingDeg?: number
}

/**
 * Who else was there: the figures a scene shows, and the witnesses of the case it does not show but who were giving an account of the same
 * moment. Rendlesham: Penniston's scene draws Burroughs, 17 m from him, and not Cabansag, who had stayed back; the map has to tell of both.
 */
export class CaseWitnesses {
  /** How far apart in time two accounts may be and still be of one event: hours given by memory are seldom closer. ASSUMED. */
  private static readonly SAME_EVENT_MS = 30 * 60_000

  /** The unseen witnesses of a scene, placed once in it. */
  private readonly unseen = new WeakMap<Sighting, { account: WitnessAccount, figure: DecorObject }[]>()

  /** `ownKey` is the account whose scene is on show, itself or read by somebody. */
  constructor(readonly accounts: readonly WitnessAccount[], readonly ownKey: string | undefined) {
  }

  /** Every other witness there at `t`, each once: who sits in a car and stands beside it later are two figures, of which one is drawn at a time. */
  static presentAt(scene: Sighting, t: number, witnesses?: CaseWitnesses): PresentWitness[] {
    const present: PresentWitness[] = []
    const own = witnesses?.accounts.find(account => account.key === witnesses.ownKey)
    const told = new Set<string>()
    for (const figure of scene.decor) {
      if (figure.kind !== "observer") continue
      const account = witnesses?.accountOf(figure)
      const observer = account?.observer
      const self = (account !== undefined && own !== undefined && CaseWitnesses.samePerson(account, own))
        || CaseWitnesses.sameName(figure.title, scene.observer?.title)
      if (self) continue
      // Away for now, they are still told of by another figure, or nowhere to be seen: not put where their account had them meanwhile.
      if (account) told.add(CaseWitnesses.personOf(account))
      if (isDecorAwayAt(figure, t)) continue
      present.push({ account, name: figure.title ?? observer?.title, ...CaseWitnesses.placeOf(figure, scene, t) })
    }
    for (const { account, figure } of witnesses?.unseenIn(scene) ?? []) {
      if (told.has(CaseWitnesses.personOf(account))) continue
      const { eastM, northM, headingDeg } = resolveDecorPlacementAt(figure, t)
      present.push({ account, name: account.observer?.title, eastM, northM, headingDeg })
    }
    return present
  }

  /** The account of the witness `figure` shows: the one it is linked to, else the one given by somebody of its name (a figure seated in a car
   * states no link, being placed by the car and not by their account). */
  accountOf(figure: Pick<DecorObject, "kind" | "sighting" | "sightingUrl" | "title">): WitnessAccount | undefined {
    if (figure.kind !== "observer") return undefined
    const { sighting, sightingUrl } = figure
    if (sighting !== undefined) return this.accounts.find(account => account.ids.includes(sighting))
    const file = sightingUrl?.split("/").pop()
    return (file ? this.accounts.find(account => account.key.split("/").pop() === file) : undefined)
      ?? this.accounts.find(account => CaseWitnesses.sameName(account.observer?.title, figure.title))
  }

  private unseenIn(scene: Sighting): { account: WitnessAccount, figure: DecorObject }[] {
    const known = this.unseen.get(scene)
    if (known) return known
    const own = this.accounts.find(account => account.key === this.ownKey)
    const persons = new Set(own ? [CaseWitnesses.personOf(own)] : [])
    const unseen: { account: WitnessAccount, figure: DecorObject }[] = []
    for (const account of this.accounts) {
      const person = CaseWitnesses.personOf(account)
      if (persons.has(person)) continue
      const other = account.sighting()
      if (!other || !CaseWitnesses.sameEvent(scene, other)) continue
      const placement = WitnessLinks.placementOf(scene, other)
      if (!placement) continue
      persons.add(person)
      unseen.push({ account, figure: { id: account.key, kind: "observer", ...placement } })
    }
    this.unseen.set(scene, unseen)
    return unseen
  }

  /** Whether two accounts are of one event: Halt's night is not Penniston's, two days before in the same wood. One that gives no hour is not set apart. */
  private static sameEvent(scene: Sighting, other: Sighting): boolean {
    const shiftMs = WitnessLinks.shiftMs(scene, other)
    if (shiftMs === undefined) return true
    const length = (sighting: Sighting) => (sighting.event.durationSeconds ?? 0) * 1000
    return shiftMs <= length(scene) + CaseWitnesses.SAME_EVENT_MS && shiftMs + length(other) >= -CaseWitnesses.SAME_EVENT_MS
  }

  /** Where a figure is: carried by its vehicle when it is aboard one, else where it is placed. */
  private static placeOf(figure: DecorObject, scene: Sighting, t: number): { eastM: number, northM: number, headingDeg?: number } {
    const aboard = figure.aboard
    const host = aboard && scene.decor.find(object => object.id === aboard.id)
    const { eastM, northM, headingDeg } = resolveDecorPlacementAt(host ?? figure, t)
    if (!host) return { eastM, northM, headingDeg }
    const turn = (headingDeg ?? 0) * Math.PI / 180
    const across = aboard.acrossM ?? 0
    const forward = aboard.forwardM ?? 0
    return {
      eastM: eastM + across * Math.cos(turn) + forward * Math.sin(turn),
      northM: northM - across * Math.sin(turn) + forward * Math.cos(turn),
      headingDeg
    }
  }

  private static samePerson(a: WitnessAccount, b: WitnessAccount): boolean {
    return CaseWitnesses.personOf(a) === CaseWitnesses.personOf(b)
  }

  private static personOf(account: WitnessAccount): string {
    const { id, title } = account.observer ?? {}
    return id ?? (title === undefined ? account.key : JSON.stringify(title))
  }

  /** Whether two names are one, in a language both are written in. */
  private static sameName(a: SaidText | undefined, b: SaidText | undefined): boolean {
    if (a === undefined || b === undefined) return false
    if (typeof a === "string" || typeof b === "string") {
      const [text, other] = typeof a === "string" ? [a, b] : [b as string, a]
      return typeof other === "string" ? text === other : Object.values(other).includes(text)
    }
    const other = b as Record<string, string | undefined>
    return Object.entries(a).some(([language, text]) => text !== undefined && other[language] === text)
  }
}
