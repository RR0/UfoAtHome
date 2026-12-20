import { FilmPrints, type FilmPrint } from "./FilmPrint.js"
import type { FilmFormat } from "./FilmStock.js"
import type { LensGhost } from "./LensGhost.js"
import { DigitalSlrs } from "./DigitalSlrs.js"
import { VisualAids } from "./VisualAids.js"
import type { ThermalMedium } from "./Thermal.js"

/**
 * What the observation was made THROUGH — an eye, a camera, a camcorder — and, for now, the one
 * property of it that changes the geometry of every recorded shape: how an angle becomes a pixel.
 *
 * This exists because "the observer saw it" and "the observer filmed it" are not the same claim, and
 * the difference is not decoration. A camera lens really does map a direction to the sensor as
 * `tan θ`, which stretches everything away from the axis — a building 33 degrees off-centre is
 * rendered 42% wider than the angle it subtends. That is *correct* for a photograph and *wrong* for
 * an eye, which perceives an angle as an angle wherever it falls in the visual field. Rendering
 * every sighting through a camera lens, as this project did until now, silently turned every naked
 * eye observer into a photographer.
 *
 * A recording states angles (see BaseShape.angular) and nothing else about size, which is precisely
 * what makes an instrument swappable: the same account can be projected through any of them. Had
 * it still stored pixels, changing instrument would have meant nothing.
 *
 * Later slices add the rest of what an instrument determines — depth of field (whose blur puts real
 * bounds on distance, exactly as decor occlusion does), exposure and shutter (a long pose turns a
 * moving light into a streak, and a blinking one into a dashed streak), sensor resolution. Each is
 * a field here, and each preset below is where a real device's values would go.
 */
export type ProjectionKind =
  /** Image radius proportional to the angle off-axis: `r = f·θ`. An angle occupies the same number
   * of pixels wherever it falls, which is what an eye does and what makes a screen ruler mean
   * something. Slight tangential stretch of `θ/sin θ` remains — 6% at 33 degrees, against the
   * rectilinear's 42% — and no flat image can do better than trade one distortion for another. */
  | "equidistant"
  /** Image radius proportional to the tangent: `r = f·tan θ`. What a pinhole and every ordinary
   * camera lens produce. Straight lines stay straight, and everything off-axis is stretched by
   * `sec²θ` — the wide-angle look. Exact only for a viewer whose eye sits at the projection centre,
   * i.e. about half an image-width from the screen, which nobody does. */
  | "rectilinear"
  /** Across, in proportion to the angle turned about the vertical (`x = f·λ`); up, in proportion to the tangent of the height above the
   * level (`y = f·tan φ`). What a CURVED screen shows, seen from its centre of curvature: the screen is a band of a cylinder around the
   * eye, every vertical stays vertical and a turn of the head sweeps the picture evenly. Never an instrument's: only how a reader looks
   * at an eye's account (see Viewing). */
  | "cylindrical"

/**
 * The image a device actually makes: the piece of film or silicon it exposes, and the lens standing
 * in front of it.
 *
 * Two millimetres and one more decide everything a format is. The ratio of the first two IS the
 * shape of the picture — a square from a 126 cartridge, a tall rectangle from a phone held upright —
 * and dividing them by the third gives the field it takes in. Both are facts about a real device
 * that can be looked up and argued with, which is why this is stated in millimetres rather than as
 * an angle somebody chose.
 *
 * AS THE DEVICE IS HELD, which is why holding a phone upright is a different entry rather than a
 * flag: the sensor is the same silicon either way, but what was photographed is not the same
 * picture, and the frame a observer's photograph has is part of the record.
 */
export interface InstrumentFrame {
  /** The exposed image's width and height, millimetres, as held. */
  widthMm: number
  heightMm: number
  /** The lens's focal length, millimetres — the setting a fixed lens is stuck at, and where a zoom
   * sits until a recording says otherwise. */
  focalLengthMm: number
  /** What a zoom can be turned to. Absent means the lens does not zoom, and a reader may read its
   * focal but not set it. */
  focalRangeMm?: { minMm: number; maxMm: number }
}

/**
 * When a device of this kind could have been in a observer's hands.
 *
 * A dated catalogue, in the same spirit as the satellite classes: it lets the picker offer what
 * existed and refuse what did not, which is one more of the negative statements this project is
 * made of. Nobody photographed anything with a telephone in 1964.
 */
export interface InstrumentYears {
  from: number
  to?: number
}

/**
 * What a picture is recorded ON — and so how it answers light, which an eye does not.
 *
 * An eye adapts: whatever the sky, it sets itself about it, and a faint line across a dark sky
 * stands out only as far as its response lets it. A film does not adapt. It receives an EXPOSURE,
 * the light that reached it times the time the shutter was open over the square of the f-number,
 * and answers that with its own curve, the same whatever the sky: a night sky comes out as dark
 * as it was, what was brief but bright on it stands out, and what is brighter than the film can
 * hold comes out white. That is what gives a photograph of an aircraft at night its bright lines
 * and dots, where an eye would have seen a moving point.
 *
 * - `negative`: a colour or black-and-white negative, printed — the snapshot of every decade; a
 *   soft curve, a wide latitude, a shoulder that runs gently into white.
 * - `slide`: a reversal film, projected — steeper, narrower: what is over or under is lost sooner.
 * - `sensor`: a digital sensor — linear, then nothing past full: a hard white.
 *
 * `iso` is its speed, the exposure its middle grey needs (ten lux-seconds over it). Absent `medium`,
 * the picture is answered as an eye answers it.
 */
