/**
 * What a thermal camera records: not the light things send back, but the light they give off, at the temperature they are at.
 *
 * Everything above absolute zero glows, and at the temperatures of the world around us (from about −50 to +50 °C) that glow peaks near
 * ten micrometres, far beyond what an eye or an ordinary sensor sees. A thermal camera looks through one of the two windows the air leaves
 * open there: the mid-wave one (3 to 5 µm, the cooled sensors of military turrets) or the long-wave one (8 to 12 µm, the uncooled ones of a
 * handheld camera or the Galileo Project's sky cameras). What it then shows is a temperature scene: the sea at its own temperature, a
 * bird's plumage at nearly that of the air it flies in, the sky as cold as the air above is thin.
 *
 * Night and day make no difference to it, which is why most military videos of unidentified things are thermal ones, and why the
 * Department of War's PURSUE releases are so hard to compare with anything an eye saw: a cold point on a warm sea is bright on a "black
 * hot" display, where colder is lighter.
 *
 * The radiance is taken at the band's middle wavelength, a monochromatic approximation: within a window the radiance of a body follows
 * its temperature closely enough for the contrasts a display shows (a degree or so), and the display's gain is set from the frame anyway.
 */
export type ThermalBand = "mwir" | "lwir"

/** Which way the display maps temperature to grey: "white-hot" shows warmer lighter, "black-hot" shows colder lighter. */
export type ThermalPolarity = "white-hot" | "black-hot"

/**
 * How a thermal display spreads the temperatures of its frame over its greys — what its operator sets, as a photographer sets a shutter.
 *
 * - "auto": a straight line through the frame's mean, three spreads to either end, followed as the frame changes. Simple and faithful
 *   to temperature differences, but a frame with a cold sky over a warm ground spends its greys on that one step: what lies within the
 *   ground is crushed into one grey.
 * - "equalized": the histogram of the frame, flattened, its peaks clipped at a plateau first ("plateau equalization", the default of
 *   most thermal cores): each temperature gets greys in proportion to how much of the frame is near it, so the few kelvins between a
 *   roof and a road show as well as the sky's step, at the price of greys no longer proportional to kelvins.
 * - "manual": a level and a span the operator sets, kelvins, which nothing in the frame changes: what a measurement is made with.
 */
export type ThermalGainMode = "auto" | "equalized" | "manual"

export const THERMAL_GAIN_MODES: readonly ThermalGainMode[] = ["auto", "equalized", "manual"]

/** How a recording's thermal display was set (see Sighting.thermalDisplay): each absent value is the device's own (ThermalMedium). */
export interface ThermalDisplay {
  gain?: ThermalGainMode
  /** The temperature shown mid-grey, °C, in "manual". */
  levelC?: number
  /** The temperatures from black to white, kelvins, in "manual". */
  spanK?: number
  polarity?: ThermalPolarity
}

/** How a thermal device records (see RecordingMedium.thermal). */
export interface ThermalMedium {
  band: ThermalBand
  /** How the display was set. A turret's operator switches it at will; a recording states which, when it can be told. */
  polarity: ThermalPolarity
  /** How it spreads its temperatures over its greys until its operator says otherwise (see ThermalGainMode). */
  gain: ThermalGainMode
  /**
   * The blur of the sensor and its optics, as the full width at half maximum of a point's image, in pixels of a picture `widthPx` wide.
   * What makes a bird six kilometres off a round spot four pixels wide whatever its shape.
   */
  blurFwhmPx: number
  /** The width of the picture `blurFwhmPx` is counted in, pixels. */
  widthPx: number
  /**
   * The noise of the sensor, kelvins: its noise-equivalent temperature difference, the smallest step it tells from its own grain. A cooled
   * mid-wave sensor reaches 20 to 30 mK, an uncooled long-wave one 50 mK.
   */
  netdK: number
}

/**
 * How a surface's own temperature departs from the air's: what it takes in of the Sun, what it loses to a clear sky, and the heat it holds.
 *
 * A thin surface (a leaf, a sheet roof) follows the Sun at once and cools under a clear night sky below the air, by a few kelvins on a
 * calm night: that is how frost forms on a roof at 3 °C. A massive one (a road, a wall, the ground) answers slowly: it takes in the day
 * and gives it back at night, warmer than the air then. Quasi-steady, from the balance of the moment (see Thermal.surfaceExcessK), plus
 * a residual for what is held.
 */
