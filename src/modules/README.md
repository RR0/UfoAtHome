# Modules

Every implementation UFO@home can be given a choice of lives here, one folder per kind:

| Folder | Extension point(s) | Interface |
|---|---|---|
| `providers/weather/` | `weather` | `engine/weather/WeatherProvider.ts` |
| `providers/place/` | `place` | `engine/place/PlaceProvider.ts` |
| `providers/time-zone/` | `timeZone` | `engine/time/TimeZoneProvider.ts` |
| `providers/narrative/` | `narrative` | `engine/narrative/NarrativeProvider.ts` |
| `providers/light-pollution/` | `lightPollution` | `engine/atmosphere/LightPollutionProvider.ts` |
| `providers/traffic/` | `aircraft`, `upperAir` | `engine/traffic/AircraftProvider.ts`, `UpperAirProvider.ts` |
| `providers/terrain/` | `elevation`, `imagery`, `maps`, `surroundings`, `placeMesh` (and the roads, railways, water and crops the surveys use) | `render3d/terrain/*Provider.ts`, `render/MapBackdrop.ts` (`MapProvider`) |
| `assessors/` | `assessment` | `engine/assessment/Assessor.ts` |
| `models/` | `decorModels` | `render3d/decor/DecorModelProvider.ts` |
| `sky-events/<kind>/` | `skyEvents` | `sky-events/SkyEventKind.ts` |
| `interpretations/<kind>/` | `interpretations` | `interpretations/InterpretationKind.ts` |
| `perception/` | `perception` | `engine/observer/ObserverProvider.ts` |
| `providers/transcription/` | `transcription` | `engine/transcription/TranscriptionProvider.ts` |
| `sky-events/reentries/types/` | `reentryTypes` | `sky-events/reentries/types/ReentryType.ts` |
| (none built in) | `orientation` | `engine/orientation/OrientationProvider.ts` |
| (none built in) | `sealed` | `engine/questionnaire/SealOpener.ts` |

Each folder has a `*Sources.ts` that lists its built-in implementations as `DataSource` entries (an id, a name, the credit its
licence requires, and a `create()` that builds it on demand), given to the extension point through
`ModuleRegistry.point("<point>").provide(ModuleRegistry.BUILT_IN, [...])`. The picker of the editor lists the point, the
first entry is the default.

## Adding an implementation to UFO@home (a pull request)

1. Write the class that implements the interface, in the folder of its kind.
2. Add its entry to that folder's `*Sources.ts`, with its credit and the link its licence asks for.
3. Add a row to the privacy page (`site/content/PrivacyPage.ts`) when it sends anything anywhere.
4. Run `npm test`: `ModuleConformance` checks it with the others (see below).

Keep heavy code out of the entry's module: `create()` may `import()` what it needs (see `assessors/assessmentSources.ts`), so
that a bundle which never uses it never loads it.

## Adding implementations from outside

A module is a set of entries for one or several points, installed together:

```ts
import { ModuleRegistry } from "./ModuleRegistry.js"

ModuleRegistry.install({
  id: "acme",
  name: "ACME surveys",
  credit: "© ACME",
  contributes: {
    imagery: [{ id: "acme-ortho", name: "ACME ortho", credit: "© ACME", creditUrl: "https://acme.example", create: () => new AcmeImagery() }]
  }
})
```

Its entries come after the built-in ones at every point. An id another module already gives at the same point is refused,
for the whole module. `ModuleRegistry.changes` fires `change` with the point's id whenever a point's list changes.

## Checking a module

`ModuleConformance` tries a module against the contract of what it adds to, whatever it does: for any module, the entries and what `create`
builds; for a source of weather, what it answers; for a kind, its key, its texts, its drawing. Not whether what it says is right, and not whether
it is safe. The **Check** button of the Modules item runs it in the browser, on request since it asks the module's services;
`test/modules/ModuleConformance.test.ts` runs it on every built-in implementation, whichever point it is added to.

## Modules loaded from an address

A module published elsewhere is a manifest, `ufoathome-module.json` (see `ModuleManifest.ts`): tiles of imagery
(`contributes.imagery`) or relief (`contributes.elevation`, Terrarium PNG), models (`contributes.models`, entries of the same
shape as `public/models/index.json`) and, for what needs code, a `script` whose default export returns more contributions.

Tiles of maps go under `contributes.maps`, with a `period` (see "Maps under the witness's map").

- `ModuleLoader` fetches and checks a manifest, and imports its script only when asked to.
- `ModuleSession.shared` is the page's set of modules: those the person added (kept by `ModuleConfig` in localStorage,
  exported and imported as a file) and those a recording names (`SightingRecordingJson.modules`). A script runs only for a
  module the person added and has on, never for one a recording names — or one the page itself asks for: the modules of a
  case template it gives (see below).
- `models/ModelCatalogues` resolves a model id in every catalogue, the one browsed first: a recording's models are drawn
  whichever module's catalogue they come from. After an edit, the editor makes the recording name the module a model it uses
  comes from (`SightingEditorElement.nameModulesOfModels`, addresses written by `ModuleAddress`), never on mere opening.
- In the editor: the **Modules** item of the Files group (`component/ModulesPanelElement.ts`). On the site:
  `/docs/modules/` (`site/content/DocsModulesPage.ts`).

## Maps under the witness's map