/**
 * How a device that sets its own exposure reads the light of what it frames (see RecordingMedium.metering):
 * - "average": the mean light of the whole frame, as a camcorder or a phone of the 2000s did: a light that takes up little of a dark
 *   frame is burnt out to white.
 * - "highlights": as a recent phone does, the mean, but held back so that no light taking up a fair part of the frame is burnt out: a
 *   lantern twenty metres off comes out orange, its paper brightest by its flame; a star, or a lantern far off, takes up too little of
 *   the frame to count.
 */
export type MeteringMode = "average" | "highlights"

export const METERING_MODES: readonly MeteringMode[] = ["average", "highlights"]

export interface RecordingMedium {
  /** "thermal": a sensor of the light things give off rather than the light they send back (see Thermal), which then states how in
   * `thermal`. Its picture does not come from the scene's light at all, so nothing else here applies to it but `iso` (kept for the
   * shape). */
  kind: "negative" | "slide" | "sensor" | "thermal"
  /** How a thermal sensor records: its band, its display's polarity, its blur and its noise. Present exactly when `kind` is "thermal". */
  thermal?: ThermalMedium
  iso: number
  /** A device that sets its own exposure from the scene, as a phone does: its speed then follows
   * the light, like an eye's, and only its curve is its own. */
  autoExposure?: boolean
  /** The highest speed such a device turns its sensor up to, at the shutter the recording states: where its exposure stops following the
   * light, and what keeps a night it films dark round its lamps as it comes out of a phone, rather than lifted to a grey sky. No limit
   * when absent. */
  maxIso?: number
  /** How such a device reads the light it is exposed by (see MeteringMode): "average" when absent. A recording states its own when it
   * knows it (Sighting.metering). */
  metering?: MeteringMode
  /**
   * How fast such a device's exposure follows what its meter reads: the time it takes to go about two thirds of the way, ms, on the
   * recording's own clock. What a sudden light looks like through it: a frame that burns out white when a bolide flares, and darkens
   * back as the exposure catches up (Chelyabinsk's dashcams). 300 ms when absent, a phone's settling (ASSUMED).
   */
  exposureFollowMs?: number
  /** How the device develops what its sensor records: "computational" for a phone's default processing, which underexposes to keep the
   * highlights and lifts the rest back (see PhoneDevelopment); a raw sensor's straight line when absent. */
  development?: "computational"
  /** Whether it records no colour: a black and white film. */
  monochrome?: boolean
  /** What the copy that reached us makes of it, for a film seen through one (see FilmPrint). None when absent. */
  print?: FilmPrint
}

/**
 * What binoculars and telescopes add to an eye: light gathered by a bigger opening, and a field
 * narrowed by the magnification. Nothing else changes: there is still no shutter, no film.
 */
export interface VisualAid {
  /** Diameter of the objective, millimetres. */
  apertureMm: number
  /** Fixed magnification (binoculars). Absent on a telescope, whose magnification is its focal
   * length over the eyepiece's. */
  magnification?: number
  /** The sky binoculars take in, degrees across. Absent on a telescope, whose field comes from its
   * frame (see VisualAids). */
  trueFieldDeg?: number
  /** The eyepiece a telescope's frame was built around, millimetres. */
  eyepieceFocalMm?: number
}

/** The kinds of thing an observation can be made through, in the order a picker lists them. */
export type InstrumentCategory = "eye" | "camera" | "dslr" | "phone" | "video" | "binoculars" | "telescope"

