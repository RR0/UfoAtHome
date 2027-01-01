import type { Said, SiteLanguage } from "../SitePage.js"
import type { DemoSectionId } from "./DemoCatalogue.js"

/**
 * The search over the demos, on the hub at `/demos/` and on each of its parts: a field, the tags that group anything as chips, and the
 * demos that match.
 *
 * The index is fetched when the page loads, not on first use: the chips are drawn from it, and a reader who has to touch the field before
 * seeing what they could search for is not told. It is one small file per language; loading it on focus instead is the optimisation if it
 * grows.
 *
 * Filtering is text AND tags, both narrowing: every word typed must be found in the title, blurb, date or tags of a demo (accents and case
 * ignored), and a demo must carry every chosen tag. The state is in the address (`?q=…&tag=…`), so a search can be sent to somebody.
 *
 * On the hub, the demos found replace the cards of the parts, as live cards. On a part, its own cards are what is filtered, in place: each holds
 * a live player, and a list of links beside them would show the same demos twice.
 */
export class DemoSearch {
  /**
   * Tags that are rr0.org's own classifications (RR3 and NL are its categories of encounter and of light, GEIPAN D the agency's class): a
   * visitor from outside has no use for them as buttons. They stay in the index, so typing one still finds its demos.
   */
  static readonly INTERNAL_TAGS = ["RR3", "NL", "GEIPAN D"]

  static readonly WORDS: Said<{
    search: string, placeholder: string, tags: string, searching: string, unavailable: string,
    none: string, results: (n: number) => string, clear: string
  }> = {
    en: { search: "Search the demos", placeholder: "Text, date (1965, 1965-07) or tag", tags: "Tags",
      searching: "Searching…", unavailable: "Search unavailable.",
      none: "No demo matches.", results: n => `${n} demo${n === 1 ? "" : "s"}`, clear: "Clear" },
    fr: { search: "Chercher dans les démos", placeholder: "Texte, date (1965, 1965-07) ou tag", tags: "Tags",
      searching: "Recherche…", unavailable: "Recherche indisponible.",
      none: "Aucune démo ne correspond.", results: n => `${n} démo${n > 1 ? "s" : ""}`, clear: "Effacer" },
    es: { search: "Buscar en las demos", placeholder: "Texto, fecha (1965, 1965-07) o etiqueta", tags: "Etiquetas",
      searching: "Buscando…", unavailable: "Búsqueda no disponible.",
      none: "Ninguna demo coincide.", results: n => `${n} demo${n === 1 ? "" : "s"}`, clear: "Borrar" },
    it: { search: "Cerca nelle demo", placeholder: "Testo, data (1965, 1965-07) o tag", tags: "Tag",
      searching: "Ricerca…", unavailable: "Ricerca non disponibile.",
      none: "Nessuna demo corrisponde.", results: n => `${n} demo`, clear: "Cancella" }
  }

  /** The field and its chips, hidden until the script runs: without it there is nothing to search with, and the cards are the whole page. */
  static form(language: SiteLanguage): string {
    const words = DemoSearch.WORDS[language]
    return `<form id="demo-search" class="demo-search" role="search" hidden>
      <label class="visually-hidden" for="demo-q">${words.search}</label>
      <div class="demo-query">
        <input id="demo-q" type="search" placeholder="${words.placeholder}" autocomplete="off">
        <p id="demo-status" class="demo-status" aria-live="polite"></p>
      </div>
      <div id="demo-tags" class="demo-tags" role="group" aria-label="${words.tags}"></div>
    </form>`
  }

