/** The field labels and value names that describe a Sighting itself — everything the
 * parameter summary needs to say what a recording states, and nothing about the editor
 * that produced it. Split out of SightingEditorMessages so that `<rr0-sighting>` can show
 * the same summary without pulling in the editor's other ~140 strings (1.7 KB against
 * 10.6 KB), and so that "Cloud cover" is written down exactly once. */
export interface SightingLabels {
  /** Names the nest holding what the assessors made of the recording. Its own label rather than a
   * tab's text, because it is the one summary group with no panel behind it — and it is HERE, with
   * the field names both components share, because an assessment is a fact about the observation
   * rather than about editing one (see SightingAssessments). */
  assessmentGroup: string
  /** What each assessor is called on its chip, by its registry id — so that "coverage" can name
   * what is measured rather than repeating the registry's bare id. An id with no entry keeps the
   * registry's own name. */
  assessmentNames: Record<string, string>
  /** A classifying assessor's conclusion in the reader's language, keyed `<assessor>.<verdict>`.
   * An assessor states ids and never prose, exactly as a tag is stored in English and named here
   * (see AssessmentCriterion). */
  assessmentVerdicts: Record<string, string>
  /**
   * What the witness said of the stars between the lights of a group, against the stars that were there (see StarsBetween, StarsBetweenWords).
   * Here, with the labels both components share, because it is a reading of the account: the editor says it on its sky line and sets it
   * in the shapes' form, the reader puts it on a chip of the Assessment nest.
   */
  starsBetween: {
    /** The sky line's clause: `{group}` the group, `{verdict}` one of the five below, which say `{stars}` (the stars that passed, the
     * noticeable ones), `{n}` their number and `{area}` the square degrees the lights enclosed. */
    sky: string
    uninformative: string
    weak: string
    telling: string
    consistent: string
    inconsistent: string
    /** One star of such a list, `{name}` and `{mag}`, or `{mag}` alone for one without a name. */
    named: string
    unnamed: string
    /** The reader's chip, `{group}` the group, and its value: the verdict in a few words, the whole sentence a click away. */
    chip: string
    short: Record<"uninformative" | "weak" | "telling" | "consistent" | "inconsistent", string>
    /** The shapes' form: what the witness said of the stars between the lights of the group the shape is in, and its (?). */
    field: string
    said: { unsaid: string, none: string, seen: string }
    fieldHint: string
  }
  /** Names the nest holding what the hypotheses' evaluators make of the observation (see SightingHypotheses): Poher's matrix, the HVS
   * protocol. Beside the assessment's, not in it: an assessment rates the account, these weigh what could explain it. */
  hypothesisGroup: string
  hypotheses: {
    /** The chips' names, by evaluator: Poher's matrix by the version read (see PoherMatrix.VERSIONS). */
    poher: Record<"poher-1977" | "rr0-2026", string>
    hvs: string
    /** The phenomenon heading the matrix, with how many others score the same. */
    tied: string
    /** The matrix ruling out every phenomenon it knows. */
    allExcluded: string
    /** The protocol finding no hypothesis dominant. */
    noDominant: string
    /** The chips' tooltips: what the value is made of. */
    poherDetail: string
    hvsDetail: string
    /** The whole list a chip opens: the matrix's phenomena possible and ruled out, the protocol's hypotheses each with its score. */
    possible: string
    excluded: string
    hvsLine: string
    hvsLineNoPs: string
    /** The way from the unfolded HVS chip to the table it heads, element by element. */
    detail: string
    admissible: string
    notAdmissible: string
    dominant: string
  }