export interface Instrument {
  /** The film it takes, for what takes one (see FilmStocks). */
  filmFormat?: FilmFormat
  /** What kind of thing it is — how a picker groups it. */
  category: InstrumentCategory
  /** Stable id — what a case file names, and what an unknown value falls back from. */
  id: string
  /** Short name for the picker, and what a page shows to say how the sighting was recorded — in
   * English here, and in every other language this project speaks in that language's SceneNames
   * (src/component/messages), keyed by `id`, exactly as the satellite classes and the meteor
   * showers are named. A catalogue entry is DATA, and data that only exists in English puts
   * English into a French page. */
  name: string
  /** How this instrument maps a direction onto its image. */
  projection: ProjectionKind
  /**
   * The picture it makes, if it makes one at all.
   *
   * ABSENT FOR AN EYE, and that absence is the honest statement rather than a gap: an eye has no
   * rectangle. It is also absent for a camera whose device is not known — a case that says "he
   * photographed it" and no more — where claiming a format would be inventing evidence. Both fall
   * back to the shape this project draws its own scene in (see Instruments.UNAIDED_ASPECT).
   */
  frame?: InstrumentFrame
  /** ASSUMED additional per-axis spread (sigma, µm) at the image corner at full aperture.
   * For a zoom, values at the short end, midpoint and long end. See LensSharpness.
   * No profile for an unknown lens (including a body alone), eyes or thermal imagers. */
  cornerSigmaUm?: number | readonly [number, number, number]
  /**
   * The widest it takes in at once, degrees, where that is known and wider than any picture drawn of it: what a picture widened to a
   * screen may show and never more (see UfoElement.displayFrameSizePx).
   *
   * An eye's is its binocular visual field, as perimetry measures it: each eye reaches some 60° above the line of sight, 75° below,
   * 100° to the temple and 60° to the nose, the two together some 200° across and 135° from top to bottom. A device with a frame has
   * its frame for a limit, and one whose field is not known gets none: showing more than it recorded would be inventing.
   */
  fieldDeg?: { horizontal: number, vertical: number }
  /** When such a device existed. Absent means the question does not arise: an eye, or a camera
   * stated so generically that no date bounds it. */
  years?: InstrumentYears
  /**
   * How far the lens is stopped down — the f-number — and how far it can be, if at all.
   *
   * Two things follow from it, and both are visible. The DEPTH OF FIELD: a wide opening puts a
   * narrow slice of distance in focus, which is a real bound on how far away something stood, since
   * a photograph that shows it sharp says it was inside that slice. And the STAR: the blades only
   * stand in the beam once the lens is stopped down, so a lens shot wide open has no straight edge
   * anywhere and throws none, whatever its blade count says.
   *
   * Absent on anything with no diaphragm at all — an eye, and a phone, whose opening is fixed and
   * round (which is why a phone's Sun is a plain disc).
   */
  fNumber?: number
  fNumberRange?: { min: number; max: number }
  /**
   * How long the shutter stays open, seconds, and what it can be set to.
   *
   * The parameter behind the classic UFO photograph: a long pose does not freeze a moving light, it
   * ACCUMULATES it into a streak — and a blinking one into a dashed streak, which is how an
   * aircraft's strobe signs its own picture.
   */
  exposureSeconds?: number
  exposureRangeSeconds?: { min: number; max: number }
  /**
   * How many straight blades close down its aperture, if it has an aperture at all.
   *
   * This is what puts a STAR on a bright light, and it is the reason the Sun looks different in
   * every photograph of it. Light passing an aperture is diffracted by its EDGES, so each straight
   * blade throws a pair of spikes at right angles to itself: an even number of blades has opposite
   * blades parallel, their spikes fall on top of one another, and the count is N; an odd number has
   * none parallel and the count is 2N. A round aperture has no straight edge anywhere and throws no
   * spikes at all, only a round glow — which is why a phone photograph of the Sun is a disc with a
   * halo and an SLR photograph at f/16 is a starburst.
   *
   * Absent means there is no aperture with edges: the naked eye, and any lens shot wide open where
   * the blades have swung clear of the beam. An eye is round, and the faint rays people do see
   * around a bright light come from the lens's own suture lines and the film of tears, which are
   * not straight edges and do not make a clean star. Drawing a six-pointed star for a observer who
   * simply looked up says they were holding a camera.
   */
  apertureBlades?: number
  /** The ghosts its glass and its sensor lay over the picture (see LensGhost): its kind's when absent (see LensGhosts.of). */
  ghosts?: readonly LensGhost[]
  /**
   * The finest detail its receptor keeps, micrometres on the film or the sensor.
   *
   * A fact about the RECEPTOR and not about the lens, which is why it is stated in millimetres of
   * emulsion rather than in degrees of sky: the same grain behind a 50 mm lens and behind a 200 mm
   * one covers four times less sky in the second, and that is exactly what makes a long lens record
   * fainter stars at the same f-number (see LimitingMagnitude).
   *
   * Absent for an eye, which has no receptor of this kind — its own limit is retinal sampling, an
   * arcminute of sky, and stated there. Absent too for a camera nobody identified, which falls back
   * to an ordinary film frame's own.
   */
  detailUm?: number
  /**
   * How much of the holder's own involuntary rotation never reaches the image, 0 (all of it does)
   * to 1 (none of it does).
   *
   * The one property here that is not about optics at all, and it belongs to the instrument all the
   * same: an eye is not a camera that happens to be in a head, it is stabilised twice over. The head
   * carrying it holds itself against the body's own oscillation, and the vestibulo-ocular reflex
   * turns the eye against whatever rotation is left, at a gain near one across the one-to-five hertz
   * a walk lives in. What survives is a fraction of a degree. A camera in the same walking hand has
   * none of that and gets the whole of it, which is why a hand-held film of a sighting looks the way
   * it does and why a observer's own account never mentions the world tipping from side to side.
   *
   * Rotation only. A body's rise and sway carry the eye bodily up and across, and no reflex can undo
   * that: what it changes is which near thing hides which, and that really is what the observer saw
   * (see Gait, which applies this to one and not the other).
   *
   * Absent means none, which is the honest default for a device in a hand. A modern phone's own
   * optical stabilisation would be stated here, and is not claimed by any entry below.
   */
  stabilization?: number
  /**
   * Fixed to something rather than held: a dashcam on its windscreen, a security camera on its wall. Its picture has none of the sway
   * and breathing of a body standing (see Stance), whatever the recording says of the person who reports it. It moves only as what it
   * is fixed to does (a car, along the observer's track). Absent is held.
   */
  mounted?: boolean
  /** Binoculars or a telescope: see VisualAid. Absent on an eye and on every camera. */
  visualAid?: VisualAid
  /** What it records on, and so how the picture answers light — see RecordingMedium. Absent for an
   * eye, and for a lens stated without its camera. */
  medium?: RecordingMedium
}

/** Every instrument a recording can declare having been made through. Deliberately two entries and
 * generic: a catalogue of real dated devices (a Kodak Instamatic, a given phone) is *data* of this
 * same shape, added when a case file needs one, not a different model. */
