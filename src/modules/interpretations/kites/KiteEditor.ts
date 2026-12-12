import { KITE_PARAMETER_TEXTS } from "./messages/KiteParameterTexts.js"
import type { KiteParameterTexts } from "./messages/KiteParameterTexts.js"
import { ParameterRegistry, ParameterTexts } from "../../../engine/interpretation/Parameters.js"
import type { ParameterHolder, ParameterSet } from "../../../engine/interpretation/Parameters.js"
import { SkyEventEditorStyle } from "../../sky-events/SkyEventEditorStyle.js"
import { KiteParameters } from "./KiteParameters.js"
import type { KiteContext, KiteView } from "./KiteParameters.js"
import type { KiteFlightJson } from "./KiteFlight.js"
import type { InterpretationJson } from "../../../engine/interpretation/Interpretation.js"
import type { InterpretationEditorHost } from "../InterpretationKind.js"
import { resolveWeatherAt } from "../../../engine/model/Sighting.js"
import type { KiteEditorMessages } from "./messages/KiteEditorMessages.js"
import { KITE_EDITOR_MESSAGES } from "./messages/KiteEditorMessages.js"
import { ElementList } from "../../../component/ElementList.js"
import { ParameterForm, ParameterTarget } from "../../../component/ParameterForm.js"
import { InterpretationKinds } from "../InterpretationKind.js"
import { InterpretationRegistry } from "../interpretationSources.js"

/**
 * The kites of the recording, edited: kites read into the account as what it saw (see InterpretationJson.kites, KiteFlightJson), each with
 * the fields the kite kind publishes (see KiteParameters). Where they fly is computed, not edited.
 *
 * The form edits the flight's view (see KiteView), turned back into what the recording states at every edit. Every edit replaces the
 * flight edited with an edited copy, in a new interpretation, never changes it where it stands: the scene computes the kites again when
 * the interpretation it is given is another one (see SightingEditorElement.syncBodiesShown).
 */
export class KiteEditor {
  /** Its texts, once they have come (see ready). */
  private messages!: KiteEditorMessages
  /** Settles once the part has its texts and is drawn: nothing of it is shown before, in no language. */
  readonly ready: Promise<void>
  /** The words of its parameters, in its language (see ParameterTexts). */
  private parameterTexts!: KiteParameterTexts
  private languageToken = 0
  private currentId?: string
  private form?: ParameterForm
  private list?: ElementList
  private language: string
  /** The flights the fields were last filled for, to tell a recording replaced from an edit written. */
  private shown: readonly KiteFlightJson[] = []
  /** The view of the flight on show, made again whenever it is another (see view). */
  private viewed?: { of: KiteFlightJson, view: KiteView }

  /** The part's layout, given with it (see InterpretationKind.editor): a balloon's (see BalloonEditor). */
  private static readonly STYLE = `
.kite-editor-part, .kite-editor-part #kite-list, .kite-editor-part .launch-fields { flex-basis: 100%; min-width: 0; }
.kite-editor-part .launch-editor, .kite-editor-part .launch-fields { display: flex; flex-wrap: wrap; gap: 12px; align-items: end; }
.kite-editor-part [hidden] { display: none !important; }
.kite-editor-part .launch-intro { flex-basis: 100%; margin: 0; }
.kite-editor-part .launch-parameters { flex-basis: 100%; min-width: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 20em), 1fr)); gap: 12px; align-items: start; }
.kite-editor-part .parameter-group { min-width: 0; box-sizing: border-box; margin: 0; display: flex; flex-direction: column; gap: 10px; align-items: stretch; }
.kite-editor-part .parameter-group > label { display: flex; flex-wrap: wrap; align-items: center; gap: .35em .5em; min-width: 0; max-width: 100%; }
.kite-editor-part .parameter-group > label > span { flex: 1 1 11em; min-width: 0; overflow-wrap: anywhere; }
.kite-editor-part .parameter-row { width: 100%; min-width: 0; }
.kite-editor-part rr0-input-position { min-width: 0; max-width: 100%; }
.kite-editor-part rr0-input-position .position-from { flex-wrap: wrap; white-space: normal; min-width: 0; max-width: 100%; }
.kite-editor-part input, .kite-editor-part select { min-width: 0; max-width: 100%; box-sizing: border-box; }
.kite-editor-part input[type="text"] { width: 12em; }
.kite-editor-part input.parameter-derived::placeholder { opacity: .65; }
`

