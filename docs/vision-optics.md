# Peripheral vision and lens sharpness

A witness who turns to look at an object may resolve more of its shape. In a photograph the relevant
distance is from the optical axis. Moving the viewer’s eyes over the photograph leaves the recorded
image unchanged. UfoAtHome uses different reference directions for these two effects.

| View | Eye, binoculars or telescope | Camera with a lens profile |
| --- | --- | --- |
| Playback, including in the editor | Witness’s gaze | Lens profile |
| Ordinary pause in the player | Witness’s gaze | Lens profile |
| Inspection or editor stopped or paused | Objective view, peripheral filter off | Lens profile |

The [view switch](../src/component/SceneElement.ts) also keeps the witness view during video export.
The simulation uses the gaze in the reconstruction. It does not track the reader’s eyes.

## Projection and apparent size

The default naked-eye projection balances a level horizon with local angular scale. It is a display
choice. A pixel distance alone cannot establish the angular separation in the account. To measure it,
recover the two unit sightlines with [PictureMapping.direction](../src/render3d/PictureMapping.ts)
and take the arccosine of their clamped dot product. The inverse, `ndc`, places a direction on screen.
The shader, pointer picking and [point sources](../src/render3d/PointSources.ts) use the same geometry.

### Mapping a pixel to a direction

Let `x, y` be screen coordinates from −1 to 1, positive right and up, `a` the width divided by
the height, `h` half the vertical field in radians and `p` the effective upward tilt. The horizon
weight `w` starts at 1 and fades smoothly to zero over 30° once the absolute pitch reaches
the smaller of the vertical half-field and 50°. For example, the 65° field in Lubbock starts
this transition at 32.5°. The effective tilt equals the pitch times `w min(1, 2f)`, where `f`
is the field weight below.

Start with `X = a h x`, `Y = h y`. As the horizon leaves the picture, apply a radial adjustment
to these two coordinates together. For `b = √(1 − w) / 2` and radius `r = √(X² + Y²)`, multiply
both coordinates by `atan(r tan(b h) / h) / (b r)` when `b` and `r` are nonzero. This leaves the
central vertical half-field unchanged. At `w = 0` the projection is stereographic. It preserves
local angles, so a small disc stays round even in a corner. The scale varies with distance
from the centre, and the corners cover less sky than with an equidistant lens.

The field weight `f` and the elevation weight `g` compress the adjusted angles before mapping them to a sphere.
With a nonzero combined weight `k = f g`, compute

    u = f X
    latitude = k (Y + p) / (1 + 0.19 g u⁴)
    longitude = g u / (0.4 + 0.6 cos(latitude))

Convert these angles to a unit vector, expand its angular distance from the forward horizon
direction by a factor of 1/k, then rotate back into camera coordinates. Expanding around the
horizon before applying the tilt keeps latitude zero on the row `y = −p/h`. A 100° vertical field
at a 50° upward tilt on a 16∶9 display puts that row at the lower edge. The skyline can still
follow hills and rooftops. The coefficients are rendering choices that limit stretching away
from the centre. The mapping does not preserve all shapes or distances.

[PictureMapping.eyeParameters](../src/render3d/PictureMapping.ts) uses the larger of the diagonal
half-field and vertical field in degrees. The field weight falls smoothly from 1 at 70° to 0 at
136°. The elevation weight is `w` times a smooth fall from 1 at 15° of absolute pitch to 0 at
80°. This limits horizontal stretching near the top of the picture as the observer looks up.
The same rule applies at the bottom when looking down. At zero combined weight the direction
is radial, at angle `√(X² + Y²)` from the camera axis.

### Source images and display modes

[SceneRenderer](../src/render3d/SceneRenderer.ts) uses a rectilinear view for narrow naked-eye
fields up to 20°. For wider views, [EquidistantProjectionPass](../src/render3d/EquidistantProjectionPass.ts)
samples a widened perspective image while the farthest corner stays within 80° of the axis and
the centre retains at least half a source pixel per output pixel. Otherwise it samples the visible
regions of a cube. Both paths use the same output mapping. The cube changes how the scene is
rendered internally, so a zoom can cross this threshold without switching the projection.

Real-scale display uses the specified viewing angle with a rectilinear mapping on flat screens
and a cylindrical mapping on curved screens. Camera recordings keep their instrument projection.
The [projection tests](../test/render3d/EquidistantProjectionPass.test.ts) check the horizon,
off-axis size, direction round trips and cube seams.

## What does 48° from fixation mean?