export interface SurfaceBalance {
  /** The share of the sunlight it sends back, 0 to 1 (asphalt 0.05–0.1, soil and grass 0.2, concrete and pale roofs 0.3–0.4). */
  albedo: number
  /** The share of the Sun of the moment it does not answer to, 0 (a leaf) to 1 (a deep body of water), for its heat capacity. */
  inertia: number
  /** What it holds over the air from the days before, kelvins (ASSUMED per material, see Thermal.MATERIALS). */
  storedK: number
}

/** How a surface gives off and sends back infrared light. */
export interface ThermalSurface {
  /** Its own temperature, kelvins. */
  temperatureK: number
  /** The share of a black body's radiance it gives off, seen face on, 0 to 1. What it does not give off, it reflects (of the sky). */
  emissivity: number
  /** Its balance with the Sun and the sky, when its temperature is not stated outright but the air's moved by them. */
  balance?: SurfaceBalance
  /** Whether it is a smooth water surface, whose emissivity falls off at grazing angles as Fresnel's law says (see Thermal.waterEmissivity). */
  water?: boolean
}

export interface ThermalBandProperties {
  /** The wavelength the radiance is taken at, micrometres. */
  wavelengthUm: number
  /**
   * How much a kilometre of air at sea level takes away through this window, for 10 g of water vapour per cubic metre, per kilometre.
   * Water vapour is what closes both windows (with carbon dioxide at their edges): the mid-wave one less than the long-wave one in the
   * humid air of a summer coast. ASSUMED, from the usual LOWTRAN-type figures for a maritime atmosphere (0.1 to 0.2 per km in the 3.5–4.1
   * µm window, 0.2 to 0.4 in the 8–12 µm one).
   */
  vapourExtinctionPerKm: number
}

export class Thermal {
  /** The air's temperature a thermal scene is drawn at when its weather states none, °C. */
  static readonly DEFAULT_AIR_C = 15
  /** What "manual" shows when a recording states no level or span: the surface air at mid-grey, 20 K from black to white. */
  static readonly DEFAULT_SPAN_K = 20

  /** What a recording's display (see ThermalDisplay) leaves of the device's own settings, resolved: the gain, its level and span, the polarity. */
  static displayOf(medium: ThermalMedium, stated: ThermalDisplay | undefined, surfaceAirC: number): Required<ThermalDisplay> {
    return {
      gain: stated?.gain ?? medium.gain,
      levelC: stated?.levelC ?? surfaceAirC,
      spanK: stated?.spanK ?? Thermal.DEFAULT_SPAN_K,
      polarity: stated?.polarity ?? medium.polarity
    }
  }

  /** First and second radiation constants, for a spectral radiance in W/(m²·sr·µm) and a wavelength in µm. */
  static readonly C1 = 1.191042e8
  static readonly C2 = 14387.77
  static readonly ZERO_C_K = 273.15

  static readonly BANDS: Readonly<Record<ThermalBand, ThermalBandProperties>> = {
    mwir: { wavelengthUm: 4.0, vapourExtinctionPerKm: 0.15 },
    lwir: { wavelengthUm: 10.0, vapourExtinctionPerKm: 0.3 }
  }

  /** The scale height of water vapour, metres: most of it lies in the first two kilometres. */
  static readonly VAPOUR_SCALE_HEIGHT_M = 2000

  /** What the haze of dust and sea salt takes away, per kilometre at sea level, whatever the band (ASSUMED, a clear maritime haze). */
  static readonly HAZE_EXTINCTION_PER_KM = 0.04
  static readonly HAZE_SCALE_HEIGHT_M = 1200

  /** How fast the air cools with height in the troposphere, K/m (the standard atmosphere's 6.5 K/km), up to its top at 11 km. */
  static readonly LAPSE_RATE_K_PER_M = 0.0065
  static readonly TROPOPAUSE_M = 11000

  /** The water vapour assumed when the weather states no humidity, g/m³ (a temperate 15 °C at 75%). */
  static readonly DEFAULT_VAPOUR_G_M3 = 10

  /** Water's reflectance seen face on in both windows: its refractive index is about 1.3 there, as in visible light. */
  static readonly WATER_NORMAL_REFLECTANCE = 0.02

