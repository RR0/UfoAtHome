# Playback performance

> The atmosphere research trials described below are historical. Their abandoned
> code has been retired; results and production measurements remain unchanged.
> See [the retained implementation and archive index](experiments/README.md) for
> the active features, removed tools and immutable source revision. Historical
> commands naming removed tools apply to that revision, not the current tree.

## Reproducing a CPU profile

Start `npm run dev`. With Playwright available, run:

```sh
node scripts/perf/profile-scene.mjs observer-valensole /tmp/valensole
```

`PLAYWRIGHT_MODULE` can point to an existing Playwright installation and `CHROME_PATH`
to an installed Chrome executable. `PROFILE_ORIGIN` defaults to `http://127.0.0.1:5173`.
The script opens one isolated scene at 1000 × 800, waits five seconds for resources,
requests playback, waits for the playhead to advance, warms up for six seconds, then
samples for at least eight seconds. Set `DPR=2` to exercise adaptive resolution on a
high-density display (default 1). It writes a
Chrome `.cpuprofile`, a JSON report and a screenshot. Import the profile into Chrome
DevTools Performance. The report includes errors and whether real terrain loaded;
compare the same scene, dimensions and terrain availability across revisions.

Check `states` and the recording times (ms) before interpreting a run. `frames` counts
browser animation callbacks. `rendersPerSecond` and `renderGapMs` use starts of
`renderOnce`, including offscreen exposure samples. They do not measure presented
frames. `ratios` counts these calls at each effective pixel ratio. Compare p95 and
gaps over 50 ms alongside throughput and image quality. The first and last partial
intervals are excluded from the gap distribution.

This measures the main thread in headless Chrome. It does not measure GPU time or
guarantee the same frame rate on a user's device. Cold shader compilation and loading
are separate measurements. Run profiles sequentially to avoid competing for the GPU.

## Carousel memory

Build the site with `npm run build:site`, then serve it with `npm run site:serve -- --host 127.0.0.1`.
Run the following command separately from tests and other benchmarks, with an existing
Playwright installation and a visible Chrome window.

```sh
LOOPS=3 node scripts/perf/carousel-memory.mjs > /tmp/carousel.jsonl
```

`PLAYWRIGHT_MODULE` and `CHROME_PATH` work as above. The default `PROFILE_ORIGIN` for this
check is `http://127.0.0.1:5181`. Leave the page in front and data saving off.
Each lap uses the home page selector in catalogue order in one tab, with the normal
preload. The script waits for actual playback and the loader to disappear, plays
`DWELL` milliseconds (450 by default), pauses and requests two garbage collections.
The viewport is 1280 × 910 at DPR 2, with the renderer held at 1.5.

Compare the rows with index 0 after each lap. The first is a cold start, before shared
resources such as sky catalogues, audio and shader variants have been used. Each row
reports the JS heap, backing storage, live WebGL handles, player and sighting counts.
The script fails on page errors, extra players or sightings still reachable after
collection, or a missing or repeated preload. Neither byte counter measures total
process or GPU memory. This is a transition stress test. It does not exercise every
frame of the longer recordings or measure normal pauses under automatic collection.

## September 2026 investigation (based on 0.57.9)

Valensole exposed three sources of redundant work:

- The astronomy cache limited time updates but used exact observer coordinates.
  Walking invalidated it on every frame, rebuilding the sky and shader materials.
  Geographic cache cells now span one tenth of a display pixel per angular axis;
  a cache miss computes the actual date and position, without rounding the recording.
  Terrain, scenery and weather motion still update every instant.
- Gait translated crops but not the terrain underneath them. Their terrain-relative
  cache consequently missed and refitted every plant, including bounding volumes.
  Both now share the horizontal translation. Crop fitting also inverts each mesh's
  matrix once instead of once per plant.
- Legacy surface cloud weather updates replaced geometry and materials despite only
  changing uniform values. Existing water and cirrus surfaces are now reused; zero
  coverage still removes them.

In the eight-second measurements, before the spatial astronomy cache fix the main
thread was occupied for nearly the entire sample, with 5.2–6.6 seconds attributed to
`getProgramInfoLog`. After it, two runs recorded 6.1–6.6 seconds idle and 82–109 ms in
that call. These are intermediate-to-final comparisons on the same local harness,
not a controlled production FPS benchmark. The final Valensole run loaded terrain
and reported no page errors.

Regression tests cover material identity across 60 weather updates, removal at zero
coverage, stable crop fitting across gait, refitting after a real move, and astronomy
refresh after a significant position change.

## Remaining measured work

### Aircraft / long exposure follow-up

Sky updates previously disposed the sky dome, ground disc and all star-tier materials.
The dome now retains its mesh and updates its colour buffer; the ground is rebuilt only
when its radius changes. Star tiers retain their Points objects and materials while
their positions, visibility and brightness are recomputed for each requested sky instant.
No exposure samples are removed by these changes.

Star conversion also shares one Astronomy Engine AstroTime and observer per catalogue
snapshot. A local warm microbenchmark of 20,000 conversions measured 6.08–6.31 ms
before and 5.11–5.24 ms after (three runs); numeric results were identical. Tests compare
480 positions across dates, latitudes and declinations using the original refracted
conversion, and check that star positions still move while materials retain identity.

The Chrome aircraft profile could not run: automatic approval reported an account usage
limit. These microbenchmark results do not establish a playback FPS improvement, and the
aircraft's visual trails and GPU cost still need browser verification.

### Multiple repaints

Compass hover previously called the general render path, restarting a long exposure even
when compass labels were disabled. Hover now does nothing if label visibility is unchanged.
For an exposure, captions are excluded from the film samples and drawn as a separate overlay
over the existing accumulated image. Hover preserves both the sample count and pending frame;
it does not restate astronomy or the aircraft/phenomenon trajectory. Regression tests cover
disabled/forced compass visibility, retained accumulation and exclusion from film samples.

The final run still called `renderOnce` three times per animation frame (855 calls for
285 frame callbacks). That was solved by the audit that followed (see
[performance-audit-2026-09.md](performance-audit-2026-09.md)): `render()` only marks the frame
dirty and it is drawn once per frame. Ground footprint sampling also remains around 1 ms per placement update in
this scene. Further cache work must invalidate for actual moving objects, changed
terrain and edited dimensions. Neither issue is solved by lowering cloud quality.

## Where a still frame's graphics time goes (2026-09-19, 0.63.5)

`scripts/perf/gpu-breakdown.mjs` loads a recording, draws one fixed instant repeatedly at a
pinned pixel ratio, and times the card per drawing with each part of the scene hidden in turn.
Headed Chrome, outside the sandbox, same requirements as the other harnesses. At 1100 × 620 CSS
pixels and a ratio of 2 (2.7 million pixels), medians of 40 drawings, noisy by ±3 ms:

| Recording | Whole frame | Cirrus deck | Volumetric decks | Halo mask |
|-----------|-------------|-------------|------------------|-----------|
| Valensole | 32–41 ms    | 11–13 ms    | 11 ms            | 3–9 ms    |
| Cussac    | 34 ms       | 14 ms       | 11.5 ms          | 9 ms      |
| clouds test | 27 ms     | –           | 25 ms            | –         |
| Socorro   | 6.5 ms      | –           | –                | –         |

The volumetric decks have since been redrawn (2026-12-14). Their march is drawn apart into a picture of half the pixels each way
(`CloudPicture` in `VolumetricClouds.ts`), which the deck's shell then lays over the scene; the picture is kept while nothing it shows
has changed. The density is a cloud's own (an extinction of 0.03 per metre, edges pushed in and out by a cellular noise at two sizes),
marched in long strides through clear air and short steps through cloud, to where the ray leaves the deck: the field is itself until
the gap between two clouds is seen under a pixel. Whole frame at 2200 × 1238, the march forced at every drawing
(`scripts/perf/gpu-breakdown.mjs` forgets the picture before each one), before → after:

| Recording        | Before | After |
|------------------|--------|-------|
| clouds test      | 194 ms | 38 ms |
| laser at Meudon  | 99 ms  | 44 ms |
| Valensole        | 69 ms  | 49 ms |

At three quarters of the pixels the clouds test takes 67 ms and at all of them 86 ms, for a picture that cannot be told from the
half one: a cloud's edge is wider than two pixels.

What was added to the decks after that (2026-12-15) was each measured, and none of it shows in the frame's time: 38 ms on the clouds
test, 44 ms on the laser at Meudon, 52 ms at Valensole, 23 ms on the kites, 24 ms on the gulls.

- Far clouds fade into the sky drawn behind them (their alpha, not a haze colour laid over them), and the field is no longer
  clipped at one: at a tenth of cover its clouds were slabs with flat tops.
- The field changes with the time (`setAge`, from the recording's start): its two readings slide against each other, and the bumps
  and billows rise through a cloud at its updraught (3 m/s), so a cloud watched for two minutes has changed.
- Clouds gather over kilometres (`GATHERING`) and wear an uneven veil (`VEIL_REACH`, `VEIL_DENSITY`). The veil first cost 9 ms: its
  samples now take three steps at once and no march towards the light.
- A deck of the middle levels (base above 2000 m, `thinness`) holds a third of a cumulus' water, with wide see-through edges; its
  steps are as much longer. A cumulus' water rises slowly from its veil's, then fast.
- The plane deck (cirrus, `CloudSystem`) follows the Earth (`deckReach`) where its slope was floored at 0.04, which smeared it upright
  in a band along the horizon. No cost: one square root for a division.

Measure with nothing else running: a full `vitest run` beside the measurement (some fifteen processes) made every figure six to
eight times too high, parts that had not changed included, which is how to tell it from a real regression.

Everything else (terrain, 91 decor groups, stars, the sky's glows, shadow maps) is within the
noise. The cost is the procedural cloud noise, evaluated per pixel of sky:

- The cirrus deck (CloudSystem) worked out the WATER field (two fbm and a 27-cell Worley) on
  every pixel and then mixed it away entirely, since an ice deck's shape is the fibre field alone.
  It is now skipped for a deck with no water. Pixel-identical on the deterministic scenes
  (Chiles/Whitted, halos test); whole-frame time down 15–20% where there is a cirrus deck.
- The halo (IceHaloEffect) evaluated the very same cirrus field again, as its mask
  (`cirrusCoverAt`, five fbm per pixel). The strongest cirrus deck now draws the display itself
  from the veil it has just worked out (`LayeredCloudSystem.hostHalo`, premultiplied blending);
  the effect's own sphere only draws for ice with no deck. Halos test 75 → 46 ms, Cussac −12 to
  18%. Not pixel-identical, by design: the stars and discs drawn between the two used to cover
  the display's light and now lie under it, as they lie behind the crystals. 48 pixels of 2.7
  million move by 3 to 5 levels of 255 on the halos test, the rest by at most 1.

Valensole is not deterministic from one load to the next (126 000 pixels of 2.7 million differ
between two runs of the same build), so it cannot be used for pixel comparisons.

## October 2026: cold load of a demo page (Lighthouse, 0.89.2)

A Lighthouse run of `/demos/sightings/` reported a Total Blocking Time of 2.4 s, 6 s of script
evaluation in `rr0-scene.mjs` and 20 long tasks. `scripts/perf/page-load.mjs` reproduces it on the
built site (CPU slowed 4x, 1350 × 940, nothing scrolled) and prints the long tasks, their sum, and
with `PROFILE=n` / `INCLUSIVE=n` where the time went:

```sh
node scripts/perf/page-load.mjs http://localhost:5182/demos/sightings/index_fr.html
NO_WORKER=1 node scripts/perf/page-load.mjs   # the same build, halo tracing back on the page thread
```

What the profile found, in order of weight (six scenes mounted, 4x throttle):

- **Ice-halo tracing, about a quarter of the main thread.** Nine hundred thousand rays per scene with
  ice in its sky, traced in 6 ms slices that never let the page go idle. It is arithmetic on typed
  arrays, so it now runs in a small pool of inline workers (`OffThreadHaloTracer`, `HaloTraceWorker`),
  loaded by a dynamic import only for a sky with ice, and the page copies the finished texture. The
  first frame still waits for the whole display (`awaitingFirstDisplay`); without `Worker`, or if
  one dies, `IceHaloEffect` traces on its own thread exactly as before. Inline (a blob), because a
  worker must come from the page's origin and rr0.org loads these components from ufoathome.org.
  Same build, long tasks over a 25 to 30 s window, in two runs each: 12.6 s and 9.5 s with the worker
  against 22.2 s and 20.1 s without it; Total Blocking Time 10.1 s and 7.6 s against 15.3 s and
  14.0 s; the main thread quiet after about 16.5 s, where it had not settled by the end of the window.
  (Four runs with the worker ranged from 7.6 to 10.1 s of blocking: compare on one machine only.)
- **Catalogue indexes fetched once per scene**: `/models/index.json` and `/roads/index.json` are now
  one request per page (an empty answer is forgotten, so an offline moment is not remembered).
- **Hashed chunks cached a year, immutable** (`_headers`), as the file's own comment already argued.

Reflection probes (`Reflections.refresh`, about 30 % of what remained): a capture is six renders of
the scene, about 14 ms natively, and a page of six scenes took 57 of them, 25 while the first frame is
held (the eye's adaptation iterates: photograph, measure, photograph) and the rest after. Captures
taken while a relief patch, the roads or a model was still on its way were stale by construction (the
hold wants a photograph taken after the last arrival), so the held frame no longer takes them: 57 → 40
captures, long tasks 9.5 s → 8.6 to 9.1 s. Cutting a capture into faces would not shorten the long
tasks (one capture is barely over 50 ms at 4x); the remaining ones are the adaptation's own passes.

Cloud noise: `buildClouds` was about 2.1 s of the profile, nearly all of it `createCloudNoise`
working out the same 64³ voxel noise (three octaves, eight corners each) once per scene. Its bytes
depend on constants only, so they are now worked out once per page and each scene keeps its own
`Data3DTexture` over them (same arithmetic, same bytes). Long tasks 8.6 to 9.1 s → 7.1 s, Total
Blocking Time 6.7 to 7.3 s → 5.1 s (two runs each, 4x throttle).

Milky Way and zodiacal light maps (`SkyGlowMaps`, night skies only): the same worker now walks them
(`TraceWorker` does both jobs; `OffThreadTracer` is the pool, `TracerPool` the part that knows whether
there is one). The worker's texels are bit-identical to the page's own walk (`TraceWorker.test.ts`),
and the walk, `radianceTowards` and `trace` no longer appear on the main thread's profile. Long tasks
5.6 to 7.0 s, Total Blocking Time 4.5 to 5.8 s over six passes (the first two, taken while the build
was still cooling the machine, were 7.9 and 8.3 s, 6.7 and 7.1 s: compare on one machine, quiet).
From the start of this audit, 4x throttle, same build: Total Blocking Time about 15 s → 5 s.

Still on the main thread: the reflection probes' remaining captures, the rest of the first frame's
renders, and the imagery tile decoding (`decodeTileInto`).

## October 2026: stars at the picture's own pixels

Stars came out as flat blocks with a stair at their rim (prod 0.91.0 too, and every version since the
eye's picture was drawn from a smaller render). Cause: the eye's picture (`EquidistantProjectionPass`)
is resampled from a render of the scene that carries about 0.42 pixel per output pixel at the centre
of a 70° field, so a star drawn into it is a point magnified two and a half times, and the eye's
response clips its top into a disc whose contour follows the magnified source pixels. A cubic filter
cannot invent what the render does not hold (Catmull-Rom rings black round every star; held between
its neighbours it is bilinear again).

So point sources (anything `PointSources.track`ed: stars, planets, satellites, re-entries) are no
longer drawn into that render. `PointLayerPass` draws them into a target of the picture's own size,
with `PointSources.outputMaterial` (the same light and disc, `r = f·θ` in the vertex shader, the
picture's pixel for the acuity maths), and the resampling adds that layer to the scene's light before
the eye's response. What hides a star is read from a small picture (half the source's size) of the
foreground drawn in black, then the cloud decks over it with their own alpha: a star shows through
what is left of that cover along its direction. Fields too wide for one source (the cube path) and
pinhole pictures are unchanged. Cost: lower than before (the stars leave the big render): Total
Blocking Time 3.0 to 3.5 s against 4.5 to 5.8 s, same page, same 4x throttle.

The ribbons the sky's moving lights leave (a meteor's streak, a comet's tail, a re-entering piece's
train) go the same way (`SkyRibbons`: one material, tracked like the points, an output twin with the
same vertex mapping), with four samples to an edge on the layer's target since a ribbon is a fraction
of a pixel wide: they were staircases of blocks two and a half pixels across.

Pitfall found on the way: the stand-in of each point source must carry the real placement of its sky
in its LOCAL matrix. Three works the world matrix out again from it when the layer's scene renders, so
a copied world matrix was overwritten by the identity: right for an observer on the ground under an
unscaled sky, every star at the origin for one at 1500 m under a sky scaled 33x (Chiles-Whitted).

## Guarding the picture itself: `npm run test:render`

The unit tests guard the mechanism (the anchors in three's shaders, the placement of the stand-ins,
what is taken into the layer and given back); none can see a picture, vitest having no WebGL, and the
stars were wrong twice with every unit test green. `scripts/perf/star-quality.mjs` renders three skies
on a real Chromium with a real card (the ground observer, the observer at 1500 m, the re-entry at
60 s) and fails when a sky has too few stars or a bright star is too wide:

```sh
node scripts/perf/star-quality.mjs http://localhost:5182   # npm run test:render, after serving dist-site
```

Run against production 0.92.0 it fails where it should (Chiles-Whitted 4 stars against 90, the
milkyway card 130 against 792). It is not in CI: the runners have no graphics card, and a software
renderer draws something else. It does not see the ribbons' stairs (only the stars are measured), nor
anything that is a matter of taste: it makes a regression visible, a person still looks at the sky.

## Checking continuous cloud cover

With the Vite development server running and the same Playwright and Chrome options as
`playback.mjs`, run

```sh
PROFILE_ORIGIN=http://127.0.0.1:5173 node scripts/perf/cloud-quality.mjs
```

At 8 seconds in Maffliers and Wilcox the low deck has full cover, with the Sun
near the horizon in one case and high in the other. The test reads the deck
directly from its half-float WebGL target between 2° and 10° above the horizon.
It checks for holes and measures the variation of luminance along each row.
The original march missed 55 of 68 central samples at Maffliers because it
kept retracing the same stretch of clear air.

With camera and light fixed, the test moves the cloud field by 150 m, then
ages it by two minutes without wind. Each must change the picture. One frame
of motion should change it very little, and rewinding must reproduce the
original picture. Check the final composite as well, including the posters
generated by `scripts/share-cards/ShareCards.ts`.

## Comparing changes in playback

From Vite, run the two trees sequentially, with the same Playwright and Chrome options as
`profile-scene.mjs`. For example, copy the baseline source tree (including generated files)
to `perf-out/before/src` before editing, then run

```sh
ROOTS=/perf-out/before/src,/src RUNS=3 DPR=2 RATIO=1.5 node scripts/perf/playback.mjs observer-socorro observer-silly-le-long > perf-out/playback.jsonl
```

The order reverses on every other run. Keep the machine otherwise idle. Use `SECONDS_PLAYED`
(default 15) shorter than each recording. Each row covers a fresh page in the same browser.
Shader caches can be shared. Compare cold launches separately. `firstMs` runs from just before
loading the recording to the start of the first playing draw with a positive playhead. It
excludes importing the application. `fps`, `p95`, `max` and `over50` use intervals between starts
of renderOnce calls during playback. These are submissions, not a count of physical screen
refreshes. Check terrain, errors, ratio, and a visual sample before comparing. Compare
`markerMs / markerFrames` only with markers shown. `compiles` gives playhead and wall time
in ms per preparation, including asynchronous waits. `stalls` singles out getProgramInfoLog
calls longer than 5 ms, which can include driver waits.

With `WAIT_READY=1`, set `START_MS` to seek before playing a particular
passage. `readyMs` is measured before the seek, while `firstMs` includes the
seek. Check `surveys` for the network files actually requested and HTTP
status, including fallback to a full survey. The final patch counts are
`ways`, `lines` and `decor`.

## Diagnostics in the reader

In About, select Measure playback, play the passage, then open About again and select Stop
and download diagnostics. The JSON is saved locally. No report is sent. The last 3,600 drawn
playback ticks are kept in chronological order, with recording time, interval, drawing buffer
size, effective pixel ratio, shader program count and terrain availability. The first interval
after a pause is null. A new observer or a disconnected player ends the measurement.
A paused player produces no samples. Unlike the lab harness, the reader measures completed
player ticks and leaves adaptive resolution in charge.

## Terrain transitions and long pans

Use `observer-silly-le-long` for repeated square changes, `observer-socorro` for a drive
covered by one square and `sky-test-laser-meudon` for a pan followed by a short walk.
Use `SECONDS_PLAYED=89` for the latter to include the movement starting at 40 seconds.
`firstTimeMs` is the playhead at the first measured draw. `preparations` and `changes`
list playhead times when a new pending terrain or a replacement mesh was first seen
at a draw. A cancelled preparation may never be used. `intervals` groups draw gaps by
the final draw's playhead in five-second windows. The first and last may be partial.
Check the slowest gap and the count above 50 ms alongside the average. Keep the same
display and drawing buffer resolution when assessing progress towards 60 FPS.

## Graphics load and readbacks

The harness accepts `SCENE_WIDTH` and `SCENE_HEIGHT` in CSS pixels. The output includes
the actual WebGL drawing buffer dimensions in `buffer`. Compare identical dimensions.
For example, with Vite running, repeat a large-window comparison in alternating order.

```sh
SCENE_WIDTH=1512 SCENE_HEIGHT=900 DPR=2 RATIO=2 RUNS=2 ROOTS=/perf-out/before/src,/src \
  node scripts/perf/playback.mjs sky-test-laser-meudon observer-silly-le-long
```

`readbacks` lists calls to WebGL `getBufferSubData` taking longer than 5 ms, with the
playhead and wall duration in milliseconds. Even asynchronous readings can block here
when the GPU is busy. Compare them with the five-second windows in `intervals`. A
shorter queue can improve latency even when the average number of submissions changes
little. Count submissions separately from physical display refreshes.

### Cloud depth over distant scenery

Cloud compositing now tests the first cloud sample's physical depth, including when the
observer is below the deck, rather than the 700 m display shell. Surface decks also test
at their physical height. AerialFog remains unchanged. With Vite running,
`node scripts/perf/cloud-depth.mjs` verifies in WebGL that a facade beyond the display
shell but before the cloud remains intact, and that a facade behind the cloud is covered,
for both surface and volume rendering. It uses the same Playwright and Chrome environment
variables as the playback profiler.

Maffliers, 1000 × 800, DPR 1, Apple M3 Pro, real terrain loaded: the existing playback
profiler measured 52.18 render calls/s before, and 47.83 then 51.93 after; p95 gaps were
33.7 ms before and 36.6 then 33.3 ms after. Gaps over 50 ms were 0, 6, 0 respectively.
The repeated result is comparable; the initial slower run shows the measurement noise.
These are render-call intervals, not presented frames or GPU timings. Startup was not
separately timed; all measured runs loaded without page errors.

The WebGL depth regression also includes the Sun at its display distance, with no
arriving light. Before fixing its material it replaced the sky with black and wrote
depth in front of the physical clouds. EclipsedSun now adds light without writing
depth; the eclipse cut still removes the covered part. Both cloud modes must preserve
exactly the same sky pixel with and without a fully extinguished solar disc.

The solar-material follow-up on the same Maffliers profiler, viewport, DPR and GPU
measured 50.81 render calls/s before and 54.13 after, p95 gaps 33.6/32.8 ms,
maximum gaps 50.8/49.7 ms and 1/0 gaps over 50 ms. Terrain loaded and no page errors
were reported in either run. No slowdown was observed; startup and GPU time were
not separately measured.

### Railway cuttings and the ground they cross

Railway formations keep their smooth profile. Terrain triangles are clipped against
actual ballast and earth faces, with interpolated imagery, colour and normals. The
source lattice stays intact: lowering its coarse vertices had lowered a neighbouring
path and sunk the eye by 2.59 m in Maffliers, making the intact ground hide the woods.
A first texture mask restored that height but left grass and holes at its texel edges.
Exact triangle boundaries remove those seams; the continuous earth face replaces
overlapping apron and bank strips. Unaffected triangles retain their original indices.

Ground sampling and moving-patch joins use the retained source lattice. Covered
sections preserve the terrain above an overbridge. Geometry is rebuilt on railway
updates, never per frame, and the previous generated geometry is disposed. Regression
tests cover exact rim boundaries, imagery coordinates, the neighbouring witness path,
unchanged source vertices, repeated updates, removal, moving-patch joins, overbridges,
and avoiding fragmentation when bounding boxes overlap without a real intersection.
At t=2 s in Maffliers the eye remains at the deployed version's y=1.385883 m; the
northward terrain samples at 20, 50, 100, 200, 300 and 500 m match it. WebGL checks
include the reported south and west end-of-recording views, and Silly-le-Long's railway
under a road, without page or shader errors.

The same 1000 × 800 / DPR 1 Maffliers profiler on the M3 Pro loaded a 66,049-vertex
source lattice in both versions. Final geometry has 144,692 triangles versus 131,072
originally (+10.4%), without changing source resolution or imagery. An early unindexed
implementation was discarded: it unnecessarily copied the whole patch's vertices.
The final indexed rebuild measured about 268 ms including a render, once per update.

A fresh reference run measured 30.59 render calls/s, p95 64.2 ms, maximum 223.4 ms,
35 gaps over 50 ms and 1066 ms startup; the corrected run measured 52.55 calls/s,
p95 33.0 ms, maximum 51.7 ms, one gap over 50 ms and 1264 ms startup. Earlier valid
reference runs ranged up to 50.81 calls/s: timings are noisy, so this is not evidence
of a speed gain. No playback slowdown was observed, but startup adds roughly 0.2 s
in this comparison. One reference attempt lost its WebGL context (white image and
no GPU identity) and was excluded. These are render-call intervals, not presented
frames or GPU timings; continuous driving patch-update stalls were not benchmarked.

The follow-up fixes the railway profile as well: surveyed rail altitudes take precedence
over the bare-earth DEM; a screened graph Laplacian smooths connected sections over
150 m (225 m for high-speed lines), with common node heights and terminal anchors.
The DEM-only median had pinned arbitrary map section ends to ground ripples, leaving
visible changes in grade. Tests cover smooth grades, invariance under map splitting,
and a level surveyed track over a rippled DEM. Earth banks now extend to the relief
at a 1:1.5 slope instead of stopping at a fixed two metres.

A high patch of DEM was also incorrectly treated as an overbridge solely because it
exceeded the rail altitude by 3 m. Cover now additionally requires a crossing road
from the survey; a parallel path cannot protect a crown of grass over the rails.
Road arrival refreshes the railway cover once, including prepared moving patches.
The Maffliers view at t=4 s / 204 degrees and the 293-degree view at x3.5 were
checked, along with Silly-le-Long's real road crossing.

On the same Maffliers / M3 Pro profiler this follow-up measured 53.36 render calls/s,
p95 32.9 ms, maximum 48.0 ms, no gaps over 50 ms, and 1498 ms startup (first loaded
terrain and railway). The original source still has 66,049 vertices; final terrain
has 143,113 triangles. No playback slowdown was observed against the preceding
52.55-call/s run, but startup is about 0.23 s longer and about 0.43 s above the
fresh original-reference run. No page errors were reported. Continuous driving
patch-update stalls and presented frames remain unmeasured.

An independent altitude check on 2026-12-17 used the IGN RGE ALTI point service,
not the scene's archived relief. Near the witness, the railway axis at
49.078787751 / 2.327285914 returns 119.35 m; points 20 m normal to the axis return
125.27 m and 125.34 m. The archived relief interpolates 122.32 m at the same axis.
Its 257-square source spans 4400 m (17.1875 m postings) and was sampled through
a tent filter: resampling it into a smaller scene does not restore a narrow cutting.
The rail survey interpolates 118.92 m here; the current scene's nearby formation is
approximately 119.22 m and rail heads approximately 119.96 m after ballast and rail
height. These products and survey dates differ, so this is not a centimetre-level
validation; it does support a real cutting of several metres. The angular, repeated
bank crests are procedural joins to the smoothed archive, not independently surveyed
hill shapes. Raising the tracks just to conceal those joins would contradict this
check. Source: https://data.geopf.fr/altimetrie/1.0/calcul/alti/rest/elevation.json
(resource ign_rge_alti_wld); see the IGN altimetry API documentation.

### Rounded railway banks

The bank follow-up keeps the railway coordinates unchanged. Longitudinal ground
samples are averaged with a 14 m Gaussian over +/-30 m to avoid copying the coarse
DEM's teeth into the bank crest. A multi-band eased section rounds the foot and
shoulder, and an 8 m feather joins the shoulder to the original ground. The upper
bank uses the existing terrain material, imagery coordinates, vertex colours and
alpha. It shares vertices within each surface for smooth normals. Covered road
sections leave gaps in the bank surfaces as well as preserving the original relief.
The clipped terrain uses those same actual surfaces, so grass cannot cut back into
the ballast. No rail profile or source elevation resolution is changed.

At t=4 s in Maffliers, all 43,428 rail-head coordinates have identical SHA-256
hashes before/after (59ed80933daceebdb907cd09b1f71fac8544d22e23729fb7d51505ade5d7460e).
The rounded grassy shoulder changes sampled ground at the witness by -0.038 m;
this is a local surface adjustment, not the former multi-metre sinking regression.
Tests cover that the land's ripples do not move the rails, reduced crest variation,
retaining imagery/alpha, material ownership and preserving a real road crossing.

Sequential Maffliers runs at 1000 x 800 / DPR 1 / Apple M3 Pro measured 38.63
render calls/s before and 52.35 then 52.23 after, with p95 gaps 56.3 / 33.8 /
32.9 ms, maxima 74.2 / 50.8 / 47.6 ms and 18 / 2 / 0 gaps over 50 ms. The
previous pre-rounding run reached 53.36 calls/s, so these results support no observed
playback slowdown, not a speed gain. Startup increased from 1726 to 2472 /
2440 ms: a repeatable extra ~0.7 s to construct the wider multi-band earthworks
and clip the terrain. Terrain triangles increase from 143,113 to 179,442, while
the 66,049-vertex source and imagery remain identical. No page errors were seen.
These are render-call intervals; presented frames and continuous driving update
stalls are not measured.

### Moving railway cuttings and timeline seeks

Silly-le-Long's playback diagnostic for 0.247.3 contained five recurring
702–724 ms gaps throughout the drive. A CPU profile identified synchronous
`RailwayCuttings.apply` work during replacement-patch preparation. Its bridge test
scanned every centreline sample for every shoulder triangle, including samples
which were not covered. Clipping also allocated polygons for source triangles
whose bounds did not meet any cutting.

Covered samples are filtered once per formation, and source triangles outside
all cutting bounds keep their original indices without allocating clipping
vertices. The remaining work is a generator, budgeted in 8 ms slices when
preparing railway cuttings. It retains the old geometry and height lookup until
completion. Normal terrain prediction and unpredicted timeline jumps both use
this preparation. A jump cancels obsolete work; only a complete network is
installed, at the terrain's latest position. Its sampling uses the original
lattice so an earlier cutting cannot accumulate into the next railway profile.

Sequential local Chrome/ANGLE Metal runs on Apple M3 Pro, with a 977 x 550 CSS
scene, DPR and held pixel ratio 2 (1954 x 1100 buffer), measured the first 22 s
of Silly-le-Long. Two baseline runs had maximum render-call gaps of 691 / 722 ms;
two final runs had 110 / 138 ms. Rates were 47.58 / 46.04 versus 51.93 / 51.49
render calls/s, with p95 gaps 27.6 / 30.0 versus 29.4 / 31.6 ms. First playback
renders arrived after 2394 / 2377 ms before and 1702 / 1483 ms after; these measure
the first render, not full network settling. These are CPU
submission intervals, not a guarantee of 60 presented frames/s. The remaining
roughly 100 ms spikes need further work; this change removes the half-second
periodic clipping freezes without lowering resolution or disabling effects.

Five paused timeline jumps to 20, 60, 10, 150 and 4 s were also measured at the
same dimensions and full ratio. Maximum main-thread/frame gaps fell from
2293 / 1874 / 1356 / 902 / 1357 ms to 82 / 85 / 113 / 59 / 91 ms. The first
new-time render came after 32–80 ms; complete terrain/network settling still took
0.83–3.63 s, versus 1.53–5.33 s before (including a 16-frame quiet period in
both). This checks seeking itself, not the separate scene built for the hover
thumbnail. All measured scenes had loaded terrain and no page errors.

Regression tests compare synchronous/sliced triangle indices, imagery attributes
and sampled ground heights, cancellation before installation, retaining the old
track during preparation, and placement after the observer moves during a build.

At t=4 s, SHA-256 comparisons of all railway geometry attributes and indices,
the entire clipped terrain geometry, observer coordinates and terrain/railway
positions match exactly before/after in both Silly-le-Long and Maffliers. The
full-resolution renders were inspected as well.

Two 8 s Maffliers checks, waiting for the complete first scene before starting,
measured 47.84 / 47.86 calls/s before and 47.33 / 48.10 after, p95 gaps 35.9 /
36.0 versus 35.6 / 35.3 ms, and maxima 54.8 / 55.0 versus 57.8 / 55.0 ms.
Complete initial readiness improved from 2600 / 2561 to 1907 / 1924 ms. This
supports no observed playback regression in this stationary-observer case.
`WAIT_READY=1` enables that initial readiness gate in `scripts/perf/playback.mjs`;
without it the script also captures startup during immediate playback.

### Railways beyond the supporting terrain

Maffliers at 15 s, heading 54.1°, pitch 0.8° and a 5.1° field reproduces an
apparently suspended railway. Its rail heads are 2.64–3.03 km from the eye,
with local eastings beyond 2210 m, outside the detailed patch's 2200 m east
edge. A survey returns whole ways, and selecting a way which enters a patch
does not clip its other end. The relief had already faded out while the
railway remained opaque above the flat fallback ground.

`TerrainCoverage` gives railway surfaces, masts, wires and both directional and
point-light shadows the supporting terrain's footprint and fade. A stationary
patch uses its local square and linear 700/900 fade; a rolling one uses world
coordinates and the same reduced reach/smooth fade as `RollingTerrain`.
A coverage mask is evaluated only within the faded rim, retaining opaque depth
ordering. Grassy rims retain their existing shared terrain material and vertex
alpha. Pointer hits outside the visible footprint are rejected too. All rail
coordinates, grades and bank geometry remain unchanged; the 342 sampled rail-head
points and eye/patch positions in the reproduced view compare exactly.

Sequential full-resolution checks used the same recordings, 977 x 550 CSS scene,
DPR/held ratio 2, Apple M3 Pro / ANGLE Metal, and 12 s of playback after initial
readiness. Final warm Silly pairs measured 40.49 / 40.31 render calls/s before,
39.73 / 40.06 after; p95 gaps 39.2 / 39.4 versus 40.2 / 40.8 ms; maxima
161 / 194 versus 192 / 192 ms. Readiness was 2153 / 2195 versus 2145 / 2171 ms.
An initial cold comparison was noisy (8641 ms readiness before); it was repeated.
The final Maffliers pair measured 45.06 versus 44.67 calls/s, p95 38.7 versus
41.0 ms, maximum 272 versus 156 ms, readiness 3492 versus 2622 ms.

The final comparisons loaded identical numbers of objects with geometry and
vertices: 2687 / 6,767,939 in Maffliers, 1132 / 2,725,919 in Silly. No shader or
page errors occurred. The results show no material playback regression at equal
resolution, not 60 presented FPS; they measure render submission intervals.

## Road and railway data for playback

Each time the editor saves a recording, including in a case ZIP, it recomputes
the selection for frozen roads and railways from the full surveys and the current
observer track. If the track leaves the surveyed area, the editor first refreshes
the affected network. The editor discards old playback references on input.
A recording can therefore gain or lose visible ways on the next save.

```json
{
  "snapshots": {
    "roads": {
      "src": "demo.roads.json",
      "playbackSrc": "demo.playback.roads.json"
    }
  }
}
```

The default ZIP includes the full survey at `src` and a version 2 annex at `playbackSrc`
only when the selection is smaller. Each recording can have its own selection
even when several share a survey. Extract the archive and serve the files together
to download just the selection during normal playback. The ZIP itself carries
both versions, as does a single JSON with inline data URLs. Live groups have no
frozen annex. Other frozen groups use only `src`.

Check **Reduce export size** in the recording's File panel or in the case
save dialog with recordings included, then select **Save**. The checkbox
defaults to off and applies to one download. The downloaded `.playback.zip` or
`.playback.json` uses `src` directly for each selected network. It omits
the separate full survey, including for inline data. If a selection saves
no bytes, the single original survey remains. Other data needed for playback
stays in place. Frozen case recordings always use this smaller form, even
when other recordings in the same case keep both surveys. If all recordings
are frozen the option is checked automatically. Choosing a smaller copy for
editable recordings leaves unsaved changes marked in the editor.

A reduced survey records a `partialView` signature of the observer track and
observation date. Opening it needs no new survey. After a change of route or
framing, the editor requests the networks again, even within the same patch.
Saving an editable recording with the option cleared also requests any missing
full surveys. This requires access to the providers or a populated cache.
If a survey fails, the editor keeps the previous data and reports the failure
so the author can retry. Earlier lightweight ZIPs can be identified by their
`.playback.roads.json` or `.playback.railways.json` file names. Older inline
copies without a signature are indistinguishable from complete surveys.

The demos in `public/demo-data` already include the playback references and
annexes. After changing a demo or its network surveys, run `npm run build:playback`
and commit the recording and the files it names. The command processes tracked
recordings, including individual readings in case directories. Run
`npm run build:playback -- --check` to verify the references and bytes without
writing. The site build repeats the selection in `dist-site/demo-data`.
Identical selections in the same directory share a file named by its content hash.

`PlaybackNetwork` uses the whole observer track, including turns between keyframes.
It retains a margin for near objects, connected railway profiles, shared altitude
references and road crossings. A missing heading or a view near the poles can keep
all bearings. The renderer still checks the relief and walls. Turning away from the
recorded view or expanding the frame beyond the supported field loads the original
surveys once for the scene. The full survey also serves as a fallback if a playback
annex cannot be read.

To check the transfer in a browser, serve the built site and compare the network
requests on a fresh play, during inspection and in the editor. Count the requested
files per recording, since several recordings can share a survey. The sum of files
on the server includes both versions.

## Separating the first frame from terrain preparation

With `WAIT_READY=1`, `scripts/perf/playback.mjs` reports `drawnMs` when polling
first sees a drawn frame. `readyMs` additionally waits for the scene to settle
and the railway preparation to finish. `firstMs` is the first render call during
playback. All three are relative to the start of the scene measurement, after
module import. They measure browser work up to these checkpoints, not physical
screen presentation.

On `sky-test-halos` (Royan), five alternating pairs around f1afb607 gave
44 ms difference in median readiness, versus 111 ms in the initial comparison.
Placing the celestial bodies cost 0.7 ms in both versions. The first frame
already included the full 900,000-ray ice display. The harness then spent
roughly another 1.2 s waiting for a replacement railway mesh. A CPU profile
attributed about 630 ms to recursive clipping, spread over many frames.
The exact earlier difference cannot be isolated from those runs.

The cutting tree now links directly to the next subtree after a miss. Only
pieces from actual cuts need to resume separately, in the original order.
The cloud fields also reuse interpolated endpoints along a voxel row and
visit only the support of each periodic detail centre. The recording includes
a zero-cover volume. Its textures still get prepared up front, so making a
cloud visible later cannot move first-time texture generation into playback.

Three alternating six-second runs per version on Chrome / Apple M3 Pro,
1000 × 800 viewport, DPR and pixel ratio 1, 750 × 563 drawing buffer, terrain
loaded. The table gives medians against f1afb607 for `sky-test-halos`.

| Measurement | Before | After |
|---|---:|---:|
| First drawn frame observed | 1828 ms | 1587 ms |
| Ready including railway | 3008 ms | 1590 ms |
| First playback render | 3232 ms | 1609 ms |
| Render calls per second | 60.03 | 60.15 |
| p95 interval | 20.1 ms | 20.0 ms |

Neither version had a playback gap over 50 ms on this scene. The cloud texture
bytes match the original generators. At 4 s the ice map, terrain attributes and
indices, and railway geometry buffers matched across versions on Royan,
`observer-silly-le-long` and `sky-test-clouds`. The Royan screenshots differed
by 0.0067% normalized RMS over the viewport. Other devices, live survey
requests and longer playback may have different timings.

Five six-second pairs on the controls showed more variation. Silly-le-Long
went from 3217 to 2129 ms ready and 25.95 to 37.73 render calls/s. Total gaps
over 50 ms rose from 81 to 87, including one run with 49 such gaps. The cloud
scene stayed at 60.08 calls/s with 0 then 2 gaps over 50 ms. Median readiness
there went from 731 to 991 ms. Each version had a shader preparation lasting
over a second in this series. A separate five-pair startup profile on the
cloud scene measured median cloud construction at 114.4 vs 31.2 ms, but
shader waits of about a second recurred in both versions. End-to-end startup
on that control remains variable.

## Silly-le-Long and long frames during railway preparation

In a 16 s Chrome trace, the next terrain patch started building about every
four seconds. The first step in laying its railway computed the whole connected
height profile in one call (91–93 ms on three consecutive patches). A single
long formation could then take 37–44 ms, and copying the terrain attributes
at the start of clipping took another 25–29 ms on some frames.

The network solve now reuses its work arrays and yields between batches of
iterations. The 30 m median, junctions, target elevations, grade limits,
double precision, reduction order and convergence tests are unchanged.
Construction can pause within a long line and while copying attributes.
Map projection is separable along rows and columns. A ground-only shader
check that finds all program variants ready lets that frame draw immediately.
The playback harness preserves this synchronous result.

Sequential comparisons against c5efe2fa in Chrome on Apple M3 Pro, with
`WAIT_READY=1 DPR=1 RATIO=1 SCENE_HEIGHT=800 SECONDS_PLAYED=16` and
`observer-silly-le-long`. Each version drew at 1000 × 563 with terrain
loaded and four patch changes per run. Medians over three alternating
pairs, except for the total gap count and the worst gap across all runs.

| Measurement | Before | After |
|---|---:|---:|
| First drawn frame observed | 1796 ms | 1873 ms |
| Fully ready | 2122 ms | 1874 ms |
| First playback render | 2186 ms | 1958 ms |
| Render calls per second | 48.4 | 48.3 |
| p95 interval | 31.7 ms | 31.7 ms |
| Largest interval per run, median | 117.6 ms | 71.1 ms |
| Worst interval overall | 182.7 ms | 94.6 ms |
| Total gaps above 50 ms | 61 | 13 |

Individual gap counts went from 15 to 0, 34 to 10 and 12 to 3. Under load a
replacement can still miss its preparation window. Shader linking and GPU
readback stalls also varied. These are intervals between submissions on
the main thread. They do not measure display scanout or guarantee 60 fps.

At 4 and 12 s after seeking, terrain and railway attributes and indices
matched byte for byte. Screenshot normalized RMS differences were 0.054%
and 0.085% over the viewport. Two 5 s control pairs on Maffliers and
Royan's ice display stayed near 60 calls/s with no gaps above 50 ms.
Five additional Royan startup pairs gave 1074 vs 1079 ms median readiness.

Two further 32 s pairs, in opposite orders, included 4b66a343's projection
changes on both sides. Each completed seven patch changes. The runs had
22 and 39 gaps above 50 ms before, 1 and 6 after. The worst gap was 199 ms
before and 113 ms after. Mean render rates over the two runs were 45.1
and 45.5 calls/s. The direction varied between pairs (49.7 to 46.9 and
40.6 to 44.1). Mean readiness was 2134 vs 2206 ms. At 28 s the same
geometry checks passed and screenshot normalized RMS difference was 0.154%.
These clips cover the opening portion of the drive on one GPU.

## Silly-le-Long with detached railway construction

The recording already loads a playback road survey. Chrome requested
`playback.fb5a509fca68e4b89014.json` (397 of 676 ways) in both versions.
The railway survey keeps all seven lines because the altitude reference
uses the surveyed heights. The first patch drew three lines and the patch at 5 s drew five.
The scene contained 394 decor objects. Exploration can still switch to full surveys.

A 13 s profile showed repeated material program lookups when passes without
lights changed Three's scene lighting state. Those passes now have a separate
identity for the renderer cache while sharing the same live scene. Static
mesh raycasts now use the triangle tree from 96 triangles, covering the
433-triangle cabin part that was tested repeatedly. Gait checks the actual
times and coordinates before reusing a walk or the result that there is none.

On a rolling patch, a worker now runs the same railway profile, mesh and
clipping code on a copy of the joined grid. It sends back the geometry buffers
and the double precision formation surfaces. The page retains the original
ground for height queries, restoration and subsequent joins. On a seek the
pending worker stops. Where workers are unavailable the existing incremental
construction runs on the page. The embedded worker loads only on demand
(49 kB compressed in the standalone scene build).

Two sequential 32 s pairs in opposite orders against ccc0835d on Apple
M3 Pro, Chrome ANGLE Metal. Settings were `DPR=1 RATIO=1 SCENE_HEIGHT=800
WAIT_READY=1 SECONDS_PLAYED=32`, 1000 × 563 drawing buffer. Each run
crossed seven patch boundaries. Results in paired order.

| Measurement | Before | After |
|---|---:|---:|
| First drawn frame observed (ms) | 1458 / 1558 | 1510 / 1692 |
| Fully ready (ms) | 1821 / 1926 | 1853 / 2048 |
| First playback render (ms) | 1884 / 2143 | 2061 / 2117 |
| Render calls per second | 53.6 / 47.9 | 59.2 / 58.7 |
| p95 interval (ms) | 28.0 / 33.0 | 21.8 / 22.3 |
| Longest interval (ms) | 44 / 123 | 40 / 57 |
| Intervals over 50 ms | 0 / 28 | 0 / 1 |

The second baseline had a burst of GPU readback waits around 23–29 s.
This varies between runs. Its full change in long frames cannot be attributed
to the worker. A separate 64–80 s replay through the bridge measured 58.7
then 59.7 calls/s. Both had one interval over 50 ms at the start after seeking.
At 31.9 and 79.9 s, all terrain, road and railway attributes and indices
matched byte for byte, as did the ice texture. Normalized screenshot RMS
differences over the viewport were 0.113% and 0.189% at 31.9 s and 0.042%
at 79.9 s. These comparisons allow for timing differences in the live scene.

One continuous run of the compiled standalone scene submitted 12,063
playing frames over the declared 204 seconds (about 59.1/s). The playhead
advances 202.5 s in that time. The 20 s progress samples counted 24 terrain
changes, with worker results at the sampled handoffs, and 16 intervals over
50 ms. One occurred between 59.6 and 79.4 s on the playhead and 15 between
79.4 and 99.3 s. The original harness waited for a timestamp beyond the last
playing frame, so only those progress samples survived for this run. The
harness now accepts a natural end and reports the last submitted timestamp.

A second run of the compiled scene from 58 to 102 s yielded 59.7 calls/s,
21.5 ms p95, 24.2 ms p99. Its two gaps above 50 ms were 82 ms on resuming
after seeking and 58 ms at 96.924 s. A ground program check took 14 ms
at 96.908 s. All four rolling replacements in that passage used worker
results. The burst in the continuous run did not recur, so its cause is
unresolved. The recording uses a 202.5 s timeline and plays for 204 s.

Restricting the comparisons to the 1000 × 563 picture itself gives 0.135%,
0.225% and 0.050% RMS respectively. Four further alternating one-second
startup pairs gave median first drawn frame times of 1642 vs 1596 ms,
readiness of 2007 vs 1973 ms and first playback render of 2076 vs 2066 ms.
One optimized launch had a 984 ms shader wait and took 2789 ms to settle.
Startup remains variable. Two 5 s control pairs on Royan's halos stayed
near 60 calls/s with no gaps over 50 ms.

Maffliers showed four gaps over 50 ms after and none before across four
short 5 s pairs. One coincided with a 67 ms GPU buffer read. Two further
10 s pairs had none on either version, with mean rates of 57.6 and 58.9/s
respectively. This control has no rolling patch changes. The short-run
stalls did not reproduce consistently. Geometry and ice checks also agreed
on both control scenes at 4.9 s.

## Pixel transfers and reflected views on Silly-le-Long

The playback harness now associates pixel pack buffer copies and mirror
passes with the interval between consecutive starts of `renderOnce`.
`totals` gives counts, total and maximum wall times. `slowFrames` gives
the events in gaps longer than 1/30 s and the destination buffer size for
each copy. These times measure main-thread work and waits. GPU execution
can overlap it. A copy in a long interval alone does not establish cause.
The harness also reports WebGL invalid operations, which Chrome may cap.

The flat mirror draws into a 512 × 512 texture sampled directly by the
glass. The eye probe integrates 4096 directions into three RGBA float texels
(48 bytes total). The elapsed time until the result
arrives includes other work. In a 79–101 s profile against 69b24c43 at
1000 × 563 on Apple M3 Pro, none of nine gaps over 33 ms included a
buffer copy. Two diagnostic runs separately withheld the probe result
and skipped the mirror. Both retained a gap near 96.9 s. Moving the read
to the end of the frame gave no reliable benefit. The production renderer
keeps the light measurement, exposure adaptation and original read timing.

The first field with close stalks introduced a new shader while replacing
the ground. The renderer now links the actual detached instances while the
previous patch remains visible, checks that the request is current and
still checks the programs when publishing. With the new mirror batching
and this change, two alternating 89–99 s pairs with a settled seek gave
42.8 and 55.4 ms before, 23.6 and 26.7 ms after for the largest interval
in 96.8–97.1 s. The mean rate across these pairs stayed around 59.3/s.

The mirror batches repeated opaque tree parts using its own oblique
projection. The mirror, water and cube views check for missing shadow maps.
A seek into the cabin and the sun shadow resize on leaving it exposed
invalid shadow samplers on the baseline. WebGL rejected draws including
roofs and walls. Water needs casters outside the reflected body layer,
so when a map is missing it first draws the full view into its temporary
target. The body reflection clears that image before writing its own.

On a further 80–100 s run with both fixes, Chrome reported no invalid
operations. At 99.9 s a same-instant redraw of the mirror with and without
instancing gave 600 vs 219 calls for the same 1,094,892 triangles.
The relative RMS difference in linear RGB was 0.0057%. Comparing the
live runs at that timestamp gave a normalized screenshot RMS of 0.059%
over the picture. Terrain, road, rail and crop vertex attributes and
indices and the ice texture matched byte for byte. The same run submitted
59.9 views/s, p95 21.2 ms, p99 24.0 ms and maximum 29.4 ms. Its 76 probe
copies averaged 1.28 ms, maximum 4.2 ms. Delivery averaged 22 ms.

Immediate playback after a seek is a separate load case. With
`WAIT_READY=1 START_MS=89000 SECONDS_PLAYED=10 DPR=1 RATIO=1 SCENE_HEIGHT=800`,
two alternating pairs put the mean mirror pass including batching at
2.40 ms before vs 1.93 ms after the mirror and crop changes. No gap
over 33.3 ms contained a pixel buffer copy. At 1500 × 844 one pair gave
2.74 vs 1.96 ms, again without a copy in any such gap. The buffered road
survey still provided 397 ways and the scene contained 394 decor objects.

These runs also exposed a wait around a second after the seek. The railway
replacement links its shaders after assigning the ground appearance and
coverage, before cutting the existing ground. The active patch and seek
token are checked again after linking. An interrupted seek can discard
the detached railway without changing the displayed relief.

Two more alternating pairs isolated this railway change. After a jump to
89 s the largest gaps over ten seconds fell from 65.0 and 58.3 ms to
36.8 and 41.0 ms. Both revised runs still had delays within the first
300 ms of playback. First drawn frame times were 1526 and 1534 ms before,
1540 and 1479 ms after. Readiness was 1859 and 1856 vs 1877 and 1825 ms.
The average submission rate moved from 58.25 to 58.39/s. These timings
describe Chrome submissions on this GPU. They cannot establish 60 displayed
frames every second or rule out expensive copies under other GPU loads.

The final standalone build submitted 59.65 views/s from 80 to 100 s,
with p95 21.1 ms and p99 23.5 ms. The two gaps above 33.3 ms were
72.3 ms at resume and 36.3 ms at 82.635 s. Neither included a copy.
All 76 probe copies averaged 1.39 ms and peaked at 6.1 ms. The 99.9 s
reflection again went from 600 to 219 calls for the same triangles,
with 0.0057% relative RMS difference. At 4.9 s on Maffliers and the halo
scene and at 99.9 s on Silly-le-Long the same geometry and ice checks
passed against the source baseline. Normalized screenshot RMS differences
were 0.082%, 0.004% and 0.044% respectively. Both five-second controls
stayed near 60 submissions/s. These spot checks do not cover the whole
drive or explain every scheduling delay.

## Directional aerial perspective

Run `node scripts/perf/aerial-perspective.mjs` with Vite serving the source.
It checks the actual fog shader in a floating-point linear target against
CPU transmission and an analytic light field. Twelve cases cover 1 m to
8 km, both sides of north, zenith and cloud transmission of 0, 0.35 and 1.
The maximum absolute RGB error was 0.000033 on Chrome / Apple M3 Pro.

A second check uses the GPU sky views and compares 720 directions per
solar elevation with direct spectral evaluations of SkyScattering. Both
use 120 m altitude, aerosol optical depth 0.14, solar azimuth 252.5° and
the same exposure. Relative L2 errors in linear RGB over the 2° horizon:

| Solar elevation | Uniform angular mean | Directional |
| ---: | ---: | ---: |
| −6° | 56.12% | 0.615% |
| −1° | 53.51% | 0.411% |
| 2° | 89.43% | 0.347% |
| 10° | 88.64% | 0.141% |
| 35° | 37.46% | 0.050% |
| 75° | 2.48% | 0.038% |

The uniform control uses the new ring's mean to isolate the angular
effect. This tests agreement with the engine's sky model. It cannot
establish absolute accuracy against atmospheric measurements. The source
still represents a low horizon, with deviations weighted by horizontal
ray length per unit distance and by the existing cloud transmission.
It does not integrate a varying source along each path. The model of
extinction along the ray is unchanged. The 360 × 1 RGBA32F texture uses
5760 bytes per scene and the existing sky readbacks. No new pass is needed.

Against 765ca492, two alternating warm pairs with WAIT_READY=1,
DPR=1, RATIO=1, 1000 × 563 and six seconds of playback gave the following
medians. Rates measure render submissions. Times are milliseconds.

| Scene | Ready before / after | Rate before / after | p95 before / after | p99 before / after |
| --- | ---: | ---: | ---: | ---: |
| Valensole | 1460 / 1452 | 60.16 / 60.12 | 19.8 / 20.2 | 20.3 / 20.7 |
| Silly-le-Long | 1836 / 1840 | 58.72 / 58.83 | 22.5 / 22.6 | 29.6 / 31.9 |

There were no gaps above 50 ms in those eight runs. At 3.9 s, available
terrain, road, rail, crop and ice geometry checks matched across versions.
Normalized screenshot RMS differences were 0.261% on Valensole, 0.086%
on Silly-le-Long, 0.058% on the Royan halos, 0.069% at dusk and 0.211%
at Gavarnie. These are spot checks including the intended lighting change.

Shader cache state matters. To provoke recompilation in the old shader
too, a control renamed a varying and reversed the subtraction inside a
length. In a single cold comparison, time to first frame was 4439 / 4506 ms
on Valensole and 11075 / 11180 ms on Silly-le-Long. Each Silly version
also had five gaps above 50 ms. A first visit after a shader change can
therefore be substantially slower than a visit with cached programs.

One complete 1500 × 844 pair (DPR=2 RATIO=1.5 START_MS=79000
SECONDS_PLAYED=21) covered the moving rear-view mirror on Silly-le-Long.
Submissions went from 59.53 to 59.21/s, p95 from 21.0 to 21.1 ms and
p99 from 23.8 to 24.7 ms. The longest interval increased from 33.2
to 103.3 ms. This single gap above 50 ms occurred at 79.112 s on
resume, near a terrain change, with 8.8 ms in the mirror and no recorded
readback above 5 ms there. This does not account for the entire gap.
Further attempts lost WebGL contexts on both revisions. A diagnostic
Chrome run with GPU compositing disabled logged Metal insufficient memory
on both. Only the complete pair is reported. The tail latency difference
at this resolution remains unresolved.

Two alternating three-second pairs at dusk and on the halos stayed near
60 submissions/s with no gaps above 50 ms. Halo readiness was variable
at 750 × 563. Across those pairs and three more one-second startup pairs
the median was 1092 / 1132 ms. The latter three pairs on Gavarnie gave
412 / 424 ms at 1000 × 563. In a separate fully instrumented halo pair
the four calls to adaptFromViews totalled 3.0 / 5.6 ms and readiness
was 1082 / 1053 ms. The reference lost its context on the next attempt.
The extra sampling has a measurable CPU cost when the sky changes.
These short runs do not establish equal startup performance on all scenes.

## Halo tracing and the first frames after a seek

Chrome / Apple M3 Pro, sequential runs, WAIT_READY=1, SCENE_HEIGHT=800.
The baseline here is 97b5af72 unless otherwise stated. The harness now
records playMs (from measurement start), playCallMs (synchronous time)
and playToDrawMs (from the request to the first playback submission).
For long gaps previousRenderMs measures the preceding renderOnce call.
Where a timeupdate intervened, beforeTickMs runs from that return to
the last timeupdate and tickToDrawMs from there to the next submission.
These are wall times, including scheduling delays. A context loss
invalidates a run even when the playback clock keeps advancing.

On Royan at 750 × 563, three alternating pairs against 765ca492 put
median readiness at 1504 vs 1530 ms with directional airlight, a different
delta from the earlier 40 ms. The total measured time in adaptFromViews
was 4.4 vs 9.8 ms at the median. The earlier 40 ms cannot all be charged
to the new sampling. A separate wait was common to both versions. In an
isolated Chrome worker at 20.4°, alignment 0.9 and rare share 0.05, eight
of the gaps between batches took about 6 ms apiece with nested timers.
Using a message task between batches preserved cancellation and cut median
time for the 900,000 rays and texture conversion from 660 to 606 ms over
three alternating pairs. The output texels matched exactly in all six runs.
Four alternating scene pairs isolating this change reduced median time
to first draw from 1491 to 1444 ms and readiness from 1493 to 1446 ms.

On Silly-le-Long the original 103.3 ms interval had only 34 ms of playhead
advance and the original log cannot identify which work delayed submission.
It did not recur on the unchanged revision. A seek can rebuild the crop
mesh before play and the first playing tick can open three additional
AudioContexts and build the sound graphs before a picture is submitted.
Both waits can therefore escape the frame interval statistics.

In two instrumented pairs at 1500 × 844 after the 79 s seek, time inside
the crop generator fell from 53–58 to 42–46 ms. A run of cells between
field edges shares an inclusion test. Clipping, triangle order and relief
samples at the corners remain unchanged. First-tick animation and sound
synchronization fell from 53–60 to 27–28 ms. The four live mixers now
share one AudioContext for the player, with separate gains and effects.
Opening the first context can still be slow. With deterministic noise,
two seconds of stereo offline synthesis at 48 kHz including a pause and
restart gave less than 0.00006% relative RMS difference on either channel
for a car and aircraft together. This does not test speaker latency.

Two full alternating pairs with DPR=2 RATIO=1.5 START_MS=79000
SECONDS_PLAYED=21, terrain loaded, 394 decor objects and 397 ways:

| Metric | Before | After |
| --- | ---: | ---: |
| Ready before seek, median (ms) | 2313 | 2276 |
| Render submissions/s, mean | 58.07 | 58.12 |
| p95 interval, median (ms) | 23.1 | 23.6 |
| p99 interval, median (ms) | 30.8 | 31.2 |
| Maximum in each run (ms) | 51.2, 52.5 | 46.4, 46.5 |
| Total gaps above 50 ms | 2 | 0 |

The two longest baseline intervals had 2.4 and 4.0 ms in the mirror
and no pixel copies. A warm play call took 3 ms before and 2 ms after,
with the first submitted picture at 118 vs 79–97 ms. The first baseline
run paid 179 ms in play() itself, so its 301 ms to first submission is
excluded from that warm comparison. These samples do not demonstrate
sustained 60 Hz or eliminate every possible stall.

With all changes in place, the available terrain, roads, railway, crops
and ice texture checks matched byte for byte at 82.9 s on Silly-le-Long
and 3.9 s on Royan and Valensole. Normalized screenshot RMS differences
were 0.044%, 0.051% and 0.126% respectively. Both four-second controls
stayed near 60 submissions/s without gaps over 50 ms.

## Spatial cloud transmission on the ground

With the Vite server running, use `node scripts/perf/cloud-shadows.mjs`
with the same Chrome and Playwright variables as the cloud transmission
check. Run `cloud-transmission.mjs` and `aerial-perspective.mjs` separately
to check the discs and the intervening air.

A 97 × 97 half-float transmission map covers ±1.8 km on each horizontal
axis in the main eye's tangent plane. The spacing grows from about 10 m
near the eye to 65 m at the edge. For each of the nine disc directions,
the decks multiply their direct transmissions. The weighted average comes
last. Each volume uses the usual 48 midpoint samples along the displaced
ray with the same spherical shells, holes, local clouds and evolving
noise. One thin deck can translate the entire field without resampling
until its anchor changes. The residual displacement is applied on every
draw, including between grid updates. No GPU readback is required.

Only the celestial directional light on fog-enabled lit materials is
modified, before ordinary shadowing. Diffuse sky light, the discs and
other lights keep their own models. Height parallax uses the centre of
the source, an approximation for receivers away from the reference plane.
At the edge of the map and near the base the result blends back to the
eye's transmission. That is also the fallback inside or above a deck, for
a disc crossing the tangent plane and without a renderable half-float
target. This does not model a spatially varying diffuse sky.

On Chrome / Apple M3 Pro the ten cases sampled 37 positions each on a
white Lambert receiver with separate ambient and directional controls.
Against 512 midpoint samples per volume and ray and the analytic surface
model, the largest absolute transmission error at the nominal grid points
was 0.0070. Between adjacent points the largest per-case mean absolute
error was 0.0204 (two surface layers). These are sampled errors, not
bounds on sharp cloud edges. Translating an isolated cloud by 300 m
changed the measured direct fraction at the eye from below 0.000001 to
0.9995. A receiver displaced 25 m vertically along the beam kept the
same illumination. A clear sky, an overcast deck, ice, water, mixed
layers and the ordering of other shadow casters are included.

Two alternating four-second pairs per recording compared the sources
with f1bcd54e on the same GPU (WAIT_READY=1, DPR=1, RATIO=1, SCENE_HEIGHT=800).
The buffers were 1000 × 563 and 750 × 563 for the halos. The table gives
mean first-frame and ready times, mean frame submissions per second,
mean p95 of submission gaps, then total gaps above 50 ms.

| Recording | First ms | Ready ms | Rate / s | p95 ms | >50 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Clouds | 745 / 754 | 746 / 755 | 60.14 / 60.18 | 20.1 / 19.7 | 0 / 0 |
| Royan halos | 1428 / 1562 | 1440 / 1564 | 58.71 / 60.23 | 21.0 / 20.9 | 1 / 0 |
| Silly-le-Long | 2012 / 2055 | 2404 / 2496 | 52.13 / 50.68 | 31.1 / 30.4 | 4 / 3 |
| Valensole | 1861 / 1944 | 1862 / 1946 | 60.27 / 60.00 | 21.7 / 20.9 | 0 / 0 |

Three further one-second pairs at Royan averaged 1484 / 1541 ms to ready
and no intervals over 50 ms. In two instrumented launches the first shadow
preparation took 7.1 and 6.2 ms of wall time. One had a 315 ms interval
during playback that included 224 ms in getProgramInfoLog and 68 ms
in a 48-byte read. The new map adds no readback. The startup difference
cannot be attributed solely to generating the map.

Forcing shader recompilation in both sources by renaming the fog varying
and reversing a subtraction inside a length gave 16887 / 17293 ms to the
first frame on Silly-le-Long. One asymmetric initial comparison with
cached old shaders had given 2158 / 17785 ms. Cold launches can be slow
in both versions and these short samples do not establish parity.

At the moving mirror (START_MS=79000, SECONDS_PLAYED=5, DPR=2,
RATIO=1.5, 1500 × 844), four alternating pairs averaged 52.61 / 52.03
submissions/s, p95 29.0 / 29.1 ms, p99 43.9 / 45.5 ms, and readiness
2489 / 2450 ms. Two intervals above 50 ms, both on the first new run,
included a 196 ms gap at 79.351 s with 83 ms in an existing 48-byte
probe read. The other three new runs peaked below 50 ms. The longest
baseline gap was 49.6 ms. These observations leave the cause of the
remaining stalls open. They do not demonstrate sustained 60 Hz.

Using EXT_disjoint_timer_query_webgl2 around forced recalculations
of the map (16 queries per case, median), the isolated cloud cost
about 1 ms, two surface layers 2.7 ms and the two zenith cumulus
samples 5.5 and 6.4 ms. This is additional GPU work even when
the submission rate stays at the display limit.

At 3.9 s on Royan and Valensole and 82.9 s on Silly-le-Long the available
terrain, roads, rails, crops and ice texture checks matched byte for byte.
Normalized screenshot RMS differences were 0.051%, 0.037% and 0.065%
respectively. These include run-to-run variation. For a visible control,
the synthetic clouds scene was viewed from 260 m, looking down 29°,
with a single isolated cloud over a field and then shading the eye.
The direct beam at the eye went from full to about 3.5%. The other
fields remained sunlit in the second view. No recording was edited.

## First-frame shaders and the moving mirror

Compared with be1288ee, the loader groups requests while the scene is
waiting for its inputs, up to the existing deadline. This includes the
second railway drape when the roads arrive after the tracks. During the
hold, the drape still yields after 8 ms of work, without waiting a whole
display interval between batches. Live playback keeps its frame pacing.

Full preparation uses the linear target and includes instanced trees.
The canvas finish pass uses separate materials. One program audit found
57 canvas variants on Silly-le-Long and 31 on Royan that the scene did
not draw. Three also keys lit programs on the number of lights. Reserving
the pools needed by present emitters and lit windows before compilation
keeps those counts stable. New lights have zero intensity until the
usual photometric calculation. This leaves the initial eye measurement,
the selection of lights, shadow sampling and atmospheric equations alone.

The original 196 ms submission interval ending at 79.351 s comprised
7.1 ms in the previous render, 171.9 ms before the next tick and 17 ms
to the next render. The middle part included 83.4 ms inside
`getBufferSubData` for the 48-byte light measurement. There was no
recorded mirror redraw in that interval or program log wait above 5 ms.
The trace leaves 88.5 ms of the middle part unattributed. A synchronous
API duration can include waiting for GPU work.

`scripts/perf/playback.mjs` now records `probeCopies`. Each entry separates
elapsed time from dispatch to copy start (`waitMs`, including asynchronous
polling and scheduling) from wall time inside the copy (`ms`). An experiment
deferring the copy by up to one more poll when the GPU queue was busy
increased median dispatch-to-copy time from 24.6 to 58.1 ms and the slowest
copy from 7.3 to 18.7 ms in two alternating pairs at 79–83 s. The shipped
reader retains its original timing and precision.

Three warm pairs on the same Chrome / Apple M3 Pro, with WAIT_READY=1,
SCENE_HEIGHT=800, DPR=RATIO=1, played the first three seconds in sequence.
Buffers were 1000 × 563, or 750 × 563 for Royan. Values are before / after,
averaged per run except for the total count in the last column. Ready
includes railway work and eye adaptation.

| Recording | First ms | Ready ms | Submissions / s | p95 ms | p99 ms | >50 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Silly-le-Long | 2010 / 1775 | 2434 / 1778 | 49.99 / 50.19 | 32.7 / 31.1 | 47.7 / 39.4 | 3 / 0 |
| Royan halos | 1462 / 1298 | 1468 / 1300 | 60.23 / 60.28 | 21.0 / 21.0 | 22.3 / 22.0 | 0 / 0 |
| Valensole | 1837 / 1703 | 1840 / 1705 | 60.36 / 60.22 | 21.4 / 21.1 | 22.2 / 22.3 | 0 / 0 |

Silly-le-Long requested six or seven shader preparations before the
first frame and one after the change. All six runs had terrain, 394
decor objects and five railway lines. At 2.9 s the available terrain,
road, railway, crop and ice texture hashes matched in each pair of
captures. Normalized image RMS differences were 0.044%, 0.008% and
0.074% in table order, including temporal variation.

In a separate cold test, different shader varying names and permutations
of the components inside a vector length forced fresh compilations.
Silly-le-Long took 14072 / 10873 ms to first draw. The baseline exceeded
the hold deadline and reported three railway lines against five, so this
single pair is diagnostic only. The new run still had 511 and 199 ms
intervals within three seconds. They included program log waits in water
reflections and point occlusion respectively. Further variants can be
needed as faded objects become opaque and new geometry enters view.

Four alternating pairs around the moving mirror at 1500 × 844
(START_MS=79000, SECONDS_PLAYED=5, DPR=2, RATIO=1.5) averaged
2466 / 1888 ms to ready, 212 / 83 ms from play to first submission,
52.53 / 52.35 submissions/s, p95 28.9 / 29.0 ms and p99 39.2 / 41.3 ms.
The old peak was 48.8 ms. Two new intervals, 53.1 and 58.1 ms, exceeded
50 ms just after starting at 79.106 and 79.112 s. They included 12.7 and
12.4 ms in mirror updates and no measured probe copy. No gap exceeded
50 ms from 79.2 s through 84 s. The median time inside the probe copy
was 1.5 / 1.6 ms and the maximum 9.5 / 19.0 ms. The 196 ms event did
not recur in either version. This sample establishes neither elimination
of rare stalls nor sustained 60 Hz. At 83.9 s the same geometry and ice
checks matched and the normalized image RMS difference was 0.044%.

A longer 79–100 s pair at the same resolution gave 57.66 / 57.68
submissions/s, p99 31.7 / 32.2 ms and peak 46.1 / 47.9 ms. Of 80 light
samples per run, median copy time was 1.5 ms in both. At 99.9 s the
geometry and ice checks matched, with a normalized image RMS difference
of 0.077%. An earlier attempt at this longer comparison timed out on
the second run and was excluded. Its unpaired baseline had gaps up to
473 ms. All three WebGL checks for cloud shadows, cloud transmission and
aerial perspective passed.

## First use of reflections, foreground masks and replacement ground

Compared with 322f92a6, the initial hold collects linked uniforms before
submitting the eye's cube faces. The first eye photograph introduces
environment maps. The renderer submits the resulting reflective material
variants together, including batched trees.

In a forced cold run, linking the opaque body program early reduced its
first-use program log wait from 266 to 0.3 ms. The interval still reached
262 ms. A driver can defer work until a draw with the actual attachments.
On the first view we now issue isolated 1 × 1 draws with the reflection
and main-view sample counts for temporarily faded meshes that can become
opaque. A route through a survey with headed crops can introduce coloured
instances later. A single detached instance prepares those programs,
including the point-source cover mask. These drawings use the existing
shadow maps, never update them and never enter a meter, probe or picture.
The visible render targets, illumination and sampling rates are unchanged.

When a drive overtakes patch preparation, acquire programs for incoming
ground, roads and railways before releasing the outgoing materials.
Finishes for the same road network survive a new drape. CPU samples
after a seek also showed track height profiles and crossing calculations
on the main thread. The existing rolling-ground worker can now handle
replacement surveys on the original uncut grid. Its results stay detached
until the materials and ground cut are ready. A newer survey cancels the
job. Fine local relief and worker failures use the original sliced path.

Two instrumented pairs in opposite order on Chrome / Apple M3 Pro used
distinct fog varying names and permutations inside the view-distance
length to exercise cold shader compilation. This simulates cache misses
for affected shaders. It does not erase the system shader cache. In the
first five seconds of Silly-le-Long (1000 × 563, DPR=RATIO=1), all four
runs loaded terrain, 394 decor objects and five railway lines.

| Cold start | Before | After |
| --- | ---: | ---: |
| Mean first draw, ms | 11540 | 10276 |
| Mean ready, ms | 11543 | 10278 |
| Mean submissions / s | 42.61 | 50.51 |
| Mean p95 / p99, ms | 35.1 / 56.0 | 30.5 / 44.3 |
| Peak interval per run, ms | 531.2 / 537.2 | 46.2 / 52.4 |
| Total gaps above 50 ms | 6 | 2 |

The earlier gaps near 1 s (531–537 ms) and 2.6 s (198–213 ms) did
not recur. Three depth variants still appeared in playback, each taking
1.7–2.2 ms inside the program log query. The two remaining intervals
above 50 ms occurred before 0.4 s, outside those compilations.

At the moving mirror, four warm alternating pairs at 1500 × 844
(START_MS=79000, SECONDS_PLAYED=5, SCENE_HEIGHT=800, DPR=2, RATIO=1.5)
gave the following means and maxima. Two pairs preceded the addition
of cancellation and exception guards to the same worker and shader paths.

| Warm seek | Before | After |
| --- | ---: | ---: |
| Ready, ms | 1823 | 1711 |
| Submissions / s | 52.93 | 57.78 |
| p95 / p99, ms | 28.7 / 38.3 | 24.2 / 31.6 |
| Peak interval, ms | 64.1 | 51.2 |
| Total gaps above 50 ms | 1 | 1 |
| Median / maximum light copy, ms | 1.5 / 14.1 | 1.5 / 7.7 |

The remaining 51.2 ms gap ended at 79.019 s and included 40.7 ms
from tick to draw. No mirror update or light copy was recorded in it.
Separate CPU profiles showed 28–31 ms unlocking and constructing audio
on the first tick. Creating the audio context can also take time before
the first playback submission. The audio path is unchanged.

One 79–100 s pair at the same resolution gave 57.91 / 59.19 submissions
per second, p99 32.4 / 26.2 ms and peak 46.2 / 48.0 ms. This leaves
little margin for a continuous 60 Hz. At 83.9 and 99.9 s, terrain,
roads, rails, crops and ice texture hashes matched. Normalized image RMS
differences were 0.047% and 0.062% respectively.

One warm five-second comparison per scene at DPR=RATIO=1 gave
53.23 / 54.66 submissions per second on Silly-le-Long, 60.19 / 60.11 on
Royan and 60.08 / 60.16 on Valensole with no intervals over 50 ms.
The respective RMS differences at 4.9 s were 0.045%, 0.005% and 0.159%.
The WebGL checks for cloud transmission, projected shadows and aerial
perspective passed.

At 4.9 s only the road geometry on Silly-le-Long differed. Both runs
loaded 397 ways. They began predicting the next patch at 34 and 21 ms,
respectively. To isolate visibility selection, the harness supplied the
same predicted eye from the recording in both versions, first at 2.021 s
and then at 2.034 s. Both versions selected 102 ways for the former
and 111 for the latter. The road buffers matched byte for byte within
each pair and reproduced the two original hashes. The player retains
its usual timing and visibility selection.

### Preparing live sound before playback

Compared with `4c229d35` on the same M3 Pro in headless Chrome, sequential
runs with alternating order, 1500 × 844 drawing buffer, SCENE_HEIGHT=800,
DPR=2, RATIO=1.5, WAIT_READY=1. At START_MS=79000 on Silly-le-Long the
vehicle and one aircraft were audible. Keeping Web Audio open but skipping
the scene mixers in a diagnostic run brought the first moving submission
down to 21–25 ms. The full path spent about 3 ms building the vehicle and
25–26 ms on the aircraft, including about 17 ms setting up the room and
convolver. At zero only the vehicle was present.

A primary press on Play or a playable picture now prepares the requested
voices silently. The clock start checks again to cover external play,
loading and scrubbing. The first playback tick still starts the sources
and sets their parameters. A paused seek discards unstarted nodes.
No live output is acquired by prepare(), and film mixing skips it.
In scripts/perf/playback.mjs, playToAdvanceMs measures from play() to
the first submission beyond the original playhead. After a seek the
earlier playToDrawMs can include a redraw at the unchanged time.

Six paired one-second runs through the actual button at 79 s, with a
90 ms simulated press (three pairs timing the release from mouse down,
three from completion of its handler). Durations below start at the click,
after the press. Time to a submission excludes display latency.

| Button at 79 s | Before | After |
| --- | ---: | ---: |
| Median first tick synchronization, ms | 28.8 | 0.9 |
| Median click to first moving submission, ms | 53.9 | 18.3 |
| Mean submissions / s between first and last draw | 51.43 | 49.72 |
| Mean p95, ms | 36.7 | 38.7 |
| Peak interval, ms | 72.5 | 54.2 |
| Total gaps above 50 ms | 2 | 2 |

The first submission moved earlier, changing the short measurement window.
The number of subsequent submissions in recording time [79, 80) averaged
49.2 / 48.5. Both remaining gaps above 50 ms (79.094 and 79.105 s)
occurred after the voices had started, with no audio build on those ticks.

Two more alternating pairs per path at 79–84 s gave these results.

| Five seconds | Button before / after | Programmatic before / after |
| --- | ---: | ---: |
| Mean ready, ms | 1754 / 1701 | 1777 / 1766 |
| Mean submissions / s | 55.65 / 54.95 | 56.97 / 57.38 |
| Mean p95, ms | 30.0 / 30.3 | 24.8 / 24.7 |
| Peak interval, ms | 60.2 / 49.1 | 65.4 / 37.0 |
| Total gaps above 50 ms | 1 / 0 | 1 / 0 |

Without an earlier press, preparation adds work to play() itself
(29.6–31.8 ms total with warm output). The first AudioContext in a new
browser still took around 200 ms to open. From zero, reversing which
version opened the device first gave 260 / 258 ms to the first moving
submission cold and 46 / 43 ms warm. Four-second pairs from zero gave
51.97 / 52.08 submissions per second on Silly-le-Long and one pair gave
60.14 / 60.12 on Valensole. These measurements do not establish a
sustained 60 Hz.

At 83.9 s the terrain, roads, rails, crops and ice texture hashes matched.
At 3.9 s on Silly-le-Long the two road hashes from the predicted-eye
check above appeared again, swapping versions when run order reversed.
Both loaded 397 ways. The other hashes matched, as did Valensole's.
Normalized image RMS differences stayed below 0.06% in these comparisons.

For a separate signal check, the two real voice requests at 79 s were
rendered with fixed random input into a stereo OfflineAudioContext at
44.1 and 48 kHz. The harness enabled the live preparation path on the
test context only, then scheduled start at 125 ms, pause at 750 ms
and resume at 1 s. No output preceded the scheduled start. Over two
seconds, peak absolute sample differences stayed below 0.000005 of full
scale, within the variation between repeats of the same version. This
checks synthesis and scheduling in Chrome, excluding hardware latency.

### Playback intervals with the toolbar visible

Compared with `a4f5547f` in headless Chrome on the same Apple M3 Pro.
Runs were sequential, with alternating source order, WAIT_READY=1,
SCENE_HEIGHT=800, DPR=2 and RATIO=1.5 (1500 × 844 drawing buffer).
Times are between starts of renderOnce. A submission does not measure
when the display presented the frame. An interval over 25 ms exceeds
one and a half 60 Hz frame periods.

Two CPU profiles and timed WebGL calls showed a stall *before* some
asynchronous light transfers. Three's textureTypeReadable calls
getParameter(IMPLEMENTATION_COLOR_READ_TYPE) before accepting FloatType.
In a 53.0 ms interval at 83.223 s this took 30.4 ms. Bypassing the
query moved waits to getBufferSubData (up to 36 ms in a separate trial).
Polling on animation frames also left long waits. The shipped code keeps
the original read timing and precision. scripts/perf/playback.mjs records
the query as readType separately from copy and mirror, plus gapCount
and over25. Wall time inside these calls can include earlier GPU work.

Another 54.3 ms interval at 80.210 s included 21.1 ms in getImageData
for the grass mask and 7.6 ms in the read-type query. The mask now
rejects spatially disjoint runs of triangles before testing the remainder
in the original order. The canvas read and its original raster are retained.
Forcing CPU storage of the whole source image made the reads consistently
expensive. A diagnostic without toolbar backdrop blur lowered p95 from
31.1 to 24.6 ms in one pair. Sharing a single clipped blur gave no
reliable improvement. Both toolbar appearance and blur are unchanged.

Each tick used to serialize 2107 observer poses and 414 timeline
keyframes into keys up to 467415 characters long. Snapshot comparisons
now check the values, including in-place edits, before reusing estimates.
The player avoids replacing unchanged labels and paints map text before
editing the seek controls. The overlay still uses the original multisampling.
When it draws, its own render resolves the clear. An empty overlay still
resolves to transparent. Only a pass sampling the overlay depth texture
needs the extra colour-masked drawing of the phenomena.

Four paired five-second runs on Silly-le-Long at START_MS=79000 with
the actual button, pointer left over it (90 ms press). Two pairs included
extra per-method timings. No program, WebGL or page errors were reported.

| Button at 79–84 s | Before | After |
| --- | ---: | ---: |
| Mean first draw / ready, ms | 1764 / 1765 | 1747 / 1748 |
| Mean submissions / s | 53.01 | 55.07 |
| Mean p95 / p99, ms | 36.3 / 46.5 | 33.5 / 46.1 |
| Peak interval, ms | 66.6 | 62.6 |
| Gaps over 25 ms / total | 127 / 1068 | 114 / 1107 |
| Gaps over 33.33 ms | 69 | 52 |
| Gaps over 50 ms | 7 | 4 |

The remaining gaps above 50 ms ended at 80.210, 80.220, 80.991 and
83.634 s. In the 62.6 ms gap the previous render took 41 ms, the wait
before the next tick 3.7 ms and the tick to next render 17.9 ms. These
counts are small and variable. They do not establish a fixed reduction
in the frequency of rare stalls.

Two five-second pairs from zero with programmatic play gave 52.31 / 55.09
submissions per second and mean ready times of 1785 / 1804 ms. Peak gaps
were 49 / 43 ms. In both pairs the first patch prediction selected the
same two road buffers as the earlier fixed-eye test. Their order reversed
with run order (prediction starting at 42 / 24 and 40 / 23 ms). Both
versions loaded 397 ways and 394 decor objects. Other geometry hashes
matched. At 83.9 s road buffers matched too. At 4.9 and 83.9 s the
grass masks, instance counts and active instance data matched byte for
byte at the eye and two displaced viewpoints. Normalized screenshot
RMS differences stayed below 0.05% at those instants.

With the pointer away from the controls, one 79–84 s pair reached
57.2 / 58.9 submissions per second. A separate 79–100 s pair reached
59.01 / 59.39, p95 23.2 / 22.6 ms and peak 39.9 / 37.9 ms. There
were 19 / 17 intervals over 25 ms and none over 50 ms. Ready times
were 1821 / 1791 ms. The two versions started in opposite order in
the two pairs. Whichever opened the audio device first spent about
226 ms in play() versus 31 ms with warm output, before the measured
frame intervals. At 99.9 s all checked geometry, grass and ice texture
hashes matched and the normalized image RMS difference was 0.0595%.

Two five-second Valensole control pairs gave about 60 submissions per
second in both versions, mean ready 1700 / 1719 ms, peak intervals
27.2 / 34.0 ms and no gaps above 50 ms. Geometry, grass and ice checks
matched at 4.9 s with normalized image RMS differences below 0.13%.
These results do not establish uninterrupted 60 Hz on Silly-le-Long.

### Photometry during playback

Compared with `4e41a187` on the same M3 Pro in headless Chrome (ANGLE
Metal), one run at a time, WAIT_READY=1, DPR=2, RATIO=1.5, SCENE_HEIGHT=800.
The Silly-le-Long buffer is 1500 × 844. Timings are between submissions
to renderOnce. They cannot establish the cadence presented on the display.

The eye's probe, the camera meter and the sky views all produce single
RGBA32F attachments. PhotometryRead submits the transfers without a
driver query for the preferred read type. The Sun, Moon and optional
flare occupy separate ranges of a single pixel-pack buffer. One fence
covers the group. The buffer is unbound before yielding and copied after
a zero-timeout check reports completion. A copy can still wait for work
submitted since the fence. The first check runs as soon as the task
yields, with a 4 ms interval if still pending. The initial synchronous
sky reading behind the loader is unchanged.

The sharp cube already contains the mip level used for metering. Its
read starts before generating the rough reflections. Of the same 4096
directions, each output integrates only the 2048 on its side of the
horizon. The original weights, source exclusions, mip level, summation
order and float precision are preserved. The probe refresh interval and
the device's exposure response are unchanged. In scripts/perf/playback.mjs
`probeCopies[].measurementMs` runs from measureSurroundings to the end of
the copy, including work before readPixels. `waitMs` alone misses the old
format query.

The GPU also had to finish redundant multisample work. The linear scene
and overlay retain four samples for edges. The fullscreen canvas no
longer resolves the finished picture a second time. A point sprite's
square extends at least half a pixel past the analytic Gaussian cutoff.
Only a layer made entirely of those points can omit multisampling.
The first visible ribbon switches its layer to four samples permanently.
The resampler skips the overlay lookup when its contribution is zero.

In two diagnostic runs with probe transfers suppressed during playback,
gaps still reached 63.6 and 59.0 ms. Both included a grass mask read.
Waiting for the end of all submitted work or unconditionally copying
before the fence signalled did not give consistently smooth playback.
Neither diagnostic is used.

Two paired starts and one longer pair with the pointer away from the
controls gave these results. Mean rates and per-run percentiles are
averaged across runs. Peaks are maxima. Meter latency is the median
of completed eye reads while playing.

| Recording and range | Ready ms | Submissions/s | p95 ms | Peak ms | Meter ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Silly 0–5 s | 1774 / 1750 | 54.71 / 55.50 | 27.3 / 25.9 | 41.7 / 46.0 | 31.1 / 12.8 |
| Silly 79–100 s | 1768 / 1726 | 59.25 / 59.57 | 22.9 / 21.6 | 44.8 / 38.5 | 24.7 / 10.4 |
| Royan halos 0–5 s | 1316 / 1320 | 60.22 / 60.15 | 21.0 / 19.7 | 26.4 / 22.8 | 19.1 / 11.2 |

Neither version exceeded 50 ms in these runs. At 79–100 s both delivered
80 probe results. Gaps over 25 ms went from 24 to 16. The first five
seconds still run below display rate. The increase in the peak there
is not explained by a long photometry transfer alone.

For a separate stress test leave the pointer on the real play button
after a 90 ms press. PLAY_BUTTON=1 implies WAIT_READY=1.

```sh
ROOTS=/perf-out/before/src,/src DPR=2 RATIO=1.5 SCENE_HEIGHT=800 PLAY_BUTTON=1 START_MS=79000 SECONDS_PLAYED=5 RUNS=2 node scripts/perf/playback.mjs observer-silly-le-long
```

Six paired runs alternated source order at 79–84 s. Four used an
instrumented harness with extra event timing, two the command above.
The first two pairs preceded the camera meter change, which is inactive
in this eye view. The mean first draw was 1740 / 1719 ms and mean ready
1741 / 1720 ms. One new run took 1999 ms to ready, the other five
1640–1685 ms. This is not a controlled cold-cache comparison.

| Button at 79–84 s | Before | After |
| --- | ---: | ---: |
| Mean submissions / s | 55.43 | 58.27 |
| Mean p95 / p99, ms | 32.3 / 47.1 | 24.0 / 35.5 |
| Intervals over 25 ms | 151 / 1674 | 75 / 1756 |
| Intervals over 33.33 ms | 83 | 17 |
| Intervals over 50 ms | 10 | 1 |
| Peak interval, ms | 60.4 | 71.7 |
| Median meter latency, ms | 37.9 | 17.7 |

The worst interval increased. At 83.736 s the 71.7 ms interval included
36.6 ms inside getBufferSubData for the 48-byte eye reading. The prior
render took 6.6 ms and the following tick to draw 6.2 ms, leaving about
22.3 ms outside those calls. The other five runs peaked at or below
47.1 ms. The counts are small, and a steady 16.7 ms is still out of reach.

On the same GPU inputs, the old and new probe returned identical seven
values with zero, one and two exclusions. Both camera values agreed with
and without a source. Each of the 82,944 floats in each solar and lunar
view matched an individual read. The optional flare was inactive.
On fixed Silly frames at 4.9 and 99.9 s, redrawing the same point layer
with and without multisampling gave identical half-float components.
Normalized screenshot RMS differences between runs stayed below 0.053%
on Silly and 0.014% on Royan (1125 × 844). Terrain, railways, crops,
grass masks and active blades matched. Road buffers matched at 99.9 s.
At 4.9 s the two known road variants again followed run order, swapping
when order reversed, with 397 ways and 394 decor objects in both cases.
No WebGL invalid operation, program error or page error was reported.

### Vegetation masks and railway heights during playback

Compared with `3f976ce5` on the same Apple M3 Pro, headless Chrome with
ANGLE Metal, one run at a time. The settings and button command above
are unchanged. Four pairs at 79–84 s alternated order. Two included
extra timings around the vegetation mask and GPU copies. Two used the
standard playback script. All loaded the terrain, 397 ways, four railway
lines and 394 decor objects at 1500 × 844.

A long gap near the same point as the previous 71.7 ms outlier had
multiple causes. At 83.471 s, even with a prepared vegetation mask,
a 62.6 ms interval included 34.1 ms in the 48-byte eye copy. In a
separate trace near 79.117 s the copy took only 1 ms during a 64.8 ms
gap. Several animation callbacks ran before the next submission,
with outstanding GPU work and the replacement railway arriving.
In one baseline run at 83.524 s the grass update alone took 37.2 ms,
including 33.5 ms reading the canvas.

- During playback, predict one placement ahead. Use the same photograph,
  416 × 416 canvas, projection, ordered paths, strokes and antialiasing.
  A worker reads the finished image at native size. Rasterizing the paths
  a second time in a different context changed edge pixels in a trial.
  Accept a result only for the actual rounded centre, photo, surface batches,
  positions, geometry attributes and versions. Any miss, late reply or
  unavailable worker uses the original synchronous path on that frame.
  Blade placement always uses the current viewpoint, terrain and terraces.
- The railway worker already constructs the spatial index for ground
  heights. Transfer its bounds and plane coefficients as Float64 values
  instead of rebuilding them on the rendering thread. The three vertical
  edge planes have zero y coefficient and the floor has unit y coefficient.
  The tolerance, height offset, clipping and original relief are unchanged.
- Flush the end-of-frame fence during playback. Keep the three-frame
  queue limit, exposure sampling, poll interval and all readbacks.
  Deferring a ready copy by up to two extra polls increased median
  measurement latency from 40.5 to 56.2 ms across four pairs. An extra
  check before drawing increased the count of gaps over 50 ms in a
  separate trial. Both experiments were discarded.

| Button at 79–84 s | Before | After |
| --- | ---: | ---: |
| Mean first draw / ready, ms | 1694 / 1696 | 1735 / 1736 |
| Mean play to draw, ms | 19.0 | 9.9 |
| Mean submissions / s | 58.15 | 59.13 |
| Mean p95 / p99, ms | 24.7 / 39.2 | 23.3 / 32.1 |
| Gaps over 25 ms | 60 / 1170 | 38 / 1192 |
| Gaps over 33.33 ms | 18 | 7 |
| Gaps over 50 ms | 3 | 0 |
| Peak interval, ms | 72.2 | 40.9 |
| Median meter latency, ms (76 readings each) | 31.8 | 18.2 |
| Peak eye copy, ms | 34.0 | 25.7 |

In the two instrumented pairs the baseline had ten mask refreshes
(median 10.7 ms including blade placement). Eight completed predictions
were used at 0.9 ms median, plus a median 3.3 ms of work in an earlier
frame. One synchronous refresh took 6 ms. Total time on the main thread
in vegetation updates, including predictions and placements without
refreshes, fell from 159.2 to 46.7 ms across the two runs. Replacement
railways arrived at different points relative to the click, affecting
the number and centres of refreshes.

In separate checks on the same poses, all 19 accepted predictions
(eight at 0–5 s and eleven at 79–93 s) matched an immediate synchronous
rebuild in all 692,224 bytes per mask and all active blade components.
This comparison includes nonempty grass. Predictions at high speed
miss more often. Rebuilding for validation was disabled for timings.

Two more pairs per scenario used programmatic play with the pointer
away from the controls, reversing order on the second pair.

| Scene | Mean ready, ms | Mean submissions / s | Mean p95, ms | Gaps >25 ms | Peak, ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Silly 0–5 s | 1794 / 1736 | 55.53 / 56.77 | 27.7 / 24.2 | 38 / 26 | 50.9 / 45.4 |
| Silly 79–100 s | 1780 / 1783 | 59.49 / 59.61 | 21.8 / 21.6 | 33 / 31 | 36.7 / 42.8 |
| Valensole 0–5 s | 1674 / 1710 | 60.26 / 60.28 | 20.4 / 20.7 | 1 / 0 | 25.1 / 24.7 |

Across the eight Silly pairs, the mean time to ready was 1741 / 1748 ms
(median 1767 / 1748 ms). The button subset was 40 ms slower to ready,
including one 1838 ms start. The difference reversed for starts from
zero. These are fresh pages, without a controlled cold GPU or audio cache.
In programmatic play, the first run in either order took 264–284 ms from
play to draw. The other run took 33–43 ms.

There were four gaps over 50 ms in 4243 baseline intervals and none
in 4285 after the changes. The longer segment's peak increased. At
98.128 s the 42.8 ms interval included 35.4 ms before the next tick,
with 13.5 ms inside the eye copy. The two longer runs delivered 160 / 159
eye readings, median latency 9.9 / 9.6 ms. The two starts from zero
delivered 38 / 39. The phase of the first measurement varies with the
seek. These are submission intervals, with too few rare events to claim
that stalls are gone. They still exceed the 16.7 ms budget for 60 Hz.

At 4.9 and 99.9 s on Silly, terrain, railways, crops, grass masks and
active blade buffers matched, including displaced grass samples. Road
buffers matched at 99.9 s. The two earlier road variants again followed
run order at 4.9 s with 397 ways and 394 decor objects in both cases.
The railway test checks exact height equality at 9821 positions across
the worker boundary. On identical inputs the light probe, camera meter
and solar and lunar views agreed. Paired screenshot RMS differences
were below 0.086% on Silly and 0.183% on Valensole. No page errors or
WebGL invalid operations were reported.


### Finite-path aerial perspective

For solar and lunar illumination the air between the eye and an object now
uses the integral of the local source up to that object. The old model used
the sky radiance at 2° elevation even along a steep or very short line of
sight. The new atlas is generated alongside the sky views from the same
15 wavelengths, ozone, aerosol and molecular profiles, solar spectrum,
transmittance and multiple scattering tables. Two offscreen draws accompany a
view rebuild with no new readback. A scene owns a 75 × 294 intermediate
and a 965 × 725 final RGBA32F atlas (11,546,800 bytes altogether).
They require filterable float textures.
The horizon method remains available if float filtering is unavailable.

Each celestial source uses 25 distances, 49 vertical directions and three
cosines of relative azimuth. The coarse azimuth grid describes the change
in local solar zenith along the ray due to planetary curvature. The two
single-scattering phase functions are constant along each ray and evaluated
on a second grid of 192 azimuth intervals and 145 elevations per
distance. A copy of the first meridian closes each tile. This pass combines
both celestial sources. A change of azimuth or strength only needs this
second pass. Exposure and cloud changes are applied at draw time.
Two bilinear fetches interpolate between distances.
An earlier prototype evaluated phases per fragment and required twelve
texture lookups. Six paired button runs on Silly-le-Long dropped from
58.82 to 57.18 submissions/s and went from zero to eleven gaps above
50 ms, so that version was discarded. A four-fetch trial
kept separate angular tables for each light. Four gaps over 50 ms
remained in three runs. Multiple scattering uses the sky model's isotropic transfer.
Sixteen intervals concentrate at the denser end. Each interval integrates
a constant spectral source against exponential extinction. No reflection
from a terminal surface is included in the atmosphere.

The atlas stores linear RGB radiance per unit loss. The actual eye-to-object
RGB transmission still uses the weather and exponential density integrals
at the two endpoint heights. This preserves contrast at short distances,
including below the first metre. Distance knots cluster at both ends up
to 65.536 km or the local sea-level plane, whichever comes first. Beyond
that range the source is clamped and extinction continues. The scattering
model uses the sky's discretized aerosol optical depth. Precipitation stays
in the existing extinction model. The same ground adjacency weighting and
cloud illumination blend apply. The model still approximates the light
under a deck by a single blend along the path. It does not integrate
cloud shadows through the air. Artificial glow, the eclipse rim and flares
retain their horizon model. Upper-atmosphere airglow stays out of local haze.

Run `node scripts/perf/aerial-perspective.mjs` with Vite as above. The
test renders a black card in a floating-point target to isolate added
light. It compares with 512 uniform midpoint intervals in double precision
using the CPU sky's boundary tables and phase functions. This checks the
integration and approximation against the engine model. The two share
physical assumptions and are not an independent field calibration.

On Apple M3 Pro / Chrome the 13 groups of 19 paths covered eye altitudes
from 2 m to 10 km, lengths from 1 m to 38 km, nadir through zenith, both
sides of north, solar elevations from −6° to 75°, a lunar case and aerosol
optical depths of 0.03, 0.14 and 0.5. Relative L2 error in linear RGB was
0.22–1.15% per group, versus 29–363% for the horizon proxy. The highest
individual relative error was 1.63% looking down 20° from 10 km.
These percentages apply only to the atmospheric contribution, which can
be small relative to surface light. Tests also cover cloud transmission
of 0 and 0.35. No claim is made for all geometries near a shadow boundary.

Sequential Chrome runs against 00fe0ab3 used the same M3 Pro GPU, DPR 2,
render ratio 1.5, 800 px scene height and WAIT_READY=1. Each row below
summarises two warm five-second pairs in opposite order starting at zero.
Times are milliseconds, rates are submitted frames per second. Values are
means except for the longest gap. No gap exceeded 50 ms.

| Scene | Buffer | First draw | Ready | FPS | p95 gap | Longest gap |
| --- | --- | --- | --- | --- | --- | --- |
| Silly-le-Long | 1500 × 844 | 1615 → 1639 | 1616 → 1641 | 57.39 → 57.38 | 24.0 → 23.2 | 48.2 → 39.9 |
| Valensole | 1500 × 844 | 1562 → 1564 | 1563 → 1566 | 60.22 → 60.24 | 21.2 → 21.2 | 24.6 → 28.8 |
| Royan halos | 1125 × 844 | 1160 → 1162 | 1170 → 1168 | 60.10 → 60.16 | 20.2 → 20.1 | 22.7 → 23.0 |
| Concorde | 1122 × 844 | 504 → 520 | 505 → 521 | 60.16 → 60.18 | 18.8 → 18.7 | 22.2 → 21.6 |

Use `SIMULATION_ONLY=1` with `scripts/perf/playback.mjs` to hide reference
images and videos. All sixteen runs above had references hidden and
terrain present. The first pair also checked the flag on capture at
4.9 s. The RMS differences over the final images, in table order, were
0.047%, 0.103%, 0.026% and 1.599% of full scale. These measure change,
not error. The largest change was the descending view over the fields
from 3 km. Terrain, railway, crop and ice buffers matched. The Silly
road buffer differed again with identical counts of 397 ways and 394
decor objects. The cost in texture units was one extra sampler, with
a peak of 12 of 16 on these scenes. No page errors or invalid WebGL
operations were reported.

One pair with unprimed changed shaders used a mathematically equivalent
source variant for the old fog to provoke a cache miss. This is not a
full driver cache reset. Over the first three seconds, Silly reached
ready in 9913 → 9665 ms with a peak gap of 48.3 → 42.0 ms. Valensole
reached ready in 4810 → 4693 ms with two gaps above 50 ms on each side.
The peak of 266.6 → 258.4 ms still included first-use program waits in
the equidistant projection pass. One pair cannot establish a cold-start gain.

For the rear-view mirror on Silly-le-Long, six alternating warm pairs
across two launches used PLAY_BUTTON=1, START_MS=79000 and five seconds
of playback. At 1500 × 844, submission rate averaged 58.73 → 58.97 FPS,
mean p95 was 24.13 → 23.20 ms and mean p99 was 36.23 → 33.60 ms.
Intervals above 25 ms numbered 68/1775 → 57/1780 and those above 50 ms
fell from three to one. The longest gap fell from 61.0 to 55.1 ms.
The latter included a 37.9 ms photometry copy. Each version recorded
114 samples. Median measurement latency was 23.05 → 22.10 ms.
First draw averaged 1673 → 1706 ms and ready 1674 → 1708 ms.
The ready-time difference was +55 ms for the first four pairs and −9 ms
for the two repeats. Allow for a small warm-start cost and variation
between launches. These short tests show comparable sustained throughput
on this machine. They do not establish locked 60 FPS or startup parity.

### First sky reading and tree shadows during playback

The 34 ms increase in warm ready time reported above was a difference
between averages. Its sign changed between launches. It cannot all be
assigned to the two new atmospheric passes. In two further alternating
pairs, both versions submitted two sets of sky views before the first
frame. The first synchronous solar and lunar read, which waits for work
ahead of it, took 59 and 76 ms without the volume, 50 and 57 ms with it.
The new spectral and angular programs also needed their first use. Adding
their CPU times to the read time would count overlapping work twice.

When the scene holds the first frame, it already waits for ambient
colours before photographing the eye's surroundings. Start with the
existing joint RGBA32F transfer instead of first blocking on the same
two or three views. Terrain and model preparation can proceed while
the GPU works. If altitude changes during this read, use the queued
replacement before releasing the loader. Retain the synchronous path
for immediate first draws, held exposures and an initial transfer
failure on a live context.

The earlier 55.1 ms gap ending at 82.123 s comprised 11.3 ms in the
previous render, 39.9 ms to the next tick and 3.9 ms to the next draw.
The middle segment included 37.9 ms inside getBufferSubData copying
the 48-byte eye measurement. The 57.2 ms from dispatch to copy start
was asynchronous and crossed frame boundaries. No mirror draw or new
shader wait was recorded in the gap. A fence covers the meter's own
work. The copy can still wait behind subsequent submissions.
In scripts/perf/playback.mjs, probeCopies[].drawsSinceRead counts calls
to renderOnce since readPixels, including the picture containing the
probe. In the last three baseline runs, mean copy time was 1.20 ms for
one such call and 20.93 ms for four. Sending mirror work early and
limiting the queue to two frames during a read each left long gaps
in separate trials. The original submission and polling policies remain.

The main view already selects instances per camera, but each light was
drawing every instance for shadows. In a 19-frame sample around 80 s,
the two headlights and the celestial light together submitted about
8.41 million tree indices per picture for depth alone. For each light
and each shadow face, start with the whole batch and stop at the last
instance whose transformed box could intersect the light frustum.
The instancing buffer is already uploaded. Shortening the draw preserves
its order and the full set of possible casters, including those outside
the eye's view. Parts with displacement or disabled culling keep the
whole batch. The sample dropped to about 2.79 million indices per frame.

Sequential warm pairs against a75863d8 used Chrome on the same Apple
M3 Pro, DPR=2, RATIO=1.5, SCENE_HEIGHT=800 and PLAY_BUTTON=1 at
START_MS=79000. Six alternating pairs over five seconds spanned two
browser launches. The last three included the first-read error and
replacement guards and the extra counter. Each side had 397 ways,
394 decor objects, terrain present and a 1500 × 844 drawing buffer.

| Silly-le-Long 79–84 s | Before | After |
| --- | ---: | ---: |
| Mean first draw / ready, ms | 1723 / 1725 | 1638 / 1639 |
| Median ready, ms | 1716 | 1633 |
| Mean submissions/s | 58.66 | 58.85 |
| Mean p95 / p99, ms | 24.32 / 37.73 | 23.08 / 30.88 |
| Intervals over 25 ms | 72/1773 | 53/1779 |
| Intervals over 33.33 ms | 24 | 12 |
| Intervals over 50 ms | 0 | 1 |
| Longest gap, ms | 47.9 | 52.3 |
| Eye readings | 114 | 114 |
| Mean / peak time in copy, ms | 8.48 / 34.1 | 5.04 / 25.4 |
| Median measurement latency, ms | 35.6 | 23.3 |

The mean warm gain of 85 ms exceeds the previous 34 ms difference on
this setup. It does not predict cold shader compilation time. The
52.3 ms peak at 80.243 s included 25.4 ms in the eye copy. There is
still scheduling time outside that call. Two longer pairs in opposite order at 79–100 s gave 59.57 → 59.54
submissions/s, p99 27.25 → 25.60 ms and peak 38.2 → 53.0 ms.
The first pair had no gap above 50 ms, the second had one after
the change. At 80.838 s, the 53.0 ms included 6.8 ms in the prior
render, 40.7 ms before the next tick (including 23.8 ms in the eye
copy), and 5.5 ms to draw. Average ready time in those two pairs
was 1707 → 1719 ms, with differences of −123 and +147 ms.

Across all eight starts, ready time averaged 1720 → 1659 ms with a
median of 1716 → 1641 ms. The 273 measurements on each side had
median latency 19.9 → 12.2 ms and mean copy cost 5.56 → 3.48 ms.
Gaps above 33.33 ms fell from 30/4294 to 18/4298. Gaps above 50 ms
rose from zero to two. The peak is worse in this sample despite the
improvement in p99. The counts are too small to establish a trend
for these rare events. Steady 60 FPS remains unverified.

With the pose fixed at 4.9 s and 83.9 s, forcing the original full
shadow draws and then restoring the shorter draws gave identical
9,008,000 half-float components per unresampled Silly picture. At
83.9 s, 1395 of 2070 instance submissions across shadow maps were
skipped. Across separate runs at that instant the terrain, road,
railway, crop, grass mask and active grass buffers matched.

One additional warm pair per scene with SIMULATION_ONLY=1 (including
the Concorde reference video hidden) compared the displayed canvas
before play and at 4.9 s. The initial solar and lunar view bytes,
exposure, airlight and screenshots matched in each pair. The later
screenshot RMS changes as fractions of full scale were 0.023% on
Silly-le-Long, 0.091% on Valensole, 0.008% on Royan and 0.010% on
Concorde. Terrain, roads, railways, crops, ice, grass masks and active
blade data matched. Mean submissions/s over the first five seconds
were 56.95 → 57.35, 60.01 → 60.05, 60.10 → 60.09 and 60.07 → 60.20
respectively. These rates are submissions, not screen presentations.
No page errors or invalid WebGL operations were reported.

## Modern Chrome, meter fences and terrain normals

Measured on Apple M3 Pro, ANGLE Metal, at 1000 × 800 CSS pixels,
DPR 2 and a fixed rendering ratio of 1.5 (1500 × 844 drawing buffer).
Measurements were sequential against frozen commit 31480f53. Chrome
for Testing 161.0.8219.4 Beta ran in isolated temporary profiles.
Chrome 159.0.8154.113 was also checked for compatibility.

Chrome 161's 48-byte eye copies took at most 0.1 ms, even when several
pictures had been submitted since the meter fence. Chromium restored
the readback shadow-copy fast path in commit
[a5925e01](https://chromium.googlesource.com/chromium/src/gpu/%2B/2d71ac1c4072a522c51f164d3d6ad3a19b6e607a).
The reported regression concerned Intel D3D11. These measurements on
Metal establish the observed browser difference, without attributing
every older-browser stall to that particular driver issue.
Trying to copy before another picture, waiting for the playback tail
fence and changing polling intervals did not improve the modern-browser
results consistently. Keep the existing asynchronous fence policy.

The remaining repeatable CPU costs at terrain preparation included
two 13.8–13.9 ms calls to Three's computeVertexNormals on the 66,049
vertex terrain. Direct packed-array access keeps triangle order,
area-weighted contributions, Float32 rounding after every addition
and the final reciprocal multiplication. The measured rolling join
fell from 16.9 ms to about 4.5 ms. Unsupported geometry uses Three.
Road batches share this path. Detached road preparation now yields
after surveying and uses a 2 ms soft budget between streets, leaving
more opportunities for rendering and meter delivery.

Across four warm pairs using the visible playback button at 79–84 s,
mean submissions/s rose from 59.16 to 59.44, mean p99 fell from
28.02 to 25.67 ms and gaps above 33 ms fell from four to one.
Mean first-draw time was 1621 versus 1611 ms. There were no gaps above
50 ms or WebGL errors in those short runs. Two Chrome 159 pairs
averaged 59.10 versus 59.47 submissions/s, with p99 30.95 versus
25.65 ms. Older-browser copy time remained noisy and sometimes worse.

A 21 s modern-browser pair crossed both replacements with identical
terrain, road, rail, crop and grass checksums at 99.9 s. Initial
screenshots matched exactly. Final screenshot RMS difference was
0.073% of full scale. Five-second Valensole, halo and Silly-le-Long
checks also preserved those data and initial images, with final RMS
differences of 0.156%, 0.013% and 0.026%. Registered reference imagery
was hidden. Same-input GPU meter checks matched. The normal tests
compare Float32 bit patterns directly against Three, including shared,
unused and collapsed vertices and recomputation after editing heights.

Constant 60 FPS is not established. The first long candidate run
contained a 111.7 ms interval around 86.7 s, including 106.8 ms in
rendering and a 0 ms meter copy. This isolated event needs separate
profiling. Its existence must not be hidden by the improved short-run
statistics. Rates here count submitted renders, not screen presentations.
TypeScript, 193 test files (1801 tests) and the embedded production
build passed. The build retains its existing chunk-size warnings.

The playback harness now records the existing meter fence's poll count,
time from successful signal observation to copy, and retained playback
fences at read and copy. These retained counts are bookkeeping and
do not assert how many images the GPU still has to execute. The harness
adds no fence polls of its own.

Repeating the 21 s comparison produced 59.81 versus 58.88
submissions/s, p99 23.2 versus 33.6 ms and maxima 31.7 versus 50.3 ms.
All eye copies still took at most 0.1 ms. The two long candidate runs
therefore do not demonstrate an overall playback improvement, despite
the reduced normal-calculation cost and better short-run percentiles.
Further render profiling is required before claiming stable 60 FPS.

## Cloud shadows along the viewing path — controlled diagnostic

Run scripts/perf/aerial-cloud-shadows.mjs with Vite and the same Chrome
environment as cloud-shadows.mjs. OUT optionally saves the displayed
comparison. This is a diagnostic only. The production renderer is unchanged.

At 120 m altitude, look horizontally along a 1.6 km segment under an
isolated 520 × 520 × 650 m cloud, with its base at 1000 m and the Sun
at zenith. Resolve the actual VolumetricCloudLayer density and the same
nine disc directions as the engine. With the cloud centred on the eye,
the path leaves its shadow. With a field offset of −600 m, both endpoints
are sunlit and the path passes through shadow.

Integrate the direct spectral source with spatial cloud transmission,
keeping the clear-sky multiple-scattering source identical in both
calculations. This isolates the error from using the eye's transmission
along the entire path. It is not a full reference solution for cloud
multiple scattering, nor a pixel comparison of the complete production
renderer's under-cloud blend. The distinction between single and multiple
scattering is also explicit in
[Bruneton's reference implementation](https://ebruneton.github.io/precomputed_atmospheric_scattering/atmosphere/functions.glsl.html).

Chrome for Testing 161.0.8219.4 on Apple M3 Pro produced these relative
L2 errors in XYZ radiance added by the air. Surface radiance is zero.

| Cloud field offset, m | Aerosol optical depth | Eye-weighted direct source | Endpoint interpolation | Eight path samples |
| --- | --- | --- | --- | --- |
| 0 | 0.03 | 23.512% | 9.612% | 1.012% |
| 0 | 0.14 | 11.136% | 4.639% | 0.511% |
| 0 | 0.50 | 3.999% | 1.759% | 0.222% |
| −600 | 0.03 | 7.945% | 7.945% | 0.613% |
| −600 | 0.14 | 3.797% | 3.797% | 0.280% |
| −600 | 0.50 | 1.452% | 1.452% | 0.092% |

Doubling the path quadrature from 1024 to 2048 intervals, the cloud-field
positions from 129 to 257 and each cloud ray from 256 to 512 samples
changed the radiance by less than 0.005%. This checks convergence, not
independent validation of the engine's optical properties or cloud shape.
A uniform-transmission control checks linearity with unchanged diffuse light.

![Controlled cloud-shadow radiance comparison](atmosphere-shadow-diagnostic.png)

Each row uses one adaptation value for all three patches, chosen as
the reference luminance, with the engine's photopic colour conversion
and eye response followed by sRGB encoding. The largest displayed
channel difference between eye weighting and the spatial reference is
7.8 levels out of 255. This is a visible controlled example. It does not
establish the visibility of the defect in existing recordings, where
surface light, scene contrast and adaptation can conceal it.

Endpoint correction misses a shadow entirely when both endpoints are
sunlit. Eight samples are promising in these six cases, but do not
establish a general error bound or temporal stability at moving edges.
The existing final angular atlas combines direct and multiple scattering.
Multiplying it by an averaged shadow transmission would also attenuate
the diffuse component. A rigorous correction needs separate contributions
and properly extinction-weighted path intervals. The existing ground
shadow map is limited to the neighbourhood below the deck, so it cannot
serve as a general 3D transmission field.

No production correction is enabled. No GPU playback-performance claim
is made for the diagnostic's CPU sampling trials. Demonstrating a
quality-preserving implementation at unchanged frame cost remains open.
The diagnostic and illustration do not run during normal playback.

## Trial separating direct aerial radiance from diffuse light

A production-shader prototype was tested against ea8b1be7. It retained
the original combined celestial radiance tile and added two equal-sized
tiles containing only direct Rayleigh and aerosol radiance, separately
for Sun and Moon. The existing multiple-scattering contribution was
unchanged. This reused the original 15-wavelength spectral integration,
phase functions and distance knots.

For the source selected by the ground-shadow map, eight viewing-path
intervals differenced cumulative direct radiance, multiplied by the
actual RGB path loss, before weighting each interval by cloud transmission
at its midpoint. Only the difference from eye-weighted direct light was
added. This preserved the existing diffuse/cloud-illumination blend.
Outside the ground map's spatial and below-deck validity range, the
correction faded back to eye transmission. The prototype did not add
a GPU readback or lower rendering resolution.

This is still an approximation. Differencing interpolated cumulative
radiance can amplify interpolation errors. Eight intervals do not resolve
every shadow edge. The current ground map is not a general 3D cloud
field. The clear-air spectral and ground-shadow GPU checks passed, and
TypeScript passed, but those checks do not establish the full corrected
path's accuracy. No claim of complete scientific validation is made.

Four sequential alternating comparisons in Chrome for Testing
161.0.8219.4 on Apple M3 Pro used Silly-le-Long at 79–84 s, visible
playback controls, DPR 2, ratio fixed at 1.5, 1000 × 800 CSS pixels
and the same 1500 × 844 buffer. Each version retained 394 decor objects,
397 ways and loaded terrain. No page errors or invalid WebGL operations
were recorded.

| Measurement | Baseline | Separated direct-light prototype |
| --- | --- | --- |
| Mean submitted renders/s | 60.14 | 56.82 |
| Mean p95 interval, ms | 20.15 | 27.35 |
| Mean p99 interval, ms | 21.60 | 32.75 |
| Largest interval, ms | 25.7 | 41.5 |
| Intervals above 25 ms | 1 | 64 |
| Intervals above 50 ms | 0 | 0 |
| Eye-copy maximum, ms | 0.1 | 0.1 |

The first candidate's ready time was 7389 ms, versus 1234 ms for its
baseline. Its first-use compilation contributed to that difference.
Subsequent candidate ready times ranged from 1184 to 1251 ms. The
warm candidate still had long frames, including a run at 56.43
submissions/s, p99 35.7 ms and maximum 41.5 ms. Thus cold compilation
alone does not explain the regression. The final angular atlas grew
from 11,194,000 to 33,582,000 bytes, excluding the unchanged intermediate
spectral table. Additional atlas fetches and per-fragment integration
were required for every fogged surface, including offscreen views.

The prototype was removed from active source because it fails the
unchanged-performance requirement. The production renderer remains at
ea8b1be7 behavior. A subsequent approach should evaluate the spatial
correction in a shared low-resolution directional/distance field, leaving
surface draws at a small fixed lookup count. Its accuracy, source
separation, invalidation with moving clouds and total GPU cost still
need measurement. This is a proposed direction, not a validated solution.

## Shared directional cloud correction — GPU field trials

Three prototypes precomputed a separate direct-light correction on the
GPU in a main-eye directional/distance field. Surface fog added the
correction with two bilinear texture fetches. The original diffuse
contribution and the combined clear-sky atlas remained unchanged.
The source was the Sun or Moon selected by the ground-shadow field.
Each field texel differenced direct-only cumulative Rayleigh and aerosol
radiance from the existing spectral terms over 16 intervals, restored
RGB path loss, weighted by cloud transmission and removed the original
eye-weighted direct contribution. There was no GPU readback in playback.

Sixteen distance knots used d = 1800 (i/15)^2 metres. Angular grids had
a duplicated azimuth meridian and the existing concentrated elevation
mapping. Every normal main-view render rebuilt the field, including
when clouds moved; offscreen work also requested it. No deliberately
stale cache, reduced scene resolution or disabled effect was used.
This is a prototype, not a fully validated physical implementation.

| Angular grid per distance | RGBA32F field bytes | Path integration L2 error | Half-cell interpolation L2 error |
| --- | --- | --- | --- |
| 65 × 33 | 549,120 | 1.094% | 5.424% |
| 129 × 65 | 2,146,560 | 1.087% | 2.855% |
| 257 × 129 | 8,487,168 | 1.087% | 2.536% |

These errors are relative to the correction field alone, not the final
image or its total atmospheric radiance. Path integration compares 16
against 128 intervals at the field knots. Interpolation compares
trilinear averages of the 128-interval field with 128-interval evaluation
at half-cell directions and distance coordinates. The test used the
engine's actual ground-shadow texture under an isolated cloud. It
shares spectral terms and shadow-map approximations, so it is a
self-convergence check, not an independent cloud radiative-transfer
reference. Large relative errors near correction zero crossings are
not a useful standalone quality metric and are not reported as image
errors.

On Chrome for Testing 161.0.8219.4 / Apple M3 Pro, sequential warm
pairs at 79–84 s on Silly-le-Long retained 394 decor objects, 397 ways,
loaded terrain, visible playback controls and the 1500 × 844 buffer.
The viewport was 1000 × 800 CSS pixels, DPR 2, fixed ratio 1.5.

| Grid | Warm pairs | Baseline / candidate submissions/s | Baseline / candidate mean p99, ms |
| --- | --- | --- | --- |
| 65 × 33 | 2 | 60.13 / 59.97 | 21.65 / 21.90 |
| 129 × 65 | 2 | 60.16 / 59.92 | 21.90 / 22.60 |
| 257 × 129 | 1 | 59.74 / 59.39 | 24.20 / 26.00 |

No interval exceeded 50 ms, page error or invalid WebGL operation was
recorded in those comparisons. First-use candidate ready times were
about 7.0 s, 6.8 s and 9.8 s respectively; subsequent small/medium
candidate starts were about 1.2 s. The startup samples include initial
shader use and are not controlled isolated compiler measurements.
The initially measured small-grid run that generated the field only
for reflection work was excluded from the playback table.

The shared field removes most of the sustained performance penalty
of per-surface integration. It does not yet satisfy unchanged quality
and startup performance. The persistent interpolation error when
angular resolution increases suggests distance interpolation and
shadow boundaries require further investigation. More importantly,
a main-eye directional field cannot in general be reused unchanged
by a displaced reflection probe or virtual mirror camera. Beyond
1.8 km, simply clamping the correction per unit loss is also not a
validated extension. These issues must be resolved before claiming
a rigorous shared correction for every view and distance.

All production-source prototypes were removed. Runtime behavior remains
unchanged. Only this report is published. A world-space field or
per-view integration of a shared spatial source field would address
the origin dependence, but their resolution, memory, invalidation and
GPU cost remain unmeasured.

## Spatial transmission sampled from each camera

A further prototype integrated the shared, world-anchored cloud
transmission map along each actual camera-to-fragment ray, including
translated viewpoints. Separate Sun-direct and Moon-direct angular
layers reused the existing spectral terms. Diffuse radiance stayed
unchanged. Cumulative direct radiance was differenced over path
intervals and weighted by transmission at interval midpoints.
Three's current cameraPosition supplied each integration origin.
No main-eye directional correction was reused for displaced views.

This experiment reuses the below-deck spatial transmission field with
height parallax; it is not a new fully volumetric irradiance field.
That existing field has a finite footprint, blends to the eye value
near its boundary and approximates height parallax with the source
centre. Those limitations remain relevant to scientific accuracy.
The experiment added no playback GPU readback.

A controlled GPU comparison used one isolated 520 × 520 × 650 m cloud
with base at 1000 m, eye altitude 120 m, and the Sun at zenith. Four
1.6 km horizontal rays began at local coordinates (0,0,0), (300,0,0),
(600,0,0) and (0,200,0). The first and fourth pointed east; the middle
two pointed west through the cloud shadow. Floating-point black
receivers isolated added atmospheric radiance. Identical clear-sky
multiple scattering was retained in all variants.

Sixteen intervals differed from 128 by 0.275% relative L2 over the
four resulting linear-RGB receivers. Four intervals differed by
1.085% of total radiance, or 11.31% of the correction alone. The
corresponding 16-interval correction-relative error is about 2.87%.
These are numerical convergence checks within the same engine model,
not independent physical validation. They do not validate the ground
field inside clouds, all slanted sources, or a full mirror scene.

Chrome for Testing 161.0.8219.4 / Apple M3 Pro measurements were
sequential, at 1000 × 800 CSS pixels, DPR 2, fixed ratio 1.5 and
1500 × 844 drawing buffer. Silly-le-Long ran from 79 to 84 s with
visible playback controls, 394 decor objects, 397 ways and loaded
terrain in each version.

| Variant | Pairs | Baseline / candidate submissions/s | Baseline / candidate mean p99, ms |
| --- | --- | --- | --- |
| 16 path intervals | 2 | 59.76 / 54.13 | 24.85 / 36.40 |
| 4 path intervals | 1 | 59.86 / 59.43 | 23.70 / 26.30 |

No interval exceeded 50 ms, page error or invalid WebGL operation was
recorded in those comparisons. Eye copies took at most 0.1 ms.
The first candidate ready times were about 10.3 s (16 intervals)
and 10.2 s (4 intervals); a subsequent 16-interval load was about
1.6 s. These include first program use and are not isolated compiler
measurements. The expanded angular atlas retains the extra
22,388,000 bytes of the earlier separated-direct prototype. Both
variants increase per-surface shader work in every fogged view.

TypeScript, the clear-air spectral GPU tests and existing ground-shadow
GPU tests passed. The shorter integration recovers much of the frame
rate but loses substantial correction accuracy, even in this controlled
test. The longer integration measurably reduces playback performance.
Neither meets the combined accuracy and performance requirement.

The prototypes were removed from active source. Runtime behavior is
unchanged. This report is the only published change. A camera-independent
3D source field plus efficient per-view integration remains an open
engineering task; these tests do not establish its impossibility or
its cost. Replacing the ground map with a voxel volume alone would not
remove the measured cost of per-fragment ray integration.

## Preintegrated cloud correction per camera

A prototype cached a separate all-direction correction atlas for each
camera object and reused it across that camera's surface passes.
The renderer intercepted fogged view draws, covering the main camera,
virtual mirror camera and reflection cube cameras. A frame serial
invalidated cached values on the next main-view render. Offscreen
rebuilds restored the previous render target, cube face and mip level.
The field used the actual camera's world position while sampling the
same world-anchored cloud-transmission map. Each surface needed two
atlas fetches, with no GPU readback in playback.

The same-camera texture was reused on repeat calls and distinct camera
objects received distinct render targets in a controlled GPU check.
On a five-second Silly-le-Long run, instrumentation reported nine
allocated camera targets, 884 field-build requests and 636 cache hits,
including setup. These counts establish actual use and reuse; they
are not isolated steady-state GPU timings.

The 129 × 65 angular grid was tried with 16 and 64 distance knots up
to 1.8 km. Sixteen midpoint path intervals integrated the direct-only
spectral terms and left the existing diffuse contribution unchanged.
The half-cell interpolation check from the shared-field experiment,
using 128 path intervals for the compared values, yielded:

| Distances | RGBA32F bytes per camera | Total for nine allocated targets | Correction-relative interpolation L2 error |
| --- | --- | --- | --- |
| 16 | 2,146,560 | 19,319,040 | 2.855% |
| 64 | 8,586,240 | 77,276,160 | 1.214% |

The 16-versus-128 interval convergence errors at the stored field
points were 1.087% and 1.195% respectively, relative to the correction
alone. These are self-convergence checks sharing the engine's spectral
terms and ground-shadow approximation, not errors of the complete
image or independent physical validation.

Chrome for Testing 161.0.8219.4 on Apple M3 Pro ran each measurement
sequentially at 1000 × 800 CSS pixels, DPR 2 and fixed ratio 1.5
(1500 × 844 drawing buffer). Silly-le-Long ran at 79–84 s with visible
controls, 394 decor objects, 397 ways and loaded terrain.

| Variant / pair | Baseline / candidate submissions/s | Baseline / candidate p99, ms |
| --- | --- | --- |
| 16 distances | 59.60 / 59.72 | 23.40 / 24.90 |
| 64 distances, first candidate use | 58.89 / 57.82 | 33.00 / 34.00 |
| 64 distances, warm | 58.59 / 58.89 | 32.60 / 33.70 |

No interval exceeded 50 ms, page error or invalid WebGL operation was
recorded in those comparisons. Eye copies took at most 0.1 ms. The
first 64-distance candidate became ready in 9683 ms, versus 1592 ms
for its baseline; the warm comparison was 1581 versus 1636 ms.
First-use timings include program compilation and all preparation.
They do not isolate a single compiler or atlas pass.

The short comparisons do not demonstrate a sustained frame-rate
regression, and per-camera caching resolves reuse of a main-eye
integration from displaced origins. They also do not demonstrate the
combined no-loss requirement. The denser field uses about 77 MB for
nine targets, still interpolates the correction with measurable error
and introduces first-use work. The prototype also inherited a 1.8 km
distance clamp and below-cloud ground-map approximation, with no
validated continuation for longer rays or cloud interiors. Spectral
path terms retain their original reference-altitude approximation;
per-camera atlases alone do not validate large camera height changes.
Temporal edge stability and long playback were not established.

TypeScript, existing clear-air spectral and ground-shadow GPU checks
passed. The production prototypes were removed. Runtime rendering
remains unchanged and only this report is published. A smaller field
with adaptive spatial/distance resolution or validated error-driven
refinement remains a possible approach, with accuracy, first-use cost
and total per-camera memory still to be demonstrated.

## Reducing per-camera atlas memory, interpolation and first-use cost

A further prototype grouped camera fields by exactly equal world-space
origin within the same frame. All-direction fields do not depend on camera
orientation, so cube faces at an identical origin can share one target.
Different origins retained separate fields. Old-frame origin keys were
cleared to avoid an unbounded cache as the observer moves. This is exact
origin sharing, with no snapping of camera positions or stale cloud data.

A five-second Silly-le-Long run allocated four camera targets instead
of the previous nine. Instrumentation recorded 743 build requests and
749 cache hits including preparation. At 129 azimuth samples, 65
elevations and 64 distances, signed log2(1+absolute radiance) in RGBA16F
halved each target to 4,293,120 bytes. Four targets totalled 17,172,480
bytes versus the previous nine RGBA32F targets' 77,276,160 bytes.
Allocator overhead, shadow maps and unchanged clear-air tables are not
included in those totals. Distinct test-camera targets and same-camera
texture reuse were checked.

Signed logarithmic values were decoded to linear radiance before
bilinear interpolation using explicit texel fetches. Interpolating the
encoded values directly would bias light transport. This added lookup
and decoding work on surfaces. The logarithm retained range but its
quantization error has not been independently bounded for every scene.

GPU self-convergence checks reused the isolated-cloud setup and
half-cell direction/distance comparisons from the preceding experiments.
Errors below are relative to the correction alone after decoding to
linear radiance.

| Variant | 16-versus-128 path intervals | Half-cell interpolation |
| --- | --- | --- |
| 129 × 65 angles, square distance knots, compact storage | 1.217% | 1.222% |
| Same count, distances concentrated at both ends | 1.528% | 1.247% |
| 129 × 129 angles, square distance knots | 1.214% | 1.044% |

The different distance mapping was not retained because it worsened
these errors. Doubling elevations makes each compact target 8,520,192
bytes, or 34,080,768 bytes for four. It reduces interpolation error
modestly. With 32 path intervals, path convergence improved to 0.362%
on that denser grid; interpolation remained 1.044%. These tests share
spectral and shadow-map assumptions, so they do not establish an
independent physical accuracy bound or validate all camera positions.

The fixed integration loop was replaced by a uniform-bounded loop to
test whether less compile-time expansion reduces first-use work.
This did not remove the long first-use load. Moving compilation under
a loader would change when it occurs, but would not itself demonstrate
a reduced total first-load cost; no such improvement is claimed.

Sequential Chrome for Testing 161.0.8219.4 / Apple M3 Pro checks used
the same Silly-le-Long 79–84 s segment, visible controls, 1000 × 800
CSS viewport, DPR 2, ratio fixed at 1.5 and 1500 × 844 drawing buffer.

| Variant | Baseline / candidate submissions/s | Baseline / candidate p99, ms | Baseline / candidate ready time, ms |
| --- | --- | --- | --- |
| Compact 129 × 65, 16 intervals | 59.11 / 58.47 | 26.6 / 31.2 | 1732 / 10519 |
| Compact 129 × 129, 32 intervals | 46.78 / 27.07 | 41.5 / 66.9 | 1587 / 10152 |

The second comparison ran in degraded conditions for the baseline too,
so it is not a clean estimate of normal production performance. It
provides no evidence that the larger candidate is free of a regression.
Its candidate recorded twenty intervals over 50 ms versus one in the
baseline. Eye copies still took at most 0.1 ms. Neither comparison
reported a page error or invalid WebGL operation. TypeScript passed.

Memory reduction is demonstrated in this scene. The tested variants
do not jointly establish unchanged image quality, unchanged playback
performance and reduced first-use latency. Production source was
restored and only these measurements are published. Shader warmup,
adaptive distance refinement and bounded linear-light quantization
remain to be validated; the renderer has not adopted an approximation
whose quality and cost are still unresolved.

## Adaptive path refinement inside per-camera atlas builds

A GPU prototype retained exact-origin camera sharing and compact signed
logarithmic storage from the previous trial. For each atlas point it
started with eight mandatory viewing-path intervals. It sampled cloud
transmission at each interval's quarter, midpoint and three-quarter
positions. Variation above 0.005 triggered bisection, bounded to five
levels. A small explicit stack processed intervals in eye-to-object
order. Accepted intervals differenced the same spectral direct-only
cumulative radiance and retained the diffuse source unchanged.
No CPU readback selected refinements in playback.

On the isolated-cloud diagnostic, the 64-distance, 129 × 129-angle
field had 0.694% correction-relative L2 difference from the same
field evaluated with 128 uniform path intervals. Its half-cell
interpolation remained 1.044%, because changing integration samples
does not refine the stored angular/distance grid. This self-convergence
test shares spectral tables and the shadow map. It is not independent
validation or an error bound for arbitrary cloud geometry.

The variation test is a heuristic. As a basic analytic counterexample,
put a fully opaque interval at normalized distances 0.019–0.021 in
an otherwise clear segment. All three probes in the first base cell
miss it. The rule accepts eight coarse intervals, predicting mean
transmission 1 instead of the exact 0.998. The 24 probes and the eight
base cells do not certify the absence of narrow shadows. This example
tests the estimator, not a physical cloud field. A rigorous adaptive
bound would need additional spatial information such as conservative
extinction/variation bounds or guaranteed minimum-feature coverage.

Chrome for Testing 161.0.8219.4 on Apple M3 Pro ran sequential
Silly-le-Long 79–84 s comparisons at the same fixed 1500 × 844 buffer,
1000 × 800 CSS viewport, DPR 2 and ratio 1.5, with visible playback
controls, loaded terrain, 394 decor objects and 397 ways.

| Variant | Baseline / candidate submissions/s | Baseline / candidate p99, ms | Baseline / candidate intervals above 50 ms |
| --- | --- | --- | --- |
| Adaptive, 64 distances | 60.12 / 20.06 | 22.20 / 101.60 | 0 / 55 |
| Adaptive, 16 distances | 60.08 / 39.29 | 20.60 / 44.10 | 0 / 0 |

Eye copies took at most 0.1 ms in the larger trial and were zero to
the timing precision in the smaller candidate. No page error or
invalid WebGL operation was reported. Ready times were 1260 versus
1171 ms for the first pair and 6992 versus 1141 ms for the smaller
new shader variant. These are individual samples, not controlled
compiler-cost measurements. The explicit adaptive traversal introduces
additional texture samples, stack accesses and divergent branches;
no GPU instruction breakdown was collected to apportion their costs.

At the unchanged four-target layout, 64 distances occupy about 34 MB;
16 distances occupy about 8.5 MB. Refining ray integration alone does
not reduce allocated atlas storage. Reducing the number of distance
knots is a separate quality tradeoff, so memory savings must not be
attributed to adaptivity. A smaller-grid convergence check was
inconsistent with the larger-grid result and is excluded from accuracy
claims until its diagnostic and estimator behavior are investigated.

The tested adaptive integration is rejected because of clear playback
regressions and lack of a certified narrow-shadow error bound. TypeScript
passed. Production source was restored. Only this report is published.
These results do not rule out an adaptive atlas layout or GPU work
compaction, which were not implemented or measured here. Neither a
memory reduction nor a quality-preserving speedup of an adaptive
per-camera atlas has been established.

## Adaptive atlas structure, the vgpu comparison and scenery workload

The public vgpu atmosphere source was inspected directly. Its
[haze march](https://github.com/vercel-labs/vgpu/blob/main/apps/docs/registry/examples/atmosphere/haze-march.wgsl)
integrates 32 distance intervals only as far as the visible terrain
depth (or the configured atmosphere range), with spatially and
temporally shifted sample positions. Its
[renderer](https://github.com/vercel-labs/vgpu/blob/main/apps/docs/registry/examples/atmosphere/renderer.ts)
combines those results with history, using a minimum new-frame blend
of 1/16 once history is valid. Camera/scene changes invalidate that
history. The inspected renderer also prepares its effects during setup.

The recent local prototypes precomputed all-direction fields at many
distances for multiple cameras. That work is not equivalent to the
demo's visible-depth correction. The demo demonstrates a different
allocation of work, not an unexplained performance impossibility.
Its temporal method is worth testing with depth, disocclusion and
moving-source validation. No equal-hardware, equal-scene benchmark of
both engines was performed, and these observations do not establish
a quality or scientific-accuracy ranking.

A genuinely nonuniform atlas layout was explored using binary spatial
subdivision in the direction/distance coordinate grid. Each leaf holds
eight RGB corners. All dense grid points inside a candidate leaf were
checked against trilinear reconstruction before accepting it. Failure
split the longest dimension. This exhaustive finite-grid check avoids
the earlier estimator's problem of accepting a cell after just a few
probes miss a narrow interior feature. It still cannot certify values
between the checked grid points or the physical cloud integration.

The reference field had 129 azimuth samples, 65 elevations and 64
distances. The zero-distance slice was excluded from subdivision.
The error threshold below is an absolute RGB-channel error expressed
as a fraction of the largest absolute correction channel in the
entire reference field, not a local relative error or an image error.

| Threshold | Internal and leaf nodes | Leaves | Estimated packed bytes | CPU construction |
| --- | --- | --- | --- | --- |
| 1% of peak | 5907 | 2954 | 330832 | 61.1 ms |
| 0.2% of peak | 23053 | 11527 | 1291008 | 83.4 ms |
| 0.05% of peak | 53473 | 26737 | 2994528 | 102.5 ms |

The dense RGB32F payload is 6,439,680 bytes (the actual dense RGBA32F
target has an extra unused channel). Estimates allocate 16 bytes per
internal node and 96 per leaf for unshared RGB32F corners. They exclude
GPU alignment, staging, resource overhead and a runtime lookup texture.
Maximum tree depth was 19. A surface lookup would have to locate the
leaf before interpolating its corners; that traversal was not benchmarked
on the GPU. These figures are storage estimates, not measured VRAM use.

This diagnostic constructed the tree after reading a dense GPU result.
The CPU durations exclude the readback and original dense integration.
Consequently it demonstrates spatial compressibility and a checked
finite-grid reconstruction criterion, not a cheaper per-frame build.
A production implementation needs GPU classification, allocation and
lookup, plus a bound or refinement strategy for values not yet computed.
The diagnostic was not placed in the playback path. No adaptive-layout
speedup or complete no-loss guarantee is claimed.

The published-playback optimization was also checked in the code and
network requests. SnapshotTerrain prefers playbackSrc and loads the
full survey on failure or on exploration. Silly-le-Long fetched its
playback.fb5a509fca68e4b89014.json road subset, with 397 ways reported
by the renderer. Its railway group currently has no separate
playbackSrc. PlaybackNetwork.compact keeps original data when selection
does not save bytes; the existence of an unshortened annex alone is
not evidence that the parallel-session optimization is missing.

Scenery is already instanced and culled per camera, including reflection
faces. Shadow passes preserve offscreen casters. An object absent from
the main image can still contribute to a mirror, reflection, shadow,
light measurement, audio or later frames, so deleting all such objects
would change the simulation. The retained original tree hierarchies
also support occlusion, picking and editing.

Five seconds of instrumented Silly-le-Long playback recorded about
52,600 ground-footprint calls (263 ms total) and 440 withTrees calls
(1110 ms including nested drawing). Ground cache misses were mainly
changes of the object's coordinates relative to the moving terrain,
not simply repeated calls with identical inputs. A cached footprint
sampling lattice was tried with all original samples and arithmetic
order preserved, but an alternating comparison did not show a CPU
gain: footprint time was 254.6 ms for 51,428 baseline calls and
263.9 ms for 49,503 candidate calls. That prototype was removed.

The retained optimization computes affine instance shadow bounds
from the transformed centre and absolute-matrix half extents instead
of transforming eight corners repeatedly. It retains the centimetre
rounding margin, full instance ordering, per-light frustum tests,
offscreen casters and all unculled/displaced fallbacks. Tests compare
the selected prefix with the old eight-corner calculation across
80 camera/transform combinations including shear and nonuniform scale.

Two instrumented short comparisons measured withTrees totals of
2363.2 ms across 879 baseline calls versus 2258.3 ms across 874 candidate
calls, about 3.9% lower time per call. This is inclusive CPU timing,
not an isolated GPU shadow cost. Mean submissions/s were 60.10 versus
59.87 and mean p99 intervals 21.95 versus 23.65 ms; no gaps exceeded
50 ms. Those small cadence differences do not establish an overall
frame-rate gain. TypeScript, 193 test files (1802 tests) and the embedded
production build passed, with the existing chunk-size warnings.

The actual road annexes contain 676 full-survey ways (381,732 bytes)
versus 397 playback ways (232,827 bytes), about 39% fewer file bytes.
The seven-line railway annex is 9,920 bytes. Explicit authored decor
objects are a separate collection; the network subset is not a blanket
filter for every category of scene object.

A further 21 s comparison crossing terrain replacements measured
59.99 versus 59.88 submissions/s, p99 22.3 versus 22.9 ms and maxima
30.7 versus 36.6 ms, with no gaps above 50 ms or WebGL errors.
The inclusive tree timing benefit is modest and does not by itself
fund the earlier atmosphere prototypes. Registered reference imagery
was hidden for separate five-second visual comparisons on Silly-le-Long
and Valensole. Initial screenshots matched exactly. Final RMS differences
were 0.029% and 0.043% of full scale. Terrain, roads, rails, crops and
grass data matched; same-input meter comparisons also matched.
This does not constitute a proof for every scene or exact timing path.

## Visible-depth correction and temporal accumulation

A screen-space prototype integrated direct-light correction from the
current camera to the visible surface reconstructed from its depth.
It used 32 equal path intervals, the original separated Sun/Moon direct
spectral atlas, the same world-anchored cloud-transmission map and the
same RGB extinction. A spatial hash plus a golden-ratio frame phase
moved each interval's sample between frames. The correction remained
in linear radiance and was added before the final eye response.
The existing diffuse contribution was unchanged.

Per-camera ping-pong buffers accumulated corrections with weight
1/min(frameCount,16). The playback prototype conservatively invalidated
history when the view, projection, scene time or exposure scale changed.
It therefore did not exploit history throughout moving playback. A
correct implementation for such playback needs reprojection and
validation of both the surface and lighting history. Here the local
world origin also shifts with the observer, so camera matrices alone
do not establish correspondence to previous geometry.

A one-pixel floating-point black receiver at 1.6 km was tested under
the isolated-cloud setup with the Sun at zenith. The reference used
256 midpoint intervals with no jitter. The same optical model and
shadow map were shared; this tests numerical convergence rather than
independent physical accuracy.

| Accumulated stationary frames | Relative correction L2 error |
| --- | --- |
| 1 | 1.337% |
| 4 | 0.316% |
| 8 | 0.0528% |
| 16 | 0.0146% |
| 32 | 0.0818% |

Error need not decrease monotonically for this jittered estimator
with a minimum new-frame weight of 1/16. One ray is not a bound for
all pixels or cloud fields. In a separate discontinuous-shadow test,
keeping history after moving the cloud field from offset 0 to −600 m
gave a positive first-frame correction while the new reference was
negative. Its error was about 440.5% relative to the new correction
alone. This is not a whole-image error, but it demonstrates why
unconditionally retaining history is unacceptable.

The first attempts to attach and reuse multisampled depth during a
draw reported framebuffer blit feedback errors and were excluded
from performance claims. A separate depth-producing scene pass
preserved final antialiasing and ran without WebGL errors, but doubled
scene work. A later prototype attached depth textures when the regular
finish and equidistant targets were created and enabled their depth
resolve. That shared existing depth without the extra scene draw,
while retaining the original four-sample surface antialiasing.

Sequential comparisons in Chrome for Testing 161.0.8219.4 on Apple
M3 Pro used Silly-le-Long at 79–84 s, visible controls, the same
1500 × 844 drawing buffer, 1000 × 800 CSS viewport, DPR 2 and ratio 1.5.

| Prototype | Baseline / candidate submissions/s | Baseline / candidate p99, ms |
| --- | --- | --- |
| Shared existing depth, full-size correction | 60.18 / 51.97 | 21.40 / 37.90 |
| Shared existing depth, half-size correction on each axis | 60.05 / 56.55 | 22.40 / 35.90 |

Neither corrected comparison had an interval above 50 ms, a page error
or an invalid WebGL operation. Eye copies took at most 0.1 ms. The
half-size effect is a diagnostic resolution experiment, not an accepted
equal-quality result. Its depth-edge reconstruction and thin geometry
were not validated. Rendering geometry and the final output retained
their original definition. Earlier measurements were discarded after
TypeScript found incorrectly specified blend properties: they measured
correction computation without correctly adding it to the final image.
The rows above were rerun with explicit additive RGB and preserved
alpha blend factors. The separate-depth performance trial had the same
composition defect, so its original numbers are not retained as a
validated correction result.

The prototype only integrated the main perspective source camera.
It did not establish corrected mirror and reflection views or the
full cube-projection path. Adding correction after the composed scene
also needs correct treatment of transparent surfaces and cloud
transmission; an opaque first depth alone does not provide that.
The extra direct atlas and full-size RGBA32F histories were retained
for numerical diagnostics, so these trials are not a memory optimum.
TypeScript passed.

All production changes were removed, including the experimental
visible-air class. Only these findings are published. The stationary
result supports the demo's temporal approach, but no quality-preserving
60 FPS implementation is established. Sharing resolved depth is
demonstrably cheaper than a second scene pass. Reprojection in the
moving coordinate frame, validated history rejection, composition of
transparency and per-view coverage remain necessary engineering work.

## Reprojection and history rejection in moving views

A screen-space prototype reprojected each current visible endpoint
through the previous view-projection matrix. It accounted for the
engine's moving local frame by translating the current point by
previous terrain origin minus current terrain origin before projection.
Each camera retained its own matrix, inverse matrix, origin and history.
History radiance was rescaled by the ratio of current and previous
relative exposure scales. A changed medium, terrain patch or selected
celestial source reset the history. Playback time and camera motion
alone no longer unconditionally reset it.

The prototype rejected history outside the previous image, behind
its camera, at invalid depth, at inconsistent reconstructed positions
or after a sufficiently large difference from the current correction.
History textures used nearest filtering to avoid interpolating depths
from unrelated surfaces. This is not a full treatment of silhouettes
or a four-neighbour reconstruction. The current correction was still
integrated to the actual visible depth, using the existing spectral
direct atlas and cloud-transmission map. Diffuse radiance was unchanged.

A fixed 2 cm reconstructed-position threshold rejected a controlled
small turn despite a continuous receiver. A precision-aware trial
reconstructed old points with depth perturbed by ±1.1920929e-7 and
used twice the larger world-space deviation, with a 2 cm minimum.
This is an estimated numerical tolerance, not a certified geometric
visibility bound. At 1.6 km it also accepted a 10 cm receiver-depth
change. Acceptance alone does not demonstrate a visible artefact,
but depth precision prevents a universal claim of reliable rejection.

The isolated-cloud one-pixel floating-point diagnostic retained
history for a fixed view, a camera translation of 1 cm, a turn aimed
1 cm off centre at 1.6 km, and a consistent 1 cm local-origin shift.
It rejected a receiver-depth change from 1600 to 1200 m and a large
change of the eye's cloud transmission. These tests are small controlled
cases, not validation of all playback motion, mirrors or thin geometry.

Three integration policies were compared. The 32-interval version
required old/current correction agreement within 5%. An 8-interval
version reduced current-frame work with the same heuristic. A third
version initially evaluated eight intervals when history was available,
then recomputed 32 if depth was inconsistent or the correction differed
by more than 1%. It retained history only within that tighter threshold.
Neither radiance threshold is a scientific error bound. Endpoint
correspondence does not prove that the entire ray's cloud lighting
has remained unchanged. Rejecting history according to a noisy current
estimate may also alter the estimator's bias and variance.

On the fixed receiver, the eight-interval version differed from the
256-midpoint reference by 1.727% after 16 frames and 0.846% after 32.
The fallback version differed by 0.569% and 0.489% respectively. After
a discontinuous cloud-shadow change, it immediately replaced stale
history, giving 0.417% correction-relative error in that test, versus
440.5% for the earlier unconditional history. Those values concern the
correction alone and share the engine's optical model and shadow map.
They do not establish whole-image accuracy or a universal error bound.

Sequential Chrome for Testing 161.0.8219.4 / Apple M3 Pro comparisons
used Silly-le-Long at 79–84 s, visible playback controls, 1000 × 800
CSS pixels, DPR 2, ratio fixed at 1.5 and the same 1500 × 844 buffer.
The 32-interval policy was repeated in opposite version order.

| Policy | Pairs | Baseline / candidate submissions/s | Baseline / candidate p99, ms |
| --- | --- | --- | --- |
| 32 intervals with reprojection | 2 | 60.02 / 56.82 | 22.30 / 34.05 |
| 8 intervals with reprojection | 1 | 60.07 / 59.92 | 22.30 / 21.70 |
| 8 intervals with 32-interval fallback | 1 | 60.16 / 54.28 | 22.40 / 35.70 |

No compared run reported a page error or invalid WebGL operation.
None contained an interval over 50 ms; eye copies remained at most
0.1 ms. The prototype maintained full effect resolution and surface
antialiasing. It still computed a fresh current-frame correction, so
history reuse primarily improved variance; it did not eliminate that
integration. TypeScript passed for the final prototype.

The controlled cases demonstrate motion-aware reprojection and rejection
of large discontinuities. They do not establish reliable rejection for
all disocclusions, small depth changes, moving occluders, transparent
surfaces, spatially changing clouds or every camera path. The eight-
interval policy retains cadence in the short test but loses precision.
The fallback restores some precision at a clear playback cost. No
policy satisfies all requested quality and performance requirements.
The main-view prototype and its experimental class were removed from
active source. Runtime rendering is unchanged; only these findings are
published. These results do not prove that a better reprojection and
error-control method is impossible.

## Linear-distance history and reuse of fallback integration work

A further prototype stored linear camera-to-surface distance in history
alpha, instead of projected depth. The old world point was reconstructed
from the previous view direction, previous eye and that stored distance.
Local-origin translation, exposure rescaling, nearest history sampling
and separate camera histories were retained. This avoids applying an
ill-conditioned depth inverse to the stored historical value. It does
not improve the precision of the current projected depth buffer.

Geometry rejection moved before expensive integration. An already
invalid history requested 32 intervals directly. This removed a redundant
32-interval evaluation on some invalid-history paths in the prior trial.
A geometrically consistent history used eight intervals to check the
current correction and only requested 32 when the radiance discrepancy
exceeded the existing 1% heuristic. The radiance threshold was not promoted
to a certified error bound.

With only a tight Float32 linear-distance tolerance, the controlled
10 cm receiver-depth change at 1.6 km was rejected. However, the small
camera turn and consistent 1 cm local-origin shift also failed validation.
Adding a tolerance derived from the current depth reconstructed at
±5.9604645e-8 restored the origin-shift history but accepted the 10 cm
change again; the turn still failed. Fixed-view and 1 cm translation
history was retained, while the 400 m depth change and large lighting
change were rejected in both versions. These are one-pixel controlled
cases. Acceptance of a small changed depth is not itself proof of a
visible error, but neither trial establishes a reliable distinction
between disocclusion and numerical uncertainty. The earlier conclusion
about the current depth buffer remains relevant even with improved
historical storage.

A second change cached the eight cumulative direct-radiance endpoints
computed by the coarse evaluation. Every fourth endpoint of the 32-step
fallback is at exactly the same binary fraction of the same ray. Reusing
those values reduces fresh cumulative evaluations from 40 to 32 on a
coarse-then-fallback path. The 32 cloud-transmission samples were still
freshly evaluated because the coarse jitter locations differ. The cache
used eight shader-local vec3 values and conditional indexing. Controlled
history acceptance flags and radiance-discrepancy outputs matched the
non-cached variant on the same cases. No atlas, output resolution or
surface antialiasing reduction was used.

Sequential Chrome for Testing 161.0.8219.4 / Apple M3 Pro comparisons
used Silly-le-Long at 79–84 s, visible playback controls, 1000 × 800
CSS pixels, DPR 2, ratio fixed at 1.5 and a 1500 × 844 drawing buffer.

| Variant | Baseline / candidate submissions/s | Baseline / candidate p99, ms | Baseline / candidate maximum, ms |
| --- | --- | --- | --- |
| Linear history, early geometry rejection | 59.70 / 54.10 | 22.40 / 38.20 | 32.70 / 38.50 |
| Current-depth tolerance and reused cumulative endpoints | 60.11 / 53.30 | 20.90 / 37.60 | 23.20 / 43.90 |

Both comparisons had no interval over 50 ms, page error or invalid
WebGL operation. Eye transfers remained at most 0.1 ms. These are
single short pairs, so their small difference is not evidence that
endpoint caching itself is slower. They demonstrate no overall speedup
or restoration of 60 FPS. Shader-local arrays, branches and changed
register pressure may offset saved evaluations, but no GPU instruction
profile was collected to attribute the costs. TypeScript passed.

The variants remain screen-space main-view experiments. They do not
validate transparency, every reflection camera, all moving occluders,
shadow changes or spatial cloud histories. Endpoint depth agreement
still cannot certify unchanged lighting along the full path, and the
1% current-estimate test remains stochastic and heuristic. No universal
history-rejection reliability claim or quality-preserving playback
speedup is established. All production changes were removed, including
the experimental class. Only these findings are published. Obtaining
more reliable current-frame surface information and validating path-light
changes remain unresolved, as does a GPU-efficient selective fallback.

## Writing precise current-frame metric distance

The precision problem was isolated from history handling. With Vite
running, run scripts/perf/current-depth-precision.mjs with the same
PROFILE_ORIGIN, PLAYWRIGHT_MODULE and CHROME_PATH variables as the other
GPU diagnostics. It draws an opaque plane large enough to cover all
four samples of a one-pixel target. The near/far planes are 0.1 m and
100 km. An extra RGBA32F output stores interpolated view-space distance
and its second moment. A separate diagnostic pass samples the actual
resolved DepthTexture. CPU reconstruction uses the camera's inverse
projection. The script asserts finite positive metric values and a
relative/absolute metric error threshold, and rejects WebGL errors.

Chrome for Testing 161.0.8219.4 / Apple M3 Pro produced these signed
errors in metres. They concern this camera and controlled receiver;
they are not universal errors for every near/far plane or scene.

| Actual distance, m | Direct Float32 metric error, m | Reconstructed projected-depth error, m |
| --- | --- | --- |
| 1 | 0 | 0.0000002983 |
| 100 | 0 | −0.0032451 |
| 1599.9 | −0.00009766 | 1.3213524 |
| 1600 | 0 | −0.3053982 |
| 1600.01 | 0.00000977 | −0.3153982 |
| 10000 | 0 | −0.2923523 |

This confirms that a direct metric output can distinguish the small
changes that projected-depth reconstruction lost in the earlier tests.
It does not remove all floating-point or interpolation errors. The
isolated script uses a single coherent opaque surface, not a mixed
silhouette, transparent foreground or every displaced material.

An engine prototype added a second colour attachment to the normal
finish and equidistant targets, retaining their four-sample surface
antialiasing. Fog-enabled opaque materials wrote metric distance and
squared distance in the ordinary draw. Non-fog and transparent draws
were excluded from that attachment. The temporal pass reconstructed
the ray direction from the projected depth but used metric distance
for its length. It retained linear-distance history and early geometry
rejection from the previous trial.

The initial RGBA32F controlled trace preserved history for the fixed
view, small translation, small turn and consistent local-origin shift,
while rejecting the 10 cm receiver-depth change at 1.6 km, the larger
depth change and the lighting change. Later diagnostic variants, including
a compact RG32F attachment and changes to diagnostic target setup,
reported framebuffer feedback and missing-output errors. A subsequent
RGBA diagnostic setup also failed. Therefore the initial trace is
preliminary and is not treated as reproducible validation of the whole
engine integration. The independent published precision script passes
and establishes the metric-distance principle without these engine hooks.
The smaller format must not be declared unsupported by the GPU on the
basis of those unresolved integration/diagnostic errors.

Sequential Silly-le-Long 79–84 s workload measurements in Chrome 161
used the same 1500 × 844 drawing buffer, 1000 × 800 CSS viewport,
DPR 2, ratio fixed at 1.5, visible controls and original antialiasing.
The main playback runs reported no page errors or invalid WebGL
operations, but their timing alone cannot validate attachment contents.

| Attachment trial | Baseline / candidate submissions/s | Baseline / candidate p99, ms |
| --- | --- | --- |
| RGBA32F metric and second moment | 59.94 / 42.41 | 22.30 / 37.80 |
| RG32F compact metric and second moment | 59.74 / 45.07 | 22.90 / 34.30 |

Neither pair had an interval above 50 ms; eye transfers remained at
most 0.1 ms. Candidate first ready times were 7674 and 2291 ms,
versus 1183 and 1175 ms. These are individual samples, not isolated
compiler measurements. The comparisons demonstrate no performance-free
integration, and are not accepted equal-quality rendering results.

An RGBA32F attachment costs 16 bytes per pixel before multisample
storage; RG32F costs eight. At a nominal 1500 × 844 size, a resolved
RGBA32F texture plus a four-sample renderbuffer would be about 101 MB,
or about 51 MB for RG32F, excluding allocation overhead and other
passes. Actual driver allocation was not measured. The second moment
can identify some mixtures of distances, but cancellation and finite
precision mean it is not a universal silhouette or coverage proof.

TypeScript passed after the material typing was corrected. All engine
prototypes, new hooks and experimental classes were removed. Runtime
rendering remains unchanged. The retained change is the standalone
precision diagnostic and this report. Improved current-depth precision
is demonstrated on an isolated GPU test; reliable rejection, lower
fallback frequency, transparent/multisample-edge correctness and an
unchanged-performance engine implementation are not established.


## Isolating metric-distance cost and resolving the WebGL diagnostic errors

The preceding 42–45 submissions/s measurements include the temporal
correction and its extra resources. They do not measure metric-distance
output alone. A follow-up removed the correction, restored the original
aerial-volume layout and removed the extra resolved depth texture. Only
the RG32F distance/second-moment attachment and its material hooks remained.
No effect, resolution, decor or multisample coverage was reduced.

Two sequential pairs on Chrome for Testing 161.0.8219.4, Apple M3 Pro,
used Silly-le-Long 79–84 s, a 1000 × 800 CSS viewport, DPR 2, ratio 1.5,
a 1500 × 844 drawing buffer, visible playback controls, 394 decor objects
and 397 ways. The second pair reversed the order.

| Pair | Baseline / metric submissions/s | Baseline / metric p99, ms | Baseline / metric ready, ms |
| --- | --- | --- | --- |
| Metric first | 60.15 / 55.72 | 22.30 / 37.30 | 1165 / 7347 |
| Baseline first | 59.95 / 58.09 | 22.30 / 34.90 | 1175 / 1393 |

All four measured playback windows reported zero intervals above 50 ms,
zero invalid WebGL operations and no page errors. The candidate's worst
intervals were 40.1 and 37.3 ms. These short runs establish a regression
in these conditions, not constant 60 FPS or isolated GPU instruction
costs. Allocation, bandwidth, resolve and material-program changes are
part of this experiment. They do not establish that the `length`
instruction alone explains the penalty. The first candidate ready time
also includes first-use compilation; startup samples are not a controlled
cold-cache average. The RG32F integration is therefore rejected.

The controlled fixture exposed two different WebGL failures. A depth
capture drew while a sampled texture was attached to the destination.
The fixture needs separate source/destination targets and exclusion of
recursive/unrelated render calls. Separately, a draw enabled colour
attachment 1 while its active shader program had no metric output. The
old global shader-chunk mutation was not a reliable way to obtain a new
variant for already compiled materials. Pausing the host alone did not
fix the latter failure.

Local `onBeforeCompile` injection, a distinct `customProgramCacheKey`
and `needsUpdate` produced the expected metric output. Nonparticipating
materials must disable the second draw buffer. The corrected controlled
trace preserved history for a fixed view, translation, rotation and a
consistent origin shift, and rejected the 10 cm receiver-depth change at
1.6 km, the larger depth change and changed illumination, without WebGL
errors. This remains a controlled prototype result, not a proof for all
engine materials, transparent surfaces or mixed MSAA edges.

The retained regression `scripts/perf/current-depth-material.mjs`
first compiles a stock fog material on a single-colour target, then
installs a local metric variant and renders it into four-sample RG32F.
It checks the actual distance values, WebGL errors and that the global
fog chunk remains unchanged. It uses separate targets for depth sampling.
It does not publish the rejected engine integration or turn off shader
validation.

A different storage strategy was also checked in
`scripts/perf/current-depth-precision.mjs`.

```sh
REVERSED_DEPTH=1 METRIC_OUTPUT=0 node scripts/perf/current-depth-precision.mjs
node scripts/perf/current-depth-material.mjs
```

Use the same `PROFILE_ORIGIN`, `PLAYWRIGHT_MODULE` and `CHROME_PATH`
settings as the other browser diagnostics. Reversed depth explicitly
requires `EXT_clip_control`; this test fails if the capability is absent.
It uses a Float32 depth texture, four samples and one colour attachment.
With `METRIC_OUTPUT=0`, neither metric distance nor its square is written.
It samples the resolved depth texture in a separate pass and unprojects
with the camera's actual inverse projection matrix, using its reversed
0–1 convention. It does not substitute fragment depth for resolved depth.

| Receiver distance, m | Conventional depth reconstruction error, m | Reversed Float32 depth error, m |
| --- | --- | --- |
| 1 | 0.0000002983 | 0.0000000002924 |
| 100 | −0.0032451 | 0.00001442 |
| 1599.9 | 1.3213524 | 0.00018550 |
| 1600 | −0.3053982 | 0.00020322 |
| 1600.01 | −0.3153982 | 0.00007529 |
| 10000 | −0.2923523 | 0.00140571 |

The conventional test uses the previous UnsignedInt depth texture.
Both use near 0.1 m and far 100000 m and a single opaque plane covering
all four samples. On the central ray axial depth equals metric distance.
Elsewhere, an implementation must recover the full view-space position
before taking its length. Reversed Float32 depth provides sufficient
precision for this controlled 10 cm distinction without an additional
metric colour attachment. It still needs a sampled depth allocation and
resolve when the original pass did not have them. Its complete-engine
cost has not been measured.

Enabling it globally would also require adapting the explicit cloud
depth writes, lens depth reconstruction and oblique near-plane clipping
of mirrors and water reflections. Their current formulas assume the
conventional depth convention. This change is not enabled merely on the
basis of a central opaque-plane test. Motion, silhouettes, transparency,
wide-angle views, reflection cameras, fallback hardware and equal-quality
playback performance remain integration requirements.

The accepted changes are the two reproducible diagnostics and this
report. Production rendering source is identical to the task's baseline.
No atmospheric coefficient, light transport model, image quality setting
or runtime workload changes. The WebGL regression is reproducible and
the alternative precision result is demonstrated; an equal-performance
production implementation and constant 60 FPS are not established.

Both retained browser diagnostics passed on the GPU above, including the
one-colour reversed-depth mode and explicit `getError` checks. JavaScript
syntax checks and `git diff --check` passed. The full `npm test` run passed
559 files and 7514 tests. These checks do not substitute for the pending
complete-engine integration and quality/performance comparisons.

## Reversed depth with Float32 allocated to sampled depth

The engine now requests reversed depth on Three r185.1. It retains the
conventional path when `EXT_clip_control` is unavailable or Float32 cannot
preserve the original multisample coverage. Format support is checked once
per context through the [internal-format sample query](https://docs.gl/es3/glGetInternalformativ).
No sample count or display resolution is reduced to enable this path.

Float32 replaces the existing sampled depth textures of cloud pictures
and the lens/depth-of-field pass. Unread targets keep their original depth
format **and resolve policy**. A later draw may still depth-test against
an earlier draw into the same target, even without sampling a depth texture.
The GPU regression checks this multi-draw occlusion explicitly.

This allocation policy matters. Eager Float32 for every owned target
regressed the long Maffliers workload. In a controlled comparison with the
same adapter, all-Float32 submissions/s were 48.93 and 48.86, versus 49.95
and 50.54 when unread targets kept their original storage. That eager
variant is rejected. The accepted version adds no metric colour attachment,
second-moment output, extra scene draw or photometric CPU readback. A future
current-depth consumer must explicitly request precise resolved storage
before drawing; that optional configuration is exercised by the GPU test.
Its whole-scene cost must be checked when such a consumer is introduced.

Explicit cloud depth writes use `clip.z / clip.w`, with zero at the far
plane, on the reversed path. Solar/lunar discs likewise remain at the far
plane, so terrain beyond their display proxy still hides them. Camera
conventions are established before CPU culling, including first-use cube
cameras and copied/narrowed views. Thermal background rays use the matching
far-plane coordinate. The atmospheric coefficients and transport model,
cloud density/march settings, optical calibration and geometry are unchanged.

Mirror and water cameras establish the convention before constructing the
oblique near plane. With reversed near `z=w` and far `z=0`, the new projection
row is `row4 - plane/dot(plane,q)`, where `q` is the opposite far corner
unprojected through the original inverse matrix. The inverse projection is
updated after clipping. The conventional branch retains its previous formula.

Lens reconstruction retains finite near/far planes. Its reversed equation
is `near*far / (near + depth*(far-near))`, avoiding cancellation between large
nearly equal terms. This is axial lens distance. Future atmospheric path
sampling must recover the full view-space position and its length, especially
for oblique cameras. Focus, aperture, focal length and gather taps are unchanged.

The shared adapter also addresses r185 compatibility issues and must be
rechecked when upgrading Three.

- Native reversed sorting reverses whole render lists, including explicit
  render order, group order and material groups. The custom comparators
  compensate those keys while retaining correct geometric depth order.
  Without this, Silly-le-Long's headlight/layer composition visibly changed
  despite valid shaders and near-60 submissions/s.
- The native depth-function table complements Always/Never and Equal/NotEqual
  as well as reversing inequalities. Numeric depth-state calls are adapted
  so these retain their declared semantics. The cloud march must still draw
  every covered sample.
- The native polygon-offset slope factor is already reversed, but its
  constant units are not. A renderer-context hook corrects only the units.
  No per-material draw hook or material mutation is required. Hooks are
  renewed with context state and the context hook is removed on disposal.
- The hardware PCF branch needs reversed shadow-bias and far-frustum
  handling, as the other shadow branches already have. Its guarded chunk
  correction is installed before programs compile. Directional and spot
  shadow fixtures match the conventional image exactly.

### Reproducible GPU checks

With Vite and the browser/module environment variables used above:

```sh
node scripts/perf/reversed-depth.mjs
REVERSED_DEPTH=1 node scripts/perf/cloud-depth.mjs
node scripts/perf/cloud-depth.mjs
```

The first script tests conventional, reversed, missing-extension and
insufficient-Float32-coverage modes. It checks opaque/transparent/group
order, transparent geometric order, multi-draw depth retention, actual
mirror/water clipping, a distant foreground hiding a disc, lens reconstruction,
thermal rendering, PCF shadows and depth-target resizing. Unread main depth
retains its original format. An explicitly requested current-depth target is
verified as `DEPTH_COMPONENT32F` with four samples on the reversed path.
Both emulated fallbacks retain conventional depth and four samples. State
reinstallation and original-resource restoration are also covered by unit tests.
Cross-device context migration is not established by these checks.

Engine-hook fixtures import Three through `render-test-three.mjs`, served
by Vite, so the renderer and engine hooks share one shader-chunk registry.
The raw build URL alongside Vite's optimized Three creates two registries
and can silently omit the hook being tested.

On Chrome for Testing 161.0.8219.4 / Apple M3 Pro, the actual GPU lens
reconstruction produced the following errors. Expected distances come from
opaque receiver geometry, not another depth reconstruction. Near is 0.1 m
and far 100000 m.

| Axial receiver distance, m | Conventional GPU lens error, m | Reversed Float32 GPU lens error, m |
| --- | --- | --- |
| 0.8 | 0.0000004292 | −0.0000000477 |
| 1.6 | −0.0000000954 | −0.0000000954 |
| 3.2 | 0.0000031471 | −0.0000001907 |
| 800 | −0.3375244 | 0.0000610 |
| 1600 | −0.7052002 | 0.0002441 |
| 3200 | 1.5217285 | 0.0002441 |

These differ from the earlier CPU-double inverse-matrix results because
this fixture evaluates the real single-precision lens shader. Near lens
images matched exactly. The distant lens image's normalized RMS difference
was 0.0000923, maximum 0.0014205, with the more accurate input. Thermal image
RMS was 0.0000107 with deterministic/noiseless fixture settings. Both fallback
modes reproduced the conventional results. Foreground, background and
covered-source checks passed in both cloud renderers, with no WebGL errors.

### Whole-scene checks

The baseline is `9f846c23`. Comparisons use the same GPU and Chrome, 1000 ×
800 CSS viewport, DPR 2, pinned ratio 1.5 and 1500 × 844 drawing buffer, with
visible playback controls and original effects/antialiasing. GPU workloads
run sequentially, away from builds and unit tests. Reference photographs/videos
are explicitly hidden for simulation-only comparisons.

The playback harness now sets both the held ratio and its configured maximum.
A return to a still previously restored the display maximum despite the held
measurement ratio. Long Maffliers trials that ended at ratio 2 were rejected
and repeated with the corrected fixture. The engine's resolution settings are
not changed by this harness correction.

The accepted long Maffliers comparisons, in alternating order and at fixed
ratio 1.5, reported the following nominal 21 s windows (the recording's player
clock ends slightly earlier).

| Pair | Baseline / candidate submissions/s | Baseline / candidate p99, ms | Baseline / candidate maximum, ms | Baseline / candidate intervals >50 ms |
| --- | --- | --- | --- | --- |
| Baseline first | 50.15 / 50.41 | 39.0 / 38.8 | 50.0 / 51.6 | 0 / 1 |
| Candidate first | 47.04 / 50.54 | 44.8 / 40.8 | 69.6 / 45.9 | 7 / 0 |

The final simulation-only Silly-le-Long 79–100 s pair reported 59.601 /
59.594 submissions/s, p99 23.8 / 24.7 ms and maxima 35.5 / 37.2 ms
(baseline / candidate). Neither run had an interval above 50 ms, a page
error or an invalid WebGL operation. Ready times were 1612 / 1584 ms.
These samples support unchanged throughput in the tested conditions,
not a claim that every interval is below 16.67 ms.

Final simulation-only captures at the fixed ratio retained identical
terrain/roads/railways/crops, vegetation masks, solar/lunar table hashes
and original sample counts. Normalized full-image RMS was 0.000300 for
Silly-le-Long, 0.0000781 for halos, 0.000680 for Maffliers and 0.000940
for the wide rainbow view. Initial captures matched pixel-for-pixel after
display quantization. The wide trial includes the transition through the
85-degree cube view.

Reproduce the moving comparison with a baseline source tree served by
Vite alongside the current source, plus the same browser environment
variables as the other diagnostics.

```sh
ROOTS=/perf-out/before/src,/src SIMULATION_ONLY=1 WAIT_READY=1 DPR=2 RATIO=1.5 START_MS=79000 PLAY_BUTTON=1 SCENE_HEIGHT=800 SECONDS_PLAYED=21 node scripts/perf/playback.mjs observer-silly-le-long
```

No consistent regression remains with targeted allocation. The second
baseline is noisier, so its difference is not claimed as a speedup. Maffliers'
existing slower sections and occasional long frames are not eliminated.

All checked geometry/mask hashes, solar/lunar tables and sample counts match
between versions. Same-input photometry checks match exactly. Small final-image
differences include floating-point depth changes and asynchronously refreshed
lighting/procedural effects. No lost surfaces, missing headlight beams, altered
cloud occlusion or reduced edge coverage were found in the checked scenarios.
An initial multi-scene capture sequence timed out waiting for Maffliers' eye
settlement; the isolated repeat completed. That failed sequence is excluded
from timing comparisons and does not establish a general startup guarantee.

Startup samples depend on browser/driver caches. During investigation, the first new
halo shader variants made one ready sample 3019 ms versus 1109 ms; later
alternating samples were 808–943 versus 821–830 ms. No controlled OS shader-cache
reset was performed, so neither the initial difference nor warm samples establish
equal fully cold compilation cost. Submission intervals do not establish every
GPU completion time or constant 16.67 ms frames on every platform.

This precision improvement does not itself validate temporal history at mixed
MSAA edges, transparent surfaces or disocclusions. No temporal atmosphere
correction is enabled here. Its next integration must request resolved current
depth and retain reliable history rejection, with its own performance comparison.

Validation: `npm run build` passed. The full unit suite exercised 560 files and
7523 tests: 7521 passed, while two reflection tests failed because their mocked
renderers omitted the newly consulted capabilities. After declaring conventional
depth in those two fixtures (no production change), the targeted rerun passed
all 21 tests in `WaterSystem`, `TreeInstances` and `DepthBuffer`. Thus every test
passed across the full run and corrected-fixture rerun; the entire suite was not
run a second time. Both cloud-depth modes and all four reversed-depth GPU modes
passed separately before the build and unit tests.

## Reversed Float32 depth for atmospheric history

The published renderer has reversed depth, with Float32 textures on sampled
cloud and lens targets, but still has no temporal atmosphere pass. Its unread
main scene depth remains unresolved. Consequently this investigation compares
an additional correction with the published approximation, rather than claiming
to accelerate an existing runtime history. All production prototypes below were
removed. Only explicitly invoked performance diagnostics are retained.

### Reproducible geometry and radiance checks

With Vite running and the browser environment variables used above, run:

```sh
node scripts/perf/atmosphere-history.mjs
```

The fixture uses the engine's spectral atmosphere terms and cloud-transmission
map, with a diagnostic atlas separating direct Sun and Moon contributions.
It retains their original knots and interpolation. The correction integrates
only the selected direct contribution, preserving the existing diffuse model.
Depth is resolved from the normal four-sample opaque draw as Float32; there is
no metric-distance MRT, second scene draw, CPU photometric read or reduced
resolution. The test readbacks are confined to diagnostics.

Histories are per camera and account for local-origin translation and exposure
rescaling. Two geometric policies are compared. The first stores linear ray
distance and reconstructs the historical sample at its actual texel centre.
The older experiment had instead combined a nearest sample with the continuous
projected UV's ray. Correcting that mismatch is necessary, but point-to-point
agreement still rejects motion along a continuous surface.

The second stores reversed projected depth in history alpha. Four historical
texels may be interpolated only when all are in bounds, non-background and
within a tight relative depth range. The predicted previous depth must match
that result. Its relative tolerance is `2^-20`, rather than the fixed D24-depth
quantum used in an earlier prototype. This is a tested heuristic, not a certified
bound for all matrix arithmetic, surface slopes, mixed MSAA pixels or materials.
A complete engine integration also needs coverage/transparency information.

On Chrome 161.0.8219.4 / Apple M3 Pro, near 0.1 m and far 100 km, an opaque
receiver at 1600 m gives the following 33 × 33 checks. Camera translation is
1 cm; the small turn aims 1 cm aside at the receiver. Fractions count final
history acceptance after both geometry and the radiance check.

| Controlled change | Linear-distance history | Coherent four-texel history |
| --- | --- | --- |
| Still view | 100% | 100% |
| Small camera translation | 0% | about 97% |
| Small camera turn | 0% | about 94% |
| Earlier endpoint/origin metadata perturbation | about 56% | 100% |
| Receiver moved 1 cm or 10 cm closer | rejected | rejected |
| Receiver moved 400 m closer | rejected | rejected |

A stable tilted plane is conservatively rejected by the four-texel policy:
its footprint exceeds the very tight coherence range. This policy does not
establish general motion reuse on terrain. The one-pixel checks separately
retain fixed-view/origin history and reject the small depth changes.

Geometry acceptance does not mean reduced integration. An eight-interval
estimate checks the current correction against history using the previous
1% radiance heuristic; disagreement requests 32 intervals. In the retained
centre-pixel still/motion cases, this fallback occurs even though the final
history is accepted: **40 cloud-transmission samples**, not eight. Reusing the
eight matching cumulative-radiance endpoints avoids duplicate direct-atlas
endpoint work, but the cloud jitter locations differ and must be resampled.
The diagnostic now reports the intervals actually evaluated, including this
fallback, separately from final history acceptance.

A 1024-interval reference estimates correction error; it is not an independent
radiative-transfer model or a certified error bound. Selected one-pixel cases
are also checked at 2048 and 4096 intervals. The still-view 1024/4096 difference
is about 0.021%, and the changed-light difference about 0.30%, of the correction.
The temporally accumulated still result differs by about 0.37% from the
1024-interval result. Fresh 32-interval changed-light results can differ by
roughly 8–10%. These percentages concern the direct correction alone, not the
whole image. A 1% estimate/history comparison therefore does not certify 1%
physical accuracy, particularly across a cloud-shadow discontinuity.

The transparent-layer counterexample inserts a 50%-opaque layer at 800 m
without changing opaque depth at 1600 m. The expected correction is the alpha
weighted sum of the two independently integrated paths. The endpoint-only pass
still accepts history and applies the full background correction; the tested
centre differs by roughly 35% from that mixed-path correction. This is a linear
correction-composition test, not a whole-image metric. More depth precision
cannot supply the missing layer composition.

### Whole-playback cost

The source baseline is `1b39fbd4`. Sequential, alternating Silly-le-Long
79–100 s comparisons use Chrome 161 /
M3 Pro, visible playback controls, hidden reference media, 1000 × 800 CSS pixels,
DPR 2, pinned ratio 1.5, 1500 × 844 drawing buffer, all original effects and
four-sample antialiasing. Geometry counts remain 394 decor objects / 397 ways.
The prototype preserves ordinary fog's total direct/diffuse contribution and
adds a direct cloud-weighting correction. Its main-view-only composition is
incomplete for transparency, reflections and cube faces, so its timings are
not accepted equal-quality integration results.

The first source-hook prototype retained total/Sun-direct/Moon-direct atlas
layers. Its key invalidated history on actual cloud-map or atmosphere-atlas
rebuilds, map placement, physical medium, source and terrain changes; it did
not rely solely on endpoint depth to infer unchanged path illumination.

| Pair | Baseline / correction submissions/s | Baseline / correction p99, ms | Baseline / correction maximum, ms | Baseline / correction intervals >50 ms |
| --- | --- | --- | --- | --- |
| Baseline first | 60.00 / 56.89 | 21.5 / 36.0 | 29.6 / 46.5 | 0 / 0 |
| Correction first | 60.00 / 57.01 | 22.0 / 35.1 | 28.9 / 52.7 | 0 / 2 |

Both pairs had no page error or invalid WebGL operation. Candidate ready times
were 6317 and 1203 ms versus 1222 and 1165 ms: first-use compilation/cache state
was not controlled. Across setup and playback, about two-thirds of correction
calls incremented the combined initialization/key counter (2430/3646 and
2434/3652). That counter included history replacement after resolution changes;
it was not a count of physical lighting changes. These are not per-pixel
rejection rates or counts limited to the measured playback window.

Depth allocation/resolve alone was also isolated, with no correction, histories
or extra atmosphere atlas. Its two alternating pairs gave 59.98 / 60.04 and
60.02 / 59.02 submissions/s; p99 was 21.8 / 21.7 and 21.9 / 33.3 ms. No interval
exceeded 50 ms; no page/GL errors occurred. The noisier second candidate means
these samples do not establish free depth resolution or a precise isolated GPU
cost. They do show that the full correction's repeated approximately 5% penalty
cannot simply be attributed to an expensive metric-distance MRT, which is absent.
An earlier depth-only attempt omitted an import, reported page errors and was
interrupted; all of its timings were discarded.

The retained playback harness can reproduce either experiment without editing
production modules. It installs the optional hook only on the configured source
root. The temporal hook preserves the normal runtime atlas and builds a separate
two-layer direct atlas from the same spectral terms. Two alternating checks of
this retained hook gave:

| Order | Baseline / diagnostic submissions/s | Baseline / diagnostic p99, ms | Baseline / diagnostic maximum, ms | Baseline / diagnostic intervals >50 ms |
| --- | --- | --- | --- | --- |
| Baseline first | 60.01 / 58.36 | 21.7 / 35.1 | 27.0 / 52.3 | 0 / 1 |
| Diagnostic first | 60.02 / 58.53 | 21.9 / 34.1 | 25.0 / 40.6 | 0 / 0 |

Both had no page error or invalid WebGL operation. Candidate ready times were
1135 ms in both, versus 1147 / 1152 ms. From play invocation to the final sample,
2473 of 3709 and 2479 of 3718 correction calls incremented that combined
initialization/key counter.
These CPU-side call counts are not GPU per-pixel rejection rates. The repeated
cadence regression rejects this integration; its difference from the earlier
source-hook variant is not attributed to an isolated optimization.

At the nominal scene resolution, two RGBA32F histories store about 40.5 MB,
a resolved Float32 depth texture about 5.1 MB and the extra two-layer direct
atlas about 22.4 MB, before driver overhead and other resources. No driver VRAM
allocation was measured. This prototype is not a memory optimum.

```sh
ATMOSPHERE_HISTORY_TRIAL=temporal ROOTS=/perf-out/history-base/src,/src SIMULATION_ONLY=1 WAIT_READY=1 DPR=2 RATIO=1.5 START_MS=79000 PLAY_BUTTON=1 SCENE_HEIGHT=800 SECONDS_PLAYED=21 RUNS=2 node scripts/perf/playback.mjs observer-silly-le-long
```

Use a baseline source snapshot matching this commit's unchanged runtime under
`/perf-out/history-base/src`, and set the browser environment variables as above.
`ATMOSPHERE_HISTORY_TRIAL=depth` selects allocation/resolve alone;
`ATMOSPHERE_HISTORY_ROOT` defaults to `/src`. With the trial unset, playback
retains its normal behavior. Trial statistics include a snapshot at play start
so setup calls can be separated from playback.

The depth precision obstacle is reduced on the tested coherent opaque surfaces.
The quality/performance conditions for activating temporal correction are still
not met. The next useful work is an error-controlled path-integration check that
avoids the repeated 8+32 fallback, plus correct layer composition and reliable
illumination-change tracking; simply loosening geometry or radiance thresholds
would not satisfy the requested constraints.

Validation: all 33 retained GPU cases passed with no page/GL errors, including
the asserted transparency counterexample and reference-convergence checks.
TypeScript passed with an explicit project including both diagnostic `.ts`
modules as well as `src` and `test`. The three targeted `AerialFog`, `DepthBuffer`
and `AtmosphericExtinction` test files passed (15 tests). `npm run build` passed
with the existing chunk-size warnings. The full unit suite was not repeated for
these diagnostic-only changes; `git diff HEAD -- src test` is empty.


## Continuing toward bounded atmospheric history reuse

This work remains in progress. No temporal correction is enabled in the published
renderer. The new numerical modules are CPU references for a bounded GPU method,
not callbacks inserted into playback. The only active rendering refactor shares
the unchanged cloud-grid constants (97 and 450 m); the cloud-sampling GLSL,
resolve GLSL and target dimensions were compared with the source baseline and
match exactly.

### Correcting what the prototype was measuring

The earlier interception checked camera and fog identity, but also intercepted
two `PointLayerPass` mask draws through a scene proxy. They share the camera and
fog while changing its layers. Their smaller targets replaced the camera's main
history, so the old combined key counter included repeated allocations. These
mask draws do not represent atmospheric scene radiance and must not be corrected.
The depth-only trial also allocated depth on those auxiliary targets; its timing
must not be treated as isolated main-buffer resolution cost.

The retained hook now requires the actual scene, ordinary camera layer and no
override material. Allocation, size replacement and input-signature resets have
separate counters. An initial main-only comparison skips approximately 2500
auxiliary draws over setup/playback and records three allocations/two replacements,
rather than alternating main/mask histories every frame. Input signatures still
change very frequently; these conservative signatures include more than a physical
illumination revision, so their counts do not measure actual lighting changes.

History is now keyed by both camera and source render target. Switching target
must not replace another view's data merely because its dimensions differ.
Disposal/resize releases only that target's history. A GPU check alternates
4×4 and 2×2 source targets, verifies reuse, resizes the first to 8×8, verifies
that the second retains finite GPU data and nonzero depth, then verifies release.
It records three allocations and one actual size replacement.

The origin-shift fixture was also corrected: a pure coordinate rebase translates
camera, geometry, cloud-map origin and origin metadata together. The old fixture
translated only the receiver and origin metadata, also changing the physical
viewpoint/path. Its approximately 56% result must not be cited as rejection of a
pure frame translation. The corrected fixture retains 100% at 33×33 with either
geometry policy. The 1 cm and 10 cm independent receiver-depth changes still fail
history validation.

### Reducing kernel work without changing quadrature

The atlas is piecewise linear in its transformed distance coordinate. Angular
coordinates are invariant along one straight ray. `coherentAerialSampling`
prepares them once and retains the two raw distance nodes until the next knot;
clamping still occurs after interpolation. This removes redundant angular work
and repeated node fetches without selecting fewer knots or samples. The 33 GPU
cases kept the same acceptance decisions and differed by at most 1.49e-8 in the
checked correction RGB values before the subsequent optics change.

`AerialIntegration` provides an exponential-density recurrence for equally spaced
steps: integrate each step's mean density, then advance density by its exponential
ratio. This is not a constant-density shortcut. Small optical depths use a stable
Taylor expansion. An analytic version evaluates arbitrary endpoints without
accumulating recurrence error and is used by fine diagnostic references.

`optical-depth.mjs` compares both versions with independent double-precision
`expm1` over 368 cases: 92 combinations of path length, height and rise, at 8,
32, 128 and 1024 steps. On Chrome 161 / M3 Pro the analytic version's maximum
absolute loss error was 1.99e-7. The recurrence's 32-step maximum was 8.92e-7;
its 1024-step maximum was 1.08e-5. Consequently high-step reference calculations
use analytic evaluation, rather than treating recurrence output as exact.
These are sampled errors, not a universal GPU numerical bound.

The range check was then extended to 892 cases, including optical columns from
100 km and 1000 km down to the ground. Factoring density at the sparse endpoint
can create `0 * Infinity` even though the column is finite. The CPU and GPU
analytic formulas now anchor at the denser endpoint. The recurrence is selected
only when the starting height is within 50 times the smaller scale height
(60 km with the current profile), keeping initial density well inside Float32's
normal range; higher views use analytic evaluation. The expanded GPU checks
assert this selection and pass in both modes. They validate exponential-column
arithmetic, not the physical accuracy of the atmosphere LUT at 1000 km.

### A checked current-path enclosure

`BoundedScattering` integrates the same piecewise direct-source-per-loss atlas
and exponential RGB extinction model. It accepts transmission enclosures over
whole intervals, rather than estimating error from agreement of sparse samples.
It splits at atlas knots because the source is componentwise monotone within
each knot cell. The cumulative RGB contribution need not be monotone.

For source L, increasing loss F and cumulative C=L F, total variation is bounded
by `max(L) delta(F) + max(F) abs(delta(L))` on each cell. The centre of a cloud
transmission enclosure therefore yields an integral enclosure using half that
transmission range times variation(C). This remains valid when an RGB component
of C decreases. Budget exhaustion returns `converged=false`; an initial budget
smaller than the required knot partition is rejected.

A tighter enclosure uses the atlas-column parameter u, in which L is linear.
Let `h=delta(u)` and `w=dC/du`. The covariance error is at most
`h range(T) range(w)/4`. The trapezoidal mean of continuous, Lipschitz T has
error at most `h range(T')/8`, giving another integral bound after multiplication
by `abs(delta(C))`. The two independent enclosures can be intersected. No
continuous derivative is assumed across bilinear grid/fade boundaries.

`CloudTransmissionBounds` supplies T and derivative enclosures for the existing
warped, bilinear ground field, including its edge/height fade. Monotone warped
coordinates enclose a ray interval in a rectangle. Its extrema are checked at
boundary/grid intersections; derivatives include both adjacent cells at grid
boundaries. The fade uses interval arithmetic and all potentially active maximum
branches. Field and camera inputs are snapshotted for memoization. These bounds
describe the supplied map model, not cloud structure missing from that map.

The uniform source weight being replaced is a separate optional parameter from
transmission at the eye. They can differ before the surroundings measurement is
ready. The eye transmission controls the field's fallback fade; the actual fog
source weight must be subtracted from the integral. The default keeps the
standalone correction fixture's original equal-weight convention.

Analytic tests include uniform clouds, independently integrated exponential/ramp
cases, source extrema/gamut clamping, a thin shadow missed by every one of 32
uniform midpoint samples, negative cumulative increments, budget exhaustion,
separate alpha-weighted paths, derivative bounds and snapshot ownership.

With `BOUND_REFERENCE=1`, the GPU fixture reads the actual cloud map and raw
source knots into the CPU reference. Playback never performs these readbacks.
It compares adaptive results with independent midpoint Stieltjes sums at 65536
and 131072 intervals, not with the adaptive subdivision itself. On the controlled
1.6 km cloud-shadow paths, the first enclosure required 1225 intervals at a
1e-4 clear-contribution-relative tolerance; the derivative enclosure needs 49.
Other checked paths need 22 or 23 instead of 230 or 311. The independent fine
reference differs by about 6.29e-6 at worst on the 49-interval cases, inside the
reported componentwise bounds; its own two-resolution difference is below 1e-10.

These are analytic discretization bounds in exact arithmetic for this LUT/ground
field model. They do not certify JavaScript/GPU roundoff, physical LUT accuracy,
cloud interiors, or display-level accuracy. In particular a tolerance normalized
to the clear contribution is not automatically suitable for a heavily attenuated
dark scene. A GPU port must pad numerical enclosures and choose an error budget
for the actual composed output; it cannot label a sparse estimate certified.

Reproduce the checked numerical cases with the browser environment above:

```sh
BOUND_REFERENCE=1 node scripts/perf/atmosphere-history.mjs
node scripts/perf/optical-depth.mjs
OPTICAL_MODE=analytic node scripts/perf/optical-depth.mjs
```

### Performance and remaining integration

Sequential, alternating 21 s comparisons used the same Chrome 161 / M3 Pro,
controls, simulation-only view, viewport, pinned ratio, effects and antialiasing
as above. The source baseline is `cb4a47a2` (its engine matches `1b39fbd4`).
These are optional incomplete-correction prototype results, not accepted visual
integration results.

| Stage on Silly-le-Long | Baseline / candidate submissions/s in the two pairs | Baseline / candidate p99, ms |
| --- | --- | --- |
| Main views only, original lookup | 59.97 / 58.59; 59.98 / 58.40 | 21.5 / 33.7; 21.7 / 33.6 |
| Coherent node lookup | 59.99 / 59.54; 59.99 / 59.51 | 21.2 / 24.3; 22.0 / 24.9 |
| Initial recurrence variant | 59.98 / 59.83; 60.03 / 60.03 | 21.6 / 21.9; 21.5 / 21.6 |
| Stabilized analytic/Taylor helpers | 60.02 / 59.70; 60.02 / 59.50 | 21.9 / 21.8; 21.6 / 23.3 |

No >50 ms interval, page error or invalid WebGL operation was recorded in those
Silly-le-Long comparisons. The small final cadence deficit is not declared free
of regression. These stage measurements preceded the final per-target cache
lifetime correction, which is checked separately.

Maffliers remains a clear rejection: two stabilized-kernel pairs gave baseline /
candidate 47.73 / 43.30 and 47.44 / 43.24 submissions/s. Corresponding p99 values
were 38.9 / 40.0 and 39.1 / 39.8 ms. Baseline/candidate >50 ms counts were 1/1
and 1/0. No page/GL errors occurred. The prototype still cannot be enabled on
the strength of its near-60 FPS Silly-le-Long samples.

The next implementation step is a GPU current-path enclosure. A stored history
value H is reusable only when its distance from every value of the current
integral enclosure is within the chosen output tolerance. That check can remain
valid after lighting updates, instead of trusting a matching endpoint or the old
1% stochastic comparison. Geometry/depth selects useful candidates; it does not
certify the path lighting. Rendering must also apply the correction within each
material's fog before alpha composition/ground-adjacency weighting, preserving
fog-exempt emitters, rather than adding one opaque-depth correction after them.
The CPU reference and faster kernel are foundations for that work, not completion
of those requirements.

After per-target history ownership was installed, an additional Silly-le-Long
pair measured 59.98 / 59.56 submissions/s, p99 21.7 / 23.4 ms and maxima
29.1 / 47.9 ms. There were no >50 ms intervals or page/GL errors. The candidate
records two history allocations, zero size replacements and 2543 excluded
auxiliary draws over setup/playback. This confirms resource lifetime, not
completion of the cadence, quality or startup requirements.

Validation of this checkpoint: 42 targeted tests pass across the bounded-integral,
field-enclosure, fog, extinction, depth and point-layer files. The explicit
TypeScript project including diagnostic modules passes, as does `npm run build`
with the existing chunk-size warnings. The 33 GPU cases plus view-isolation checks
pass; the expanded 892-case optical check passes in analytic and selected-recurrence
modes. The full unit suite was not repeated for this reference/tooling checkpoint.
A separate default-rendering 79–84 s pair, with the trial unset, reports 60.08 /
60.08 submissions/s, p99 21.8 / 21.1 ms, maxima 23.5 / 23.0 ms and no >50 ms
intervals, page errors or invalid WebGL operations. This is a short check of the
unchanged active rendering path, not validation of a completed atmosphere feature.

The CPU-reference `cpuMs` covers the adaptive solve only, excluding map/node GPU
readbacks, field copying/validation and the independent dense reference. Logical
interval/interpolation counters are not measured GPU instructions or complete
memory-access counts.

### GPU enclosure port: shared hierarchy, per-ray cost rejected

The next diagnostic ports the cloud-field bounds to WebGL without a readback.
`CloudFieldBounds` builds eight levels over the 97×97 resolved map's bilinear
cells. Two 256×128 RGBA32UI atlases hold outward-rounded HalfFloat endpoints
for transmission and both grid gradients, with an invalid-source flag. Integer
storage preserves packed bit patterns that would otherwise be floating-point
subnormals. Allocated storage is 1 MiB, shared in principle by all cameras;
no camera-specific hierarchy is required. Rebuilding must follow an actual map
update, not simply texture identity or every camera render.

A rectangular query fetches at most four nodes at its selected level. Full-cell
extrema alone do not shrink inside a cell: a manual bilinear centre sample and
gradient Lipschitz bound tighten them, with a numerical allowance. The ray port
also encloses projection, monotone coordinate warping, map clamping, the edge and
height fade, and derivative branches at grid/fade kinks. Its margins include
subtractions with cancellation and large origin coordinates. This is still an
engineering floating-point allowance checked on one GPU backend, not a formal
proof for every GPU. It bounds the ideal bilinear ground field, not hardware
filter quantization, unresolved clouds or the physical accuracy of that model.

`node scripts/perf/cloud-field-bounds.mjs` verifies all 21845 hierarchy nodes
against double-precision source extrema/gradients; 2007 rectangle queries include
grid boundaries, point queries, clamping and subnormal HalfFloat magnitudes.
Point-query transmission width is at most 4.054e-6 including numerical allowance.
1628 ray/configuration cases cover 53724 reference values and interior finite-
difference derivative checks, including high projection slopes and a 1000 km
origin. NaN, infinity and out-of-domain source values propagate invalid flags
through every ancestor. Caller framebuffer and clear state are preserved.
No page error or WebGL error was observed on Chrome 161 / M3 Pro.
These checks validate sampled cases; they do not prove universal coverage.

With `BOUNDS_BENCH=1`, GPU timer queries additionally measure 24 sequential
samples after warmup. At 1500×844, RGBA32F output, the repeated run reports:

| Diagnostic workload | Median GPU time | p95 GPU time |
| --- | ---: | ---: |
| Shared hierarchy, eight draws | 0.237 ms | 0.246 ms |
| One ray interval per pixel | 1.479 ms | 2.441 ms |
| Eight ray intervals per pixel | 4.160 ms | 4.179 ms |
| 32 ray intervals per pixel | 16.402 ms | 16.422 ms |

The preceding run gave 0.227 / 1.325 / 4.113 / 16.211 ms respectively.
The final run includes stronger cancellation margins. These synthetic times
exclude radiance/optical integration, history reprojection and the rest of the
scene; they are not whole-scene FPS or startup measurements. The source grid is
deliberately irregular to exercise bounds, not a substituted scene recording.
The 32-interval per-pixel strategy is rejected: certification alone consumes
almost the entire 60 FPS frame budget. A shared hierarchy is affordable enough
to investigate, but is not by itself a complete or accepted optimization.

Neither helper is imported by the active renderer. No additional target, draw,
startup compilation, or readback is introduced in playback. No gain in production
FPS or reduction in production recalculations is claimed. Next work must share
integral certification spatially/temporally, preserve per-material composition,
and establish a composed-output error budget before enabling history reuse.

A short default-rendering check (trial unset, same Chrome/GPU, controls visible,
DPR 2, ratio 1.5, 1000×800 CSS viewport) compared baseline/current for five seconds
on each scene. Silly-le-Long 79–84 s gave 60.10/60.21 submissions/s, p99
20.9/21.5 ms, maxima 23.4/23.6 ms and ready times 1181/1110 ms. Maffliers 0–5 s
gave 58.61/58.70 submissions/s, p99 32.5/34.0 ms, maxima 37.1/35.3 ms and ready
times 1403/1396 ms. Both pairs had zero >50 ms intervals and zero page/GL errors;
terrain/decor/ways/railway counts and shader-program counts matched (88 on Silly,
64 on Maffliers). These short samples do not demonstrate a speedup or constant
60 FPS. The active source changes at this checkpoint are zero: the new modules
are imported only by the diagnostic, which is the main reason there is no
additional production shader or compilation cost.

Validation after the final changes: all 42 targeted reference/fog/depth/point-layer
tests pass; `npm run build` passes with the existing bundler warnings. The final
GPU diagnostic passes, including incompatible source-size rejection and actual
GL viewport restoration. The complete unit suite was not repeated for this
inactive diagnostic checkpoint.

### Sharing cloud enclosures across reversed-depth tiles

The next inactive diagnostic groups 8×8 depth texels. It reduces their positive
reversed Float32 depths to a range, then transforms the eight corners of the
clip-space box into camera-relative world rays. When the homogeneous denominator
has constant sign, a projective transform maps this box into the convex hull of
those corners. This handles slanted surfaces and depth discontinuities without
assuming a plane or averaging foreground/background depths. Sky texels are
excluded; invalid depth or a denominator interval crossing zero rejects the tile.
Shader numerical allowances include matrix-product magnitudes, division and
large-origin cancellation. These are engineering margins, not a universal GPU
floating-point proof. The box encloses reconstructed texel-centre paths; it is
not a certificate for transparent fragments or every MSAA subsample.

`AtmosphereTileBounds` stores ray minima/maxima and 32 transmission/derivative
enclosures per tile. The cloud enclosure now accepts a box of rays, not only one
ray, and includes every point and almost-everywhere derivative in that box.
Invalid field metadata produces inverted intervals that a consumer must reject.
Hierarchy queries choose the finest aligned level coverable by four nodes;
choosing a level by width alone included unnecessary cells. Equal outward raw
endpoints also preserve proven constant regions exactly, rather than inventing
numerical derivative width. Inputs with nonfinite projection/eye coordinates
cannot take the constant-field shortcut. A root invalid-source flag rejects a
corrupted map even outside the fade region; an uninitialized or differently
owned map hierarchy is rejected before use. Texture identity is only an
ownership check: GPU writes still require an explicit hierarchy refresh.

The GPU diagnostics pass 3810 positive-depth ray cases, 609600 transmission
samples and 365760 finite-difference derivative checks, including silhouette
jumps, partial tiles, off-axis, oblique and orthographic projections, a 1000 km origin,
invalid depths and homogeneous-denominator sign changes. The separate hierarchy
check still passes all 21845 nodes and 2007 rectangle queries; additional tests
check exact constant fields at 0, 0.5 and 1 and rejection of an infinite projection.
These are sampled checks, not a proof over all inputs.

At 1500×844, the two ray targets, 32-interval atlas and shared hierarchy allocate
11889408 bytes (about 11.34 MiB). Synthetic GPU timing runs after warmup measured:

| Stage | Earlier bundle | Final bundle run | Final repeat |
| --- | ---: | ---: | ---: |
| Depth-to-ray boxes, median ms | 0.755 | 0.583 | 0.581 |
| Shared transmission bounds, median ms | 1.147 | 0.649 | 0.646 |
| Complete hierarchy + boxes + bounds, median ms | 2.212 | 0.831 | 2.184 |

The aligned-query repeat's complete-work p95 is 2.432 ms. After adding global
invalid-source validation and the oblique checks, a final run measured
0.589 / 0.665 / 1.533 ms medians for depth / field / complete work. Its complete
p95 was 3.535 ms and maximum 4.704 ms. The 0.831 ms combined result is
not stable enough to claim as the cost; retaining about 2.2 ms is conservative
for these experiments. Isolated stage medians need not sum to a batched median.
The old per-pixel 32-interval certificate was about 16.4 ms. This reduces the
precalculation cost substantially but excludes radiance integration, history
consumption, compositing and the rest of the scene. It is not a whole-scene FPS
result or an accepted production overhead.

A second fixture uses the engine's actual resolved HalfFloat cloud map, physical
Sun-direct LUT and sampled reversed Float32 depth with the original 4× MSAA.
It checks three nearby pixels at each of three real cloud positions (north 0,
400 and 800 m), refreshing both the GPU hierarchy and immutable CPU field
snapshot at each position. The 400→800 m move keeps observer transmission equal
to 1 and leaves geometry/depth unchanged: a matching depth and matching observer
transmission still do not imply matching path lighting. Stored historical values
are explicitly rounded to Float32. All three initial histories are certifiable;
all six histories from the preceding cloud position are rejected. The current
integral enclosures contain independent 65536/131072-step reference sums; those
references differ by at most about 1.6e-11 on these cases.

However, derivative enclosures that stay fixed over a shared tile/bin become too
loose during fine refinement. Before the aligned-query/constant-region changes,
the first two cloud positions needed about 3800/7800 intervals; afterward they
still need 1930–1939 / 5140–5808. The third position needs 2606–2641. The local
reference at the centre pixel needs only 66 / 66 / 59 at the same accuracy.
The reference solve uses half of a 1e-8 absolute + 1e-4 clear-contribution-relative
budget, reserving room to certify the literal history against the full budget.
This remains a supplied-model error policy, not a validated composed-output
budget for dark/transparent scenes. Thousands of per-pixel subdivisions would
undo the GPU sharing gain; this consumer strategy remains rejected.

Reproduce with the same browser environment as above, one GPU workload at a time:

```sh
node scripts/perf/cloud-field-bounds.mjs
BOUNDS_BENCH=1 node scripts/perf/atmosphere-tile-bounds.mjs
node scripts/perf/atmosphere-tile-physical.mjs
```

The measured next problem is local tightening of a shared enclosure (or bounding
a change from an already certified path), rather than building more uniform
samples or relaxing the tolerance. The tile class and consumers remain diagnostic
only. The active renderer, its allocations/shaders, effects and loaded decor are
unchanged. No production reduction in recalculations, quality equivalence or
constant-60-FPS result is claimed by this checkpoint.

Validation of this checkpoint: the 42 targeted unit tests and the explicit
TypeScript project including diagnostic modules pass. The original 33-case GPU
history/reference harness and its per-target lifetime/isolation checks pass.
The full unit suite was not repeated for these inactive rendering diagnostics.
The final `npm run build` passes (9.53 s Vite stage, existing bundler warnings).
The new shader-uniform/function names are absent from its assets, consistent
with the inspected import graph: no additional production draw, target or cold
shader compilation is installed. This is not a measurement of a completed
integrated feature; full visual/compositing and whole-scene cadence gates remain.

### Local tightening from curvature and derivative jumps

The shared-bin precision floor is now addressed in the numerical reference by
bounding variation of the transmission derivative. A cell of the bilinear field
has a mixed coefficient D, gradient magnitudes Gx/Gz and normal-gradient jumps
Jx/Jz at its boundaries. Along warped grid coordinates X/Z, the smooth part obeys

```
|R''| <= Gx |X''| + Gz |Z''| + 2 D |X' Z'|.
```

Crossed grid seams contribute their gradient-jump bounds times coordinate speed.
The smoothstep fade adds product/chain-rule terms. Changes of its active maximum
also need derivative jumps: the two absolute warped coordinates intersect at
most twice, and each intersects the linear height at most four times (the
inverse warp is quadratic in height). Counting ten possible switches bounds
these jumps; coincident functions introduce no extra jump. No continuity of the
bilinear gradient or fade maximum is assumed.

If V encloses variation(T') on [a,b], then the derivative range is contained in
`secant ± V`, where secant is `(T(b)-T(a))/(b-a)`. Intersecting this with the
cached derivative interval restores local tightening as the interval shrinks.
Endpoint cones and a chord-deviation bound also tighten the cached value range.
The original componentwise error tolerance is unchanged. This is a real-
arithmetic model bound, with numerical allowances, not a proof of universal
GPU floating-point behavior or hardware texture-filter continuity.

The physical fixture gives the following adaptive interval counts at the same
accuracy and original Float32 depth / 4× MSAA. Each range covers three pixels:

| Cloud north, m | Shared bounds without tightening | CPU tile regularity | Global regularity produced on GPU |
| --- | ---: | ---: | ---: |
| 0 | 1930–1939 | 93 | 157–169 |
| 400 | 5140–5808 | 97–100 | 122–138 |
| 800 | 2606–2641 | 65–68 | 73–84 |

The local reference still uses 66 / 66 / 59 intervals at the centre pixel.
All nine tightened enclosures contain the independent dense reference. The three
initial Float32 histories are accepted and the six histories from a preceding
cloud position are rejected, including the 400→800 m move that preserves both
geometry and observer transmission. A control run with `LOCAL_VARIATION=0`
reproduces the large interval counts, rather than comparing different tolerances.

Global regularity avoids a new per-camera metadata atlas. The GPU hierarchy now
uses the former flag word for three positive e5m5 upper bounds (mixed coefficient
and two normal-gradient jumps), plus its invalid-source flag. Rounding is directed
upward; parent nodes select maxima of the integer codes. The existing two
RGBA32UI targets remain exactly 1 MiB. No new texture or readback is installed in
playback. All 21845 nodes are checked against independent source-cell curvature
and jump calculations, in addition to the prior value/gradient checks. The
physical diagnostic decodes the actual GPU root and verifies that it contains
the CPU source-grid bounds before using it. Its readbacks and solve remain
strictly diagnostic.

A paired synthetic hierarchy-build check against `1fae31f1`, with the same map,
Chrome 161 and M3 Pro, measured baseline/new median GPU milliseconds of
0.23675/0.23575 and, in reversed order, 0.24221/0.24263. Corresponding p95 values
were 0.26363/0.26225 and 0.28025/0.31042. CPU submission medians alternated
0.1/0.2 ms and 0.2/0.1 ms at the timer's available precision. These samples do
not show a significant producer cost increase. They exclude cold compilation.
The complete shared hierarchy/box/bin precomputation measured 1.936 ms median,
2.561 ms p95, with the same 11889408 allocated bytes as before. No page or GL
error was recorded. These remain microbenchmarks, not whole-scene FPS evidence.

Reproduce the numerical comparison using the browser environment above:

```sh
LOCAL_VARIATION=0 node scripts/perf/atmosphere-tile-physical.mjs
node scripts/perf/atmosphere-tile-physical.mjs
GLOBAL_REGULARITY=gpu node scripts/perf/atmosphere-tile-physical.mjs
```

`cloud-bound-build.mjs` compares the current hierarchy with a baseline source
root (`BOUNDS_BASE_ROOT`, default `/perf-out/regularity-base/src`). That snapshot
contains `render3d/CloudFieldBounds.ts` and `engine/atmosphere/CloudField.ts` from
`1fae31f1`; it is measurement data, not a second production implementation.

This removes a major reference-solver precision problem. It does not yet reduce
production recalculations: the local variation consumer and adaptive integration
still run on the CPU only in the fixture. The engine does not import these
helpers. Also, completing a fresh absolute integral merely to certify a cached
literal would not save that integration work. The next consumer must avoid it,
for example by bounding a change from a previously certified path or sharing a
certified current integral. Per-material composition, a composed-output error
budget, cold-start and whole-scene performance/quality gates remain open.

Validation: 49 targeted tests pass, including analytic affine/quadratic and
piecewise-affine integrals, isolated grid and fade-maximum derivative jumps,
local tightening with fixed shared metadata, metadata-domain rejection, and the
existing fog/depth/extinction/point-layer tests. The explicit TypeScript project
including diagnostic modules passes. `npm run build` passes (9.06 s Vite stage,
existing bundler warnings). The complete unit suite was not repeated for this
inactive diagnostic checkpoint.
The original 33-case GPU history/reference harness and its per-target isolation
checks also pass after the format change. The new helper names remain absent
from the default build assets; no production quality/FPS improvement is claimed.

### Temporal change certificates (CPU reference, inactive in playback)

The temporal reference now bounds the change in scattering instead of computing
an absolute current integral to decide whether to reuse the previous one.
For C the cumulative unclouded source and w the source weight, I = integral
(T-w) dC. For any nonnegative channelwise normalization s, the exact identity is:

```
Inew - s Iold = integral (Tnew - Told - wnew + wold) d(s Cold)
             + (Tnew(1)-wnew) (Cnew(1)-s Cold(1))
             - integral (Cnew-s Cold) dTnew
```

`TemporalScattering` bounds both terms with adaptive intervals and includes the
scaled historical error and Float32 storage rounding in the current tolerance.
The normalization uses endpoint cumulative radiance ratios; its residual is
bounded explicitly, so changing illumination is not assumed to be a pure scale.
`CloudTransmissionDifference` preserves cancellation in signed vertex changes,
spatial mapping drift and the active height/edge fade maximum.
`ScatteringKernelDifference` preserves cancellation in source interpolation and
optical-depth changes. An exhausted certificate returns no usable current value.
A quarter of the total tolerance is the maximum new quadrature budget per update,
which avoids spending almost all remaining confidence on the first frame.

The physical GPU-input fixture on Chrome 161 / M3 Pro, at 1500x844 with reversed
Float32 depth and 4x MSAA, passes independent dense-reference checks. An unchanged
path requires zero subdivisions; two small cloud movements require 10 each and
an X camera movement requires 6. A small source change uses zero field intervals
and 4 kernel-bound bins. The absolute reference requires 66 intervals. A subsequent
Z camera movement and a large cloud change exhaust the 32-interval update budget
and correctly request a fresh anchor. The reference checks include the propagated
error across successive updates, rather than resetting confidence every frame.
These counts measure different CPU operations, not GPU speed or whole-scene FPS.
The current absolute solve in this fixture is used only after the reuse decision,
for independent validation or an explicitly rejected-history refresh.

Reproduce with the browser environment above:

```sh
node scripts/perf/temporal-scattering.mjs
node scripts/perf/integer-history-msaa.mjs
```

The second probe reports no multisample RGBA32UI support on this GPU (`samples:
[]`). A coherent integer MRT history record therefore cannot simply be added to
the existing 4x MSAA target. Silently dropping MSAA would violate the quality
requirement. This result rules out that cache layout on this configuration; it
does not rule out temporal integration itself.

Validation: 63 targeted unit tests pass; the explicit diagnostic TypeScript
project passes. Numerical bounds concern the stated interpolated real-arithmetic
model, with engineering floating-point allowances; this is not a formal proof
of every GPU implementation's arithmetic/filtering. The helpers remain absent
from the production renderer. A GPU consumer, per-material composition before
alpha blending, an output-based accuracy budget, a compatible history cache and
matched whole-scene cold-start/performance/image comparisons are still required
before enabling reuse. No production reduction in recalculations is claimed.
`npm run build` also passes (8.83 s Vite stage, existing bundler warnings),
and the 33-case GPU history harness retains its expected rejection/isolation
behavior with no page or GL errors. This harness still exposes the previously
known inaccurate experimental post-opaque compositor; it remains disabled.
The new helpers are absent from the default build assets.

### Exact resolved-depth metadata and cache-layout gate

`HistoryDepthRecord` adds a metadata-only alternative to the unsupported integer
MSAA attachment. It stores a positive normal Float32 reversed depth and a
6-bit confidence level in four 9-bit digits. The two unused depth bits and one
extra bit per digit hold the confidence. Digits (0–511) use RGBA16F; their squared
norm uses the alpha channel of an RGBA32F radiance record. Level 63 means invalid;
levels 0–62 represent upward-rounded error caps `(level+1)/64` of the old path's
channelwise tolerance. Decoding the cap must use that old tolerance, not the new
frame's tolerance. A consumer must additionally account for radiance resolve
rounding; the metadata certificate itself is not a radiance accuracy proof.

For 1, 2 or 4 samples, resolved digit means are multiples of a quarter. Each
square and the sum of squares are exact Float32 values: multiplying the squared
mean by 16 gives an integer below 2^24. The resolved second moment is also exact.
Equality `sum(meanDigits^2) == mean(sum(digits^2))` therefore certifies zero
variance in every digit. Any differing depth bit or confidence code rejects the
record, even when all resolved means happen to be integers. No approximate
variance threshold is used. Filtering, blending and tone mapping are forbidden
for these metadata attachments. The claimed arithmetic is limited to equal
1/2/4-sample resolution; other modes require a separate validation.

`float-history-msaa.mjs` verifies the actual mixed RGBA16F/RGBA32F/MSAA4 target
on Chrome 161 / M3 Pro with native reversed Float32 depth. Its 84 cases cover all
63 usable confidence codes, normal depth extremes, a one-ULP depth discontinuity,
a confidence discontinuity and clear/background boundaries. Partial coverage
of 1/4, 1/2 and 3/4 is observed. CPU and GPU decoding agree; homogeneous normal
records preserve the native depth bits; every tested mixed edge is rejected.
Subnormal depths are explicitly rejected: this GPU can preserve their stored
bits while flushing them to zero in floating comparisons. The ordinary colour
attachment retains its original MSAA4 edges. No page or GL errors occur.

The metadata only proves a common encoded path. Cached radiance must refer to
the canonical pixel-centre path derived from that depth and the same immutable
field/kernel snapshot; material colour, ground adjacency and transparency must
not be folded into it. These requirements are not yet installed in the renderer.

The cache-layout comparison includes clear, draw and resolve at 1500x844 with
MSAA4 and the same two-triangle colour scene/shader. GPU samples are interleaved
baseline/cache/separate-cache and reversed every other trial, 32 trials per
phase, two phases, without builds/tests running. Adding the two metadata targets
to the main MSAA target costs 2.276 / 3.263 ms median paired GPU time (3.320 /
3.411 ms p95) and 151920000 bytes for the additional multisample plus one resolved
cache allocation; another history texture set would add 30384000 bytes.
This layout has not passed the no-performance-loss gate and remains inactive.

A separate single-sample full-screen metadata pass reading the existing resolved
Float32 depth costs 0.243 / 0.267 ms median paired time (0.439 / 0.397 ms p95).
One cache target set occupies 30384000 bytes without multisample storage. The
main colour remains MSAA4; the separate cache stores a single coherent sampled
path, not an averaged colour correction. This is the preferred next layout to
investigate. Its measurement computes a trivial depth-dependent radiance, not
the physical atmospheric integral: duplicate integration work, scheduling,
per-material consumption, cold-start and full-scene performance remain unproven.
It must not be interpreted as a net frame-time gain.

Reproduce the functional checks or the isolated layout timings:

```sh
node scripts/perf/float-history-msaa.mjs
MEASURE_CACHE=1 node scripts/perf/float-history-msaa.mjs
```

Five new codec tests cover normal Float32 bit preservation, upward confidence
quantization, mixed samples with integer means, invalid records, and 10000 random
mixed records. They and the five temporal-solver tests pass, as does the explicit
diagnostic TypeScript project. The helper is not imported by the production
renderer. The active engine's quality, memory and frame graph are unchanged.
`npm run build` passes (8.89 s Vite stage, existing bundler warnings), and the
codec names are absent from its assets. Whole-scene FPS is not claimed for this
inactive metadata/layout checkpoint.

### First bounded GPU integrator (diagnostic, not a production cache)

`gpu-bounded-scattering.ts` ports the Stieltjes quadrature to GLSL3. Providers
supply raw atlas nodes and cloud value/derivative enclosures; the integrator
splits at atlas knots, intersects the transmission-range and derivative/Gruss
bounds, and traverses a depth-first stack capped at 24 entries and 1024 steps.
It allocates error from the remaining budget and reserves 25% for numerical
allowances. Compensated accumulation limits cancellation in value/error sums;
a short polynomial evaluates `1-exp(-x)` without subtractive cancellation.
A proved uniform transmission is integrated analytically with no subdivisions.
The final source-magnitude allowance includes raw RGB nodes before clamping, so
near-zero clamped endpoints do not erase interpolation uncertainty.

A successful result includes its value, error and tolerance. Invalid inputs or
bounds, exhausted work/stack budgets and failed final numerical budgets return
`converged=false`, a zero value and an unusably large error; partial integrals
cannot be mistaken for successful anchors. The numerical allowances remain
engineering margins, not formal interval proofs for all GPU arithmetic.

`gpu-bounded-scattering.mjs` feeds actual reversed Float32/MSAA4 depth through
GPU unprojection and compares successful results with independent 131072-step
CPU Stieltjes sums. At the unchanged `1e-8 + 1e-4*Cend` model tolerance, constant,
affine, quadratic, turning-cloud and tiny-optical-depth cases converge with
0/109/107/224/13 intervals respectively, and their observed errors fit their
reported bounds. The nonmonotone RGB case completes quadrature but fails the
final numerical budget; clamped negative source and very long descent cases
exhaust the fixed work budget. Deliberately strict tolerance and invalid enclosure
cases are also rejected. These refusals are retained, not converted to successes
by loosening the tolerance. Source cancellation and tiny endpoint radiance still
need an output-based budget and/or tighter GPU numerical enclosures.

```sh
node scripts/perf/gpu-bounded-scattering.mjs
```

This is a numerical GPU reference using analytic continuous cloud fixtures,
not yet the physical cloud hierarchy or a temporal delta consumer. Its node
texture is diagnostic input, not a proposed full-screen source-node allocation.
No production renderer imports it. It has not passed physical-cloud, whole-scene
quality/cold-start/GPU-time gates, and no FPS improvement is claimed. Next work
must connect shared cloud bounds and temporal changes without using these
expensive fresh solves on every fragment. The existing per-material composition
and native MSAA remain the production behavior.
Validation: the diagnostic TypeScript project, 18 bounded/temporal reference
unit tests, the ten-case GPU fixture (including required refusals), and
`npm run build` pass (8.59 s Vite stage, existing bundler warnings).

### Shared signed cloud deltas and GPU history updates (inactive)

The GPU quadrature now requires an explicit transmission domain: physical
transmission remains `[0,1]`; only differences use `[-1,1]`. A negative physical
field is rejected rather than clipped into an apparently valid result. Its
interval count is enforced independently of the fixed traversal-step budget.
A proved constant transmission equal to the replaced source weight gives an
exact zero correction/error and performs no quadrature.

`CloudFieldBounds(true)` and `CLOUD_FIELD_SIGNED` opt into signed hierarchy and
ray queries. The default domain and allocation remain unchanged. Query extrema
use domain-independent inverted sentinels, preserving a constant negative field
instead of widening it to zero. The same packed hierarchy stores the signed
ranges and gradient/curvature bounds; negative values do not set the invalid flag
in signed mode, while out-of-domain or nonfinite values still invalidate every
ancestor and even an otherwise fully faded ray.

The diagnostic `CloudFieldDifference` computes a shared R32F map of new minus old
HalfFloat cloud vertices on GPU. Every physical HalfFloat vertex in `[0,1]` is a
multiple of 2^-24, so their differences fit exactly in Float32. Invalid physical
sources produce an invalid delta instead of being silently converted to a valid
signed field. The producer explicitly requires 97x97 HalfFloat inputs. The map
occupies 37636 bytes; retaining one old HalfFloat map plus the signed hierarchy
makes 1105030 bytes, excluding per-camera radiance history and other existing
buffers. Vertex differences describe a transmission difference only when both
maps have the same spatial mapping; camera/projection changes require additional
terms, not this shortcut.

`GpuBoundedAtmosphereReference` connects the solver to the real shared cloud
hierarchy and the actual direct-radiance LUT nodes read by the fixture. All nine
physical rays at the existing 1500x844/MSAA4/reversed-Float32 fixture now require
GPU convergence and agreement with independent dense references. Fresh solves
use 175–1030 intervals across the three cloud positions. Source nodes are uploaded
only as diagnostic input; this is not a proposed per-pixel source-node texture or
CPU readback in playback.

The temporal fixture also performs the actual history addition and error-budget
check on GPU. With unchanged ray/kernel/mapping, the shared signed field permits
an unchanged frame with zero subdivisions and two 0.1 m cloud movements with
32 intervals each, compared with a 257-interval fresh GPU anchor for the tested
ray. Both updates preserve the previous error and add the delta/rounding allowance;
accepted values fit the current tolerance and the independent dense reference.
The 32-interval limit is strict. A large cloud change exhausts the update budget
and produces no usable partial result. Camera or source changes still refresh
this GPU reference; general camera/kernel delta transport remains implemented
only in the CPU reference and must still be ported. This checkpoint does not
replace that requirement with static-camera reuse.

Validation includes 15 analytic GPU-domain cases (including required refusals),
the nine physical GPU rays, the eight-frame temporal GPU chain, and an exact
9409-vertex difference comparison with four invalid-source cases. Both physical
and signed hierarchy verification pass 21845 nodes, 2007 spatial queries and
53724 ray samples each, including negative uniform fields in signed mode.
No page or GL errors were recorded.

The shared producer and signed hierarchy were timed on the same 97x97 HalfFloat
inputs, alternating order for 32 paired trials in each of two phases, then
repeated away from builds/tests. Combined median GPU time was 0.265–0.278 ms;
the paired median difference from a physical-hierarchy build ranged from -0.010
to +0.038 ms across the four phases. Tails were noisy in both variants: in the
repeat, physical p95 was 1.94–2.04 ms and delta p95 0.69–1.67 ms. These are isolated
producer measurements, not net GPU-consumer savings or whole-scene FPS evidence.
The signed-domain support has no additional hierarchy allocation.

```sh
GPU_CHECK=1 GLOBAL_REGULARITY=gpu node scripts/perf/atmosphere-tile-physical.mjs
GPU_CHECK=1 node scripts/perf/temporal-scattering.mjs
SIGNED_BOUNDS=1 node scripts/perf/cloud-field-bounds.mjs
node scripts/perf/cloud-field-difference.mjs
BENCH_DIFF=1 node scripts/perf/cloud-field-difference.mjs
```

The active renderer does not import these helpers. Per-material consumption,
a separate per-camera cache with reliable reprojection, general moving-camera
and source updates, a composed-output accuracy budget, and matched full-scene
image/cold-start/GPU/stall comparisons remain required before activation.
Numerical allowances remain engineering margins for the stated interpolated
model rather than a formal proof for every GPU implementation. No production
recalculation or FPS improvement is claimed.
The final signed ray fixture also covers a negative through-at-eye variation,
and the analytic solver covers negative source-weight changes and an exactly
zero signed correction. The 68 targeted unit tests and `npm run build` pass
(9.53 s Vite stage, existing bundler warnings). The diagnostic type-check is
now reproducible with the checked-in project:

```sh
npx tsc --noEmit -p scripts/perf/tsconfig.atmosphere.json
```

The new shader/helper names are absent from the default build assets.

### Coupled GPU kernel changes and source-history transport (inactive)

`gpu-scattering-kernel-difference.ts` ports the coupled `Cnew - Cold` enclosure
to GPU. It preserves cancellation in atlas-node changes, extent changes and each
species' optical-depth difference. Stationary optical-depth differences are
bounded at the endpoints and at the analytic derivative root. Stable `log1p`
ratios avoid subtracting almost equal logarithms; root-position uncertainty is
included. Raw RGB clamps, descent, atlas saturation and source interpolation
conditioning remain part of the bound. Parameter-rounding allowances grow near
the atlas endpoints instead of pretending that the coordinate is well conditioned.
Neighbouring node magnitudes/slopes account for source cancellation at zero.

The GPU fixture checks 234531 channel samples over 23 kernel pairs and 103
intervals each, including camera-length/rise/height changes, medium changes,
nonuniform and normalized source changes, RGB cancellation, atlas saturation
and long descent. All direct independent model differences fit their GPU
ranges; identical unscaled kernels retain an exact zero range. Five invalid
kernel/source/normalization cases are rejected. The ranges can be wide near saturation or
large descents; a wide bound is not silently treated as a reusable history.
These remain numerical engineering allowances rather than formal proofs of
all backend floating-point operations.

`GpuKernelHistoryReference` uses these bounds to transport an existing integral
when its cloud path is unchanged but its scattering kernel changes. With any
nonnegative channelwise normalization s and DeltaC = Cnew - s Cold:

```
Inew - s Iold = (T(1)-w)*DeltaC(1) - integral DeltaC dT
abs(Inew-s Iold) <= sup(abs(DeltaC)) * (abs(T(1)-w) + variation(T))
```

Normalization uses endpoint radiance ratios, but its residual is still bounded.
It is not an assumption that lighting changes by a pure scale. The signed delta
hierarchy must first prove an unchanged full cloud map, and through/source
weights and mapping must agree. Texture identity or scalar through-at-eye
agreement alone cannot authorize reuse. Up to 32 derivative bins bound the
cloud variation. Historical error is scaled and carried forward; expired
confidence is rejected before the expensive bound traversal. Partial or rejected
results have zero value and an unusably large error.

The physical temporal fixture is extended to nine frames. Two successive 0.1%
source-strength changes reuse the GPU anchor, with 32 then 64 total cloud-bound
queries (16 then 32 bins, including the progressive search and endpoint query).
Those counts are not fresh-integration subdivisions or frame-time measurements.
Both accepted values and accumulated errors remain within the current tolerance
and the dense reference. Additional tests accept a small *nonuniform* atlas-node
change against a 131072-step reference, reject a large nonuniform change, reject
an expired confidence without cloud traversal, and reject a changed cloud map
before this kernel-only transport. No page or GL errors occur.

```sh
node scripts/perf/gpu-scattering-kernel-difference.mjs
GPU_CHECK=1 node scripts/perf/temporal-scattering.mjs
npx tsc --noEmit -p scripts/perf/tsconfig.atmosphere.json
```

The diagnostic type project, 22 bounded/kernel/temporal reference tests and
`npm run build` pass (9.31 s Vite stage, existing bundler warnings). New helper
names remain absent from default assets. This step does not install CPU node
uploads/readbacks or these reference shaders in playback. It does not establish
a whole-scene performance gain. Moving-camera transport still needs the spatial
cloud-mapping drift term; cache reprojection, per-material consumption, an
output-based tolerance and matched cold-start/image/GPU/stall gates remain open.
The original moving-camera and performance requirements are unchanged.

### Coupled spatial transport on GPU (diagnostic, inactive)

Cloud-bound queries now accept explicit map/hierarchy/geometry/domain parameters
while retaining their existing uniform wrappers. A shader can therefore query
old, current and signed-delta fields independently. `cloudRawBoundsClipped`
additionally bounds gradients over the actual clipped parts of at most 2x2
cells; wider rectangles retain the conservative hierarchy. Boundary queries
include the zero derivative of clamped coordinates. This avoids treating an
entire cell's gradient range as the uncertainty at one point.

The new two-field fixture verifies 418 rectangles with 231680 corner/gradient
samples and 13794 ray samples, including distinct physical/signed fields and
projections in the same shader. Point-gradient widths are about 9e-6 to 1.2e-5.
The existing physical and signed hierarchy/ray verifiers also pass after the
API refactor; default queries retain their original numerical rules.

`gpu-cloud-transmission-difference.ts` ports the coupled spatial drift model.
It combines the signed vertex-difference field at the new mapping with the old
field's gradient over the tube between mappings. Warp differences retain
cancellation. Fade changes use only potentially active old/new maxima, so an
inactive horizontal axis cannot invent a height/edge fade change. The result
is intersected with independent current-minus-old ranges. Invalid roots reject
reuse even outside the fade. Its fixture passes 99000 transmission samples over
30 camera/projection/origin/through configurations, plus derivative checks and
invalid-field rejection. A 1e-13 allowance in that verifier accounts solely for
Float64 subtraction of two independent CPU transmission evaluations.

`GpuTemporalHistoryReference` combines this spatial term with the coupled
kernel term and the full temporal identity already established by the CPU
reference. It never computes the current absolute integral to authorize reuse.
The field-difference term integrates against the scaled old kernel with a
strict 32-interval budget. Its optional global error allocation concentrates
refinement on the largest remaining enclosure, using at most 32 local work
records; this is not the previous depth-first time-proportional allocation.
For this signed term the quadrature uses interval ranges only. Source/CDF
uncertainty is weighted by each interval's integrand magnitude, including atlas
parameter conditioning, rather than charging the uncertainty of a full absolute
integral. The ordinary fresh-solver path retains its existing default rule.
The local work-record/register/spill cost has not been measured at full-scene
scale and is a remaining performance gate.

The kernel remainder now pairs a kernel enclosure and transmission variation
on each depth bin, instead of multiplying unrelated whole-ray maxima. Root
uncertainty is omitted only when the stationary root's entire uncertainty window
is outside the interval; nonfinite or ill-conditioned roots retain the broad
fallback. Previous confidence and positive error sums include outward rounding
allowances. These numerical margins remain engineering allowances, not formal
proofs for every backend.

On the physical nine-frame chain at 1500x844, native reversed Float32 depth and
MSAA4, the lateral camera movement now reuses history in 13 intervals / 22 part
evaluations, versus 255 intervals for a fresh GPU solve at that pose. Its value
and propagated error fit the dense reference and unchanged tolerance. The next
0.23 m depth movement still rejects the nearly exhausted history, returning no
usable partial value; the large cloud change also rejects within 32 intervals.
Existing small-cloud/source reuse and expired-confidence rejection remain valid.

Independent depth-motion trajectories use a separate fresh anchor at the old
pose. They do not replace the live chain's history or authorize its decisions.
Each probe renders actual MSAA4 geometry and samples its Float32 depth. Movements
of 0.023 m and 0.0023 m accept in 11 / 5 intervals (18 / 6 part evaluations),
with 32 cloud-variation queries each plus the kernel-bound work. Both fit
independent dense references and their current budgets. The 0.23 m probe still
rejects at this tolerance. These are operation counts, not comparable GPU times
or evidence of 60 FPS. The raw-node uploads and readbacks remain diagnostic.

```sh
node scripts/perf/multi-cloud-bounds.mjs
node scripts/perf/gpu-cloud-transmission-difference.mjs
GPU_CHECK=1 node scripts/perf/temporal-scattering.mjs
```

Validation also passes the extended 265122-sample kernel verifier (26 pairs and
six invalid cases), 15 analytic GPU solver
cases with required refusals, nine physical fresh GPU solves, the diagnostic
TypeScript project, 68 targeted unit tests and `npm run build` (8.56 s Vite stage,
existing bundler warnings). The new helpers are absent from default build assets.
No production recalculation/FPS improvement is claimed. Per-camera cache and
reprojection ownership, per-material composition, a composed-output accuracy
budget, and matched Silly-le-Long/Maffliers startup/image/GPU/stall comparisons
still precede activation. The larger moving-camera cases remain part of the
objective; these successful small trajectories do not replace them.

The root calculation additionally uses stable close ratios and direct logarithms
for widely separated amplitudes, avoiding cancellation when a ratio approaches
zero. Nonzero subnormal optical coefficients are refused explicitly. Fresh
numerical error bounds retain a tiny positive floor so a flushed underflow
cannot later be amplified through a source normalization with zero confidence.


### Direct GPU atlas source and consumer cost gate (inactive)

Inspection of the **active** renderer matters here: `AerialFog.aerialLight`
uses the precomputed spectral `AerialVolume` atlas. `aerialPath` interpolates two
texture samples at the surface distance, then the material applies extinction
before transparency and the ground adjacency composition. The hundreds of
adaptive intervals reported in the reference fixtures are **not** work currently
performed by that active fog. Reducing those counts alone cannot demonstrate an
improvement in playback FPS.

`GpuBoundedAtmosphereReference` can now fetch its 25 raw directional knots
straight from the diagnostic two-layer direct-light atlas, retaining the exact
angular interpolation, scale and clamp-after-distance-interpolation convention.
This removes the source-node upload from that variant. The physical fixture
still reads knots for its independent CPU comparison; neither its synchronous
readbacks nor its CPU snapshot API is a proposed playback path. The atlas must
remain stable during the draw. Retaining an old GPU texture identity would not
preserve its contents across an asynchronous LUT update.

All nine physical rays at 1500 × 844, MSAA4 and reversed Float32 depth produce
exactly the same RGB values, error bounds and interval counts with copied knots
and direct atlas access. Both paths remain inside the independent dense-reference
error checks. The moving temporal fixture also retains its accepted/rejected
history decisions, including the 13-interval / 22-part lateral movement.

Optional `GPU_TIMING=1` measurements draw a **32 × 32 target repeating one ray**.
The depth/scene fixture remains 1500 × 844. `EXT_disjoint_timer_query_webgl2`
queries enclose just the prepared GPU draw: no diagnostic readback, source upload,
hierarchy construction or absolute CPU verification lies in the timed region.
There are six warmups and 30 retained samples, with alternating source-provider
order for the absolute solver. Queries reject a disjoint timer.

On Chrome 161 / M3 Pro ANGLE Metal, the partial-cloud absolute solve (1030
intervals) costs 48.373 ms median with copied knots versus 48.383 ms with direct
atlas access; median paired difference is −0.022 ms. The two providers have
essentially the same cost in this probe. The temporal moving-camera solver
(13 intervals, no kernel-TV queries) costs 2.816 / 1.645 ms median in two separate
runs; nearest-rank-index p95 is 5.103 / 1.931 ms. This variability is retained,
not hidden by averaging the runs. These are isolated repeated-ray throughput
probes, **not** full-frame timings, an extrapolation to full resolution, or a
Silly-le-Long regression measurement. Divergent rays, cache scheduling and
history reprojection are not represented.

The GPU consumer therefore has not passed the production performance gate.
Direct texture access removes a round trip but does not make the certified
integrator cheap enough to activate indiscriminately on surfaces. The active
renderer, its image quality and its GPU workload remain unchanged: all changes
in this checkpoint are diagnostic-only. A production candidate still needs
shared/sparse scheduling with bounded spatial and temporal error, stable source
snapshots, correct per-material composition, then equal-condition image,
startup and frame-interval comparisons on Silly-le-Long and another recording.
The existing numerical allowances remain engineering margins for the specified
interpolated model, not a proof of every GPU floating-point operation or of the
underlying radiative-transfer approximation.

```sh
GPU_CHECK=1 GPU_TIMING=1 GLOBAL_REGULARITY=gpu node scripts/perf/atmosphere-tile-physical.mjs
GPU_CHECK=1 GPU_TIMING=1 node scripts/perf/temporal-scattering.mjs
npx tsc --noEmit -p scripts/perf/tsconfig.atmosphere.json
```

### Rejected shared tile-query consumer experiment

The next experiment reused the existing 32-depth-bin, 8 × 8-pixel cloud-bound
atlas inside the absolute GPU integrator. A query unions the intersected bins;
endpoint derivative cones tighten its transmission interval. Using only these
bounds exhausted the 8192-part evaluation budget on the first physical ray:
fixed endpoint uncertainty does not disappear with subdivision. Returning to the
original fine hierarchy queries below a general interval width of 1/512 made
all nine physical rays converge within the unchanged tolerance and independent
dense-reference error checks. It nevertheless required more intervals:
180→264, 257→337, 259→337, 520→631, 1030→1106, 1029→1096, 175→197,
200→228 and 202→237.

A second variant memoized identical transmission/derivative hierarchy queries
within an interval. An initially tempting comparison against a uniform-disabled
cache was misleading: that shader still carried the cache's private state and
control flow. The final paired test instead imported the **exact original
shader from commit `30eb7783`** as its baseline. It used the preceding section's
32 × 32 repeated-ray protocol, four alternating variants, six warmups and 30
retained samples per variant, outside builds/tests:

| Variant | Median GPU draw | Estimated p95 |
| --- | ---: | ---: |
| Exact preceding baseline, direct atlas | 48.363 ms | 48.449 ms |
| Memoized queries, copied knots | 50.879 ms | 51.432 ms |
| Memoized queries, direct atlas | 50.931 ms | 51.502 ms |
| Shared tile bounds with fine fallback, direct atlas | 53.142 ms | 53.653 ms |

Median paired differences against the exact baseline were +2.606 ms for the
memoized/direct-atlas variant and +4.742 ms for the shared-bound variant. There
is no measured improvement to ship. Fewer duplicated source-level queries do
not guarantee less GPU work; the shader's additional state/control flow and the
larger integration workload matter. These observations do not isolate register
spilling as a cause, and do not claim a full-scene timing or FPS result. Shared
atlas construction is excluded from the timer, so adding its cost cannot rescue
the measured consumer regression.

Both changes were removed from the default reference tool; its source and the
physical fixture are restored byte-for-byte to `30eb7783`. The active renderer
was never changed. The negative experiment is retained as an unapplied
[patch](experiments/shared-cloud-query.patch), with
[raw paired GPU measurements and nine physical checks](experiments/shared-cloud-query-cost.json).
The patch passes `git apply --check` against the stated base. To reproduce it,
use an isolated checkout of that base with dependencies and a Vite server, copy
the patch there, then run:

```sh
git apply shared-cloud-query.patch
git show 30eb7783:scripts/perf/gpu-bounded-atmosphere-reference.ts > scripts/perf/gpu-bounded-atmosphere-baseline.ts
GPU_CHECK=1 GPU_TIMING=1 GLOBAL_REGULARITY=gpu node scripts/perf/atmosphere-tile-physical.mjs
```

As for the other fixtures, supply `PROFILE_ORIGIN`, `CHROME_PATH` and
`PLAYWRIGHT_MODULE` when the server/browser/module differs from the defaults.
The patch is a rejected diagnostic, not a production feature or an accepted
optimization. This result rules out this particular fixed-bin consumer as the
next implementation path; it does not rule out a genuinely shared radiance
solve, where the integral itself rather than only its query metadata is reused.

### Shared integrals across canonical pixel rays (inactive model reference)

The next scheduling reference shares the **integral itself**, instead of making
all pixels solve it using shared metadata. `reuseSharedScattering` returns the
Float32 anchor correction, scaled per RGB channel by the ratio of endpoint
clear contributions. It performs no current absolute integration and applies
no integrated delta update. Any nonnegative scale is a change of basis, not an
assumption that source changes are purely multiplicative: the full residual
kernel is still bounded.

For scaled old cumulative source C₀, current source C₁, transmissions T₀/T₁ and
uniform weights w₀/w₁, the change omitted by sharing is

```
∫ (T₁ − T₀ − w₁ + w₀) dC₀
+ (T₁(1) − w₁) (C₁(1) − C₀(1))
− ∫ (C₁ − C₀) dT₁.
```

The first term is bounded by the maximum absolute transmission/weight difference
times variation(C₀) in each bin; the last uses a coupled kernel enclosure times
variation(T₁). The endpoint, inherited anchor error, channel scaling and Float32
value rounding also consume the **current** tolerance. Variation(C₀) is split at
every source knot and includes decreasing and clamped RGB channels; C₀(1) alone
is not a valid replacement for that variation. Progressive 1/2/4/8/16/32 bins
refine the bound. A rejected candidate returns no usable correction. This is a
CPU/model reference with engineering numerical allowances, not a GPU arithmetic
proof or an implementation in playback.

`SPATIAL_CHECK=1` extends the physical depth fixture with an 8 × 8 block of
canonical pixel centres. Rays come from the actual reversed Float32 depth
texture at 1500 × 844 and MSAA4. For each of three physical cloud positions, an
initial single-anchor probe shares with only 16, 3 and 5 of the 64 rays. This
includes the anchor and does **not** justify reusing one value over a whole tile.
A second scheduling probe treats horizontal strips independently and subdivides
rejected runs. Every assigned pixel receives its own certificate; acceptance
at the ends never implies acceptance in between. An anchor solve is performed
only when the scheduler needs another group. Separate absolute/dense solves
verify the accepted members and are excluded from the following candidate
scheduler's solve counts:

| Cloud north position | Anchor solves for 64 pixels | Shared pixels | Certificate queries, including rejected attempts |
| --- | ---: | ---: | ---: |
| 0 m | 8 | 56 | 1800 |
| 400 m | 40 | 24 | 8744 |
| 800 m | 24 | 40 | 6424 |

All 192 final pixel assignments pass their independent dense-reference error
checks at the unchanged tolerance `1e-8 + 1e-4 * current C(1)`. Anchors use
`1e-10 + 1e-5 * C(1)`; their retained error is propagated, never reset. The
candidate scheduler requires 72 anchors versus 192 independent solves in this
fixture, but the diagnostic itself also executes the independent verification
solves. [The compact result record](experiments/shared-integral-summary.json)
contains acceptance, query counts and maximum error/budget ratios.

This establishes bounded sharing between the **specified rays**. It does not
certify the continuous footprint between their centres, mixed MSAA edges,
transparent layers, a full-camera scheduling layout, or a full-scene image.
The current horizontal-strip layout is an experiment, not a general optimal
orientation or a recording-specific runtime shortcut. Certificate construction
still involves many queries; no GPU throughput, startup or FPS improvement is
claimed. Those costs must be measured after a GPU implementation with genuine
shared anchor storage, stable field/source snapshots and per-material
composition, before any activation in Silly-le-Long or another recording.
The physical atlas/readbacks in this fixture remain diagnostic-only.

```sh
SPATIAL_CHECK=1 GLOBAL_REGULARITY=gpu node scripts/perf/atmosphere-tile-physical.mjs
npx vitest run test/render3d/SharedScattering.test.ts
npx tsc --noEmit -p scripts/perf/tsconfig.atmosphere.json
```

Seven targeted tests cover identical sharing, coupled geometry/nonuniform
source changes, rejection without a usable value, inherited expired confidence,
canonical geometry/Float32 validation, nonmonotone/clamped channels, and changes
to the replaced direct-source weight. Active rendering code is unchanged.

### GPU shared-integral certificate with per-anchor variation (inactive)

`GpuSharedScatteringReference` ports the preceding sharing identity to GPU. It
retains one 32 × 1 RGBA32F variation texture for the currently prepared anchor
(512 bytes, not a full-camera storage estimate). A GPU producer bounds source
variation on each depth bin, including raw RGB clamping, before any candidate
certificate consumes it. Aligned coarse bins may sum these finer bounds;
channelwise anchor normalization scales them without rebuilding the producer.
A complete numeric key covers all source nodes, medium and geometric kernel
parameters. Equal map/texture identities do not preserve old content. Raw source
nodes must already be Float32, and validity flags are cleared before rebuilding.
The diagnostic still uploads nodes and reads results for verification; this is
not a proposed playback API or a GPU-resident camera cache.

The first GPU version shared only eight of 192 pixels. Instrumentation isolated
its main loss of precision in cloud-gradient bounds over narrow, elongated ray
tubes. The existing clipped-gradient query tightened only 2 × 2 cells. An
optional `CLOUD_CLIPPED_LONG_CELLS=8` path now visits at most 2 × 8 cells in either
orientation and clips each gradient to the actual query rectangle. Wider
rectangles retain the hierarchy fallback and invalid bounds still reject.
**The default remains 2 × 2**, preserving the preceding shader path; only the
new diagnostic consumer opts into the extended query.

With extended clipping, GPU anchor solves and GPU certificates assign all 192
physical pixels correctly using 8 / 40 / 24 anchors, as in the CPU scheduler.
The final tolerance remains `1e-8 + 1e-4 * current C(1)`; every accepted value is
checked against an independent dense reference. GPU anchors use
`5e-9 + 5e-5 * C(1)`, and carry that entire error into the final budget. The
CPU scheduler's tighter anchor request (`1e-5 * C(1)`) exhausted the generic GPU
integrator's numerical budget; changing the **anchor allocation** does not
relax the final acceptance tolerance. No exhausted anchor is used.
All 2304 produced variation bounds also enclose the corresponding independent
CPU analytic bounds. Seven additional checks refuse expired confidence, a
changed replaced-source weight, non-Float32 or incomplete RGB source knots,
subnormal coefficients, and reuse after actual
WebGL context loss and restoration. An instance requires recreation after
context loss; rebuilding external cloud/source snapshots and a fresh anchor
remains the caller's responsibility. The restored old instance cannot certify
its stale history.

The independent bounds verifier covers 498 physical/signed rectangles with
234080 value/gradient samples and 16434 ray samples. It includes elongated
rectangles in both orientations, clamped field edges and grid alignment. The
extended coupled-transmission verifier passes 99000 samples, including invalid
root rejection through the fade. The default 2 × 2 verifier also passes. Nine
physical GPU integrations and nine temporal GPU frames keep their previous
values, error bounds and reuse decisions after the uniform-setup extraction.

GPU timing uses two candidates in the partial-cloud fixture: one accepted and
one rejected. Each repeats its actual ray across a 32 × 32 target; the producer
still draws only 32 × 1. Timers exclude node uploads, readbacks and independent
verification. The certificate, producer and corresponding absolute solve are
alternated, with six warmups and 30 retained samples. This is the same Chrome
161 / M3 Pro Metal environment as above, outside builds and tests:

| Work | Progressive certificate | Direct 32-bin certificate | Direct 32-bin repeat |
| --- | ---: | ---: | ---: |
| Accepted candidate certificate | 18.879 ms | 9.527 ms | 9.504 ms |
| Rejected candidate certificate | 18.904 ms | 9.548 ms | 9.528 ms |
| Variation producer, accepted probe | 0.0335 ms | 0.0220 ms | 0.0223 ms |
| Corresponding absolute solve, accepted probe | 23.707 ms | 23.609 ms | 23.599 ms |

Every nontrivial accepted candidate needed 16 or 32 bins in the progressive
probe. Evaluating the same 32 fine bounds directly avoids the preceding coarse
work and retains the 72-anchor assignment. The new reference defaults to that
path; `SHARED_PROGRESSIVE=1` retains the control. Direct certificates perform
66 cloud queries instead of 128 at 32 progressive bins. Full scheduling still
issues 3704 / 5320 / 5304 cloud queries in the three 64-pixel blocks, including
rejected attempts. The partial-cloud block needs 40 absolute anchor solves plus
80 nontrivial certificates for 64 output pixels. Therefore the cheaper
**individual** certificate and reduced solve count do not prove a cheaper full
scheduler. In particular, a rejected certificate adds work before fallback.

The [result record](experiments/gpu-shared-integral-summary.json) includes raw
paired timings, both repeats, numerical checks and the per-cloud scheduling
counts. No whole-frame timing, camera-cache memory budget, Silly-le-Long image,
startup or FPS improvement is claimed. A batched GPU scheduler with real anchor
storage, a profitable rejection policy, actual atlas providers and per-material
composition still has to pass those gates before activation. Continuous pixel
footprints, mixed MSAA edges and transparent layers are not certified by these
canonical centre-ray tests. The bounds concern the interpolated model and retain
engineering Float32 margins, not a universal proof of GPU arithmetic or physical
LUT approximation error. Active rendering remains unchanged.

```sh
SPATIAL_CHECK=1 GPU_SHARED_CHECK=1 GLOBAL_REGULARITY=gpu node scripts/perf/atmosphere-tile-physical.mjs
SPATIAL_CHECK=1 GPU_SHARED_CHECK=1 SHARED_TIMING=1 GLOBAL_REGULARITY=gpu node scripts/perf/atmosphere-tile-physical.mjs
CLIPPED_LONG_CELLS=8 node scripts/perf/multi-cloud-bounds.mjs
CLIPPED_LONG_CELLS=8 node scripts/perf/gpu-cloud-transmission-difference.mjs
```

### Value-only transmission and shared RGB extrema (inactive)

The shared-integral certificate needs a transmission **value** enclosure, but
previously requested the full transmission/derivative result. The new
`gcdDifferenceValueBounds` validates both physical roots, the signed-difference
root, the input domain and finite projected endpoint geometry. It then uses the
same coupled warp, clipped-gradient and fade-difference enclosure. It omits the
independent old/new transmission intersection and promises no derivative. The
separate current-field derivative bound used in the kernel residual is retained.
A zero signed root plus equal through values proves zero **vertex** difference;
geometry drift is still bounded. Texture identity alone never selects this
shortcut. Nonzero vertex differences or unequal through values retain the delta
field calculation. The full value/derivative API remains available and shares
the common coupled expression.

Two opt-in kernel changes remove repeated work without changing its mathematical
bound. `GK_CACHE_VALIDATION` validates immutable kernel/source data once within
a fragment and caches the identity decision. Its key includes the mutable RGB
normalization, so changing that normalization revalidates the cache.
`GK_VECTOR_RANGES` computes RGB extrema and slopes in common texture traversals,
rather than repeating each traversal per channel. Both default off for existing
consumers; only the experimental shared certificate opts in. A verifier primes
the cache with unit normalization before changing it, including identical source
nodes with nonunit scaling and invalid normalization values.

The combined path passes 275319 independent kernel samples and eight invalid
cases. The transmission verifier now checks full and value-only bounds over
changed and identical vertex grids: 198000 samples / 396000 value-enclosure
checks, plus derivatives for the full API. Eight invalid geometry/root cases
exercise the exact-zero shortcut, including overflowing projected positions.
The physical fixture retains its dense checks, propagated uncertainty and final
`1e-8 + 1e-4 * C(1)` tolerance.

On identical legacy-width candidates, the final full/scalar control costs
9.613 ms median for an accepted certificate and 9.576 ms for a rejection.
Value-only transmission, cached validation and common RGB traversals together
cost 4.483 / 4.473 ms. Corresponding absolute solves cost 23.650 / 23.799 ms in
the control and 23.614 / 23.762 ms with the optimized certificate. These use the
preceding 32 × 32 repeated-ray protocol; they are not frame times.

A cumulative replay benchmark now measures **all** work requested by a candidate
scheduler. It records the GPU anchor solves and certificate attempts, then
replays those requests and the 64 independent solves in A/B/B/A order within
each unchanged cloud pose. Each logical ray is repeated across a 32 × 32 target;
variation producers remain 32 × 1. Synchronous draw taps warm the exact bindings
and finish diagnostic uploads outside each query, then time one draw. Queries
end before diagnostic readbacks. Shared totals include anchor solves, variation
production, accepted certificates and rejected certificates. Replay must retain
the same values, errors and decisions. These are coherent kernel-workload
comparisons, not a batched native camera implementation, CPU latency or playback
measurement.

The eight-wide scheduler gives cumulative shared/independent ratios of
0.532/0.535, 0.873/0.873 and 1.002/1.001 in the three poses. Thus the original
solve-count reduction still failed to establish a gain in every case.
The scheduling probe now starts from adjacent pairs and splits rejections; a
fresh anchor is assigned directly with its computed uncertainty after checking
the current budget. Certifying that same freshly solved pixel again is
unnecessary. Every other assigned pixel still requires its own certificate;
no endpoint implies acceptance of an intervening ray.

| Cloud north position | Anchors for 64 pixels | Non-anchor certificates | Shared/independent GPU cost, two orders |
| --- | ---: | ---: | ---: |
| 0 m | 32 | 32 | 0.740 / 0.741 |
| 400 m | 40 | 32 | 0.785 / 0.776 |
| 800 m | 32 | 32 | 0.770 / 0.769 |

All 192 final assignments pass their dense-reference checks, and 3072 produced
variation bins enclose their independent CPU analytic bounds. Pair scheduling
uses more anchors (104 versus the old 72), while its smaller number of failed
attempts produces a lower measured total. The bounds and quality tolerance were
not relaxed. `SHARED_STRIP_WIDTH=8` retains the wide control; 2, 4 and 8 are
supported experiment sizes. `SHARED_FULL_TRANSMISSION=1`, `SHARED_REVALIDATE=1`
and `SHARED_SCALAR_RANGES=1` retain the unoptimized callback controls.

[Raw draw timings, replay totals and validation metrics](experiments/fast-shared-integral-summary.json)
are retained. The roughly 21–26% cumulative improvement applies to these three
synthetic physical blocks and their repeated-ray workloads. It does not prove a
native FPS gain, camera-wide memory bound, correct continuous/MSAA footprint
reconstruction, transparent composition or performance on another GPU. The
prototype still uses diagnostic node uploads/readbacks and CPU scheduling.
Actual atlas providers, GPU batching, per-camera cache ownership and the
Silly-le-Long/second-recording image, startup and frame-interval gates remain
necessary before activation. Existing playback rendering is unchanged.

```sh
KERNEL_FAST_RANGES=1 node scripts/perf/gpu-scattering-kernel-difference.mjs
CLIPPED_LONG_CELLS=8 node scripts/perf/gpu-cloud-transmission-difference.mjs
SPATIAL_CHECK=1 GPU_SHARED_CHECK=1 SHARED_BATCH_TIMING=1 GLOBAL_REGULARITY=gpu node scripts/perf/atmosphere-tile-physical.mjs
```

### Native lazy direct-source atlas and live revisions

`AtmosphereTables.aerialDirectSources()` now exposes an optional GPU companion to
the **currently recombined native volume**. It reads the same spectral terms,
source altitudes, azimuths and Sun/Moon irradiance multipliers. Its two stacked
layers contain direct Rayleigh + direct aerosol radiance per RGB loss, one for
each source. Multiple scattering is excluded. No CPU readback constructs this
atlas, and no diagnostic shader replacement is needed. The ordinary total atlas
and the material fog remain unchanged.

The allocation and draw occur only when requested. Repeated requests for the
same terms and illumination reuse the result. A new terms draw, medium change,
illumination change, invalidation or disposal makes the old handle non-current;
`isAerialDirectCurrent()` checks that state. Its revision identifies live content,
**not an immutable retained texture snapshot**. Old handles share the texture
that a later request overwrites. Temporal consumers must copy old data or reject
its history; retaining a handle or texture identity is insufficient. New sources
are unavailable until sky views and the native total have been recombined.
The existing owner context-loss path calls `AtmosphereTables.invalidate()`.

The native-source verifier compares all RGBA texels against the independently
maintained diagnostic direct shader for day, low Sun and a lunar sky at a second
observer altitude: 16791000 finite component checks match exactly. It also reads
the complete total atlas before/after each request and checks that every value
and the native light uniforms remain unchanged. The source texture contains
524233 **negative raw RGB components** in those tests. Signed linear RGB is not
negative photon energy; independently clamping direct and multiple components
would not preserve their sum. For example, `max(-1 + 2, 0) = 1`, whereas
`max(-1, 0) + max(2, 0) = 2`. The provider therefore leaves RGB raw. This is a
concrete requirement for native composition: the current cache diagnostic's
explicit per-source-clamped model does not itself verify the native mixed
source/clamp ordering. No new correction is applied to playback by this change.

Native cloud weighting also needs its real adapter. The fog's uniform source
weight comes from `lightUnderClouds()` when surroundings have been measured; it
selects the Sun or Moon's `cloudTransmission(body)`, while the mean also receives
the measured diffuse radiance. Surface cloud shadows fade to their supplied
**RGB at-eye beam**, not to the fog's generic scalar automatically. Source
identity, measurement state, exposure (`volume.scale`) and the field-edge fade
must remain distinct when native cache inputs are assembled. The new API uses
the native illumination parameters rather than reconstructing them from a probe.

The optional packed texture is 965 × 1450 RGBA32F: 22388000 bytes (about
21.35 MiB), excluding existing tables. This cost is absent when the API is unused;
it is not a camera-cache memory budget. At equal resolution on Chrome 161 / M3
Pro, 30 alternating warm GPU samples measure 0.912 ms median for this producer
versus 1.329 ms for the diagnostic producer. The total-atlas recombination lies
outside those source-only timers. First-call wall samples measure CPU enqueue
latency only and do not establish cold-start or whole-frame performance.
[Raw measurements and source checks](experiments/native-aerial-sources-summary.json)
are retained.

`NATIVE_SOURCES=1` lets the physical fixture consume this native texture while
leaving its native total intact. Its 192 dense pixel checks, seven refusal
scenarios and 3072 variation checks pass; pair scheduling still needs 32 / 40 /
32 anchors. Node-readback instrumentation and the clamped diagnostic model remain
in that fixture, so this is not yet a GPU-resident playback integration or an
image/performance result on Silly-le-Long. The dormant API does not add a per-frame
pass, source attachment or texture fetch to existing playback.

```sh
node scripts/perf/native-aerial-sources.mjs
NATIVE_SOURCES=1 SPATIAL_CHECK=1 GPU_SHARED_CHECK=1 GLOBAL_REGULARITY=gpu node scripts/perf/atmosphere-tile-physical.mjs
```

### Signed RGB kernels for native source decomposition

The optional `ScatteringPath.sourceMode: "signed"` keeps raw linear RGB in the
cumulative source `C = S * (1 - exp(-tau))`. The existing default still clamps
that source. These modes describe the RGB basis, independently of the signed
`[-1,1]` transmission-difference domain. Kernel comparisons reject mixed source
modes; spatial variation cache keys include the mode.

The variation bound uses `max(abs(Sa), abs(Sb)) * delta(loss) +
max(loss) * abs(Sb - Sa)`. The derivative enclosure retains the unmodified source
slope, including across zero. Coupled kernel differences retain signed old RGB
in the extinction-difference product. Relative error budgets use `abs(Cend)`;
a zero endpoint still requires the absolute budget. A finite, nonnegative
normalization ratio is usable for negative endpoints as well as positive ones;
zero denominators and unsuitable ratios fall back to unit scaling. This does
not assume that a changing source is a scalar multiple: the residual kernel is
still bounded. GPU variants select the source model at shader compilation,
without adding a per-fragment mode branch to existing diagnostics.

CPU tests compare the signed integral against the independently subdivided
identity `max(S,0) - max(-S,0)`, including zero crossings, wholly negative
endpoints and optional derivative bounds. Camera/extinction/source-change bounds
and spatial/temporal transport are also checked. The GPU quadrature verifier
passes 16 cases against dense sums reconstructed from actual reversed Float32
MSAA depth. The signed coupled-kernel verifier checks 275319 samples and eight
invalid-input cases with cached validation and vector RGB ranges enabled. The
moving temporal GPU fixture also passes.

With `SIGNED_SOURCE=1 NATIVE_SOURCES=1`, the physical spatial fixture passes all
192 dense pixel comparisons, seven rejection scenarios and 3072 GPU-produced
variation bounds. Pair scheduling retains 32 / 40 / 32 absolute solves; it does
not relax the final `1e-8 + 1e-4 * abs(Cend)` budget. Alternating independent /
shared then shared / independent GPU replays, with each ray repeated on a 32²
target, give cumulative shared/independent ratios of 0.72755 / 0.72745,
0.77428 / 0.77267, and 0.75513 / 0.75416. Timers include anchor integrations,
variation production and all certificate attempts, including rejections.
Uploads, diagnostic readbacks and CPU scheduling lie outside these timers.
They measure diagnostic kernel workload, not native batched frame time or
startup. [Results](experiments/signed-atmosphere-sources-summary.json) retain
bounds, decisions and timer totals.

Default-mode GPU quadrature, coupled-kernel, moving temporal and native spatial
fixtures also pass. The active fog/material shaders and their source/clamp order
are unchanged; no cache is enabled in playback. Signed integration removes one
prerequisite error, but does **not** yet establish correct native direct/diffuse
recomposition: the total-source clamp, diffuse mean, source-specific cloud
weights and before-transparency/ground-adjacency composition still need their
adapter and full-image checks. Silly-le-Long and another recording still need
matched startup, image and frame-interval measurements after that integration.

```sh
SIGNED_SOURCE=1 node scripts/perf/gpu-bounded-scattering.mjs
SIGNED_SOURCE=1 KERNEL_FAST_RANGES=1 node scripts/perf/gpu-scattering-kernel-difference.mjs
SIGNED_SOURCE=1 GPU_CHECK=1 node scripts/perf/temporal-scattering.mjs
SIGNED_SOURCE=1 NATIVE_SOURCES=1 SPATIAL_CHECK=1 GPU_SHARED_CHECK=1 SHARED_BATCH_TIMING=1 GLOBAL_REGULARITY=gpu node scripts/perf/atmosphere-tile-physical.mjs
```

### Native total source, clamp audit and signed decomposition

`aerialPathSource(ray, azimuth)` now exposes the native total source **before
clamping and exposure**. `aerialPath` retains the existing `max(source, 0) * scale`
operation. Its two atlas samples, interpolation, uniforms and caller contract
remain the same. No cache binding, correction pass, texture allocation or
additional texture lookup is enabled by this helper.

The native-source verifier now also renders a multiple-scattering-only atlas
from the existing spectral terms. For nine illumination/altitude combinations,
it compares native total RGB against the sum of independently rendered
Sun-direct, Moon-direct and combined multiple contributions: 18889875 RGB
component comparisons pass a stated Float32 engineering allowance
`16 * 2^-23 * sum(abs(components)) + 1e-30`. The maximum observed error uses
less than 7.5% of that allowance. This verifies the supplied interpolation and
RGB decomposition, not physical LUT or spectral-model accuracy. Direct-source
checks now cover 50373000 finite RGBA components against the separate diagnostic
shader; native total contents and light uniforms still remain unchanged.

The total-source clamp is inactive in the tested daylight, low Sun, lunar-only,
crepuscular and high-altitude skies, but **is active** with Sun at -18° and Moon
at -25° at 120 m: 23932 raw RGB components are negative, with minimum
`-5.93974469609293e-8` before exposure. Three sampled ray components also retain
negative values through the new helper. Small unexposed values cannot simply
be treated as zero: scene exposure and composition still apply. The test with
both irradiance multipliers set to zero returns zero. This evidence rules out
assuming a globally inactive clamp when the cache adapter is assembled.

A frozen copy of the pre-refactor sampling shader is the GPU regression oracle.
Across 513 directions/distances for each of the nine skies, all 18468 RGBA
components of the ordinary clamped/exposed path match that oracle exactly.
The raw helper also returns finite signed values. On Chrome 161 / M3 Pro,
30 alternating warmed 128² sampler draws give medians 0.11454 ms for the helper
wrapper and 0.11550 ms for the frozen legacy path. This isolated probe shows no
sampler regression; compilation, uploads, readbacks, startup and whole-frame
work lie outside the timers. It does not replace matched playback-image and
frame-interval checks after cache integration.
[Audit data and timings](experiments/native-aerial-composition-summary.json)
are retained.

The remaining native adapter must account for the original total clamp, the
final airlight clamp and the measured diffuse mean. It must not substitute a
sum of individually clamped direct and diffuse sources. The raw helper makes
that ordering available without changing current playback; it does not yet
apply a correction or enable temporal reuse in native materials.

```sh
node scripts/perf/native-aerial-sources.mjs
```

### Native material composition adapter, without global shader changes

`aerialCorrectionShader(fragmentShader)` in `AerialComposition.ts` expands and
adapts the native fog chunks **only for an opted-in material**. Its owner calls
it from `onBeforeCompile`, supplies `bool aerialPathCorrection(vec3 ray, out
vec3 integral)` and a provider-specific program cache key. Uniform/texture data
changes must not produce new program keys. Unsupported custom shaders, repeated
application and changed native fog contracts are rejected before an adapted
source is returned. The global shader chunks and ordinary `AerialFog.ts` remain
unchanged, preserving ordinary program source/cache keys. No active renderer
imports this adapter yet; no extra target, pass, lookup or readback is enabled.
Keeping the adapter local also avoids invalidating ordinary compiled programs
merely because optional source code was added.

The provider returns a full-ray signed integral `I` in current scene linear
units, including exposure: the sum of `integral (T_source - nativeUniformWeight)
dC_source` for the supplied direct sources. It must establish current path,
depth/coverage, camera/target, source/field snapshot and composed-output error
validity. Returning false, zero or nonfinite data retains native composition.
A texture identity is not a validity certificate. This adapter does not provide
that cache ownership or history-rejection implementation itself.

The native total-source clamp remains in the baseline. In particular its
`max(S_total,0) - S_total` gamut residual is retained, not relabelled as physical
multiple scattering or discarded on dark skies. Only the **final** airlight
clamp is deferred. If `R` is the native pre-final-clamp airlight, the corrected
sky contribution is `max(R * (1-T) + I, 0)`. It is composed directly, rather than
subtracting a large old sky contribution after adding it to the surface. The
surface's attenuation stays unchanged. Under the existing ground-adjacency
model, the sky term receives its remaining `(1-groundShare)` weight; texture
neighbourhood lighting stays in its original material stage. This preserves that
existing approximation, rather than deriving a new ground-scattering model.
Transparent blending happens afterwards, with unchanged alpha. Fog-exempt
materials and exponential-fog scenes do not consume the native correction.

The final clamp is 1-Lipschitz in the supplied integral, and a sky share in [0,1]
does not amplify its error in real arithmetic. This is not a GPU rounding proof.
Enabled shader compilation can reassociate Float32 operations, including on the
fallback branch; composition rounding must be included in the provider's error
budget. No independent direct/diffuse gamut clamps are introduced.

`native-aerial-composition.mjs` verifies 96 configurations / 393216 RGBA
comparisons using real Basic and textured Lambert materials. Constant-source
closed-form integrals supply an independent composition reference. Cases cover
signed corrections, crossing the final clamp, negative native total RGB, zero
at-eye transmission, a directional residual at its azimuth seam, HDR values,
zero/rejected/NaN/infinite providers, opaque surfaces, textured ground with its
neighbourhood mipmap stage, multiple transparent layers and fog-exempt overlays.
RGBA32F and RGBA16F targets use reversed Float32 depth; the latter retains four
samples. Narrow edge geometry produces 64 partially covered resolved pixels,
so MSAA is exercised rather than just requested. Alpha matches exactly. Normal
rendering matches the frozen legacy fog exactly. Adapted output stays inside
explicit format-scaled rounding allowances (maximum observed budget use 0.623
for Float32 and 0.707 for Float16). All global fog chunks remain unchanged after
adapted rendering. These tests establish composition for the supplied synthetic
integrals; they do not establish production history validity or full-scene image
quality with a real cache provider.

A short final default-rendering check uses Chrome 161 / M3 Pro, simulation-only
views, visible controls, 1000×800 CSS viewport, DPR 2, pinned ratio 1.5 and equal
1500×844 buffers. Parent/current five-second results are:

| Recording interval | Ready, ms | Submissions/s | p99, ms | Maximum, ms | >50 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Silly-le-Long 79–84 s | 1245 / 1147 | 59.98 / 60.21 | 22.9 / 21.0 | 26.8 / 24.3 | 0 / 0 |
| Maffliers 0–5 s | 1442 / 1412 | 58.42 / 58.44 | 34.2 / 35.4 | 39.3 / 40.6 | 0 / 0 |

Terrain/decor/ways/railway counts match (394/397/4 on Silly; 1027/245/26 on
Maffliers); ordinary shader-program counts match at 88 and 64 respectively.
No page or invalid WebGL operation was recorded. These short startup/cadence
checks do not prove a speedup, cold-start completeness or constant 60 FPS.
The ordinary runtime code and shader sources are unchanged in the final design.
The separate 30-pair warmed 128² alpha-draw probe reports about 0.180 / 0.178 ms
for native/frozen legacy; its GPU query spans can include CPU submission gaps
and are not whole-frame or startup evidence.
[Composition cases, timings and playback records](experiments/native-fog-material-adapter-summary.json)
are retained.

Forty targeted tests, the atmosphere diagnostic TypeScript project and the
production build pass. Next integration must supply GPU-resident per-view cache
bindings, coherent source/field lifetimes, current reversed-depth/coverage and
error checks, including transparent/auxiliary paths. Actual enabled-cache images,
startup, memory and frame-interval comparisons on both recordings remain gates.
No playback cache or production performance gain is claimed by this adapter.

```sh
node scripts/perf/native-aerial-composition.mjs
```


### GPU-resident aerial cache and native canonical-ray batches

`AerialViewCache` is an optional, currently unimported owner for one GPU cache per
camera/render target. Its 64 MiB default cap covers 24 bytes per pixel: signed
scene-linear correction plus original reversed Float32 depth in RGBA32F, and
usable ray-box radii plus an upward rounded error/tolerance ratio in RGBA16F.
At 1500 × 844 one view needs 30,384,000 bytes. Allocation is lazy. It performs no
GPU readbacks. Nested mirror bindings restore the enclosing view; resize,
disposal, context loss, a changed source predicate or an unsupported depth target
reject stale data. Translation requires a producer-certified observer box.

A hit requires the actual material fragment ray to lie inside the producer's
continuous ray box, with projection rounding subtracted and radii rounded down.
Error ratios round up, with normal HalfFloat storage to avoid subnormal flushing.
The producer must cover all observer positions in its declared box, current
lighting/cloud/exposure inputs, and numerical error. A miss requires a fresh
integral; it must not be interpreted as a zero correction. The material-local
composition adapter remains the integration point, before alpha/ground adjacency.
Neither the cache nor its adapter is enabled in the ordinary renderer.

`scripts/perf/aerial-view-cache.mjs` verifies 22 GPU cases using a homogeneous
analytic transport field: stable views, rotation, selective occluder rejection,
certified observer motion, changed input epochs, invalid/unwritten certificates,
other cameras and target resizing. It checks actual GPU fragment rays against an
independent CPU formula. Explicit fixed-24 depth quantization rejects 1024/1024
paths where reversed Float32 accepts them; the hardware-requested D24 control on
this backend does not distinguish precision and proves no driver allocation fact.
These are consumer checks, **not** a native sky/cloud ray-box producer proof.
The analytic fresh formula is cheaper than cache lookup; its timings are an
overhead control and do not establish a playback improvement.

`BATCH_CHECK=1 NATIVE_SOURCES=1 GPU_CHECK=1 SIGNED_SOURCE=1` on
`scripts/perf/atmosphere-tile-physical.mjs` additionally evaluates 32 **distinct**
canonical rays directly from the resolved simulation depth and the native direct
Sun atlas. Ray/source-node inputs stay on GPU. Diagnostic readbacks check the
actual calculated rays and nine probes against independent dense integration,
including three cloud positions. All 96 rays converge with unchanged accuracy
(absolute 5e-9 per channel plus relative 5e-5 of the absolute endpoint).
Different shader arithmetic reconstructs slightly different Float32 rays than
the scalar diagnostic; each probe therefore uses its own actual GPU ray for the
dense reference, rather than assuming identical inputs. The largest observed
error/enclosure ratio is 0.185. This bounds integration on the canonical ray;
it does not yet certify a surrounding ray/observer box or changed cloud inputs.

With `BATCH_TIMING=1`, 30 alternating warm GPU pairs compare prepared source knots
against fetching the same native atlas nodes on demand, at the same 32 × 1 window.
Prepared/on-demand medians are respectively 5.936/6.508 ms, 23.092/25.449 ms and
4.488/4.953 ms for the three cloud positions. Queries exclude diagnostic readbacks
and run away from tests/builds. On-demand fetching is slower and is retained only
as a diagnostic control. Even the prepared reference is far too expensive for a
full camera pass: these timings prohibit enabling this solver per pixel. They
are not whole-frame FPS, startup, or production performance claims.

A separate five-second simulation-only Silly-le-Long instrumentation run records
304 submitted frames: relative cloud coordinates and local observer height change
303 times, the cloud-map key changes 26 times, native source terms/azimuths twice,
and exposure three times. The same texture object is therefore insufficient for
history validity. Reuse must enclose these coordinate/observer changes and detect
actual field/source redraws; a stationary-field assumption would be incorrect.

The checked-in [raw results](experiments/aerial-view-cache-summary.json) retain
all cache rows, native reference/probe data and paired timings. Forty-four targeted
unit tests, the atmosphere diagnostic TypeScript project and the production build
pass. The active renderer imports neither new cache nor diagnostic batch code,
so its shader sources, allocations and draw path remain unchanged. Actual enabled
Silly-le-Long/second-recording image, startup, stall and memory gates remain open;
there is no claim of constant 60 FPS or completed native temporal integration.

A short before/after ordinary-playback check uses the same Chrome/GPU, 1000 × 600
scene viewport, DPR 2, pinned ratio 1.5 (1500 × 844 buffers), controls visible and
reference media hidden. Silly-le-Long 79–84 s: ready 1285/1150 ms, submission rate
60.07/60.15 FPS, p99 21.7/21.5 ms, zero >50 ms stalls in both; 394 decor objects,
397 road ways and 4 railway lines. Maffliers 0–5 s: ready 1431/1402 ms, 58.61/59.09
FPS, p99 33.3/33.4 ms, max 35.4/38.5 ms, zero >50 ms stalls in both; 1027 decor
objects, 245 road ways and 26 railway lines. Both load terrain and report no
errors. These short unchanged-path checks show no significant regression, not
constant 60 FPS or a cold-start guarantee. The historical clamped-source batch
control also passes the independent dense-reference checks.


### Global error scheduling for native aerial quadrature

The GPU reference can now use a bounded global interval list instead of the
previous depth-first scheduler, with `BATCH_GLOBAL=256 BATCH_CHECK=1 NATIVE_SOURCES=1
GPU_CHECK=1 SIGNED_SOURCE=1 BATCH_TIMING=1` on `atmosphere-tile-physical.mjs`.
It repeatedly splits the interval with the largest normalized error. Acceptance
still requires the sum of quadrature enclosures plus the same numerical allowance
to fit the same absolute/relative tolerance. No new cloud smoothness assumption,
source approximation, depth quantization or looser acceptance budget is used.
`BS_GLOBAL_CAPACITY` defaults to 32, preserving the existing temporal reference;
optional diagnostic capacities are 32, 64, 128 and 256. Exhaustion rejects the
result. A production owner would still need a valid fresh fallback.

For the same 32 distinct rays and three cloud positions, 30 alternating warm GPU
pairs give depth-first/global medians of 5.897/2.395 ms, 23.140/4.825 ms and
4.567/2.080 ms. A separate preceding measurement gives the same direction of gain
(6.380/2.595, 23.197/4.799, 4.627/2.071 ms). Three probe interval counts per cloud
position fall from 180/257/259 to 85/88/88, from 520/1030/1029 to 109/160/162, and
from 175/200/202 to 78/76/77. These are isolated solver timings, not frame FPS or
startup measurements. In particular they are still far too expensive for naive
full-camera integration and establish no enabled-playback gain.

Both signed and historical clamped source modes converge on all 96 native test
rays. Nine actual GPU rays are checked against independent dense integration;
the largest observed error/enclosure ratio is 0.202. The comparison's rays are
bit-identical to the depth-first reference in this run. Limiting capacity to 32
rejects all 32 rays at each cloud position and publishes no partial integral.
Capacity 128 is also insufficient for part of the harder cloud window; it is not
silently treated as success. Eighteen independent signed-source GPU cases cover
constant/affine/quadratic transmission, non-monotone sources, negative channels,
source zero crossings, tiny/long paths, invalid ranges and exhausted capacities.
The harder zero crossing and two non-monotone cases exhaust 256 intervals and
are correctly rejected, rather than weakening the tolerance. The existing
32-interval temporal fixture matches its prior signed results exactly (excluding
CPU timing fields).

The global list's logical maximum is 256 × 40 bytes of interval data per invocation;
actual register/spill storage is driver-dependent. This is a work reduction, not
a demonstrated memory reduction. No new production target, shader or import is
enabled. Forty-four targeted unit tests, diagnostic TypeScript and the production
build are checked alongside the GPU fixtures. Raw probes, timings and rejection
controls are retained in [the results](experiments/aerial-global-budget-summary.json).
Native camera-cache production, bounded observer/cloud-shift reuse, immutable
field epochs and full enabled-scene quality/startup/performance gates remain open.


### Continuous native source bounds for neighbouring rays

`src/render3d/AerialSourceBounds.ts` supplies optional GLSL enclosures for each of
the 25 native direct Sun/Moon source knots over a continuous ray-direction box.
The signed, unexposed RGB texels retain their native irradiance multipliers.
Bounding bilinear cell gradients bounds the entire declared angular rectangle;
the meridian's actual endpoint difference is included explicitly, so duplicated
meridian texels need not be bit-identical. No independent direct-source RGB clamp
is introduced. Source-knot bounds still need propagation through distance
parameterization, optical depth and the spatial cloud transmission before they
can authorize a cached path integral.

This provider defines **explicit bilinear interpolation** via `texelFetch`.
It assumes no accuracy for hardware linear filtering. `manualNative` on the GPU
reference uses exactly that explicit source model for its fresh solve. Enclosure generation fails closed for
wide or polar domains, coordinates outside their box, non-finite texels, invalid
alpha and incorrect atlas dimensions. The raw sampling primitive expects validated
native tiles; source readiness and epoch ownership remain the caller's duty. Boxes must cover at most
1.99 angular cells per axis; very small/large distances are excluded to keep
metric scaling in a normal Float32 domain; scaled norms avoid overflow or
underflow of component squares. A rejected enclosure
requires a fresh path, never a zero correction. The real-arithmetic cell-gradient
bound is analytical; projection/trigonometric/Float32 margins are engineering
allowances validated on the stated backend, not a universal GPU proof.

`SOURCE_BUNDLE=1 SOURCE_BUNDLE_TIMING=1 node scripts/perf/native-aerial-sources.mjs`
checks 40 direction/domain cases across nine native lighting states, including
low Sun, night, negative RGB and both celestial directions. The validation checks
1,336,500 GPU RGB samples, 276,750 independent CPU bilinear rectangle extrema and
8,352 independent geometric projections. Extrema enumeration covers every cell
intersected by a rectangle, including both sides of the wrap; these are continuous
domain checks, not confidence inferred from sparse samples. A separate signed
synthetic texture crosses zero and has a deliberately discontinuous meridian.
Nearest filtering on that texture also checks that the helper relies on explicit
interpolation. NaN, infinity, invalid alpha and wrong-sized atlas controls each
reject all 2,000 source-node domains with no usable partial bound.

The warm GPU enclosure probe is 50 × 40 fragments (two sources × 25 knots × 40
input boxes, of which 30 boxes are admissible). Thirty samples after six warmups
give pose medians between 0.1100 and 0.1571 ms. The raw per-pose timings are retained;
this is not a full-camera workload, startup cost, allocation measurement or FPS
gain. The helper itself owns no GPU allocation and performs no CPU readbacks;
all readbacks and the synthetic textures belong to the verifier.

`BATCH_MANUAL_SOURCE=1 BATCH_GLOBAL=256 BATCH_CHECK=1 NATIVE_SOURCES=1 GPU_CHECK=1
SIGNED_SOURCE=1 BATCH_TIMING=1` compares hardware-filtered and explicit-bilinear
fresh integration on the same three cloud windows and actual rays. Both pass the
independent dense-reference checks, with largest observed error/enclosure ratio
0.216. Two alternating 30-pair measurements compare the same 32 rays and global work
capacity, with cell coordinates prepared once for all 25 source knots.
Hardware/explicit medians are 2.315/2.316, 4.772/4.849, 2.505/2.447 ms, then
2.426/2.452, 4.781/4.930, 3.290/3.357 ms. The harder window retains about 1.6–3.1%
overhead in this standalone control. It remains a diagnostic, not a per-fragment
activation candidate; the eventual producer can consume the source values already
emitted alongside their bounds rather than resampling them. No whole-frame
nonregression claim follows from these probes. The clamped historical reference mode also
passes. This does not establish hardware/explicit equivalence for every lighting
condition or prove an enabled-scene image/performance improvement.

A diagnostic readback race initially returned a zero-filled atlas while Three's
asynchronous table sharing held a pixel-pack buffer. The fixture now unbinds that
buffer before each synchronous/MRT read, following the renderer's existing
`PixelRead.now` convention. This changes validation reliability, not the live
renderer. [Raw results](experiments/aerial-source-bounds-summary.json) retain the
native enclosures, seam/fault controls and fresh-integration pairs. The ordinary
renderer imports none of this new helper; no default shader, scene effect,
resolution or draw path is changed. Full native camera-cache production and
bounded observer/cloud-shift reuse, followed by enabled-scene image, startup and
performance gates, remain required before activation.

Validation also passes 44 targeted unit tests, the atmosphere diagnostic TypeScript
project and the production build (8.57 s). The build emits the same 349 hashed
JavaScript asset names as the preceding checkpoint; the helper is unimported by
the live renderer. This verifies the absence of an ordinary-renderer code change,
not completion of the native cache or its enabled-scene acceptance gates.

### Finite cloud-field support (diagnostic only)

The declared ground-map/height-fade model has a finite horizontal footprint:
`T` equals `throughAtEye` outside either projected ground slab of half-width
`4 * CLOUD_FIELD_SCALE_M` (1,800 m), or above the cloud-height plane. There is
no lower plane. `CloudFieldSupport.ts` intersects these affine constraints with
the entire visible ray, including rays starting outside and entering later.
Invalid geometry falls back to the full path; an empty support is distinct from
an invalid interval. CPU and GLSL routines include separate outward arithmetic
margins. These margins are engineering bounds validated on the stated backend,
not a universal floating-point proof or a claim about real cloud boundaries.

For cumulative radiance C with C(0)=0, the exact model decomposition is
`I = (throughAtEye - sourceWeight) * C(1) + integral_support (T-throughAtEye) dC`.
The uniform term is retained explicitly, with its numerical error reserved
before adaptive integration. Final tolerance still uses the original full-ray
endpoint. Source knots retain the original parameterization; signed RGB is not
clamped. This does not introduce a cutoff in atmospheric extinction or discard
radiance beyond the cloud map.

`BATCH_COMPACT=1 BATCH_GLOBAL=256 BATCH_CHECK=1 NATIVE_SOURCES=1 GPU_CHECK=1
SIGNED_SOURCE=1 PATH_DISTANCE_M=20000 BATCH_TIMING=1` compares identical actual
32-ray windows, native source atlases and error budgets. All three windows
converge; the compact fraction is about 0.090023. Independent dense-reference
checks pass, including `WEIGHT_SHIFT=-0.2`, which exercises a nonzero uniform
term. The 1,071-case GPU geometry fixture contains all 213 nonempty reference
intervals, reports 854 empty supports and falls back on both invalid inputs,
with no WebGL errors. Four CPU tests additionally check transmission outside the
support, entering rays, downward unbounded columns and invalid geometry.

Without a uniform term, baseline/compact warm GPU medians are 1.930/1.699,
1.811/1.677 and 1.457/1.380 ms. With the nonzero term they are 1.983/1.966,
1.920/1.955 and 1.482/1.486 ms: the extra numerical work removes the consistent
benefit. These are alternating 30-pair microbenchmarks, not whole-scene FPS or
startup results. A 40 km extension fails in the existing scalar GPU atlas
baseline before a valid comparison; no tolerance or work-limit relaxation is
used to hide this limitation. [Results and timings](experiments/cloud-field-support-summary.json)
retain the probes, bounds and limitation.

The default GPU solver (15 cases), signed temporal controls (9 cases), 63 targeted
unit tests and diagnostic TypeScript checks pass. The compact path remains
opt-in in the verifier only. No live shader, camera-cache lookup or scene draw
path imports the new support module; native cache production and enabled-scene
quality/performance gates remain open.

### Continuous native transport-kernel bounds (diagnostic only)

`AerialKernelBounds.ts` joins the native signed source-node enclosures to the
altitude-dependent extinction kernel. Its domain contains a continuous ray box
and an independent observer-height interval, with fixed medium coefficients,
atlas altitude and source epoch. It encloses `C(ray,t)-C(canonical,t)` over any
supplied time interval; it does not infer a family bound from sampled rays.
The source values and radii share the unexposed native atlas units. All signed
components are retained. The producer must prepare and consume the same
immutable kernel/source snapshot.

For each exponential density term with scale height H, pairing the same path
parameter s gives a density-rate log-ratio bounded by
`abs(log(Dnew/Dold)) + abs(deltaHeight)/H + abs(deltaRise)*b/H` for `0 <= s <= b`.
Positivity then bounds the optical-depth difference by the old depth times
`expm1(logBound)`. The attenuation difference is bounded with the minimum optical
depth over the family. Source uncertainty, source-cell slope envelopes and drift
of the nonlinear distance parameter complete the cumulative-radiance enclosure.
The parameter derivative is bounded away from saturation; a square-root modulus
handles the saturation boundary. The separate total-variation bound uses
`TV(S*L) <= max(abs(S)) * (L(b)-L(a)) + L(b) * TV(S)` with monotone loss L, and
integrates every overlapping source-cell slope envelope. Small `expm1`, `log1p`
and loss evaluations avoid subtractive cancellation.

Invalid order, nonfinite geometry/source nodes/radii, negative or subnormal
medium coefficients, zero-distance domains, unsafe density exponents and
full-path rate overflow fail closed. The supported metric norm is between
`2^-60` and `2^60`; path heights must keep both density exponents in [-80,80].
Returned invalid bounds are finite and deliberately unusable. Float32 pads,
including source/parameter arithmetic and tiny optical-depth allowances, remain
engineering margins requiring validation per backend, not universal GPU proofs.

`KERNEL_BUNDLE=1 node scripts/perf/native-aerial-sources.mjs` verifies 29 domains,
eight time intervals, two source layers and nine native lighting poses. Valid
families cover 20 m, 1.6 km and 20 km paths, varying elevation, height offsets,
a meridian crossing and the 65,536 m source-parameter saturation. Independent
Float64 interpolation/density evaluations perform 8,938,512 component checks,
8,208 GPU-canonical comparisons and 270,864 sampled total-variation checks.
Largest native error/bound ratio is 0.912926; the sampled variation/bound ratio
is 0.999957. These lower sums check the variation bound without constituting an
exhaustive computation of continuous total variation.

A separate signed synthetic atlas has strongly oscillating distance nodes and
a discontinuous meridian. It passes another 993,168 component checks and 30,096
sampled variation checks (largest ratios 0.999934 and 0.957253). Negative source
radii, a NaN source node and an infinite radius each reject all 464 interval
queries, including the nominally valid geometries. Combining `KERNEL_BUNDLE=1`
with `SOURCE_BUNDLE=1` also passes the existing source/meridian/fault controls.
[Results](experiments/aerial-kernel-bounds-summary.json) retain the per-domain
checks and fault outcomes. Readbacks and test textures belong to the verifier;
the helper owns no GPU allocation and performs no CPU readbacks.

This completes a kernel bound, not a cloud-weighted path-integral certificate.
Bounding cloud-path displacement, combining inherited quadrature error and
source/field epochs, producing native cache records and testing enabled scenes
remain required. No material or cache lookup enables this helper. The 63 targeted
unit tests, diagnostic TypeScript checks and production build (9.41 s) pass.
The same 349 hashed JavaScript asset names are emitted as the preceding
checkpoint. This confirms unchanged ordinary renderer code, not an enabled-cache
quality/performance improvement or an unmeasured speedup from this verifier.

### Spatial cloud drift and combined native path bounds (diagnostic only)

`CloudTransmissionDrift.ts` bounds the difference in transmission between a
canonical ray and every ray/relative-origin position in a continuous box. The
bilinear cloud map, projection and through value must remain immutable. A map
translation may be represented as a relative-origin displacement; modified map
texels require another field certificate or rejection. Texture identity alone
does not establish this condition.

The bound combines raw map-gradient envelopes, the maximum warp derivative on
the entire projected rectangle, and the smoothstep fade derivative (at most 10).
It uses `deltaT = (1-fnew)*deltaRaw + deltaFade*(through-rawOld)`; no contribution
is discarded independently. The rectangle retains outward Float32 geometry pads
to locate every derivative. Those location pads are not counted again as two
independent physical displacements: inherited quadrature error already encloses
the ideal canonical integral. The displacement bound concerns that same ideal
bilinear/height-fade model. Arithmetic pads still require backend validation.
Identical evaluations and certified uniformly faded regions retain zero drift;
invalid geometry, hierarchy metadata or field values never yield a usable bound.

`cloud-transmission-drift.mjs` verifies 87 geometry queries on five valid fields
(smooth, checkerboard, spike and constants), including 64 independent ray/origin
box corners, random interior samples, both warp/fade boundaries, height-fade
boundaries and 65 path positions. All 2,553,525 independent CPU transmission
comparisons pass; maximum error/bound ratio is 0.999976. Six invalid geometry
queries per valid field and all 87 queries on each negative/NaN/infinite field
reject, giving 291 invalid-query controls. The verifier uses the independent
Float64 `CloudTransmissionBounds.at` model, not hardware-filter precision.

`AerialPathBounds.ts` combines the spatial bound with native cumulative-kernel
and total-variation bounds and inherited signed quadrature error. For unchanged
source/medium/map/projection epochs and DeltaC=Cnew-C0, it uses the exact identity

```
Inew-I0 = integral (Tnew-T0) dCnew
        + (T0(1)-weight) DeltaC(1) - integral DeltaC dT0.
```

Each bin bounds the first integral with spatial drift times TV(Cnew), and the
last with the cumulative-kernel difference times TV(T0). The fixed observer-height
kernel interval must independently enclose actual height changes. A valid bound
is not an acceptance decision: each component must fit the current query budget.
The producer still owns epoch validity, units, projection rounding and material
composition. Identical paths return the inherited error without inventing motion
error, after source/kernel/field validity checks.

`PATH_CERTIFICATE=1 NATIVE_SOURCES=1 SIGNED_SOURCE=1 GPU_CHECK=1` in
`atmosphere-tile-physical.mjs` verifies the combined bound on the three native
cloud windows. Canonical integration uses explicit bilinear native sunlight
nodes. Independent Float64 midpoint Stieltjes sums at 32,768 and 65,536 intervals
check six ray/origin probes, with refinement differences retained as convergence
controls. Across 8/32 bins, ray radii 0/0.001/0.01/0.1 m and origin radii 0/0.01 m,
all 432 component comparisons pass (maximum error/enclosure ratio 0.186744).
Twenty-four fault controls reject negative/NaN inherited errors, invalid bin
counts, invalid source layer/scale/weight, negative origin radii and zero rays.
[Results](experiments/aerial-path-bounds-summary.json) retain the bounds,
independent integrals, per-query budgets and acceptance outcomes.

The outcome does **not** justify cache activation. At the existing native budgets,
only the strictly identical ray/origin probes pass; all nonzero families tested
are too conservatively enclosed. Thirty-two bins tighten the bound but do not
resolve this. Quarter-budget depth-first anchors and quarter/half-budget anchors
with the 256-interval global solver also exhaust their work limits. These failed
attempts are recorded, not hidden by increasing tolerances or silently increasing
work. The passing comparison keeps the original point-integrator tolerance.
Tighter coupled kernel/cloud-variation bounds and a producer with a useful reuse
rate remain necessary before enabled-scene startup, quality and performance gates.

The helpers own no GPU allocations or readbacks; the diagnostic owner and fixture
own theirs. No live material or view-cache lookup imports these helpers. The 63
targeted tests and diagnostic TypeScript checks pass. This is a verified path-bound
experiment, not a Silly-le-Long frame-rate result or completion of native cache
production.
The production build also passes (9.46 s), emitting the same 349 hashed JavaScript
asset names as the preceding checkpoint. Ordinary renderer code is unchanged;
no whole-frame speedup or enabled-cache nonregression follows from these controls.

### Adaptive and shared native path partitions (diagnostic only)

The path verifier now separates inherited quadrature error, spatial drift,
cumulative-kernel drift and the endpoint term. In the 1 mm / 32-bin control,
the kernel-drift term dominates the additional error. Uniform cloud-variation
upper sums are about 5.58, 8.16 and 5.00 on the three windows; a greedy adaptive
partition reduces the corresponding last-partition sums to about 2.14, 2.84 and
2.46 without changing any input, source-node model or accuracy budget.

`APB_ADAPTIVE` bisects the interval with the largest component error, retaining
at most 32 leaves. It recomputes positive sums rather than subtracting a large
parent, and may retain the component-wise best bound from earlier partitions:
every such partition independently encloses the same complete path family.
This preserves a bound when a split widens an arithmetic allowance. Canonical
quadrature and current-query tolerances remain unchanged. The native tests now
accept the three nonzero 1 cm axis probes in the middle cloud window, where
uniform 32-bin bounds reject them. Other windows/radii still reject according to
their budgets. This is query-budget acceptance, not proof of a fixed budget for
every camera pixel or completion of camera-cache production.

Per-fragment adaptive reconstruction is too expensive for activation. Alternating
30-pair GPU probes at 32 x 32 repeated-ray fragments give uniform/adaptive medians
of 2.730/6.457, 1.582/6.595 and 1.530/6.448 ms. The shader does up to 63 part
queries for 32 leaves and keeps the bounded split arrays; fewer error rejects do
not imply a rendering speedup.

The verifier also has a GPU-only shared proposal path. A 32 x 1 pass constructs
and sorts one adaptive proposal; every consumer independently evaluates the
current kernel/cloud bounds over these intervals. The proposal is only a layout,
not a transferable physical certificate. Its contiguous, finite, tagged [0,1]
coverage must be verified before use. Source/field changes do not make a complete
layout mathematically invalid, but still require new physical bounds and epoch
checks. No source identity or proposal confidence substitutes for those checks.
Gaps, overlaps, NaNs, invalid tags/endpoints and wrong texture sizes all reject
on the three native windows (18 corrupted-proposal controls); uniform valid
proposal controls also pass. Rejection requires a fresh solve; no live material is enabled here.

`PATH_SHARED=1 PATH_CERTIFICATE=1 NATIVE_SOURCES=1 SIGNED_SOURCE=1 GPU_CHECK=1`
exercises this path. `PATH_TIMING=1` measures the prepared certificate draw with
no CPU readbacks inside its timer, and reports the separate proposal-pass cost.
The shared 32-leaf layout retains the middle-window nonzero 1 cm acceptance.
Uniform/shared/proposal medians are 4.788/4.836/4.054,
2.974/5.660/3.014 and 2.580/4.800/2.601 ms. A second 30-pair run gives
2.987/3.048/2.673, 1.565/2.931/1.609 and 1.722/3.312/1.815 ms. Absolute GPU
clocks vary, but the paired shared/uniform ratio remains about 1.01-1.02 in the
first window and 1.86-1.92 in the others, before adding proposal construction.
The nonuniform layout concentrates work where cloud bounds are more expensive;
sharing reconstruction does not remove that cost. These repeated-ray controls
are not whole-camera timings, startup measurements or Silly-le-Long FPS results.

`PATH_SHARED_BINS=16` uses 16 active leaves plus zero-width terminal padding,
which consumers skip after verifying coverage. It lowers certificate costs
(uniform/shared/proposal medians 5.804/3.279/2.577,
2.701/2.665/1.601 and 3.127/2.675/1.348 ms), but loses every nonzero query
acceptance in these windows. It therefore is not selected as a quality-preserving
optimization. [Raw bounds, query budgets and timings](experiments/aerial-adaptive-partition-summary.json)
retain all variants and the repeated measurements. The justified next step is
tighter coupled bounds or less expensive bound evaluation, not tolerance
relaxation or activation of these costly variants.

Validation passes the 63 targeted tests, the atmosphere diagnostic TypeScript
project and the production build (9.66 s). The same 349 hashed JavaScript asset
names are emitted; no live rendering path imports the experimental variants.

### Bound evaluation work and outward cloud-fade bounds

The proposed deletion of repeated work was tested, not assumed to be faster.
The verifier can now compare two compiled programs using the same source, map,
partition, ray, inherited error and query budgets. `PATH_DUPLICATE_CONTROL=1`
with `PATH_TIMING=1` retains both bounds, independent-reference checks and paired
GPU timings. Additional candidates are opt-in: input-only cloud-domain
validation, a local prepared optical-depth box, exact-zero part elimination,
skipping empty source-cell overlaps, and geometric cloud-variation bounds.
The original four-argument kernel bodies and full cloud-range validation remain
the default control. No global cache of optical state was introduced.

The local optical preparation belongs only to one immutable kernel/domain/time
interval. Its explicit prepared API is guarded by `AKB_PREPARED_API`; the ordinary
entry points keep their original evaluation order. Exact-zero part elimination
requires both an exactly zero cloud-derivative interval and a proven zero spatial
drift, not a threshold or a product that might underflow. The global endpoint term
is retained. Empty source cells have exactly zero parameter overlap; source data
are still validated globally before any cells can be skipped.

The exploratory results do not justify selecting these variants. On the shared
32-bin / 32 x 32 repeated-ray probe, input-only validation gives original/candidate
medians of 3.052/2.660, 1.646/2.492 and 2.110/3.259 ms. Prepared optical sharing
with full cloud validation gives 3.024/2.951, 2.462/4.358 and 2.483/4.434 ms;
a repeat gives 3.984/4.046, 1.610/2.781 and 1.701/3.167 ms. A smaller source
or fewer apparent operations is not evidence of lower GPU cost. These runs include
intermediate local prepared representations; the original standalone kernel
bodies were subsequently retained as the final default control.

Exact-zero part elimination in the uniform control gives 3.656/2.246,
2.547/2.919 and 1.958/2.334 ms. Empty-cell skipping with restored standalone
kernel bodies gives 2.968/2.795, 2.364/4.068 and 2.716/4.550 ms. Both have a gain
in one window and regressions in the others, so neither is enabled by default.
The shader-translation diagnostic uses a separate live compile: Three deletes
its shader handles after linking. It captures ANGLE's translated source without
querying deleted handles or changing the measured linked program. Translated
program sizes alone (about 158 kB in the optical comparison) do not identify
hardware register allocation or prove a cause for the regression.

The compiled certificates are not always bit-identical: independent programs
show differences around 1e-10 to 2e-9 in some controls. The verifier retains these
differences and checks each bound against the independent integral and each
query's acceptance decision; it does not demand arbitrary binary identity or
relax the native accuracy target to accommodate a failed comparison.

A geometric variation candidate also avoids a derivative supremum times interval
length. Along a fixed ray, each projected coordinate is affine followed by a
monotone warp and clamp. The raw bilinear-field variation is bounded by the map
gradient envelopes times the two clamped coordinate widths. Each absolute warped
coordinate and the affine height have interval sublevel sets. Their maximum,
followed by monotone smoothstep, is therefore quasiconvex on this one-dimensional
path and hence unimodal. Thus `TV(fade) <= 2*(maxFade-minFade)`. Applying the
product-variation inequality to `(1-fade)*raw + fade*through` gives a second
continuous cloud-variation upper bound. The verifier intersects it with the
existing derivative-based bound, without adding texture reads or changing the
input model. It tightens some bounds but gives no additional nonzero query
acceptance in the tested uniform windows, and its paired costs also regress in
two windows (3.010/2.861, 2.544/4.178 and 1.993/3.570 ms). It remains opt-in.

This test exposed a real enclosure defect at the field boundary: Float32
`smoothstep` can round to one slightly inside the fade region. Testing its rounded
value as a proof of a constant field produced a zero variation bound, while the
independent smooth-field ray-box corner had variation 1.0276e-12. Constant-region
proofs now use the outward geometric domain (`edge.lower >= 1`); interior fade
values are rounded outward, while geometrically flat regions retain exact zero
or one. Intermediate projection/origin overflow also rejects before an invalid
coordinate can reach a field query. This fixes a bound, not an observed visual
artifact or an enabled-renderer performance problem.

The final cloud verifier passes 2,553,525 independent transmission comparisons,
39,285 sampled variation checks and 307 invalid-query controls, including two new
overflow geometries. Maximum transmission/error-bound ratio is 0.999976 and
sampled variation/bound ratio is 0.999942. The two validation routes match on
these cases. `KERNEL_BUNDLE=1 KERNEL_PREPARED=1` separately passes 8,938,512 native
component checks, 270,864 sampled kernel-variation checks, the signed seam stress
and all three source-fault controls (464 rejected queries each).
[Results and limitations](experiments/aerial-bound-work-summary.json) retain the
successful checks, boundary counterexample and nonselected variants. Sampling
validates engineering margins on this backend; it is not a universal Float32
proof or a replacement for the analytical model assumptions.

No native camera-cache producer, material activation or whole-scene FPS gain is
claimed. Enabled-scene startup, quality, memory and frame-interval gates on
Silly-le-Long and Maffliers remain open. The 63 targeted tests and diagnostic
TypeScript checks pass; all optional performance variants remain disabled.
The final production build passes (9.35 s), emitting the same 349 hashed JavaScript
asset names as the preceding checkpoint. None of these helpers is imported by
the ordinary rendering path; that is the scope of the nonregression evidence.

### Per-axis uncertainty of reversed Float32 projection (diagnostic)

`PATH_CERTIFICATE=1` now also exercises the actual `aerialCacheRay` shader with
its original inverse-projection matrix, pixel centre and hardware Float32 depth.
An independent Float64 matrix product checks its unchanged rounding allowance.
The fresh-integral shader can reconstruct a slightly different Float32 ray, so
its measured offset is added component by component before testing reuse. The
verifier retains the matrix, depth, both rays, offset and rounding allowances.
It does not replace these allowances with the smaller observed error.

Four sequential functional runs use the native signed source at 1500x844, MSAA 4,
FOV 20, near/far 0.1/100000, distances 1600/6400 m, three cloud windows and either
adaptive or shared 32 partitions. Reproduction uses `NATIVE_SOURCES=1
SIGNED_SOURCE=1 GPU_CHECK=1 PATH_CERTIFICATE=1`, `PATH_DISTANCE_M=1600` or `6400`
and either `PATH_ADAPTIVE=1` or `PATH_SHARED=1` with
`node scripts/perf/atmosphere-tile-physical.mjs`. The independent source/medium
reference and accuracy remain unchanged: 32768/65536 midpoint Stieltjes sums,
absolute 5e-9 plus relative 5e-5 of each current query's endpoint source.

At 1600 m the per-axis box radii are approximately 0.742 mm, 0.410 mm and 27.5–27.7 mm.
Replacing this box by its maximum radius in every axis unnecessarily enlarges
angular uncertainty. Per-axis bounds tighten, but neither approach passes the
current error budget in any of the three cloud windows. The adaptive 32 red
bounds are approximately 12.37e-6, 6.97e-6 and 10.86e-6, against a budget 6.00e-6.
Inherited point error contributes 5.84e-6, 2.37e-6 and 2.64e-6 respectively; kernel
and cloud-path variation still matter. Merely computing the anchor more
accurately therefore cannot solve every case.

At 6400 m the radii are approximately 2.97 mm, 1.64 mm and 110 mm. Adaptive 32 and shared 32
both accept the centre and all eight nonzero box corners in every cloud window.
The isotropic 32 control rejects all nine in the first window and accepts them in
the other two. Eight-interval adaptive bounds accept none. The two controls are
compared at the SAME nine anisotropic-box points; corners exclusive to the wider
isotropic box are not independently sampled. Across the four runs all 972 RGB
integral comparisons pass their respective bounds, as do the existing source
and invalid-partition controls. No tolerance or projection margin was relaxed.
[Inputs, queries and bounds](experiments/aerial-anisotropic-projection-summary.json)
retain the complete new checks and their limitations.

This supports preserving per-axis uncertainty in a future producer rather than
forcing an isotropic box. It does not show enough usable angular or camera-motion
coverage to activate that producer. The tests cover one orientation and pixel,
not a full viewport or arbitrary matrices. Reference convergence and backend
sampling are not universal arithmetic proofs. No GPU timing or enabled-scene
FPS gain is claimed: only diagnostic scripts and documentation changed, with no
change to the active renderer, image quality, effects, memory or runtime code.

### Coupled geometric drift (not selected for activation)

`AKB_COUPLED_GEOMETRY`, enabled only through explicit diagnostic flags, tests a
continuous relative-displacement bound rather than subtracting two independently
padded absolute norm evaluations. If `delta` is the norm of the component-wise
maximum endpoint displacement, the reverse triangle inequality gives
`abs(Dnew-D0) <= delta`. Both lengths exceed the family's conservative lower
length, so `abs(log(Dnew/D0)) <= log1p(delta/lowerDistance)`. The native source
parameter extent is `max(D/65536,-y/altitude)`; its displacement is at most
`max(delta/65536,deltaY/altitude)`. This is a geometric bound, not an assumption
that nearby paths have identical radiance or cloud transmission.

The candidate intersects these relative bounds with the original bounds.
Absolute domains still locate source cells and derivative envelopes. Source,
parameter, kernel and inherited integration margins remain unchanged, including
signed RGB and saturation handling. The point-integration accuracy target is
unchanged. Neither lower operation counts nor a tighter individual bound justify
activation without a paired cost and useful-query comparison.

The kernel verifier now includes ten actual adjacent-Float32 families: radial,
vertical and full one-ULP boxes at 20, 1600 and 20000 m, plus a source-parameter
saturation crossing. Requested tiny decimal radii can disappear during Float32
upload; these endpoints are genuinely distinct representable numbers. Both the
standalone and prepared APIs pass 13,642,992 independent native RGB comparisons,
413,424 sampled total-variation checks, the signed seam/oscillating-source stress
(maximum ratio about 0.999934), and three source-fault controls rejecting 624
queries each. These are engineering checks of the declared model, not universal
GPU arithmetic proofs.

Two sequential paired GPU trials use adaptive 32 certificates at the same
1600 m ray, native sources, viewport and accuracy as the preceding projection
experiment. There are 6 warmups and 30 alternating measured pairs of 32x32 repeated
rays per cloud window. Diagnostic readbacks occur outside the timer. Original /
candidate medians are 6.501/6.586, 4.454/6.580 and 4.444/6.626 ms; the repeat gives
6.471/6.584, 4.509/6.571 and 4.475/6.579 ms. The regressions in the latter two windows
are approximately 46–49%. Per-axis projection bounds tighten by about 4–6% at 32
intervals, but no additional query passes the unchanged budget. The isotropic
controls also gain no accepted query. No hardware register-pressure or compiler
cause is inferred from these measurements.

The variant remains disabled by default. Reproduce the path test with
`PATH_COUPLED_GEOMETRY=1 PATH_ADAPTIVE=1 PATH_TIMING=1 PATH_DUPLICATE_CONTROL=1`
in addition to the native signed-source certificate flags. Kernel checks use
`KERNEL_BUNDLE=1 KERNEL_COUPLED_GEOMETRY=1`, optionally `KERNEL_PREPARED=1`.
[Queries, bounds, faults and paired timings](experiments/aerial-coupled-geometry-summary.json)
retain the final representation's checks. No full-camera producer or material
activation is made; Silly-le-Long frame pacing and enabled-scene quality gates
remain open.

A separate current-scene check returns to actual playback rather than inferring
its performance from repeated-ray kernels. With `SIMULATION_ONLY=1 WAIT_READY=1
PLAY_BUTTON=1 SECONDS_PLAYED=15 DPR=2 RATIO=1.5 SCENE_WIDTH=1000 SCENE_HEIGHT=600`,
the actual drawing buffers are 1500x844 on ANGLE Metal / Apple M3 Pro. Both scenes
retain terrain and all effects; photo/video references are hidden throughout.
Silly-le-Long has 394 decor objects, 397 road ways and 4 railway lines; Maffliers has
1027/245/26. Silly measures 57.72 calls/s, p95 23.6 ms, maximum 53.7 ms and two gaps
above 50 ms. Maffliers measures 44.76 calls/s, p95 35.1 ms and maximum 42.9 ms, with no
gap above 50 ms. Both report no WebGL/page errors. Photometric copies take at most
0.2 ms in these runs; this does not exclude other GPU synchronization costs.
Silly also records a 13 ms program-info-log wait around playback 2.416 s, so complete
cold-start shader readiness is not proved. These are one current-state run per
scene, with no candidate enabled and no before/after gain claim. Constant 60 FPS
is not established. The baseline and event breakdowns are retained in the same
artifact to guide whole-frame profiling rather than further speculative
certificate micro-optimizations.

All 60 targeted tests across nine files, diagnostic TypeScript and the production
build pass (9.85 s). The build emits the same 349 hashed JavaScript asset names as
before this experiment. No active-renderer quality or performance change follows
from retaining this opt-in diagnostic.

### Footprint cell-read experiment rejected

The acceptance criterion is a demonstrated improvement in performance at equal
rendering quality, or improved rendering at comparable performance, with neither
axis regressing. Reduced operation counts and passing tests alone do not qualify.
A synchronous footprint-local cache preserved all 2,418,575 actual-scene sampled
heights and 60,732 interpolation comparisons. It reduced observed anchoring time
from 2.36 to 2.24 ms in one CPU-profile pair, but did not demonstrate an overall
playback improvement. Twelve sequential, alternating-order playback runs retained
1500x844 buffers, ratio1.5, terrain and effects, with photo/video references hidden.
Maffliers averaged46.76 calls/s before and46.59 after, with one additional gap
above50ms. Silly averaged57.73/58.01; those results do not prove a general gain.
The production changes and their executable test additions were therefore removed.
The [rejected patch](experiments/footprint-sampling-rejected.patch) and
[measurements](experiments/footprint-sampling-rejected.json) preserve reproducibility.

The retained change is diagnostic: profile-scene.mjs supports PROFILE_ROOT, RATIO,
SIMULATION_ONLY, WAIT_READY, PROFILE_GPU, PROFILE_WARMUP_MS and PROFILE_DURATION_MS.
It excludes sampling-profiler startup from frame intervals, awaits module imports
so failures surface immediately, and checks context loss, empty profiles and
query counts. GPU elapsed intervals around renderOnce are not exclusive busy time;
other GPU work can affect scheduling. A final GPU-enabled smoke run passes on the
restored renderer. No rendering improvement or completion of the atmosphere goal
is claimed from this instrumentation change.

### Corrected GPU attribution and rejected shadow-proxy trial

The GPU breakdown tool now interprets AT in seconds, as documented: AT=8
sets currentTime=8000, not8ms. Earlier ablations at AT=8 did not cover the
intended pose and must not be used as evidence for that pose. Playback.mjs uses
milliseconds correctly and its playback comparisons are unaffected.

The diagnostic pins RATIO independently of browser DPR, supports CHROME_PATH,
HEADLESS and SIMULATION_ONLY, waits for the scene to settle, and suspends automatic
redraws before direct still renders. Queries are isolated and disjoint/context
errors reject. Every ablation alternates with its own complete-scene control;
raw pairs and a check for objects re-enabled by renderer callbacks are retained.
DECOR_PARTS=1 and PARTS=decor/tree,decor/building,decor/bridge select focused
comparisons. These are diagnostic removals, never proposed quality reductions.
Batched Metal timer results overlap and are not additive exclusive pass costs;
controlled empty/one/sixteen-draw calibration distinguishes that from isolated
queries. Even isolated measurements require matched controls to handle drift.

At8000ms,1500x844,ratio1.5 on Chrome161/M3 Pro, Maffliers' 1027 decor groups contain
718trees,300buildings and9bridges. Paired tree removal reduces median GPU time
by12.22ms; buildings/bridges are near noise. A proposed skip of shadow-only trunk
proxies in attachment-free passes preserved override/shadow paths in eight unit
tests but failed the actual playback acceptance gate. In eight alternating
15-second runs Maffliers averages49.94/50.20 calls/s before/after; Silly averages
57.74/57.39 and has1/4 gaps over50ms. The prototype and its test additions were
reverted. No renderer improvement is claimed from the retained diagnostic work.
[Calibration, matched samples and rejected-trial results](experiments/gpu-decor-attribution.json)
record the evidence. The next target is unnecessary tree geometry work while
preserving all visible geometry, off-camera shadow casters and reflections.

### Early road raster preparation

The cold-source pause near ten seconds on Silly-le-Long was a first road draw,
not a late program-link query. GPU service tracing isolated an 81.9 ms
`glDrawElements` on the dirt road. Client/GPU draw ordinals matched exactly
(81,851 draws). The road was already loaded but outside the first camera view;
its program had linked before playback. This identifies first-raster pipeline
work, without attributing it to a particular private Metal API.

During the initial hold, each ready program now completes its uniform queries
while the other variants still link. Already loaded roads also draw an owned
three-vertex copy into private 1×1 HDR targets with four and zero samples.
Geometry formats and material raster settings are preserved. No additional
scenery is loaded. Camera updates are isolated, temporary lights exclude visible
children, and missing PCF shadow maps get owned typed comparison textures.
Live playback and replacement-ground compilation do not perform these draws.
Borrowed geometry, materials, lights and shadow maps are not disposed or edited.
No scattering law, opacity, resolution, effect or scientific approximation changes.

Sequential Chrome161/M3 Pro tests retain the 1500×844 buffer, ratio1.5, four-sample
MSAA, all effects and visible controls. Fresh browser processes and unique fog
shader identifiers exercise new fog sources in both arms; non-fog and disk caches
are not reset. The first eight runs alternate control/candidate/candidate/control
per scene. Mean results over two runs per arm are:

| Scene | Initial readiness, control → candidate | Render starts/s, control → candidate |
| --- | --- | --- |
| Silly-le-Long | 7240 → 6998 ms | 58.85 → 59.06 |
| Maffliers | 4261 → 4117 ms | 49.22 → 49.32 |

Silly's two control road gaps are82.1/77.7ms around10.18s; neither candidate has
that pause. One candidate retains an unrelated96.5ms gap at389ms, so constant
60FPS is not established. Maffliers has one gap over50ms in each arm. These
measurements support removal of the targeted pause with comparable throughput,
not a general guarantee against scheduling stalls.

A final pair using the versioned playback tool waits for logical readiness and
then a nonblocking GPU fence: readiness6906→6649ms, render starts58.72→59.64/s,
maximum gap75.6→35.4ms, and gaps over50ms1→0. All runs retain85 programs on
Silly and64 on Maffliers; the candidate performs ten tiny road draws. All page,
shader and WebGL checks pass. GPU completion is included rather than moving
unfinished preparation beyond the reported startup time.

For image isolation, `road-preparation-image.mjs` captures actual scene-linear
RGBA16F source pixels before and after preparation in the **same frozen world**.
It recreates initially missing shadows on copied lights, preserves every effect,
and draws the current mirror pose in both pictures without its screen timer.
All twelve checks (both source roots, two scenes, times0/8000/16000ms) preserve
every HDR bit, with four samples and zero GL errors. Six test files/116 tests
and the production build/type check pass.

Independent startup images are not assumed deterministic: even the reference
produces two different eye-environment PMREM maps at Maffliers time zero. Their
water reflections differ although sampled cloud targets and CPU image inputs
match. Mirror history also varies with capture timing. The same-world test
separates preparation side effects from those existing physical-input differences;
it does not fix them or certify all cross-start histories. No temporal atmosphere
correction is enabled here.
[Measurements, HDR checks and limitations](experiments/road-preparation-summary.json)
retain the evidence.

Reproduce the final measurement in separate processes, choosing a new identifier
for each repeated run and an archived source root for the control:

```sh
ROOTS=/perf-out/road-prepare-before/src FOG_SHADER_NONCE=control_unique_01 GPU_READY_FENCE=1 PLAY_BUTTON=1 SIMULATION_ONLY=1 DPR=2 RATIO=1.5 node scripts/perf/playback.mjs observer-silly-le-long
ROOTS=/src FOG_SHADER_NONCE=candidate_unique_01 GPU_READY_FENCE=1 PLAY_BUTTON=1 SIMULATION_ONLY=1 DPR=2 RATIO=1.5 node scripts/perf/playback.mjs observer-silly-le-long
ROOTS=/perf-out/road-prepare-before/src,/src node scripts/perf/road-preparation-image.mjs
```

Set `CHROME_PATH`, `PLAYWRIGHT_MODULE` and `PROFILE_ORIGIN` as for the other
harnesses. The HDR harness is a state-isolation diagnostic, not a playback or
startup benchmark. Run every GPU measurement separately from builds and tests.

### Distinct GPU anchors connected to native material fog (diagnostic)

The full-family verifier can now consume a window of distinct fresh GPU anchors,
errors and reversed Float32 rays. It reconstructs the projected centre and its
per-axis arithmetic allowance, adds the difference from the fresh integrator's
rounded ray, and certifies the requested family. It no longer needs a CPU value
or repeats one uniform ray for this path. Failed fresh anchors remain invalid.
The output's diagnostic alpha channels carry outward family radii; the standalone
API retains its original variation diagnostics and passes its existing controls.

`BATCH_CERTIFICATE=1` joins that output to the actual `aerialCorrectionShader`
material hook. GPU results are checked against the current fragment ray, current
native signed-source endpoint budget and an additional Float32 composition reserve.
The correction is composed inside material fog. The fixture supplies an explicit
immutable-epoch flag; this is not a production epoch owner or temporal cache.
A constant mean-airlight MeshBasic baseline isolates composition of the physical
signed source. It is not a full recorded-scene rendering comparison.

On Chrome161/M3 Pro, three physical cloud positions and two distances exercise
32x1 distinct rays in a1500x844, four-sample source with reversed Float32 depth.
At6400m all96 rays pass and are consumed by the native material. At1600m none
pass, and rejected material RGB stays exactly native. Every canonical ray and
all eight outward-box corners of four selected rays are checked independently:
1152 RGB comparisons use65536/131072-step midpoint Stieltjes references. The
accuracy stays5e-9 absolute plus5e-5 of each current endpoint; no budget is relaxed.
The requested projected-centre radius is1cm per axis, expanded by the actual
projection/fresh-ray allowances, not by an observed smaller rounding error.

Fifty-four corrupted anchors reject locally across the six field/distance
windows: failed integration, NaN radiance/error, negative error, zero/subnormal/
out-of-range depth, and NaN/infinite rays. Thirty malformed projection/attachment
inputs also reject. Valid neighbours retain validity. The native-material checks
preserve RGB exactly for an expired epoch, an out-of-family surface moved1m and
fog-exempt materials. The final6400m run also rejects a nonfinite current source.

An initial composition assertion incorrectly assumed nearest rounding into
RGBA16F. On this backend the native control itself can store the lower adjacent
half value, beyond half an ULP. The destination allowance now brackets adjacent
representable values and checks that allowance on the uncorrected native control
separately. This accounts for destination conversion; the integration and
Float32 composition acceptance budgets remain unchanged.

This path fails the performance gate. Two sequential trials, six warmups and
thirty isolated measurements per cloud window, give fresh-integration medians
10.972/10.994,43.659/43.694 and6.934/6.927ms for32 rays. Certificate medians are
2.824/4.579,3.140/2.336 and2.353/2.344ms. Representative fresh integrations use
397-490,834-1980 and283-296 intervals respectively. The32 certificate partitions
are not32 fresh quadrature intervals. Queries measure elapsed intervals around
draws, not exclusive busy time; they are not whole-camera FPS or startup results.
The repeat confirms that enabling this per-pixel fresh method is unjustified.

The next producer must reduce fresh-solving work and amortize certified data
before any live activation. These diagnostic attachments also do not yet use the
packed camera-cache layout. Production epoch ownership, both direct sources,
full-viewport/transparent/ground composition, temporal camera motion, startup,
memory and enabled-scene gates on Silly-le-Long and Maffliers remain open.
The24 targeted tests and diagnostic TypeScript checks pass. Production builds in
9.55s with exactly the same349 hashed JavaScript assets as before this experiment;
no ordinary render path imports it.
[Functional queries, native material checks and timing samples](experiments/aerial-distinct-producer-summary.json)
retain the evidence and limitations.

Reproduce functional checks with `NATIVE_SOURCES=1 SIGNED_SOURCE=1 GPU_CHECK=1
BATCH_CHECK=1 BATCH_CERTIFICATE=1 PATH_DISTANCE_M=6400 node
scripts/perf/atmosphere-tile-physical.mjs`, then repeat at1600m. Add `BATCH_TIMING=1`
for the separate GPU timings. Run sequentially, away from builds and tests.

### Clipped gradients reduce fresh-integration work (diagnostic)

The fresh GPU solver used full-cell gradient ranges even after its transmission
interval shrank inside a cell. `CB_CLIPPED_GRADIENT` now opts into the existing
`cloudRawBoundsClipped` enclosure, which evaluates bilinear derivatives on the
actual clipped rectangle. Broader rectangles retain hierarchy bounds; grid/clamp
boundaries include both one-sided derivatives and zero where appropriate. The
field, source interpolation, quadrature rule, numerical allowances and current
error target are unchanged. This option is not installed in ordinary rendering.

`BATCH_CLIPPED_CLOUD=1` compares identical prefetched25 native source nodes and
identical schedulers. It also sends the candidate GPU anchors through the family
certificate and native-material checks. On Chrome161/M3 Pro, the same32x1 window
in a1500x844, four-sample source with reversed Float32 depth gives:

| Distance | Cloud offset | Full-cell median | Clipped median |
| --- | --- | --- | --- |
| 1600m | 0m | 5.841ms | 3.789ms |
| 1600m | 400m | 22.975ms | 4.949ms |
| 1600m | 800m | 5.907ms | 4.771ms |
| 6400m | 0m | 10.993ms | 8.468ms |
| 6400m | 400m | 43.792ms | 7.212ms |
| 6400m | 800m | 6.948ms | 4.979ms |

Each measurement uses six warmups and thirty alternating, individually polled
GPU-query pairs. The6400m trial is repeated three times; the harder window gives
43.738/7.219,43.668/7.162 and43.792/7.212ms. Representative fresh interval counts
change from397-490 to352,834-1980 to283-294, and283-296 to197-199. The decrease
comes from tighter enclosures, not a smaller source or a relaxed tolerance.
These elapsed draw intervals are not exclusive GPU busy time or full-camera FPS.

All96 candidate rays at6400m retain certificate acceptance and native-material
use; all96 at1600m still reject and retain native RGB. Independent centre/corner
references pass1152 RGB family checks with the same5e-9 absolute plus5e-5 current
endpoint target and65536/131072-step reference sums. Source/epoch/geometry/fog
rejection controls remain intact. General physical and signed-field checks also
pass1,129,480 clipped-cell gradient enclosures,3256 ray configurations and107448
transmission samples. The existing derivative spot check uses a1e-4 finite-
difference allowance; the cell-gradient comparisons themselves use exact bilinear
endpoint formulas. These checks do not replace the analytical model assumptions
or prove all GPU arithmetic universally.

Two additional paths are not selected. A strict single-cell direct query gives
only small improvements in two windows and no gain in the third exploratory
trial. Its code was removed; the [unselected patch](experiments/aerial-local-cell-unselected.patch)
can reproduce it at commit `577f0f11` with `BATCH_LOCAL_CLOUD=1` in addition to the
clipped flag. The matched global256 scheduler cuts fresh intervals further but
uses nearly all the error budget: zero cached-material uses pass. Reserving an
anchor fraction0.4 fails the native nonvacuity guard; at0.3 the original global
control exhausts256 intervals before a matched candidate result. No precision is
weakened to hide these failures. `BATCH_ANCHOR_FRACTION` exposes that stricter
anchor-only experiment while consumers keep the original current-query target.

The24 targeted tests, diagnostic TypeScript checks and production build pass
(10.48s). The same349 hashed JavaScript assets are emitted. No full-camera
producer or temporal material activation follows: the selected method still
needs about150-350 fresh intervals here, and live epochs, both direct sources,
packed memory/startup and enabled-scene gates on Silly-le-Long and Maffliers remain
open. [Matched timings, independent checks and unselected results](experiments/aerial-clipped-gradients-summary.json)
retain the evidence.

Reproduce with `NATIVE_SOURCES=1 SIGNED_SOURCE=1 GPU_CHECK=1 BATCH_CHECK=1
BATCH_CERTIFICATE=1 BATCH_CLIPPED_CLOUD=1 BATCH_TIMING=1 PATH_DISTANCE_M=6400 node
scripts/perf/atmosphere-tile-physical.mjs`, then repeat at1600m. General enclosure
checks use `CLIPPED_GRADIENT=1 node scripts/perf/cloud-field-bounds.mjs`, with
`SIGNED_BOUNDS=1` for the signed field. Run sequentially, away from builds/tests.

### Joint per-ray error allocation: unselected experiment

The global256 fresh solver cannot spend the whole current-query allowance and
still leave room for path reuse and material composition. A GPU planner was
therefore tested before refinement. For the same immutable field/source/medium,
it computes a lower bound `Q` on the existing endpoint-relative query allowance,
a family-drift enclosure `D` and a composition reserve `C`. The remaining fresh
absolute budget is no greater than `(Q - D - C) / 1.000016`, with additional
downward arithmetic padding. Nonpositive budgets reject. This changes scheduling,
not the physical model, source resolution or final acceptance threshold.

The planner and global256 refiner exchange GPU textures without a readback.
Readbacks belong only to independent verification. At6400m all96 refined anchors
pass the original family and actual-material gates. Independent centre/corner
checks cover192 current-query lower bounds, alongside the dense integral checks.
At1600m all96 plans reject: none publishes a correction, and ordinary native RGB
is preserved exactly. Six invalid host inputs and four corrupted GPU budgets
reject locally in each window without changing neighbouring convergence.

This implementation still requires a converged initial integral to bound the
magnitude of its replacement. It also recomputes the final family certificate.
Those costs must be counted. On the same Chrome161/M3 Pro setup as above:

| Cloud offset at6400m | Existing fresh + certificate | Initial + plan + refine + certificate |
| --- | --- | --- |
| 0m | 11.736ms | 19.475ms |
| 400m | 9.514ms | 15.180ms |
| 800m | 7.343ms | 13.536ms |

These are sums of separately measured pass medians, not measured end-to-end frame
latency. Each pass has six warmups and thirty measurements, with sequential GPU
queries and no concurrent build/tests. The extra initial integration makes this
variant slower. It is **not selected** and its shader/helper changes were removed.
No runtime or ordinary diagnostic changes are introduced by this experiment.
The next candidate must eliminate redundant initial integration/certification,
then pass the same precision, complete-cost and enabled-scene gates.

A separate HDR negative control exposed a quality gate: with surface and mean
both `[100,100,100]`, one rejected-cache shader output is `[100,99.9375,100]`,
versus `[100,100,100]` from the independently compiled native shader in RGBA16F.
The 0.0625 difference is one adjacent destination value at100. The enabled shader
can reassociate Float32 operations even on its rejection path; this result does
not establish a universal explanation of GPU compiler behavior. Cache rejection
is verified against the same enabled program with its cache expired, and this
independent-program discrepancy is retained separately as a **failed activation
quality gate**. It is not labelled exact native fallback. The existing ordinary
fixtures still require exact native RGB; their tolerance has not been relaxed.

The [archived patch](experiments/aerial-joint-budget-unselected.patch) applies to
the unchanged diagnostic scripts at commit `475a6184`. Apply it only in an isolated
checkout, then add `BATCH_PLAN=1` to the clipped native-source command above and
run6400m and1600m sequentially. The prototype passes diagnostic TypeScript, syntax,
24 targeted tests and the prior standalone certificate controls.
[Functional results, raw timing samples and the HDR counterexample](experiments/aerial-joint-budget-unselected.json)
retain the evidence. The ordinary production build emits the same349 JavaScript
assets, including identical content hashes. Live camera epochs, both direct
sources, temporal ownership, full-scene quality and Silly/Maff startup/FPS remain
open; this result is not an atmosphere activation or a60-FPS claim.

### Seed-free current-view producer and reused certificate (diagnostic)

The rejected joint-budget prototype duplicated a complete initial integration
and the final source/cloud traversal. The new opt-in producer removes both. It
bounds the signed correction magnitude before integrating, using
`abs(integral (T-w)dC) <= sum_j W_j TV_j(C)`. For four path subdomains, `W_j`
bounds `abs(T-w)` from the canonical transmission range plus the existing
ray-family drift enclosure, capped by the physical global bound
`max(abs(w),abs(1-w))`. The existing signed-source total-variation enclosure
bounds `TV_j(C)` with monotone optical loss. This is a conservative magnitude
bound, not an initial estimate of the integral. The original query threshold,
source interpolation and numerical reserves remain unchanged.

The planner stores its computed canonical ray. Fresh integration reads those
exact Float32 components: independently evaluating the same inverse projection
had produced slightly different centres, enlarging the recomputed family. A
small final pass adds the fresh point error to the already computed family-drift
bound, with outward padding. It requires the same stored ray, current depth and
valid finite plan/anchor data. No source/cloud traversal is repeated, and no
readback occurs between the three producer draws. The fixture still owns the
immutable input epoch; these texture checks do not replace a live epoch owner.

At6400m all96 corrections pass native-material use. The finalized bounds enclose
the independently recomputed family bounds with identical radii; independent
dense centre/corner integrals,192 current-query checks and actual material
composition checks pass. At1600m all96 plans reject, and native RGB remains
exact. Eight corrupted finalization inputs per window reject locally; the six
host-input, four planned-budget, nine anchor and five projection/type controls
also remain intact. The24 targeted tests and diagnostic TypeScript checks pass.
The ordinary build still emits the same349 JavaScript asset names and SHA256
contents. No ordinary renderer imports the experimental producer.

The following are complete pipeline medians, measured by single elapsed GPU
queries around each pipeline, with six warmups and thirty alternating pairs.
The reference uses the actual published classes from local commit `475a6184`,
not classes modified to support the candidate:

| Distance | Cloud offset | Published pipeline | Seed-free pipeline |
| --- | --- | --- | --- |
| 6400m | 0m | 23.958ms | 21.236ms |
| 6400m | 400m | 21.666ms | 11.495ms |
| 6400m | 800m | 15.659ms | 12.286ms |
| 1600m | 0m | 23.238ms | 6.297ms |
| 1600m | 400m | 16.902ms | 6.777ms |
| 1600m | 800m | 13.526ms | 6.316ms |

A previous historical6400m trial gives22.339/20.178,19.813/11.001 and
16.049/12.758ms. Exploratory comparisons within the modified diagnostic checkout
gave9.825/9.499,8.522/2.833,6.373/3.325ms, then
9.808/9.465,8.548/2.808,7.106/3.471ms. Absolute timings changed markedly between
the synthetic and real HTTP harnesses, and other browser renderer activity was
observed during the first historical trial. Only paired within-trial comparisons
are meaningful; these draw intervals are not exclusive GPU busy time. There were
no concurrent builds/tests. The historical control uses temporary local HTTP
modules and a real local HTML page, preserving Chrome161 network protections;
failed synthetic-origin trials with WebSocket errors are excluded.

These results justify retaining this as a diagnostic building block. They do
**not** justify extending the current per-ray computation directly to the whole
image: even32 rays remain expensive. Working textures total192 bytes per processed
ray; no full-viewport memory or cold-compilation improvement is demonstrated.
Native camera activation, live source/field/medium epochs, temporal ownership,
both direct sources, packed storage and full-scene startup/quality/FPS checks on
Silly-le-Long and Maffliers remain open. The HDR independent-program fallback
counterexample above is also unresolved. No constant60-FPS claim follows.

Reproduce with the prior clipped native-source command plus `BATCH_PLAN=1
BATCH_SEED_FREE=1 BATCH_BASELINE_REV=475a6184`, with `BATCH_TIMING=1`, first6400m
then1600m. The historical commit must be present in local Git; temporary modules
are removed on completion or a handled failure. Run in the checkout served by
`PROFILE_ORIGIN`. [Independent checks, exact-reference controls and raw paired timings](experiments/aerial-seedfree-producer-summary.json)
retain the evidence and limitations. The next step is camera-level amortization
and an enabled-scene comparison, rather than further local quadrature tuning.

### Native camera audit and unused aerial recombination

The full-camera audit changes the interpretation of the earlier synthetic
6400 m producer. At 3 s, Silly-le-Long's camera far plane is about 4899 m.
Seven opaque rays in a sparse 4 × 3 resolved-depth grid span 0.7–144.1 m;
the independent signed-reference corrections on these rays are approximately
1e-8–1e-5. This grid does not establish a bound for every visible surface.
The selected-source cloud map spans 0.8203125–1, while the shared fog's direct
weight is about 0.99797. Source-disc transmission is a separate quantity and
must not be substituted for that fog weight. Maffliers' 9409 map values and
shared fog direct weight are all exactly zero, including the field's fade value.
Its selected-source correction is therefore zero throughout this field.
Neither observation justifies relaxing the existing experimental error budget.

`scripts/perf/camera-atmosphere-audit.mjs` records the real camera, native source,
cloud field and independent bounded integrals. Its diagnostic depth target uses
reversed Float32 depth and the native MSAA count. It is not a timing run and does
not change ordinary depth allocation. [Camera and ray evidence](experiments/aerial-camera-audit.json)
is retained separately from performance measurements.

The selected runtime change avoids recombining the large native total-radiance
atlas while the shared fog's direct weight is **exactly zero**, matching its
existing shader early exit. The scene owner establishes this for the shared
fog used by the main view, mirrors and reflection probes. There is no dim-light
threshold, recording identifier or changed physical model. First use and context
restoration remain eager. Requests coalesce while hidden; the pending atlas is
finished before any nonzero consumer can sample it. Explicit direct-source access
also finishes pending work. Public table calls remain eager by default.

If sky coefficients change while a request is pending, a GPU framebuffer copy
retains its small 75 × 294 Float32 coefficient table and source directions.
The last ambient epoch remains reproducible even after subsequent sky or medium
changes, without a CPU readback or a new shader. This lazy snapshot adds 352800
bytes when needed. It replaces unused recombinations of the 965 × 725 Float32
atlas; it does not reduce allocated atlas memory. Old ambient data is never
advertised as a current direct-source epoch.

On Chrome for Testing 161.0.8219.4 / Apple M3 Pro, all six eager/deferred GPU
atlas states compare exactly: 16791000 Float32 components, including coefficient
replacement, explicit source access and medium replacement. On the full recorded
3D scenes at 8 s, unchanged repeats, zero-weight invisibility and first visible
use compare exactly over 30384000 RGBA16F components. A changed-source positive
control affects 753633 RGB components on Silly-le-Long and 119201 on Maffliers,
so wake-up equality is not a vacuous test. Maffliers' positive wake-up weight is
a synthetic control on its actual geometry; ordinary playback retains its real
zero weight. These checks cover this GPU and these states, not every device.

Thirty alternating paired GPU measurements give the following medians. A masked
request includes its coefficient snapshot, conservatively charging one copy per
request. A complete-frame query includes the request plus actual scene rendering.
The query is an elapsed submission interval, not exclusive GPU busy time.

| Recording | Eager request | Candidate request | Eager complete frame | Candidate complete frame |
| --- | --- | --- | --- | --- |
| Silly-le-Long | 0.369 ms | 0.396 ms | 10.740 ms | 10.786 ms |
| Maffliers | 0.385 ms | 0.207 ms | 14.787 ms | 14.811 ms |

Silly's weight is nonzero, so the two modes execute the same work. Only the
masked request demonstrates a local reduction. The complete-frame results do
**not** demonstrate a whole-frame speedup. Earlier exploratory generic texture
copies and burst-submission timings are not the selected implementation or
independent playback evidence.

Two alternating 15 s playback repetitions per recording/version use the same
1000 × 563 CSS viewport, DPR 2, pinned ratio 1.5, 1500 × 844 source buffer,
loaded terrain, effects and visible controls. Reference photo/video overlays are
hidden in both versions. Against baseline `b81b40b1`, Silly's FPS pairs are
59.277/59.270 and 59.130/58.551; neither version has a >50 ms interval in these
runs. Maffliers' pairs are 48.488/48.548 and 50.844/51.407; >50 ms counts are
0/0 and 1/2. Ready times, scene membership and shader counts are retained with
the results. There are no shader/WebGL errors. An earlier three-repetition series
also showed variable long intervals in both versions. The small FPS differences
are not established causal gains, and these samples cannot prove the absence of
future stalls or a small regression. No cold-start speedup is claimed.

Maffliers' total aerial recombinations fall from seven to one per 15 s, with five
small snapshots. Silly's ten recombinations remain unchanged. This is a limited
removal of unused GPU work, **not** a solution to constant 60 FPS and **not** an
activation of the experimental camera-wide correction. Four state-transition
tests, all 1241 renderer tests, TypeScript, the production build and the GPU
checks pass. [Raw paired GPU samples, playback measurements and quality checks](experiments/aerial-deferred-native-summary.json)
retain the limits alongside the results.

Run the atlas and full-scene controls sequentially against the Vite checkout:

```sh
PROFILE_ORIGIN=http://127.0.0.1:51874 node scripts/perf/aerial-deferred-volume.mjs
PROFILE_ORIGIN=http://127.0.0.1:51874 BENCH=1 node scripts/perf/aerial-deferred-scene.mjs observer-silly-le-long observer-maffliers
PROFILE_ORIGIN=http://127.0.0.1:51874 node scripts/perf/camera-atmosphere-audit.mjs observer-silly-le-long observer-maffliers
```

Set `CHROME_PATH` and `PLAYWRIGHT_MODULE` to available local installations. These
scripts use real temporary HTTP harness pages, respecting current Chrome network
protections. `LIVE_HARNESS=1` enables the same optional harness for `playback.mjs`;
its default behavior is unchanged. For before/after playback, serve an immutable
baseline source copy (including generated files) alongside `/src`, then use
`ROOTS=/perf-out/aerial-defer-before/src,/src DPR=2 RATIO=1.5 SCENE_WIDTH=1000
SCENE_HEIGHT=563 LIVE_HARNESS=1 GPU_READY_FENCE=1 PLAY_BUTTON=1 SIMULATION_ONLY=1
SECONDS_PLAYED=15 RUNS=2`. Run one GPU measurement at a time, away from builds
and tests. The next atmosphere gate remains a demonstrably better full-camera
image at comparable total cost, rather than another per-ray optimization.

### Thumbnail audit and visible 3D controls

Some paused-scene harness pages left the recording's HTML cover image over the
3D canvas. Those pages were not valid visual demonstrations of the simulation.
The cover is a DOM `HTMLImageElement` owned by `ScenePoster`, not a source of the
native scene render target. Atlas fixtures read their own GPU targets; the
full-scene equality fixture captures `renderer.getRenderTarget()` specifically
when rendering the actual scene with its main camera/layer, then reads that
RGBA16F target. These numerical comparisons did not compare the cover image.
Many earlier quadrature fixtures instantiate `SceneRenderer` or `THREE.Scene`
directly and have no cover-image component at all. They remain kernel tests,
not full-camera FPS evidence.

The published paired playback series used `PLAY_BUTTON=1`: `playback.mjs`
explicitly clears the poster before clicking Play. For older direct `play()`
profiles, `UfoElement.play()` calls `togglePlayPause()`, which announces a
`revealrequest`; `SceneElement` releases its poster on that event. This protocol
review identifies the intended path; it does not retrospectively certify every
historical browser run or screenshot. Covered paused-page GPU timings must not
be treated as visible playback performance: Chrome scheduling can differ for
covered canvases. Numerical render-target equality alone is not visual review.

The paused scene and camera-audit harnesses now explicitly remove the poster and
hide photo/video reference overlays. The full-scene control records and asserts
`posterHidden=true`, `referencesShown=false` and a displayed canvas before
capturing the actual 3D texture. Playback records the same visibility checks at
launch. Two persistent, self-initializing local preview URLs replace temporary
harness pages that depended on Playwright injecting their setup:

- `/scripts/perf/native-path-preview.html?demo=observer-silly-le-long`
- `/scripts/perf/native-path-preview.html?demo=observer-maffliers`

Both previews show the ordinary native simulation at 8 s, with experimental
correction disabled. They were opened in Chrome161, checked for the hidden
poster, absent reference overlays and loaded terrain, then visually inspected
from full-page screenshots. Silly shows the simulated car interior/road and
Maffliers its simulated field/trees. These screenshots establish the identity of
the displayed content; they do not prove atmospheric accuracy or 60 FPS.

A fresh visible-scene GPU run repeats all six repeat/zero-weight/wake-up image
comparisons exactly: 30384000 RGBA16F components, no differing components,
terrain loaded, source1500 × 844 / MSAA4 and no errors. Thirty paired query
medians are 10.569/10.598 ms for Silly's complete frame and 15.245/14.932 ms for
Maffliers; request medians are 0.347/0.344 and 0.384/0.197 ms respectively.
Silly executes the same work in both modes. These timings still do not establish
a playback FPS improvement; the selected optimization only avoids unused total
atlas recombinations. [Visible-scene checks and timing samples](experiments/aerial-visible-verification.json)
retain the evidence. The original task remains incomplete: none of this activates
the camera-wide experimental correction.

A further 15 s paired playback run per scene now records the visibility
assertions as well: all four baseline/candidate launches have a hidden poster,
reference overlays off, a displayed canvas, loaded terrain and source1500 × 844;
all finish without shader/WebGL errors. Their frame statistics are included in
the same artifact as a visibility check, not as a new statistically established
performance gain.


## Optional aerial shader validity and shared-field diagnostic

The optional composition and cache-consumer shaders now classify finite Float32
values by their IEEE exponent bits. An exponent of 255 rejects both infinities
and every NaN; signed zero, subnormal and normal finite values remain accepted.
The correction's error budgets, spatial certificates and epoch/depth rejection
rules are unchanged. Cache-producer encoding arithmetic is unchanged. This is a
validity predicate, not a proof of the accuracy of surrounding GPU arithmetic.

This change avoids `isnan`/`isinf` in those optional consumers. ANGLE's Metal
backend explicitly uses their presence to disable fast math (see
[ProgramExecutableMtl.mm](https://chromium.googlesource.com/angle/angle/+/main/src/libANGLE/renderer/metal/ProgramExecutableMtl.mm)).
That implementation detail explains why apparently small validity checks can
change the cost of the entire shader. It does not certify every Chrome revision,
GPU backend or floating-point calculation. Retain the numerical accuracy gates.

Validation uses actual GPU outputs: 3,072 Float32 bit patterns spanning all
256 exponents, both signs and six mantissas, loaded through integer bitcasts and
Float32 textures, test scalar/vector predicates in 24,576 checks. The extended
native composition fixture passes 120 cases / 491,520 RGBA components, including
HDR rejection, signed NaN/infinity, adjacency, alpha blending and MSAA edges.
With `STRICT_FALLBACK=1`, rejected/zero/nonfinite corrections must match the
independent native RGBA16F result exactly. The 22 cache states still pass,
including observer motion, projection, occlusion, epoch and invalid-data cases.
The 1,241 renderer tests, TypeScript check and production build pass. All 349
ordinary production JavaScript assets retain the same names and SHA-256 hashes:
the ordinary renderer still does not activate these optional modules.

Three new diagnostics exercise actual native scene surfaces with the cover
explicitly hidden and reference photo/video overlays off:

- `native-path-correction-trial.mjs` builds a signed selected-source transport
  reference from the actual native direct-source atlas and cloud transmission.
- `camera-froxel-trial.mjs` integrates once per frozen camera into a 32 x 18 x 16
  field (136 x 80 RGBA32F atlas, 174,080 bytes), then uses two filtered slice
  samples per surface. Depth nodes are cubic; interpolated physical depth and
  the analytic near-origin limit avoid the previous normalization error.
- `native-path-scene.mjs` compares full RGBA16F scene targets with 8/32/128/256
  interval references and independent CPU checks on actual opaque-depth rays.
  It captures the actual projection during the main scene draw, including the
  widened equidistant camera, rather than assuming the camera's nominal FOV.
  `camera-froxel-scene.mjs` repeats alternating full-frame GPU timings.

These diagnostics freeze the physical epoch. Both recordings' entire other
source atlas layer is verified zero for these particular snapshots; this is
not a general justification to discard a second light source. Nonempty
independent CPU ray checks and current-source checks are required. No prototype
is imported by the ordinary renderer, and no diagnostic URL is a standalone
visual preview. Use `native-path-preview.html` for the native simulation.

The full-scene accuracy gate still fails: in the final Silly snapshot the field
improves 326,333 RGB components relative to the same-program 256-interval
reference, but worsens 849 (maximum additional error 0.000030517578125).
Maffliers' physical correction is zero, yet the separate optional program
changes 1,105 RGB components through rounding. Neither alpha changes nor WebGL
errors occur. These results rule out enabling the field merely because its
aggregate error improves. A live camera/source owner, reliable local error
rejection and native-program bypass remain necessary.

Cost has become substantially more manageable than the earlier roughly
27-29 ms Silly field experiment, but it is not a validated playback gain. One
visible whole-frame run measures 10.05 / 10.67 / 10.85 ms median GPU elapsed time
for native / reused / regenerated field; the repeated accuracy run measures
12.98 / 12.83 / 14.88 ms. A separate 30-pair benchmark finds a median paired
regeneration overhead of 0.78 ms on Silly and 0.41 ms on Maffliers, with wide
variation. These queries include scheduling effects and establish neither
constant 60 FPS nor an absence of startup/moving-camera stalls.

[Raw checks, full-scene comparisons and timing samples](experiments/aerial-finite-validity.json)
retain the failed activation gates as well as passing controls. Reproduce with
an isolated Vite server and `PLAYWRIGHT_MODULE`, `CHROME_PATH`, `PROFILE_ORIGIN`
set as described above; run one command at a time, away from builds/tests:

```sh
node scripts/perf/finite-float.mjs
LIVE_HARNESS=1 STRICT_FALLBACK=1 node scripts/perf/native-aerial-composition.mjs
LIVE_HARNESS=1 node scripts/perf/aerial-view-cache.mjs
node scripts/perf/native-path-scene.mjs observer-silly-le-long observer-maffliers
node scripts/perf/camera-froxel-scene.mjs observer-silly-le-long observer-maffliers
```


## Native programs for uniform transmission and controlled camera views

A transmission map that is everywhere equal to the native fog weight, including
its outside-map fade, makes the signed correction identically zero. Keep the
untouched native material program in that case: a false uniform in a different
shader does not guarantee identical Float32 rounding. The previous Maffliers
zero-correction program differences are eliminated by this program selection.

`AerialUniformTransmission` tests every texel with a conservative occlusion
query. Each different/nonfinite texel produces a point; matching texels are
clipped. A zero query result certifies uniformity for that texture-content
revision and weight. While a query is pending, the owner retains native
rendering. Settled revisions return through a CPU cache without calling WebGL.
Context loss/restoration invalidates it. No pixel readback, fence wait, or
spatial subsampling is used. A conservative query false positive only forgoes
the zero fast path. `CloudShadows.revision` advances after an actual map draw,
not on a cached lookup. The ordinary renderer only adds this revision counter;
it does not instantiate the classifier or enable the new field.

Sixteen GPU controls pass, including the first/last texel, nonsquare dimensions,
a one-ULP Float32 difference, a small normal value, NaN and signed infinities,
changed content revisions, and a settled-cache lookup with `getContext` made to
throw if contacted. Sampler precision is explicitly highp. These controls test
the classification mechanism, not the field's integration error.

The diagnostic camera field can now refresh its camera projection, inverse
view, eye, extinction and current physical inputs before regenerating. Program
selection is scoped to the real main scene/camera/layer. Other views, invalid
inputs and uniform transmission use the exact original hooks and keys. A nested
render restores the outer view's program rather than leaking its native choice
into the rest of the main draw. Data refresh never changes the shader key.

`aerial-camera-owner.mjs` verifies six actual 3D camera poses per recording,
including rotations and translations, at 1500 x 844 / MSAA4 with hidden posters
and reference overlays off. Each rejection compares all 5,064,000 RGBA16F
components exactly; another camera and an explicitly nested render also retain
their respective images exactly. Silly's field refreshes at the changed poses
and its nonzero effect is checked. Maffliers stays exactly native and performs
zero field generations. The physical source epoch remains frozen for these
controls: they do not establish full recording-time/cloud/source refresh or
history accumulation. The other direct-source atlas layer is explicitly checked
zero for these snapshots, not assumed negligible in general.

A timing-protocol issue was identified: paused `renderOnce` GPU query pairs
could refresh a mirror in one mode but reuse its image in the other, due to the
ordinary 30 ms mirror cadence. Thus earlier whole-frame query medians alone did
not establish equal mirror work. The ownership diagnostic now forces a mirror
refresh in every timed and warm-up frame in both modes and counts GPU calls.
This increases mirror work equally; it does not lower quality or change ordinary
playback. All 14 retained pairs in both repetitions have the same call pattern:
Silly adds only the field's one indexed quad and two framebuffer binds; Maffliers
adds no draw, bind or transfer. No warm-sample shader compilation is recorded.

With that controlled workload, native/owned median GPU elapsed times are
15.32/10.89 and 14.21/10.72 ms on Silly; CPU spans are 6.80/7.60 and 6.65/7.45 ms.
Maffliers measures 15.82/15.73 and 15.77/15.82 ms GPU with the same commands and no
integration. These results are promising but not a presented-frame FPS gain or
an activation result. `NATIVE_IDENTITY=1` is an additional control: only the
main-view program key changes, with unchanged native GLSL and exact images. One
Silly run measures 14.83/13.44 ms GPU but 6.65/7.45 ms CPU. Investigate program
ownership separately from shader math before attributing the entire GPU change
to the new atmosphere; this control is not selected for production.

Ordinary playback is separately compared against cef79e74 with its normal
mirror cadence: two 15 s runs per recording and version, reversing version order
in the second pass. All eight launches have hidden posters, no reference overlay,
1500 x 844 terrain-loaded scenes and matching decor/road/railway counts. No shader
or WebGL errors occur. Silly measures 58.01/57.50 FPS then 57.16/57.52 FPS for
before/after; each run has one interval above 50 ms. Maffliers measures
50.73/50.52 then 49.36/50.11 FPS, with none above 50 ms. These do not show a
significant revision-counter regression or establish a performance improvement.
The 1,241 renderer tests, final TypeScript check and production build pass.

[Raw classification, ownership, command-count and playback checks](experiments/aerial-camera-ownership.json)
retain the evidence. Run sequentially with the common browser/server environment:

```sh
node scripts/perf/aerial-uniform-transmission.mjs
node scripts/perf/aerial-camera-owner.mjs observer-silly-le-long observer-maffliers
NATIVE_IDENTITY=1 node scripts/perf/aerial-camera-owner.mjs observer-silly-le-long
```

The field remains disabled in the ordinary engine. The earlier interpolation
quality gate still fails; live source/cloud domains, complete playback, startup
cost and safe material/program lifecycle still need acceptance before activation.


## Owned material copies and final-display error attribution

The callback-based diagnostic owner changed material versions on every main-view
entry/exit. `native-view-program-trial.mjs` instead owns material copies, choosing
them inside `renderBufferDirect` after the original object/material callbacks.
Original `object.material`, sort order and native hooks/keys remain intact.
Current material data is shared/copied before drawing, including ground defines,
colours, texture references and uniform values. ShaderMaterial's upload flag is
cleared on the original as its native draw would clear it. Source disposal
releases its copy; owner disposal releases its programs without disposing native
materials/programs. This remains a diagnostic with frozen inputs, not a general
production material-variant implementation: arbitrary replacement of uniform
entries/dictionaries and complete dynamic-material interoperability still need
coverage before integration.

The native-only control reproduces all six pose images, the other camera and
nested main image exactly, with equal vertex/draw/transfer counts. Silly owns
292 material copies and 25 programs: disposing them drops the renderer's program
count from 112 to 87, retaining native programs. Maffliers owns 53 copies and
21 programs, dropping 88 to 67. Native-only GPU gains do not repeat reliably:
Silly first measures 12.81/14.56 ms native/copied, then 15.85/15.68 ms. This
hypothesis is not selected as an ordinary rendering optimization.

`OWNER_COPIES=1` applies the actual experimental field only to eligible views.
Uniform/invalid/other-camera paths still retain exact native images; nested
renders restore the right view. Maffliers creates zero copies/programs and
performs zero integrations. A further improvement installs the per-object
interception only inside an eligible main draw. Native views use the original
`renderBufferDirect` function directly. The final frozen-scene GPU medians are
15.81/11.42 ms native/copied-field on Silly, with CPU spans 5.90/6.00 ms;
Maffliers measures 16.78/16.26 ms GPU and 4.00/4.10 ms CPU, with identical commands
and no field work. Earlier repetitions are retained as well: timings remain
noisy and are not a full-playback or startup acceptance result. The ordinary
engine has no change from this step.

The quality harness now optionally reads the actual final canvas immediately
after the complete render, as well as the native HDR target. It asserts an
uncovered 3D canvas and stable repeated native HDR/display images. PNGs are
exported with `VISIBLE_OUTPUT=1` (`OUT_DIR` selects their local directory).
The exported Silly car/road and Maffliers field/trees were visually inspected;
these are 3D renderings, not poster images. They show diagnostic shader modes,
not an enabled production correction.

At the fixed Silly epoch, the same-program 256-interval reference differs from
the disabled correction in 3,045 final RGB bytes, each by one level out of 255.
The 32-interval camera field differs from that reference in 79 bytes: it improves
2,999 components but worsens 33 by one level. Alpha is unchanged. This confirms
that the strict failed comparison is not confined to an invisible intermediate
texture. Maffliers' physical correction is zero. Its always-enabled quality
shader differs from the independent native program in 14 display bytes through
rounding; the native-program owner bypass, separately tested, avoids that issue.

Additional controls separate the causes rather than spending more work blindly:

- Nonuniform monotone cubic depth interpolation, retaining signed radiance and
  clamping to the two neighbouring node values, uses the same 174,080-byte field
  but four rather than two filtered samples for interior intervals. It reduces
  final-reference differences from 79 to 63 and worsened bytes from 33 to 24;
  the quality gate still fails. Its performance has not been accepted.
- Doubling angular resolution to 64 x 36 grows the atlas to 642,048 bytes but only
  reduces final-reference differences to 71 and worsened bytes to 29. This is
  not selected as a memory/performance tradeoff.
- Regenerating the same grid at 64/128/256 intervals uses the same producer and
  consumer programs. It leaves 33/34/34 worsened display bytes, compared to 33 at
  32 intervals. Extra quadrature work does not resolve this snapshot's error.
- Projecting the supplied photometric ray into the field instead of using screen
  coordinates has essentially the same error on this scene. The optional ray
  lookup preserves its more explicit query semantics, but is not a measured
  quality/performance improvement here.

A reference-scope issue is also exposed. The old 256-interval diagnostic corrects
all camera views, whereas the prototype field is main-view only. With
`REFERENCE_MAIN_ONLY=1`, both are restricted to the same current view, retaining
the existing all-view control by default. Final-reference differences drop from
79 to 62; 32 worsened bytes remain. HDR comparison failures against the existing
relative FP16 fixture budget fall from 248 to 9, with worst budget ratio 1.35.
The same fixture budget also reports one failure for 128 versus 256 reference
intervals, near FP16 subnormal rounding. That precision-floor observation is not
used to suppress failures or relax the current tests. Neither interpolator alone
nor omission of other views fully explains the remaining comparison.

The real cloud inputs rule out treating Silly's transmission as spatially
constant: 334 distinct map values span 0.82568359375 to 1, the selected lunar
outside fade is 0.971625708, and the native uniform fog weight is 0.995582409.
Maffliers' map and outside fade are exactly zero, which justifies its uniform
native bypass. Cloud-state readback is a diagnostic only, never a runtime path.

[Raw ownership, final-display and convergence controls](experiments/aerial-display-interpolation.json)
retain all failed alternatives. Reproduce sequentially with the common browser
and Vite environment, away from builds/tests:

```sh
node scripts/perf/native-view-program-scene.mjs observer-silly-le-long observer-maffliers
OWNER_COPIES=1 node scripts/perf/aerial-camera-owner.mjs observer-silly-le-long observer-maffliers
VISIBLE_OUTPUT=1 node scripts/perf/native-path-scene.mjs observer-silly-le-long observer-maffliers
STEP_PROFILES=1 VISIBLE_OUTPUT=1 node scripts/perf/native-path-scene.mjs observer-silly-le-long
REFERENCE_MAIN_ONLY=1 VISIBLE_OUTPUT=1 node scripts/perf/native-path-scene.mjs observer-silly-le-long
node scripts/perf/aerial-cloud-state.mjs observer-silly-le-long observer-maffliers
```

`CUBIC_DEPTH=1`, `FIELD_WIDTH`/`FIELD_HEIGHT`, and `RAY_LOOKUP=1` reproduce the
unselected interpolation controls. No model or production quality/performance
threshold is changed. These diagnostics remain outside the application bundle;
there are no source, test, package or dependency changes in the ordinary engine.

### Native source coefficients without a companion atlas

The optional camera-field diagnostic can now observe the current native
75 x 294 source basis through `AtmosphereTables.aerialSourceBasis()`. Observation
allocates no GPU object, draws nothing and does not finish pending atmospheric
work. Its immutable descriptor identifies live texture contents, the raw
coefficient revision, altitude, source elevations, azimuths and irradiances.
It is not a retained history image. A pending/saved or different total-volume
texture is rejected. No ordinary renderer calls this API yet.

`AerialBasisSampling.ts` reuses the native phase and direct-source expressions,
including the four neighbouring texels of the native angular/distance atlas.
It preserves signed RGB, spectral integration already contained in the basis,
and separation from multiple scattering. Naive Float32 bilinear weights failed
against hardware filtering and are retained as a failed control. Two alternating
R16F ramps at the native axis lengths recover the hardware's interpolation
weights instead. Their texel payload is 4,830 bytes, replacing the diagnostic's
22,388,000-byte RGBA32F companion; the existing 352,800-byte source basis and
174,080-byte camera field remain. These payload sizes exclude driver allocation
and staging overhead.

On Chrome for Testing 161 / Apple M3 Pro ANGLE Metal, 786,432 component checks
cover native texel centres, angular poles/seams, both source layers, all distance
tiles, random filtered locations, changing illumination and synthetic signed
coefficients. All pass the unchanged `16 * 2^-23 * max(abs(referenceRGB)) + 1e-12`
budget; the largest ratio is 0.113 of that budget. Pixel-centre evaluation is
bit identical in these tests. This is not a portability certificate for every
texture format/backend or an error bound for the complete atmospheric field.

Direct on-demand reconstruction repeated at every integration endpoint is too
slow: one controlled Silly run gives 15.13 / 17.39 ms median native/field GPU
time. Optional `SOURCE_PREFETCH=1` evaluates the needed distance knots once per
actual ray, then reuses them in its integration. One run gives 15.22 / 11.81 ms,
but a repeat gives 13.09 / 15.58 ms; median paired differences are approximately
+0.04 and +0.28 ms. These noisy results do not establish a performance gain or
non-regression. They must not be reported as production FPS improvements.

The moving-camera owner verifies exact native output for invalid fields, other
cameras, nested rendering and Maffliers' uniform bypass. It never allocates the
companion in basis mode. Additional controls reject exposure, extinction,
cloud-map identity/revision/origin/projection, source weights/fade and phase
changes. Refreshing a source descriptor cannot revive an integration computed
from an older descriptor; regeneration is required. Other-source darkness is
still verified once by diagnostic readback and guarded by raw revision, not a
completed runtime evolving-source ownership mechanism.

Final-display comparison against the native-companion 256-interval reference
still fails the strict quality gate: Silly improves 2,999 RGB components but
worsens 33 by one level of 255; 64 differ from the reference. Alpha is unchanged.
The HDR fixture retains its 10 reported budget failures. High-precision sampler
qualifiers alone do not resolve this interpolation/rounding issue. Maffliers'
physical correction is zero; the native owner bypass is tested separately from
the always-enabled quality shader. No threshold is relaxed and this field is
not enabled in the ordinary renderer.

The renderer suite passes 1,244 tests in 156 files, and the production TypeScript
and Vite build passes. The accompanying native playback comparison uses the
previous committed source plus identical generated schemas, the same browser,
recordings, 1.5 pixel ratio, 1500 x 844 buffer, actual 3D terrain and effects.
Runs are sequential, in alternating source order, with posters hidden and
reference overlays disabled. Startup figures include browser/driver cache
order effects; no cold-start gain is claimed. Full raw timing samples, rejected
controls and native playback summaries are retained in
[the source-basis experiment](experiments/aerial-source-basis.json).

Reproduce with the common Vite/browser environment, sequentially and away from
builds/tests:

```sh
node scripts/perf/aerial-basis-sampling.mjs observer-silly-le-long observer-maffliers
SOURCE_BASIS=1 SOURCE_PREFETCH=1 OWNER_COPIES=1 node scripts/perf/aerial-camera-owner.mjs observer-silly-le-long observer-maffliers
SOURCE_BASIS=1 SOURCE_PREFETCH=1 REFERENCE_MAIN_ONLY=1 VISIBLE_OUTPUT=1 node scripts/perf/native-path-scene.mjs observer-silly-le-long observer-maffliers
```

This completes a tested source-sampling primitive and diagnostic coherence
checks, not production camera-field integration, verified constant 60 FPS,
cold-start acceptance, or resolution of the remaining spatial quality failures.

### Asynchronous direct-source darkness proof and conditioning controls

`AerialDirectDarkness` tests all 7,350 RGB coefficient texels of the two direct
terms for one source in the native 75 x 294 basis. Its conservative occlusion
query proves zero only when every magnitude bit is zero, accepting either sign
of zero while rejecting nonzero subnormals, negative values, infinities and
NaNs. Multiple scattering and alpha are deliberately excluded. No texel or
buffer readback occurs. A settled result is a CPU lookup by texture identity,
raw revision and source; phase/irradiance changes cannot make zero raw terms
nonzero. The caller must still validate the current basis descriptor.

The camera-owner diagnostic now uses this proof instead of its initial source
readback and frozen-raw-revision restriction. A new/pending raw epoch retains
the exact native program until its own query completes. The GPU controls pass
42 recorded scenarios, including each RGB channel, first/last direct texels,
both sources, excluded terms, subnormals, nonfinite values and content changes.
Additional assertions cover pending query replacement, query conflicts, invalid
layout and disposal. The actual 3D owner checks six poses, other/nested cameras,
all prior input invalidations, and a conservatively advanced raw revision with
identical texels. Its first pending draw is exactly native; it then recovers
asynchronously. The latter is a revision-invalidation control, not a claim that
the physical recording clock is already integrated. Maffliers' uniform bypass
needs no source query or camera-field generation.

Two interpolation controls remain unsuccessful. Explicit Float32 angular
bilinear filtering leaves the same 33 worsened final-display components as
hardware filtering; it is removed, with its patch retained in the artifact.
Optional `FIELD_NORMALIZATION=optical` stores the signed correction divided by
`1 - exp(-tauGreen)`, using the actual green-channel path extinction, instead
of dividing by forward distance. At zero distance it uses the analytic ratio
of derivatives. This changes representation, not the physical integral at the
computed nodes, preserves signed RGB and keeps the 174,080-byte field. It lowers
the recorded HDR RMS from about 2.64e-7 to 2.57e-7, but still worsens 29 final RGB
components by one byte level and retains nine HDR fixture budget failures.
Reference shader code generation also changes slightly between these controls;
the small count difference is not a pixel-identical causal proof. It is not
selected as an accepted quality improvement.

`TIMING_BATCH=8` measures eight equal-load frames per GPU query, reporting time
per frame and command counts per batch. Mirrors refresh on every frame in both
variants. Two optical-field runs give Silly native/field median GPU times
11.02/11.44 ms and 11.10/11.09 ms; median paired differences are +0.383 and
-0.016 ms. This reduces the earlier wide per-image variation but does not
establish a speed improvement or production playback/cold-start acceptance.

The TypeScript/Vite build passes. All 367 generated application assets have the
same names and SHA-256 contents before/after: the new classifier and these
experiments are not imported by the ordinary application. No ordinary renderer
is switched to the field, and no existing error threshold is relaxed.

[Raw proof, ownership, filtering and timing controls](experiments/aerial-direct-darkness.json)
retain the failed alternatives and the asset comparison. Reproduce sequentially:

```sh
node scripts/perf/aerial-direct-darkness.mjs
SOURCE_BASIS=1 SOURCE_PREFETCH=1 OWNER_COPIES=1 node scripts/perf/aerial-camera-owner.mjs observer-silly-le-long observer-maffliers
TIMING_BATCH=8 FIELD_NORMALIZATION=optical SOURCE_BASIS=1 SOURCE_PREFETCH=1 OWNER_COPIES=1 node scripts/perf/aerial-camera-owner.mjs observer-silly-le-long observer-maffliers
FIELD_NORMALIZATION=optical SOURCE_BASIS=1 SOURCE_PREFETCH=1 REFERENCE_MAIN_ONLY=1 VISIBLE_OUTPUT=1 node scripts/perf/native-path-scene.mjs observer-silly-le-long observer-maffliers
```

### Unquantized native transport and actual-material field audit

The spatial-field comparison now reads the signed correction directly into
RGBA32F before material blending, MSAA resolve or HDR/display quantization. It
compares the field with the existing independent bounded/dense transport
reference on the same rays. The original absolute/relative budgets remain
unchanged. A finite accepted field sample is required; a cache miss cannot be
reported as a successful zero integral. Reports distinguish converged references,
direct 32-interval failures and spatial-field failures.

For linear interpolation, separate controls evaluate exact-direction transport
at the two depth nodes, and exact-depth transport at the four angular nodes.
On the original Silly 32 x 18 x 16 field, three of eight centre probes fail the
transport budget. Two are dominated by depth interpolation; one is dominated by
angular interpolation near the horizon. This is a real transport error before
quantization. Binary16 storage has a finite spacing (see [OpenGL ES 3.0.6,
section 2.1.2](https://registry.khronos.org/OpenGL/specs/es/3.0/es_spec_3.0.withchanges.pdf#page=20));
that does not excuse these independent Float32 failures or change any threshold.

Depth validation now preserves the actual scene and its render callbacks and
uses a snapshot of the camera matrices captured in the real main pass. The
snapshot is not recomputed from an unparented camera's local transform. Raw
reference/depth samplers explicitly request high precision, and the producer
requests high-precision samplers by default (`HIGHP_SAMPLERS=0` retains the old
diagnostic control). The initial producer eye also comes from its world matrix.
These explicit precision annotations do not change the final measured results
on this M3 backend; they avoid silently relying on it promoting lower precision.

A complementary probe selector scans 16 x 16 candidates inside each of twelve
screen tiles and selects the farthest sampled opaque point. It is not an
exhaustive farthest-pixel search. All twelve selected Silly reference integrations
converge; the 65,536/131,072-interval dense checks differ by at most about 4.5e-15.
Direct GPU integration at 32 intervals passes all twelve unchanged budgets. The
32 x 19 x 32 monotone field fails four far probes at roughly 305–626 m, with a
largest component error about 8.44e-7. The evidence therefore points to spatial
interpolation, rather than a need to increase the direct solver's interval count.

`CLOUD_FILTER=manual` interpolates the stored cloud-map texels explicitly in
Float32. On the same eight centre rays, the largest error of the direct
256-interval GPU reference against the independent integration falls from about
7.17e-9 to 1.16e-10. This is a sampled backend result, not a universal proof or
an application-wide transmission change. The optional `FIELD_PARTITION=source-knots`
places interval endpoints at native source-coefficient knots, sharing a total
budget of at most 32 intervals with the remaining uniform partition. Its modest
probe improvement does not fix the field or establish a runtime gain.

The rejected controls are retained rather than selected:

- A centred 19-row grid improves the angular probes with 8,704 additional bytes;
  monotone depth interpolation reduces some errors but leaves depth failures.
- 32/48 depth planes and 64 angular columns do not consistently improve the
  independent transport probes. More field memory alone is insufficient.
- A higher-order Stieltjes quadrature at 32 intervals does not resolve the field;
  its implementation is removed and its reproducible patch retained.
- A native-source/reciprocal-depth coordinate increases final differences sharply
  (559 worsened RGB components in that run). It is removed with its patch retained.

`ACTUAL_CANDIDATE=1` additionally renders through the actual separately owned
material programs, without the combined reference/field mode switch in the
candidate shader. It requires `REFERENCE_MAIN_ONLY=1` so the comparison covers
matching views. Uniform transmission bypasses the candidate entirely. Exact HDR
and final-display checks confirm that disposing the candidate restores the same
native image. Actual candidate PNGs are exported as `*-actualField.png`.

The final 411,264-byte 32 x 19 x 32 candidate on Silly has HDR RMS error 1.56e-7
against the physical reference. Its final image improves 3,019 RGB components but
worsens 16 by one byte level; 28 differ from the reference and alpha is unchanged.
It remains unaccepted. Maffliers' uniform bypass creates no material copies and
is exactly native in both HDR and display. Its separately compiled reference
still differs by 14 display components, illustrating why that reference's code
generation must not be confused with a change caused by the zero candidate.
No existing comparison failure is hidden or waived.

Two equal-work eight-frame timing batches measure Silly native/field medians
11.45/12.19 ms and 11.60/12.17 ms; median paired differences are +0.74/+0.64 ms.
Maffliers' bypass has identical draw work but retains timing variation. These
are frozen-view measurements with mirrors refreshed every frame, not constant
playback FPS or cold-start acceptance. No ordinary source, package or dependency
changes; the field stays disabled in the application. The selected next route
is direct integration at visible depths, using the existing certified cache
and native-source work, rather than further blind expansion of the 3D atlas.

[Raw Float32, far-depth, material-program and timing controls](experiments/aerial-field-transport.json)
include failed alternatives, source hashes and image hashes. With the common
Vite/Chrome environment, reproduce sequentially, away from builds/tests:

```sh
SOURCE_BASIS=1 SOURCE_PREFETCH=1 REFERENCE_MAIN_ONLY=1 VISIBLE_OUTPUT=1 node scripts/perf/native-path-scene.mjs observer-silly-le-long observer-maffliers
ACTUAL_CANDIDATE=1 FARTHEST_PROBES=1 CLOUD_FILTER=manual FIELD_DEPTH=32 FIELD_HEIGHT=19 CUBIC_DEPTH=1 SOURCE_BASIS=1 SOURCE_PREFETCH=1 REFERENCE_MAIN_ONLY=1 VISIBLE_OUTPUT=1 node scripts/perf/native-path-scene.mjs observer-silly-le-long observer-maffliers
TIMING_BATCH=8 CLOUD_FILTER=manual FIELD_DEPTH=32 FIELD_HEIGHT=19 CUBIC_DEPTH=1 SOURCE_BASIS=1 SOURCE_PREFETCH=1 OWNER_COPIES=1 node scripts/perf/aerial-camera-owner.mjs observer-silly-le-long observer-maffliers
```

### Bounded final source-normalization attempt — rejected

At the user's request, the final attempt was limited to at most 30 minutes,
followed by pausing the automatic objective. Its single hypothesis stored the
correction divided by the native direct-source cumulative contribution and
reconstructed it with that contribution at each surface's exact depth. This
retained signed RGB and the existing physical integral, with invalid or near-zero
denominators marking those field values unusable.

On the 32 x 19 x 32 field, the actual Silly material-program image has 27 RGB
components different from the reference, with 14 worsened by one byte level.
All four far transport probes remain outside their original budgets. The small
RMS improvement does not resolve the accuracy failure. Maffliers' uniform bypass
and native restoration remain exact. The equal-work eight-frame GPU timings
measure Silly native/variant medians of 11.31/15.46 ms, with a median paired cost
of +4.19 ms. Thus the hypothesis fails both required acceptance conditions.

The GPU runs completed within seven minutes of the attempt's start. The variant
is removed, no ordinary rendering changes, and no new hypothesis follows this
attempt. [Raw rejected-attempt results and its reproduction patch](experiments/aerial-source-normalization-rejected.json)
are retained so the same failed investigation need not be repeated. The objective
is unfinished; pausing it does not claim that the atmosphere or 60 FPS goal has
been achieved.

## First visible frame and carousel playback clock

A readiness notification ran before the first `renderOnce` and the subsequent
`prepareViewChanges`. `SceneElement` releases its loader and observation clock on
that notification. Synchronous first-draw and pipeline-preparation work could
therefore consume observation time before the browser could show the first image.
The release now follows that drawing, preparation and drawing-scope cleanup. No
render pass, shader, sample count or physical model is changed or added.

The home-page carousel also armed its 25-second preview timer as soon as the
recording file was loaded, even while the renderer still held the clock. It now
arms only when playback is actually running, listens for playback-state changes,
and clears the listener when replacing the recording. The intentional featured
preview start position is unchanged. Preparing a scene can still take time, and
keeping the outgoing image during replacement is unchanged; this correction does
not claim to shorten that preparation or remove all transition waits.

Validation: 301 targeted tests passed across `SceneRendererPerformance`,
`HomePage`, `SceneElement` and `UfoElement`. New deterministic regression cases
verify release after a simulated 2-second drawing plus 3-second preparation, with
no extra draw/preparation on subsequent frames, and preservation of the carousel
preview window after a 30-second readiness delay. These are synthetic functional
checks, not measured startup gains. No atmospheric research experiment or
automatic objective was restarted.

## Loading the next recording without rebuilding a provisional sky

The home-page preload previously fetched recording JSON and its text sections,
but left the selected observer's frozen terrain annexes until the switch. It now
fetches those bytes at low priority into the existing `SnapshotAnnexes` byte cache.
Only the chosen next witness is warmed. Roads/railways use their playback subset,
with the existing full-data fallback. Live/refresh groups, the map and upper air
are not speculatively fetched by this helper. There is no background unzip, vector
JSON decoding, geometry construction, extra scene or GPU work.

Independent weather/place/light-pollution/decor sections are fetched concurrently,
then applied in their original order, with the original per-section fallback.
A single text annex cannot benefit from this concurrency; Silly and Maffliers each
have only their decor in such an annex. Their initial timing changes in the first
network-only series are therefore not attributed to parallel section reads.

A nested `<rr0-scene>` is now held for its first promised recording before it is
connected. While that recording is pending, connection skips the default empty
scene's astronomy. The actual recording still receives the full astronomy,
terrain, shader preparation, adaptation and first-frame hold. Standalone scenes
and editors keep their existing empty-scene behavior. The observation clock is
still released only after the actual first frame and its final preparation.

Final comparison: two paired source runs in alternating order, one Chromium at a
time, real Silly then Maffliers, six seconds of playback each. Both versions use
1500×844 actual scene buffers, ratio 1.5, DPR 2, references disabled, poster hidden,
visible canvas, loaded terrain and respectively 394/1027 decor objects. On the
local network, the mean time from constructing the player to Silly's first image
was **1681 → 1456 ms**. Measured from the recording load request it was
**1611 → 1422 ms**. The transition to Maffliers was **1373 → 1332 ms**; that small
difference does not establish a general transition gain on an already-fast local
connection.

The earlier network-prefetch-only comparison with an added 100 ms delay per
recording/annex response gave **1496 → 1406 ms** for the Maffliers transition.
This is a controlled latency fixture, not a public-site network measurement. It
shows where fetching the next terrain before the switch helps; it does not remove
terrain construction or shader/eye preparation time.

Final playback submission rates were **64.81/63.81 per second** before/after on
Silly and **53.73/54.04** on Maffliers; p95 intervals **23.25/24.40 ms** and
**30.70/31.10 ms**. These short windows vary and are not presented-screen FPS or a
claim of a steady-state speedup. Candidate windows had no interval above 50 ms;
this is not a guarantee about all later playback. The initial fetch/connection
changes add no code to the ordinary per-frame rendering path.

All loaded-recording and terrain-position SHA-256 values match across sources and
pairs. Silly's actual first main linear RGBA16F image is also byte-identical across
all four final runs. Maffliers' first-image hashes vary within the baseline too,
so pixel identity is not claimed for its startup. No shader, physical model,
sample count, effect or resolution was reduced. The measurements do not certify
all possible recordings or hardware.

Validation: 282 targeted tests and `tsc --noEmit` passed. Tests cover concurrent
section reads with reversed response order, byte-cache reuse, playback fallback,
live/refresh exclusion, chosen-witness-only prefetch, no early scene replacement,
and skipping the placeholder while still initializing the actual recording.
Raw results, environment, hashes and limits are retained in
[loading-prefetch-summary.json](experiments/loading-prefetch-summary.json).

Reproduce the source comparison with `scripts/perf/loading.mjs`: archive the
baseline commit's `src`, `site/assets`, `package.json` and `tsconfig.json` under
`perf-out/startup-before`, copy the matching generated schemas to its
`src/generated`, serve both trees with Vite, then use
`ROOTS=/perf-out/startup-before/src,/src RUNS=2 CAPTURE_FIRST=1` and recordings
`observer-silly-le-long observer-maffliers`. `PLAYWRIGHT_MODULE`, `CHROME_PATH`,
`PROFILE_ORIGIN`, `OUTPUT`, `DELAY_MS` and `SECONDS_PLAYED` select the local
measurement environment. Run alone, away from builds and tests. The automatic
atmosphere objective remains paused.

### Fullscreen playback and the opening pan

Use the player's fullscreen button as well as play to exercise the screen aspect
ratio, the larger buffers and the usual controls. Serve both source trees in Vite
with matching dependencies and generated schemas, then run them sequentially.

```sh
ROOTS=/src,/perf-out/before/src RUNS=2 DPR=2 RATIO=1.5 SCENE_WIDTH=1512 SCENE_HEIGHT=982 \
  FULLSCREEN=1 GPU_READY_FENCE=1 SECONDS_PLAYED=10 node scripts/perf/playback.mjs \
  sky-test-laser-meudon sky-test-skytracker
```

The widened camera now produces the volumetric cloud picture before the
multisampled scene begins. Reflection faces use a separate small target.
A continuous ice sheet skips domain warping when no fibre, water or opening
uses it. Small point sets limit the depth copy and masks to the rectangle
sampled by the points, including a filtering margin. Ribbons and dense
catalogues keep the full masks. Tree batches group likely offscreen shadow
casters before the other hidden instances. Every light still checks the
actual uploaded transforms. Beam segments share the air path to a common
endpoint, while preserving the scattering angle on each side.

A later pan can reveal woodland and moon glare. Prepare their materials with
the initial scene, retaining lazy forest geometry and atlas generation.
Railway cuttings append vertices, so canopy interpolation reads the original
square grid. The playback clock follows the browser's animation timestamps.

On high-refresh displays, the player checks whether the GPU has finished the
last picture. When a tick arrives within 9.5 ms of an outstanding submission,
the player waits for the next tick and uses the full elapsed playback time.
This leaves room for the six reflection faces without lowering their update
rate. Each face only uploads batches with visible trees when it can reuse the
shadow maps. Camera rotation and decor anchoring now share the same instant
of observer sway.

#### Measurements

Chrome with ANGLE Metal on an M3 Pro kept a 2266 × 1473 drawing buffer,
4× MSAA, terrain and all effects. The laser scene loaded 401 decor objects.
These counts measure render starts. Browser composition and display refresh
can further limit visible frames. The original railway-side canopy geometry
produced invalid bounds and is intentionally corrected.

In the fullscreen sighting player, two pairs in opposite orders started at
12.5 s to isolate the effect of pacing and the reflection changes. From
13 to 30 s, the standard deviation of render intervals fell from 5.93 and
5.76 ms to 2.93 and 2.78 ms. Gaps over 28 ms fell from 53 to 20 across
both runs. Throughput went from 68.0 and 67.5 to 58.8 and 59.3 starts/s.
The longest gap rose from 38.5 to 46.1 ms. Neither version exceeded 50 ms.

One pair from the beginning compared the original player and the final
version at the same fixed ratio. The loading times were 1298 and 1894 ms,
with the first render 20 and 12 ms after play.

| Playback window | Render starts/s | 95th percentile (ms) | Maximum (ms) | Gaps over 25 ms |
| --- | --- | --- | --- | --- |
| 0–13 s | 43.2 → 52.9 | 36.4 → 31.2 | 43.7 → 52.6 | 184 → 73 |
| 13–30 s | 47.7 → 60.2 | 34.1 → 22.5 | 40.2 → 28.5 | 142 → 10 |
| 0–31 s | 45.7 → 57.1 | 34.7 → 24.9 | 43.7 → 52.6 | 339 → 83 |

Two more ten-second runs in opposite orders with the fullscreen command
above measured GPU readiness for the laser at 1249 → 1235 and 1334 → 1349 ms.
The first render started 15 → 29 and 8 → 19 ms after play. Throughput rose
from 39.7 → 52.5 and 39.1 → 51.5 starts/s. The two 95th percentiles fell
from 39.4 and 39.5 ms to 33.3 ms each. Combined gaps over 25 ms fell from
390 to 124 and those over 50 ms from one to zero. The slower load in the
longer run did not recur here.

Skytracker kept 126 decor objects. Its first ten seconds improved from
23.8 → 25.2 and 23.7 → 25.1 starts/s, with p95 58.3 → 54.7 and 58.8 → 55.7 ms.
Combined gaps over 50 ms fell from 89 to 49. Gaps over 25 ms rose from
466 to 498 with more frames drawn. This second recording remains well
below 60 starts/s. All four pairs ran without shader or WebGL errors.

#### Fidelity checks

Comparing the old and new beam paths across 116 configurations, including
a bent path and a moving observer, gave identical position and RGB buffers
for 947,100 vertices. Only the common path to the eye is shared by adjacent
segments. The incoming angle at each end still determines the scattering.

In the same settled scene, switching the cloud prepass, point-mask crop,
shadow ordering and reflection batch selection on and off gave identical
screen pixels and HDR scene and point layers at 0, 3, 10, 13, 16, 19, 21,
24, 27, 30, 34, 39, 48 and 78 s. The six reflection faces and the filtered
environment were identical at the first ten instants. At 39 and 78 s,
two and three filtered half-float components respectively differed by one
representable step. Repeating the optimized path at 39 s also produced
one varying component. These comparisons test numerical equivalence at
sampled instants. They do not validate the underlying atmospheric model.

Independent loads of the original and final player, paused and settled at
the same poses, produced identical 8-bit RGB pixels at all ten samples up
to 30 s. Later, the original player reported invalid bounds when railway
cuttings changed the vertex count. At 48 s, 17,638 pixels differed. Applying
only the lattice fix to the original player and repeating all 14 comparisons
left ten pixels differing by one level out of 255 at 39 s and identical
pixels everywhere else. These stills exclude the timing of the canopy fade,
the effect of frame pacing during motion and the browser compositor.

## Materials on built-in scenery

Compared with `cb13be24` in headless Chrome on an Apple M3 Pro. The playback
harness used a 1000 × 600 viewport, DPR 2, ratio 1.5, 1500 × 844 drawing
buffer, `WAIT_READY=1 GPU_READY_FENCE=1 SECONDS_PLAYED=6 RUNS=2`, with the
two source roots in reverse order for the second pair. Each scene loaded
real terrain and retained the same number of decor objects. No WebGL or
page errors occurred. The harness counted render starts, which can differ
from presented frames. Figures are means of the two runs except for the
combined number of gaps over 50 ms and the second pair's ready times.

| Scene | Starts/s before → after | p95 gap (ms) | Gaps over 50 ms | Warm ready (ms) |
| --- | --- | --- | --- | --- |
| Trans-en-Provence | 51.48 → 52.96 | 40.8 → 38.9 | 8 → 12 | 970 → 939 |
| Silly-le-Long | 56.09 → 56.73 | 24.2 → 23.6 | 0 → 0 | 1870 → 1867 |
| Maffliers | 59.96 → 59.77 | 25.4 → 25.5 | 0 → 0 | 2147 → 2122 |
| Valensole | 60.12 → 60.08 | 20.45 → 20.35 | 0 → 0 | 1717 → 1671 |

Trans-en-Provence varied from one to seven long gaps on the reference,
and from five to seven with the new surfaces. The longest gap across the
two passes was 76.4 → 76.1 ms. The first pair had previously loaded the
reference. New surfaces took 262–842 ms longer to become ready in that
pair, with stalls on first use of shader programs. The second pair had
both versions cached. These short runs cover the initial view and movement
on one device. The scenes with bridges used three more shader programs.

At time zero, the normalized RGB RMS difference between the second pair's
1000 × 600 screenshots was 0.287% at Trans-en-Provence, 0.082% at
Silly-le-Long, 0.002% at Maffliers and 0.033% at Valensole. These views
include distant objects and the timing of overlays. A separate close-up
of a facade, low wall and terrace used seven draw calls with either source
tree, also when switching the new finishes to brick and paving slabs or
stone and gravel. The measurements preceded a UV origin adjustment on
sidewalks and a tint adjustment for wood floors.

Two more pairs on the final code forced fresh fog shader sources with a
different `FOG_SHADER_NONCE` per version and pair. Each pair loaded Silly
first and Trans second, reversing the order of the versions in pair two.
Silly's ready times rose from 10145 to 10596 ms and from 10162 to 10355 ms.
The audit counted 55 → 58 fresh shaders. Render starts/s were 54.46 → 51.67
and 54.74 → 55.01, with one gap over 50 ms across the two new runs and
none in the reference. Trans used 33 → 34 fresh shaders and took 4593 →
4884 ms and 4816 → 4637 ms. Starts/s were 47.66 → 46.68 and 50.30 →
52.84. The longest gap reached 117 ms once. These trials test compilation
with new shader sources, not a first network visit. They show a small
startup cost on Silly and no consistent change in playback rate.

### Woods of level ground (2026-12-31)

The woods of the land cover were drawn on slopes only, and not at all for a witness who goes far: whoever left a wood of flat country
walked into a desert. Their edges now stand on level ground too, as crossed cards in the canopy's own mesh and draw (see WoodEdges),
built four milliseconds at a time with the patch. Rendlesham, Edward Cabansag, 1400 × 1100, desktop Chromium, pane in view, frames of
five seconds, one page after the other:

| Instant | Without | With |
| --- | --- | --- |
| 5 s | 98.0 fps, p95 17.2 ms | 96.0 fps, p95 17.4 ms |
| 60 s | 120.2 fps, p95 9.1 ms | 120.2 fps, p95 8.9 ms |
| 150 s | 120.2 fps, p95 9.0 ms | 120.2 fps, p95 8.8 ms |

One pair, on one machine: no difference to be seen at the display's own rate.

### Distant woods go by their nearest stand (2026-12-31)

Whether a patch's woods showed was judged on the mean distance of all its stands and on the height of the drawing. Woods at twenty
kilometres took away those at one, and AdaptiveResolution, coming down on a late machine, took the rest: in Charles Halt's view at
Rendlesham the far woods were opaque at 800 lines, faint at 600 and gone at 500. The nearest stand decides now, against the picture's
height on the display. Same page, desktop Chromium, 1274 × 716, two passes of three or four seconds each, woods drawn and left out:

| Demo | Woods | None |
| --- | --- | --- |
| Rendlesham, Halt | 120.0, 120.0 fps | 120.0, 120.3 fps |
| Cussac | 115.3, 116.7 fps | 116.7, 114.0 fps |
| Arnold | 109.7, 120.0 fps | 119.3, 120.0 fps |
| Valensole | 120.0, 120.0 fps | 120.3, 119.7 fps |

### Walking through modelled woods

A rigid tree's branches and trunk keep the same transforms relative to its root. When the observer moves, TreeGroup
translates their world matrices and the box used by the light rays from the fitted pose. A turn, a change of scale or
a replacement model fits them again. TreeInstances also reuses matching batches within a draw and skips selection for
batches hidden by the foreground pass. The same models cast shadows at the same resolution.

Compared with bafb0ca4 via scripts/perf/playback.mjs, modified locally to take screenshots after playback and to apply
Chrome's 3× CPU slowdown after the initial seek settled. Headless Chrome on an M3 Pro, 844 × 390 viewport, DPR 3,
ratio 1.5, actual buffer 1266 × 712. Two sequential six-second pairs in opposite orders. Rates are render starts/s,
gaps are in ms, and the last column counts gaps over 50 ms across both runs.

| Recording and start | Rates before → after | p95 before → after | Long gaps |
| --- | --- | --- | --- |
| Rendlesham, Cabansag 60 s | 15.6, 20.3 → 19.7, 25.4 | 98, 76 → 92, 63 | 112 → 79 |
| Rendlesham, Penniston 114 s | 16.0, 22.4 → 23.9, 29.8 | 95, 68 → 73, 51 | 114 → 49 |
| Cash-Landrum, Betty 5 s | 10.7, 12.1 → 10.1, 13.1 | 140, 116 → 144, 108 | 136 → 140 |

Terrain loaded in every run. Paused views three seconds into the samples were visually comparable. Both Rendlesham
views improved in both orders. The car scene's results varied in opposite directions. The slowdown affects the CPU
alone and cannot predict Safari's frame rate on a phone.

Readiness before throttling took 1.62–1.76 s → 1.60–1.62 s for Cabansag and 1.42–1.60 s → 1.43 s for Penniston.
In a separate unthrottled pair the two Rendlesham recordings ran at 59.7–60.0 render starts/s, with no gaps
over 50 ms in either version. Cash-Landrum changed during that separate check and is excluded from it.

## Wide fullscreen playback through a cubemap

At 956 × 440 CSS pixels with a 60° vertical field, the eye uses three cube faces. Where Three exposes
a separate multisample resolve framebuffer, resolve each visible face directly into the cube. Other
layouts keep the texture copy. Only the screen-sized resampling and additive glare use a single sample
with no depth buffer. The face geometry retains four samples. Tree batches also use the scissor of
each visible strip when selecting instances, leaving offscreen shadow casters available to the lights.

Chrome on Apple M3 Pro, scripts/perf/playback.mjs, FULLSCREEN=1, DPR=3, RATIO=2, SCENE_WIDTH=956,
SCENE_HEIGHT=440, START_MS=45000, SECONDS_PLAYED=30. Two sequential pairs on observer-rendlesham-burroughs
against 3ce6fbf4, reversing order. Values are before → after, with terrain loaded and a 1912 × 880 buffer.

| Run | Ready ms | First playback draw ms from load | Render starts/s | p95 / p99 ms | Maximum ms | Gaps >25 / >50 ms |
| --- | --- | --- | --- | --- | --- | --- |
| New first | 1148 → 1201 | 2057 → 2363 | 59.14 → 60.01 | 22.9 / 35.1 → 19.5 / 20.3 | 61.2 → 24.1 | 60 / 4 → 0 / 0 |
| Old first | 1489 → 1449 | 2785 → 2431 | 58.58 → 59.98 | 21.0 / 35.8 → 20.0 / 21.1 | 81.9 → 31.6 | 61 / 2 → 3 / 0 |

Paused frames at 47.5, 60 and 72.5 seconds were visually comparable (normalized RGB RMSE below 0.001).
At a forced RATIO=3 for ten seconds, render starts/s rose from 33.1 to 37.8 and gaps above 50 ms
fell from 42 to 35. That higher load still exceeded the frame budget. Desktop results cannot predict phone timing.

An iPhone 17 Pro Max simulator (iOS 27.3, WKWebView in landscape, fixed ratio 1.5, 1434 × 660)
also played the same 30 seconds with terrain. One sequential pair measured 30.5 → 33.3 render starts/s,
p95 67 → 56 ms, maximum 161 → 91 ms and 107 → 83 gaps over 50 ms. Both builds still slowed in the
last ten seconds. Both also reported an unsupported framebuffer while preparing the atmospheric tables
before playback. The simulator used the direct resolve path, with no further GL errors observed during playback.

Two opposite-order desktop pairs on Cabansag (60–69 s, same 1912 × 880 buffer) gave 56.3 / 57.1 →
58.3 / 59.5 starts/s and p95 of 29.7 / 29.6 → 23.7 / 20.7 ms. Gaps over 50 ms varied (1 / 5 → 2 / 3).
Readiness was 1570 / 1185 → 1565 / 1386 ms, first playback draw 2860 / 2122 → 2533 / 2422 ms.