The minimum angle of resolution (MAR) describes the size of a detail that can be resolved.
For the standard 20/20 letter, a stroke spans [one minute of arc](https://www.ncbi.nlm.nih.gov/books/NBK11509/).
The [linear scaling model](https://pmc.ncbi.nlm.nih.gov/articles/PMC2077907/) uses a parameter E₂,
the eccentricity at which that angle doubles. [Latham and Whitaker (1996)](https://pubmed.ncbi.nlm.nih.gov/8729566/)
found E₂ values of 1° to 2° for resolution in their task. Interference from nearby elements followed
a different scale.

UfoAtHome chooses the upper end of that interval, E₂ = 2°. It extrapolates the following relation
to the apparent angular separation E between the direction of a scene point and the witness’s gaze.

    MAR(E) = 1′ × (1 + E / 2°)
    MAR(48°) = 1′ × (1 + 48 / 2) = 25′

In a level, 1,080-pixel-high naked-eye view spanning 60° vertically, the scale along the central vertical is
18 pixels per degree. One resolution element at 48° then spans 25/60 × 18 = **7.5 pixels**.
This length describes the model’s detail scale. Using it as a blur radius would overstate the effect.
The estimate cannot establish what a particular person recognised at 48°. The model omits crowding,
differences between visual meridians and uncertainty about where the witness looked.

[PeripheralVisionPass](../src/render3d/PeripheralVisionPass.ts) uses the local angular size of a pixel
on each axis. A visual aid scales both the angle and the pixel size by its magnification. For a resolution
element of c pixels, the 16 samples approximate a Gaussian with σ ≈ 0.38 × √max(c² − 1, 0), about
2.8 pixels in this example. The subtraction accounts for the pixel footprint. The effect fades in from
1° to 4° and skips detail already smaller than a pixel. These are rendering choices.

[Anderson, Mullen and Hess (1991)](https://pmc.ncbi.nlm.nih.gov/articles/PMC1179877/) found that
chromatic acuity fell faster with eccentricity than luminance acuity. The shader gives the outer samples
more weight for colour, 65% versus 50% for luminance. Those weights are estimates.

### Detecting a light

A person may detect a faint star without resolving its shape. [Curcio et al. (1990)](https://pubmed.ncbi.nlm.nih.gov/2324310/)
report a mean horizontal diameter of about 1.25° for the rod-free zone. In an
[experiment with simulated stars](https://pmc.ncbi.nlm.nih.gov/articles/PMC8389526/), detection peaked
around 8° from fixation. [PointSources](../src/render3d/PointSources.ts) attenuates only the contribution
from rods for faint points near fixation. It restores that contribution gradually from 0.625° to 3°.
The 3° transition is a smoothing choice. The renderer does not reproduce the full detection curve.

## What changes at the corner of a camera frame?

A lens’s modulation transfer function (MTF) describes the contrast it transmits at a given spatial
frequency. [Canon’s guide to MTF charts](https://www.usa.canon.com/learning/training-articles/training-articles-list/reading-and-understanding-lens-mtf-charts)
explains how to read contrast against distance from the optical axis for different orientations and zoom
settings. Canon’s current charts show the lens wide open. They cannot establish how much a particular
lens improves when stopped down.

The [instrument catalogue](../src/engine/instrument/Instrument.ts) assigns an **estimated** extra spread
to an in-focus point at the corner, relative to the centre, at maximum aperture. Every value below is
a modelling assumption. None was fitted to a measured MTF curve. A camera body with no known lens
profile receives no extra spread.

| Instrument ID | Corner σ in µm on film or sensor |
| --- | ---: |
| `roamer-1-120` | 58 |
| `kodak-35` | 14 |
| `instamatic-126` | 32 |
| `slr-35mm-50` | 9 |
| `cine-35mm-broadcast` | 10 / 7 / 11 |
| `slr-35mm-zoom` | 14 / 10 / 16 |
| `phone-landscape`, `phone-portrait` | 1.4 |
| `dashcam` | 3.3 |
| `cctv` | 4.2 |

[LensSharpness](../src/render3d/LensSharpness.ts) linearly interpolates triples at the shortest,
midpoint and longest focal lengths. Let S(f) be the resulting value in µm, N the f-number and N₀
the widest aperture’s f-number. The frame measures w × h mm and the rendered image is H pixels high.
Frame coordinates x and y run from −1 to +1, with zero at the centre.

    r² = ((w x)² + (h y)²) / (w² + h²)
    k = min(1, maximum optical focal length / requested focal length)
    σ in pixels = S(f) × (0.25 + 0.75 × min(1, N₀/N)) × H/(1000 h) × k × r²

The quadratic radial falloff, aperture factor and digital crop correction k are approximations.
At half the distance from the centre to a corner, the extra spread is one quarter of its corner value.
This circular filter averages over orientation and omits colour fringing.

### Examples at 1,080 pixels high without digital zoom

- The [Science Museum Group’s Instamatic 100](https://collection.sciencemuseumgroup.org.uk/objects/co8207734/kodak-instamatic-100-camera)
  has a fixed-focus 43 mm f/11 meniscus lens and a listed 26 × 26 mm frame. The generic
  `instamatic-126` profile uses the same focal length and aperture, assumes a 28 × 28 mm frame
  and assigns 32 µm. Its corner σ is 32 × 1080 / 28000 ≈ **1.23 pixels**.
- The `slr-35mm-50` profile uses a 24 mm frame height and an f/2 lens at f/8.
  Its corner σ is 9 × (0.25 + 0.75 × 2/8) × 1080 / 24000 ≈ **0.18 pixels**.

These values describe only the extra spread. Focus distance, film and sensor resolution have separate
effects. The [depth-of-field pass](../src/render3d/DepthOfFieldPass.ts) combines an existing defocus
radius R with the spread as √(R² + 4σ²), capped at 24 pixels. In focus, the filter uses four or eight
bilinear samples and skips σ ≤ 0.05 pixels. The [projection pass](../src/render3d/EquidistantProjectionPass.ts)
also handles wide-angle cameras. Neither path adds a full-screen pass for lens sharpness.

## Reproducing the checks

Run the [peripheral vision](../test/render3d/PeripheralVisionPass.test.ts) and
[lens profile](../test/render3d/LensSharpness.test.ts) tests with Vitest. With the
[Playwright setup](performance.md), run `node --import tsx scripts/perf/peripheral-quality.mjs`.
The [contrast check](../scripts/perf/peripheral-quality.mjs) compares sinusoidal patterns at fixation
and at 48° before tone mapping. These checks test the renderer. Validation for an individual witness or
a particular lens would require independent measurements.
