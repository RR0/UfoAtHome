import type { AircraftProblem } from "../../engine/traffic/AircraftProvider.js"
import type { AccountEvaluationMessages } from "../AccountEvaluationFields.js"
import type { BasisSourceMessages } from "../BasisInputElement.js"
import type { WitnessErrorMessages } from "./WitnessErrorMessages.js"
import type { EventsMessages } from "./EventsMessages.js"
import type { AroundMessages } from "./AroundMessages.js"
import type { CropsMessages } from "./CropsMessages.js"
import type { MapsMessages } from "./MapsMessages.js"
import type { TimelineTracksMessages } from "../TimelineTracks.js"
import type { SectionFoldMessages } from "../SectionFolds.js"
import type { InputFileMessages } from "../InputFileElement.js"
import type { PositionInputMessages } from "../PositionInputElement.js"
import type { SightingLabels } from "./SightingLabels.js"

/** Contract for `<rr0-sighting-editor>`'s user-visible label strings — implemented per language
 * under this directory (`SightingEditorMessages_en.ts`, `SightingEditorMessages_fr.ts`) and loaded
 * via `loadSightingEditorMessages`. */
export interface SightingEditorMessages extends SectionFoldMessages, TimelineTracksMessages, InputFileMessages, PositionInputMessages, SightingLabels {
  sectionIndex: string
  /** A passage of an interview is being linked to a value (see SightingEditorElement.pointSource): what to do, with the passage as {quote}. */
  /** Whether the place of an observation is certain, as its switch says it (see uncertainParts). */
  placeCertain: string
  placeUncertain: string
  pointValue: string
  pointCancel: string
  /** Said once linked, with the field's name as {field}. */
  pointDone: string
  /** The grip between the index of a group's sections and the section shown beside the render (see SectionFolds.indexIn). */
  resizeSectionIndex: string
  oval: string
  /** The "Polygon" preset button — a plain quad, the starting point for a freeform shape (see
   * Shape.ts's own createCustomPolygon doc comment). */
  polygon: string
  /** What the "+" of the shapes offers besides an oval and a polygon: shapes observers often describe, added as ordinary ovals and
   * polygons (see ShapeModel). */
  modelTriangle: string
  modelSaucer: string
  modelCigar: string
  modelChevron: string
  modelLight: string
  /** What a part of a model of several is called after the model's own name: "Saucer 3, dome". */
  modelPartDisc: string
  modelPartDome: string
  /** Right-click menu item, only enabled for a single polygon selection — see
   * SightingEditorElement.addVertexAtContextMenu. */
  addVertex: string
  /** Right-click menu item, only enabled when the click landed on a real vertex of a single
   * polygon selection with more than MIN_POLYGON_VERTICES points — see
   * SightingEditorElement.deleteVertexAtContextMenu. */
  deleteVertex: string
  /** addVertex/deleteVertex's own disabled title when the selection isn't a single polygon shape
   * (an oval, a multi-selection, or nothing selected at all). */
  notAPolygon: string
  /** deleteVertex's own disabled title when the polygon is already down to MIN_POLYGON_VERTICES
   * points — removing one more would stop being a real shape. */
  tooFewVertices: string
  shape: string
  /** A real width to TRY, in meters — one half of the authoring aid that puts an angle on the
   * canvas arithmetically instead of by eye (see SightingEditorElement.applySizeHypothesis). Not
   * something the recording keeps: the shape ends up with the angle, and these meters are
   * forgotten. */
  apparentWidth: string
  /** The two others of the one relation: what that angle is in metres at the distance the shape is
   * drawn, and that distance (see SightingEditorElement.applyDistance). */
  realWidth: string
  distance: string
  /** The shape's turn on the drawing, clockwise, in degrees; and what the field says of it when pointed at. */
  shapeRotation: string
  shapeRotationTitle: string
  /** Which of the three stays put while another is edited, and its four choices. */
  sizeLock: string
  lockNone: string
  lockApparent: string
  lockReal: string
  lockDistance: string
  /** Beside the apparent width: the same width counted in full Moons — the comparison a reader can
   * picture, and the quickest way to catch an object drawn ten times too big. */
  apparentSize: string
  /** utcOffset's placeholder: left empty, the time zone is approximated from the longitude. */
  utcOffsetPlaceholder: string
  /** Said after a bound when the real width shown in the field — what the drawing distance
   * implies — falls outside what the scene establishes. */
  realSizeOutside: string
  /** What the scene actually establishes about the object's real width, from the moments it was
   * declared to pass behind or in front of decor whose distance is known (see SizeEstimate) —
   * the only meters a recording can honestly produce. {min}/{max} are in meters. */
  realSizeBetween: string
  /** Same, when only a floor was established: it passed behind something, never in front of
   * anything. */
  realSizeAtLeast: string
  /** Same, when only a ceiling was established. */
  realSizeAtMost: string
  /** Nothing in the scene ever crossed this object's line of sight, so its real size is unknown —
   * said out loud rather than left blank, because "unknown" is the answer for most sightings and
   * a blank reads as a missing feature. */
  realSizeUnknown: string
  /** What a stated blur is worth as a distance, read back through the instrument's own thin-lens
   * geometry — the reverse of the depth of field this scene draws (see DepthOfField). */
  blurBound: string
  /** Why no bound can be read: the eye has no aperture to speak of, and a lens focused at a stated
   * distance blurs on both sides of it, which gives two answers rather than one. */
  blurBoundNoInstrument: string
  blurBoundNotAtInfinity: string
  /** The declared crossings cannot all be true of one rigid object — see
   * SizeEstimate.contradictory. */
  realSizeContradiction: string
  /** How far it was at the playhead's own instant, read back from the size's bounds (see SizeEstimate.distanceRangeAt). {min}/{max} are in
   * meters. */
  realDistanceHere: string
  /** The same, when only a floor or only a ceiling of the size is known: how far it was at least, or at most. */
  realDistanceHereAtLeast: string
  realDistanceHereAtMost: string
  /** What set a bound, as the inequality on distance it is: the decor it passed behind (or in front of), {what}; the instant, {when}; how far
   * that stood along the line of sight then, {distance}. */
  realBehind: string
  realInFront: string
  /** The button that withdraws a distance of the reader's own — the hypothesis of where the shape
   * is DRAWN, never the recording's (see PhenomenonDepth and SceneElement.setDistanceHypothesis) —
   * and its title, saying what comes back. */
  clearDistanceHypothesis: string
  clearDistanceHypothesisTitle: string
  /** Where the shape is drawn right now and why, one per DepthBasis. {m} is in meters. */
  depthStated: string
  depthHypothesis: string
  depthDerived: string
  depthBounded: string
  /** The same, when what it crossed only says it was further than something (behind it), or only nearer (in front of it). */
  depthBehind: string
  depthInFront: string
  depthConventional: string
  addShape: string
  deleteShape: string
  /** The external Play/Pause/Loop row's own labels — see SightingEditorElement's
   * syncPlaybackControls(). Copied verbatim from UfoMessages (UfoElement's own overlay toolbar,
   * hidden here in favor of this external row) for consistent wording. */
  play: string
  pause: string
  /** The playback row's sound: the same words as UfoMessages's, for the player's own button is hidden here with its controls. */
  mute: string
  unmute: string
  volume: string
  noSound: string
  noDuration: string
  /** The playback row's jumps between the marks under its bar — see TimelineMarks. */
  previousKeyframe: string
  nextKeyframe: string
  /** A tick's name under the pointer, then which track it belongs to. */
  keyframeMark: string
  shapesTrack: string
  /** The phenomenon's track while it is drawn as its bodies (the 3D view of the account). */
  bodiesTrack: string
  observerTrack: string
  weatherTrack: string
  soundTrack: string
  group: string
  ungroup: string
  /** Right-click menu item: copies the selected shapes, every keyframe of them, beside them — see SightingEditorElement.duplicateSelected. */
  duplicate: string
  bringToFront: string
  sendToBack: string
  contextMenuDelete: string
  /** Explains, via the disabled context-menu items' own title, why front/back/delete are all
   * disabled together — see showContextMenu(). */
  onlyOneShape: string
  /** Bring to front's own disabled title when the selected shape is already frontmost. */
  alreadyAtFront: string
  /** Send to back's own disabled title when the selected shape is already backmost. */
  alreadyAtBack: string
  /** Group's own disabled title when fewer than 2 shapes are selected. */
  needTwoShapesToGroup: string
  /** Ungroup's own disabled title when the selected shape isn't part of a group. */
  notGrouped: string
  /** Disabled title on the Name/Color/Transparency/Halo/source-dropdown/preset fields whenever
   * more than one shape is selected — see updateAppearanceFieldsDisabledState(). */
  multipleShapesSelected: string
  samplingRate: string
  /** The sampling field left empty: what the recording then does. {n}: the recorder's own pace. */
  samplingRateHint: string
  /** The playback counters' own titles. They name what each value is, and — when the observation
   * has a start time, so there are two readings to choose between — what clicking one does. */
  currentPosition: string
  switchToElapsed: string
  switchToClockTime: string
  durationPlaceholder: string
  /** Duration field title/tooltip when start+end are both given but too imprecise/mismatched to
   * derive an exact duration from — see sightingDurationBlockedReason. */
  durationImprecise: string
  /**
   * The button that writes the recording out to a file.
   *
   * "Save" — and its French "Enregistrer" — was the earlier answer, on the reasoning that a label
   * should name what a reader is DOING rather than the format it lands in. It named the wrong verb.
   * There is nowhere for this tool to save TO: no account, no document, nothing it can come back to
   * and reopen. What the button does is hand the reader a file to keep somewhere of their own, and
   * "export" is the word for that. "Enregistrer" was worse still in the editor of a RECORDER, where
   * it is also what one does to a recording.
   */
  export: string
  exportPlayback: string
  exportPlaybackHint: string
  playbackExported: string
  /** The buttons writing out what the recording holds geographically (see GeographicFigures), and what each says under it. */
  exportKml: string
  exportKmlHint: string
  exportGeoJson: string
  exportGeoJsonHint: string
  /**
   * The data the recording carries frozen beside it (see Snapshots): the title, its explanation, the choice of asking everything live, the
   * name of each group, what is said of one (`{date}` the day it was taken), and the button taking one again.
   */
  snapshotTitle: string
  snapshotHint: string
  snapshotLive: string
  snapshotRelief: string
  snapshotImagery: string
  snapshotRoads: string
  snapshotWater: string
  snapshotRailways: string
  snapshotCrops: string
  snapshotUpperAir: string
  snapshotMap: string
  /** The recording itself, first in the Files group's picker. */
  fileItemRecording: string
  /** The Files group's item that lists the modules (see ModulesPanelElement). */
  fileItemModules: string
  /** The recording's weather, in the Files group's picker. */
  fileItemWeather: string
  /** The recording's place, in the Files group's picker and the Location group's one of data. */
  fileItemPlace: string
  /** The recording's night sky, in the same pickers. */
  fileItemLightPollution: string
  /** The recording's scenery, in the same pickers. */
  fileItemDecor: string
  /** Where a weather no record gave comes from. */
  weatherStatedByObserver: string
  /** Before the file or address of an annex. */
  annexSource: string
  /** An annex kept inside the recording, as a data: URL. */
  annexStorageInline: string
  /** The accessible name of an annex's text. */
  annexEditorLabel: string
  /** Said when a file given as an annex is not one. */
  annexUnreadable: string
  snapshotTakenOn: string
  snapshotLiveState: string
  snapshotRefresh: string
  /** While a group is being taken: `{group}`, and `{done}` patches of `{of}`. */
  snapshotTaking: string
  /** A group whose source did not answer: `{group}`. */
  snapshotChanged: string
  snapshotFailed: string
  /** An annex the recording names and that could not be read: `{file}`. */
  snapshotMissing: string
  /** After an export with annexes: `{count}` of them, `{size}` the archive's. */
  snapshotExported: string
  /** The question asked once the scenery of a place has come: what to keep from now on, and what to go on asking live (see SightingEditorElement.offerToKeep). */
  keepOfferTitle: string
  keepOfferHint: string
  /** Keeps the groups checked. */
  keepOfferKeep: string
  /** Keeps none: everything goes on being asked live. */
  keepOfferLive: string
  /** The objects of the decor the survey gave, among what the question offers to keep. */
  keepOfferDecor: string
  /** What the editor says before a recording that names or locates a person leaves the author's hands (see IdentityGuard). `{value}` is what was found. */
  identityHint: string
  identityAsk: string
  identityLastName: string
  identityFirstNames: string
  identityNameInId: string
  identityNameInText: string
  identityAddress: string
  identityEmail: string
  identityPhone: string
  identityInitials: string
  identityKeep: string
  identityBack: string
  /** The case being edited: the picker of its recordings (accounts and readings), and its buttons. */
  /** The case with what was changed, as a zip. */
  importFile: string
  /** Whether the recording's text writes every keyframe whole, rather than only what changed since the one before; and why one would. */
  /** The fold of the chips that say what the recording states, `{n}` being how many there are. */
  paramSummaryTitle: string
  wholeKeyframes: string
  wholeKeyframesHint: string
  importUrlPlaceholder: string
  importError: string
  /** The one failure whose fix is not the reader's: the file is there and the address is right, and
   * what has to change is a header on somebody else's server. See SightingFetch for how a page
   * establishes this much and why the wording hedges. */
  importErrorCors: string
  /** A secure page may not fetch an insecure URL at all — the browser refuses before asking. */
  importErrorMixedContent: string
  /** Nothing answered: the host does not resolve, the machine is offline, something blocked it. */
  importErrorUnreachable: string
  /** The server answered, and said no. `{status}` is the code it gave. */
  importErrorStatus: string
  /** It arrived, and it is not a recording. */
  importErrorMalformed: string
  /** A file in a version of its format this engine does not read (see FormatVersion). `{found}` is the version it states, `{supported}` the newest read. */
  formatVersionError: string
  record: string
  stop: string
  /** Connects a reported result to the picker naming who produced it: "2 places found
   * {according} [Nominatim]". The pickers ARE the credits — see engine/source/DataSource.ts. */
  according: string
  sourceElevation: string
  sourceImagery: string
  /** The picker of a mesh of the place streamed instead of the relief and its imagery (Google's photogrammetry). */
  sourcePlaceMesh: string
  /** Under that picker: the surveys of the decor not drawn while the mesh is (see Sighting.placeMeshHides). */
  placeMeshHides: string
  placeMeshHidesHint: string
  /** Under that picker: a source that needs a key was chosen, and none typed. */
  placeMeshNoKey: string
  /** The service does not know the key (HTTP 400). */
  placeMeshKeyInvalid: string
  /** The service knows the key but refuses it this service from this page (HTTP 403). */
  placeMeshKeyDenied: string
  /** Any other refusal; {reason} is what the service said. */
  placeMeshRefused: string
  /** The label of the air traffic source picker: where the aircraft around the observer are read from. */
  sourceAircraft: string
  /** Under the flights a record gives: an aircraft nobody recorded is put in the decor, where it has its path (see addOwnAircraft). */
  aircraftOwnHint: string
  addOwnAircraft: string
  /** The choice, in a source picker, of the recording's own file rather than a source asked live (see Snapshots). */
  sourceFile: string
  /** The Sky group's tab of the aircraft a record says were around the witness. */
  aircraftGroup: string
  /** Its list: the head of each column, what a pointed row does, and what is said of a flight that cannot be aimed at or is not drawn. */
  aircraftFlightsColumns: { flight: string; distance: string; direction: string; height: string; altitude: string }
  aircraftFlightsIntro: string
  aircraftFlightAim: string
  aircraftFlightMarked: string
  aircraftFlightLater: string
  aircraftFlightAbsent: string
  aircraftFlightNotDrawn: string
  aircraftFlightUnknown: string
  /** The list's opening line when it holds only aircraft the recording declares in its decor. */
  aircraftFlightsDeclaredIntro: string
  /** The tag of an aircraft the recording declares, beside its name. */
  aircraftFlightDeclared: string
  /** What that tag means. */
  aircraftFlightDeclaredHint: string
  /** How the search stands. */
  aircraftLoading: string
  aircraftOutside: string
  /** The Aircraft part's line when the sky is entered by hand (see Sighting.skySources). */
  aircraftByHand: string
  aircraftNone: string
  /** Before the field of the reader's own key, for a source that needs one. */
  sourceKey: string
  /** The link to where such a key is had. */
  sourceKeyGet: string
  /** What is done with the key. */
  sourceKeyHint: string
  /** Why the source of the air traffic did not answer. */
  aircraftProblems: Record<AircraftProblem, string>
  /** That a paid source gives the track of only some of the flights it saw. {traced}, {seen}, {km}. */
  aircraftPartial: string
  /** What the page has spent so far on a paid source. {credits}. */
  aircraftCredits: string
  /** Before the picker of which kind of data a group's source picker is about. */
  sourceKind: string
  placeNamePlaceholder: string
  /** Placeholder of the observer's own words for the place (see SightingLabels.placeSaid). */
  placeSaidPlaceholder: string
  /** The (?) of that field: what it keeps, and that the name and the coordinates under it are worked out from it. */
  placeSaidHint: string
  /** Name of the field of the observer's words for the place, in the editor, where its basis ("déclaré") says they are theirs (the summary,
   * which has none, says it in its label: see SightingLabels.placeSaid). */
  placeSaidField: string
  /** Name of the field of the place the search found, whose basis says it was worked out ("déduit") (see SightingLabels.placeName). */
  placeNameField: string
  /**
   * Why the place's coordinates are what they are once a search found them: "derived", the qualified name the geocoder answered with,
   * resolved from what was searched. {query}, {name}, {source}, and {extent} (placeExtent, or nothing for a spot).
   */
  placeLocated: string
  /** How far the place found spreads, added to placeLocated when it is an area and not a spot. {km}. */
  placeExtent: string
  /**
   * Why the observer's own position is the centre of the place found, when the place is an area (a town, a plateau): "assumed", since the
   * observer was somewhere in it and nothing said where. {name}, {km}.
   */
  observerAtPlaceCentre: string
  /**
   * Why the Altitude field shows what it shows while the recording gives no altitude above the sea: the ground's height at the
   * observer's coordinates, read from a relief model, plus the height above it. {ground}, {source}, {height}.
   */
  altitudeDerived: string
  /** The button (and Enter) that runs the search. */
  searchPlace: string
  /** Label of the candidate list a search fills — a place name is often ambiguous, and only the
   * observer knows which one it was. */
  placeMatch: string
  placeSearching: string
  /** Completed in code with the number of candidates: "3 {placeMatchesFound}". Singular has its
   * own message rather than an "(s)" suffix — French and English disagree on where such a suffix
   * even goes, and "1 lieu(x) trouvé(s)" is nobody's language. */
  placeMatchFound: string
  placeMatchesFound: string
  placeNotFound: string
  /** The search itself couldn't be made (offline, HTTP error) — distinct from placeNotFound, the
   * same distinction the weather status line makes. */
  placeSearchFailed: string
  /** Tooltip on a time zone no country has ever placed on that longitude — "{solar}" is replaced
   * with the offset the meridian itself implies. See SightingEditorElement.updateUtcOffsetValidity. */
  /** A typed offset that no zone reads on the observation's day. */
  utcOffsetNoZone: string
  utcOffsetImplausible: string
  utcOffsetInconsistent: string
  /** The zone picker's first entry: no zone, type the offset yourself. */
  timeZoneManual: string
  /** Tooltip on the Altitude field once the ground's own height is known — it says what the number
   * is measured from, which is the whole point of anchoring it. */
  altitudeAboveSeaLevel: string
  /** Shown beside Altitude: the ground's own height there. "{m}" is replaced with the metres. */
  groundAt: string
  headingPlaceholder: string
  /** Custom-validity message shown when an observation start/end field's text isn't EDTF
   * (see parseEdtfTime) — see SightingEditorElement.applyEdtfTimeInput. */
  edtfInvalid: string
  /** Shared placeholder for both the start and end EDTF text fields. */
  edtfPlaceholder: string
  /** `title` tooltip spelling out EDTF syntax by example, shown on the observation-start field. */
  observationTimeHint: string
  /** Same as observationTimeHint but for the observation-end field (its own example time). */
  observationEndTimeHint: string
  /** aria-label on the Oval/Polygon preset button group. */
  presetsGroupLabel: string
  description: string
  tagsPlaceholder: string
  weather: string
  /**
   * The group holding what was actually seen.
   *
   * "Phenomenon", not "Shape": a shape is one of the things stated in here, beside the colour, the
   * halo, the brilliance, the blur, the apparent size and the sound of it — and the group can hold
   * several shapes at once, a craft and its trailing flame being two. Naming the whole after one of
   * its fields said the group was about drawing, when what it is about is the thing the observer
   * saw. The word inside it stays "shape", because that is what a drawn outline is.
   */
  shapeGroup: string
  /** The group of the events of the sky (see SkyEventsJson). */
  sky: string
  /** The gear of a group whose data comes from somewhere, and the title of what it opens: where each kind of the group's data is read from. */
  dataSources: string
  /** Summary of the group holding what the sighting sounded like — see SoundTrack.ts. */
  soundGroup: string
  /** The header: what kind of editor this is, its one save button, and the line saying whether what is shown is saved. */
  /** The ✕ of every window: what it does, said to whoever cannot see it. */
  close: string
  editorKicker: string
  /** What the window of a value's basis says of what that value rests on (see BasisInputElement): the same words of an observer's values
   * and of an event's parameters. */
  basisSource: BasisSourceMessages
  /** What the editor says of the errors an observer's values may hold (see WitnessErrorView). */
  witnessError: WitnessErrorMessages
  /** The events panel (see EventsPanel). */
  events: EventsMessages
  /** The words of what was around the observer (see AroundPanel). */
  around: AroundMessages
  /** The words of the state of the fields (see CropsPanel). */
  crops: CropsMessages
  /** The maps and images the recording brings to the witness's map (see MapsPanel). */
  maps: MapsMessages
  /** The button that lays the tracks out under the scene, and folds them back. */
  expandTracks: string
  /** The grip under the scene: what dragging it does. */
  resizeScene: string
  /** Said over the scene while its view is turned by a drag: what Alt does to the key it sets (see ObserverKeyframe.viewOnly), and that it
   * does it while held. */
  viewDragHint: string
  viewDragHintHeld: string
  /** The recording is not saved, and why: "{reasons}" the reasons below, joined. */
  saveRefused: string
  /** An id of several things of the recording: {id}, and {kinds} what has it. */
  duplicateId: string
  /** An event about nothing: {n} its number, {kind} what it is, {id} whom it says. */
  unknownWho: string
  /** What an id of the recording can be the id of (see RecordingActors). */
  actorKinds: Record<"observer" | "shape" | "group" | "body" | "decor", string>
  collapseTracks: string
  /** What the scene says over itself while a field it shows is edited (see SceneFieldOverlay): the tilt's horizon, the field of view, the wind. */
  overlayHorizon: string
  /** The way the view faces while a drag turns it: its degrees and the point of the compass. */
  overlayHeading: string
  overlayFov: string
  overlayWind: string
  /** The title of each section of a panel, in capitals (see the form-section blocks of sightingEditorTemplate). */
  sectionIdentity: string
  sectionProfile: string
  sectionTestimony: string
  sectionVision: string
  sectionPerception: string
  sectionPosition: string
  sectionGaze: string
  sectionNightSky: string
  sectionPeriod: string
  sectionSurvey: string
  sectionHeard: string
  sectionSoundRecording: string
  sectionPicture: string
  sectionPose: string
  sectionShapes: string
  sectionAppearance: string
  sectionSize: string
  sectionPath: string
  save: string
  /** The header's title of a recording that says neither where nor when, nor has an identifier yet. */
  stateNew: string
  /** The sentence under each section's title, saying what it is for. */
  panelIntroObservation: string
  panelIntroObserver: string
  panelIntroTemporal: string
  panelIntroDecor: string
  panelIntroWeather: string
  panelIntroShape: string
  panelIntroSound: string
  panelIntroReference: string
  panelIntroFile: string
  /**
   * The group holding when the observation happened.
   *
   * "Moment" rather than "Date/time", which named two form fields; the group holds a start, an end,
   * a duration and the observer's own time zone, and what all four are for is fixing the instant the
   * sky is computed at.
   */
  temporalGroup: string
  /** The group that shows the recording as text, and where it is loaded from and exported. */
  fileGroup: string
  /** Said while the text editor, a chunk of its own, is being fetched. */
  fileLoading: string
  /** Asked when an edit of the text touches the weather the editor reads from a record: `{source}` names the record. */
  weatherEditedAsk: string
  weatherEditedStop: string
  weatherEditedKeep: string
  /** What a screen reader calls the text editor. */
  fileEditorLabel: string
  /** The search panel of the text's editor, in this language: CodeMirror's own English words, each by its translation. */
  fileSearchPhrases: Record<string, string>
  /** The four states of doubt (see parseEdtfTime) that a whole value can have, offered beside the native
   * picker so that "around 05:00" needs no text mode. */
  timeQualifierExact: string
  /** Title of the switch between the native picker and the EDTF text field — the picker cannot
   * state a bare year, a month, or a time without a date. */
  durationPrecise: string
  durationIso: string
  durationModeTitle: string
  durationInvalid: string
  durationHelpTitle: string
  /** One line per line of the string. */
  durationHelpLines: string
  /** Shown after a duration that was not stated exactly, in brackets: the length the simulation is played at. */
  durationChosen: string
  reconstructions: string
  addWitnessReading: string
  accountView: string
  /** Whether the shapes are drawn as outlines beside the bodies, to read them against what the observer drew. */
  accountIntro: string
  witnessIntro: string
  authorIntro: string
  readingIntro: string
  sectionBodies: string
  comparePrefix: string
  accountLink: string
  accountCompareHint: string
  datePrecise: string
  dateEdtf: string
  dateHelpTitle: string
  /** One line per line of the string. */
  dateHelpLines: string
  edtfModeTitle: string
  /** The tab of the observer's own group: who saw it (the rest of the editor says "observer", see SightingLabels.observerGroup). */
  observerTab: string
  observationGroup: string
  /** Label of the checkbox that decides whether the weather fields are looked up from a real
   * record (checked, and then read-only) or stated by the observer (unchecked, and then never
   * overwritten) — see SightingEditorElement.inferWeather. */
  /** Why the weather fields are unavailable mid-playback: the instant they would be written at is
   * moving, and the next tick would overwrite the field being dragged. */
  weatherWhilePlaying: string
  weatherInferred: string
  /** That checkbox's tooltip, where the reasoning actually fits. */
  weatherInferredTitle: string
  /** Shown while the lookup is in flight. */
  weatherLookingUp: string
  /** The sighting doesn't yet say where or exactly when — nothing to look up yet. */
  /** These three mark the words that lead to the field to fill as `[words](date)` or `[words](place)` (see SightingEditorElement.linkedMessage). */
  weatherNeedsDateAndPlace: string
  /** Same, said when only the date is lacking: the one thing to fill in is named, not both. */
  weatherNeedsDate: string
  /** Same, said when only the place (its coordinates) is lacking. */
  weatherNeedsPlace: string
  /** Asked, and no record covers that place and date (nothing exists before 1940). */
  weatherNoRecord: string
  /** The lookup itself couldn't be made (offline, HTTP error) — deliberately distinct from
   * weatherNoRecord: one is a fact about the sighting, the other isn't. */
  weatherLookupFailed: string
  /** The night sky's figure read from the atlas, and the three ways that can fail to happen — see
   * SightingEditorElement.lookUpLightPollution. {artificial} is the towns' share in µcd/m². */
  lightPollutionLookingUp: string
  lightPollutionFound: string
  lightPollutionNatural: string
  /** Along the way of an observer who moves, the brightest and darkest skies the atlas gave, and how many readings changed it — see LightPollutionTrack. */
  lightPollutionAlong: string
  lightPollutionOutside: string
  lightPollutionFailed: string
  /** The observation predates the atlas: {year} is the observation's, {atlasYear} the atlas's. */
  lightPollutionTooEarly: string
  soundSrcPlaceholder: string
  /** The Pictures group — pictures of the place laid over the scene, see SceneReference. */
  referenceGroup: string
  reference: string
  referenceTitle: string
  referenceSrc: string
  referenceSrcPlaceholder: string
  referenceKind: string
  referencePhoto: string
  referencePanorama: string
  filmStock: string
  filmStockAny: string
  filmStockNotYet: string
  filmStockNoLonger: string
  referenceVideo: string
  referenceVideoT: string
  referenceVideoFrom: string
  referenceVideoTo: string
  referenceVideoRate: string
  referenceRemoveKey: string
  referenceCredit: string
  referenceCreditUrl: string
  /** The instant of the timeline the picture was taken at, for one taken during the observation. */
  referenceT: string
  /** Whether somebody drew on the picture — see SceneReference.drawing. */
  referenceDrawing: string
  referenceOpacity: string
  referenceHeading: string
  referencePitch: string
  referenceRoll: string
  referenceFov: string
  /** Copies the observer's pose at the playhead into the picture's registration. */
  referenceUsePose: string
  addReferenceUrl: string
  addReferenceFile: string
  deleteReference: string
  /** Under the fields, once a file has been embedded: how much it weighs, and that an address
   * would have been lighter — {kb} is the size in kilobytes. */
  referenceEmbedded: string
  /** Under the fields when the picture's bytes could not be had, by why (see PictureFailure): its site does not answer, does not let
   * other sites read it, answered with an error ({status}), or sent something that is not a picture. */
  referenceUnreachable: string
  referenceNotShared: string
  referenceNotFound: string
  referenceNotPicture: string
  referenceNotVideo: string
  /** Under the picture's fields while its group is open: what the pointer does on the canvas now
   * — see SightingEditorElement.canvasMode. */
  referenceRegisterHint: string
  /** Landmark prompts, {n} being the landmark's number — the point on the picture first, then the
   * same point in the render. */
  referenceLandmarkPicture: string
  referenceLandmarkScene: string
  referenceLandmarkOffPicture: string
  referenceNotLoaded: string
  /** After a fit: how many landmarks and how well they agree, {n} and {deg}. */
  referenceLandmarksFit: string
  /** The landmarks list of the Pictures group: its label, the button that arms the next two clicks
   * to name one, the delete button, and the name field with its examples. */
  referenceLandmarks: string
  addReferenceLandmark: string
  deleteReferenceLandmark: string
  referenceLandmarkLabel: string
  referenceLandmarkLabelPlaceholder: string
  /** Copies the picture's registration into the observer's pose at the playhead, as a measurement. */
  referenceAdoptPose: string
  /** The provenance written with it — {title}, {n} landmarks, {deg} of residual. */
  referenceAdoptRationale: string
  /** The street-level pictures lookup (see PanoramaxPictures): the button, the wait, the empty
   * answer with {m} the radius searched, the failure, the Add button, one entry ({distance},
   * {bearing}, {date}, {panorama}), the 360° suffix, and the title such a picture gets. */
  referenceStreetSearch: string
  /** Why street-level pictures cannot be looked for: the recording has no place yet. */
  referenceStreetNoPlace: string
  referenceStreetSearching: string
  referenceStreetNone: string
  referenceStreetFailed: string
  referenceStreetAdd: string
  /** Investigator's lines imported from a KML/KMZ file (see InvestigatorTrace): the file field, the
   * dropdown, the delete button, the editable name and source, what an import says — {n} traces
   * read from {name}, and {what} left out — and what each kind is called in the dropdown. */
  traceImport: string
  /** What `traceImport` leaves out, in its (?). */
  traceImportHint: string
  trace: string
  deleteTrace: string
  traceTitle: string
  traceSource: string
  traceImported: string
  traceSkipped: string
  traceNone: string
  traceFailed: string
  traceKindPoint: string
  traceKindLine: string
  traceKindPolygon: string
  referenceStreetItem: string
  referenceStreetPanorama: string
  referenceStreetTitle: string
  /** The whole "what else was in that sky" line, into which {parts} drops one clause per candidate
   * — a meteor shower, a comet, both. The prefix lives here and nowhere else, so two candidates on
   * one night read as one statement about the sky rather than as two competing announcements. */
  skyLine: string
  /** Title of the button that unclamps the weather-record and sky lines. */
  skyDetails: string
  skyDetailsHide: string
  /** What else was in that sky, from the date and the place alone — see MeteorShowers.ts.
   * {name} is the shower, {rate} how many an observer would really have seen per hour, {altitude}
   * the radiant's HEIGHT above the horizon and {bearing} the compass point it stands in, WITH its
   * own preposition (see Compass.towards — in French that depends on the point, not the sentence).
   * Both are needed and both must be named: a lone "77 degrees" beside a sky reads as either. */
  skyShowerActive: string
  /** Same, for a shower whose radiant had not risen: it cannot have produced anything, which is
   * worth saying as loudly as the opposite. */
  skyShowerBelowHorizon: string
  /** No shower running at all on that date — but never an empty sky: {sporadic} is the sporadic
   * background, the meteors that belong to no stream and fall on every night of the year. */
  skyNothingActive: string
  /** How faint a star that sky allowed, for a observer's own eyes — {limit} the magnitude. First on
   * the line because every other clause on it is settled against this number. */
  skyStarsEye: string
  /** The same threshold for a recording made through something other than an eye, when the device
   * reached FURTHER: {limit} what it recorded to, {device} its name, {gain} how many magnitudes
   * past the eye, {eye} what the observer standing beside it saw. Both figures, always — the gap
   * between them is the whole reason a photograph is worth arguing about. */
  skyStarsDeeper: string
  /** And when it reached less far, which is the commoner case and the more surprising one: a
   * snapshot camera records fewer stars than the person holding it could see. Same four values. */
  skyStarsShallower: string
  /** Appended when the instrument outran the shipped star catalogue — {catalogue} where the data
   * stops. A limit of this project and not of the photograph, and said as such. */
  skyStarsCatalogue: string
  /** A sky so bright that not even the brightest star clears the threshold — daylight, mostly.
   * States it as an absence rather than offering a negative magnitude nobody can read. */
  skyStarsNone: string
  /** The date or the place is missing, so nothing can be worked out — distinct from "there was
   * nothing", the same way the weather distinguishes the two. */
  skyUnknown: string
  /** The sky line's clause for a sky entered by hand, in place of the meteors and satellites the sources would add. */
  skyByHand: string
  /** The box of the Sky group that lets the sources add to the sky (see Sighting.skySources), and what it says it does. */
  skySources: string
  /** The word that takes the place of {sources} in skySources: a link to where the sources are chosen (the Sky group's gear). */
  skySourcesWord: string
  skySourcesHint: string
  /** Jumps the playhead to the next meteor of the shower and turns the observer to face it. Stating
   * that a shower was running without offering this is half a feature: a one-second streak
   * somewhere in sixty degrees of sky is not findable by hand. */
  showMeteor: string
  /** What the sky buttons say instead while disabled: nothing of that kind clears the ground and the
   * sky's own brightness during the recording. */
  noMeteor: string
  noComet: string
  noNova: string
  noSatellite: string
  noFireball: string
  /** A naked-eye comet standing in that sky — see Comets.ts. {name} is the apparition, {magnitude}
   * how bright the light curve makes it that night, {altitude} its HEIGHT above the horizon,
   * {bearing} the compass point with its own preposition, {tail} how many degrees of sky its tail
   * covered from there. */
  skyComet: string
  /** Same, for an apparition with no recorded tail length — half the catalog. Saying nothing about
   * the tail is the point: there is no figure for it, so there is nothing to state. */
  skyCometNoTail: string
  /** A comet that was there and had not risen. The same negative the meteor showers make, and
   * worth as much. */
  skyCometBelowHorizon: string
  /** A comet standing very close to the Sun, which is how several of these reached their recorded
   * peak. {elongation} is how many degrees from it — and the clause stops there rather than
   * concluding, because the conclusion is not the same for every comet: an ordinary one two degrees
   * from the Sun is lost in the glare, and Ikeya-Seki at magnitude -9 was seen there in broad
   * daylight by people who blocked the Sun with a hand. The scene's own visibility rule decides
   * whether it is drawn; this line states the geometry that decision rests on. */
  skyCometInDaylight: string
  /** A nova or supernova whose recorded light curve covers that night and that was bright enough
   * for the naked eye — see Novae.ts. {name} is the eruption, with no article (French supplies it),
   * {magnitude} its brightness interpolated from the record, {altitude} and {bearing} as for the
   * comet. Stated as a new star, which is what a observer would have taken it for if they noticed it
   * at all. */
  skyNova: string
  /** The same, for one that had not risen, or never rises from there: SN 1987A from Europe. */
  skyNovaBelowHorizon: string
  /**
   * What ice crystals could have put beside the Sun or the Moon — see IceHalos.ts.
   *
   * Stated whether or not anything is drawn, and that is the point of it. A display that silently
   * fails to appear leaves a reader adjusting sliders and guessing; a line that says "no ice cloud,
   * so no halo" tells them which of the ingredients is missing. {forms} is every form the geometry
   * allowed at that source height — which is most of what the line is for, since which of them a
   * given sky shows is the whole question.
   */
  skyOpticsPossible: string
  /**
   * What the crystals were assumed to be doing, appended to the list of forms.
   *
   * The one weather quantity in this whole project that is STATED rather than looked up, and the
   * line says so rather than letting a reader take it for another reading (see
   * Weather.iceCrystalAlignment). It is also the answer to the question the forms list raises: why
   * a sky with the same cloud in it shows a bare ring one hour and six forms the next.
   */
  skyOpticsAlignment: string
  /** One name per form, each with the angle IceHalos derives for it where it has one. Separate
   * strings rather than one built by code, because a language decides for itself whether a form is
   * "a 22° halo" or "un halo à 22°" and where the number goes. */
  skyOpticsHalo22: string
  skyOpticsHalo46: string
  skyOpticsParhelia: string
  skyOpticsTangentArc: string
  skyOpticsParhelicCircle: string
  skyOpticsCircumzenithal: string
  skyOpticsCircumhorizontal: string
  skyOpticsPillar: string
  /** A device the recording names although its own dates exclude it — offered anyway, and said to
   * be out of period rather than dropped: dropping it would silently re-instrument a account.
   * {name} is the device's own name. */
  instrumentOutOfPeriod: string
  /** The headings the instrument picker groups by (see Instruments.CATEGORIES). */
  instrumentCategoryEye: string
  instrumentCategoryCamera: string
  instrumentCategoryDslr: string
  instrumentCategoryPhone: string
  instrumentCategoryVideo: string
  instrumentCategoryBinoculars: string
  instrumentCategoryTelescope: string
  /** Why a choice is greyed: {year} is the observation's, {from}/{to} the device's own dates. */
  instrumentNotYetOnSale: string
  instrumentNoLongerOnSale: string
  /** Why a filter is greyed in front of the chosen instrument (see Filter.usableWith). */
  filterNotForInstrument: string
  /** The two units the focal row switches between. */
  unitMillimetres: string
  unitDegrees: string
  /** Beside a focal length: the field of view it gives on that device, {deg} in degrees. */
  fieldOfViewReadout: string
  /** No ice cloud at all, so none of it could have happened. The commonest answer. */
  skyOpticsNoIce: string
  /** Ice above, but a lower deck between it and the observer. */
  skyOpticsHidden: string
  /** How the two messages above name whichever light source is making the display — the Sun by day,
   * the Moon by night. Separate strings because French wants "du Soleil" and "de la Lune". */
  skyOpticsSun: string
  skyOpticsMoon: string
  /**
   * What falling water could have put opposite the source — see Rainbows.ts.
   *
   * Said only when rain was reported, unlike the ice line: everybody knows whether it was raining,
   * so the clause exists to answer the question that rain RAISES rather than to list an absent
   * ingredient. {forms} is every bow that could have cleared the observer's own horizon.
   */
  skyBowPossible: string
  /** The same under a Moon, which is the version worth reporting: a moonbow is white to the eye,
   * needs a nearly full Moon, and is seen by people who did not know it could happen. {lit} is how
   * much of the Moon was lit. */
  skyBowMoon: string
  /**
   * The two diffuse glows of a dark sky, and — when there were none — which of the things that hide
   * them was in the way. Silent by day, because nobody needs telling there is no Milky Way at noon.
   */
  skyGlowBand: string
  skyGlowCone: string
  skyGlowZodiacalBand: string
  skyGlowMoon: string
  skyGlowTwilight: string
  /** The towns' glow held the sky up — see Sighting.lightPollution. */
  skyGlowTowns: string
  skyGlowNothingUp: string
  /** One name per bow, with the radius it stands at and how high its top reached — the height being
   * the number an account can be checked against, since it fixes how low the source was. */
  skyBowPrimary: string
  skyBowSecondary: string
  /** Rain, but the source too high for any bow to clear the horizon: the strongest negative in this
   * family, and the one that rules out a midday report outright. */
  skyBowSourceTooHigh: string
  /** Rain, but an unbroken deck between the source and it — the missing half of the famous
   * condition. */
  skyBowHidden: string
  /** Rain in the dark, with neither Sun nor Moon up to be bent. */
  skyBowNoSource: string
  /** Turns the observer to face the comet. Unlike a meteor it does not need seeking to: it was
   * there for the whole recording, and for weeks either side. */
  showComet: string
  /** Turns the observer to face the nova or supernova. Like the comet, it was there all night. */
  showNova: string
  /** A solar eclipse seen from here, partial or total: {percent}, {time} (the peak, or the start of totality), {duration}, {altitude}, {bearing}. */
  skyEclipsePartial: string
  skyEclipseTotal: string
  /** A full Moon markedly nearer or farther than its mean: {distance} km, {diameter}° across, {percent} wider or narrower. */
  skySupermoon: string
  skyMicromoon: string
  /** The full Moon of the lunation after Easter: {altitude}, {bearing}. */
  skyRedMoon: string
  /**
   * Real passes, from the element sets archived for that date (see TleArchive): how many satellites
   * crossed that sky lit and brighter than its limit during the observation, and the brightest of
   * them — {name}, {magnitude}, {altitude}, {bearing}, and {time} the observer's clock at its peak.
   * {count} is the number of such passes.
   */
  skySatellitePasses: string
  /** The same when exactly one satellite was bright enough, for the agreement of the verb. */
  skySatellitePassesOne: string
  /** Appended when some of those were Starlinks less than two months after their launch, flying low
   * and close together — the "train" that gets reported. {count} of them, launched on {date}. */
  skySatelliteTrain: string
  /** The element sets were there, and nothing lit crossed that sky brightly enough to be seen. */
  skySatellitePassesNone: string
  /** Inside the archive's span, but in a hole where no element set was recent enough to use. */
  skySatelliteElementsGap: string
  /**
   * The re-entries on record that could have been in this sky (see ReentryArchive): {list} is the
   * items below, joined.
   */
  skyReentries: string
  /** Appended to the list past three: {count} more. */
  skyReentriesMore: string
  /** One seen on record: {name}, {time} on the observer's clock, {place} it was seen from and its
   * {distance} from this observer, km. */
  skyReentrySeen: string
  /** One seen on record with no place: {name}, {time}. */
  skyReentryObserved: string
  /** Appended when that time is outside the observation: {minutes} away from it. */
  skyReentryOffset: string
  /** A prediction: {name}, {time} on the observer's clock, ± {hours}; where it fell is unknown. */
  skyReentryPredicted: string
  /** A decay day from the satellite catalogue: {name}, {date}; neither the hour nor the place known. */
  skyReentryDay: string
  /**
   * The fireballs a camera network recorded during the observation that were striking from here
   * (see FireballArchive): {count} of them, and the brightest — {magnitude} at its peak as seen from
   * here, {time} on the observer's clock, {altitude} degrees up {bearing}, {distance} km away,
   * triangulated by {stations} stations.
   */
  skyFireballs: string
  /** The same for exactly one. */
  skyFireballsOne: string
  /** Seeks to the brightest recorded fireball the timeline reaches, at its peak, and turns the
   * observer to it. The next press takes the next brightest. */
  showFireball: string
  /** Seeks to the brightest satellite pass the timeline reaches, at its peak, and turns the observer
   * to it. The next press takes the next brightest. */
  showSatellite: string
  /**
   * Whether anything in orbit could have been seen — see Satellites.ts. Stated only once the Sun
   * has set, since a satellite in a daylit sky is not a candidate for anything.
   *
   * {height} is how far above the observer the Earth's own shadow stood, which is the number the
   * whole verdict rests on and is worth showing rather than hiding behind a yes or no. {count} is
   * how many tracked objects were in orbit THAT MONTH — the wording says "that month" because the
   * catalogue is monthly, and claiming a figure for one particular night would be precision it does
   * not carry (see Satellites.trackedInOrbitAt).
   */
  skySatellitesLit: string
  /** Same, plus the classes of object that existed on that date: {eras}. */
  skySatellitesLitWith: string
  /** The negative, and the strong one: deep in the night the shadow stands thousands of kilometres
   * up and nothing in low orbit is lit, so a light crossing the sky then was not a satellite. The
   * count makes it concrete — of {count} objects up there, none of them lit. */
  skySatellitesShadowed: string
  /** Before Sputnik. The hardest coverage floor in the project, and worth saying plainly for the
   * many reports that predate it. */
  skySatellitesNotYet: string
  /**
   * Daylight, and something up there bright enough to be picked out of it anyway — which is a real
   * class of report rather than a technicality: an Iridium flare reached magnitude -8 and those were
   * genuinely watched in broad daylight.
   *
   * Everything in orbit is sunlit by day (the Earth's shadow is behind the observer, not above), so
   * what the clause states is the CONTRAST: {eras} are the classes that outshone that sky.
   */
  skySatellitesDaylight: string
  /** The same clause when {eras} names exactly one class. It exists because French agrees the verb
   * with the list — "la Station spatiale internationale POUVAIENT" is what a single template
   * produced — and no amount of care in the list formatter fixes a verb outside it. English needs
   * no such split and carries the same sentence twice. */
  skySatellitesDaylightOne: string
  /** Turns the observer to face the selected decor object — the only practical way to find an
   * aircraft in an otherwise empty sky. */
  lookAtDecor: string
  /** The accessible name/tooltip for the "+" button that adds a new decor object of whichever
   * kind decorKindSelect currently shows — placed right before that dropdown ("[+] [Kind ▾]"), a
   * plain "+" glyph rather than this text (see SightingEditorElement.addDecorBuildingButton), so
   * it's deliberately just "Add", not "Add decor" — the adjacent dropdown already says what's
   * being added. */
  addDecor: string
  deleteDecor: string
  /** The two buttons that step back and forward through what was edited, and their keys' hint. */
  undo: string
  redo: string
  /** Right-click menu item on a observer decor object that has a sightingUrl — loads that
   * recording (see SightingEditorElement.viewObserverAccount). */
  viewAccount: string
  /** Right-click menu item on the window picked on a building: the witness observes from it (see SightingEditorElement.observeFromWindow). */
  observeFromWindow: string
  /** The same item on the window the witness observes from, or anywhere on their building: they leave it. */
  /** The witness out of the building they observe from, {name} the building's: offered by the scene's menu wherever it is opened. */
  leaveBuilding: string
  /** viewAccount's own disabled title when the right-clicked observer has no sightingUrl set. */
  noObserverRecording: string
  /** Decor context menu's "Masks ▸" flyout trigger — the arrow itself is drawn by the menu's CSS, not
   * part of this translated string (see .submenu-label::after). Its submenu lists every
   * shape/source as a checkbox (see DecorObject.occludesSourceIds), which needs no translation of
   * its own since each entry is just that shape's own name/sourceId. */
  masks: string
  /** The Masks flyout's own line when the recording has no shape yet, so it never opens as an empty bar. */
  masksNone: string
  /** What the Masks flyout says of a body: whether this decor object stands in front of it, which the scene decides from where each stands. {share} is a percentage. */
  masksBodyFully: string
  masksBodyPartly: string
  masksBodyNot: string
  /** The window that shows the 3D models as pictures to choose one: its title, its close button, and the tooltip of the button that opens it. */
  modelPickerTitle: string
  modelPickerClose: string
  modelPickerChoose: string
  /** The window's form of a model at an address: its button, and what it says of a model that cannot be drawn yet. */
  modelPickerUse: string
  modelPickerIncomplete: string
  /** Button in the Observer group that adds a new "other observer" decor object (see
   * SightingEditorElement's addDecorObserverButton) — distinct from decorObserver, that dropdown
   * option's own (now-hidden) label. */
  addObserver: string
  /** What the Environment group says of the scenery it took from a survey by itself (see SurroundingsPlanter): `{trees}`, `{buildings}`, `{bridges}`, `{lines}`, `{source}`, `{radius}`. */
  surveyLabel: string
  /** The choice of the survey the scenery is taken from: its label, its tooltip (which says to whom the place is sent), and "none". */
  surveySource: string
  /** What the scenery of a survey is dated: "Surveyed: laser 2022-10-07, photo 2026-05-23." */
  surveyDated: string
  surveyLaserLabel: string
  surveyPhotoLabel: string
  surveyMapLabel: string
  surveyLampsLabel: string
  /** The warning when the scenery is later than the observation: {survey} and {observation} are dates. */
  surveyWarning: string
  /** The distance round the observer the survey is asked about: the label of a field in metres. */
  surveyRadius: string
  surveyRadiusTitle: string
  decorHistory: { removed: string, restore: string, title: string, help: string, date: string, source: string, sourceDate: string, save: string, remove: string, invalid: string, missing: string }
  woodlandLabel: string
  woodlandUnavailable: string
  surveySourceTitle: string
  surveySourceNone: string
  surveyBusy: string
  surveyDone: string
  surveyNone: string
  surveyKept: string
  surveyUnreachable: string
  /** The street lamps, traffic lights, crossings and signs of a place, which come from OpenStreetMap and often late: waited for, found ({lamps},
   * {signals}, {crossings}, {signs} are counts), not to be had for now, and the button that asks again. */
  surveyFurniturePending: string
  surveyFurnitureDone: string
  surveyFurnitureUnavailable: string
  surveyFurnitureRetry: string
  /** The account the recording is drafted from — the label above the textarea a reader pastes a
   * account into. Names the reader's gesture and not the machinery: what happens is that a
   * recording gets drafted from an account, and which service reads it is said by the credit
   * beside the button. */
  /** Placeholder in the Description textarea, which is the account a draft is read from. */
  narrativePlaceholder: string
  /** The label of the author's note to the assistant: directions, not testimony, never saved. */
  narrativeNote: string
  /** Its placeholder: what such a note says, by example. */
  narrativeNotePlaceholder: string
  /** The label of the documents handed over with the account: never saved either. */
  narrativeAttachments: string
  /** A draft in flight, thinking. */
  narrativeThinking: string
  /** A draft in flight, reading a page or a document: {page} is which. */
  narrativeReading: string
  /** A draft in flight, looking a place up or reading the ground there: {place} is the name or the coordinates. */
  narrativeLocating: string
  /** The heading of what the draft read as someone else's identification of the phenomenon. */
  narrativeReadings: string
  /** Those readings, added to the case beside the observation: {titles} names them. */
  narrativeReadingsAdded: string
  /** Those readings, read but not added, the observation being in no case: {titles} names them. */
  narrativeReadingsAside: string
  /** A reading the draft gave no title. */
  narrativeReadingUntitled: string
  /** A draft in flight, writing the recording. */
  narrativeWriting: string
  /** A draft in flight, correcting what the schema refused: {attempt} of {attempts}. */
  narrativeCorrecting: string
  /** The button that takes a document back: {name} is its file name. */
  narrativeAttachmentRemove: string
  /** Files of a type a draft cannot be read from: {names} are theirs. */
  narrativeAttachmentRefused: string
  /** The label before the picker of what drafts from the account — see NARRATIVE_SOURCES. */
  narrativeSource: string
  /** Why the button is disabled while a required setting of the provider is empty: {setting} is the
   * setting's own label, {source} the provider's name, so a reader is not left to guess whose key.
   * The settings themselves (a key, a workspace, a model) are described by each provider in both
   * languages — see NarrativeSetting — so that a new provider needs no message here. */
  narrativeNeedsSetting: string
  /** Why it is disabled with nothing to send — an empty account, or an empty correction. */
  narrativeNeedsAsk: string
  /** The button that reads the account and rewrites the rest of the recording from it. Names the
   * result rather than the gesture, and knowingly promises a little more than one press delivers:
   * what comes back is a first pass over what the account happens to state, and the timeline is
   * still drawn by hand. */
  narrativeDraft: string
  /** Cancels a draft in flight. */
  narrativeStop: string
  /** Shown while the call is out. A draft takes tens of seconds, which is long enough that silence
   * reads as breakage. */
  narrativeWorking: string
  /** What was written into the editor, {count} fields — a count and not just "done", because a
   * draft states only what the account states and the number is how much that turned out to be. */
  narrativeApplied: string
  /** When the account yielded nothing at all: a real answer, and one worth saying out loud rather
   * than leaving the reader to wonder whether the button worked. */
  narrativeUnchanged: string
  /** After a draft, the pages the assistant's reader was refused ({pages}: their short labels), and how to get past it. */
  narrativePagesClosed: string
  /** A page the site's own reader could not read ({pages}: their short labels), why ({reason}: one of narrativeUnreadReasons), and what
   * to do. An error when it stops the draft (nothing else to read), a warning beside the draft's result otherwise. */
  narrativePageUnread: string
  /** {reason} of narrativePageUnread, in plain words; {status} is the HTTP status. */
  narrativeUnreadReasons: { timeout: string, site: string, tooBig: string, notText: string, redirected: string }
  /** Heading over the values the observer themselves gave, whose justification is their own words. */
  narrativeStated: string
  /** Heading over the values worked out from what they said plus something checkable — the
   * rationale beside each is the working. */
  narrativeDerived: string
  /** Heading over the values chosen so the reconstruction would run at all, on nothing the observer
   * said. Shown FIRST of the three: this group is the to-do list, and burying it under forty quoted
   * values is how it stops being read. */
  narrativeAssumed: string
  /** Heading over what nothing could settle, not even a guess worth making. */
  narrativeGaps: string
  /** No key typed, or one the API refused. */
  narrativeErrorCredential: string
  /** Too many calls for the reader's own account, or too fast. */
  narrativeErrorRateLimited: string
  /** The service declined to answer at all. */
  narrativeErrorRefused: string
  /** An answer came back that is not a draft. */
  narrativeErrorMalformed: string
  /** Nothing answered. */
  narrativeErrorUnreachable: string
  /** The service refused the request and said why. {detail} is its own words, which name the field
   * to fill — see NarrativeErrorKind's "rejected" on why they are shown rather than translated. */
  narrativeErrorRejected: string
  /** The main observer's age AT THE TIME, not today. */
  observerAge: string
  /** The observer's birth date, which stays in step with their age then. */
  observerBirth: string
  /** What they did, in prose — never a level: banding occupations is each method's own argument
   * (see Account.observerOccupation). */
  observerOccupation: string
  /** How the account reached whoever wrote the recording — Ballester-Guasp's information-quality
   * scale grades a report by that, not by what it says. */
  accountSource: string
  /** The address of the recording's first source: where the account can be read as given. */
  accountUrl: string
  /** What `accountUrl` leaves out, in its (?). */
  accountUrlHint: string
  accountSourceUnknown: string
  accountSourceOnSite: string
  accountSourceInterview: string
  accountSourceTelephone: string
  accountSourceQuestionnaire: string
  accountSourceLetter: string
  /** Posted by the observer themselves on a social network or a forum. */
  accountSourceSocialMedia: string
  accountSourcePress: string
  accountSourceReport: string
  /** Whether the observer was gone back to after the first account. Three states: a report silent
   * about follow-up is not a report saying none happened. */
  accountFollowedUp: string
  /** What the evaluation methods read of the account beyond the fields above — see AccountEvaluationFields. */
  accountEvaluation: AccountEvaluationMessages
  accountUnknown: string
  accountYes: string
  accountNo: string
  /** Marks a field, and its panel's tab, that would answer a question nothing in the recording
   * does. Not an error: the observer said nothing, the author typed nothing wrong. */
  questionUnanswered: string
  /** Marks the one blank the reconstruction cannot be computed around, and the tab holding it.
   * Stronger than questionUnanswered because the consequence is: playback has no pacing. */
  durationRequired: string
  /** A panel's tab badge tooltip: how many of its questions this recording still answers none
   * of. {count} of them. */
  questionsUnanswered: string
  /** What a list says, before its "+", while it has nothing to pick (see ElementList): no decor, moment, picture, landmark, line, shape. */
  emptyDecor: string
  emptyMilestones: string
  emptyReferences: string
  emptyReferenceLandmarks: string
  emptyTraces: string
  emptyShapes: string
  /** The "+" of the pictures, after where the picture comes from. */
  addReference: string
  /** The observer list of the Observer group: the observer of this account, and the removal of another. */
  principalObserver: string
  deleteObserver: string
  /** What the observer fields hold, by example: the unit of an age, and occupations as one would write them. */
  observerAgeUnit: string
  observerOccupationExample: string
  /** What a few fields mean, said over them. */
  rollHint: string
  utcOffsetHint: string
  highCloudCoverHint: string
  cloudBaseHint: string
  windDirectionHint: string
  soundPitchHint: string
  brightnessHint: string
  blurHint: string
  apparentWidthHint: string
  realWidthHint: string
  objectDistanceHint: string
  sizeLockHint: string
}