  /**
   * The search's script. `section` absent: the hub's, whose matches are listed in `#demo-results` in place of `#demo-sections`. Given: a
   * part's, over its own demos only, which shows and hides its `.demo-card`s (by their id) and a `.demo-group` left with none.
   */
  static script(language: SiteLanguage, section?: DemoSectionId): string {
    const words = DemoSearch.WORDS[language]
    const said = { ...words, results: undefined }
    return `const said = ${JSON.stringify(said)}
const internal = ${JSON.stringify(DemoSearch.INTERNAL_TAGS)}
const section = ${JSON.stringify(section ?? null)}
const plural = ${words.results.toString()}
const form = document.getElementById("demo-search")
const input = document.getElementById("demo-q")
const tagBox = document.getElementById("demo-tags")
const status = document.getElementById("demo-status")
const resultBox = document.getElementById("demo-results")
const sections = document.getElementById("demo-sections")

const fold = text => text.normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").toLowerCase()
const chosen = new Set()
let entries
let searchTimer

// Only the latest input matters. Keep the current cards until the pause, even if the index arrives mid-word.
const scheduleSearch = delay => {
  if (entries && searchTimer === undefined) status.textContent = said.searching
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    searchTimer = undefined
    if (entries) render()
  }, delay)
}

// Keep matching cards mounted across changes to the query.
const filtered = (matching, filtering) => {
  const shown = new Set(matching.map(entry => entry.id))
  for (const card of document.querySelectorAll(".demo-card")) {
    const hide = filtering && !shown.has(card.id)
    if (card.hidden !== hide) card.hidden = hide
  }
  for (const group of document.querySelectorAll(".demo-group")) group.hidden = filtering && !group.querySelector(".demo-card:not([hidden])")
}

const render = () => {
  const terms = fold(input.value).split(/\\s+/).filter(Boolean)
  const tags = [...chosen]
  const matching = entries.filter(entry =>
    tags.every(tag => entry.tags.includes(tag))
    && terms.every(term => entry.haystack.includes(term)))
  const filtering = terms.length > 0 || chosen.size > 0
  // Filtered over total while a filter is on, so the reader sees how much it narrowed; the total alone otherwise.
  status.textContent = filtering
    ? matching.length + " / " + plural(entries.length) + (matching.length ? "" : ". " + said.none)
    : plural(entries.length)
  if (!section) {
    sections.hidden = filtering
    resultBox.hidden = !filtering
  }
  if (section || filtering) filtered(matching, filtering)
  const query = new URLSearchParams()
  if (input.value.trim()) query.set("q", input.value.trim())
  for (const tag of chosen) query.append("tag", tag)
  history.replaceState(null, "", location.pathname + (query.size ? "?" + query : "") + location.hash)
}

const load = async () => {
  const response = await fetch("/demos/index.${language}.json")
  if (!response.ok) throw new Error(response.statusText)
  entries = (await response.json())
    .filter(entry => !section || entry.section === section)
    .map(entry => ({ ...entry, haystack: fold([entry.title, entry.blurb, entry.date ?? "", ...entry.tags, ...entry.tagNames].join(" ")) }))
  const tagName = new Map(entries.flatMap(entry => entry.tags.map((tag, index) => [tag, entry.tagNames[index] ?? tag])))
  const counts = new Map()
  for (const entry of entries) for (const tag of entry.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1)
  // A tag on one demo only is found by typing it, and so is an rr0.org classification; offering all of them as chips would bury the few that
  // actually group anything for an outside visitor.
  const offered = [...counts].filter(([tag, count]) => count > 1 && !internal.includes(tag)).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  tagBox.replaceChildren(...offered.map(([tag, count]) => {
    const chip = document.createElement("button")
    chip.type = "button"
    chip.className = "tag-chip"
    chip.dataset.tag = tag
    chip.setAttribute("aria-pressed", String(chosen.has(tag)))
    chip.append((tagName.get(tag) ?? tag) + " ")
    const number = document.createElement("span")
    number.className = "tag-count"
    number.textContent = "(" + count + ")"
    chip.append(number)
    chip.addEventListener("click", () => {
      if (!chosen.delete(tag)) chosen.add(tag)
      chip.setAttribute("aria-pressed", String(chosen.has(tag)))
      scheduleSearch(0)
    })
    return chip
  }))
  if (searchTimer === undefined) render()
}

const params = new URLSearchParams(location.search)
input.value = params.get("q") ?? ""
for (const tag of params.getAll("tag")) chosen.add(tag)
input.addEventListener("input", () => scheduleSearch(180))
form.addEventListener("submit", event => {
  event.preventDefault()
  scheduleSearch(0)
})
status.textContent = said.searching
form.hidden = false
if (!section && !location.hash) input.focus()
void load().catch(() => {
  status.textContent = said.unavailable
})`
  }
}