  color: string
  transparency: string
  halo: string
  /** How indistinct the observer said the object's edges were — see BaseShape.blur. */
  blur: string
  /** How dazzling the observer said it was — see BaseShape.brightness. */
  brightness: string
  shapeTitle: string
  /** objectSize/objectDistance's own placeholders — both say "as reported", the whole point
   * being that these are the observer's numbers, not the drawing's. */
  /** The observation's own legal time zone — see SightingEvent.utcOffsetHours. */
  utcOffset: string
  /** Kept short: it shares its row with the Record button (see template's .record-row), and a
   * long label pushed that row's own width past what the toolbar could give it. */
  /** Height of the cloud layer's base above the ground — see Weather.cloudBaseM. */
  cloudBase: string
  /** How high above the ground the observer was — see ObserverPose.elevationM. */
  elevation: string
  /** What the same pose field is called when the terrain's own height there isn't known, and the
   * altitude above sea level therefore can't be stated — see SummaryContext.groundElevationM. */
  heightAboveGround: string
  duration: string
  /** Label of the place-NAME field the Location group now leads with — account names a place,
   * it doesn't give coordinates (see engine/place/PlaceProvider.ts). */
  placeName: string
  /** Label of the field that keeps where the observer said they were, in their own words (see SightingEvent.placeSaid): what the place's
   * name and coordinates were worked out from, and what no search ever overwrites. */
  placeSaid: string
  latitude: string
  longitude: string
  heading: string
  pitch: string
  /** How fast the observer goes over the ground, shown only when faster than a walk — see SightingSummary.addLocation. */
  speed: string
  /** How far the instrument was tilted about its own line of sight — see ObserverPose.rollDeg. */
  roll: string
  /** How much the body holding the instrument moves the view at rest — see Sighting.sway. */
  sway: string
  swayTitle: string
  /** The search for the ghosts of the lens in a picture — see GhostSearchView. */
  referenceGhosts: string
  referenceFindGhosts: string
  referenceAnalysis: string
  referenceGhostsSearching: string
  referenceGhostsFound: string
  referenceGhostsFoundScaled: string
  referenceGhostsLow: string
  referenceGhostsNone: string
  referenceGhostsCropped: string
  /** What hides the ghosts found from the scene, and shows them again. */
  referenceGhostsHide: string
  referenceGhostsShow: string
  /** The speed of the film or sensor (see Sighting.iso), and how a device setting its own exposure read the light (see MeteringMode). */
  iso: string
  isoTitle: string
  metering: string
  meteringDevice: string
  meteringAverage: string
  meteringHighlights: string
  meteringTitle: string
  thermalGain: string
  thermalGainDevice: string
  thermalGainAuto: string
  thermalGainEqualized: string
  thermalGainManual: string
  thermalGainTitle: string
  thermalLevel: string
  thermalLevelTitle: string
  thermalSpan: string
  thermalSpanTitle: string
  thermalPolarity: string
  thermalPolarityDevice: string
  thermalPolarityWhite: string
  thermalPolarityBlack: string
  thermalPolarityTitle: string
  /** What the picture was taken through besides the lens, and what was on that glass — see LensStateJson. */
  lensGlass: string
  lensGlassNone: string
  lensGlassFilter: string
  lensGlassWindow: string
  lensGlassWindscreen: string
  lensDrops: string
  lensDropsTitle: string
  lensCondensation: string
  lensCondensationTitle: string
  lensDirt: string
  lensDirtTitle: string
  lensSheltered: string
  lensShelteredTitle: string
  /** The zenith of a moonless night at the place, mag/arcsec² — see Sighting.lightPollution. */
  lightPollution: string
  lightPollutionTitle: string
  observationTime: string
  observationEndTime: string
  /** The observer as a WHOLE, naming the chip that holds everything said about them — not
   * observerTitle, which names one field of theirs. Shared because both components box those
   * chips inside it, and only the editor has a tab strip to read the name off. */
  /** The box naming the summary's own chips, the description's short start among them; that chip's
   * label, and the label of the button that closes the whole description it opens. */
  /** How a doubt reads in a date said in words ("approximate", "uncertain", both), and the four seasons
   * a date can be known to be in ("Spring 2022"): what a date chip and the editor's date field share. */
  timeQualifierApproximate: string
  timeQualifierUncertain: string
  timeQualifierBoth: string
  timeSeasonSpring: string
  timeSeasonSummer: string
  timeSeasonAutumn: string
  timeSeasonWinter: string
  /** The boxes naming the other groups of chips in the player, which has no tab strip to read them off. */
  summaryGroups: Record<"observation" | "location" | "temporal" | "weather" | "sound", string>
  summaryGroup: string
  summaryDescription: string
  closeDescription: string
  observerGroup: string
  observerId: string
  observerTitle: string
  observerLastName: string
  observerFirstNames: string
  sightingId: string
  tags: string
  cloudCover: string
  /** The high, icy deck — distinct from the total cover, because it is the one ingredient the ice
   * halos need rather than a measure of how much sky was hidden. */
  highCloudCover: string
  cloudDarkness: string
  precipitationType: string
  precipitationNone: string
  precipitationRain: string
  precipitationSnow: string
  precipitationHail: string
  precipitationIntensity: string
  precipitationSize: string
  precipitationBounce: string
  puddles: string
  puddleEvaporation: string
  snowCover: string
  snowAccumulation: string
  snowMelt: string
  hailCover: string
  hailAccumulation: string
  hailMelt: string
  windDirection: string
  windSpeed: string
  storm: string
  /** The weather group's parts — a strip of handles inside it, one open at a time, like the groups
   * themselves: the clouds, what falls (with the storm — a present-weather event, like hail) and
   * what blows. */
  cloudsGroup: string
  precipitationGroup: string
  windGroup: string
  /** Which timbre the observer described, and the five values SOUND_KINDS offers — "none" being a
   * reported silence, not "unknown" (see Sound.ts). */
  soundKind: string
  soundNone: string
  soundHum: string
  soundWhistle: string
  soundRumble: string
  soundCrackle: string
  /** How loud it was — relative to what the observer could describe, never a dB figure. */
  soundVolume: string
  /** How deep or how sharp, shown alongside its own value in Hz. */
  soundPitch: string
  /** Label of the field naming an actual audio recording of the sound, when one exists. */
  soundSrc: string
  /** The decor kind added by the "+" button beside it — an aircraft crossing the sky is decor like
   * any other, just decor with a trajectory. */
  decorAircraft: string
  /** A being the observer reported seeing. Not "creature" and not "alien": the account says one
   * was there and says nothing about what it was, which is the whole of what may be asserted. */
  decorEntity: string
  /** Which set of lamps the selected decor object carries — see LightRig.ts. */
  decorLights: string
  /** How high above the observer the decor object sits. Zero for anything standing on the ground,
   * which is all ordinary scenery; an aircraft is the reason it exists. Setting it on an object
   * that has no trajectory gives it one, of a single instant — see SightingEditorElement.updateDecor. */
  decorAltitude: string
  /** The lens's focal length, in millimetres — shown for anything with a frame, and read-only when
   * the device's lens does not zoom. */
  focalLength: string
  /** What the same control says for an EYE, which has no focal length: how much of their
   * surroundings the observer took in, in degrees. */
  fieldOfView: string
  /** How far the lens was stopped down. Absent from the interface entirely for a device with no
   * diaphragm at all — an eye, a phone. */
  aperture: string
  /** How long the shutter stayed open, in seconds. */
  exposure: string
  /** How far away the lens was focused. Left empty it means at infinity, which is where a camera
   * pointed at the sky is — and what decides whether a sharp photograph bounds the object's
   * distance (see DepthOfField.ts). */
  focusDistance: string
  /** The label on the control for how steadily the crystals were falling. */
  iceCrystalAlignment: string
  rareIceCrystals: string
  /** The empty entry of that picker: an object with no lamps at all, which is most scenery. */
  decorLightsNone: string
  /** What the observation was made THROUGH — see Instrument.ts. Sighting data, unlike the view
   * above: it changes the geometry of every shape, so it belongs in the file. */
  instrument: string
  /** What was looked through at the playhead, when not the recording's own instrument (see ObserverPose.instrument), and the choice
   * that says it is. */
  poseInstrument: string
  poseInstrumentOwn: string
  /** What stood in front of the instrument — see Filter.ts — and the names of the choices, by Filters id. */
  filter: string
  filterNone: string
  filterSolarVisual: string
  filterSolarPhoto: string
  /**
   * The group of everything standing around the observer, and the dropdown listing it.
   *
   * "Environment", not "Decor": what goes in here is buildings, trees, streetlights, vehicles,
   * aircraft and OTHER OBSERVERES — the things that hid the object, that bound its distance by being
   * crossed, and that a viewpoint can be moved to. "Decor" named it as scenery, as though it were
   * there to dress the picture, when it is the half of the reconstruction that can put a number on
   * a metre.
   */
  decor: string
  decorBuilding: string
  decorTree: string
  decorShrub: string
  /** An animal of the place: a cow of the herd, the witness's dog (see DecorKind "animal"). */
  decorAnimal: string
  decorBridge: string
  decorWire: string
  /** One row of a cultivated field — see DecorKind's own "crop". */
  decorCrop: string
  /** One step of a terraced hillside — see DecorKind's own "terrace". */
  decorTerrace: string
  /** A heap of stones or earth — see DecorKind's own "mound". */
  decorMound: string
  /** A low dry-stone wall — see DecorKind's own "wall". */
  decorWall: string
  decorStreetlight: string
  /** A traffic light, the traffic's or a pedestrian's — see DecorKind's own "trafficlight". */
  decorTrafficLight: string
  /** A named summit of the relief — see DecorKind's own "peak". */
  decorPeak: string
  decorRoad: string
  /** The white bands of a pedestrian crossing — see DecorKind's own "crossing". */
  decorCrossing: string
  /** A road sign on its post — see DecorKind's own "roadsign". */
  decorRoadSign: string
  /** A ship — see DecorKind's own "ship". */
  decorShip: string
  /** A lamp of a room or a terrace — see DecorKind's own "lamp". */
  decorLamp: string
  decorVehicle: string
  decorObserver: string
  decorEast: string
  decorNorth: string
  decorHeading: string
  /** What colour a decor object is — see DecorObject.color. */
  decorColor: string
  decorLit: string
  decorTitle: string
  /** The three real dimensions of a decor object, in meters along its OWN axes (see DecorSize):
   * across it, along the way its heading faces, and up. Each field's placeholder shows what the
   * built-in shape measures on its own, so leaving one empty is visibly "nobody measured this"
   * rather than a blank. */
  /** The named moments of the account, edited with the observation they belong to — see
   * Milestone. The group heading, the picker, its label field and the sentence beside it. */
  milestones: string
  milestoneLabel: string
  milestoneNote: string
  /** The "+" button that names the moment at the playhead, and the bin that unnames one. */
  addMilestone: string
  deleteMilestone: string
  goToMilestone: string
  decorWidth: string
  decorLength: string
  decorHeight: string
  /** Which 3D model stands in for the built-in shape (see DecorModelRef) — the picker's own label.
   * The options come from whichever model catalogue is chosen in Data sources. */
  decorModel: string
  /** decorModel's own "no model, draw the built-in shape" option — the field's default. */
  /** The picker's first choice for a kind that has a default model (see DEFAULT_DECOR_MODEL), where the others say "no model". */
  /** Summary of the collapsed block holding the direct-URL escape hatch below: a model no
   * catalogue has yet. Collapsed by default because naming a file by hand, with the credit that
   * has to travel with it, is the rare case — see DecorModelRef.url. */
  decorModelAdvanced: string
  /** Under the decor's address block, when it shows a catalogue model. */
  /** Address of a glTF/GLB file to use directly, taking precedence over the picker above. */
  decorModelUrl: string
  /** The credit a directly-addressed model cannot be shown without — what it is, who made it,
   * under what licence, and where that can be checked (see DecorModelCredit). */
  decorModelTitle: string
  decorModelAuthor: string
  decorModelLicense: string
  decorModelSource: string
  /** Which side of the selected decor object the recording observer is positioned at, if inside it
   * at all — the select field's own label (see DecorObject.observerSide). */
  decorObserverSide: string
  /** decorObserverSide's own "not inside this object" option — the field's default/empty value. */
  decorObserverSideNone: string
  /** Shared by the window-opacity input labels AND decorObserverSide's own non-empty options —
   * both are the same DecorSide concept (relative to the object's own heading, not a compass
   * direction), so one set of labels covers both. */
  decorSideFront: string
  decorSideBehind: string
  decorSideLeft: string
  decorSideRight: string
  /** Vehicle-only DecorSide corners — a car's left/right side has 2 windows/seats each
   * (front-door, rear-door), not 1 — see DecorSide's own doc comment. Shown instead of
   * decorSideLeft/decorSideRight for that kind (see SightingEditorElement.syncDecorVisibility). */
  decorSideFrontLeft: string
  decorSideFrontRight: string
  decorSideBehindLeft: string
  decorSideBehindRight: string
}