export const INSTRUMENTS: Instrument[] = [
  {
    id: "eye",
    category: "eye",
    name: "Naked eye",
    projection: "equidistant",
    fieldDeg: { horizontal: 200, vertical: 135 },
    // Not quite 1: the reflex is very good and is not perfect, and the residue it leaves is the
    // difference between a reconstruction that is dead still because nobody thought about it and
    // one that is nearly still because somebody did.
    //
    // 0.97 and not the 0.9 this first carried, which was a number nobody had measured. The
    // vestibulo-ocular reflex runs at a gain of 0.95 to 1.0 across the one-to-five hertz a walk
    // lives in, and a observer WATCHING something gets the optokinetic response and smooth pursuit
    // on top of it, all three holding the thing they are looking at still. What showed the 0.9 up
    // was the reconstruction itself: an object 84 m off is 1.7 degrees tall, and a tenth of the
    // head's own rotation swung it through a sixth of its own height, every step, forever. A real
    // observer watching a light across a field does not see it bounce.
    stabilization: 0.97
  },
  {
    id: "rectilinear-lens",
    category: "camera",
    name: "Camera, unknown device",
    projection: "rectilinear",
    // An ordinary daylight snapshot's settings, and adjustable, since nothing about an unnamed
    // camera says they were not.
    fNumber: 8,
    fNumberRange: { min: 2, max: 22 },
    exposureSeconds: 1 / 250,
    exposureRangeSeconds: { min: 1 / 1000, max: 8 },
    // Six is the commonest count on ordinary lenses, and it gives the six-spiked Sun that everybody
    // recognises from a photograph. No frame and no dates: this is the entry for a case that says
    // "he photographed it" and nothing more, and claiming a format for it would be inventing
    // evidence. The entries below are the ones that DO know what they were.
    apertureBlades: 6
  },
  {
    // The box camera Paul Trent photographed McMinnville with on 11 May 1950: a Roamer 1 on 120
    // film, whose negative is 6 x 9 cm behind a 100 mm lens (Cousyn, Louange and Quick, IPACO,
    // 2013), which is 33 degrees up. The frame is the picture as it is in the scans every study
    // works from (Condon's plates are 800 x 645 pixels, so 74 x 60 mm), the negative having been
    // cut narrower than the 6 x 9 the maker gave: 41 degrees across rather than 48.
    id: "roamer-1-120",
    cornerSigmaUm: 58,
    filmFormat: "120",
    category: "camera",
    name: "Roamer 1, 120 film",
    projection: "rectilinear",
    frame: { widthMm: 74, heightMm: 60, focalLengthMm: 100 },
    // A shutter of 1/50 s is the figure the study gives. The aperture it does NOT give, and a box
    // camera of the day had a single small one: f/11 is the usual for the type, and so ASSUMED here.
    fNumber: 11,
    exposureSeconds: 1 / 50,
    // The Roamer was sold from 1950 on a design of the Ensign works that went back to the 1930s,
    // and the box and folding cameras of that kind are what a farm family owned until the Instamatic.
    years: { from: 1930, to: 1965 },
    // A black and white film of the period (Verichrome, ASA 125), printed: about 15 line pairs a
    // millimetre behind a simple meniscus lens, so coarser than the 35 mm cameras' 20 µm.
    detailUm: 40,
    medium: { kind: "negative", iso: 125 }
  },
  {
    // The camera Carl Hart Jr. photographed the Lubbock lights with on 31 August 1951: a Kodak 35, "set the lens and shutter at f 3.5 and
    // one tenth of a second" (Ruppelt, The Report on Unidentified Flying Objects, ch. 8), so the model with the 50 mm f/3.5 Kodak
    // Anastigmat Special, whose Kodamatic shutter went from a tenth to a two-hundredth of a second: Hart's tenth was its slowest. A 35 mm
    // negative, 36 x 24 mm. The film he was loaded with is not said: a black and white of the time, Plus-X or Super-XX, ASSUMED at ISO 100.
    id: "kodak-35",
    cornerSigmaUm: 14,
    filmFormat: "135",
    category: "camera",
    name: "Kodak 35, 50 mm f/3.5",
    projection: "rectilinear",
    frame: { widthMm: 36, heightMm: 24, focalLengthMm: 50 },
    fNumber: 3.5,
    fNumberRange: { min: 3.5, max: 22 },
    exposureSeconds: 1 / 100,
    exposureRangeSeconds: { min: 1 / 200, max: 1 / 10 },
    years: { from: 1938, to: 1951 },
    detailUm: 20,
    medium: { kind: "negative", iso: 100 }
  },
  {
    // The camera of the snapshot era, and a square one — which is the clearest demonstration that a
    // format is not decoration: the same sighting photographed on 126 film comes back in a frame
    // that is neither the scene's 16:9 nor a phone's tall rectangle. 28 x 28 mm of image behind a
    // 43 mm lens (the Instamatic 100's own), so 36 degrees of field each way.
    // Simple fixed lens, hence a larger estimated spread than a corrected prime.
    // https://collection.sciencemuseumgroup.org.uk/objects/co8207734/kodak-instamatic-100-camera
    id: "instamatic-126",
    cornerSigmaUm: 32,
    filmFormat: "126",
    category: "camera",
    name: "Instamatic, 126 film",
    projection: "rectilinear",
    frame: { widthMm: 28, heightMm: 28, focalLengthMm: 43 },
    // Everything about this camera is fixed, which is the point of it: one aperture, one shutter
    // speed, one focal length. A observer holding one had nothing to set and nothing to get wrong.
    fNumber: 11,
    exposureSeconds: 1 / 90,
    // The line ran from 1963 to 1988, and it is what most people photographing anything in the
    // sixties and seventies were holding.
    years: { from: 1963, to: 1988 },
    apertureBlades: 5,
    // Colour negative of the period, printed: about 25 line pairs a millimetre, so 20 µm of detail.
    // Behind this camera's own 43 mm lens that is 96 arcseconds — an arcminute and a half, coarser
    // than the eye, which is half of why its stars are so much poorer than the observer's.
    detailUm: 20,
    // Kodacolor-X, the colour negative the camera was sold with: ISO 64.
    medium: { kind: "negative", iso: 64 }
  },
  {
    // The serious camera of the same decades: 36 x 24 mm behind the 50 mm lens that came on the
    // body, giving the narrow 27-degree vertical field that is why a photographed light so often
    // has nothing recognisable beside it in the frame.
    id: "slr-35mm-50",
    cornerSigmaUm: 9,
    filmFormat: "135",
    category: "camera",
    name: "35 mm SLR, 50 mm lens",
    projection: "rectilinear",
    frame: { widthMm: 36, heightMm: 24, focalLengthMm: 50 },
    // The one device here where a observer chose: a fast normal lens stopping down to f/16, and a
    // shutter from a thousandth to a long pose on B.
    fNumber: 8,
    fNumberRange: { min: 2, max: 16 },
    exposureSeconds: 1 / 250,
    // B is not a figure of speech: the shutter stays open as long as it is held, and the hour here
    // is the photographer's patience rather than the camera's limit. It is also the ONLY setting on
    // this list that lets a picture show what a tripod really records — the stars drawn out into
    // arcs by the turning Earth (see SkyDrift), which is one of the commonest things a photograph of
    // "lights that moved" turns out to be.
    exposureRangeSeconds: { min: 1 / 1000, max: 3600 },
    // Dated from the Nikon F, which is when an SLR became an object an ordinary observer might own.
    years: { from: 1959 },
    apertureBlades: 6,
    // The same 35 mm emulsion as the Instamatic's, but behind a 50 mm lens rather than a 43 mm one,
    // and — decisively — openable to f/2. That is what puts it three magnitudes past the eye on a
    // tripod where the box camera falls two behind it.
    detailUm: 20,
    // A colour negative of ISO 100, the film most of these were loaded with; a recording states its
    // own when it knows it (Sighting.iso).
    medium: { kind: "negative", iso: 100 }
  },
  {
    // A cinema camera of the 1970s, as television shows it (see FilmPrints.BROADCAST_35MM): what aerial and documentary films reach us as.
    // A shutter of 180 degrees at 24 frames a second, and a 4:3 frame, since a broadcast shows no more. The lens is whatever a recording states.
    id: "cine-35mm-broadcast",
    cornerSigmaUm: [10, 7, 11],
    filmFormat: "35mm-cine",
    category: "camera",
    name: "35 mm film camera, seen on television",
    projection: "rectilinear",
    frame: { widthMm: 21.3, heightMm: 16, focalLengthMm: 50, focalRangeMm: { minMm: 18, maxMm: 300 } },
    fNumber: 11,
    fNumberRange: { min: 2, max: 22 },
    exposureSeconds: 1 / 48,
    exposureRangeSeconds: { min: 1 / 96, max: 1 / 24 },
    years: { from: 1950, to: 1995 },
    apertureBlades: 6,
    detailUm: 15,
    medium: { kind: "negative", iso: 100, print: FilmPrints.BROADCAST_35MM }
  },
  {
    // The lens a photographed light is most often taken with, and the one entry here that ZOOMS: a
    // 70-210 mm on the same 36 x 24 frame, so its field runs from 19 degrees down to 6.5. It is also
    // the reason a distant aircraft can fill a frame — and the reason a hand-held shot at 210 mm
    // shakes.
    id: "slr-35mm-zoom",
    cornerSigmaUm: [14, 10, 16],
    filmFormat: "135",
    category: "camera",
    name: "35 mm SLR, 70-210 mm zoom",
    projection: "rectilinear",
    frame: { widthMm: 36, heightMm: 24, focalLengthMm: 135, focalRangeMm: { minMm: 70, maxMm: 210 } },
    fNumber: 8,
    fNumberRange: { min: 4, max: 22 },
    exposureSeconds: 1 / 250,
    // The same body, so the same B — see the 50 mm entry above.
    exposureRangeSeconds: { min: 1 / 1000, max: 3600 },
    // Zooms of the period commonly had more blades than a prime.
    apertureBlades: 8,
    years: { from: 1975 },
    // Same film again. Its long end is the deepest thing on this list at a given aperture, since the
    // same grain then covers four times less sky — the star stays a point and the sky it stands on
    // is spread thinner.
    detailUm: 20,
    medium: { kind: "negative", iso: 100 }
  },
  {
    // A modern phone's main camera, landscape: about 7.6 x 5.7 mm of sensor behind a 5.7 mm lens —
    // the "26 mm equivalent" everybody quotes, which is 67 degrees across.
    id: "phone-landscape",
    cornerSigmaUm: 1.4,
    category: "phone",
    name: "Phone, held sideways",
    projection: "rectilinear",
    frame: { widthMm: 7.6, heightMm: 5.7, focalLengthMm: 5.7 },
    // No diaphragm at all — but an opening all the same, and the difference matters twice over. It
    // is fixed and round, so there is no star and nothing to set, which is why no range stands
    // beside it. And it is f/1.8, which is a real number of millimetres of glass (3.2 of them
    // behind this lens) and therefore how much of a faint star it can gather (see
    // LimitingMagnitude). Its depth of field is so deep at 5.7 mm of focal length that almost
    // everything comes out sharp anyway. The exposure is the phone's own to choose, from a daylight
    // thousandth to a night-mode ten seconds.
    fNumber: 1.8,
    exposureSeconds: 1 / 120,
    exposureRangeSeconds: { min: 1 / 8000, max: 10 },
    // Dated from the first phone camera anybody would bother pointing at the sky.
    years: { from: 2007 },
    // A phone's aperture is fixed and round: no blades, and so no star on a bright light — which is
    // one way to tell a phone's photograph of the Sun from an SLR's.
    apertureBlades: undefined,
    // Sensor pixels, not film grain: about 1.4 µm. Finer than the little lens in front of them can
    // actually deliver — diffraction at 3.2 mm of opening is already 44 arcseconds against the
    // pixel's own 51 — which is the one place on this list where the two limits nearly meet.
    detailUm: 1.4,
    // A sensor, which the phone exposes itself from the scene it sees, up to a gain of about ISO 3200 (ASSUMED: what main cameras of
    // recent phones reach in video, where the shutter cannot be slower than a frame), keeping its highlights as recent phones do (a
    // recording of an older one states "average", see Sighting.metering).
    medium: { kind: "sensor", iso: 100, autoExposure: true, maxIso: 3200, metering: "highlights", development: "computational" }
  },
  {
    // The same silicon, held the way people actually hold a phone. The picture is TALLER than it is
    // wide — 67 degrees up and down against 53 across — and a observer who filmed a light rising had
    // rather more sky above it and rather less horizon than the landscape entry would draw.
    id: "phone-portrait",
    cornerSigmaUm: 1.4,
    category: "phone",
    name: "Phone, held upright",
    projection: "rectilinear",
    frame: { widthMm: 5.7, heightMm: 7.6, focalLengthMm: 5.7 },
    // No diaphragm at all — but an opening all the same, and the difference matters twice over. It
    // is fixed and round, so there is no star and nothing to set, which is why no range stands
    // beside it. And it is f/1.8, which is a real number of millimetres of glass (3.2 of them
    // behind this lens) and therefore how much of a faint star it can gather (see
    // LimitingMagnitude). Its depth of field is so deep at 5.7 mm of focal length that almost
    // everything comes out sharp anyway. The exposure is the phone's own to choose, from a daylight
    // thousandth to a night-mode ten seconds.
    fNumber: 1.8,
    exposureSeconds: 1 / 120,
    exposureRangeSeconds: { min: 1 / 8000, max: 10 },
    years: { from: 2007 },
    apertureBlades: undefined,
    // The same silicon held the other way up: the same 1.4 µm pixels.
    detailUm: 1.4,
    medium: { kind: "sensor", iso: 100, autoExposure: true, maxIso: 3200, metering: "highlights", development: "computational" }
  },
  {
    // A car's dashboard camera of the 2010s, the kind nearly every Chelyabinsk video of 15 February 2013 was filmed with. No model is
    // stated in those films, so this is the TYPE, built from its commonest parts (ASSUMED): a 1/2.7-inch sensor of 1920 x 1080 pixels of
    // 3 µm (5.76 x 3.24 mm), the class of OmniVision's OV2710, behind a fixed fisheye of 3.2 mm, which is the "120 degrees" these were
    // sold on (118 across the diagonal, 103 across, 58 up and down). A fisheye, not a rectilinear lens: the bent horizon of every one of
    // those films is its r = f·θ.
    id: "dashcam",
    cornerSigmaUm: 3.3,
    mounted: true,
    category: "video",
    name: "Dashcam",
    projection: "equidistant",
    frame: { widthMm: 5.76, heightMm: 3.24, focalLengthMm: 3.2 },
    // A fixed, round opening (no blades, so no star), and video: the shutter can be no slower than a frame of 30 a second, and goes as
    // short as the sensor's electronics allow.
    fNumber: 2,
    exposureSeconds: 1 / 30,
    exposureRangeSeconds: { min: 1 / 10000, max: 1 / 30 },
    years: { from: 2008 },
    apertureBlades: undefined,
    detailUm: 3,
    // Its own exposure, from the mean of the whole frame (no holding back of the highlights, no computational development: what its
    // sensor records, straight), up to a gain of about ISO 1600 (ASSUMED). Its exposure follows in about half a second (ASSUMED: no
    // figure is published for these; the films show the frame burning white as the bolide flares and darkening back within a second or so).
    medium: { kind: "sensor", iso: 100, autoExposure: true, maxIso: 1600, metering: "average", exposureFollowMs: 500 }
  },
  {
    // A fixed security camera of the CCTV kind that filmed Chelyabinsk's squares and yards: a 1/3-inch CCD (4.8 x 3.6 mm) behind the 3.6 mm
    // board lens most of them were fitted with (ASSUMED, the commonest), so 67 degrees across and 53 up and down. The smear a CCD draws
    // up and down from a light too bright for it is not drawn.
    id: "cctv",
    cornerSigmaUm: 4.2,
    mounted: true,
    category: "video",
    name: "Security camera",
    projection: "rectilinear",
    frame: { widthMm: 4.8, heightMm: 3.6, focalLengthMm: 3.6 },
    fNumber: 2,
    // A field of a PAL frame, 1/50 s, at most; its electronic shutter goes far shorter.
    exposureSeconds: 1 / 50,
    exposureRangeSeconds: { min: 1 / 100000, max: 1 / 50 },
    years: { from: 1990 },
    apertureBlades: undefined,
    // An analogue picture of about 600 lines over the 3.6 mm of its sensor's height: some 6 µm.
    detailUm: 6,
    // Its electronic shutter and gain set its exposure from the whole frame. Half a second to follow: the default of such a camera's
    // "exposure response" setting, which its installer can slow to fifteen (a security camera's manual, ASSUMED typical).
    medium: { kind: "sensor", iso: 100, autoExposure: true, maxIso: 1600, metering: "average", exposureFollowMs: 500 }
  },
  {
    // The thermal camera of a drone's or an aircraft's sensor turret, as the PURSUE videos show it: an MQ-9's MTS-B, most likely, whose
    // specifications are not public. What is stated here is what its pictures show. A 16:9 frame of square pixels (the lattice tower of
    // Qaruh Island in DOW-UAP-PR135 comes out at its true height only so), a point's image 3.9 pixels wide at half its height on a 1280-
    // pixel frame, the black-hot display of that video (Haqq-Misra et al. 2026, arXiv:2610.08692). Its zoom goes from a few tenths of a
    // degree to about thirty: the focal length below is where it sits until a recording states its field (PR135: 0.85 degree across).
    // The mid-wave band is that of a cooled sensor, which the turrets have (ASSUMED for this one), its noise a cooled sensor's 25 mK.
    id: "airborne-thermal-turret",
    mounted: true,
    category: "video",
    name: "Airborne thermal turret",
    projection: "rectilinear",
    frame: { widthMm: 9.6, heightMm: 5.4, focalLengthMm: 650 },
    // Its readout: a video's thirtieth of a second, whose integration time is far shorter and not stated (ASSUMED 1/30 s for motion blur).
    exposureSeconds: 1 / 30,
    // A cooled sensor's cold stop: f/4 (ASSUMED, the usual figure).
    fNumber: 4,
    years: { from: 2001 },
    apertureBlades: undefined,
    // A 15 µm detector pitch behind a 1280-pixel readout of 9.6 mm (ASSUMED): the picture's own pixel.
    detailUm: 7.5,
    medium: { kind: "thermal", iso: 100, thermal: { band: "mwir", polarity: "black-hot", gain: "auto", blurFwhmPx: 3.9, widthPx: 1280, netdK: 0.025 } }
  },
  // Sensors from Stellarium's Oculars catalogue (see DigitalSlrs): the digital bodies a recent
  // photograph is most likely to have been made with.
  ...DigitalSlrs.instruments(),
  ...VisualAids.instruments()
]