  /** A bird's plumage, a painted surface, sand: nearly black in the thermal infrared (0.9 to 0.98). */
  static readonly DEFAULT_EMISSIVITY = 0.95

  /** Stefan–Boltzmann's constant, W/(m²·K⁴). */
  static readonly SIGMA = 5.670374e-8

  /** The Sun's photosphere seen as a black body, kelvins, and its half-width, radians. */
  static readonly SUN_K = 5778
  static readonly SUN_RADIUS_RAD = 0.2666 * Math.PI / 180

  /**
   * The materials of what the scene draws, as a thermal camera sees them (ASSUMED, typical figures): what decides that at night a road and
   * a wall stand out warm against the grass and a roof cold against the sky, and by day the sunlit faces of everything warm.
   */
  static readonly MATERIALS = {
    /** Soil and grass, what the relief is drawn as. */
    ground: { albedo: 0.2, inertia: 0.5, storedK: 0.5 },
    asphalt: { albedo: 0.08, inertia: 0.7, storedK: 2.5 },
    /** Walls and roofs: masonry, and the heat that leaks from inside. */
    building: { albedo: 0.3, inertia: 0.6, storedK: 1.5 },
    stone: { albedo: 0.3, inertia: 0.7, storedK: 1 },
    /** Leaves and crops: thin, and cooled by what they transpire. */
    leaves: { albedo: 0.2, inertia: 0, storedK: -0.5 },
    /** Poles, signs, wires, a lattice tower: thin metal, painted. */
    metal: { albedo: 0.4, inertia: 0, storedK: 0 }
  } as const satisfies Record<string, SurfaceBalance>

  /** The dew point of air at `temperatureC` and `relativeHumidity` (0 to 1), °C (Magnus's formula, inverted). */
  static dewPointC(temperatureC: number, relativeHumidity: number): number {
    const g = Math.log(Math.max(relativeHumidity, 1e-3)) + 17.62 * temperatureC / (243.12 + temperatureC)
    return 243.12 * g / (17.62 - g)
  }

  /**
   * The share of a black body's radiance the sky sends down, hemispherically: a clear sky's from its dew point (Berdahl & Martin 1984),
   * a cloud's lower deck closing it toward one (ASSUMED 0.8 of the gap per cover: low cloud is nearly black).
   */
  static skyEmissivity(dewPointC: number, cloudCover: number): number {
    const td = dewPointC / 100
    const clear = Math.min(1, Math.max(0.5, 0.711 + 0.56 * td + 0.73 * td * td))
    return clear + (1 - clear) * 0.8 * Math.min(Math.max(cloudCover, 0), 1)
  }

  /** How fast the wind carries heat from a surface, W/(m²·K), for a wind of `windMs` (McAdams's 5.7 + 3.8 U). */
  static convection(windMs: number): number {
    return 5.7 + 3.8 * Math.max(windMs, 0)
  }

  /**
   * The Sun's irradiance on a surface square to it at the ground, W/m²: the solar constant through the air mass of its altitude (Kasten &
   * Young's), Meinel's attenuation, and the cloud cover's (Kasten & Czeplak's 1 − 0.75 N^3.4). Nothing under the horizon.
   */
  static sunIrradiance(altitudeDeg: number, cloudCover: number): number {
    if (altitudeDeg <= 0) return 0
    const airMass = 1 / (Math.sin(altitudeDeg * Math.PI / 180) + 0.50572 * (altitudeDeg + 6.07995) ** -1.6364)
    return 1361 * 0.7 ** (airMass ** 0.678) * (1 - 0.75 * Math.min(Math.max(cloudCover, 0), 1) ** 3.4)
  }

  /**
   * How far a surface's temperature stands from the air's, kelvins, for its `balance`, facing up by `up` (the vertical component of its
   * normal, 1 a roof, 0 a wall), taking in `sunOnFace` W/m² of the Sun's direct light (that irradiance times the cosine on the face), under
   * a sky of emissivity `skyEmissivity`, in air at `airK`, with a wind giving `convection`.
   *
   * The linearised balance: what it takes in of the Sun (direct, and a sixth more as the sky's diffuse light, on what sees the sky), less
   * what it loses to the sky over what the sky sends back, divided by what carries heat away (the wind, and its own radiation), the Sun of
   * the moment counted as far as the surface answers it (see SurfaceBalance.inertia), and what it holds added.
   */
  static surfaceExcessK(balance: SurfaceBalance, up: number, sunOnFace: number, sunIrradiance: number, skyEmissivity: number,
                        airK: number, convection: number, emissivity = Thermal.DEFAULT_EMISSIVITY): number {
    const skyView = 0.5 + 0.5 * up
    const radiating = 4 * emissivity * Thermal.SIGMA * airK ** 3
    const lost = emissivity * Thermal.SIGMA * airK ** 4 * (1 - skyEmissivity) * skyView
    const taken = (1 - balance.albedo) * (Math.max(sunOnFace, 0) + 0.15 * sunIrradiance * skyView)
    return ((1 - balance.inertia) * taken - lost) / (convection + radiating) + balance.storedK
  }