  constructor(private readonly container: HTMLElement, private readonly host: InterpretationEditorHost, language: string) {
    SkyEventEditorStyle.attach(container, "kite-editor-part", KiteEditor.STYLE)
    this.language = language
    if (!ParameterRegistry.of("kites")) KiteParameters.publish()
    this.ready = this.setLanguage(language)
  }

  /** Rebuilds the part in another language, keeping the flight on show. */
  async setLanguage(language: string): Promise<void> {
    const token = ++this.languageToken
    this.language = language
    const [messages, parameterTexts] = await Promise.all([KITE_EDITOR_MESSAGES.load(language), KITE_PARAMETER_TEXTS.load(language)])
    if (token !== this.languageToken) return
    this.messages = messages
    this.parameterTexts = parameterTexts
    this.render()
    this.sync()
  }

  /** Shows what the recording states now: after a recording is loaded or an edit written. */
  sync(): void {
    if (!this.messages) return
    const flights = this.flights
    this.shown = [...flights]
    if (!flights.some(flight => flight.id === this.currentId)) this.currentId = flights[0]?.id
    this.list?.setItems(flights.map(flight => ({ id: flight.id, label: this.labelOf(flight) })), this.currentId)
    this.syncAddState()
    const flight = this.current
    this.element("kite-fields").hidden = flight === undefined
    if (!flight) return
    this.syncNotes()
    this.form ??= new ParameterForm(this.element("kite-parameters"), this.language, "kites.", { said: () => this.host.said(), writingLanguage: () => this.host.writingLanguage() })
    this.form.show(this.resolved(KiteParameters.SET), new ParameterTarget(
      () => this.view as unknown as ParameterHolder | undefined,
      apply => this.editView(view => apply(view as unknown as ParameterHolder)),
      (): KiteContext => ({ shapes: this.host.shapes().map(shape => ({ value: shape.id, label: shape.label })) }),
      this.host.positionPlace?.()
    ), () => this.written())
  }

  /** Shows what the recording states only if it holds other flights than the fields were filled for: one loaded, one deleted. */
  refresh(): void {
    if (!this.messages) return
    this.syncAddState()
    const flights = this.flights
    if (flights.length === this.shown.length && flights.every((flight, i) => flight.id === this.shown[i].id)) return
    this.sync()
  }

  /** The flight on show, if any. */
  get current(): KiteFlightJson | undefined {
    return this.flights.find(flight => flight.id === this.currentId)
  }

  /** The form's view of the flight on show (see KiteView): the same object for as long as the flight is the same. */
  private get view(): KiteView | undefined {
    const flight = this.current
    if (!flight) return undefined
    if (this.viewed?.of !== flight) this.viewed = { of: flight, view: KiteParameters.viewOf(flight) }
    return this.viewed.view
  }

  /** Kites are flown in front of the observer: they can be added once the recording has a place. */
  private syncAddState(): void {
    const placed = this.frontOfObserver() !== undefined
    this.list?.setAddState(placed, placed ? undefined : this.messages.addNowhere)
  }

  /** What the recording states that the form does not show, said: winds aloft past the first, the lanterns' colours. */
  private syncNotes(): void {
    const flight = this.current!
    const winds = Math.max(0, (flight.windsAloft?.length ?? 0) - 1)
    const colors = flight.lanterns?.colors?.length ?? 0
    const notes = [
      winds > 0 ? this.messages.windsNote.replace("{n}", String(winds)) : "",
      colors > 0 ? this.messages.colorsNote.replace("{n}", String(colors)) : ""
    ].filter(Boolean)
    const note = this.element("kite-kept")
    note.hidden = notes.length === 0
    note.textContent = notes.join(" ")
  }

  /** A set of its parameters in its language (see ParameterTexts.resolve). */
  private resolved(set: ParameterSet): ParameterSet {
    return ParameterTexts.resolve(set, this.parameterTexts)
  }

  private render(): void {
    if (!this.messages) return
    const m = this.messages
    this.form = undefined
    this.container.innerHTML = `<div class="launch-editor">
      <p class="launch-intro">${m.intro}</p>
      <div id="kite-list"></div>
      <div id="kite-fields" class="launch-fields">
        <div id="kite-parameters" class="launch-parameters"></div>
        <p id="kite-kept" class="launch-intro" hidden></p>
        <p class="launch-intro">${m.derivedNote}</p>
      </div>
    </div>`
    this.list = new ElementList({
      header: this.element("kite-list"), body: this.element("kite-fields"),
      ids: { list: "kite-select", remove: "kite-delete", add: "kite-add" },
      onSelect: id => { this.currentId = id; this.sync() },
      onAdd: () => this.addKite(),
      onRemove: () => this.deleteCurrent()
    })
    this.list.setLabels({ list: m.kite, remove: m.deleteKite, add: m.addKite, empty: m.none })
  }

