# Native sky: explicit radiance components

Local isolated study, 2026-12-25. Base `969632a2`; no autonomous god-ray code, deployment or automatic objective. The production/default sky still displays its original accumulated total. This change exposes an optional physical decomposition for later work; it does not add volumetric cloud shadows or claim 60 FPS.

## Contract

`AtmosphereTables.skyViewComponents(source)` returns genuinely drawn, cached textures for total, single Rayleigh scattering, single aerosol scattering, atmospheric multiple scattering and the direct Lambertian ground boundary. Sources Sun, Moon and transient flare are independent. Every texture retains **XYZ plus scotopic fourth channel**, before adaptation/exposure; the transport bases are per native solar-spectrum strength. Ground reflection is not labeled atmospheric multiple scattering. The total keeps its original operation order; it is not reconstructed from separately rounded outputs.

`ScatteredSky.radianceComponents` additionally snapshots actual drawn source scales/azimuths, horizon dip, independent airglow/artificial/eclipse contributions including the umbra-active guard, and adaptation metadata. Recompose linear four-channel light **before** relativeOf/exposure/clamps. `sun.scale` is the existing effectiveSunScale, including the native sky floor, not local physical cloud transmission. Source discs are separate from single-scattered source light. No coefficient, shadow model or floor was changed.

The default allocates/draws no additional targets. Opt-in uses five RGBA32F MRT attachments in one native sky-view march, requiring both MAX_DRAW_BUFFERS and MAX_COLOR_ATTACHMENTS >=5. Four-capability hardware rejects the optional request and retains its default sky; this fallback is unit-tested, not tested on physical four-MRT hardware. Enabling twice is idempotent. Availability follows actual rendered revisions, medium invalidation and first visible flare; no getter draw/readback. Photometry reads only the original first attachment. No additional readback is introduced into production.

Extra allocation is 1,327,104 bytes/source (four192×108 RGBA32F textures), 2,654,208 bytes for Sun+Moon, 3,981,312 including flare. Optional compilation/initial activation has an explicit cost, below. Hardware context loss was not forced; native invalidation and unavailable-before-redraw were tested.

## Protocol and evidence

Scripts are in `scripts/perf/native-sky-separation/`. Baseline classes/shaders are frozen from969632a2. Run isolated Vite with its local config, then run.mjs/startup.mjs/playback.mjs/controls-run.mjs; output locations are their environment-configured paths. `analyze.py` reproduces the offline summary: `python3 scripts/perf/native-sky-separation/analyze.py docs/experiments/native-sky-direct-diffuse`.

The three unchanged catalogue cases are Silly-le-Long79s, Maffliers8s, laser-meudon45s. All screenshots show actual3D, poster hidden, reference photo/video off,1500×844 buffer, ratio1.5, native terrain/decor/effects. Controls record target.samples=4 and texture type1016 (HalfFloat HDR). Screenshots are2000×1600 desktop captures of that canvas, not an upscaled GPU measurement. No concurrent GPU load was used.

`final/` contains12 alternating pairs per scene for default and optional mode, and8 paired native sky-view source/altitude redraws plus complete frame. Steady-state baseline compares frozen shaders in the same live renderer, not the complete former JavaScript implementation. `startup/` and `playback/` additionally route the native classes to frozen old classes and exercise actual host playback. Timers measure complete submitted render work, not presented frames. No constant60FPS inference is made.

Fixed weights are1/3 per scene. `statistics.json` retains all paired deltas, mean/median/SD/p95/max and exploratory percentile95% CIs from10,000 within-case paired resamples, seed6177. Autocorrelation, shared driver/cache state and this single GPU limit inference; the CI does not generalize to the catalogue or other hardware.

## Default and optional precision

Before the later analytic zenith guard, all three default comparisons are **bit-exact in5,064,000 HDR components**, no nonfinite values, and screenshots byte-identical. Restoring from optional mode is also HDR exact. Default targets remain one attachment/source; components unavailable until enabled.

Optional5MRT changes the compiler's rounding slightly even for its original total: Silly55 HDR components differ, at most **two Float16 increments**, max absolute6.103515625e-5/max relative0.00105485; Maff13, one increment,0.001953125/0.00095057; laser47, two increments,0.00048828125/0.0012285. These are HDR quantization-boundary relative errors, not a physical coefficient approximation. Optional screenshots are byte-identical for Silly/Maffliers; laser changes three displayed pixels by at most one RGB8 level (`display-laser.json`). No visual quality gain is claimed from this refactor. The final analytic zenith guard was validated separately with a punctual GPU control, not a repeated full-image/performance campaign; it changes only the exactly vertical undefined-azimuth case.

