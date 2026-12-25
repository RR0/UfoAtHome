# Atmosphere research archive and retained implementation

The automatic atmosphere objective is paused. This cleanup does not restart it.
No experiments, rendering trials, benchmarks or test suites were run for this
cleanup. Static checks do not constitute a new image-quality or performance result.

## Retained in the ordinary renderer

- Unified cloud transmission for cloud rendering, lighting and celestial discs.
- Directional and finite-path spectral aerial perspective (`AerialFog`,
  `AerialVolume`, `AtmosphereTables` and `ScatteredSky`).
- Stable endpoint exponential mean density (`AerialIntegration`). The experimental
  optical-depth recurrence was separate and has been removed.
- Direct cloud shadows on terrain and scenery (`CloudShadows`); this is distinct
  from integrating a changing shadow all along an atmospheric view ray.
- Reversed Float32 sampled depth, including cloud, reflection and lens adaptations.
- The integrated startup, road/railway preparation, audio, photometry, vegetation,
  terrain-normal, shadow-caster and point-occlusion optimizations.
- Deferred native atmospheric atlas recombination when its direct contribution is
  exactly unused, including saved pending coefficients and first-use restoration.

Their measurements and limitations remain in [performance.md](../performance.md).
The ordinary playback/profiling tools and the checks for integrated cloud
transmission, cloud shadows, aerial perspective, stable density, reversed depth,
road preparation and deferred atlas restoration remain in `scripts/perf/`.

Representative recorded comparisons (different experiments; **not additive**):

| Retained change | Recorded result |
| --- | --- |
| Finite-path atmosphere | Atmospheric-contribution relative L2 error 29–363% → 0.22–1.15% against the model's numerical reference; Silly submission rate 57.39 → 57.38/s |
| Stable mean density | Maximum transmission error 0.016966 → 2.062e-7 |
| Reversed Float32 depth | At 3.2 km, depth error 1.5217 m → 0.0002441 m |
| Halo calculation scheduling | 660 → 606 ms for 900,000 rays, identical texels |
| Audio preparation | First playback tick 28.8 → 0.9 ms; click to first moving frame 53.9 → 18.3 ms |
| Photometric copy scheduling | Median completion latency 37.9 → 17.7 ms |
| Prepared vegetation mask | Refresh 10.7 → 0.9 ms, with preparation work moved earlier |
| Terrain normals | Preparation 16.9 → 4.5 ms, identical Float32 results |
| Tree shadow selection | 8.41 → 2.79 million tree indices per picture in the recorded sample |
| Road preparation | Targeted 77–82 ms first-road gaps absent in the compared candidates |
| Deferred native atlas | Maffliers: 7 → 1 recombinations per 15 s; about 0.19 ms saved per affected request, no established whole-frame FPS gain |

These are historical local comparisons, not new measurements or a guarantee of
constant 60 FPS. Some older paused pages showed a poster over the canvas: those
screenshots do not validate visible 3D quality, and covered-page timings do not
establish visible playback FPS. GPU-target numerical comparisons are separate.
The later explicit visible-scene controls and their limits are retained in
`aerial-visible-verification.json` and the performance log. Browser-version gains
must not be attributed to engine changes.

## Retired experiments

Removed from the current source, test and executable tool directories:

- Spatial/direct–diffuse atmospheric cloud-shadow correction trials, camera
  froxels, compact/adaptive fields and native direct-source companion atlases.
- Temporal accumulation, reprojection, depth-history encoding and history rejection.
- Bounded/adaptive quadrature, cloud/source/kernel/path certificates, shared
  scattering references and optional GPU view-cache/composition adapters.
- Diagnostic source-basis, darkness, uniform-transmission and camera-ownership APIs.
- Their dedicated tests, launchers, preview page and playback trial switches.

Their presence in old commits never implied activation in the ordinary renderer.
The last source-normalization trial was rejected: four far rays still exceeded
the error budget and paired GPU cost increased by about 4.19 ms. Its patch and
results remain in `aerial-source-normalization-rejected.json`.

All 42 existing files in this directory (results, summaries and rejected patches)
are preserved byte for byte. The chronological performance log is retained, with
only an archive notice added. The exact retired code, including its tests and
harnesses, is available in the immutable pre-cleanup revision:

[552cf181e4c5b5c5739675a01afbf9df3e9dd696](https://github.com/RR0/UfoAtHome/tree/552cf181e4c5b5c5739675a01afbf9df3e9dd696).

[retired-atmosphere-code.json](retired-atmosphere-code.json) inventories each
removed path with its Git blob ID, lists partially cleaned files, and records the
SHA-256 hashes of all preserved result files. To inspect an archived file, use
`git show 552cf181e4c5b5c5739675a01afbf9df3e9dd696:<path>` or open that path in the
linked revision. Historical commands should be interpreted with that full source
revision and their recorded environment, not with today's cleaned tree.
