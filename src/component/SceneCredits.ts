import type { SceneElement } from "./SceneElement.js"
import { SaidTexts } from "../engine/model/SaidText.js"
import { HostLocale } from "../i18n/locale.js"

/** Who recorded the fireballs a scene draws — see FireballArchive. */
const FIREBALL_CREDIT = "Global Meteor Network"
const FIREBALL_CREDIT_URL = "https://globalmeteornetwork.org/data/"
/** Who measured the geomagnetic activity the aurora a scene draws is computed from — see GeomagneticArchive. */
const GEOMAGNETIC_CREDIT = "GFZ, Kp and Hp60 indices"
const GEOMAGNETIC_CREDIT_URL = "https://kp.gfz.de/"
/**
 * The thunder recording every scene carries, bundled whether or not a storm is drawn — see
 * CREDITS.md.
 */
const THUNDER_CREDIT_TEXT = "“Thunder” by Jerimee"
const THUNDER_CREDIT_LICENSE_URL = "https://creativecommons.org/licenses/by/3.0/"
const THUNDER_CREDIT_LICENSE = "CC BY 3.0"

/**
 * Every credit a scene owes for what it is showing, as a list — the one place it is written, read
 * by `<rr0-sighting>`'s info panel and by the panel a bare `<rr0-scene>` opens from its own button:
 * a licence is honoured by being shown, and one printed in small type over the observer's map was in
 * the way of the thing the map is for.
 */
export class SceneCredits {
  /** Empties `list` and fills it with the credits of what `scene` shows now. */
  static fill(list: HTMLElement, scene: SceneElement): void {
    list.innerHTML = ""
    const add = (item: HTMLLIElement) => list.appendChild(item)
    const terrainAttribution = scene.currentTerrainAttribution
    if (terrainAttribution) add(SceneCredits.text(terrainAttribution))
    // The roads, whose credit carries the warning as well as the licence: they are today's network,
    // and the account is of another day (see RoadProvider.contemporary).
    const roadAttribution = scene.currentRoadAttribution
    if (roadAttribution) add(SceneCredits.text(roadAttribution))
    const waterAttribution = scene.currentWaterAttribution
    if (waterAttribution) add(SceneCredits.text(waterAttribution))
    const railwayAttribution = scene.currentRailwayAttribution
    if (railwayAttribution) add(SceneCredits.text(railwayAttribution))
    // With what of them is supposed: the register says what was sown, not what it looked like that day.
    const cropAttribution = scene.currentCropAttribution
    if (cropAttribution) add(SceneCredits.text([cropAttribution, scene.cropsAssumed].filter(Boolean).join(" · ")))
    // The observer map's own tiles, once a reader has opened it and they have arrived — the same
    // licence, owed for a second use of the same service. Skipped when the terrain's line already
    // carries those words: the ground patch and the map are normally drawn from the same provider,
    // and a credits list that says one thing twice reads as a bug rather than as diligence.
    for (const mapCredit of scene.ufoElement.observerMapCredits) {
      if (terrainAttribution?.includes(mapCredit)) continue
      const url = scene.ufoElement.sighting.maps?.sources?.find(source => source.credit === mapCredit)?.creditUrl
      const item = document.createElement("li")
      item.append(url ? SceneCredits.link(url, mapCredit) : mapCredit)
      add(item)
    }
    // Every 3D model currently standing in the decor, each named with its author and licence — the
    // condition on which they are shown at all (see DecorModelRef.credit, and DataSource's own doc
    // comment on why a credit that isn't displayed isn't a licence).
    for (const credit of scene.decorModelCredits) {
      const author = credit.author ? ` — ${credit.author}` : ""
      const item = document.createElement("li")
      if (credit.sourceUrl) item.append(SceneCredits.link(credit.sourceUrl, credit.title), document.createTextNode(`${author} (${credit.license})`))
      else item.textContent = `${credit.title}${author} (${credit.license})`
      add(item)
    }
    // Every picture of the place the recording lays over the scene, credited on the terms it was
    // given on — see SceneReference.credit, and the same rule as the models above.
    for (const reference of scene.ufoElement.sighting.references) {
      if (!reference.credit) continue
      const item = document.createElement("li")
      if (reference.creditUrl) item.appendChild(SceneCredits.link(reference.creditUrl, reference.credit))
      else item.textContent = reference.credit
      add(item)
    }
    // The pictures laid over the witness's map, on the terms they were given on.
    for (const image of scene.ufoElement.sighting.maps?.images ?? []) {
      if (!image.credit) continue
      const item = document.createElement("li")
      item.append(image.creditUrl ? SceneCredits.link(image.creditUrl, image.credit) : image.credit)
      add(item)
    }
    // Whose each investigator's line is, once each: a trace nobody can trace back to somebody is an
    // illustration (see InvestigatorTrace.source).
    if (scene.ufoElement.sighting.traces.length > 0) {
      const said = new SaidTexts(HostLocale.preferencesFor(scene))
      const sources = new Set(scene.ufoElement.sighting.traces.map(trace => said.read(trace.source)).filter((source): source is string => !!source))
      for (const source of sources) add(SceneCredits.text(source))
    }
    // The orbital elements the satellites in this sky were propagated from, once they have arrived:
    // an archive somebody kept for years so that exactly this could be done.
    const satellites = scene.satelliteState
    if (satellites.status === "ready" && satellites.credit) {
      const item = document.createElement("li")
      item.appendChild(SceneCredits.link(satellites.creditUrl ?? "", satellites.credit))
      add(item)
    }
    // The network whose cameras recorded a fireball this sky draws, when it draws one: its data is
    // given on condition of being credited (CC BY 4.0).
    if (scene.fireballState.status === "ready" && scene.fireballState.records.length > 0) {
      const item = document.createElement("li")
      item.append(SceneCredits.link(FIREBALL_CREDIT_URL, FIREBALL_CREDIT), document.createTextNode(" (CC BY 4.0)"))
      add(item)
    }
    // The observatories' measure of the field, whose aurora this sky draws when the recording states none (CC BY 4.0).
    if (scene.archivedAuroraShown) {
      const item = document.createElement("li")
      item.append(SceneCredits.link(GEOMAGNETIC_CREDIT_URL, GEOMAGNETIC_CREDIT), document.createTextNode(" (CC BY 4.0)"))
      add(item)
    }
    // Where the aircraft this sky draws were recorded, when it draws any: an open database whose licence
    // asks to be credited (ODbL), and whose absence of a trace excludes nothing.
    const aircraft = scene.aircraftState
    if (aircraft.status === "ready" && aircraft.shown > 0) {
      const item = document.createElement("li")
      item.appendChild(SceneCredits.link(aircraft.creditUrl, aircraft.credit))
      add(item)
      // And the air their trails were worked out from, when there are any.
      if (aircraft.trailCredit) {
        const air = document.createElement("li")
        air.appendChild(SceneCredits.link(aircraft.trailCredit.creditUrl, aircraft.trailCredit.credit))
        add(air)
      }
    }
    const thunder = SceneCredits.text(`${THUNDER_CREDIT_TEXT} (`)
    thunder.append(SceneCredits.link(THUNDER_CREDIT_LICENSE_URL, THUNDER_CREDIT_LICENSE), document.createTextNode(")"))
    add(thunder)
  }

  private static text(text: string): HTMLLIElement {
    const item = document.createElement("li")
    item.textContent = text
    return item
  }

  private static link(href: string, text: string): HTMLAnchorElement {
    const link = document.createElement("a")
    link.href = href
    link.target = "_blank"
    link.rel = "noopener"
    link.textContent = text
    return link
  }
}