export class Instruments {
  /** A direct view or a view through an eyepiece. A camera with unknown optics is still a recording device. */
  static isVisual(instrument: Instrument): boolean {
    return instrument.category === "eye" || !!instrument.visualAid
  }

  /** The instrument a recording that says nothing is assumed to have used. An eye: every sighting
   * in this project's own files is one, and a observer who filmed says so. */
  static get default(): Instrument {
    return INSTRUMENTS[0]
  }

  /** Looks one up by id, falling back to the default rather than to nothing — an old file, a
   * hand-edited id, a preset since renamed all resolve to the eye, which is the safe assumption. */
  static byId(id: string | undefined): Instrument {
    return INSTRUMENTS.find(instrument => instrument.id === id) ?? this.default
  }

  /**
   * The vertical field this project draws an UNAIDED observer through, degrees.
   *
   * A choice, and the one place it is now stated. A human field is about 130 degrees tall and 200
   * wide; this shows the middle of it, which is the part where acuity is real (past thirty degrees
   * off-axis it has already fallen tenfold) and about as much as a flat picture can carry — the
   * equidistant resampling this project draws an eye with tops out near 78 degrees vertical on a
   * 16:9 frame before its own source would need a cubemap.
   *
   * It is a DEFAULT, not a law: a recording states its own field per keyframe (ObserverPose.fovDeg),
   * which is what a observer with binoculars, or a camera zooming, actually needs.
   */
  static readonly UNAIDED_FIELD_DEG = 60