What the witness's map is drawn on is today's photograph (`defaultImageryProvider`) unless another map is chosen. The others come from the
providers of the `maps` point (`providers/terrain/mapSources.ts`): the IGN's old photographs, the USGS's old maps, and those of the modules. A
`MapProvider` says which maps it has of a place (`at`) and reads again one a recording keeps (`kept`), whose id starts with that of the
provider's entry. The maps a recording describes itself (`maps.sources`, see `engine/model/ObserverMaps.ts`) are given by the same interface
(`StatedMaps`), without being registered: they are that recording's own. `MapBackdrops` is what the editor, the player and the snapshots ask.

## Case templates

What New offers to start is a case template (`engine/questionnaire/CaseTemplate.ts`), named by the page:
`<rr0-ufoathome case-template="…/template.json">`, or `/app/?case-template=` for a template of the site itself. Without one,
New starts a blank observation. With one, New offers its `starts` (the only one taken without asking): each names the
questionnaires its witness is asked to fill in (an id, or the address of a questionnaire template), each an interview of the
case, and where it opens (`start`: the first questionnaire's form, or the observation), the first step of what may become a
process. The template's `modules` (and a start's own) load when New is used, their scripts run since the page asked for them.
A template may bring its questionnaires whole (`questionnaires`), named by their id in its starts: one file that needs no other. UFO@home ships none. The reader may also pick a template of their own from a file, in the app's Open menu (`LocalCaseTemplate`, kept in the browser's localStorage until they forget it): it goes before the page's, and its modules come without their scripts, as a file's own word runs no code. The editor opened blank applies the template as New would. A template may also be read at an address the reader types there, on any site: it is kept with that address, against which its
relative questionnaires and modules are read. That site answers `Access-Control-Allow-Origin: https://ufoathome.org` (only that site's pages may read it; several origins: answer the one asking and add `Vary: Origin`) or `*` (files public anyway, asked without credentials) for the template, its
questionnaires, and its modules' manifests and scripts (the pictures need none). The modules of a template the reader gave run their code only once
they agree, in the app's own dialog naming the sites that code comes from (`ConsentDialog`), never a native one; so does a module added by hand in the Modules panel. The agreement is kept per site (`ModuleConsent`, localStorage), listed and withdrawn in the panel, and withdrawn when the last module or template of that site is removed. Neither header keeps anything confidential: anyone can read the files outside a browser.

## Kinds of events of the sky

A kind of event of the sky (`sky-events/SkyEventKind.ts`) is what a recording states under `skyEvents.<key>`: its code to draw
(`simulation`, a `SkyEventSimulation` the scene gives the events and the instant at every tick, never drawing itself), to edit
(`editor`, a part of the editor's Sky group named by the title of its `messages`), how far it reaches (`reachM`, for the ground and the
depth of the scene) and what the tooltip says (`describe`). The scene (`SceneRenderer.setSkyEvents`), the editor
(`SightingEditorElement.syncSkyEventParts`) and the terrain snapshot taker read the list in `sky-events/skyEventSources.ts`, and follow a
module that adds a kind.

Built in: the launches (`sky-events/launches/`), the beams (`sky-events/beams/`) and the fireballs and re-entries
(`sky-events/reentries/`, to which the scene adds the fireballs of the archive). The frame a simulation is given also says where the
observer really stands, the real instant, the magnitude limit, what the clouds and the air let through, and lets it light the ground
(`lightFrom`) and dazzle the eye (`glareFrom`); a simulation drawn on the sky's shell says `inSky`.

## Kinds of interpretation

A kind of interpretation (`interpretations/InterpretationKind.ts`) is a reading of an account stated as a few parameters under
`interpretation.<key>` (in a recording, or in a case's interpretation) and computed into bodies when shown, by code loaded the first time one is (`compute`, as a kind of event of the sky loads its `simulation`), given the recording's solid decor as boxes to keep out of (`interpretations/Obstacles.ts`: a lantern slides up a wall, a flock goes round a tower):
the sky lanterns (`interpretations/lanterns/`), the birds (`interpretations/birds/`), the drones (`interpretations/drones/`) and the decoy flares (`interpretations/flares/`). Not a fact of the sky: what somebody
claims the account saw. Its `phenomenon` names the column of Poher's matrix (RR0's version) one of them is an instance of (`SkyLantern`, `ConsumerDrone` for a quadcopter or a saucer "drufo", `MilitaryDrone` for a fixed-wing drone): the candidate it makes is assessed as that column, which the matrix then no longer lists among its other phenomena. A new kind names its column, or has one added to RR0's matrix (`reasons.json`). Its editor, when it has one, is a part of the Sky group named by the title of its `messages`, before the events of the sky. A script gets the page's three.js classes as `context.three` (`sky-events/ModuleThree.ts`): a copy
of its own would be a second three.js. The list is explicit, since the whole namespace would keep all of three.js in every
bundle (+120 kB measured); a class a module needs is a line to add there.

## Words

Whatever an implementation shows a reader takes its words from a `MessageCatalog` (`src/i18n/MessageCatalog.ts`): one module per
language under a `messages/` folder, loaded only in the reader's, its interface checked by `satisfies` in each language. A kind's
`messages` holds its title, what one with no title is called and its tooltip's texts; an `ObserverProvider`'s, its heading, hint and
settings; a set of parameters states keys of a catalog where it would state a label (`ParameterTexts.resolve` puts the words in);
an editor's part loads its own and draws nothing before (`ready`). A data source's `name` and `credit` are not words of the
interface: they are what it says of itself, kept as written (see `DataSource`). No word is written inline, in English or in several languages:
`test/i18n/MessagesGuard.test.ts` fails on one, and on an English module imported up front.