  /** A field was written onto the flight. */
  private written(): void {
    const flight = this.current
    if (!flight) return
    this.list?.rename(flight.id, this.labelOf(flight))
    this.syncNotes()
  }

  /** Writes an edit of the flight on show: its view edited by `apply`, turned back into what the recording states, in a new interpretation. */
  private editView(apply: (view: KiteView) => void): void {
    const flight = this.current
    if (!flight) return
    const view = structuredClone(this.view!)
    apply(view)
    const edited = KiteParameters.fromView(view, flight)
    this.writeFlights(this.flights.map(other => other === flight ? edited : other))
    this.host.changed()
  }

  /** Where the observer is, in the place's own frame, and which way they face. Undefined where the recording has no place. */
  private frontOfObserver(): { eastM: number, northM: number, headingRad: number } | undefined {
    const sighting = this.host.sighting()
    const origin = sighting.event?.place?.[0]
    if (origin?.lat === undefined || origin.lng === undefined) return undefined
    const pose = sighting.observerTrack?.getInterpolatedPoseAt(this.host.currentTime?.() ?? 0)
    const metresPerDegree = 111320
    const eastM = pose?.lng !== undefined ? (pose.lng - origin.lng) * metresPerDegree * Math.cos(origin.lat * Math.PI / 180) : 0
    const northM = pose?.lat !== undefined ? (pose.lat - origin.lat) * metresPerDegree : 0
    return { eastM, northM, headingRad: (pose?.headingDeg ?? 0) * Math.PI / 180 }
  }

  /**
   * A diamond kite up on its line from a hand 30 m in front of the observer, in the recording's wind or, where it states none, in a 5 m/s
   * breeze blowing the way the observer faces, so that it flies in sight: the commonest kite, to be given its real type, place and wind.
   */
  private addKite(): void {
    const front = this.frontOfObserver()
    if (!front) return
    let n = this.flights.length + 1
    while (this.flights.some(flight => flight.id === `kite-${n}`)) n++
    const sighting = this.host.sighting()
    const weather = sighting.weatherTrack ? resolveWeatherAt(sighting, this.host.currentTime?.() ?? 0) : undefined
    // Where the wind blows TOWARDS, where a weather states where it comes FROM.
    const wind = weather && weather.windSpeed > 0
      ? { towardDeg: Math.round((weather.windDirectionDeg + 180) % 360), speedMS: Math.round(weather.windSpeed * 10) / 10 }
      : { towardDeg: Math.round((front.headingRad * 180 / Math.PI + 360) % 360), speedMS: 5 }
    const flight: KiteFlightJson = {
      id: `kite-${n}`,
      kite: "diamond",
      site: { eastM: Math.round(front.eastM + 30 * Math.sin(front.headingRad)), northM: Math.round(front.northM + 30 * Math.cos(front.headingRad)) },
      wind
    }
    this.writeFlights([...this.flights, flight])
    this.currentId = flight.id
    this.host.changed()
    this.sync()
  }

  private deleteCurrent(): void {
    const flight = this.current
    if (!flight) return
    this.currentId = undefined
    this.writeFlights(this.flights.filter(other => other !== flight))
    this.host.changed()
    this.sync()
  }

  /** The interpretation with these flights, a new one; none left of it when it then says nothing at all. */
  private writeFlights(kites: KiteFlightJson[]): void {
    const sighting = this.host.sighting()
    const interpretation: InterpretationJson = { ...(sighting.interpretation ?? { bodies: [] }), kites: kites.length > 0 ? kites : undefined }
    if (interpretation.kites === undefined) delete interpretation.kites
    const empty = InterpretationKinds.saysNothing(interpretation, InterpretationRegistry.kinds())
    sighting.interpretation = empty ? undefined : interpretation
  }

  private labelOf(flight: KiteFlightJson): string {
    const title = this.host.said().read(flight.title)
    return title ? `${title} (${flight.id})` : flight.id
  }

  private get flights(): KiteFlightJson[] {
    return this.host.sighting().interpretation?.kites ?? []
  }

  private element(id: string): HTMLElement {
    return this.container.querySelector<HTMLElement>(`#${id}`)!
  }
}
