## Performance

For every change, check for significant performance regressions before considering it complete.
For rendering and playback, compare before and after on the same recordings, viewport, pixel
ratio and GPU. Run one measurement at a time, away from builds and tests. Include startup,
frame intervals and long stalls, and check that image quality and loaded terrain are comparable.
Repeat noisy measurements and investigate regressions. Report limits of the checks.
See README.md and docs/performance.md for the project's measurement tools.

## General solutions

Implement fixes and optimizations in terms of shared behavior and input data. Never special-case
a recording, location, identifier or timestamp to fix a rendering or playback issue. Use individual
recordings as regression tests and check another relevant scenario when available.

Aim for 60 FPS without reducing image quality. Lower resolutions or disabled effects are diagnostic
experiments only. Compare performance gains at equal resolution, scene content and visual quality.