  /** The variance of the slopes of a sea's facets under a wind of `windMs` (Cox & Munk 1954): what spreads the Sun's glint over the sea. */
  static seaSlopeVariance(windMs: number): number {
    return 0.003 + 0.00512 * Math.max(windMs, 0)
  }

  /** Planck's law: the spectral radiance of a black body at `temperatureK`, W/(m²·sr·µm), at `wavelengthUm`. */
  static radiance(wavelengthUm: number, temperatureK: number): number {
    if (temperatureK <= 0) return 0
    return Thermal.C1 / (wavelengthUm ** 5 * (Math.exp(Thermal.C2 / (wavelengthUm * temperatureK)) - 1))
  }

  /** The temperature a black body would need to give off `radiance` at `wavelengthUm`: what a thermal camera reads as a temperature. */
  static brightnessTemperature(wavelengthUm: number, radiance: number): number {
    if (radiance <= 0) return 0
    return Thermal.C2 / (wavelengthUm * Math.log(1 + Thermal.C1 / (wavelengthUm ** 5 * radiance)))
  }

  /** The air's temperature at `heightM` above sea level, kelvins, from its temperature at the surface, by the standard lapse rate. */
  static airTemperatureK(surfaceAirK: number, heightM: number): number {
    return surfaceAirK - Thermal.LAPSE_RATE_K_PER_M * Math.min(Math.max(heightM, 0), Thermal.TROPOPAUSE_M)
  }

  /** Water vapour in air at `temperatureC` and `relativeHumidity` (0 to 1), g/m³ (Magnus's formula for the saturation pressure). */
  static vapourDensity(temperatureC: number, relativeHumidity: number): number {
    const saturationHpa = 6.112 * Math.exp(17.62 * temperatureC / (243.12 + temperatureC))
    return 216.7 * relativeHumidity * saturationHpa / (temperatureC + Thermal.ZERO_C_K)
  }

  /** The extinction of a band at sea level, per metre, for `vapourGm3` of water vapour there: the vapour's and the haze's. */
  static extinctionAtSeaLevelPerM(band: ThermalBand, vapourGm3: number): { vapour: number, haze: number } {
    return { vapour: Thermal.BANDS[band].vapourExtinctionPerKm * vapourGm3 / 10 / 1000, haze: Thermal.HAZE_EXTINCTION_PER_KM / 1000 }
  }

  /**
   * The optical depth of a straight path of `lengthM` between heights `fromM` and `toM` above sea level, for an absorber whose extinction
   * at sea level is `k0PerM` and which thins with `scaleHeightM`: the exact integral of `k0·e^(−h/H)` along the path.
   */
  static opticalDepth(k0PerM: number, scaleHeightM: number, lengthM: number, fromM: number, toM: number): number {
    const dh = toM - fromM
    const a = Math.exp(-Math.max(fromM, 0) / scaleHeightM)
    if (Math.abs(dh) < 1) return k0PerM * lengthM * a
    const b = Math.exp(-Math.max(toM, 0) / scaleHeightM)
    return k0PerM * lengthM * scaleHeightM * (a - b) / dh
  }

  /**
   * The emissivity of a calm water surface seen at `incidenceRad` from its normal: one less its Fresnel reflectance (Schlick's
   * approximation). Water is nearly black seen from above and turns into a mirror of the sky at grazing angles, which is why a sea seen
   * from far off looks colder than it is.
   */
  static waterEmissivity(incidenceRad: number): number {
    const r0 = Thermal.WATER_NORMAL_REFLECTANCE
    const c = Math.max(0, Math.cos(incidenceRad))
    return 1 - (r0 + (1 - r0) * (1 - c) ** 5)
  }
}