  /** The shape this project draws its own scene in, for anything with no frame of its own — an eye,
   * or a camera nobody identified. */
  static readonly UNAIDED_ASPECT = 16 / 9

  /**
   * The vertical field an instrument takes in, degrees — `2·atan(h / 2f)` for anything with a frame,
   * and the unaided field for anything without one.
   *
   * VERTICAL because that is the axis every projection in this project is anchored on (see
   * ImageProjection: the image's full height spans exactly the field). Which is also why holding a
   * phone upright genuinely changes this rather than merely rotating the picture.
   */
  static fieldOfViewDeg(instrument: Instrument): number {
    const frame = instrument.frame
    if (!frame) return instrument.visualAid?.trueFieldDeg ?? Instruments.UNAIDED_FIELD_DEG
    return Instruments.fieldOf(instrument.projection, frame.heightMm, frame.focalLengthMm)
  }

  /**
   * The angle a height of image takes in behind a lens of that focal length, degrees: `2·atan(h/2f)` through a rectilinear lens, and
   * `h/f` radians through an equidistant one (a fisheye, `r = f·θ`), whose wide field is the reason a dashcam has one.
   */
  private static fieldOf(projection: ProjectionKind, heightMm: number, focalLengthMm: number): number {
    const radians = projection === "equidistant" ? heightMm / focalLengthMm : 2 * Math.atan(heightMm / (2 * focalLengthMm))
    return (radians * 180) / Math.PI
  }

