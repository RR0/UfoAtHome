<img src="site/assets/logo.png" width="128" align="right" alt="UFO@home logo: a flying saucer with a play button">

# UFO@home

**UFO@home** lets a UFO observer record the shape, appearance and movement of what they saw, and replay it
against the real sky, weather and place of the observation, instead of relying only on a written or spoken account.

Its Web Components show or edit such a reconstruction in any web page, whatever the framework, if any:

```html
<script type="module" src="https://ufoathome.org/lib/rr0-sighting.mjs"></script>
<rr0-sighting src="https://ufoathome.org/demo-data/observer-socorro.json"></rr0-sighting>
```

[![npm](https://img.shields.io/npm/v/@rr0/ufoathome)](https://www.npmjs.com/package/@rr0/ufoathome)

**[Demos](https://ufoathome.org/demos/)** · **[Editor](https://ufoathome.org/edit/)** ·
**[Documentation](https://ufoathome.org/docs/)** · [Roadmap](https://ufoathome.org/roadmap/) ·
[FAQ](https://ufoathome.org/faq/) · [History](https://ufoathome.org/history/), from the 2003 Java applet to this rewrite

## What it reproduces

- **The phenomenon**: its shape, colours, halo, movement and sound, as the witness described them.
- **The sky** of that date, time and place: Sun, Moon, planets, stars, comets, satellites, re-entries, aurorae.
- **The weather**: volumetric clouds, rain, storm and wind, from the records of that day when there are some.
- **The place**: relief, roads, railways, water, buildings and vegetation, with what hides the phenomenon.
- **The witness's view**: on foot, in a vehicle or in flight, with the naked eye or through a camera and its optics.
- **Other readings** of the same sighting (an aircraft, a balloon, a planet, a re-entry…), to compare with the account.

## Installation

Either load a component from ufoathome.org as above, or install the package to bundle and host it yourself:

```bash
npm install @rr0/ufoathome
```

Then import the component you need. It registers its own tags, there is nothing else to call:

```js
import "@rr0/ufoathome/sighting"
```

| Import | Tags | Purpose | Entry size (gzipped) |
|---|---|---|---|
| `@rr0/ufoathome/sighting` | `<rr0-sighting>`, `<rr0-case>` | Play a sighting, or a whole case with its witnesses and readings | 830 kB |
| `@rr0/ufoathome/scene` | `<rr0-scene>` | The scene alone, without the information about the sighting | 750 kB |
| `@rr0/ufoathome/editor` | `<rr0-sighting-editor>`, `<rr0-case-editor>` | Reconstruct a sighting, assemble a case | 1.1 MB |
| `@rr0/ufoathome/interview` | `<rr0-interview>` | The transcript of a witness's interview, in step with the player | 35 kB |
| `@rr0/ufoathome/app` | `<rr0-ufoathome>` | The whole application, which loads its reader and its editor on demand | 42 kB |

Things to know:

- There is no root export: `import "@rr0/ufoathome"` fails, import one of the paths above.
- Components need a browser: with server-side rendering, import them on the client only (`await import(…)`).
- The scene needs WebGL. Other parts, star catalogues and models are fetched when a recording needs them.
- Depending on the recording, the page can query third-party services (map tiles, relief, weather…):
  see the [list of sources](https://ufoathome.org/docs/format/sources/).

## Usage

`src` is the address of a JSON file: a [sighting](https://ufoathome.org/docs/format/), or a
[case](https://ufoathome.org/docs/case/) that gathers several of them. The simplest way to create one is the
[editor](https://ufoathome.org/edit/): the file remains yours, no account is needed. If it is on another site than the
page, that site has to allow cross-origin requests.

```html
<rr0-sighting src="sighting.json" start-time="1:30" show-labels></rr0-sighting>
```

| Attribute of `<rr0-sighting>` | Effect |
|---|---|
| `src` | The sighting or the case to play |
| `start-time` | Where it opens, from its start: `125` (seconds), `1:30` or `PT1M30S` |
| `start-clock` | Where it opens, as a local time: `02:33:15` |
| `show-labels` | Shows the date, position, weather, etc. under the picture |
| `show-observer-map` | Opens the map of where the witness stood (`"false"` keeps it closed) |
| `hide-milestones` | Hides the named moments of the account |
| `compare-account` | Shows the witness's account beside the reading chosen |

Playback can be controlled by script:

```js
const sighting = document.querySelector("rr0-sighting")
const player = sighting.scene.ufoElement
player.play()
player.pause()
sighting.addEventListener("ended", () => console.log("Played to its end"))
```

The [documentation of the components](https://ufoathome.org/docs/format/components/) lists all their attributes, properties,
methods and events. You can also add your own weather source, sky phenomena, imagery or 3D models with
[modules](https://ufoathome.org/docs/modules/).

## Recent changes

- **0.263.0** lets an interview cite its `sources`, opened from a button beside its title, and in one column parts the case's list from the simulation or the transcript it opens.
- **0.262.0** animates people who walk and who sit down in a car, turns a lighthouse's beams, continues woods past the surveyed trees, and reconstructs the Rendlesham/Bentwaters events (1980) through their witnesses.
- **0.261.0** shows a witness getting in and out of a car and those seated in it, casts shadows from a near phenomenon's light, and reconstructs the Cash-Landrum encounter (1980).
- **0.260.0** adds editable surface materials for scenery and reconstructs the Trans-en-Provence buildings and terraces from the 1984 FR3 report.

- **0.259.3**: uses `@rr0/place` 0.6, which no longer stores what Google Maps returns.
- **0.259.2**: dependencies updated to versions without known vulnerabilities.
- **0.259.1**: each reading says what it shows, the next one of a carousel is prepared ahead, and scenes release the resources they no longer use.
- **0.259**: three.js 0.188.
- **0.258**: all the witnesses' readings are listed as soon as a case opens in the editor; crops drawn as plants;
  mountains around a witness on a plain; no more black picture on iPhone with very bright lights.
- **0.257**: `U` hides the controls; old maps and aerial photographs under the witness's map in the editor; smoother
  fullscreen pans; the inspection widens beyond the witness's field of view.

See [all changes](https://github.com/RR0/UfoAtHome/commits/master).

---

The rest of this README is for **contributors**: installing the sources, fetching the data, testing, debugging, releasing.

## Setup

Node ≥ 20 (Node 22 recommended, as pinned in [`netlify.toml`](netlify.toml)).

```bash
git clone https://github.com/RR0/UfoAtHome.git
cd UfoAtHome
npm install
npm test
```

Nothing else is needed to develop, test or build: every catalogue the browser uses is committed (see
[Data](#data)). No `.env` either: the only keys the project knows of are the ones a reader types into the
editor themselves (e.g. an Anthropic key to draft a recording from its description), which never leave their
browser.

## Layout

| Path | What |
|---|---|
| `src/engine/` | Framework-agnostic core: model (`Shape`, `Timeline`, `Sighting`), recording, playback, persistence, astronomy, atmosphere, weather, place, assessment. No DOM, no three.js. |
| `src/render/` | 2D canvas drawing: the texture of each phenomenon plane, editing handles, the observer map. |
| `src/render3d/` | The three.js scene (`SceneRenderer`) and its systems: sky, terrain, decor, bodies, clouds, optics, phenomena. |
| `src/component/` | The Web Components. `SceneElement` (`<rr0-scene>`) composes the playback layer `UfoElement`; `SightingElement` and `SightingEditorElement` compose a `SceneElement`. Vanilla custom elements, no framework. |
| `src/assets/` | The star catalogue tiers (generated) and sounds. The other catalogues are generated modules in `src/engine/astronomy/`. |
| `src/generated/` | Derived from the TypeScript by `npm run build:schema`; gitignored, never edited. |
| `public/demo-data/` | The published recordings (`observer-*.json`, `case-*.json`) and the examples the docs quote. |
| `public/models/`, `public/roads/`, `public/tle/`, `public/reentries/`, `public/fireballs/`, `public/light-pollution/`, `public/aircraft/` | Archived glTF models, road networks, orbital elements, re-entries, recorded fireballs, night-sky brightness tiles and a slice of air traffic, served next to the bundles (see [`public/models/README.md`](public/models/README.md)). |
| `site/` | The ufoathome.org generator (see [The site](#the-site)). |
| `scripts/` | One-off data builds, case maintenance, GPU checks and performance harnesses. |
| `test/` | Vitest suites mirroring `src/` (`engine`, `render`, `render3d`, `component`, `site`). |
| `checks/` | Pages that must run on a real GPU (see [Debugging](#debugging)). |
| `docs/` | Developer notes: [performance](docs/performance.md), past audits. |
| `doc/web/` | The 2003 Java applet's documentation, kept for history. |

## Data

Every data build is a **one-off** step: its output is committed, and neither `build`, `test` nor `prepublishOnly`
runs it. Re-run one only when its source or its script changes, and commit the result. Raw inputs go under
`scripts/data/`, which is gitignored (except `scripts/data/novae/`, kept so that catalogue stays reproducible).
Each script's header comment says what it takes, what it deliberately leaves out, and why.

| Command | Source | Input | Output |
|---|---|---|---|
| `npm run build:stars` | [HYG Database v4.1](https://github.com/astronexus/HYG-Database) | download `hyg/CURRENT/hygdata_v41.csv` to `scripts/data/` | `src/assets/stars-mag7.5*` |
| `npm run build:lunar-limb` | [LOLA LDEM_16](https://imbrium.mit.edu/DATA/LOLA_GDR/CYLINDRICAL/IMG/) (NASA, shape map of the Moon, 16 samples a degree) | download `LDEM_16.IMG` and `.LBL` to `scripts/data/lola/` | `src/assets/lunar-relief.bin.gz` |
| `npm run build:comets` | [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) (network) | cached in `scripts/data/horizons/` | `src/engine/astronomy/cometCatalog.ts` |
| `npm run build:novae` | AAVSO/Strope 2010 curves, SN 1987A | committed in `scripts/data/novae/` | `src/engine/astronomy/novaCatalog.ts` |
| `npm run build:satellites` | [CelesTrak SATCAT](https://celestrak.org/pub/satcat.csv) (network) | cached as `scripts/data/satcat.csv` | `src/engine/astronomy/satelliteCatalog.ts` |
| `npm run build:tle` | [Laurent Chabin's TLE archive](https://ufowaves.org/gp/my_tles/) | a local copy in `scripts/data/tle/<year>/`, plus `qs.mag` and Stellarium's `satellites.json` | `public/tle/` |
| `npm run build:playback` | Tracked demo recordings and their local road and rail surveys | none | Smaller playback annexes and their references under `public/demo-data/` (verify with `-- --check`) |
| `npm run build:roads` | OpenStreetMap via Overpass (network) | one query per recording, cached in `scripts/data/roads/` | `public/roads/` |
| `npm run build:reentries [cords.csv] [satcat.csv]` | [CORDS](https://aerospace.org/reentries) (The Aerospace Corporation) and the SATCAT's decay days (CC BY 4.0) | CORDS' CSV export, archived by hand (the site is behind Cloudflare) in `scripts/data/reentries/`, and `scripts/data/satcat.csv` | `public/reentries/` (an index, one file per year) |
| `npm run build:fireballs [traj_summary_all.txt]` | [Global Meteor Network](https://globalmeteornetwork.org/data/) trajectory summary (CC BY 4.0), the fireballs of absolute magnitude -3 or brighter | `scripts/data/gmn/traj_summary_all.txt` | `public/fireballs/` (an index, one file per month). FRIPON's detections are archived beside it but never published: its site asks to be contacted first |
| `npm run build:light-pollution <World_Atlas_2015.tif>` | [World Atlas of the artificial night sky brightness](https://doi.org/10.1126/sciadv.1600377) (Falchi et al. 2016, CC BY-NC 4.0: its use on a public site is still to be settled) | the 3 GB GeoTIFF, from [GFZ](https://doi.org/10.5880/GFZ.1.4.2016.001) | `public/light-pollution/` (small tiles and an index) |
| `npm run fetch:aircraft [--build] YYYY-MM-DD...` then `npm run build:aircraft` | [ADSB.lol open historical data](https://www.adsb.lol/docs/open-data/historical/) (ODbL), 3 to 4 GB a day | the release parts, fetched into `scripts/data/adsb/` (resumable) | `scripts/data/adsb/out/`, an archive indexed by day, hour and 1° tile, to host as static files |
| `npm run build:aircraft-demo <archive> <out> <day> <hour> <lat> <lng>` | the archive above | one UTC hour of one day, the tiles within 150 km of a place | `public/aircraft/`, which a demo reads beside the page without the archive being hosted |
| `npm run build:sky-reference` | Monte Carlo (a few minutes) | none | `test/engine/atmosphere/sky-reference.json` |
| `npm run build:schema` | the recording's TypeScript types | none | `src/generated/sightingSchema.json` (run automatically before `dev`, tests and builds) |

`build:novae`, `build:tle` and `build:aircraft` run on plain `node` (it strips the types), the others on `tsx`.
`build:tle` calls `unzip` and `build:roads` calls `curl`: on Windows, run those two from Git Bash or WSL.

The stand-in 3D models of the crafts of Socorro, Valensole, Chiles-Whitted, McMinnville, Braine-le-Comte,
Silly-le-Long and Trans-en-Provence are also built from the accounts, by scripts with no npm alias
(`scripts/build-<case>-craft.ts`), each saying in its header which of its details are assumed:

```bash
npx tsx scripts/build-socorro-craft.ts
```

The realistic people of the catalogue (and the beings of Valensole and Cussac, derived from them) are built in
Blender with MPFB from the MakeHuman system assets (CC0): see [`scripts/people/README.md`](scripts/people/README.md).
Like every model, their output is committed.

### Share cards

The picture a shared link to a recording shows is a real frame of the simulation, photographed by a script that needs
Chrome (so outside the sandbox, with Playwright) and is not part of the site build. A recording says which second it is
taken at with `summaryTime`; `--sheet` writes a few instants to choose from, and `--link` writes the `image` fields from
the photographs already taken. The header of [`scripts/share-cards/ShareCards.ts`](scripts/share-cards/ShareCards.ts) has
the command lines. A case needs no card: the edge function takes the picture of its first account.

### Case recordings

The recordings under `public/demo-data/` are also served by rr0.org's case pages, which embed them by a relative
address. Keep both copies identical with:

```bash
npm run sync:cases              # copy into ../rr0.org's case dossiers, reporting what changed
npm run sync:cases -- --check   # change nothing, fail if anything drifted
```

A case's readings name the account they read by the `id` of its event in the case (see the format page); after editing a
`case-*.json` by hand, `python3 site/skill/validate.py public/demo-data/case-x.json` says whether every reference still
names an event.

A recording keeps the weather record's answer rather than a link to it. To ask again:

```bash
npx tsx scripts/infer-case-weather.ts public/demo-data/observer-socorro.json --dry-run
npx tsx scripts/refresh-case-weather.ts   # every recording whose weather came from a record
```

Only `weatherTrack` and `weatherSource` are rewritten, spliced into the file's text so the diff shows nothing
else. Run `sync:cases` afterwards.

### Surface materials

The editor offers independent finishes for the parts of a built-in shape. For example, a terrace
can specify `"surfaces": { "wall": "stone", "ground": "dirt" }`. Omit a field to restore its default.

| Field | Applies to | Values |
| --- | --- | --- |
| `surfaces.wall` | Buildings, retaining walls, free-standing walls and bridge supports | `plaster`, `concrete`, `brick`, `rubble`, `stone` |
| `surfaces.ground` | Terraces | `grass`, `leafLitter`, `dirt`, `gravel`, `concrete`, `slabs` |
| `surfaces.ground` | Mounds | `dirt`, `gravel` |
| `surfaces.deck` | Bridge carriageways | `paved`, `gravel`, `dirt` |
| `surfaces.floor` | Occupied buildings | `concrete`, `slabs`, `wood` |

A terrace with no ground finish keeps the original colour-based placement of near grass.
An explicit finish takes precedence over colour. Grass uses both surface detail and the existing
nearby tufts where terrain imagery is available. Roads still use `surface`, roofs use `roof.material`,
and imported models retain their own materials.

## Adding a parameter to an element

The editor does not know the fields of the things it edits: each kind of element says what it lets an author set, and a generic form (`src/component/ParameterForm.ts`) draws it. A kind publishes a `ParameterSet` (`src/engine/interpretation/Parameters.ts`): per parameter, a `key` into the element's JSON (dotted: `plume.collarShare`), a `label` and `hint` as a `SaidText` (one string per language, English as the fallback), a `type` (`number` with required `min`, `max` and `step`, `choice`, `text`, `boolean`, `colour`), its `unit`, and optionally `effective`, the value in force when the element states none (a default, or what other values imply), which the empty field shows greyed. The form follows the project's field rules: it writes on `input`, puts the unit after the field, and holds a number to its bounds. See `LaunchParameters.ts`, `DecorParameterSets.ts`, `CloudParameterSets.ts` `BodyParameterSets.ts` and `DecorBaseParameterSets.ts` for whole kinds (a decor object's floors, windows, a bridge's railing; a catalogue model adds its own through `ModelParameters.parameters`, written under `modelParameters` and applied to the file's materials by `ModelParameters.bindings` — a figure's costume colour, a tree's foliage colour (`materials`, tinted on copies), an airliner's retracted landing gear (`nodes`, hidden) — since a model carries its own colours and the plain colour is for the built-in shapes only. `test/scripts/ModelParameters.test.ts` checks that every binding matches what the file holds; a cloud layer's coverage is stored from 0 to 1 and typed in percent through `scale`; a body's position, size and attitude at the playhead are edited as a flat view of that instant, which becomes a keyframe: `BodyKeyframes`), and `ParameterRegistry.publish` for an asset that brings its own. Adding a field to a kind is adding an entry to its description; adding a kind is a description and a part in the editor that shows it (see `LaunchEditor.ts`).

## Testing

```bash
npm test                                          # vitest, jsdom, test/**/*.test.ts
npm run test:watch
npx vitest run test/engine/Timeline.test.ts       # one file
npx vitest run -t "interpolates"                  # tests whose name matches
```

jsdom has no WebGL: `render3d` tests exercise three.js objects, shaders' inputs and pure logic, not pixels.
What only a real graphics card can tell is checked by the pages under `checks/` (see below). A test that passes
both with and without the change it guards protects nothing: check it fails first.

## Debugging

```bash
npm run dev
```

opens the **engine demo** (`index.html`, Vite on 5173, or `PORT` if set): an editor wired to the sources with hot
reload, a sample recording, and a synthetic cloud scenario with the volume/surface renderer switch. Pages under
`checks/` are served by the same server:

- `/checks/atmosphere.html`: the sky's GPU tables against the CPU reference and the Monte Carlo skies. Run it after
  any change to `AtmosphereProfile`, `SkyScattering` or `AtmosphereTables`, or from a terminal with
  `node scripts/checks/atmosphere-gpu.mjs`.

To debug a published recording in the real site rather than in the demo page:

```bash
npm run build:site
npm run site:serve      # dist-site on http://localhost:5181
```

and open `/play/?sighting=/demo-data/<file>.json` (or `/edit/?sighting=…`). `npm run site:watch` rebuilds the pages
when `site/` or `public/demo-data/` change.

Tips:

- WebGL screenshots of a browser tab are unreliable (the drawing buffer is cleared after compositing); read pixels
  with `gl.readPixels()` right after a frame instead.

### Performance

The harnesses under `scripts/perf/` drive a real Chromium through Playwright, which is **not** a dependency:
point `PLAYWRIGHT_MODULE` at an installation. They run headed, since a headless Chromium renders on the CPU and
measures nothing about the card.

| Script | Measures |
|---|---|
| `scripts/perf/playback.mjs <recordings…>` | fixed-ratio playback, startup, long stalls, program and marker costs (dev server) |
| `scripts/perf/profile-scene.mjs <recording> <out>` | a CPU profile of one scene playing (dev server) |
| `scripts/perf/demo-table.mjs [recordings…]` | fps, draws, CPU/GPU time per recording (built site) |
| `scripts/perf/gpu-breakdown.mjs <recordings…>` | GPU time of a still frame, one scene part switched off at a time |
| `scripts/perf/page-scroll.mjs <url> <label> <seconds>` | frame intervals and long tasks while scrolling a page |

Output goes to `perf-out/` (gitignored). Each script's header lists its variables. Measure before and after any
rendering change, on the same scene, size and pixel ratio. See [`docs/performance.md`](docs/performance.md) for the
render contract and past findings.

## Building

```bash
npm run build:all        # schema, engine demo, and the five embeds
npm run build:site       # the embeds, then ufoathome.org into dist-site/
```

| Bundle | Config | Output | Registers |
|---|---|---|---|
| `@rr0/ufoathome/sighting` | `vite.embed-sighting.config.ts` | `dist-embed-sighting/rr0-sighting.mjs` | `<rr0-sighting>`, `<rr0-case>` (+ `<rr0-scene>`) |
| `@rr0/ufoathome/scene` | `vite.embed-scene.config.ts` | `dist-embed-scene/rr0-scene.mjs` | `<rr0-scene>` |
| `@rr0/ufoathome/editor` | `vite.embed-sighting-editor.config.ts` | `dist-embed-sighting-editor/rr0-sighting-editor.mjs` | `<rr0-case-editor>`, `<rr0-sighting-editor>` (+ `<rr0-scene>`) |
| `@rr0/ufoathome/interview` | `vite.embed-interview.config.ts` | `dist-embed-interview/rr0-interview.mjs` | `<rr0-interview>` |
| `@rr0/ufoathome/app` | `vite.embed-ufoathome.config.ts` | `dist-embed-ufoathome/rr0-ufoathome.mjs` | `<rr0-ufoathome>` |

Each is self-contained (three.js and a star catalogue each, but for the interview) and self-registers on import. Heavy optional parts
(the body editor, the JSON editor) are dynamic imports: check they stay separate chunks.

### The site

[ufoathome.org](https://ufoathome.org) is generated by `site/build.ts` from `site/content/`, one module per page
holding **both** languages side by side (English at the root, French under `/fr/`), so a sentence and its
translation cannot drift apart. It is not a Vite build: pages load the embed bundles as they are, under stable
names under `/lib/`, because they hand out copy-pasteable `<script src>` lines. The one Vite-built piece is the
Player's JSON editor (`site/scripts/jsonEditor.ts`, CodeMirror, loaded lazily). `_redirects` and `_headers` are
generated into `dist-site/` too; do not add them to `netlify.toml`.

A change to the components' API or to the recording format is documented **there**, in `DocsComponentPage.ts`,
`DocsFormatPage.ts` and friends, in the same commit.

The pages are illustrated with screenshots of the real interface, one WebP per language (the interface shown is in the
reader's language) in `site/shots/`. `site/Shots.ts` says which heading each one follows and what its caption is, in the
four languages; the build floats them right and left in turn and fails if a heading or a file is missing.
`scripts/site-shots/shots.mjs` says how each is taken, and `node scripts/site-shots/capture.mjs [--lang fr] [name ...]`
takes them from a running `dist-site` (`SITE=http://localhost:3000`). The editor needs WebGL, so the capture runs in a
headed Chromium, hence outside the sandbox. Change the interface, retake the shots it appears in.

## Releasing

1. `npm test`, then `npm run build:site` and check the result with `npm run site:serve`.
2. `npm version <patch|minor> --no-git-tag-version`, commit the bump as `<version>`.
3. `git push`, then push the tag of the version (`git tag v<version> && git push origin v<version>`): the
   [`publish.yml`](.github/workflows/publish.yml) workflow builds and publishes the package on npm.
4. `npm run deploy:site`: the site is built locally and uploaded to ufoathome.org (Netlify's git
   builds are stopped, so a push alone deploys nothing). Needs `netlify login` or `NETLIFY_AUTH_TOKEN`.
5. If demo recordings changed, `npm run sync:cases` and deploy rr0.org.

## License

MIT. Third-party data and models keep their own licences: see [CREDITS.md](CREDITS.md) and
[ufoathome.org/docs/sources](https://ufoathome.org/docs/sources/).