All recorded native component fields are finite. Raw Float32 fields in `controls/` permit independent inspection; components recomposed against native total have maximum normalized discrepancies of order5e-7. Native Sun/Moon spectra and the separate nonzero ground term remain represented. Maffliers' zero lunar field is the actual source state, not an artificial placeholder.

GPU linearity/recomposition controls use isolated sources and independent-other terms, first appearance/disappearance of a diagnostic flare, and native epoch invalidation/restoration. Silly/Maffliers max relative linearity about1.01e-7/7.78e-8, recomposition1.91e-7/1.44e-7. **The initial laser exact-zenith direction [0,1,0] produced nonfinite results in both original-total and recomposed diagnostic shaders, including other-only.** JSON nulls preserve those NaNs. That control still used the frozen baseline finishing shader. Its townsFactor evaluates atan(0,0), although all azimuth columns have exactly the same analytic zenith limit1. A local guard `dir.y >= 1.0 → 1.0` corrects this defined limit without changing other directions. The final candidate-only punctual GPU rerun (`zenith-fixed/`) passes all four directions with finite outputs: maximum linearity relative1.18e-7, recomposition1.36e-7, WebGL0. Old failing data remain untouched. This is a local mathematical correction, not a new scattering approximation. Hardware context loss and exhaustive all-direction validation remain outside this campaign.

## Cost (ms, GPU unless specified)

|comparison|Silly mean before→after|Maffliers|laser|equal-case delta [exploratory95% CI]|
|---|---:|---:|---:|---:|
|default frozen baseline→candidate|12.928→12.383|16.540→16.431|7.398→7.310|−0.247 [−1.257,+0.865]|
|default→optional5MRT, complete frame|12.649→13.219|18.420→17.877|7.427→7.333|−0.023 [−2.316,+2.249]|
|sky-view update + frame, default→optional|19.542→18.769|16.576→17.125|12.111→12.864|+0.176 [−1.726,+2.005]|

These noisy intervals support neither a measured speedup nor a precise zero-cost guarantee. Default CPU paired mean delta−0.161ms CI[−0.506,+0.158]; optional CPU+0.058ms CI[−0.100,+0.222]. Detailed per-case tails and raw data are in statistics.json.

First optional activation CPU/GPU/wall: Silly128.6/11.710/218.1ms; Maffliers10.7/16.780/31.2ms; laser9.9/7.847/20.6ms. Shader compilation/cache order matters: this is not site total startup. Fresh-context startup has only two pairs per scene, warm local assets/Vite and unspecified driver cache; candidate/baseline times are preserved, not promoted as a proven startup gain.

Actual1.5s playback bursts in `playback/` complete all three cases/modes: GPU mean baseline/default/optional Silly19.489/17.690/15.713; Maffliers28.991/28.402/32.031; laser11.181/11.951/11.390. These are descriptive single bursts with different time evolution, not paired stationary estimates or presentedFPS. A second reversed-order campaign completed11 bursts then **sceneSettled120s timeout on Maffliers pair1 baseline**. It is partial and not combined as balanced evidence. A subsequent fresh baseline retry found the timer extension unavailable; one final bounded baseline state found timer available, context not lost, disjointfalse and WebGL0. Cause is unproven; logs/failures are preserved, no0ms substitution. Prolonged playback stability therefore remains incompletely validated.

Laser emits an existing BoundingSphere NaN geometry warning with stack on baseline and candidate startup (all four startup contexts); see startup/results.json and final laser-errors. It was not suppressed globally or fixed outside this task. Real captured laser3D is visible. This warning is distinct from the diagnostic exact-zenith nonfinite result.

## Checks and recommendation

162 tests/23 files passed before the analytic zenith guard, including atmosphere, MRT capability/lifecycle, ScatteredSky source metadata and PhotometryRead first-attachment behavior. After that final local guard, 11 relevant tests and the embed build including tsc passed again. The build log retains the ordinary chunk-size warning. No dependency changes.

The default refactor is image-preserving in the three measured scenarios, with no established steady-state performance regression. The optional decomposition is genuinely available and physically labeled, but has extra memory/activation cost, minor rounding and incomplete prolonged playback validation. It remains **opt-in and inactive in production**. No volumetric correction is integrated and no global no-regression/60FPS promise is justified. This is a limited additive API/refactor; publishing its source does not activate the optional outputs or add god rays. The subsession performed no push or deployment. All measurement browsers and the isolated measurement server were closed.
