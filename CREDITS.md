# Credits

Third-party assets bundled with UFO@home, beyond what each one's own license requires no
attribution for.

## Audio (`src/assets/audio/`)

- **rain.ogg** — "Rain (loopable)" by Ylmir, [CC0](https://creativecommons.org/publicdomain/zero/1.0/)
  (Creative Commons Zero — public domain). Source: <https://opengameart.org/content/rain-loopable>.
  No attribution required; credited here anyway.
- **wind.ogg** — "Wind whoosh loop" by SketchMan3,
  [CC0](https://creativecommons.org/publicdomain/zero/1.0/). Source:
  <https://opengameart.org/content/wind-whoosh-loop>. No attribution required; credited here anyway.
- **thunder.wav** — "Thunder" (thunderclap) by Jerimee,
  [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) — **attribution required**. Source:
  <https://opengameart.org/content/thunder>.

## Libraries bundled with the player

- **[mediabunny](https://mediabunny.dev)** by Vanilagy, [MPL 2.0](https://www.mozilla.org/MPL/2.0/):
  packs the film of an observation made by the player's video button into an MP4 file
  (`src/component/VideoExport.ts`). Loaded only when a film is asked for. Used unmodified; its source
  is that of the npm package `mediabunny`, at the version `package.json` names.
- **[ExifReader](https://github.com/mattiasw/ExifReader)** by Mattias Wallander, [MPL 2.0](https://www.mozilla.org/MPL/2.0/):
  reads the EXIF, XMP, IPTC, ICC and PNG text of a picture, for what its file says of itself
  (`src/component/media/MediaMetadataReader.ts`). Loaded only when a picture's metadata is shown. Used
  unmodified; its source is that of the npm package `exifreader`, at the version `package.json` names.

## Lunar relief (`src/assets/lunar-relief.bin.gz`)

- Heights of the Moon's surface on a 16-samples-a-degree grid (1.9 km), kept only within the band that
  the limb can fall in: the LOLA shape map LDEM_16 (Smith, Zuber, Neumann et al.; Lunar Reconnaissance
  Orbiter / NASA, PDS product `LRO-L-LOLA-4-GDR-V1.0`), public domain. Source:
  <https://imbrium.mit.edu/DATA/LOLA_GDR/CYLINDRICAL/IMG/>. It draws the Moon's ragged edge, which is
  Baily's beads, in an eclipse (`scripts/build-lunar-limb.ts`).

## Geomagnetic data (`public/kp/`, `src/engine/astronomy/igrfCoefficients.ts`)

- **Geomagnetic activity** — the planetary index Kp every three hours since 1932 and Hp60 every hour
  since 1985, GFZ German Research Centre for Geosciences: Matzka, J. et al. (2021), "The geomagnetic Kp
  index and derived indices of geomagnetic activity", *Space Weather* 19, doi:10.1029/2020SW002641
  (data doi:10.5880/Kp.0001); Yamazaki, Y. et al. (2022), "Geomagnetic activity index Hpo",
  *Geophysical Research Letters* 49 (data doi:10.5880/Hpo.0003). CC BY 4.0. Source:
  <https://kp.gfz.de/> (`scripts/build-kp-archive.ts`). The aurora a scene draws when its recording
  states none is computed from it, and credited in the player when it is.
- **The Earth's main field** — IAGA, International Geomagnetic Reference Field, 14th generation (Alken,
  P. et al. 2025), free to use with credit. Source: <https://www.ngdc.noaa.gov/IAGA/vmod/igrf.html>
  (`scripts/build-igrf.ts`). It gives a place's apex latitude, which places it against the aurora's oval.

## Published models, computed rather than bundled

The Milky Way and the zodiacal light are not images and no data is shipped for either: both are
integrated along the line of sight at runtime (`src/engine/astronomy/MilkyWay.ts`,
`ZodiacalLight.ts`), from models and measurements published in the literature. Nothing here carries
a licence — a physical model is not a copyrightable dataset — but the numbers are somebody's work
and are worth naming, so that anyone can check what this project made of them.

- **Interplanetary dust scattering** — Hong, S. S. (1985), "A new equation for the volume scattering
  function of interplanetary dust", *Astronomy & Astrophysics* 146, 67. Three Henyey-Greenstein
  lobes; the narrow backward one is the gegenschein.
- **Zodiacal light brightness and cloud shape** — Leinert, C. et al. (1998), "The 1997 reference of
  diffuse night sky brightness", *A&AS* 127, 1. The fan cloud, and the two measured surface
  brightnesses (200 S10 at right angles to the Sun in the ecliptic; 77 S10 at the ecliptic pole) —
  the first scales the model, the second is a check it was never shown.
- **Moonlit sky brightness** — Krisciunas, K. & Schaefer, B. E. (1991), "A model of the brightness of
  moonlight", *PASP* 103, 1033. Used for the Moon and, with its zenith value pinned to the twilight
  measurements, for the Sun's own twilight glow.
- **Twilight sky brightness** — the run of zenith sky brightness against solar depression is the
  V-band fit of Patat, F., Ugolnikov, O. S. & Postylyakov, O. V. (2006), "UBVRI twilight sky
  brightness at ESO-Paranal", *A&A* 455, 385 (table 1). It is also what the scattered sky is checked
  against, never fitted to.

### The scattered sky

The daytime and twilight sky is traced through a spherical atmosphere
(`src/engine/atmosphere/SkyScattering.ts`, and its GPU twin `src/render3d/AtmosphereTables.ts`),
and checked against a Monte Carlo trace of the same medium
(`test/engine/atmosphere/SkyMonteCarlo.ts`, `npm run build:sky-reference`).

- **Method** — Hillaire, S. (2020), "A Scalable and Production Ready Sky and Atmosphere Rendering
  Technique", *Computer Graphics Forum* 39(4); after Bruneton, E. & Neyret, F. (2008), "Precomputed
  Atmospheric Scattering", *Computer Graphics Forum* 27(4).
- **Rayleigh scattering by air** — Bodhaine, B. A. et al. (1999), "On Rayleigh optical depth
  calculations", *J. Atmos. Oceanic Technol.* 16, 1854.
- **Aerosol phase function** — Cornette, W. M. & Shanks, J. G. (1992), *Applied Optics* 31, 3152.
- **Ozone absorption** — twenty-nanometre averages at 223 K of the Serdyuchenko-Gorshelev
  cross-sections: Gorshelev, V. et al. (2014), *Atmos. Meas. Tech.* 7, 609, and Serdyuchenko, A. et
  al. (2014), *Atmos. Meas. Tech.* 7, 625, data from IUP Bremen (Zenodo, doi:10.5281/zenodo.5793206).
  Why it makes a twilight zenith blue: Hulburt, E. O. (1953), *JOSA* 43, 113.
- **Solar spectrum** — twenty-nanometre averages of ASTM E 490-00a (reapproved 2006), table 3.
- **Humid haze** — hygroscopic growth after Kasten, F. (1969), *Tellus* 21, 631, and Hänel, G.
  (1976), *Advances in Geophysics* 19, 73; relative humidity by the Magnus form of Alduchov, O. A. &
  Eskridge, R. E. (1996), *J. Appl. Meteor.* 35, 601.
- **Seeing in the dark** — the Purkinje blend of Krawczyk, G., Myszkowski, K. & Seidel, H.-P. (2005),
  and the night blue of Thompson, W. B., Shirley, P. & Ferwerda, J. A. (2002), both conventions for
  showing scotopic vision on a screen rather than measurements.
- **Colour** — the CIE 1931 colour-matching functions (multi-lobe fit) and the CIE 1951 scotopic
  luminous efficiency (Gaussian fit).
- **Galactic frame** — the IAU definition of the north galactic pole and the galactic centre.
- **Galaxy structure** — the scale lengths and heights of the thin disc, the bulge and the dust
  layer are the standard star-count values; the one amplitude that is fitted is fitted to the
  observed centre-to-anticentre brightness ratio, and says so where it is written.