  /** How wide its picture is against its height. */
  static aspectOf(instrument: Instrument): number {
    const frame = instrument.frame
    return frame ? frame.widthMm / frame.heightMm : Instruments.UNAIDED_ASPECT
  }

  /**
   * How wide the drawing space is for that instrument, in the fixed pixels every shape's bounds are
   * expressed in.
   *
   * THE HEIGHT IS THE INVARIANT, and that is what keeps a change of instrument from moving anything
   * vertically: the image's full height is exactly the field (see ImageProjection), so holding it
   * fixed means one degree is the same number of pixels before and after, and only how much sky
   * stands to the sides changes. A square frame is 360 wide, a phone held upright 270, an eye 640.
   */
  static frameWidthPx(instrument: Instrument, heightPx: number): number {
    return Math.round(heightPx * Instruments.aspectOf(instrument))
  }

  /**
   * Every instrument that existed in that year — what a picker should offer, and the reason to date
   * the catalogue at all.
   *
   * Only ever narrows a CHOICE. A file that names a device its own date says could not have existed
   * still resolves to it (see byId): the record is the record, and this project reports what a file
   * claims rather than silently correcting it.
   */
  /** The picker's groups, in order, each with the instruments of that kind. */
  static readonly CATEGORIES: readonly InstrumentCategory[] = ["eye", "camera", "dslr", "phone", "video", "binoculars", "telescope"]

  /** Why an instrument is not on offer in that year, or undefined when it is (or the year is not
   * known). Kept apart from availableAt so a picker can say WHY, not merely hide. */
  static unavailability(instrument: Instrument, year: number | undefined): { kind: "before" | "after"; from?: number; to?: number } | undefined {
    const years = instrument.years
    if (year === undefined || !years) return undefined
    if (year < years.from) return { kind: "before", from: years.from }
    if (years.to !== undefined && year > years.to) return { kind: "after", to: years.to }
    return undefined
  }

  static availableAt(year: number | undefined): Instrument[] {
    if (year === undefined) return INSTRUMENTS
    return INSTRUMENTS.filter(
      instrument =>
        !instrument.years || (year >= instrument.years.from && (instrument.years.to === undefined || year <= instrument.years.to))
    )
  }

  /**
   * The vertical field a lens of that focal length takes in on that instrument's frame, degrees.
   *
   * The same `2·atan(h/2f)` fieldOfViewDeg uses, with the focal a recording states rather than the
   * one the device sits at — which is what a zoom IS. Undefined for anything with no frame: there
   * is no focal length to set on an eye.
   */
  /** The wavelength a thermal band is imaged at, metres, and that of visible light (see resolutionDeg). */
  private static readonly WAVELENGTH_M = { visible: 0.55e-6, mwir: 4e-6, lwir: 10e-6 } as const

  /**
   * The finest detail an instrument keeps of the sky, degrees, through a field of `fovDeg` (the height of its frame): the largest of
   * - its receptor's detail (detailUm) behind the focal that field means,
   * - its thermal image's blur (ThermalMedium.blurFwhmPx), and the pixel of that image,
   * - the diffraction of its opening, 1.22 λ/D (D the focal over the f-number), at the wavelength it images.
   * What a size measured on its picture is known to within (see ConsolidatedErrorModel.measuredSizeLaw). Undefined for an eye, or an
   * instrument with no frame: none of these is known.
   */
  static resolutionDeg(instrument: Instrument, fovDeg: number): number | undefined {
    const frame = instrument.frame
    if (!frame || !(fovDeg > 0)) return undefined
    const fovRad = fovDeg * Math.PI / 180
    const focalMm = instrument.projection === "equidistant" ? frame.heightMm / fovRad : frame.heightMm / (2 * Math.tan(fovRad / 2))
    const widthRad = instrument.projection === "equidistant" ? frame.widthMm / focalMm : 2 * Math.atan(frame.widthMm / (2 * focalMm))
    const parts: number[] = []
    if (instrument.detailUm !== undefined) parts.push(instrument.detailUm * 1e-3 / focalMm)
    const thermal = instrument.medium?.kind === "thermal" ? instrument.medium.thermal : undefined
    if (thermal && thermal.widthPx > 0) parts.push(widthRad / thermal.widthPx * Math.max(1, thermal.blurFwhmPx))
    if (instrument.fNumber !== undefined && instrument.fNumber > 0) {
      const wavelengthM = thermal ? Instruments.WAVELENGTH_M[thermal.band] : Instruments.WAVELENGTH_M.visible
      parts.push(1.22 * wavelengthM / (focalMm * 1e-3 / instrument.fNumber))
    }
    return parts.length > 0 ? Math.max(...parts) * 180 / Math.PI : undefined
  }

  static fieldOfViewDegAt(instrument: Instrument, focalLengthMm: number): number | undefined {
    const frame = instrument.frame
    if (!frame || focalLengthMm <= 0) return undefined
    return Instruments.fieldOf(instrument.projection, frame.heightMm, focalLengthMm)
  }

  /**
   * The exact inverse: what focal length a stated field of view means on that instrument.
   *
   * A recording keeps the FIELD (ObserverPose.fovDeg) rather than the focal, because a field is
   * what an eye and a lens have in common and what every projection here is anchored on. Millimetres
   * are how a photographer says it, so the editor shows those and converts here — one value, two
   * ways of writing it, and no second source of truth.
   */
  static focalLengthMmFor(instrument: Instrument, fieldOfViewDeg: number): number | undefined {
    const frame = instrument.frame
    if (!frame || fieldOfViewDeg <= 0 || fieldOfViewDeg >= 180) return undefined
    if (instrument.projection === "equidistant") return frame.heightMm / ((fieldOfViewDeg * Math.PI) / 180)
    return frame.heightMm / (2 * Math.tan((fieldOfViewDeg * Math.PI) / 360))
  }

  /**
   * How far the diaphragm's blades actually stand in the beam, 0 to 1 — the one rule both the star a
   * bright light grows and the shape of the lens's ghosts follow.
   *
   * A lens WIDE OPEN has swung its blades clear: the opening is the round barrel itself, there is no
   * straight edge left to diffract at nor any corner for a ghost to take, and the same lens that
   * starbursts at f/16 gives a plain round blob at f/2. The blades come in as it is stopped down:
   * half way at 1.15 times its widest f-number, wholly at 1.3. A diaphragm whose range nobody states
   * (a fixed one, or one nobody knows) is taken as standing where it is set, blades showing; a device
   * with no blades at all (a phone, an eye) never shows any.
   */
  static bladesShowing(instrument: Pick<Instrument, "apertureBlades" | "fNumber" | "fNumberRange">, fNumber: number | undefined): number {
    if (instrument.apertureBlades === undefined) return 0
    const set = fNumber ?? instrument.fNumber
    const widest = instrument.fNumberRange?.min
    if (set === undefined || widest === undefined) return 1
    const t = Math.max(0, Math.min(1, (set / widest - 1) / 0.3))
    return t * t * (3 - 2 * t)
  }

  /**
   * How many spikes a bright light grows when seen through that instrument — zero for anything
   * without straight-edged blades in front of it.
   *
   * Derived, not listed: an even blade count gives that many spikes because opposite blades are
   * parallel and their pairs of spikes coincide; an odd count gives twice as many because none of
   * them do. Six blades, six spikes; five blades, ten. The eye gets none, and neither does a lens
   * wide open (see bladesShowing), whose ghosts are round for the same reason.
   */
  static starPointsOf(instrument: Instrument, fNumber?: number): number {
    const blades = instrument.apertureBlades
    if (blades === undefined || blades < 3 || Instruments.bladesShowing(instrument, fNumber) < 0.5) return 0
    return blades % 2 === 0 ? blades : blades * 2
  }
}
