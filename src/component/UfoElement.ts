import { FormatVersion } from "../engine/persistence/FormatVersion.js"
import { html, css } from "./ufoTemplate.js"
import { SightingFetch } from "../engine/net/SightingFetch.js"
import { Instruments } from "../engine/instrument/Instrument.js"
import { ApparentSize } from "../engine/shape/ApparentSize.js"
import { SightingShapes } from "../engine/persistence/SightingShapes.js"
import { Magnification } from "../engine/instrument/Magnification.js"
import type { ShapeState } from "../engine/model/Keyframe.js"
import { Gait } from "../engine/place/Gait.js"
import type { GaitOffset } from "../engine/place/Gait.js"
import { resolveObserverPoseAt, Sighting, resolveSoundAt, sightingDurationMs, sightingTimeToMs, unmagnifiedPoseAt } from "../engine/model/Sighting.js"
import type { SightingTime } from "../engine/model/Sighting.js"
import { Player } from "../engine/playback/Player.js"
import type { PlaybackState } from "../engine/playback/Player.js"
import { CanvasRenderer } from "../render/CanvasRenderer.js"
import { LiveAudioOutput } from "../audio/AudioUnlock.js"
import { SightingAudio } from "../audio/SightingAudio.js"
import { PlayerIcons } from "./PlayerIcons.js"
import { Icons } from "./Icons.js"
import type { SceneFilmer, VideoButton } from "./VideoButton.js"
import type { FilmChromeAt, FilmOptions } from "./FilmChrome.js"
import { fromSightingJson, toSightingJson } from "../engine/persistence/sightingJson.js"
import type { SightingRecordingJson } from "../engine/persistence/sightingJson.js"
import { RecordingIssues } from "../engine/persistence/RecordingIssue.js"
import type { RecordingIssue } from "../engine/persistence/RecordingIssue.js"
import { RecordingCheck } from "../engine/persistence/RecordingCheck.js"
import type { FormatField } from "../engine/persistence/RecordingCheck.js"
import { resolveMilestoneAt, sortedMilestones, type Milestone } from "../engine/model/Milestone.js"
import { ExposureSampling } from "../engine/model/ExposureSampling.js"
import type { Shape } from "../engine/shape/Shape.js"
import type { SightingSound } from "../engine/model/Sound.js"
import { ShapeHandles } from "../engine/shape/ShapeHandles.js"
import { HostLocale, selectLocale } from "../i18n/locale.js"
import { SaidTexts, type SaidText } from "../engine/model/SaidText.js"
import { UFO_MESSAGES, UFO_SUPPORTED_LANGUAGES } from "./messages/index.js"
import type { UfoLanguage } from "./messages/index.js"
import { ObserverPath } from "../engine/place/ObserverPath.js"
import { resolveDecorPlacementAt } from "../engine/model/Decor.js"
import { geoToLocalMeters, localMetersToGeo } from "../render3d/terrain/GeoProjection.js"
import { fractionWithinBounds } from "../render3d/terrain/TileMath.js"
import { DecorInterest } from "../engine/model/DecorInterest.js"
import { PhenomenonBearings } from "../engine/place/PhenomenonBearings.js"
import type { SeenInSky } from "../engine/place/PhenomenonBearings.js"
import { ObserverMapRenderer } from "../render/ObserverMapRenderer.js"
import type { MapBackdrop, MapBackdropSource } from "../render/MapBackdrop.js"
import { ObserverMapPictures } from "../render/ObserverMapPictures.js"
import { StatedMaps, type StatedMap } from "../modules/providers/terrain/StatedMap.js"
import type { ObserverMapImage } from "../engine/model/ObserverMaps.js"
import type { PictureFailure } from "../engine/reference/PictureFetch.js"
import { MapSurroundings } from "../render/MapSurroundings.js"
import { ObserverMapView } from "../render/ObserverMapView.js"
import { MapTurn } from "../render/MapTurn.js"
import type { ObserverMapWitness, ObserverMapBearing, ObserverMapPhenomenon, ObserverMapMarker, ObserverMapDecor, ObserverMapTarget } from "../render/ObserverMapRenderer.js"
import { defaultImageryProvider } from "../render3d/terrain/defaultTerrainProviders.js"
import type { SnapshotMapImagery } from "../render3d/terrain/snapshot/ImageryAnnex.js"
import type { Snapshots } from "../engine/model/Snapshots.js"
import type { ImageryTexture } from "../render3d/terrain/ImageryProvider.js"
import type { GeoBounds } from "../render3d/terrain/GeoBounds.js"
import { ImageProjection } from "../engine/instrument/ImageProjection.js"
import { Viewing } from "../engine/instrument/Viewing.js"
import { ViewingMenu, ViewingPreferences } from "./ViewingMenu.js"
import type { InspectionScene, PlayerInspection } from "./PlayerInspection.js"
import type { UfoMessages } from "./messages/UfoMessages.js"
import { WitnessLinks, type CaseObservations } from "../engine/model/WitnessLinks.js"
import { CaseWitnesses } from "../engine/model/CaseWitnesses.js"
import { WitnessInitials } from "./WitnessInitials.js"
import { ActionMenu } from "./ActionMenu.js"
import { LongPress } from "./LongPress.js"
import { MapPanelFrame } from "./MapPanelFrame.js"
import { WITNESS_MENU_EVENT, type WitnessMenuDetail } from "./WitnessMenu.js"

/**
 * Vanilla Web Component (no framework/library) for read-only playback of a
 * recorded sighting — canvas + Play/Pause/seek only, no recording or
 * appearance-editing UI. This is the lightweight bundle meant for embedding
 * in real site pages (e.g. an rr0.org case dossier): a page that only needs
 * to *play* a sighting shouldn't have to download the Recorder engine,
 * SamplingClock, or appearance toolbar — see SightingEditorElement, which
 * composes this element (as a nested `<rr0-ufo>` in its own shadow DOM) for
 * the authoring/editing experience instead of duplicating the canvas/
 * playback machinery. SceneElement (`<rr0-scene>`) composes it too, for the
 * 3D-decor variant.
 *
 * All wiring happens in the constructor rather than connectedCallback: this
 * element only needs its own shadow DOM to exist (not to be connected to a
 * live document), which is exactly what lets SightingEditorElement/SceneElement
 * rely on `document.createElement(UFO_ELEMENT_NAME)` — synchronous
 * construction for an already-defined custom element — to get a
 * fully-usable instance (`canvasElement`/`renderer`/`sighting` all ready)
 * immediately, with no dependency on connection/upgrade timing. Only the
 * `src` attribute's auto-fetch is inherently attribute/connection
 * dependent, so that alone stays in connectedCallback/attributeChangedCallback.
 */
const EMPTY_SELECTION: ReadonlySet<string> = new Set()

/**
 * The attribute a page sets to say whether the map of where the observer stood starts OPEN:
 * present (or any value but "false") opens it, "false" keeps it closed.
 *
 * Absent, the recording decides: the map starts open when the observer went somewhere — drove,
 * walked, flew, far enough for a map to show it (see ObserverPath.travels) — and closed when they
 * stayed where they were, where a map says nothing the scene does not (dictated rule). The page's
 * own word always wins over that default.
 *
 * It decides the starting state, not whether the map exists: the button is there for every
 * recording that states a place, and a reader can always open or close it.
 *
 * Named the way `show-compass` and `show-labels` already are: a page deciding what its readers see.
 */
export const OBSERVER_MAP_ATTRIBUTE = "show-observer-map"

/**
 * The attribute a page sets to take the account's named moments (see Milestone) OFF the player.
 *
 * NEGATIVE, unlike every other attribute here, and that is deliberate: the marks and the caption
 * are the recording's own words about itself, so they belong wherever they exist. A page that wants
 * the picture alone — a hero image, a thumbnail, a page whose own prose already tells the story beat
 * by beat — has to say so.
 *
 * The button follows the same rule as the map's: it is there when there is something for it to
 * show, which for this means a recording that names at least one moment. Most name none.
 */
export const MILESTONES_ATTRIBUTE = "hide-milestones"

/**
 * A recording shown as one thumbnail among many, as the video sites list theirs: no controls, only a thin played bar along the bottom
 * edge, the time left in the bottom-right corner and the sound button in the top-right one. Hovering plays it, silent until asked;
 * leaving pauses it under its cover again, and the next hover goes on from where it stopped. A click is the page's: on a list, it opens the recording in a full player.
 */
export const MINIFIED_ATTRIBUTE = "minified"

export class UfoElement extends HTMLElement {
  static get observedAttributes(): string[] {
    return ["src", OBSERVER_MAP_ATTRIBUTE, MILESTONES_ATTRIBUTE, MINIFIED_ATTRIBUTE]
  }

  private readonly shadow: ShadowRoot
  private readonly stageElement: HTMLElement
  private readonly canvas: HTMLCanvasElement
  private readonly canvasRenderer: CanvasRenderer
  /** The screen-resolution layer over the picture, for what is drawn to be handled — see paintChrome. */
  private readonly chromeCanvas: HTMLCanvasElement
  private chromeRenderer?: CanvasRenderer
  private readonly chromeResizeObserver = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(() => {
    // A window onto the sky is as wide as the reader sees the picture (see Viewing): a player made larger shows a wider field, not a
    // bigger degree.
    if (this.applyViewing() || this.chromeDirty) this.refresh()
  })
  /** Whether the layer holds something that has to be cleared when nothing is to be drawn on it any more. */
  private chromeDirty = false
  private readonly tooltip: HTMLElement
  private readonly toolbar: HTMLElement
  private readonly issuesBox: HTMLElement
  private readonly issuesButton: HTMLButtonElement
  private readonly issuesPanel: HTMLElement
  private readonly playPauseButton: HTMLButtonElement

  private readonly fullscreenButton: HTMLButtonElement
  /** The picture's top-right row — see showToolbar. */
  private readonly cornerButtons: HTMLElement
  private readonly observerMapButton: HTMLButtonElement
  /** The pictures of the place: on or off, and how much of them shows — see SceneReference. The
   * reader's own choice, kept across recordings; the slider starts where the recording's first
   * picture asks until the reader moves it. */
  private readonly referencesButton: HTMLButtonElement
  private readonly tracesButton: HTMLButtonElement
  private tracesShownState = true
  private readonly referenceOpacityInput: HTMLInputElement
  private referencesShownState = true
  /** Set by whoever draws the scene when the account's shapes are not on show — an interpretation stands alone — so that they hit nothing. */
  accountHidden = false
  /** What is seen in the sky at an instant when it is not the account as recorded: a reading's bodies, or its variant of the account. Set by
   * the scene that draws them; undefined, or an answer of undefined, is the account. */
  seenInSkyAt?: (t: number) => ReadonlyMap<string, SeenInSky> | undefined
  /** The pictures' own views, for a recording with several: which show, and how much of each. */
  private readonly referenceViews = new Map<string, { shown: boolean, opacity: number }>()
  private readonly referencesMenu: HTMLElement
  private referenceOpacityTouched = false
  private readonly milestonesButton: HTMLButtonElement
  private readonly observerMapPanel: HTMLElement
  private readonly observerMapCanvas: HTMLCanvasElement
  private readonly observerMapRenderer: ObserverMapRenderer
  private readonly mapZoomInButton: HTMLButtonElement
  private readonly mapZoomOutButton: HTMLButtonElement
  private readonly mapFitButton: HTMLButtonElement
  private readonly mapBackdropSelect: HTMLSelectElement
  /** What part of the ground the reader has zoomed or dragged to — see ObserverMapView. */
  private readonly observerMapView = new ObserverMapView()
  /** A drag across the map, from the press that started it — undefined between drags. Only becomes
   * a drag past a few pixels, so a click that wobbles still goes where it was aimed. */
  private observerMapDrag?: { pointerId: number; startX: number; startY: number; lastX: number; lastY: number; moved: boolean }
  /** The click a finished drag releases is not a click on whatever it ended over. */
  private suppressObserverMapClick = false
  private observerMapImageryTimer?: ReturnType<typeof setTimeout>
  /**
   * Whether a click on bare ground of the map moves the observer there — set by the editor, which
   * is the only place the observer's position is the reader's to change. It hears it as an
   * `observerplace` event with the coordinate; a reader's player never offers it, since where the
   * observer stood is what the recording says, not something to be clicked elsewhere.
   */
  observerPlacing = false
  /** Whether the map also shows what only makes up the setting (see DecorInterest): to who edits it, not to who reads the account. */
  observerMapShowsSetting = false
  /** Whether the way the witness looks is up on the map, rather than north, and how it was last turned for that. */
  private observerMapFacesGaze = false
  private observerMapTurn = MapTurn.NORTH_UP
  private readonly seekInput: HTMLInputElement
  private readonly playbackFlash: HTMLElement
  private readonly milestoneMarks: HTMLElement
  private readonly citedMarks: HTMLElement
  /** With what shows the passage that cites it, when its host can (the interview opened beside): pressed, the mark goes there too. */
  private cited: { at: number, quote?: string, open?: () => void }[] = []
  private readonly milestoneCaption: HTMLElement
  private readonly timeStartLabel: HTMLElement
  private readonly timeEndLabel: HTMLElement
  /** What stands between the two counters: "/" or, for the time of day, a word (see updateTimeLabelTitles). */
  private readonly timeSeparator: HTMLElement
  /** The one shape the position and the length share, and the one thing to click to switch them. */
  private readonly timePill: HTMLElement
  private readonly muteButton: HTMLButtonElement
  private readonly volumeInput: HTMLInputElement
  private readonly controlsRow: HTMLElement
  private readonly momentsBox: HTMLElement
  private readonly momentsButton: HTMLButtonElement
  private readonly momentsCurrent: HTMLElement
  private readonly momentsMenu: HTMLElement
  private readonly moreButton: HTMLButtonElement
  private readonly controlsRight: HTMLElement
  private readonly seekSegments: HTMLElement
  private readonly seekDot: HTMLElement
  private readonly playerTitleBox: HTMLElement
  private readonly seekPreview: HTMLElement
  private readonly seekPreviewCanvas: HTMLCanvasElement
  private readonly seekPreviewTitle: HTMLElement
  private readonly seekPreviewTime: HTMLElement

  /** The observer's own path, rebuilt whenever the recording changes — undefined for a recording
   * that states no coordinates, which is what hides the map button entirely. */
  private observerPath?: ObserverPath
  /** The ground the map covers, fixed for the whole recording rather than recentred on the observer
   * every frame: a map that slides under a moving observer makes it impossible to see that they
   * moved, which is the one thing it exists to show. */
  private observerMapBounds?: GeoBounds
  /** The photograph, fetched at most once per recording and only once the reader asks for the map —
   * an embed nobody opens it on costs nothing. Stays undefined when the tiles cannot be had. */
  private observerMapImagery?: ImageryTexture
  /** Today's ground where the recording's own photograph does not reach, for who inspects the scene. */
  private readonly observerMapSurroundings = new MapSurroundings(defaultImageryProvider, () => {
    this.paintObserverMap(this.currentTime)
    // The map may have moved on while this was in flight.
    this.scheduleObserverMapImagery()
  })
  /** The ground the photograph was last asked for — the whole fitted box at first, then whatever
   * the reader zooms into once the one held is too coarse for it or does not reach that far. */
  private observerMapImageryBounds?: GeoBounds
  /** How wide the VIEW was when that photograph was asked for — what "zoomed far enough into it
   * that its pixels would show" is measured against, the ground asked for being wider than the view
   * once the map is zoomed (see loadObserverMapImagery). */
  private observerMapImageryViewWidth = 0
  /** A photograph is on its way: a second request for the same ground would only race it. */
  private observerMapImageryLoading = false
  /** The licence line the map has to carry — the provider's own while its tiles are shown, and what
   * says they are missing when they are not. */
  private observerMapImageryCredit?: string
  /** Whether the tiles were asked for and did not come. Kept apart from the credit above because
   * they are different kinds of line: one is a licence somebody is owed, the other is the map
   * saying what it is missing. Only the first can be moved somewhere else. */
  private observerMapImageryFailed = false
  /**
   * Set by a composing element that shows the licence line somewhere of its own — see
   * `<rr0-sighting>`, which lists it among the credits in its info panel.
   *
   * The licence has to be shown, not shown TWICE. A map whose 8-pixel footer repeats what the panel
   * beside it already says is spending the reader's smallest text on the one line they can read
   * elsewhere, and covering ground they came to look at. What stays on the map either way is
   * "aerial imagery unavailable": that is not a credit, it is the map explaining itself.
   */
  creditShownExternally = false
  /**
   * How far a reader has turned the view away from the pose, degrees — set by a composing element
   * (see SceneElement, which does the turning in 3D) so that what is painted over the scene turns
   * with it.
   *
   * The overlay is the observer's own field of view, so it has to follow the eye: leaving the
   * phenomenon painted at the same pixels while the world swings behind it is exactly the fault
   * BaseShape.aim was added to end, and a look-around must not bring it back.
   */
  private lookYawDeg = 0
  private lookPitchDeg = 0

  /** Whether the account's named moments are being shown — see MILESTONES_ATTRIBUTE. On unless a
   * page or a reader says otherwise, which is what a recording that took the trouble to name its
   * moments deserves. */
  private milestonesShown = true

  private currentSighting: Sighting = Sighting.create()
  /** The moments a reading of the recording on show names, while it is the one shown (see readingMilestones). */
  private milestonesOfReading?: Milestone[]
  /** What the last recording loaded had wrong with it — see reportIssues. */
  private issues: ReadonlyArray<RecordingIssue> = []
  /** What loading and the format's check found, without what the scene found since (see setSceneIssues). */
  private loadedIssues: ReadonlyArray<RecordingIssue> = []
  /** What the scene found as it played the recording: scenery its survey no longer gives (see SceneElement.requireLiveScenery). */
  private sceneIssues: ReadonlyArray<RecordingIssue> = []
  /** Counts loads, so a check that finishes after another recording was loaded is dropped. */
  private issueCheck = 0
  readonly liveAudioOutput = new LiveAudioOutput()
  /** The sighting's own sound (see SoundTrack), owned here rather than by SceneElement: it is part
   * of the recording, so it must be heard in the plain 2D embed too, not only in the 3D one that
   * happens to own the weather's audio. */
  private sightingAudio = new SightingAudio(undefined, this.liveAudioOutput)
  /** The reader's own player of the recording's sound, kept aside while it plays into a film instead (see hearInto). */
  private liveSightingAudio?: SightingAudio

  /**
   * Plays the recording's sound into `context`, as it plays to the reader while the recording runs, or back to the reader's speakers with
   * undefined: a film's sound (see VideoExport), made while this player stands paused and is moved from instant to instant.
   */
  hearInto(context: BaseAudioContext | undefined): void {
    if (context) {
      this.liveSightingAudio ??= this.sightingAudio
      this.sightingAudio = new SightingAudio(context)
    } else if (this.liveSightingAudio) {
      this.sightingAudio.dispose()
      this.sightingAudio = this.liveSightingAudio
      this.liveSightingAudio = undefined
    }
  }
  /** A sound being auditioned while paused (see previewSound), held rather than played and
   * forgotten: every repaint would otherwise silence it, and a repaint follows within a frame or
   * two of any edit on a real case page — which is precisely when a preview is asked for. */
  private soundPreview?: SightingSound
  private player: Player
  /** Off by default: a replay plays once and stops, and a page that wants a loop (a kiosk, a
   * background) turns it on through autoReplayEnabled. There is no button for it. */
  private loopEnabled = false

  /** Where playback stood before the click pair that a double-click is made of — see
   * restorePlayback. */
  private playbackBeforeClick?: { state: PlaybackState; time: number }
  private highlightedSourceIds: Set<string> = new Set()
  /**
   * Whether this overlay paints the shapes themselves, or only what edits them.
   *
   * A composing `<rr0-scene>` sets this false: it stands every phenomenon IN its three.js scene
   * (see PhenomenonSystem), where the decor's own depth hides it per pixel and the instrument's own
   * projection places it, and a flat copy painted here on top would put an unoccluded ghost over
   * the very thing that was meant to be hidden. What stays on this layer is the pointer's business
   * — selection handles, outlines, hit-testing — because an outline is an editing affordance and
   * belongs where the pointer works, whatever is drawn under it.
   *
   * A bare `<rr0-ufo>` keeps painting, as it always has: it has no scene to hand the picture to.
   */
  paintsShapes = true
  /**
   * Whether the observer's body is held perfectly still when they are not walking, rather than
   * swaying the way a living one does (see Stance). False for a replay; the editor sets it, since an
   * author lining a shape up on the scene needs the scene to hold still under the pointer.
   */
  steadyObserver = false
  /**
   * The fastest a replay may run for the observer's body still to move the view (see Stance): its
   * waves are a few tenths of a hertz in the observation's own time, so a replay run faster than this
   * turns them into a tremor.
   */
  private static readonly LIVE_BODY_MAX_RATE = 2
  /**
   * Whether the observer's body is held still at this moment: always in an editor, and in a replay
   * everywhere but while it plays at about its own pace. A body's sway belongs to the observation as it
   * goes by; dragged through, or run fast, it is a tremor that gets in the way of seeing the whole.
   * Derived each time and never recorded, so nothing in the file says it.
   */
  get steadyBody(): boolean {
    return this.steadyObserver || this.player.playbackState !== "playing" || this.player.effectivePlaybackRate > UfoElement.LIVE_BODY_MAX_RATE
  }
  /**
   * Whether the look is shown as the recording states it, without what a driver adds to it down the road (see DriverLook): in an editor that
   * is not playing, where an author sets that very look.
   */
  get statedLook(): boolean {
    return this.steadyObserver && this.player.playbackState !== "playing"
  }
  /**
   * Whether the selected shapes' handles are drawn at all. Off when the canvas is not editing
   * the shapes (see SightingEditorElement.canvasMode): a handle is a promise that dragging it
   * does something, and a promise the canvas is not keeping is worse than no handle.
   */
  selectionShown = true
  /**
   * Something else to draw over the finished picture, after the handles — what the editor shows
   * of the thing the canvas is editing when that thing is not a shape (a picture's own frame and
   * landmarks, see SightingEditorElement.paintPictureOverlay). Painted at every frame, so it
   * follows the observer's turn.
   */
  overlayPainter?: (renderer: CanvasRenderer) => void

  /** Set to false by composing elements that need the canvas's own click for something else
   * instead of toggling playback — see SightingEditorElement, which uses pointerdown/pointermove on
   * this same canvas to place shapes while recording. */
  enableClickToPlay = true
  /** The element the fullscreen button requests fullscreen on — defaults to this component's own
   * stage. SceneElement overrides this to its own (outer) stage, since fullscreening just the
   * nested <rr0-ufo>'s stage would hide the 3D backdrop canvas (a sibling outside it). */
  fullscreenTarget: HTMLElement
  /** Matches the template's baked-in English defaults until (if ever) loadLocaleMessages()
   * resolves a better match — see its doc comment. */
  /** Settles once the player has its words (see messages). */
  ready: Promise<void> = Promise.resolve()
  /** Its words, in the page's language (see loadLocaleMessages): none before, in no language, and every text waits for them. */
  private messages?: UfoMessages

  /** The sighting's real reported duration/start, cached by updateTimeLabels() so onFrame doesn't
   * recompute them every animation frame — see formatPosition, which turns a `Timeline` position
   * (ms since recording start) into what's actually displayed. */
  private realDurationMs: number | undefined
  private realStartMs: number | undefined

  /**
   * Whether the two counters read as a time of day or as time elapsed.
   *
   * Both are wanted, and which one is wanted changes with the question being asked. "The object
   * crossed the road at 17:50:12" is how a account is written and how it is checked against
   * anything else that happened that evening; "eight seconds in" is how a recording is discussed
   * while it is being edited. Deriving one from the other in one's head means holding the start
   * time and doing arithmetic on every glance.
   *
   * Clock time stays the default wherever there is one, which is what this element already did.
   */
  private showClockTime = true

  /** Bound once so document.removeEventListener (disconnectedCallback) can actually find it. */
  private readonly handleFullscreenChange = () => {
    this.updateFullscreenButton()
    this.updateMuteButton()
    this.fitScreen()
    // The whole screen is now the window, or a part of it again (see Viewing): the field follows even where the screen's shape does not.
    if (this.applyViewing()) this.refresh()
    // Entering or leaving fullscreen resizes the stage under the map, and a canvas whose backing
    // store stays at the old size comes back as a blurred enlargement of itself.
    this.resizeObserverMap()
  }

  /** Kept so the map follows any change of the stage's size, not only the two this element causes
   * itself: a responsive page column, a rotated phone, a sidebar opening beside the embed. */
  /** Keeps the row of buttons what fits: refitted when the player is resized, or when a button comes
   * or goes (a recording with no map has no map button). */
  private readonly controlsFitObserver = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(() => this.fitControls())
  private controlsMutations?: MutationObserver

  /**
   * Makes the row of buttons fit, by degrees, stopping at the first that does:
   * 1. everything showing;
   * 2. the right-hand buttons folded behind a chevron (the fullscreen button staying in sight);
   * 3. and the time reduced to the position, its length dropped — a clock reads "00:50:34 / 00:53:58",
   *    and that alone is wider than a small player;
   * 4. and the sound gone: last, since it is the one control nobody is stranded without.
   * Measured on the row itself (does its content overflow it?) rather than estimated from the
   * buttons' widths, which a folded button no longer has. Only a resize or a button coming or going
   * triggers it, so it costs nothing per frame.
   */
  private fitControls(): void {
    const row = this.controlsRow
    const wasOpen = row.classList.contains("more-open")
    const overflows = () => row.scrollWidth > row.clientWidth + 1
    // The open list hangs over the row: it is not part of what has to fit.
    const menuWasOpen = !this.momentsMenu.hidden
    this.momentsMenu.hidden = true
    row.classList.remove("narrow", "more-open", "nomoments", "compact", "tiny")
    if (row.clientWidth > 0 && overflows()) {
      row.classList.add("narrow")
      for (const step of ["nomoments", "compact", "tiny"]) {
        if (!overflows()) break
        row.classList.add(step)
      }
      // What the reader unfolded stays unfolded through a resize, for as long as it is still needed.
      if (wasOpen) row.classList.add("more-open")
    }
    this.momentsMenu.hidden = !menuWasOpen
    this.updateMoreButton()
  }

  private setControlsFolded(folded: boolean): void {
    this.controlsRow.classList.toggle("more-open", !folded)
    this.updateMoreButton()
  }

  private updateMoreButton(): void {
    const open = this.controlsRow.classList.contains("more-open")
    UfoElement.setIcon(this.moreButton, open ? PlayerIcons.UNFOLDED : PlayerIcons.FOLDED)
    const label = open ? (this.messages?.fewerControls ?? "") : (this.messages?.moreControls ?? "")
    this.moreButton.title = label
    this.moreButton.setAttribute("aria-label", label)
    this.moreButton.setAttribute("aria-expanded", String(open))
  }

  /** Puts a button of the composing element among the player's own, before the fullscreen button
   * that closes the row — as SightingElement does with its share button. */
  addControl(button: HTMLButtonElement): void {
    this.controlsRight.insertBefore(button, this.fullscreenButton.parentElement === this.controlsRight ? this.fullscreenButton : null)
    this.fitControls()
  }

  /** The button that films the recording, there while something can film it (see SceneElement.film). Its options and what makes the
   * film are loaded at its first click (see VideoButton): few readers make one. */
  private videoElement?: HTMLButtonElement
  private videoButton?: VideoButton

  /** Who can film the recording on show: the 3D scene composing this player, when the browser can encode a film. Undefined, no button. */
  set filmer(filmer: SceneFilmer | undefined) {
    this.videoElement?.remove()
    this.videoButton?.panel.remove()
    this.videoButton = undefined
    this.videoElement = undefined
    if (!filmer) {
      this.fitControls()
      return
    }
    const button = document.createElement("button")
    button.type = "button"
    button.id = "video-button"
    button.innerHTML = PlayerIcons.VIDEO
    this.videoElement = button
    this.labelVideoButton()
    button.addEventListener("click", event => {
      // Not a click on the picture, which plays.
      event.stopPropagation()
      void this.loadVideoButton(filmer, button)
    }, { once: true })
    // First of the buttons a narrow player folds away, being the least used of them.
    this.moreButton.after(button)
    this.fitControls()
  }

  private async loadVideoButton(filmer: SceneFilmer, button: HTMLButtonElement): Promise<void> {
    const { VideoButton } = await import("./VideoButton.js")
    // Another recording, or none, since the click.
    if (this.videoElement !== button) return
    const videoButton = new VideoButton(filmer, button)
    this.videoButton = videoButton
    if (this.messages) videoButton.messages = this.messages
    this.stageElement.append(videoButton.panel)
    videoButton.open()
  }

  /** What the button says before its module is loaded, which then says it itself. */
  private labelVideoButton(): void {
    const button = this.videoElement
    if (!button || this.videoButton) return
    button.title = this.messages?.recordVideo ?? ""
    button.setAttribute("aria-label", button.title)
  }

  /** What a film of the recording says of itself in its file (see VideoExport): that it is a simulation, not the observation filmed. */
  get filmDescription(): string | undefined {
    return this.messages?.videoDescription
  }

  /** Whether the recording has a map of where the witness stood (see the map button). */
  get hasObserverMap(): boolean {
    return this.observerPath !== undefined
  }

  /** Whether the map was open before a film opened it (see filmMap). */
  private mapBeforeFilm?: boolean

  /** Opens the map for a film that lays it over its frames, painted at every instant as it is while playing; or puts it back as it was with
   * undefined, once the film is made. */
  filmMap(shown: boolean | undefined): void {
    if (shown !== undefined) {
      this.mapBeforeFilm ??= !this.observerMapPanel.hidden
      if (shown && this.observerPath) this.setObserverMapOpen(true)
    } else if (this.mapBeforeFilm !== undefined) {
      this.setObserverMapOpen(this.mapBeforeFilm && this.observerPath !== undefined)
      this.mapBeforeFilm = undefined
    }
  }

  /**
   * What a film laid over its frame at the instant on show, of what this player lays over its picture (see FilmChrome): the account's
   * moment, as the caption says it, whether or not the reader has the moments shown; the time, as the counter says it; the map, where it
   * stands over the picture. Never the controls.
   */
  filmChrome(options: FilmOptions): FilmChromeAt {
    const t = this.currentTime
    const moment = options.caption && this.milestonesOnShow.length > 0 ? resolveMilestoneAt(this.milestonesOnShow, t) : undefined
    const label = moment ? this.said.read(moment.label) ?? "" : undefined
    const picture = this.canvas.getBoundingClientRect()
    const panel = options.map && !this.observerMapPanel.hidden ? this.observerMapPanel.getBoundingClientRect() : undefined
    return {
      ...(moment ? { caption: { label: label!, note: this.said.read(moment.note) } } : {}),
      ...(options.time ? { time: this.formatPosition(t) } : {}),
      ...(panel && picture.width > 0 && picture.height > 0 ? {
        map: {
          canvas: this.observerMapCanvas,
          left: (panel.left - picture.left) / picture.width,
          top: (panel.top - picture.top) / picture.height,
          width: panel.width / picture.width,
          height: panel.height / picture.height
        }
      } : {})
    }
  }

  private readonly observerMapResizeObserver =
    typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(() => this.resizeObserverMap())

  private resizeObserverMap(): void {
    if (this.observerMapPanel.hidden) return
    this.sizeObserverMapCanvas()
    this.paintObserverMap(this.currentTime)
  }

  /** Where the map stands and how big it is, once the reader has said so. */
  private readonly observerMapFrame: MapPanelFrame

  /** The reader has moved, sized or maximized the map: it is theirs, and stays there. */
  private observerMapPlaced(): void {
    this.observerMapFollowsTravel = false
    this.observerMapPanel.classList.remove("subject-overlap")
    // Maximized, it remembers the corner it had stepped aside to, and is restored there.
    if (this.observerMapFrame.placed && !this.observerMapFrame.maximized) this.observerMapPanel.classList.remove("on-the-left")
    this.tooltip.hidden = true
    this.resizeObserverMap()
  }

  /** Whether the CSS stand-in for fullscreen is currently on — see enterSimulatedFullscreen. */
  private simulatedFullscreen = false
  /** The target's own inline styles as they were before the stand-in overwrote them, so leaving
   * puts back exactly what the page had rather than a guess at it. */
  private styleBeforeSimulatedFullscreen?: string
  private bodyOverflowBeforeSimulatedFullscreen?: string
  /** Escape leaves the stand-in, the way it leaves real fullscreen. Bound once, listened to only
   * while the stand-in is on. */
  private readonly handleSimulatedFullscreenKey = (event: KeyboardEvent) => {
    if (event.key === "Escape") this.exitSimulatedFullscreen()
  }

  /** Identifies whatever VISIBLE shape (if any) is under the pointer and shows/moves/hides its name next to it (see shapeName): a
   * phenomenon can always be found by its name, the one its author gave it or, without one, the one it goes by in the editor. Mirrors
   * SceneElement's near-identical hoverTooltip/handlePointerMove for celestial bodies/decor. A shape nobody sees (transparency 1) is named
   * only when its author named it: nothing is there for a default name to be about. */
  private readonly handlePointerMove = (event: PointerEvent): void => {
    const point = this.canvasPointFromEvent(event)
    const hit = point && this.shapeAt(point.x, point.y)
    const title = this.namesHeldValue || !hit ? undefined
      : this.unseen(hit) ? this.said.read(hit.shape.title)
        : UfoElement.shapeName(this.said.read(hit.shape.title), hit.sourceId, this.messages?.shape ?? "")
    if (!title) {
      this.tooltip.hidden = true
      return
    }
    // With Alt held, what is known of it besides its name, where the page that holds this player can say it (see shapeDetail).
    this.showTooltip(event, (event.altKey && hit && this.shapeDetail?.(hit, title)) || title)
  }

  /**
   * Shows `text` beside the pointer, kept in the stage: to its left near the right edge, above it near the bottom, as the scene's own
   * tooltip is kept in the window. Positioned relative to #stage (the tooltip's own offsetParent), not the page: clientX/Y are
   * page-relative, so the stage's own origin is taken off them.
   */
  private showTooltip(event: { clientX: number, clientY: number }, text: string): void {
    const tooltip = this.tooltip
    tooltip.textContent = text
    tooltip.hidden = false
    const stage = this.stageElement.getBoundingClientRect()
    const gap = 12
    const margin = 4
    const x = event.clientX - stage.left
    const y = event.clientY - stage.top
    const left = Math.min(x + gap, stage.width - tooltip.offsetWidth - margin)
    const top = y + gap + tooltip.offsetHeight + margin > stage.height ? y - gap - tooltip.offsetHeight : y + gap
    tooltip.style.left = `${Math.max(margin, left)}px`
    tooltip.style.top = `${Math.max(margin, top)}px`
  }

  /**
   * What a shape pointed at with Alt held says besides its name (`title`), as every other thing the scene names does: set by the scene
   * that holds this player, which knows where the shape stands in the sky and how big it looks there. Undefined says the name alone.
   */
  shapeDetail?: (hit: { sourceId: string, shape: Shape }, title: string) => string | undefined

  /** Whether nobody sees a shape found under the pointer, at any instant of the exposure: transparent as drawn, or as the events say. */
  private unseen(hit: { sourceId: string, shape: Shape }): boolean {
    if (hit.shape.transparency >= 1) return true
    return this.exposureTimes().every(t => (this.currentSighting.timeline.getSeenShapeAt(t, hit.sourceId)?.transparency ?? 1) >= 1)
  }

  /**
   * What a shape is called: its title, else the number of its own id after the word for a shape ("ufo-3": "Shape 3"), else that id as
   * written. From the id and not from a count, so that deleting a shape never renames another. The editor's list says the same.
   */
  static shapeName(title: string | undefined, sourceId: string, word: string): string {
    if (title) return title
    const match = /^ufo-(\d+)$/.exec(sourceId)
    return match && word ? `${word} ${match[1]}` : sourceId
  }

  /**
   * Names whatever the pointer is over on the map, in the same tooltip the picture itself uses.
   *
   * The same tooltip on purpose: a reader hovering a thing and being answered in one style over the
   * canvas and another over the map would be told, wrongly, that these are two different kinds of
   * thing. They are the same recording, seen twice.
   */
  private readonly handleObserverMapPointerMove = (event: PointerEvent): void => {
    if (this.dragObserverMap(event)) return
    const target = this.observerMapTargetFrom(event)
    if (!target) {
      if (!this.clickPlacesObserver) {
        const { x, y } = this.observerMapPixel(event)
        const picture = this.observerMapRenderer.pictureAt(x, y)
        const title = picture && this.said.read(picture.title)
        if (title) this.showObserverMapTooltip(event, title)
        else this.tooltip.hidden = true
        const placed = this.placedPicture
        this.observerMapCanvas.style.cursor = placed === undefined ? this.dragMovesObserverMap ? "move" : "grab"
          : this.observerMapRenderer.onPictureCorner(placed, x, y) ? "nesw-resize" : picture?.id === placed ? "move" : "grab"
        return
      }
      this.observerMapCanvas.style.cursor = "crosshair"
      this.showObserverMapTooltip(event, (this.messages?.placeObserverHere ?? ""))
      return
    }
    this.observerMapCanvas.style.cursor = this.clickMovesObserver || target.kind === "north" || target.account !== undefined ? "pointer" : this.dragMovesObserverMap ? "move" : "grab"
    this.showObserverMapTooltip(event, target.label)
  }

  private showObserverMapTooltip(event: PointerEvent, label: string): void {
    this.showTooltip(event, label)
  }

  /**
   * Whether a click on the map may take the witness somewhere, to another moment or another gaze: to an author, or to a reader inspecting
   * the scene. To one who watches, the map only shows.
   */
  private get clickMovesObserver(): boolean {
    return this.observerPlacing || this.inspecting
  }

  /** Whether a drag moves the map over the picture rather than the ground in it: watching, unless there is nowhere to move it to. */
  private get dragMovesObserverMap(): boolean {
    return !this.clickMovesObserver && !this.observerMapFrame.maximized
  }

  private readonly observerMapMenu: ActionMenu

  /** What a right click or a finger held on the map offers, anywhere on it. False until its words are there. */
  private openObserverMapMenu(event: MouseEvent): boolean {
    if (!this.messages) return false
    this.tooltip.hidden = true
    this.tapRevealedOnly = false
    this.observerMapMenu.open(undefined, [{ label: this.messages.hideMap, open: () => this.toggleObserverMap() }], event.clientX, event.clientY)
    return true
  }

  /** The last click on the map, for the next to be told from a double one. Not the browser's own `dblclick`, which a touch does not always send. */
  private lastObserverMapClick?: { at: number, x: number, y: number, pending?: ReturnType<typeof setTimeout> }
  private static readonly DOUBLE_CLICK_MS = 300
  private static readonly DOUBLE_CLICK_PX = 16

  /** Maximizes the map, or restores it, on the second click of two; what the first asked for waits until there can be no second. */
  private readonly handleObserverMapClick = (event: MouseEvent): void => {
    if (this.suppressObserverMapClick) {
      this.suppressObserverMapClick = false
      this.lastObserverMapClick = undefined
      return
    }
    const target = this.observerMapTargetFrom(event)
    if (target?.kind === "north") {
      this.toggleObserverMapOrientation()
      this.tooltip.hidden = true
      return
    }
    if (this.askWitnessMenu(event, target?.account)) {
      this.lastObserverMapClick = undefined
      return
    }
    const last = this.lastObserverMapClick
    const now = performance.now()
    if (last && now - last.at < UfoElement.DOUBLE_CLICK_MS && Math.hypot(event.clientX - last.x, event.clientY - last.y) < UfoElement.DOUBLE_CLICK_PX) {
      clearTimeout(last.pending)
      this.lastObserverMapClick = undefined
      this.observerMapFrame.toggleMaximized()
      return
    }
    const answer = this.observerMapClickAnswer(event, target)
    this.lastObserverMapClick = { at: now, x: event.clientX, y: event.clientY, pending: answer && setTimeout(answer, UfoElement.DOUBLE_CLICK_MS) }
  }

  /**
   * Takes the recording to whatever was clicked on the map.
   *
   * A named moment IS an instant, so going to it means moving the playhead — the same thing its
   * mark on the seek bar already does. Anything else is a PLACE, and going to it means turning the
   * view until it is in front of the reader (see lookToward), which is a reader looking round and
   * not an edit of what the observer said they faced. Undefined when the click asks for nothing.
   */
  private observerMapClickAnswer(event: MouseEvent, target: ObserverMapTarget | undefined): (() => void) | undefined {
    if (!this.clickMovesObserver) return undefined
    if (!target) {
      // Read now: the map may have moved under the click by the time it is answered.
      const place = this.clickPlacesObserver ? this.groundUnder(event) : undefined
      return place && (() => this.dispatchEvent(new CustomEvent("observerplace", { detail: place, bubbles: true, composed: true })))
    }
    const { kind, t, lat, lng, azimuthDeg, altitudeDeg } = target
    if (kind === "milestone" && t !== undefined) return () => this.player.seek(t)
    return () => {
      this.dispatchEvent(new CustomEvent("lookat", { detail: { lat, lng, kind, azimuthDeg, altitudeDeg }, bubbles: true, composed: true }))
      // Its heading, said over the picture.
      if (this.inspecting) this.inspection!.refresh()
    }
  }

  /** Turns the map from north up to the witness's gaze up, and back. */
  toggleObserverMapOrientation(): void {
    this.observerMapFacesGaze = !this.observerMapFacesGaze
    this.paintObserverMap(this.currentTime)
    // Turned, the corners show ground the upright map did not.
    this.scheduleObserverMapImagery()
  }

  /** Not while a picture is being placed: a press that barely moves would send the witness there. */
  private get clickPlacesObserver(): boolean {
    return this.observerPlacing && this.placedPicture === undefined
  }

  /** Which drawn mark the pointer is over, in the canvas's own pixels — the panel is displayed at
   * whatever size CSS gives it, which is rarely the backing store's. */
  private observerMapTargetFrom(event: MouseEvent): ObserverMapTarget | undefined {
    const rect = this.observerMapCanvas.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return undefined
    return this.observerMapRenderer.hitTest(
      ((event.clientX - rect.left) / rect.width) * this.observerMapCanvas.width,
      ((event.clientY - rect.top) / rect.height) * this.observerMapCanvas.height
    )
  }

  private readonly handlePointerLeave = (): void => {
    this.tooltip.hidden = true
  }

  private readonly handleObserverMapPointerDown = (event: PointerEvent): void => {
    if (event.button !== 0) return
    this.observerMapFollowsTravel = false
    this.suppressObserverMapClick = false
    this.observerMapDrag = {
      pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, lastX: event.clientX, lastY: event.clientY, moved: false
    }
    // From the press, not the first move: a quick hand is out of a map this small by then, and its drag was never heard of.
    this.observerMapCanvas.setPointerCapture?.(event.pointerId)
    this.grabMapPicture(event)
  }

  private readonly handleObserverMapPointerUp = (event: PointerEvent): void => {
    const drag = this.observerMapDrag
    if (!drag || drag.pointerId !== event.pointerId) return
    this.observerMapDrag = undefined
    this.pictureDrag = undefined
    this.observerMapCanvas.classList.remove("dragging")
    if (!drag.moved) return
    this.suppressObserverMapClick = true
    // Dragged off the observer: the map takes them back in now that the hand has let go, unless the scene is being inspected.
    this.paintObserverMap(this.currentTime)
    if (this.observerMapCanvas.hasPointerCapture?.(event.pointerId)) this.observerMapCanvas.releasePointerCapture(event.pointerId)
  }

  /** Moves the ground under a pressed pointer, or the map itself (see dragMovesObserverMap). False when there is no drag to follow, so hovering
   * goes on naming what is under the pointer. */
  private dragObserverMap(event: PointerEvent): boolean {
    const drag = this.observerMapDrag
    if (!drag || drag.pointerId !== event.pointerId) return false
    if (!drag.moved) {
      if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < UfoElement.OBSERVER_MAP_DRAG_PX) return false
      drag.moved = true
      this.tooltip.hidden = true
      this.observerMapCanvas.classList.add("dragging")
    }
    const rect = this.observerMapCanvas.getBoundingClientRect()
    if (this.pictureDrag) this.dragMapPicture(event)
    else if (this.dragMovesObserverMap) this.observerMapFrame.moveBy(event.clientX - drag.lastX, event.clientY - drag.lastY)
    else if (rect.width > 0 && rect.height > 0) {
      const moved = this.observerMapTurn.statedBy((event.clientX - drag.lastX) / rect.width, (event.clientY - drag.lastY) / rect.height)
      this.observerMapView.panBy(moved.x, moved.y)
      this.observerMapViewChanged()
    }
    drag.lastX = event.clientX
    drag.lastY = event.clientY
    return true
  }

  /** How far a press has to travel before it is a drag rather than a click. */
  private static readonly OBSERVER_MAP_DRAG_PX = 4

  /** The wheel zooms around the pointer, the way every map a reader has used does. */
  private readonly handleObserverMapWheel = (event: WheelEvent): void => {
    event.preventDefault()
    const rect = this.observerMapCanvas.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return
    // Lines and pages are a mouse's notches; pixels are a trackpad's continuous stream.
    const delta = event.deltaMode === 0 ? event.deltaY : event.deltaY * 40
    this.zoomObserverMap((event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height, Math.exp(-delta * 0.002))
  }

  private zoomObserverMap(x: number, y: number, factor: number): void {
    const at = this.observerMapTurn.stated(x, y)
    this.observerMapView.zoomAt(at.x, at.y, factor)
    this.observerMapViewChanged()
  }

  private observerMapViewChanged(): void {
    this.observerMapFollowsTravel = false
    this.mapFitButton.hidden = !this.observerMapView.changed
    this.mapZoomInButton.disabled = this.observerMapView.zoomFactor >= ObserverMapView.MAX_ZOOM
    this.mapZoomOutButton.disabled = this.observerMapView.zoomFactor <= ObserverMapView.MIN_ZOOM
    this.paintObserverMap(this.currentTime)
    this.scheduleObserverMapImagery()
  }

  /**
   * Not on every step of a drag, every notch of a wheel or every frame of a followed walk: at most
   * one look every few hundred milliseconds. Not restarted by each change either — a map that
   * follows an observer changes on every frame, and a wait restarted every frame never ended: the
   * photograph was only asked for once they stopped.
   */
  private scheduleObserverMapImagery(): void {
    if (this.observerMapImageryTimer !== undefined) return
    this.observerMapImageryTimer = setTimeout(() => {
      this.observerMapImageryTimer = undefined
      void this.loadObserverMapImagery()
    }, UfoElement.OBSERVER_MAP_IMAGERY_DELAY_MS)
  }

  /** How close to an edge of a zoomed map the observer may come before it recentres on them, as a
   * fraction of its width: the dot and its cone's first stretch are still readable there. */
  private static readonly OBSERVER_MAP_FOLLOW_MARGIN = 0.1

  private static readonly OBSERVER_MAP_IMAGERY_DELAY_MS = 300

  /** The ground the map is showing now — the fitted box, zoomed and moved as the reader left it. */
  private get observerMapViewBounds(): GeoBounds | undefined {
    return this.observerMapBounds && this.observerMapView.boundsWithin(this.observerMapBounds)
  }

  /** Where on the ground a click landed. */
  private groundUnder(event: MouseEvent): { lat: number, lng: number } | undefined {
    const bounds = this.observerMapViewBounds
    const rect = this.observerMapCanvas.getBoundingClientRect()
    if (!bounds || rect.width === 0 || rect.height === 0) return undefined
    const pressed = this.observerMapTurn.stated((event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height)
    return ObserverMapView.pointAt(bounds, pressed.x, pressed.y)
  }

  constructor() {
    super()
    this.shadow = this.attachShadow({ mode: "open" })
    const template = document.createElement("template")
    template.innerHTML = `<style>${css}${MapPanelFrame.CSS}</style>${html}`
    this.shadow.appendChild(template.content.cloneNode(true))

    this.stageElement = this.shadow.getElementById("stage")!
    this.canvas = this.shadow.getElementById("canvas") as HTMLCanvasElement
    this.canvasRenderer = new CanvasRenderer(this.canvas.getContext("2d")!)
    this.chromeCanvas = this.shadow.getElementById("chrome") as HTMLCanvasElement
    this.tooltip = this.shadow.getElementById("tooltip")!
    this.toolbar = this.shadow.getElementById("toolbar")!
    this.issuesBox = this.shadow.getElementById("issues")!
    this.issuesButton = this.shadow.getElementById("issues-button") as HTMLButtonElement
    this.issuesPanel = this.shadow.getElementById("issues-panel")!
    this.issuesButton.addEventListener("click", event => {
      // Not a click on the picture, which plays.
      event.stopPropagation()
      this.issuesPanel.hidden = !this.issuesPanel.hidden
      this.issuesButton.setAttribute("aria-expanded", String(!this.issuesPanel.hidden))
    })
    this.playPauseButton = this.shadow.getElementById("play-pause") as HTMLButtonElement
    this.fullscreenButton = this.shadow.getElementById("fullscreen") as HTMLButtonElement
    this.cornerButtons = this.shadow.getElementById("corner-buttons")!
    this.observerMapButton = this.shadow.getElementById("observer-map") as HTMLButtonElement
    this.referencesButton = this.shadow.getElementById("references") as HTMLButtonElement
    this.tracesButton = this.shadow.getElementById("traces") as HTMLButtonElement
    this.referenceOpacityInput = this.shadow.getElementById("reference-opacity") as HTMLInputElement
    this.referencesMenu = this.shadow.getElementById("references-menu")!
    this.milestonesButton = this.shadow.getElementById("milestones") as HTMLButtonElement
    this.observerMapPanel = this.shadow.getElementById("observer-map-panel")!
    this.observerMapCanvas = this.shadow.getElementById("observer-map-canvas") as HTMLCanvasElement
    this.observerMapRenderer = new ObserverMapRenderer(this.observerMapCanvas.getContext("2d")!)
    this.observerMapFrame = new MapPanelFrame(this.observerMapPanel, () => this.observerMapPlaced(), () => this.scheduleObserverMapImagery())
    this.mapZoomInButton = this.shadow.getElementById("map-zoom-in") as HTMLButtonElement
    this.mapZoomOutButton = this.shadow.getElementById("map-zoom-out") as HTMLButtonElement
    this.mapFitButton = this.shadow.getElementById("map-fit") as HTMLButtonElement
    this.mapBackdropSelect = this.shadow.getElementById("map-backdrop") as HTMLSelectElement
    this.seekInput = this.shadow.getElementById("seek") as HTMLInputElement
    this.playbackFlash = this.shadow.getElementById("playback-flash")!
    this.milestoneMarks = this.shadow.getElementById("milestone-marks")!
    this.citedMarks = this.shadow.getElementById("cited-marks")!
    this.milestoneCaption = this.shadow.getElementById("milestone-caption")!
    this.timeStartLabel = this.shadow.getElementById("time-start")!
    this.timeEndLabel = this.shadow.getElementById("time-end")!
    this.timePill = this.shadow.getElementById("time")!
    this.timeSeparator = this.timePill.querySelector(".time-separator")!
    this.muteButton = this.shadow.getElementById("mute") as HTMLButtonElement
    this.controlsRight = this.shadow.getElementById("controls-right")!
    this.seekSegments = this.shadow.getElementById("seek-segments")!
    this.seekDot = this.shadow.getElementById("seek-dot")!
    this.playerTitleBox = this.shadow.getElementById("player-title")!
    this.seekPreview = this.shadow.getElementById("seek-preview")!
    this.seekPreviewCanvas = this.shadow.getElementById("seek-preview-canvas") as HTMLCanvasElement
    this.seekPreviewTitle = this.shadow.getElementById("seek-preview-title")!
    this.seekPreviewTime = this.shadow.getElementById("seek-preview-time")!
    this.timePill.addEventListener("click", () => this.toggleTimeDisplay())
    // Reachable from the keyboard too, since role="button" promises as much. Space is guarded
    // against its own default, which would scroll the page out from under the toolbar.
    this.timePill.addEventListener("keydown", event => {
      if (event.key !== "Enter" && event.key !== " ") return
      event.preventDefault()
      this.toggleTimeDisplay()
    })
    this.volumeInput = this.shadow.getElementById("volume") as HTMLInputElement
    this.controlsRow = this.shadow.querySelector(".controls") as HTMLElement
    this.momentsBox = this.shadow.getElementById("moments")!
    this.momentsButton = this.shadow.getElementById("moments-button") as HTMLButtonElement
    this.momentsCurrent = this.shadow.getElementById("moments-current")!
    this.momentsMenu = this.shadow.getElementById("moments-menu")!
    this.momentsButton.addEventListener("click", () => this.toggleMomentsMenu())
    this.moreButton = this.shadow.getElementById("controls-more") as HTMLButtonElement
    this.moreButton.addEventListener("click", () => this.setControlsFolded(this.controlsRow.classList.contains("more-open")))
    // The display settings, before the fullscreen button that closes the row (see ViewingMenu).
    this.viewingMenu = new ViewingMenu(() => {
      if (this.applyViewing()) this.refresh()
    })
    this.controlsRight.insertBefore(this.viewingMenu.button, this.shadow.getElementById("fullscreen"))
    this.controlsRow.appendChild(this.viewingMenu.panel)
    // Inspecting the scene from the witness's place, before the display settings (see PlayerInspection).
    this.inspectButton = document.createElement("button")
    this.inspectButton.type = "button"
    this.inspectButton.id = "inspect"
    this.inspectButton.innerHTML = PlayerIcons.INSPECT_OFF
    this.inspectButton.setAttribute("aria-pressed", "false")
    this.inspectButton.hidden = true
    this.inspectButton.addEventListener("click", () => void this.toggleInspection())
    this.controlsRight.insertBefore(this.inspectButton, this.viewingMenu.button)
    this.muteButton.addEventListener("click", () => this.toggleMuted())
    this.miniPlayed = this.shadow.getElementById("mini-played")!
    this.miniRemaining = this.shadow.getElementById("mini-remaining")!
    this.miniMuteButton = this.shadow.getElementById("mini-mute") as HTMLButtonElement
    this.miniDot = this.shadow.getElementById("mini-dot")!
    this.miniScrubTime = this.shadow.getElementById("mini-scrub-time")!
    const miniBar = this.shadow.getElementById("mini-bar")!
    const miniTrack = miniBar.querySelector(".mini-track") as HTMLElement
    // A press on the bar sets the position there and a drag moves it, as on the video sites. The recording waits while dragged, and
    // goes on from where it was let go if it was playing.
    const scrubTo = (event: PointerEvent) => {
      const rect = miniTrack.getBoundingClientRect()
      const duration = this.player.seekableDuration
      if (rect.width <= 0 || duration <= 0) return
      const t = Math.min(Math.max((event.clientX - rect.left) / rect.width, 0), 1) * duration
      this.player.seek(t)
      this.miniScrubTime.textContent = this.formatElapsedAt(t)
      this.miniScrubTime.style.left = this.miniDot.style.left
    }
    let resumeAfterScrub = false
    miniBar.addEventListener("pointerdown", event => {
      if (event.button !== 0) return
      event.stopPropagation()
      miniBar.setPointerCapture(event.pointerId)
      miniBar.classList.add("scrubbing")
      resumeAfterScrub = this.playRequested
      this.pause()
      this.miniScrubTime.hidden = false
      scrubTo(event)
    })
    miniBar.addEventListener("pointermove", event => {
      if (miniBar.hasPointerCapture(event.pointerId)) scrubTo(event)
    })
    const endScrub = (event: PointerEvent) => {
      if (!miniBar.classList.contains("scrubbing")) return
      miniBar.classList.remove("scrubbing")
      if (miniBar.hasPointerCapture(event.pointerId)) miniBar.releasePointerCapture(event.pointerId)
      this.miniScrubTime.hidden = true
      if (resumeAfterScrub) this.play()
    }
    miniBar.addEventListener("pointerup", endScrub)
    miniBar.addEventListener("pointercancel", endScrub)
    // The click that ends a press on the bar is not the thumbnail's, which opens the recording.
    miniBar.addEventListener("click", event => event.stopPropagation())
    this.miniMuteButton.addEventListener("click", event => {
      // The thumbnail's own click is the page's (it opens the recording): this one is only the sound's.
      event.stopPropagation()
      this.toggleMuted()
    })
    this.stageElement.addEventListener("pointerenter", this.handleMinifiedEnter)
    this.stageElement.addEventListener("pointerleave", this.handleMinifiedLeave)
    this.volumeInput.addEventListener("input", () => {
      // Dragging down to nothing is muting, and dragging up from it is not: as on the video sites.
      this.setVolume(Number(this.volumeInput.value))
    })
    this.fullscreenTarget = this.stageElement

    const preparePlay = (event: PointerEvent) => {
      if (event.button === 0 && !this.playRequested) this.dispatchEvent(new CustomEvent("playintent"))
    }
    this.playPauseButton.addEventListener("pointerdown", preparePlay)
    this.canvas.addEventListener("pointerdown", event => {
      if (this.minified) return
      // Give a click on the picture the same shortcuts as a click on a control.
      this.canvas.focus({ preventScroll: true })
      if (this.enableClickToPlay && !this.inspecting && !this.tapRevealedOnly) preparePlay(event)
    })
    this.playPauseButton.addEventListener("click", () => this.togglePlayPause())
    this.fullscreenButton.addEventListener("click", () => this.toggleFullscreen())
    this.fullscreenButton.addEventListener("touchend", this.handleFullscreenTouch)
    this.bindPlaybackKeys(this)
    this.observerMapButton.addEventListener("click", () => this.toggleObserverMap())
    this.referencesButton.addEventListener("click", () => this.toggleReferences())
    this.tracesButton.addEventListener("click", () => this.toggleTraces())
    this.referenceOpacityInput.addEventListener("input", () => {
      this.referenceOpacityTouched = true
      this.dispatchReferenceView()
    })
    this.milestonesButton.addEventListener("click", () => this.toggleMilestones())
    this.observerMapCanvas.addEventListener("pointermove", this.handleObserverMapPointerMove)
    this.observerMapCanvas.addEventListener("pointerleave", this.handlePointerLeave)
    this.observerMapCanvas.addEventListener("click", this.handleObserverMapClick)
    this.observerMapMenu = new ActionMenu(this.shadow)
    this.observerMapCanvas.addEventListener("contextmenu", event => { if (this.openObserverMapMenu(event)) event.preventDefault() })
    new LongPress(this.observerMapCanvas, () => true, event => this.openObserverMapMenu(event))
    this.observerMapCanvas.addEventListener("pointerdown", this.handleObserverMapPointerDown)
    this.observerMapCanvas.addEventListener("pointerup", this.handleObserverMapPointerUp)
    this.observerMapCanvas.addEventListener("pointercancel", this.handleObserverMapPointerUp)
    this.observerMapCanvas.addEventListener("wheel", this.handleObserverMapWheel, { passive: false })
    this.mapZoomInButton.addEventListener("click", () => this.zoomObserverMap(0.5, 0.5, 2))
    this.mapZoomOutButton.addEventListener("click", () => this.zoomObserverMap(0.5, 0.5, 0.5))
    this.mapBackdropSelect.addEventListener("input", () =>
      this.pickMapBackdrop(this.mapBackdropSelect.value))
    this.mapFitButton.addEventListener("click", () => {
      this.observerMapView.reset()
      this.observerMapViewChanged()
    })
    this.seekInput.addEventListener("input", () => {
      this.player.seek(this.snapSeekToMark(Number(this.seekInput.value)))
      this.announceReveal()
    })
    this.seekInput.addEventListener("pointerdown", event => {
      this.suspendForScrub()
      this.seekSnapArmed = true
      this.nameMarkUnder(event)
      // The scene itself follows the drag: a preview over it would hide the very picture being scrolled through (dicté).
      this.seekPreview.hidden = true
      this.beginTouchScrub(event)
    })
    this.seekInput.addEventListener("pointerup", event => { this.seekSnapArmed = false; this.endTouchScrub(event) })
    this.seekInput.addEventListener("pointercancel", event => this.endTouchScrub(event))
    this.seekInput.addEventListener("pointermove", event => { this.nameMarkUnder(event); this.hoverSeek(event); this.touchScrub(event) })
    this.seekInput.addEventListener("pointerleave", () => { this.seekInput.removeAttribute("title"); this.leaveSeek() })
    this.seekInput.addEventListener("keydown", this.handleSeekKey)
    // A touch screen has no hover to show the controls by, nor to take them away by: they show on a
    // touch and go after a few seconds of playing — see revealControls.
    this.stageElement.addEventListener("pointerdown", () => { this.handlePointerDown(); this.touchedStage() }, true)
    // A touch's end and a click are the gestures a phone lets sound start from (see AudioUnlock).
    for (const type of ["touchend", "click"]) this.stageElement.addEventListener(type, () => this.sightingAudio.resume(), true)
    this.stageElement.addEventListener("pointermove", () => this.touchedStage())
    this.canvas.addEventListener("click", event => {
      if (!this.enableClickToPlay || this.minified) return
      // While inspecting, a click on the picture is the start or the end of a look round, never a request to play (see PlayerInspection).
      if (this.inspecting) return
      // The touch that brought the controls back is not also a request to pause what is playing.
      if (this.tapRevealedOnly) {
        this.tapRevealedOnly = false
        return
      }
      // Where playback stood before this click, in case it turns out to be the first half of a
      // double-click — see the dblclick handler below. `detail` is the click count, so this
      // records the state once per pair rather than overwriting it with the halfway state.
      if (event.detail <= 1) this.playbackBeforeClick = { state: this.playbackState, time: this.currentTime }
      this.togglePlayPause()
    })
    this.canvas.addEventListener("dblclick", event => {
      // Gated on the same flag as the click above, and for the same reason: where a composing
      // element has taken the canvas over for something else (the editor edits shapes on it),
      // this is one of its gestures and not ours.
      if (!this.enableClickToPlay || this.minified || this.inspecting) return
      // Selecting the surrounding page is never what a double-click on a picture meant.
      event.preventDefault()
      this.restorePlayback()
      this.toggleFullscreen()
    })
    this.canvas.addEventListener("pointermove", this.handlePointerMove)
    this.canvas.addEventListener("pointerleave", this.handlePointerLeave)
    document.addEventListener("fullscreenchange", this.handleFullscreenChange)
    document.addEventListener("pointerdown", this.handleMomentsDismiss, true)
    document.addEventListener("keydown", this.handleMomentsDismiss, true)
    document.addEventListener("visibilitychange", this.handleVisibility)
    window.addEventListener("pagehide", this.handleHidden)
    document.addEventListener("pointerup", this.handlePointerRelease, true)
    document.addEventListener("pointercancel", this.handlePointerRelease, true)
    this.observerMapResizeObserver?.observe(this.observerMapPanel)
    // The layer over the picture is the screen's size, and follows it.
    this.chromeResizeObserver?.observe(this.chromeCanvas)
    this.controlsFitObserver?.observe(this.controlsRow)
    // The time grows when the recording's length arrives (a clock reads "10:30 / 10:30:27"), which
    // resizes neither the row nor the buttons.
    this.controlsFitObserver?.observe(this.controlsRow.querySelector(".controls-left")!)
    if (typeof MutationObserver !== "undefined") {
      this.controlsMutations = new MutationObserver(() => this.fitControls())
      this.controlsMutations.observe(this.controlsRight, { attributes: true, attributeFilter: ["hidden"], childList: true, subtree: true })
    }

    // Out of the picture from the start — see hostControls.
    this.hostControls(undefined)
    this.player = this.createPlayer()
    this.updateTimeLabels()
    this.updatePlayPauseButton()
    this.updateFullscreenButton()
    this.updateMuteButton()
    this.updateObserverMapButton()
    this.updateReferencesButton()
    this.updateTracesButton()
    this.updateMilestonesButton()
    this.refresh()
  }

  connectedCallback(): void {
    this.saidTexts = undefined
    // Here and not in the constructor: the page's declared language is read off the ancestors, and
    // an element being constructed has none yet — it fell back to the browser's languages, so the
    // phenomenon inside a Spanish page's editor spoke the browser's French.
    this.ready = this.loadLocaleMessages()
    if (this.mapPicturesWaiting) this.showMapPictures()
    const src = this.getAttribute("src")
    if (src) {
      void this.loadFromSrc(src)
    }
  }

  disconnectedCallback(): void {
    this.inspection?.stop()
    this.viewingMenu.close()
    this.observerMapMenu.close()
    document.removeEventListener("fullscreenchange", this.handleFullscreenChange)
    window.removeEventListener("resize", this.handleScreenResize)
    document.removeEventListener("pointerdown", this.handleMomentsDismiss, true)
    document.removeEventListener("keydown", this.handleMomentsDismiss, true)
    document.removeEventListener("visibilitychange", this.handleVisibility)
    window.removeEventListener("pagehide", this.handleHidden)
    document.removeEventListener("pointerup", this.handlePointerRelease, true)
    document.removeEventListener("pointercancel", this.handlePointerRelease, true)
    window.clearTimeout(this.controlsIdleTimer)
    this.fullscreenIdle?.stop()
    this.observerMapResizeObserver?.disconnect()
    this.chromeResizeObserver?.disconnect()
    this.controlsFitObserver?.disconnect()
    this.controlsMutations?.disconnect()
    // Leaves the page as it was found: the stand-in holds document.body's own overflow, and an
    // element removed while it is on would otherwise leave the page unable to scroll.
    this.exitSimulatedFullscreen()
    this.sightingAudio.dispose()
  }

  attributeChangedCallback(name: string, oldValue: string, newValue: string): void {
    if (name === "src" && newValue && newValue !== oldValue && this.isConnected) {
      void this.loadFromSrc(newValue)
    }
    if (name === OBSERVER_MAP_ATTRIBUTE) {
      this.applyObserverMapDefault()
    }
    if (name === MILESTONES_ATTRIBUTE) {
      this.setMilestonesShown(!this.hasAttribute(MILESTONES_ATTRIBUTE))
    }
    if (name === MINIFIED_ATTRIBUTE) {
      const minified = this.minified
      this.stageElement.classList.toggle("minified", minified)
      // Hovering is not a gesture a browser lets sound start from, and a list that spoke at every pass of the pointer would be
      // unbearable anyway: silent until the reader asks, as on the video sites.
      if (minified && oldValue === null) this.muted = true
      this.syncInspectButton()
      this.updateStartState()
    }
  }

  /** Whether this player is a thumbnail — see MINIFIED_ATTRIBUTE. */
  get minified(): boolean {
    return this.hasAttribute(MINIFIED_ATTRIBUTE)
  }

  private readonly miniPlayed: HTMLElement
  private readonly miniRemaining: HTMLElement
  private readonly miniMuteButton: HTMLButtonElement

  /** A mouse over a thumbnail plays it. Not a touch, which has no "over": on a phone, a tap is the page's. */
  private readonly handleMinifiedEnter = (event: PointerEvent): void => {
    if (!this.minified || event.pointerType === "touch") return
    this.minifiedHovered = true
    this.play()
  }

  /** Whether the mouse is over a thumbnail: one hovered before its recording arrived plays as soon as it does. */
  private minifiedHovered = false

  /** The mouse gone, the thumbnail pauses where it is and shows its cover again, if it has one (see MINIFIED_RESET_EVENT): the next hover
   * goes on from there, as on the video sites, not from the start. */
  private readonly handleMinifiedLeave = (event: PointerEvent): void => {
    if (!this.minified || event.pointerType === "touch") return
    this.minifiedHovered = false
    this.pause()
    this.dispatchEvent(new CustomEvent(MINIFIED_RESET_EVENT))
  }

  /** Whether the recording has been played since it was loaded — see updateStartState. */
  private started = false

  /**
   * A recording not yet played says what a click on it does, as a video does under its cover: the pointer becomes a hand, and its
   * title says "click to play". Not where the click is something else's (an editor's canvas, a thumbnail's page).
   */
  private updateStartState(): void {
    if (this.playRequested) this.started = true
    const unstarted = !this.started && this.enableClickToPlay
    this.stageElement.classList.toggle("unstarted", unstarted)
    this.updateCaptionSelectable()
    if (unstarted && !this.minified) this.canvas.title = (this.messages?.clickToPlay ?? "")
    else this.canvas.removeAttribute("title")
  }

  /**
   * Whether the words of the current moment can be selected, to be copied: while inspecting only, once paused, when they stay
   * put. To who watches, a click on them is a click on the picture, which plays or pauses.
   */
  private updateCaptionSelectable(): void {
    const selectable = this.inspecting && this.player.playbackState !== "playing"
    this.stageElement.classList.toggle("caption-selectable", selectable)
  }

  /** Fetches a SightingRecordingJson from `url` and loads it — what the `src` attribute uses. */
  async loadFromSrc(url: string): Promise<void> {
    this.sightingData = (await SightingFetch.recording(url)) as SightingRecordingJson
  }

  get sightingData(): SightingRecordingJson {
    // The account as it is drawn, not as a reader looks at it through a window (see Viewing) nor magnifies it (see PlayerInspection): its
    // boxes in its own frame and field.
    const viewing = this.currentSighting.viewing
    const factor = this.currentSighting.magnification
    if (!viewing && factor === 1) return toSightingJson(this.currentSighting)
    this.setMagnification(1, false)
    if (viewing) this.view(undefined)
    try {
      return toSightingJson(this.currentSighting)
    } finally {
      if (viewing) this.view(viewing)
      this.setMagnification(factor, false)
    }
  }

  /** The accounts of the case, and which one is on show: who else the map marks, and what a menu on them opens. None outside a case's player. */
  private witnesses?: CaseWitnesses

  set caseWitnesses(witnesses: CaseWitnesses | undefined) {
    this.witnesses = witnesses
    this.paintObserverMap(this.currentTime)
  }

  get caseWitnesses(): CaseWitnesses | undefined {
    return this.witnesses
  }

  /** Asks whoever holds the accounts for a menu on the witness of `key`, clicked or held under a finger; false when nobody has one. */
  askWitnessMenu(event: MouseEvent, key: string | undefined): boolean {
    if (key === undefined) return false
    const detail: WitnessMenuDetail = { key, clientX: event.clientX, clientY: event.clientY }
    if (this.dispatchEvent(new CustomEvent(WITNESS_MENU_EVENT, { detail, bubbles: true, composed: true, cancelable: true }))) return false
    event.preventDefault()
    this.tooltip.hidden = true
    // The click that forgets that its touch brought the controls back is not heard further, and a touch held ends in none.
    this.tapRevealedOnly = false
    return true
  }

  /** See caseObservations. */
  private observations?: CaseObservations

  /**
   * The observations of the case this recording is one of, by the id of the event listing each: a witness of it seen in this scene and linked
   * to their own (DecorObject.sighting) stands where their account has them (see WitnessLinks). Set by whoever has the case at hand, the case's
   * editor or its player; the scene is drawn again when that moves anyone.
   */
  set caseObservations(observations: CaseObservations | undefined) {
    this.observations = observations
    if (observations && this.currentSighting && WitnessLinks.apply(this.currentSighting, observations)) this.refresh()
  }

  get caseObservations(): CaseObservations | undefined {
    return this.observations
  }

  set sightingData(readable: SightingRecordingJson) {
    // One version of the format is read, and a file of any other is refused rather than misread (see FormatVersion).
    const json = FormatVersion.recording(readable)
    // Without this, switching sightings mid-playback (e.g. SightingElement's observer picker)
    // orphans the old Player: its requestAnimationFrame loop was never cancelled, so it keeps
    // ticking in the background — calling this same onFrame with the *old* timeline's positions
    // and fighting the new player for the canvas/seek bar/labels. Symptom: after switching
    // observers mid-play, clicking to pause only pauses the new player while the old one keeps
    // looping underneath it, which looks exactly like "pause resets to the start" since the old
    // player's loop keeps repainting frame 0 onward.
    this.player.stop()
    // Another recording is another place to look round: the reader starts again from the witness's own look.
    this.inspection?.stop()
    // The outgoing sighting's sound would otherwise keep playing over the incoming one — stop()
    // paints no further frame, same as pause(). A preview belongs to that same outgoing recording.
    this.soundPreview = undefined
    this.sightingAudio.silence()
    this.currentSighting = fromSightingJson(json)
    this.milestonesOfReading = undefined
    // The other witnesses of the case, where their own accounts put them (see WitnessLinks).
    if (this.observations) WitnessLinks.apply(this.currentSighting, this.observations)
    // Looked at as the reader looks at their screen, from its first frame (see Viewing).
    this.applyViewing()
    // Before refresh opens the map on it: a map opened first would ask live for the photograph the recording carries.
    if (this.observerMapSnapshotSource) this.observerMapSnapshot = this.observerMapSnapshotSource(this.currentSighting.snapshots)
    this.issuesPanel.hidden = true
    this.issuesButton.setAttribute("aria-expanded", "false")
    void this.reportIssues(json, this.currentSighting)
    // Another recording is another piece of ground: where a reader had zoomed on the last one says
    // nothing about this one.
    this.observerMapView.reset()
    this.mapFitButton.hidden = true
    this.chooseMapBackdrop(undefined)
    this.offerMapBackdropsAgain()
    this.observerMapAsked = false
    this.observerMapFollowsTravel = false
    this.player = this.createPlayer()
    this.started = false
    this.syncPlayerTitle()
    this.updateTimeLabels()
    this.updatePlayPauseButton()
    this.refresh()
    // After refresh, which is where the new recording's own path is worked out: a page's "start
    // with the map open" is about the recording being loaded, not the one just replaced.
    this.applyObserverMapDefault()
    // A thumbnail hovered while its recording was on its way had nothing to play then.
    if (this.minified && this.minifiedHovered) this.play()
  }

  /** A title for what is played that is not the recording's own — the interpretation on show, for one — set by
   * whoever composes this element. Absent, the title is the observer's account's (see syncPlayerTitle). */
  set playerTitle(title: SaidText | undefined) {
    this.titleOverride = title
    this.syncPlayerTitle()
  }

  private titleOverride?: SaidText

  /**
   * Whether the title is laid over the picture at all: not in an editor, where it stood over the top of the scene with the controls, over
   * what is to be pointed at and selected there, and where the editor's own heading already says what is edited.
   */
  set titleShown(shown: boolean) {
    this.titleHidden = !shown
    this.syncPlayerTitle()
  }

  get titleShown(): boolean {
    return !this.titleHidden
  }

  private titleHidden = false

  /** What is played, over the picture's top left with the controls: the title the composing element gave it, or else
   * the account's — whose it is, and of what (the observer's own title: "Renato Nicolaï (déposition du 9 janvier 1981)"). */
  private syncPlayerTitle(): void {
    const text = this.said.read(this.titleOverride) ?? this.said.read(this.currentSighting.observer?.title) ?? ""
    this.playerTitleBox.textContent = text
    this.playerTitleBox.hidden = text === "" || this.titleHidden
  }

  /** What the recording on show has wrong with it: keys nothing reads, values of the wrong kind,
   * and what loading had to make up. Also sent as the `recordingissues` event once known. */
  get recordingIssues(): ReadonlyArray<RecordingIssue> {
    return this.issues
  }

  /**
   * Says what in a recording was not played as written, instead of letting a file that loads pass
   * for one that says what its author meant: to the console, and as the `recordingissues` event
   * (bubbling out of every shadow root) that the player page and the editor show.
   *
   * Loading's own issues are known at once; the check against the format needs the format's
   * description, fetched the first time and only then, which is why this is asynchronous.
   */
  private async reportIssues(json: SightingRecordingJson, sighting: Sighting): Promise<void> {
    const turn = ++this.issueCheck
    let checked: RecordingIssue[] = []
    try {
      const { default: format } = await import("../generated/sightingSchema.json")
      checked = new RecordingCheck(format as unknown as Record<string, FormatField>).issues(json)
    } catch {
      // The description could not be had (offline, blocked): what loading itself saw still stands.
    }
    if (turn !== this.issueCheck) return
    this.loadedIssues = [...checked, ...sighting.loadIssues]
    RecordingIssues.warn(this.loadedIssues, sighting.id)
    this.publishIssues()
  }

  /**
   * Says, with what loading found, what the scene found as it played the recording (see RecordingIssue's "decor-not-found"): under the same
   * ⚠, the one place a reader is told a recording did not play as written. Empty to say nothing more.
   */
  setSceneIssues(issues: ReadonlyArray<RecordingIssue>): void {
    if (issues.length === 0 && this.sceneIssues.length === 0) return
    this.sceneIssues = issues
    RecordingIssues.warn(issues, this.currentSighting?.id)
    this.publishIssues()
  }

  private publishIssues(): void {
    this.issues = [...this.loadedIssues, ...this.sceneIssues]
    this.renderIssues()
    this.dispatchEvent(new CustomEvent(RECORDING_ISSUES_EVENT, { detail: { issues: this.issues }, bubbles: true, composed: true }))
  }

  /**
   * Says which bodies are not drawn because their 3D model could not be had, and offers to ask again when that may bring it (see
   * BodySystem.modelFailures): set by the element that draws the scene, with nothing to clear it. A body that names a model is never drawn
   * as some other shape in its place.
   */
  showModelFailures(failures: ReadonlyArray<{ title: SaidText, retryable: boolean }>, retry: () => void): void {
    this.modelFailures = failures
    this.retryModels = retry
    this.renderModelFailures()
  }

  private modelFailures: ReadonlyArray<{ title: SaidText, retryable: boolean }> = []
  private retryModels?: () => void

  private renderModelFailures(): void {
    const box = this.shadow.getElementById("model-failures")!
    const retry = this.shadow.getElementById("model-failures-retry") as HTMLButtonElement
    box.hidden = !this.messages || this.modelFailures.length === 0
    if (box.hidden) return
    this.shadow.getElementById("model-failures-list")!.replaceChildren(...this.modelFailures.map(({ title, retryable }) => {
      const item = document.createElement("li")
      item.textContent = (retryable ? this.messages!.modelNotLoaded : this.messages!.modelUnknown).replace("{body}", this.said.read(title) ?? "")
      return item
    }))
    retry.textContent = this.messages!.retryModels
    retry.hidden = !this.modelFailures.some(failure => failure.retryable)
    retry.onclick = () => this.retryModels?.()
  }

  /** The ⚠ over the picture, in the reader's language, or nothing when the recording has nothing
   * to say. A new recording starts with its list closed. */
  private renderIssues(): void {
    if (!this.messages) return
    const count = this.issues.length
    this.issuesBox.hidden = count === 0
    this.shadow.getElementById("issues-count")!.textContent = String(count)
    const title = (this.messages?.recordingIssues ?? "").replace("{count}", String(count))
    this.issuesButton.title = title
    this.issuesButton.setAttribute("aria-label", title)
    this.shadow.getElementById("issues-title")!.textContent = title
    this.shadow.getElementById("issues-list")!.replaceChildren(...this.issues.map(issue => {
      const item = document.createElement("li")
      item.textContent = RecordingIssues.text(issue, this.messages!.issueTemplates)
      return item
    }))
  }

  /**
   * The live Sighting/Timeline, exposed so SightingEditorElement/SceneElement
   * (which compose this element) can add keyframes to it directly as it
   * records, or read its time/place for lighting.
   */
  get sighting(): Sighting {
    return this.currentSighting
  }

  /**
   * Plays a sound right now, outside playback — how SightingEditorElement lets a observer HEAR the
   * sound they are describing while they tune its kind/loudness/pitch. Tuning a synthesized sound
   * blind would be like drawing a shape with the canvas covered.
   *
   * Only ever call this from a real user gesture (an input event on a sound field is one): it
   * unlocks the AudioContext, which nothing else in this element can do while paused.
   *
   * It survives repaints, and only stopSoundPreview() or playback itself ends it. That is not a
   * detail: onFrame silences any sound whenever playback isn't running, and an edit on a real case
   * page triggers a repaint within a frame or two — so a preview that didn't outlive them was
   * audible for about a tenth of a second, exactly where it was needed most. How long one lasts is
   * the caller's own business (see the editor's timer).
   */
  previewSound(sound: SightingSound): void {
    this.soundPreview = sound
    this.sightingAudio.resume()
    this.sightingAudio.setSound(sound)
  }

  /** Ends a previewSound(). Callers own how long one lasts — nothing here expires it. */
  stopSoundPreview(): void {
    this.soundPreview = undefined
    this.sightingAudio.silence()
  }

  /** Exposed so SightingEditorElement can paint a live drag preview on the same canvas. */
  get canvasElement(): HTMLCanvasElement {
    return this.canvas
  }

  get renderer(): CanvasRenderer {
    return this.canvasRenderer
  }

  /** Exposed so SightingEditorElement can write an appearance edit at the exact instant the
   * (already-visible) seek bar is currently scrubbed to. */
  get currentTime(): number {
    return this.player.time
  }

  /** Exposed so a composing element with its own external scrub control (see SightingEditorElement,
   * which hides this element's own overlay toolbar and drives an external one instead) can seek
   * without reaching into the private `player`. */
  set currentTime(t: number) {
    this.player.seek(t)
  }

  /** Exposed for the same reason as the `currentTime` setter — an external seek control needs the
   * same range (`0..seekableDuration`) the internal seek `<input>` itself uses (see `refresh()`). */
  get seekableDuration(): number {
    return this.player.seekableDuration
  }

  /** Exposed for the same reason as the `currentTime` setter — an external Auto-replay button
   * needs to read/reflect the current loop state. Named to avoid colliding with the private
   * `loopEnabled` field this mirrors. */
  get autoReplayEnabled(): boolean {
    return this.loopEnabled
  }

  /** Settable for the case the getter's own comment did not cover: a page that plays several
   * recordings in sequence has to turn looping OFF to ever reach the `ended` event that tells it
   * to move on. Goes through the same path the button does, so the button reflects it. */
  set autoReplayEnabled(enabled: boolean) {
    if (enabled !== this.loopEnabled) this.toggleLoop()
  }

  /**
   * Starts playback. Public alongside `togglePlayPause` because a caller sequencing recordings
   * needs to say WHICH state it wants, not flip whatever the current one happens to be — and a
   * toggle called on an already-playing element would stop it.
   */
  play(): void {
    if (this.player.seekableDuration <= 0 || this.playbackState === "playing") return
    // Asked while a composing element's loader is up: it starts when the loader goes, not behind it.
    if (this.clockHeld) {
      this.playAfterHold = true
      this.announcePlayRequest()
      return
    }
    this.togglePlayPause()
  }

  /** Whether the recording plays, or is to as soon as the loader of a composing element goes. */
  get playRequested(): boolean {
    return this.playbackState === "playing" || this.playAfterHold
  }

  /** Tells a composing element the reader asked to play — whether it starts now or when its loader goes (see playRequested). */
  private announcePlayRequest(): void {
    this.announceReveal()
    this.dispatchEvent(new CustomEvent("playrequest"))
  }

  /**
   * Tells a composing element the reader asked to see the recording, by playing it or by moving through it on the timeline: what covers
   * it until then (see SceneElement's poster) goes. Moved through before it was ever played, the scene was drawn at each instant under a
   * cover that stayed, and Chelyabinsk's bolide could not be seen by scrubbing.
   */
  private announceReveal(): void {
    this.started = true
    this.updateStartState()
    this.dispatchEvent(new CustomEvent("revealrequest"))
  }

  /** Whether a composing element has the clock held behind its loader — see holdClock. */
  private clockHeld = false
  /** Whether the recording is to start (or go on) playing once the clock is released. */
  private playAfterHold = false

  /**
   * Holds the observation's clock while a composing element shows its loader (see SceneElement's),
   * and lets it go when the loader does.
   *
   * The time of a recording is the observer's evening, not the page's: a loader that took two
   * seconds, with the recording already playing behind it, took two seconds off the start of the
   * account — the reader saw it begin at its second chapter and never saw its first. What was
   * playing when the loader came, or was asked to play while it was up, plays from the same instant
   * when it goes; what was paused stays paused.
   */
  holdClock(held: boolean): void {
    if (held === this.clockHeld) return
    this.clockHeld = held
    if (held) {
      if (this.playbackState !== "playing") return
      this.playAfterHold = true
      this.player.pause()
      this.soundPreview = undefined
      this.sightingAudio.silence()
      this.refresh()
      this.updatePlayPauseButton()
      return
    }
    if (!this.playAfterHold) return
    this.playAfterHold = false
    if (this.player.seekableDuration <= 0 || this.playbackState === "playing") return
    this.inspection?.stop()
    this.startPlaybackClock()
    this.updatePlayPauseButton()
  }

  /** Prepare again at the actual start, including after a loader or a scrub.
   * The voices at the playhead may have changed since the press. */
  private startPlaybackClock(): void {
    this.sightingAudio.resume()
    this.dispatchEvent(new CustomEvent("playintent"))
    this.player.play()
  }

  /** Stops playback where it stands. See `play()` for why this is not just the toggle. */
  pause(): void {
    this.playAfterHold = false
    if (this.playbackState !== "playing") return
    this.togglePlayPause()
  }

  /** The already-computed, human-readable elapsed-position/total-duration text this element's own
   * (possibly hidden, see showToolbar) time labels show — exposed so a composing element's
   * external playback row (see SightingEditorElement) can display the same text instead of re-
   * deriving it. This is NOT just a convenience: `currentTime`/`seekableDuration` are `Player`'s
   * own TIMELINE-position units, which advance at `playbackRate`× real wall-clock speed — that
   * rate is exactly `timelineDuration / realDurationMs` (see updateTimeLabels), so it's almost
   * never 1. Formatting those raw values directly as if they were real milliseconds shows a
   * duration that doesn't match the declared real observation length and ticks at the wrong
   * real-time speed. `formatPosition`/`formatEndOfTimeline` already do this scaling correctly;
   * reading their last-computed output is simpler and safer than duplicating that math
   * externally. */
  get positionLabel(): string {
    return this.timeStartLabel.textContent ?? ""
  }

  get durationLabel(): string {
    return this.timeEndLabel.textContent ?? ""
  }

  /** Whether the counters are currently showing a clock. False when they show elapsed time, and
   * also false when the observation has no start time at all — there is then no clock to show. */
  get showingClockTime(): boolean {
    return this.canShowClockTime
  }

  /** Whether switching is offered at all: an observation with no recorded start time has only one
   * of the two readings available, so its counters are plain text rather than a control. */
  get canSwitchTimeDisplay(): boolean {
    return this.realStartMs !== undefined
  }

  /**
   * The moments of this observation that something outside it points at: a passage of an interview, say. Marked on the bar, each a way
   * to the instant it names. The recording says nothing of them — they are the case's doing, and go when the case says so.
   */
  set citedMoments(moments: ReadonlyArray<{ at: number, quote?: string, open?: () => void }>) {
    this.cited = [...moments]
    this.refreshCitedMarks()
  }

  private refreshCitedMarks(): void {
    const duration = this.player.seekableDuration
    this.citedMarks.replaceChildren(...(duration > 0 ? this.cited : []).map(moment => {
      const mark = document.createElement("button")
      mark.type = "button"
      mark.className = "cited-mark"
      // What points at it is an interview: its icon, the one the case gives interviews everywhere else, not a keyframe's diamond.
      mark.innerHTML = Icons.INTERVIEW
      mark.style.left = `${Math.min(Math.max((moment.at * 1000) / duration, 0), 1) * 100}%`
      // Named by the moment it tells of, when the recording names one there ("B · « … »"), as the moment's own tick is.
      const named = this.milestonesOnShow.find(milestone => Math.abs(milestone.t - moment.at * 1000) < 50)
      const label = named ? this.said.read(named.label) : undefined
      const name = [label, moment.quote].filter(Boolean).join(" · ")
      mark.title = name
      mark.setAttribute("aria-label", name)
      mark.addEventListener("click", () => {
        this.player.seek(moment.at * 1000)
        moment.open?.()
      })
      return mark
    }))
  }

  /**
   * Says where the replay has got to, for whoever follows it from outside — a dialogue of the case beside it, say (see CaseElement).
   *
   * Not every frame: ten times a second is finer than anything a reader can read, and an event per frame is the kind of per-frame work
   * the render loop must not carry. `timedisplaychange` is NOT this: it fires when the counters swap between the clock and the elapsed
   * time, which is why something following it never moved.
   */
  private sayTimeMoved(t: number): void {
    if (Math.abs(t - this.timeSaid) < UfoElement.TIME_SAID_EVERY_MS) return
    this.timeSaid = t
    this.dispatchEvent(new CustomEvent(TIME_CHANGE_EVENT, { bubbles: true, composed: true, detail: { at: t / 1000 } }))
  }

  /**
   * Swaps the counters between the time of day and time elapsed.
   *
   * Public because the editor shows the same two values in its own toolbar (see
   * SightingEditorElement.updateTimeLabels) and its counters must switch the same way — one piece of
   * state, read by both, rather than each keeping its own idea of what is being displayed.
   */
  toggleTimeDisplay(): void {
    if (!this.canSwitchTimeDisplay) return
    this.showClockTime = !this.showClockTime
    this.updateTimeLabels()
    this.updateTimeLabelTitles()
    this.dispatchEvent(new CustomEvent("timedisplaychange", { bubbles: true, composed: true }))
  }

  /** True only when a clock is both wanted and available. */
  private get canShowClockTime(): boolean {
    return this.realStartMs !== undefined && this.showClockTime
  }

  /** Hides this element's own overlaid play/seek/loop bar — set by a composing element that
   * drives an external playback UI of its own instead (see SightingEditorElement, which needs the
   * bottom of the canvas free for dragging/resizing shapes; the overlay's seek `<input>` is
   * `flex: 1` and would otherwise intercept nearly the full width of that area). Only `.toolbar`
   * is affected — except the fullscreen button at its end, which goes back to the picture's
   * top-right corner rather than disappearing with it: once fullscreen, the picture is all there
   * is, and a way out has to stand on it. */
  set showToolbar(show: boolean) {
    this.toolbar.classList.toggle("hidden", !show)
    if (show) {
      this.controlsRight.appendChild(this.fullscreenButton)
    } else {
      this.cornerButtons.appendChild(this.fullscreenButton)
    }
  }

  /** Exposed so SightingEditorElement can avoid editing/resyncing appearance while actively
   * playing, when the playhead is a moving target rather than a specific instant. */
  get playbackState(): PlaybackState {
    return this.player.playbackState
  }

  /** How many of the timeline's milliseconds pass in one real one — see positionLabel. */
  get playbackRate(): number {
    return this.player.playbackRate
  }

  /** A time-lapse preview can run faster without altering the recording or its clock labels. */
  set viewingSpeed(speed: number) {
    this.player.viewingSpeed = Number.isFinite(speed) && speed > 0 ? speed : 1
  }

  get viewingSpeed(): number {
    return this.player.viewingSpeed
  }

  get selectedSourceIds(): ReadonlySet<string> {
    return this.highlightedSourceIds
  }

  /** The sighting's reported real-world duration in seconds (event.durationSeconds) — takes
   * precedence over endTime/time when computing playback speed (see sightingDurationMs).
   * Exposed so SightingEditorElement can offer a duration input in its own editor UI, patching
   * just this field rather than reconstructing the whole Sighting/Timeline via sightingData. */
  get durationSeconds(): number | undefined {
    return this.currentSighting.event.durationSeconds
  }

  set durationSeconds(seconds: number | undefined) {
    this.currentSighting.event.durationSeconds = seconds
    this.updateTimeLabels()
    // updateTimeLabels() alone doesn't touch the seek bar's own range — without this, the
    // slider stayed capped at timeline.duration (e.g. 0 on a still-empty recording) even
    // though a longer real duration is now known and seekable (see Player.seekableDuration).
    this.refresh()
    // Declaring a real duration (or clearing one back to nothing recorded) changes
    // seekableDuration, which is what decides whether Play is even enabled — see
    // updatePlayPauseButton().
    this.updatePlayPauseButton()
  }

  /** Exposed so SightingEditorElement can visually flag the shape(s) currently selected in its own
   * editor UI, reusing CanvasRenderer's existing selection-handle rendering — purely a
   * paint-time hint, never persisted (Shape.selected is never written by any Timeline/JSON
   * code path, so this can't leak into a saved sighting). A single selected id gets the same
   * per-shape handle treatment as before; multiple ids get individual outlines plus one shared
   * group-bbox handle overlay — see onFrame. */
  set selectedSourceIds(ids: ReadonlySet<string> | Iterable<string>) {
    const next = new Set(ids)
    const unchanged =
      next.size === this.highlightedSourceIds.size && [...next].every(id => this.highlightedSourceIds.has(id))
    if (unchanged) return
    this.highlightedSourceIds = next
    this.refresh()
  }

  /** True when a shape — titled or not — sits at (x, y) in this element's own fixed 640x360 canvas
   * drawing space, at the current playhead. Exposed so a composing SceneElement's own hover
   * tooltip (handlePointerMove) can check this first before falling through to a celestial body
   * or decor object's name — whenever a shape is there, it (not whatever's behind it) is what the
   * pointer is actually hovering; this element's own tooltip already handles that case
   * (see handlePointerMove's own doc comment). A shape the decor hides in the scene still answers
   * here: what is hidden per pixel is not known to this layer, and a name for a thing just out of
   * sight behind a car is not a wrong answer. */
  hasVisibleShapeAt(x: number, y: number): boolean {
    return this.shapeAt(x, y) !== undefined
  }

  /**
   * Re-reads the timeline's duration into the seek slider and repaints the
   * current frame — call after externally mutating `sighting.timeline`
   * (e.g. SightingEditorElement adding keyframes while recording).
   */
  refresh(): void {
    this.applyFrameFormat()
    this.updateMuteButton()
    // Re-derives the real start/duration too: editing the observation's own start time (an EDTF
    // field in the editor) mutates event.time in place, and the clock the player shows is built
    // from a cached copy of it — without this, changing "Observation start" left the seek bar's
    // own labels reading the previous time until the whole recording was reloaded.
    this.updateTimeLabels()
    this.seekInput.max = String(this.player.seekableDuration)
    this.refreshMilestoneMarks()
    this.updateMilestonesButton()
    this.updateObserverMap()
    this.updateReferences()
    this.updateTracesButton()
    this.player.seek(this.player.time)
  }

  /**
   * Paints the shapes, their handles and the overlay again at the same instant, after `selectionShown` or `overlayPainter` changed, and tells
   * nobody: the instant has not moved, and a composing scene hearing a "timeupdate" redraws the whole world (see SceneElement.handleTimeUpdate),
   * which on a heavy case took a second for an editor tab that only changes what is painted over it.
   */
  repaintOverlay(): void {
    this.quietFrame = true
    try {
      this.player.seek(this.player.time)
    } finally {
      this.quietFrame = false
    }
  }

  /** Set while repaintOverlay paints: the frame is the same instant, and is not announced. */
  private quietFrame = false

  /**
   * Puts the toggles — the account's moments, the pictures of the place and their opacity, the
   * observer's map — into `host`, or, when `host` is undefined, into this element's own playback
   * bar, just before the fullscreen button that ends it. Never over the picture: its top-right
   * corner is the observer's map's. A composing element with a
   * toolbar of its own (see SightingElement, and the editor) hosts them there so that they stand
   * with the rest of what that element says about the observation. The buttons are the same
   * elements wherever they stand, so every listener and every state they carry move with them;
   * a host styles them, the playback bar already does.
   */
  hostControls(host: HTMLElement | undefined): void {
    // The slider after the button it is the slider of, as the volume's is after the sound's.
    const controls = [this.milestonesButton, this.referencesButton, this.referenceOpacityInput, this.tracesButton, this.observerMapButton]
    if (host) {
      for (const control of controls) host.appendChild(control)
    } else {
      const end = this.fullscreenButton.parentElement === this.controlsRight ? this.fullscreenButton : null
      for (const control of controls) this.controlsRight.insertBefore(control, end)
    }
  }

  /** Whether the reader has the pictures of the place on — see SceneReference. */
  get referencesShown(): boolean {
    return this.referencesShownState
  }

  /** How much of them the reader is showing, 0 to 1. */
  get referenceOpacity(): number {
    return Number(this.referenceOpacityInput.value)
  }

  /** Whether the recording has several pictures, which the reader then handles one by one. */
  private get severalReferences(): boolean {
    return this.currentSighting.references.length > 1
  }

  toggleReferences(): void {
    if (this.severalReferences) {
      this.toggleReferencesMenu()
      return
    }
    this.referencesShownState = !this.referencesShownState
    this.updateReferencesButton()
    this.dispatchReferenceView()
  }

  /**
   * Offers the pictures for every recording that carries any, and starts the slider where the
   * recording's first picture asks — until the reader has moved it, after which it is theirs.
   */
  private updateReferences(): void {
    const references = this.currentSighting.references
    if (!this.referenceOpacityTouched && references.length > 0) {
      const opacity = String(references[0]!.opacity)
      // Told to the scene too, as a move of the slider is: one recording followed by another that states its picture otherwise (a reading
      // that hides the film it compares with) kept the first one's opacity in the scene while the slider showed the second's.
      if (this.referenceOpacityInput.value !== opacity) {
        this.referenceOpacityInput.value = opacity
        if (!this.severalReferences) this.dispatchReferenceView()
      }
    }
    // What the reader chose for a picture stays while the picture is there; a picture gone takes its view with it.
    for (const id of [...this.referenceViews.keys()]) if (!references.some(reference => reference.id === id)) this.referenceViews.delete(id)
    if (!this.severalReferences) this.closeReferencesMenu()
    else if (!this.referencesMenu.hidden) this.renderReferencesMenu()
    this.updateReferencesButton()
    if (this.severalReferences) this.dispatchReferenceView()
  }

  private viewOfReference(reference: { id: string, opacity: number }): { shown: boolean, opacity: number } {
    let view = this.referenceViews.get(reference.id)
    if (!view) {
      view = { shown: true, opacity: reference.opacity }
      this.referenceViews.set(reference.id, view)
    }
    return view
  }

  private toggleReferencesMenu(): void {
    if (this.referencesMenu.hidden) this.openReferencesMenu()
    else this.closeReferencesMenu()
  }

  private openReferencesMenu(): void {
    this.renderReferencesMenu()
    this.referencesMenu.hidden = false
    this.placeReferencesMenu()
    this.referencesButton.setAttribute("aria-expanded", "true")
    document.addEventListener("pointerdown", this.handleReferencesMenuOutside, true)
    document.addEventListener("keydown", this.handleReferencesMenuKey, true)
  }

  private closeReferencesMenu(): void {
    if (this.referencesMenu.hidden) return
    this.referencesMenu.hidden = true
    this.referencesButton.setAttribute("aria-expanded", "false")
    document.removeEventListener("pointerdown", this.handleReferencesMenuOutside, true)
    document.removeEventListener("keydown", this.handleReferencesMenuKey, true)
  }

  /** A press anywhere but on the list or its button closes it. */
  private readonly handleReferencesMenuOutside = (event: Event): void => {
    const path = event.composedPath()
    if (path.includes(this.referencesMenu) || path.includes(this.referencesButton)) return
    this.closeReferencesMenu()
  }

  private readonly handleReferencesMenuKey = (event: KeyboardEvent): void => {
    if (event.key !== "Escape") return
    this.closeReferencesMenu()
    this.referencesButton.focus()
  }

  /** Above the button, as a select opening upwards: its left edge on the button's, kept within the window. */
  private placeReferencesMenu(): void {
    const button = this.referencesButton.getBoundingClientRect()
    const menu = this.referencesMenu
    const margin = 4
    menu.style.bottom = `${Math.max(margin, window.innerHeight - button.top + margin)}px`
    menu.style.top = "auto"
    const width = menu.getBoundingClientRect().width
    menu.style.left = `${Math.max(margin, Math.min(button.left, window.innerWidth - width - margin))}px`
  }

  /** One row per picture: a box to show it or hide it, its name, and how much of it shows. */
  private renderReferencesMenu(): void {
    const rows = this.currentSighting.references.map(reference => {
      const view = this.viewOfReference(reference)
      const name = this.said.read(reference.title as never) ?? reference.id
      const row = document.createElement("div")
      row.className = "reference-row"
      const label = document.createElement("label")
      const box = document.createElement("input")
      box.type = "checkbox"
      box.checked = view.shown
      const text = document.createElement("span")
      text.textContent = name
      text.title = name
      label.append(box, text)
      const slider = document.createElement("input")
      slider.type = "range"
      slider.min = "0"
      slider.max = "1"
      slider.step = "0.05"
      slider.value = String(view.opacity)
      slider.title = (this.messages?.referenceOpacity ?? "")
      slider.setAttribute("aria-label", `${(this.messages?.referenceOpacity ?? "")}: ${name}`)
      slider.disabled = !view.shown
      box.addEventListener("change", () => {
        view.shown = box.checked
        slider.disabled = !view.shown
        this.updateReferencesButton()
        this.dispatchReferenceView()
      })
      slider.addEventListener("input", () => {
        view.opacity = Number(slider.value)
        this.dispatchReferenceView()
      })
      row.append(label, slider)
      return row
    })
    this.referencesMenu.setAttribute("aria-label", (this.messages?.referencesMenu ?? ""))
    this.referencesMenu.replaceChildren(...rows)
  }

  private updateReferencesButton(): void {
    const any = this.currentSighting.references.length > 0
    const several = this.severalReferences
    // With several pictures the button opens their list, and is lit while any of them shows.
    const lit = several ? this.currentSighting.references.some(reference => this.viewOfReference(reference).shown) : this.referencesShownState
    this.referencesButton.hidden = !any
    this.referenceOpacityInput.hidden = !any || !this.referencesShownState || several
    this.referencesButton.setAttribute("aria-pressed", String(lit))
    if (several) this.referencesButton.setAttribute("aria-haspopup", "true")
    else this.referencesButton.removeAttribute("aria-haspopup")
    UfoElement.setIcon(this.referencesButton, lit ? PlayerIcons.PICTURES_ON : PlayerIcons.PICTURES_OFF)
    const label = several ? (this.messages?.referencesMenu ?? "") : this.referencesShownState ? (this.messages?.hideReferences ?? "") : (this.messages?.showReferences ?? "")
    this.referencesButton.title = label
    this.referencesButton.setAttribute("aria-label", label)
    this.referenceOpacityInput.title = (this.messages?.referenceOpacity ?? "")
    this.referenceOpacityInput.setAttribute("aria-label", (this.messages?.referenceOpacity ?? ""))
  }

  /** Whether the reader has the investigator's lines on — see InvestigatorTrace. */
  get tracesShown(): boolean {
    return this.tracesShownState
  }

  toggleTraces(): void {
    this.tracesShownState = !this.tracesShownState
    this.updateTracesButton()
    this.updateObserverMap()
    this.dispatchEvent(new CustomEvent("traceview", { detail: { shown: this.tracesShown } }))
  }

  /** Offered for every recording that carries a trace, and for no other. */
  private updateTracesButton(): void {
    this.tracesButton.hidden = this.currentSighting.traces.length === 0
    this.tracesButton.setAttribute("aria-pressed", String(this.tracesShownState))
    UfoElement.setIcon(this.tracesButton, this.tracesShownState ? PlayerIcons.TRACES_ON : PlayerIcons.TRACES_OFF)
    const label = this.tracesShownState ? (this.messages?.hideTraces ?? "") : (this.messages?.showTraces ?? "")
    this.tracesButton.title = label
    this.tracesButton.setAttribute("aria-label", label)
  }

  /** Tells whoever draws the scene what the reader wants of the pictures — see SceneElement. */
  private dispatchReferenceView(): void {
    // For several pictures, each one's own view: the picture is drawn with `opacity` if `shown`, and not at all otherwise.
    const views = this.severalReferences
      ? Object.fromEntries(this.currentSighting.references.map(reference => [reference.id, { ...this.viewOfReference(reference) }]))
      : undefined
    this.dispatchEvent(new CustomEvent("referenceview", { detail: { shown: this.referencesShown, opacity: this.referenceOpacity, views } }))
  }

  /**
   * Draws one mark per named moment on the seek bar, at its own position along the recording.
   *
   * Marks, not cuts: the recording plays straight through them (see Milestone). Each is a real
   * button so it can be reached by keyboard and jumped to, and carries the account's own sentence
   * as its accessible name — a bar of unlabelled ticks would say only that something happens here.
   */
  private refreshMilestoneMarks(): void {
    const duration = this.player.seekableDuration
    const milestones = duration > 0 ? sortedMilestones(this.milestonesOnShow) : []
    this.milestoneMarks.replaceChildren(
      ...milestones.map(milestone => {
        const mark = document.createElement("button")
        mark.type = "button"
        mark.className = "milestone-mark"
        mark.style.left = `${Math.min(Math.max(milestone.t / duration, 0), 1) * 100}%`
        const label = this.said.read(milestone.label) ?? ""
        const note = this.said.read(milestone.note)
        const name = note ? `${label} — ${note}` : label
        mark.title = name
        mark.setAttribute("aria-label", name)
        mark.dataset.t = String(milestone.t)
        mark.addEventListener("click", () => this.player.seek(milestone.t))
        return mark
      })
    )
    this.refreshCitedMarks()
    this.refreshSeekSegments(duration, milestones.map(milestone => milestone.t))
    this.refreshMomentsPicker(milestones)
  }

  /**
   * The picker of moments: present when the account names some (and they are on), it shows the one
   * now on show, and a list of them all to go to. Choosing one is going there — the recording is
   * where that moment begins, playing or not, as a chapter of a video is.
   */
  private refreshMomentsPicker(milestones: ReadonlyArray<{ t: number; label?: unknown; note?: unknown }>): void {
    const shown = this.milestonesShown && milestones.length > 0
    this.momentsBox.hidden = !shown
    this.closeMomentsMenu()
    this.momentsMenu.replaceChildren(...milestones.map(milestone => {
      const item = document.createElement("li")
      const button = document.createElement("button")
      button.type = "button"
      button.dataset.t = String(milestone.t)
      const label = this.said.read(milestone.label as never) ?? ""
      const note = this.said.read(milestone.note as never)
      button.textContent = note ? `${label} — ${note}` : label
      button.addEventListener("click", () => {
        this.player.seek(milestone.t)
        this.closeMomentsMenu()
      })
      item.appendChild(button)
      return item
    }))
    this.momentsButton.title = (this.messages?.moments ?? "")
    this.showCurrentMoment(undefined)
  }

  /** Names the moment on show in the picker's button, and marks it in the list. Written only when it
   * changes: this runs on every frame. */
  private showCurrentMoment(current: { t: number; label?: unknown; note?: unknown } | undefined): void {
    const text = current ? this.said.read(current.label as never) ?? "" : ""
    const shown = text || (this.messages?.moments ?? "")
    if (this.momentsCurrent.textContent !== shown) this.momentsCurrent.textContent = shown
    for (const button of this.momentsMenu.querySelectorAll("button")) {
      const isCurrent = current !== undefined && Number(button.dataset.t) === current.t
      if ((button.getAttribute("aria-current") === "true") !== isCurrent) button.setAttribute("aria-current", String(isCurrent))
    }
  }

  private toggleMomentsMenu(): void {
    if (this.momentsMenu.hidden) {
      this.momentsMenu.hidden = false
      this.momentsButton.setAttribute("aria-expanded", "true")
    } else {
      this.closeMomentsMenu()
    }
  }

  private closeMomentsMenu(): void {
    this.momentsMenu.hidden = true
    this.momentsButton.setAttribute("aria-expanded", "false")
  }

  /** A press anywhere else, or Escape, closes the list. */
  private readonly handleMomentsDismiss = (event: Event): void => {
    if (this.momentsMenu.hidden) return
    if (event instanceof KeyboardEvent) {
      if (event.key === "Escape") this.closeMomentsMenu()
      return
    }
    if (!event.composedPath().some(node => node === this.momentsMenu || node === this.momentsButton)) this.closeMomentsMenu()
  }

  /** The bar's segments, one per stretch between two moments (or the one whole bar, without any),
   * and what each is filled with — see paintSeekProgress. */
  private seekSegmentList: Array<{ start: number; end: number; element: HTMLElement; played: HTMLElement; hover: HTMLElement }> = []

  /**
   * Cuts the bar where the moments begin. A moment at the very start, or past the end, cuts nothing:
   * an empty first segment would be a bar that begins with a gap. Turned off with the moments
   * themselves (see setMilestonesShown), which leaves the bar whole.
   */
  private refreshSeekSegments(duration: number, moments: readonly number[]): void {
    const cuts = this.milestonesShown && duration > 0
      ? [...new Set(moments.filter(t => t > 0 && t < duration))].sort((a, b) => a - b)
      : []
    const bounds = [0, ...cuts, Math.max(duration, 0)]
    this.seekSegmentList = []
    const segments: HTMLElement[] = []
    for (let i = 0; i < bounds.length - 1; i++) {
      const segment = document.createElement("div")
      segment.className = "seek-segment"
      segment.style.flexGrow = String(Math.max(bounds[i + 1]! - bounds[i]!, 1))
      const hover = document.createElement("i")
      hover.className = "seek-hover"
      const played = document.createElement("i")
      played.className = "seek-played"
      segment.append(hover, played)
      segments.push(segment)
      this.seekSegmentList.push({ start: bounds[i]!, end: bounds[i + 1]!, element: segment, played, hover })
    }
    this.seekSegments.replaceChildren(...segments)
    this.paintSeekProgress(this.player.time)
  }

  /** How much of a segment a position has reached, as a CSS percentage. */
  private static fillOf(segment: { start: number; end: number }, t: number): string {
    const span = segment.end - segment.start
    const share = span > 0 ? (t - segment.start) / span : t >= segment.end ? 1 : 0
    return `${Math.min(Math.max(share, 0), 1) * 100}%`
  }

  /** Fills the segments up to the playhead and moves the dot to it. Cheap enough for every frame:
   * a handful of style writes, no layout read. */
  /** The thumbnail's own bar and time left — see MINIFIED_ATTRIBUTE. */
  private paintMiniProgress(t: number): void {
    const duration = this.player.seekableDuration
    const share = `${duration > 0 ? Math.min(Math.max(t / duration, 0), 1) * 100 : 0}%`
    this.miniPlayed.style.width = share
    this.miniDot.style.left = share
    this.miniRemaining.textContent = this.formatRemaining(t)
  }

  private readonly miniDot: HTMLElement
  /** The position being dragged to, over the handle of a thumbnail's timeline. */
  private readonly miniScrubTime: HTMLElement

  private paintSeekProgress(t: number): void {
    for (const segment of this.seekSegmentList) segment.played.style.width = UfoElement.fillOf(segment, t)
    const duration = this.player.seekableDuration
    this.seekDot.style.left = `${duration > 0 ? Math.min(Math.max(t / duration, 0), 1) * 100 : 0}%`
  }

  /**
   * What the pointer is over on the bar: the bar lit up to it, and the preview above — the moment's
   * name and time, and the picture when whoever composes this element can draw one.
   */
  private hoverSeek(event: PointerEvent): void {
    // Only while the pointer passes over the bar: during a drag the scene shows the instant itself, and the preview would cover it.
    if (event.buttons !== 0) {
      this.seekPreview.hidden = true
      return
    }
    const rect = this.seekInput.getBoundingClientRect()
    const duration = this.player.seekableDuration
    if (rect.width <= 0 || duration <= 0) return
    const share = Math.min(Math.max((event.clientX - rect.left) / rect.width, 0), 1)
    const t = share * duration
    const last = this.seekSegmentList.length - 1
    this.seekSegmentList.forEach((segment, index) => {
      segment.hover.style.width = UfoElement.fillOf(segment, t)
      segment.element.classList.toggle("hovered", t >= segment.start && (t < segment.end || index === last))
    })
    const milestones = this.milestonesShown ? this.milestonesOnShow : []
    const moment = milestones.length > 0 ? resolveMilestoneAt(milestones, t) : undefined
    // The label AND the account's sentence: "D" alone says nothing to whoever has not read the list.
    const label = moment ? this.said.read(moment.label) ?? "" : ""
    const note = moment ? this.said.read(moment.note) : undefined
    const title = note ? `${label} — ${note}` : label
    this.seekPreviewTitle.textContent = title
    this.seekPreviewTime.textContent = this.formatPosition(t)
    this.seekPreview.hidden = false
    const width = this.seekPreview.offsetWidth
    this.seekPreview.style.left = `${Math.min(Math.max(share * rect.width - width / 2, 0), Math.max(rect.width - width, 0))}px`
    this.paintSeekPreview(t)
  }

  private leaveSeek(): void {
    for (const segment of this.seekSegmentList) {
      segment.hover.style.width = "0"
      segment.element.classList.remove("hovered")
    }
    this.seekPreview.hidden = true
  }

  /**
   * Draws what the picture is at `t` into the given canvas, or nothing — set by a composing element
   * that can (see SceneElement). Without one, the preview is the moment's name and time alone.
   * Called on every move of the pointer over the bar, so it answers for itself how much it draws.
   */
  seekPreviewPainter?: (t: number, canvas: HTMLCanvasElement) => void

  private paintSeekPreview(t: number): void {
    const painter = this.seekPreviewPainter
    this.seekPreviewCanvas.hidden = painter === undefined
    painter?.(t, this.seekPreviewCanvas)
  }

  /**
   * Draws what the editor lays over the picture to be handled — a selected object's frame and handles, the picture's own —
   * on a layer of the screen's resolution, still in the picture's coordinates.
   *
   * The picture is 360 pixels high whatever the screen: drawn on it, a one-pixel line is two or three pixels of blur once
   * stretched, and a handle's square is a smudge. Everything that is drawn here is the author's to read to the pixel.
   * Where there is no such layer to draw on (no layout, a drawing surface that cannot be scaled), it goes on the picture
   * as it always did.
   */
  private paintChrome(draw: (renderer: CanvasRenderer) => void): void {
    const context = this.chromeCanvas.getContext("2d")
    const wanted = this.overlayPainter !== undefined || this.selectionShown
    if (!wanted && !this.chromeDirty) return
    const cssWidth = this.chromeCanvas.clientWidth
    const cssHeight = this.chromeCanvas.clientHeight
    if (!context || typeof context.setTransform !== "function" || cssWidth === 0 || cssHeight === 0) {
      draw(this.canvasRenderer)
      return
    }
    const ratio = window.devicePixelRatio || 1
    const width = Math.max(1, Math.round(cssWidth * ratio))
    const height = Math.max(1, Math.round(cssHeight * ratio))
    // Assigning a size resets the surface: only when it is not the one it already has.
    if (this.chromeCanvas.width !== width) this.chromeCanvas.width = width
    if (this.chromeCanvas.height !== height) this.chromeCanvas.height = height
    context.setTransform(1, 0, 0, 1, 0, 0)
    context.clearRect(0, 0, width, height)
    this.chromeDirty = false
    if (!wanted) return
    context.setTransform(width / this.canvas.width, 0, 0, height / this.canvas.height, 0, 0)
    this.chromeRenderer ??= new CanvasRenderer(context)
    this.chromeDirty = true
    draw(this.chromeRenderer)
  }

  /** What the last frame drew on the chrome layer, kept to draw again — see repaintChrome. */
  private chromeDraw?: (renderer: CanvasRenderer) => void

  /**
   * Draws the chrome layer again from what the last frame drew, reading the overlay painter anew.
   * The frame paints it BEFORE its timeupdate reaches a composing scene, so a frame laid over a
   * 3D body (see overlayPainter) was read from the body's PREVIOUS instant: stepping through
   * keyframes, the handles always stood one keyframe behind. The scene calls this once it has
   * moved the body.
   */
  repaintChrome(): void {
    if (this.chromeDraw && this.overlayPainter) this.paintChrome(this.chromeDraw)
  }

  /** The pointer that is dragging the bar with a finger or a pen, if any. */
  private scrubbingPointer?: number

  /**
   * A finger drags the bar itself, rather than leaving that to the range input underneath: its thumb
   * is zero-wide (see .seek-track #seek, so that a position along the input is the same along the
   * segments), and a touch screen only drags a slider by grabbing its thumb. A tap on the bar jumped
   * to where it landed, and a drag from there did nothing — the picture and the preview followed the
   * finger, the playhead did not. A mouse needs none of this: the input drags perfectly well.
   */
  private beginTouchScrub(event: PointerEvent): void {
    if (event.pointerType === "mouse") return
    this.scrubbingPointer = event.pointerId
    try {
      this.seekInput.setPointerCapture(event.pointerId)
    } catch {
      // Captured or gone already: the moves still reach the bar while the finger is over it.
    }
    this.seekToPointer(event)
  }

  private touchScrub(event: PointerEvent): void {
    if (event.pointerId === this.scrubbingPointer) this.seekToPointer(event)
  }

  private endTouchScrub(event: PointerEvent): void {
    if (event.pointerId !== this.scrubbingPointer) return
    this.scrubbingPointer = undefined
    this.seekToPointer(event)
  }

  private seekToPointer(event: PointerEvent): void {
    const rect = this.seekInput.getBoundingClientRect()
    const duration = this.player.seekableDuration
    if (rect.width <= 0 || duration <= 0) return
    const share = Math.min(Math.max((event.clientX - rect.left) / rect.width, 0), 1)
    this.player.seek(this.snapSeekToMark(share * duration))
  }

  /** Whether the next seek from the bar may snap to a mark: only the first one of a press, so that
   * a drag that passes a mark does not stick to it. */
  private seekSnapArmed = false

  /** Half the width of a mark's own hit area, in pixels of the bar. */
  private static readonly MARK_SNAP_PX = 6

  /** The moment whose mark stands within reach of a position along the bar, if any. */
  private markNear(t: number): { t: number; name: string } | undefined {
    const duration = this.player.seekableDuration
    const width = this.seekInput.getBoundingClientRect().width
    if (duration <= 0 || width <= 0) return undefined
    const reachMs = (UfoElement.MARK_SNAP_PX / width) * duration
    let nearest: { t: number; name: string } | undefined
    for (const mark of this.milestoneMarks.children as HTMLCollectionOf<HTMLElement>) {
      const markT = Number(mark.dataset.t)
      if (Math.abs(markT - t) > reachMs) continue
      if (!nearest || Math.abs(markT - t) < Math.abs(nearest.t - t)) nearest = { t: markT, name: mark.title }
    }
    return nearest
  }

  /** A press on the bar within a few pixels of a mark lands exactly on that moment — what
   * clicking the mark used to do, now that the bar keeps the pointer (see .milestone-mark). */
  private snapSeekToMark(t: number): number {
    if (!this.seekSnapArmed) return t
    this.seekSnapArmed = false
    return this.markNear(t)?.t ?? t
  }

  /** The bar says which moment the pointer is over, as the mark's own tooltip used to. */
  private nameMarkUnder(event: PointerEvent): void {
    const rect = this.seekInput.getBoundingClientRect()
    const duration = this.player.seekableDuration
    if (rect.width <= 0 || duration <= 0) return
    const t = ((event.clientX - rect.left) / rect.width) * duration
    const mark = this.markNear(t)
    if (mark) this.seekInput.title = mark.name
    else this.seekInput.removeAttribute("title")
  }

  /** Names the moment the recording is currently in — the last one reached, held until the next,
   * which is how every other keyframed field in this model resolves (see resolveMilestoneAt). */
  private showMilestoneAt(t: number): void {
    const current =
      this.milestonesShown && this.milestonesOnShow.length > 0 ? resolveMilestoneAt(this.milestonesOnShow, t) : undefined
    if (this.milestoneCaption.hidden !== !current) this.milestoneCaption.hidden = !current
    this.showCurrentMoment(current)
    if (!current) return
    const title = this.said.read(current.label) ?? ""
    // A real separator in the DOM, not a CSS margin: the caption is read as text as often as it is
    // looked at (a screen reader, a copied line), and "AZamora entend un rugissement" is not a
    // sentence.
    const said = this.said.read(current.note)
    const note = said ? ` — ${said}` : ""
    // Keep an unchanged caption in place across frames, including for assistive technology.
    if (this.milestoneCaption.firstElementChild?.textContent === title && this.milestoneCaption.lastChild?.textContent === note) return
    const label = document.createElement("b")
    label.textContent = title
    const words = document.createElement("span")
    words.textContent = note
    this.milestoneCaption.replaceChildren(label, words)
  }

  /**
   * The instants this frame is made of — one, unless the shutter was open long enough to matter.
   *
   * A photograph is not a moment: it is everything that crossed the frame while the shutter was
   * open, added together. A light that moved becomes a STREAK, and one that was blinking becomes a
   * dashed streak — which is how an aircraft's strobe signs its own picture, and one of the
   * commonest things a observer's photograph turns out to show. So a long exposure is drawn as what
   * it is: the object painted at every instant the shutter was open, each contributing its share.
   *
   * Only for exposures long enough to be seen — a thousandth of a second moves nothing, and paying
   * for sixteen paintings of the same pixel would be waste. And only from the recording's own
   * timeline, which is what actually holds the movement; the sky behind is drawn once, since over
   * these spans nothing celestial moves far (a star crosses a hundredth of a degree in a quarter of
   * a second) — a MINUTES-long pose, which would draw star trails, is a different piece of work.
   */
  private exposureInstants(t: number): { shapes: Map<string, Shape>; share: number }[] {
    const times = this.exposureTimes(t)
    const share = 1 / times.length
    return times.map(instant => ({ shapes: this.shapesAt(instant), share }))
  }

  /**
   * The instants a picture taken at `t` is made of, as times.
   *
   * Public because WHAT IS ON SCREEN is what a pointer is aimed at: a long pose draws the object
   * everywhere it went, and anything hit-testing the single instant `t` would answer "nothing
   * there" over most of a streak the reader can plainly see — which is how an object became
   * impossible to select once it had a pose long enough to move.
   *
   * How many: enough that consecutive paintings OVERLAP, which is a distance and not a duration.
   * The old rule counted time alone (one painting per fiftieth of a second, up to 48) and that is
   * what leaves a long pose visibly BEADED — a ten-second pose across three hundred pixels puts its
   * 48 paintings six pixels apart, and a reader sees the paintings rather than the streak. So the
   * object's own travel across the frame decides it, one instant per couple of pixels, and the
   * old count stands as a floor for a pose in which nothing moved but something changed (a light
   * brightening, a colour turning).
   */
  exposureTimes(t: number = this.currentTime): number[] {
    // The pose BEHIND the instant, ending on it — see ExposureSampling.windowEndingAt.
    const window = ExposureSampling.windowEndingAt(t, this.currentSighting.exposureAt(t) ?? 0)
    if (window.ms < UfoElement.SHORTEST_VISIBLE_EXPOSURE_MS) return [t]
    const byTime = Math.min(
      UfoElement.MAX_EXPOSURE_STEPS,
      Math.max(2, Math.round(window.ms / UfoElement.SHORTEST_VISIBLE_EXPOSURE_MS))
    )
    const byTravel = Math.ceil(this.travelPxOver(window.fromMs, window.ms) / UfoElement.EXPOSURE_STEP_PX)
    const steps = Math.min(UfoElement.MAX_TRAVEL_STEPS, Math.max(byTime, byTravel))
    const times: number[] = []
    for (let step = 0; step < steps; step++) {
      // From the shutter's opening to the instant itself, that last one included: the object's
      // present place is the end of its own streak, and the one a pointer aimed at it must find.
      times.push(window.fromMs + (window.ms * step) / (steps - 1))
    }
    return times
  }

  /** How far the furthest-travelling shape moved across the canvas while the shutter was open —
   * measured between the two ends of the pose, which is what the streak's own length is. */
  private travelPxOver(fromMs: number, exposureMs: number): number {
    const start = this.shapesAt(fromMs)
    const end = this.shapesAt(fromMs + exposureMs)
    let furthest = 0
    for (const [sourceId, from] of start) {
      const to = end.get(sourceId)
      if (!to) continue
      const dx = to.bounds.x + to.bounds.width / 2 - (from.bounds.x + from.bounds.width / 2)
      const dy = to.bounds.y + to.bounds.height / 2 - (from.bounds.y + from.bounds.height / 2)
      furthest = Math.max(furthest, Math.hypot(dx, dy))
    }
    return furthest
  }

  /** Whichever shape a pointer at (x, y) is aimed at in the picture now on screen — the object at
   * any instant of the pose, not only at the playhead. See exposureTimes. A shape drawn too small
   * to stand on (a point of light) is aimed at from within SHAPE_REACH_CSS_PX of it, whatever the
   * size the picture is shown at: a phenomenon can always be found by its name (see Timeline.hitNear). */
  shapeAt(
    x: number,
    y: number,
    excludeSourceIds?: ReadonlySet<string>
  ): { sourceId: string; shape: Shape } | undefined {
    if (this.accountHidden) return undefined
    // The timeline is in the frame's own pixels, the point in the picture's, which may be larger (see displayFrameSizePx).
    const margin = this.screenMarginPx
    x -= margin.x
    y -= margin.y
    const instants = this.exposureTimes()
    const timeline = this.currentSighting.timeline
    for (const instant of instants) {
      const hit = timeline.hitTest(instant, x, y, excludeSourceIds)
      if (hit) return hit
    }
    const shownWidth = this.canvas.getBoundingClientRect().width
    if (shownWidth === 0) return undefined
    const reach = UfoElement.SHAPE_REACH_CSS_PX * this.canvas.width / shownWidth
    for (const instant of instants) {
      const hit = timeline.hitNear(instant, x, y, reach, excludeSourceIds)
      if (hit) return hit
    }
    return undefined
  }

  /** How near a shape, in pixels of the screen, a pointer names it: about a fingertip's half-width on a mouse. */
  private static readonly SHAPE_REACH_CSS_PX = 8

  /** Every shape the recording holds at that instant, the way the player resolves them. */
  private shapesAt(t: number): Map<string, Shape> {
    const shapes = new Map<string, Shape>()
    for (const sourceId of this.currentSighting.timeline.sourceIds) {
      const shape = this.currentSighting.timeline.getSeenShapeAt(t, sourceId)
      if (shape) shapes.set(sourceId, shape)
    }
    return shapes
  }

  /** Below this the shutter froze whatever it saw, and the streak is not worth painting — a
   * fiftieth of a second is about where a hand-held photograph stops showing movement. */
  private static readonly SHORTEST_VISIBLE_EXPOSURE_MS = 20
  /** However long the pose, this many paintings of it. Set by looking: at two dozen, an eight-second
   * streak came out visibly STRIPED — the object moves further than its own width between steps, and
   * a reader sees the steps rather than the streak. Twice that closes it up, and painting one shape
   * fifty times costs nothing worth counting. */
  private static readonly MAX_EXPOSURE_STEPS = 48
  /** How far apart two paintings of the object may land before the streak reads as beads. Two
   * pixels: at six (what a ten-second pose across the frame was getting) the scalloped edges of
   * each painting are plainly visible in the trail. */
  private static readonly EXPOSURE_STEP_PX = 2
  /** The ceiling on that, so a pose across the whole frame cannot ask for a thousand paintings.
   * 320 covers the widest travel this canvas can hold at two pixels a step. */
  private static readonly MAX_TRAVEL_STEPS = 320

  /**
   * Gives the canvas the shape of the picture this recording was actually made in — see
   * Instruments.frameWidthPx.
   *
   * The height never moves, so one degree stays the same number of pixels and nothing a observer
   * drew shifts up or down; only how much sky stands to either side changes. A square 126 frame is
   * as tall as an eye's and half as wide; a phone held upright is narrower still.
   *
   * ONLY WHEN IT ACTUALLY CHANGES: assigning to canvas.width resets the drawing surface, so doing
   * it unconditionally would clear the canvas on every single frame of playback.
   */
  private applyFrameFormat(t: number = this.currentTime): void {
    // The instrument looked through at `t`: a witness who ran for a camera halfway through is seen in the camera's frame from then on.
    const { width, height } = this.displayFrameSizePx(t)
    if (this.canvas.width === width && this.canvas.height === height) return
    this.canvas.width = width
    this.canvas.height = height
    // The displayed box has to follow, or a 360-wide canvas would be stretched back out to the
    // sixteen-by-nine the CSS was holding it at, and the square frame would not look square.
    const frame = this.canvas.parentElement as HTMLElement | null
    frame?.style.setProperty("--frame-aspect", `${width} / ${this.canvas.height}`)
    // A composing scene gives its own frame the same width (see SceneElement.applyFrameFormat).
    this.dispatchEvent(new CustomEvent(UfoElement.FRAME_FORMAT_EVENT))
  }

  /** Fired when the picture's width changes — another instrument, or the screen filled (see fitScreen). */
  static readonly FRAME_FORMAT_EVENT = "frameformatchange"

  /**
   * Whether the picture may widen to the screen's own shape in fullscreen (see displayFrameSizePx). An editor turns it off: what an
   * author draws is stored in the instrument's own frame, and drawing it in a wider one would store it off by the margin.
   */
  get fillsScreen(): boolean {
    return this.picturesScreen
  }

  set fillsScreen(fills: boolean) {
    this.picturesScreen = fills
    // Nor is it looked at through a window, nor offers to be (see Viewing).
    this.viewingMenu.button.hidden = !fills
    this.syncInspectButton()
    if (this.applyViewing()) this.refresh()
  }

  private picturesScreen = true

  /** The shape of the screen the stage fills, width over height, while it is fullscreen — undefined otherwise. */
  private screenAspect?: number

  /**
   * The size the picture is drawn at, at `t`, in the pixels every shape is in: the instrument's own frame (see Instruments.frameWidthPx),
   * or, in fullscreen, the screen's own shape around it.
   *
   * An eye has no frame. Its sixteen by nine is only the shape this project draws a scene in, and in fullscreen it left the sides of a
   * wider screen black, or the top and bottom of a narrower one (reported in issue 1). The frame stays whole, at the same scale, in the
   * middle: its 360 pixels still hold the field, so a degree is the same number of pixels and nothing moves. A wider screen shows more
   * sky to either side, a taller one more above and below, which is what an eye would have had, and NEVER MORE THAN IT HAS (see
   * Instrument.fieldDeg): past its visual field the screen stays black. A device keeps its frame, margins and all, since that frame is
   * what it recorded.
   */
  displayFrameSizePx(t: number = this.currentTime): { width: number, height: number } {
    const instrument = this.currentSighting.instrumentAt(t)
    const ownHeight = ApparentSize.CANVAS_HEIGHT_PX
    const ownWidth = Instruments.frameWidthPx(instrument, ownHeight)
    if (!this.fillsScreen || this.screenAspect === undefined || instrument.frame) return { width: ownWidth, height: ownHeight }
    const wider = this.screenAspect >= ownWidth / ownHeight
    // A window onto the sky is the whole screen: its field is the one the reader sees it under (see Viewing), within no visual field.
    if (this.currentSighting.viewing) return UfoElement.screenShapedPx(ownWidth, ownHeight, this.screenAspect)
    const field = instrument.fieldDeg
    if (!field) return { width: ownWidth, height: ownHeight }
    const projection = ImageProjection.of(instrument, ownHeight, SightingShapes.fovOf(this.currentSighting, t))
    const widest = 2 * projection.angleDegToRadiusPx(field.horizontal / 2)
    const tallest = 2 * projection.angleDegToRadiusPx(field.vertical / 2)
    return {
      width: Math.max(ownWidth, Math.round(Math.min(wider ? ownHeight * this.screenAspect : ownWidth, widest))),
      height: Math.max(ownHeight, Math.round(Math.min(wider ? ownHeight : ownWidth / this.screenAspect, tallest)))
    }
  }

  /** A frame `ownWidth` by `ownHeight` widened, or heightened, to a screen `aspect` times wider than it is tall, at the same scale. */
  private static screenShapedPx(ownWidth: number, ownHeight: number, aspect: number): { width: number, height: number } {
    return aspect >= ownWidth / ownHeight
      ? { width: Math.round(ownHeight * aspect), height: ownHeight }
      : { width: ownWidth, height: Math.round(ownWidth / aspect) }
  }

  /** The player's display settings (see ViewingMenu). */
  private readonly viewingMenu: ViewingMenu

  /** The button that inspects the scene from the witness's place (see PlayerInspection). */
  private readonly inspectButton: HTMLButtonElement

  /** The inspection, once a reader has first asked for one: its code is loaded then and not before. */
  private inspection?: PlayerInspection

  private inspectionScenery?: InspectionScene

  /**
   * What a composing element that draws the scene in 3D lends an inspection (see SceneElement): with it, the player offers to inspect the
   * scene; a bare player, with nothing around the phenomenon to look at, does not.
   */
  get inspectionScene(): InspectionScene | undefined {
    return this.inspectionScenery
  }

  set inspectionScene(scene: InspectionScene | undefined) {
    this.inspectionScenery = scene
    if (!scene) this.inspection?.stop()
    this.syncInspectButton()
  }

  /** Whether the reader is inspecting the scene (see PlayerInspection). */
  get inspecting(): boolean {
    return this.inspection?.isActive ?? false
  }

  /** Offered where there is a scene to look round, to a reader, never to an editor (see fillsScreen) nor on a thumbnail. */
  private syncInspectButton(): void {
    this.inspectButton.hidden = !this.inspectionScenery || !this.picturesScreen || this.minified
  }

  /** Starts inspecting the scene, paused, or goes back to the witness's own look. Public, like togglePlayPause, for a composing element's own control. */
  async toggleInspection(): Promise<void> {
    if (this.inspecting) {
      this.inspection!.stop()
      return
    }
    const scene = this.inspectionScenery
    if (!scene) return
    if (this.playbackState === "playing") this.togglePlayPause()
    if (!this.inspection) {
      const [{ PlayerInspection }, { MapBackdrops }] = await Promise.all([import("./PlayerInspection.js"), import("../modules/providers/terrain/MapBackdrops.js")])
      this.inspectionMapBackdrops ??= MapBackdrops.all()
      const element = this
      this.inspection ??= new PlayerInspection({
        scene,
        stage: this.stageElement,
        canvas: this.canvas,
        root: this.shadow,
        pose: () => {
          const t = this.currentTime
          // The field the account is drawn at, before the magnification the inspection itself sets.
          const pose = unmagnifiedPoseAt(this.currentSighting, t)
          if (!pose) return undefined
          const instrument = this.currentSighting.instrumentAt(t)
          const projection = instrument.projection
          const { width, height } = this.displayFrameSizePx()
          const widestDeg = Magnification.widestFieldDeg(projection, width / ApparentSize.CANVAS_HEIGHT_PX, height / ApparentSize.CANVAS_HEIGHT_PX)
          // The heading the picture is really drawn at, a driver's look ahead of a bend included (see DriverLook).
          const headingDeg = pose.headingDeg === undefined ? undefined : (pose.headingDeg + this.gaitAt(t).yawDeg + 360) % 360
          return { headingDeg, pitchDeg: pose.pitchDeg, fovDeg: pose.fovDeg, widestDeg, projection, visual: Instruments.isVisual(instrument) }
        },
        look: () => ({ yawDeg: this.lookYawDeg, pitchDeg: this.lookPitchDeg }),
        get magnification() {
          return element.currentSighting.magnification
        },
        // Magnified, the view narrows and the world stays: see InspectionScene.turningView.
        magnify: factor => this.inspectionScenery?.turningView
          ? this.inspectionScenery.turningView(() => this.setMagnification(factor)) : this.setMagnification(factor),
        messages: () => this.messages,
        language: () => this.messagesLanguage ?? "en",
        ended: () => this.inspectionEnded()
      })
    }
    // The scene may have been taken away while the code came.
    if (!this.inspectionScenery || this.playbackState === "playing") return
    // Looking round is looking at the recording: whatever covers it until then goes (see announceReveal).
    this.announceReveal()
    this.inspection.start()
    this.updateCaptionSelectable()
    this.inspectButton.setAttribute("aria-pressed", "true")
    this.inspectButton.innerHTML = PlayerIcons.INSPECT_ON
    this.offerMapBackdropsAgain()
    // A map already wider than its photograph may now have the ground around it.
    this.scheduleObserverMapImagery()
  }

  private inspectionEnded(): void {
    this.updateCaptionSelectable()
    this.inspectButton.setAttribute("aria-pressed", "false")
    this.inspectButton.innerHTML = PlayerIcons.INSPECT_OFF
    // The map as it was recorded again, unless its choice is an author's.
    if (this.mapBackdrops.length === 0) this.chooseMapBackdrop(undefined)
    this.offerMapBackdropsAgain()
    this.paintObserverMap(this.currentTime)
  }

  /**
   * Magnifies the picture `factor` times, every shape moved to where the narrower field puts its direction and sized to its angle (see
   * Sighting.magnification, SightingShapes.refield).
   */
  private setMagnification(factor: number, repaint = true): void {
    const sighting = this.currentSighting
    if (factor === sighting.magnification) return
    if (sighting.magnification === 1) {
      // The shapes as the account draws them, given back exactly when the magnification is undone: reprojected there and back, they came
      // back a ten-thousand-billionth of a pixel off, and a file saved then would differ from the one loaded for having been looked at.
      this.unmagnified = { sighting, keyframes: sighting.timeline.allKeyframes.map(keyframe => ({ t: keyframe.t, shapes: [...keyframe.shapes] })) }
    }
    const kept = factor === 1 && this.unmagnified?.sighting === sighting ? this.unmagnified : undefined
    // Captured BEFORE the field changes, since the shapes on screen were drawn under it.
    const fieldBefore = kept ? undefined : new Map(sighting.timeline.allKeyframes.map(keyframe => [keyframe.t, SightingShapes.fovOf(sighting, keyframe.t)]))
    sighting.magnification = factor
    if (kept) for (const keyframe of kept.keyframes) sighting.timeline.addKeyframe(keyframe.t, keyframe.shapes)
    else SightingShapes.refield(sighting, fieldBefore!)
    if (factor === 1) this.unmagnified = undefined
    if (repaint) this.refresh()
  }

  /** The shapes of `sighting` as its account draws them, kept while it is magnified (see setMagnification). */
  private unmagnified?: { sighting: Sighting, keyframes: ReadonlyArray<{ t: number, shapes: ShapeState[] }> }

  /**
   * The way the reader looks at the picture now (see Viewing): through a window when they said so, the recording was seen with the eyes,
   * and the picture is not an editor's (see fillsScreen). The window is as wide as the reader sees the picture: the screen's whole width
   * in fullscreen, the part of it the player takes up otherwise. Undefined when the picture is not laid out, and nothing can be measured.
   */
  private wantedViewing(): Viewing | undefined {
    const sighting = this.currentSighting
    const applies = Viewing.appliesTo(Instruments.byId(sighting.instrumentId))
    this.viewingMenu.applies = applies
    if (!this.fillsScreen || !applies || !ViewingPreferences.window) return undefined
    const ownHeight = ApparentSize.CANVAS_HEIGHT_PX
    const ownWidth = Instruments.frameWidthPx(Instruments.byId(sighting.instrumentId), ownHeight)
    const widthPx = this.screenAspect === undefined ? ownWidth : UfoElement.screenShapedPx(ownWidth, ownHeight, this.screenAspect).width
    const shownWidth = this.isFullscreen ? undefined : this.canvas.getBoundingClientRect().width
    if (shownWidth === 0) return sighting.viewing
    const screenWidth = window.screen?.width || window.innerWidth
    const fraction = shownWidth === undefined ? 1 : shownWidth / screenWidth
    const curved = ViewingPreferences.curved
    return Viewing.window(Viewing.widthDeg(ViewingPreferences.screenDeg, fraction, curved), widthPx, ownHeight, curved)
  }

  /**
   * Looks at the recording the way the reader now does (see wantedViewing), every shape moved to where the new projection and field put
   * its stated direction and sized to its stated angle, as a change of instrument does (see SightingShapes.reproject). Whether it changed.
   */
  private applyViewing(): boolean {
    const sighting = this.currentSighting
    const wanted = this.wantedViewing()
    if (wanted ? wanted.same(sighting.viewing) : !sighting.viewing) return false
    this.view(wanted)
    return true
  }

  /** Looks at the recording through `viewing`, or as it is drawn without one, every shape reprojected (see applyViewing). */
  private view(viewing: Viewing | undefined): void {
    const sighting = this.currentSighting
    const previous = sighting.instrument
    // Captured BEFORE the viewing changes, since the shapes on screen were drawn under it.
    const fieldBefore = new Map(sighting.timeline.allKeyframes.map(keyframe => [keyframe.t, SightingShapes.fovOf(sighting, keyframe.t)]))
    sighting.viewing = viewing
    SightingShapes.reproject(sighting, previous, fieldBefore)
    // Shapes kept unmagnified were drawn under the former viewing: the magnification is then undone by reprojecting (see setMagnification).
    this.unmagnified = undefined
  }

  /** How far the picture's own frame stands from its top left corner when it is widened to the screen (see displayFrameSizePx), pixels. */
  private get screenMarginPx(): { x: number, y: number } {
    const instrument = this.currentSighting.instrumentAt(this.currentTime)
    const { width, height } = this.displayFrameSizePx()
    return {
      x: (width - Instruments.frameWidthPx(instrument, ApparentSize.CANVAS_HEIGHT_PX)) / 2,
      y: (height - ApparentSize.CANVAS_HEIGHT_PX) / 2
    }
  }

  /**
   * Whether the stage fills the screen: the browser's own fullscreen, or the CSS stand-in.
   *
   * Asked of the stage's own root, not of the document: the stage lives in a shadow root, and `document.fullscreenElement` only ever
   * names that root's host (the <rr0-ufo> or the <rr0-scene> around it), never the stage itself. Compared with the document, the real
   * fullscreen was never recognised: the picture kept its sixteen by nine on every desktop screen, and the button its "enter" icon,
   * while only the stand-in of the iPhones, which asks nothing of the browser, widened it (issue 1).
   */
  private get isFullscreen(): boolean {
    if (this.simulatedFullscreen) return true
    const root = this.fullscreenTarget.getRootNode() as Document | ShadowRoot
    return (root.fullscreenElement ?? null) === this.fullscreenTarget
  }

  /** Measures the screen the stage now fills, or forgets it when it no longer fills one, and gives the picture its width. */
  private fitScreen(): void {
    const fills = this.isFullscreen
    const rect = fills ? this.fullscreenTarget.getBoundingClientRect() : undefined
    const width = rect?.width || window.innerWidth
    const height = rect?.height || window.innerHeight
    const aspect = fills && height > 0 ? width / height : undefined
    if (aspect === this.screenAspect) return
    if (!fills) this.fullscreenIdle?.stop()
    else if (this.screenAspect === undefined && !this.hoverless) this.trackFullscreenIdle()
    this.screenAspect = aspect
    if (fills) window.addEventListener("resize", this.handleScreenResize)
    else window.removeEventListener("resize", this.handleScreenResize)
    // The window's field follows the picture's new width (see Viewing). The new width, and every shape painted again in it.
    this.applyViewing()
    this.refresh()
  }

  /** A phone turned, a window resized while fullscreen: the screen has another shape. */
  private readonly handleScreenResize = () => this.fitScreen()

  /** Converts a pointer event's CSS-pixel position into the canvas's fixed internal 640x360
   * drawing space (where Shape.bounds/Timeline.hitTest operate), correcting for the canvas being
   * displayed responsively at a different CSS size. Mirrors SightingEditorElement's own identical
   * (but private-to-that-class) canvasPointFromEvent — this is the only other call site. */
  private canvasPointFromEvent(event: PointerEvent): { x: number; y: number } | undefined {
    const rect = this.canvas.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return undefined
    return {
      x: ((event.clientX - rect.left) / rect.width) * this.canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * this.canvas.height
    }
  }

  /** When the replay last said where it was, in ms of the recording (see sayTimeMoved). */
  private timeSaid = Number.NEGATIVE_INFINITY
  private static readonly TIME_SAID_EVERY_MS = 100

  private onFrame(t: number, shapesBySource: Map<string, Shape>): void {
    this.sayTimeMoved(t)
    // A seek while inspecting: the heading and the horizon of the new instant (see PlayerInspection).
    if (this.inspection?.isActive) this.inspection.refresh()
    // An observation through two instruments changes its frame where it changes instrument (see ObserverPose.instrument).
    if (this.currentSighting.changesInstrument) this.applyFrameFormat(t)
    this.canvasRenderer.clear(this.canvas.width, this.canvas.height)
    // Selection handles are an editing affordance — hidden while actively playing.
    const selectedIds = this.playbackState !== "playing" ? this.highlightedSourceIds : EMPTY_SELECTION
    // The instrument's own aperture decides whether a dazzling light wears a star — the same
    // statement SceneRenderer.setInstrument makes about the Sun, made here about the observer's own
    // object, which is painted on this overlay instead of in that scene.
    this.canvasRenderer.setStarPoints(Instruments.starPointsOf(this.sighting.instrumentAt(t), resolveObserverPoseAt(this.sighting, t)?.fNumber))
    // The observer's own walk turns the instrument a little as it carries it — a fraction of a degree
    // through an eye, the whole of it through a camera in a walking hand (see Gait, and
    // Instrument.stabilization). Added to the recorded roll here and to the scene's own camera in
    // SceneRenderer.setObserverPose, from the same numbers, so the two layers cannot drift apart.
    const roll = (resolveObserverPoseAt(this.sighting, t)?.rollDeg ?? 0) + this.gaitAt(t).rollDeg
    this.canvasRenderer.setRoll((roll * Math.PI) / 180)
    const instants = this.exposureInstants(t)
    const shift = this.frameShift
    if (this.paintsShapes) {
      for (const instant of instants) {
        for (const [, shape] of instant.shapes) {
          const share = instant.share
          const exposed = share === 1 ? shape : { ...shape, transparency: 1 - (1 - shape.transparency) * share }
          this.canvasRenderer.paintShape(this.shifted(exposed, shift))
        }
      }
    }
    // Drawn ONCE, over the finished picture, and always at the playhead's own instant — not once
    // per painting, which is both a stack of outlines and, since a share below one used to
    // disqualify a painting from being "the selected one", no outline at all on a long pose: a
    // shape stayed selectable and simply stopped LOOKING selected. Where the handles sit against
    // the streak is itself the answer to "which moment am I editing".
    for (const [sourceId, shape] of instants[0].shapes) {
      if (!this.selectionShown || !selectedIds.has(sourceId)) continue
      // A shape standing in the scene gets its handles and nothing else — paintShape would paint
      // the fill too, a flat unoccluded copy over the solid it is meant to be selecting.
      if (!this.paintsShapes) this.canvasRenderer.paintSelectionOnly(this.shifted(shape, shift))
      else if (selectedIds.size === 1) this.canvasRenderer.paintShape({ ...shape, selected: true })
      else this.canvasRenderer.paintMemberOutline(shape)
    }
    void shapesBySource
    const groupBounds = this.selectionShown && selectedIds.size > 1
      ? ShapeHandles.groupBoundsFor([...shapesBySource].filter(([sourceId]) => selectedIds.has(sourceId)).map(([, shape]) => shape.bounds))
      : undefined
    this.chromeDraw = renderer => {
      if (groupBounds) renderer.paintGroupHandles(groupBounds)
      this.overlayPainter?.(renderer)
    }
    this.paintChrome(this.chromeDraw)
    if (this.observerMapFollowsTravel && this.observerPath && this.mapBeforeFilm === undefined) {
      const travelling = t < (this.observerPath.arrivalMs ?? Infinity)
      if (travelling !== this.observerMapOpen) this.setObserverMapOpen(travelling)
    }
    this.mapShapeBounds = instants.flatMap(instant => [...instant.shapes.values()]
      .filter(shape => shape.transparency < 1).map(shape => this.shifted(shape, shift).bounds))
    this.keepObserverMapClear()
    // Canvas text can force layout. Paint the map before writing the seek controls.
    this.paintObserverMap(t)
    this.seekInput.value = String(t)
    this.paintSeekProgress(t)
    if (this.minified) this.paintMiniProgress(t)
    const position = this.formatPosition(t)
    if (this.timeStartLabel.textContent !== position) this.timeStartLabel.textContent = position
    this.showMilestoneAt(t)
    // The track is heard only while actually playing: onFrame is also the seek sink, and a observer
    // dragging the bar through a keyframe shouldn't fire a burst of sound at every position they
    // pass through. A preview outlives repaints on purpose (see previewSound), and playing ends it
    // — the recording itself is what should be heard from then on.
    if (this.playbackState === "playing" || this.liveSightingAudio) {
      this.soundPreview = undefined
      this.sightingAudio.setSound(resolveSoundAt(this.currentSighting, t))
    } else if (this.soundPreview) {
      this.sightingAudio.setSound(this.soundPreview)
    } else {
      this.sightingAudio.silence()
    }
    // Catches the player stopping on its own (reaching the end without loop), not just clicks —
    // safe to read playbackState here since Player.play() flips it before painting the last frame.
    this.updatePlayPauseButton()
    // Mirrors <video>'s own timeupdate event/semantics — fires on every playback tick AND every
    // seek, since both funnel through this one onFrame sink. Lets SightingEditorElement know when
    // to resync its appearance toolbar to whatever's at the current playhead.
    if (this.quietFrame) return
    this.dispatchEvent(new CustomEvent("timeupdate", { detail: { time: t } }))
  }

  /** The same shape, moved by however far the frame has moved off the recorded pose — see
   * frameShift. */
  private shifted(shape: Shape, shift: { x: number; y: number }): Shape {
    if (shift.x === 0 && shift.y === 0) return shape
    return { ...shape, bounds: { ...shape.bounds, x: shape.bounds.x + shift.x, y: shape.bounds.y + shift.y } }
  }

  private createPlayer(): Player {
    const player = new Player(this.currentSighting.timeline, (t, shapesBySource) => this.onFrame(t, shapesBySource))
    player.loop = this.loopEnabled
    // Composed and bubbling, unlike timeupdate: this one exists for the PAGE around the element
    // — a page replaying several recordings in turn (see the carousel on ufoathome.org) sits
    // outside the shadow root of every element composing this one, and has no other way to know
    // that one reconstruction is over.
    player.onEnded = () => {
      this.updatePlayPauseButton()
      this.dispatchEvent(new CustomEvent("ended", { bubbles: true, composed: true }))
    }
    return player
  }

  /** How far the arrow keys move the seek bar, as on a video site. */
  private static readonly SEEK_KEY_STEP_MS = 5000

  private unbindPlaybackKeys?: () => void

  /** One listener on the outermost player or editor, including its own toolbar. Use the actual
   * buttons so disabled controls, audio unlock and the editor's feedback work just as on a click. */
  bindPlaybackKeys(scope: HTMLElement, play = this.playPauseButton, mute = this.muteButton, recording?: () => boolean): void {
    this.unbindPlaybackKeys?.()
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || this.minified) return
      const key = event.key.toLowerCase()
      if (key !== "u" && key !== "f" && key !== "m" && key !== "k" && key !== " ") return
      // The target seen outside a shadow root is its host. Check the actual field, including
      // editable descendants and CodeMirror, before interpreting a letter as a command.
      const target = event.composedPath()[0]
      if (!(target instanceof HTMLElement) || target.isContentEditable ||
        target.closest('input:not([type="range"]), textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"], .cm-editor')) return
      if (key === "u") {
        event.preventDefault()
        if (!event.repeat) this.toggleRenderControls()
        return
      }
      // Space activates the focused button, link or disclosure. K works there too.
      if (key === " " && target !== scope && target !== this.canvas && !target.matches('input[type="range"]')) return
      const button = key === "f" ? this.fullscreenButton : key === "m" ? mute : play
      if (button.disabled || (button === play && recording?.())) return
      event.preventDefault()
      if (event.repeat) return
      // Native fullscreen makes everything outside the scene inert, including the editor
      // itself. Move focus inside first so a second F can still leave fullscreen.
      if (button === this.fullscreenButton && !this.shadow.activeElement) this.canvas.focus({ preventScroll: true })
      button.click()
    }
    scope.addEventListener("keydown", onKey)
    this.unbindPlaybackKeys = () => scope.removeEventListener("keydown", onKey)
  }

  /** U hides the overlays even while hovered. Leave the map's own open state alone:
   * changing it would edit the recording and reopen a map the author had closed. */
  private toggleRenderControls(): void {
    const stage = this.stageElement
    const controls = this.toolbar.classList.contains("hidden") ? this.cornerButtons : this.toolbar
    const visible = this.observerMapOpen || getComputedStyle(controls).pointerEvents !== "none"
    const hide = !stage.classList.contains("controls-hidden") && visible
    // Keep the keyboard in the picture when the focused button disappears.
    this.canvas.focus({ preventScroll: true })
    stage.classList.toggle("controls-hidden", hide)
    if (this.fullscreenTarget !== stage) this.fullscreenTarget.classList.toggle("controls-hidden", hide)
    if (!hide) {
      this.fullscreenIdle?.reveal()
      if (this.hoverless) this.revealControls()
    }
  }

  /** Arrow keys on the seek bar move by five seconds instead of the range input's 1 ms step. */
  private readonly handleSeekKey = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return
    const step = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0
    if (step) {
      event.preventDefault()
      const duration = this.player.seekableDuration
      this.player.seek(Math.min(duration, Math.max(0, this.player.time + step * UfoElement.SEEK_KEY_STEP_MS)))
    }
  }

  /** Public (not just used by this element's own overlay button) so a composing element's
   * external Play/Pause control — see SightingEditorElement/showToolbar — can trigger exactly this
   * same guarded behavior instead of reimplementing it. */
  togglePlayPause(): void {
    // Nothing to play — the button is already disabled for this case, but the canvas's own
    // click-to-play (enableClickToPlay) has no native "disabled" state of its own, so this guard
    // is what actually stops it there.
    if (this.player.seekableDuration <= 0) return
    if (this.player.playbackState === "playing") {
      this.player.pause()
      // pause() fires no further frame, so nothing else would ever stop the sound.
      this.soundPreview = undefined
      this.sightingAudio.silence()
      // pause() doesn't itself trigger a repaint — force one so the selection highlight
      // (hidden while playing) reappears immediately instead of staying hidden until some
      // unrelated repaint happens to occur.
      this.refresh()
    } else if (this.clockHeld) {
      // Pressed behind the loader: it is what starts the recording when the loader goes.
      this.playAfterHold = !this.playAfterHold
      if (this.playAfterHold) this.announcePlayRequest()
      return
    } else {
      // Playing is the witness's own look again (see PlayerInspection).
      this.inspection?.stop()
      this.announcePlayRequest()
      this.startPlaybackClock()
    }
    this.updatePlayPauseButton()
    this.flashPlayback()
  }

  /** Shows for a moment, over the picture, what the reader just did — ▶ when it now plays, ⏸ when it
   * now pauses — as a video site does, since the toolbar that says so may well be hidden. */
  private flashPlayback(): void {
    const flash = this.playbackFlash
    flash.innerHTML = this.player.playbackState === "playing" ? PlayerIcons.PLAY : PlayerIcons.PAUSE
    // Restarted on every toggle, even one within the last: the class is taken off, a reflow read,
    // and put back, or the browser would see no change and not replay the animation.
    flash.classList.remove("flashing")
    void flash.offsetWidth
    flash.classList.add("flashing")
  }

  private static readonly icons = new WeakMap<HTMLElement, string>()

  /**
   * Puts a glyph in a button, unless it already wears it. Not a nicety: the play button is redrawn on
   * every tick of playback, and a click is a press and a release on the SAME element — replacing the
   * glyph between the two left the release on a node that was gone, and pausing by clicking the very
   * button that says "pause" did nothing.
   */
  private static setIcon(button: HTMLElement, icon: string): void {
    if (UfoElement.icons.get(button) === icon) return
    UfoElement.icons.set(button, icon)
    button.innerHTML = icon
  }

  /** Holds the account's caption back, as a composing element that has something else to say over the
   * picture asks for (see SceneElement's loader). It comes when released. */
  set captionHeld(held: boolean) {
    this.stageElement.classList.toggle("caption-held", held)
  }

  /** Holds back the names of the shapes under the pointer while what is drawn is not what is seen: behind the loader or a cover. */
  set namesHeld(held: boolean) {
    this.namesHeldValue = held
    if (held) this.tooltip.hidden = true
  }

  private namesHeldValue = false

  /** Holds the controls back for as long as the loader is up (see SceneElement): they come with the first frame. */
  set controlsHeld(held: boolean) {
    this.stageElement.classList.toggle("controls-held", held)
  }

  /** Time after the last touch during playback, or the last mouse movement in fullscreen. */
  private static readonly CONTROLS_IDLE_MS = 3000

  private fullscreenIdle?: { reveal: () => void; stop: () => void }

  /** A fullscreen picture stays hovered even with the mouse at rest. Listen on the actual
   * fullscreen target, which may also contain the scene's own controls outside our shadow. */
  private trackFullscreenIdle(): void {
    const target = this.fullscreenTarget
    const listeners = new AbortController()
    let timer: number | undefined
    const setIdle = (idle: boolean) => {
      this.stageElement.classList.toggle("fullscreen-idle", idle)
      if (target !== this.stageElement) target.classList.toggle("fullscreen-idle", idle)
    }
    const reveal = (event?: Event) => {
      // U needs the state before this capture listener wakes the controls.
      if (event instanceof KeyboardEvent && event.key.toLowerCase() === "u") return
      window.clearTimeout(timer)
      setIdle(false)
      timer = window.setTimeout(() => {
        if (!this.pointerHeld) setIdle(true)
      }, UfoElement.CONTROLS_IDLE_MS)
    }
    for (const type of ["pointermove", "pointerdown", "pointerup", "pointercancel", "keydown", "wheel"]) {
      target.addEventListener(type, reveal, { capture: true, passive: true, signal: listeners.signal })
    }
    const stop = () => {
      listeners.abort()
      window.clearTimeout(timer)
      setIdle(false)
      this.fullscreenIdle = undefined
    }
    this.fullscreenIdle = { reveal, stop }
    reveal()
  }

  private controlsIdleTimer?: number
  private wasPlaying = false
  private quietControlsValue = false

  /**
   * Whether the controls stay away until the reader asks for them, on a screen with no hover: not at
   * the start of a recording that began by itself, and not between two recordings either. For a page
   * that sequences recordings (the front page's carousel), where each one starting showed the whole
   * interface again though nobody had touched anything since the last. A touch still brings them.
   */
  get quietControls(): boolean {
    return this.quietControlsValue
  }

  set quietControls(quiet: boolean) {
    this.quietControlsValue = quiet
    this.stageElement.classList.toggle("quiet", quiet)
  }
  /** Set by a touch that found the controls hidden over a playing recording: it shows them and does
   * nothing else — the click that follows it must not pause. */
  private tapRevealedOnly = false

  private get hoverless(): boolean {
    return typeof matchMedia === "function" && matchMedia("(hover: none)").matches
  }

  private touchedStage(): void {
    if (!this.hoverless) return
    const isPlaying = this.player.playbackState === "playing"
    if (isPlaying && !this.stageElement.classList.contains("touched")) this.tapRevealedOnly = true
    this.revealControls()
  }

  /** Whether a finger is down on the stage — a drag of the seek bar, above all. Controls being used
   * are never taken away: only a touch that has ended starts the few seconds. */
  private pointerHeld = false

  private readonly handlePointerDown = (): void => {
    this.pointerHeld = true
  }

  /** Whether the recording was playing when the bar was grabbed, and is to play on from where it is
   * let go — see suspendForScrub. */
  private resumeAfterScrub = false

  /**
   * Holds playback while the bar is held. A playhead that keeps moving under the finger fights it:
   * every tick pulls it back to where the recording has got to. So the recording stops when the bar
   * is grabbed and goes on from wherever it is let go, as on the video sites.
   */
  private suspendForScrub(): void {
    if (this.player.playbackState !== "playing") return
    this.resumeAfterScrub = true
    this.stopPlaying()
  }

  /** Stops what is playing and every sound with it, without the flash a reader's own pause makes. */
  private stopPlaying(): void {
    this.player.pause()
    this.soundPreview = undefined
    this.sightingAudio.silence()
    this.refresh()
    this.updatePlayPauseButton()
  }

  private resumeFromScrub(): void {
    if (!this.resumeAfterScrub) return
    this.resumeAfterScrub = false
    // A real gesture, the release: what the sound needs to start again.
    this.inspection?.stop()
    this.startPlaybackClock()
    this.updatePlayPauseButton()
  }

  /**
   * Playback ends with the page's being seen. A recording that goes on playing behind another tab,
   * a locked phone or another app is a sound nobody can stop but by finding the page again — on a
   * phone the sound outlived the page in the background. It stays stopped when the page is back, as
   * a video's does: the reader is the one who starts it.
   */
  private readonly handleHidden = (): void => {
    if (this.player.playbackState === "playing") this.stopPlaying()
    this.resumeAfterScrub = false
  }

  private readonly handleVisibility = (): void => {
    if (document.visibilityState === "hidden") this.handleHidden()
  }

  private readonly handlePointerRelease = (): void => {
    if (this.resumeAfterScrub) {
      // After the release's own handlers, which seek to where the finger was let go.
      window.setTimeout(() => this.resumeFromScrub(), 0)
    }
    if (!this.pointerHeld) return
    this.pointerHeld = false
    if (this.hoverless && this.stageElement.classList.contains("touched")) this.revealControls()
  }

  /** Shows the controls, and takes them away again after CONTROLS_IDLE_MS if the recording is
   * playing. Paused, they stay: there is nothing behind them to see. */
  private revealControls(): void {
    this.stageElement.classList.add("touched")
    window.clearTimeout(this.controlsIdleTimer)
    if (this.player.playbackState !== "playing") return
    // Held down, they are in use: released, and only then, the few seconds begin (see handlePointerRelease).
    if (this.pointerHeld || !this.momentsMenu.hidden) return
    this.controlsIdleTimer = window.setTimeout(() => {
      this.stageElement.classList.remove("touched")
      this.tapRevealedOnly = false
    }, UfoElement.CONTROLS_IDLE_MS)
  }

  private updatePlayPauseButton(): void {
    const isPlaying = this.player.playbackState === "playing"
    this.stageElement.classList.toggle("paused", !isPlaying)
    this.updateCaptionSelectable()
    // Playing begins with the controls in sight, and their few seconds start there. Only when it
    // begins: this runs on every tick, and would keep them there for ever.
    // Not at the start of a recording that began quietly (see quietControls) — unless a touch has
    // already brought them: they were shown while nothing played, so no timer is running, and only
    // playing starts the few seconds that take them away again. Without this they stayed for ever.
    if (isPlaying !== this.wasPlaying) {
      this.wasPlaying = isPlaying
      if (isPlaying && this.hoverless && (!this.quietControlsValue || this.stageElement.classList.contains("touched"))) this.revealControls()
      // The scene can redraw before the player's first timeupdate, including on resuming a scrub.
      this.dispatchEvent(new Event("playbackchange"))
    }
    this.updateStartState()
    UfoElement.setIcon(this.playPauseButton, isPlaying ? PlayerIcons.PAUSE : PlayerIcons.PLAY)
    // Nothing to play with zero observation duration (no declared duration and nothing recorded
    // yet) — disabled rather than silently doing nothing on click, which otherwise briefly
    // flickers into "playing" and straight back out again every time (see Player.play()'s
    // immediate-stop branch when seekableDuration is 0). The title/label explain *why* it's
    // disabled instead of just showing a stale "Play" that gives no hint anything's wrong.
    const hasDuration = this.player.seekableDuration > 0
    if (this.playPauseButton.disabled !== !hasDuration) this.playPauseButton.disabled = !hasDuration
    const label = !hasDuration ? (this.messages?.noDuration ?? "") : isPlaying ? (this.messages?.pause ?? "") : (this.messages?.play ?? "")
    const title = hasDuration && label ? `${label} (K)` : label
    if (this.playPauseButton.title !== title) this.playPauseButton.title = title
    if (this.playPauseButton.getAttribute("aria-label") !== label) this.playPauseButton.setAttribute("aria-label", label)
  }

  /** Public for the same reason as togglePlayPause — see its own doc comment. */
  toggleLoop(): void {
    this.loopEnabled = !this.loopEnabled
    this.player.loop = this.loopEnabled
  }

  /**
   * Undoes what the two clicks inside a double-click did to playback.
   *
   * A double-click is two clicks first, so click-to-play has already fired twice by the time it
   * arrives. Twice is usually a round trip and looks like nothing happened — but not always: a
   * recording sitting stopped at its own end is RESTARTED by the first of them (standard media
   * behaviour, see Player.play), so the pair would leave it paused at the beginning. Going
   * fullscreen is not a request to rewind, so the position goes back, and the state with it as
   * nearly as this element can put it — a recording that was stopped at its end comes back paused
   * there, which shows the same frame and the same button.
   *
   * Restoring rather than suppressing, because suppressing means waiting to find out whether a
   * second click is coming, and that delay would be paid by every ordinary play/pause on the
   * canvas — the gesture people actually use — to smooth over the rarer one.
   */
  private restorePlayback(): void {
    const before = this.playbackBeforeClick
    if (!before) return
    this.currentTime = before.time
    if (before.state === "playing") this.play()
    else this.pause()
  }

  /**
   * Whether the real Fullscreen API can be used here at all.
   *
   * On an iPhone it cannot, in ANY browser: every iOS browser is WebKit underneath, and WebKit on
   * the phone exposes no Element.requestFullscreen at all (only a video can go fullscreen, through
   * its own method). Calling it there does not reject — it throws, because the method does not
   * exist — so the button simply did nothing, which is exactly how it was reported.
   *
   * `document.fullscreenEnabled` catches the other case with the same answer: an embedding
   * <iframe> without allow="fullscreen", or a Permissions-Policy that disables it. In both, the
   * CSS stand-in below is what the reader should get instead of a dead button.
   */
  private get canUseNativeFullscreen(): boolean {
    return typeof this.fullscreenTarget.requestFullscreen === "function" && document.fullscreenEnabled
  }

  /**
   * A finger lifted from the fullscreen button is the request, without waiting for the click. Safari on an iPhone holds the click back
   * when it takes the tap for a hover: the button stayed lit and nothing happened (reported on iOS 27.2.1), while a double tap on the
   * picture did go fullscreen. The click that would follow is cancelled, or it would undo at once what the touch did.
   */
  private readonly handleFullscreenTouch = (event: TouchEvent): void => {
    const touch = event.changedTouches[0]
    // Not cancelable: the finger was scrolling the page. Still down with another finger: not a tap.
    if (!touch || !event.cancelable || event.touches.length > 0) return
    const { left, right, top, bottom } = this.fullscreenButton.getBoundingClientRect()
    // Slid off the button before being lifted, which is how a press is given up.
    if (touch.clientX < left || touch.clientX > right || touch.clientY < top || touch.clientY > bottom) return
    event.preventDefault()
    this.toggleFullscreen()
  }

  private toggleFullscreen(): void {
    if (this.simulatedFullscreen) {
      this.exitSimulatedFullscreen()
      return
    }
    if (!this.canUseNativeFullscreen) {
      this.enterSimulatedFullscreen()
      return
    }
    if (document.fullscreenElement) {
      void document.exitFullscreen()
    } else {
      // Logged (not silently swallowed): the most common real-world rejection reasons — an
      // embedding <iframe> missing allow="fullscreen", or a Permissions-Policy header disabling
      // it — give no other visible symptom otherwise. Refused, the stand-in does it: a button that does nothing is the worst answer.
      this.fullscreenTarget.requestFullscreen().catch(err => {
        console.error("<rr0-ufo>: requestFullscreen() failed —", err)
        if (this.isConnected && !this.isFullscreen) this.enterSimulatedFullscreen()
      })
    }
  }

  /**
   * Fills the viewport with the stage using ordinary CSS, where the real thing is unavailable.
   *
   * Inline styles rather than a class, because the target is not necessarily in THIS component's
   * shadow tree: a composing element hands over its own stage (see SceneElement, which sets
   * fullscreenTarget so the sky goes fullscreen along with the shapes drawn over it), and a class
   * defined in this component's stylesheet would never reach it.
   *
   * `100dvh` over `100vh` for the phone this exists for: on iOS the visible height changes as the
   * browser's own bars slide away, and the dynamic unit is the one that follows it. The plain unit
   * is written first and stays as the fallback wherever the dynamic one is not understood.
   *
   * Nothing else has to be told: the composing element already watches its frame with a
   * ResizeObserver (see SceneElement), so the 3D canvas and its camera follow this by themselves.
   */
  private enterSimulatedFullscreen(): void {
    const target = this.fullscreenTarget
    this.styleBeforeSimulatedFullscreen = target.getAttribute("style") ?? ""
    this.bodyOverflowBeforeSimulatedFullscreen = document.body.style.overflow
    const style = target.style
    style.setProperty("position", "fixed")
    style.setProperty("inset", "0")
    style.setProperty("margin", "0")
    style.setProperty("max-width", "none")
    style.setProperty("max-height", "none")
    // The stage carries an aspect-ratio (see sceneTemplate/ufoTemplate) and it wins here even
    // against an explicit width AND height: measured, the box came out 1541 px wide inside a 601 px
    // viewport — its own 640:360 taken from the height. Real fullscreen is spared this because the
    // stylesheet has a :fullscreen rule; the stand-in has to say it itself. Letterboxing is not
    // lost: .frame keeps its own ratio and stays centred, which is what that rule does too.
    style.setProperty("aspect-ratio", "auto")
    style.setProperty("z-index", "2147483647")
    style.setProperty("background", "#000")
    // The plain unit first and the dynamic one over it: setProperty with a value the engine does
    // not understand does nothing, so a browser without dvh/dvw simply keeps the line before.
    style.setProperty("width", "100vw")
    style.setProperty("width", "100dvw")
    style.setProperty("height", "100vh")
    style.setProperty("height", "100dvh")
    // Into the top layer, as the real fullscreen would put it: "fixed" is not always relative to the screen. An ancestor with a
    // containment, a transform or a filter holds it in its own box, and in WebKit so does a `container-type`, which <rr0-case> has:
    // on an iPhone a case's scene took the screen's size but stayed at its place in the page, shifted and cut by its frame. Nothing
    // holds what is in the top layer. Where there are no popovers, the stand-in remains a fixed box.
    if (typeof target.showPopover === "function" && target.isConnected) {
      // What the browser gives every popover, and a stage has not.
      style.setProperty("border", "0")
      style.setProperty("padding", "0")
      style.setProperty("overflow", "hidden")
      style.setProperty("color", "inherit")
      target.setAttribute("popover", "manual")
      target.showPopover()
    }
    // Otherwise the page keeps scrolling behind a stage that now covers it, which on a phone reads
    // as the reconstruction sliding about under the finger.
    document.body.style.overflow = "hidden"
    this.simulatedFullscreen = true
    document.addEventListener("keydown", this.handleSimulatedFullscreenKey)
    this.updateFullscreenButton()
    this.updateMuteButton()
    this.fitScreen()
  }

  private exitSimulatedFullscreen(): void {
    if (!this.simulatedFullscreen) return
    const target = this.fullscreenTarget
    // Which also takes it out of the top layer.
    target.removeAttribute("popover")
    // Restored from what was there, not by deleting the properties this set: the page may have had
    // inline styles of its own on that element.
    if (this.styleBeforeSimulatedFullscreen) target.setAttribute("style", this.styleBeforeSimulatedFullscreen)
    else target.removeAttribute("style")
    document.body.style.overflow = this.bodyOverflowBeforeSimulatedFullscreen ?? ""
    this.simulatedFullscreen = false
    document.removeEventListener("keydown", this.handleSimulatedFullscreenKey)
    this.updateFullscreenButton()
    this.updateMuteButton()
    this.fitScreen()
  }

  /**
   * Opens or closes the map of where the observer stood — see ObserverMapRenderer for what it draws
   * and why the cone is the part that matters.
   *
   * Public, like togglePlayPause and toggleFullscreen, so a composing element (SceneElement's own
   * outer stage, a case page's own control) can offer the same thing without reaching into the
   * shadow DOM.
   */
  toggleObserverMap(): void {
    const open = this.observerMapPanel.hidden
    // Asked for, so shown: a map that stepped aside for the phenomenon would otherwise answer the
    // reader's click with nothing at all — see keepObserverMapClear.
    this.observerMapAsked = open
    this.observerMapFollowsTravel = false
    this.setObserverMapOpen(open)
    this.keepObserverMapClear()
    // An editor writes it into the recording: what the author leaves open is what a reader is shown.
    this.dispatchEvent(new CustomEvent("observermapchange", { bubbles: true, composed: true, detail: { open } }))
  }

  /** Whether the map of where the observer stood is open now. */
  get observerMapOpen(): boolean {
    return !this.observerMapPanel.hidden
  }

  /** Tells a composing renderer when the map needs screen bounds, including on an automatic
   * open or close. Only a reader's choice is an observermapchange. */
  onObserverMapVisibility?: (open: boolean) => void

  /** The moments to name: the reading's when the one on show names its own, the recording's otherwise. */
  private get milestonesOnShow(): Milestone[] {
    return this.milestonesOfReading ?? this.currentSighting.milestones
  }

  /**
   * The moments a reading laid over the recording names, or undefined for the recording's own: what a witness says happens is not what their
   * account's scene shows once it is drawn as something else. Another recording forgets them.
   */
  set readingMilestones(milestones: Milestone[] | undefined) {
    if (!milestones && !this.milestonesOfReading) return
    this.milestonesOfReading = milestones
    this.refreshMilestoneMarks()
    this.updateMilestonesButton()
    this.showMilestoneAt(this.currentTime)
    this.paintObserverMap(this.currentTime)
  }

  /** Whether the account's named moments are shown now. */
  get milestonesVisible(): boolean {
    return this.milestonesShown
  }

  /** Whether the reader opened the map themselves, which outranks its stepping aside. */
  private observerMapAsked = false

  /** Only a map opened automatically for a journey closes on arrival and returns on rewind.
   * A page, recording or reader making their own choice keeps it across seeks. */
  private observerMapFollowsTravel = false

  /**
   * Puts the map where the page said it should START — see OBSERVER_MAP_ATTRIBUTE.
   *
   * A DEFAULT, applied when the page states one and when a new recording arrives, and nowhere else.
   * In particular not on every `refresh()`: the editor calls that on every keystroke, and a default
   * re-applied there would reopen a map the author had just closed, over and over. What a reader or
   * an author does with the map afterwards is theirs until the page or the recording changes.
   */
  private applyObserverMapDefault(): void {
    const stated = this.getAttribute(OBSERVER_MAP_ATTRIBUTE)
    // The page's word, then the recording's own, then whether the observer went anywhere.
    const requested = stated === null ? this.sighting.observerMap : stated !== "false"
    this.observerMapFollowsTravel = requested === undefined && this.observerPath?.travels === true
    const open = requested ?? (this.observerMapFollowsTravel && this.currentTime < (this.observerPath?.arrivalMs ?? Infinity))
    this.setObserverMapOpen(open && this.observerPath !== undefined)
  }

  private setObserverMapOpen(open: boolean): void {
    const changed = this.observerMapOpen !== open
    this.observerMapPanel.hidden = !open
    // No native title on the panel: it said "hide the map", which stopped being true the moment a
    // click started going somewhere instead of closing it — and a browser tooltip would in any case
    // fight the map's own, which names whatever mark the pointer is actually on.
    this.observerMapPanel.removeAttribute("title")
    this.observerMapButton.setAttribute("aria-pressed", String(open))
    this.updateObserverMapButton()
    if (open) this.sizeObserverMapCanvas()
    if (changed) this.onObserverMapVisibility?.(open)
    if (!open) return
    void this.loadObserverMapImagery()
    this.paintObserverMap(this.currentTime)
  }

  private updateObserverMapButton(): void {
    const open = !this.observerMapPanel.hidden
    UfoElement.setIcon(this.observerMapButton, open ? PlayerIcons.MAP_ON : PlayerIcons.MAP_OFF)
    const label = open ? (this.messages?.hideObserverMap ?? "") : (this.messages?.showObserverMap ?? "")
    this.observerMapButton.title = label
    this.observerMapButton.setAttribute("aria-label", label)
    const zoomLabels: Array<[HTMLButtonElement, string]> = [
      [this.mapZoomInButton, (this.messages?.zoomMapIn ?? "")],
      [this.mapZoomOutButton, (this.messages?.zoomMapOut ?? "")],
      [this.mapFitButton, (this.messages?.fitMap ?? "")]
    ]
    for (const [button, text] of zoomLabels) {
      button.title = text
      button.setAttribute("aria-label", text)
    }
    this.fillMapBackdrops()
  }

  /**
   * The photographs of other times the map may be laid over (see MapBackdrop), set by a composing element that wants them offered: the editor,
   * whose author places the fields and the hedges of the day by them, and has the one chosen kept in the recording (told by a
   * `mapbackdropchange` event, its detail the backdrop, or undefined for today's). Absent, the map shows the one the recording keeps, and
   * only a reader inspecting the scene may lay it over another, until they leave.
   */
  set observerMapBackdrops(backdrops: ReadonlyArray<MapBackdrop | MapBackdropSource>) {
    this.mapBackdrops = backdrops
    this.offerMapBackdropsAgain()
  }

  /** Those offered to a reader who inspects, once one has. */
  private inspectionMapBackdrops?: ReadonlyArray<MapBackdrop | MapBackdropSource>
  private static readonly NO_MAP_BACKDROPS: ReadonlyArray<MapBackdrop | MapBackdropSource> = []

  /** The ones there is a choice of now: an author's at any time, a reader's while inspecting. */
  private get choosableMapBackdrops(): ReadonlyArray<MapBackdrop | MapBackdropSource> {
    if (this.mapBackdrops.length === 0 && !this.inspecting) return UfoElement.NO_MAP_BACKDROPS
    const known = this.mapBackdrops.length > 0 ? this.mapBackdrops : this.inspectionMapBackdrops ?? UfoElement.NO_MAP_BACKDROPS
    if (this.choosable?.known !== known || this.choosable.stated !== this.statedMaps) {
      this.choosable = { known, stated: this.statedMaps, all: [...known, this.statedMaps] }
    }
    return this.choosable.all
  }

  /** The list last made of those known here and those the recording states: the same one as long as neither changes. */
  private choosable?: { known: ReadonlyArray<MapBackdrop | MapBackdropSource>, stated: StatedMaps, all: ReadonlyArray<MapBackdrop | MapBackdropSource> }

  /** The maps the recording itself describes (see ObserverMaps.sources). */
  private statedMaps = new StatedMaps(undefined)
  private statedMapsKey = ""

  /** Reads them again from the recording, when what it says of them has changed: whether it has. */
  private readStatedMaps(): boolean {
    const maps = this.currentSighting.maps
    const key = maps ? JSON.stringify([maps.sources, maps.shown]) : ""
    if (key === this.statedMapsKey) return false
    this.statedMapsKey = key
    this.statedMaps = new StatedMaps(maps?.sources)
    // What was chosen by hand is now what the recording says, or was a map it no longer describes as it did.
    this.mapBackdropChoice = undefined
    this.forgetObserverMapImagery()
    this.offerMapBackdropsAgain()
    return true
  }

  /** The map the recording says to open on, asked live: unless what it keeps is that very one, which then asks nobody. */
  private get statedMapShown(): StatedMap | undefined {
    const map = this.statedMaps.of(this.currentSighting.maps?.shown)
    return map && this.observerMapSnapshotImagery?.source === map.id ? undefined : map
  }

  /** The period of the map as recorded: undefined for today's photograph. */
  private get recordedMapPeriod(): string | undefined {
    return (this.statedMapShown ?? this.observerMapSnapshotImagery)?.period
  }

  /** Reads an address the recording states relative to its own file, set by the scene that knows where that is. */
  addressOf: (src: string) => string = src => src

  private readonly mapPictures = new ObserverMapPictures(() => {
    // One that comes once the player has left the page has nothing to be drawn on: told when it is put back (see connectedCallback).
    if (this.isConnected) this.showMapPictures()
    else this.mapPicturesWaiting = true
  })
  private mapPicturesWaiting = false

  private showMapPictures(): void {
    this.mapPicturesWaiting = false
    this.paintObserverMap(this.currentTime)
    this.dispatchEvent(new CustomEvent("mappicturesettled"))
  }

  /** Why a picture laid over the map could not be read, once it was asked for. */
  mapPictureFailure(src: string): PictureFailure | undefined {
    return this.mapPictures.failureOf(this.addressOf(src))
  }

  /**
   * The picture of the map being placed by hand, by its id: a drag then moves it, and its corner sizes and turns it, each step told by a
   * `mappictureplace` event whose detail is the picture as it would stand. Whoever holds the recording writes it.
   */
  set placedMapPicture(id: string | undefined) {
    if (id === this.placedPicture) return
    this.placedPicture = id
    this.pictureDrag = undefined
    if (id !== undefined && this.observerPath) {
      this.observerMapAsked = true
      this.observerMapFollowsTravel = false
      this.setObserverMapOpen(true)
      this.keepObserverMapClear()
    } else this.paintObserverMap(this.currentTime)
  }

  get placedMapPicture(): string | undefined {
    return this.placedPicture
  }

  private placedPicture?: string
  /** The gesture on it: what it was when pressed, and where. */
  private pictureDrag?: { from: ObserverMapImage, corner: boolean, startX: number, startY: number }

  /** The middle of the ground the map shows, and how wide that is in metres: where a picture just added goes. Undefined without a place. */
  get observerMapGround(): { lat: number, lng: number, widthM: number } | undefined {
    const bounds = this.observerMapViewBounds
    if (!bounds) return undefined
    const { lat, lng } = ObserverMapView.pointAt(bounds, 0.5, 0.5)
    return { lat, lng, widthM: geoToLocalMeters(lat, bounds.east, lat, bounds.west).x }
  }

  /** Whether the press takes hold of the picture being placed: elsewhere, it moves the map as ever. */
  private grabMapPicture(event: PointerEvent): void {
    this.pictureDrag = undefined
    const from = this.currentSighting.maps?.images?.find(image => image.id === this.placedPicture)
    if (!from) return
    const { x, y } = this.observerMapPixel(event)
    const corner = this.observerMapRenderer.onPictureCorner(from.id, x, y)
    if (!corner && this.observerMapRenderer.pictureAt(x, y)?.id !== from.id) return
    this.pictureDrag = { from, corner, startX: event.clientX, startY: event.clientY }
  }

  private dragMapPicture(event: PointerEvent): void {
    const bounds = this.observerMapViewBounds
    const rect = this.observerMapCanvas.getBoundingClientRect()
    const drag = this.pictureDrag
    if (!bounds || !drag || rect.width === 0 || rect.height === 0) return
    const { from, corner, startX, startY } = drag
    const stated = fractionWithinBounds(bounds, from.lng, from.lat)
    const centre = this.observerMapTurn.shown(stated.x, stated.y)
    let placed: ObserverMapImage
    if (corner) {
      const seen = (clientX: number, clientY: number) => [clientX - rect.left - centre.x * rect.width, clientY - rect.top - centre.y * rect.height] as const
      const before = seen(startX, startY)
      const now = seen(event.clientX, event.clientY)
      const turned = (Math.atan2(now[1], now[0]) - Math.atan2(before[1], before[0])) * 180 / Math.PI
      const widthM = from.widthM * Math.hypot(...now) / Math.max(1, Math.hypot(...before))
      placed = { ...from, widthM: Math.max(1, Math.round(widthM * 10) / 10), headingDeg: Math.round((((from.headingDeg ?? 0) + turned) % 360 + 360) % 360 * 10) / 10 }
    } else {
      const moved = this.observerMapTurn.statedBy((event.clientX - startX) / rect.width, (event.clientY - startY) / rect.height)
      const at = ObserverMapView.pointAt(bounds, stated.x + moved.x, stated.y + moved.y)
      placed = { ...from, lat: Number(at.lat.toFixed(7)), lng: Number(at.lng.toFixed(7)) }
    }
    this.dispatchEvent(new CustomEvent<ObserverMapImage>("mappictureplace", { detail: placed }))
  }

  /** Where the pointer is on the map, in the canvas's own pixels. */
  private observerMapPixel(event: MouseEvent): { x: number, y: number } {
    const rect = this.observerMapCanvas.getBoundingClientRect()
    return {
      x: ((event.clientX - rect.left) / rect.width) * this.observerMapCanvas.width,
      y: ((event.clientY - rect.top) / rect.height) * this.observerMapCanvas.height
    }
  }

  /** Whether there is a choice, or what of, has changed. */
  private offerMapBackdropsAgain(): void {
    this.mapBackdropsGround = undefined
    this.offeredMapBackdrops = []
    this.fillMapBackdrops()
    void this.offerMapBackdrops()
  }

  private mapBackdrops: ReadonlyArray<MapBackdrop | MapBackdropSource> = []
  /** Those of them that have a photograph of the ground shown. */
  private offeredMapBackdrops: MapBackdrop[] = []
  /** The ground they were last asked about. */
  private mapBackdropsGround?: GeoBounds
  /** The one the map is laid over instead of what the recording keeps, today's photograph when it names none; undefined is as recorded. */
  private mapBackdropChoice?: { backdrop?: MapBackdrop }

  /** The period of what the map is laid over: undefined for today's photograph. */
  private get mapBackdropPeriod(): string | undefined {
    return this.mapBackdropChoice ? this.mapBackdropChoice.backdrop?.period : this.recordedMapPeriod
  }

  /** Finds which photographs of other times there are of this ground: once per ground, and only for a map that is open, as its imagery is. */
  private async offerMapBackdrops(): Promise<void> {
    const ground = this.observerMapBounds
    if (!ground || this.observerMapPanel.hidden || this.choosableMapBackdrops.length === 0 || this.mapBackdropsGround === ground) return
    this.mapBackdropsGround = ground
    const backdrops = this.choosableMapBackdrops
    const lat = (ground.south + ground.north) / 2
    const lng = (ground.west + ground.east) / 2
    const offered = await Promise.all(backdrops.map(async backdrop =>
      "at" in backdrop ? backdrop.at(lat, lng) : await backdrop.covers(lat, lng) ? [backdrop] : []))
    if (this.mapBackdropsGround !== ground || this.choosableMapBackdrops !== backdrops) return
    this.offeredMapBackdrops = offered.flat()
    const chosen = this.mapBackdropChoice?.backdrop
    if (chosen && !this.offeredMapBackdrops.some(backdrop => backdrop.id === chosen.id)) this.chooseMapBackdrop(undefined)
    this.fillMapBackdrops()
  }

  private fillMapBackdrops(): void {
    const select = this.mapBackdropSelect
    select.hidden = this.offeredMapBackdrops.length === 0
    const label = this.messages?.mapBackdrop ?? ""
    select.title = label
    select.setAttribute("aria-label", label)
    select.replaceChildren(
      new Option(this.messages?.mapBackdropToday ?? "", ""),
      ...this.mapBackdropPeriods.map(period => new Option(period, period)))
    select.value = this.mapBackdropPeriod ?? ""
  }

  /** The periods to choose from: what the recording keeps is one of them, whether or not its source answers today. */
  private get mapBackdropPeriods(): string[] {
    const kept = this.observerMapSnapshotImagery?.period
    return [...new Set([...this.offeredMapBackdrops.map(backdrop => backdrop.period), ...kept ? [kept] : []])]
  }

  /** The choice made by hand: today's photograph (""), what the recording keeps, or another. */
  private pickMapBackdrop(period: string): void {
    const backdrop = this.offeredMapBackdrops.find(each => each.period === period)
    this.chooseMapBackdrop(period === (this.recordedMapPeriod ?? "") ? undefined : { backdrop })
    if (this.mapBackdrops.length > 0) this.dispatchEvent(new CustomEvent<MapBackdrop | undefined>("mapbackdropchange", { detail: backdrop }))
  }

  private chooseMapBackdrop(choice: { backdrop?: MapBackdrop } | undefined): void {
    const same = choice === this.mapBackdropChoice
    this.mapBackdropChoice = choice
    this.mapBackdropSelect.value = this.mapBackdropPeriod ?? ""
    if (same) return
    this.forgetObserverMapImagery()
    void this.loadObserverMapImagery()
    this.paintObserverMap(this.currentTime)
  }

  /** Throws away the map's photograph, held or on its way: the next one is asked for from nothing. */
  private forgetObserverMapImagery(): void {
    this.observerMapSurroundings.clear()
    this.observerMapImagery = undefined
    this.observerMapImageryCredit = undefined
    this.observerMapImageryFailed = false
    this.observerMapImageryBounds = undefined
    this.observerMapImageryLoading = false
  }

  /**
   * Offers the map for every recording that actually states where it happened, works out the ground
   * it will cover, and leaves the open state to applyObserverMapDefault.
   *
   * The BUTTON depends on the recording, the OPEN STATE on the page — two different questions, and
   * conflating them was the first version's mistake. A recording with no coordinates gets no button
   * rather than a button onto an empty map; one that has them gets a button whether or not any page
   * thought to ask, because a reader wanting to know where this happened is not a thing a page can
   * predict. What a page can say is which of its own reconstructions are worth opening it on from
   * the first frame — see OBSERVER_MAP_ATTRIBUTE.
   */
  private updateObserverMap(): void {
    const hadPath = this.observerPath !== undefined
    // Before the map may open: it would ask for today's photograph first.
    const mapsChanged = this.readStatedMaps()
    this.observerPath = ObserverPath.of(this.currentSighting)
    this.observerMapButton.hidden = this.observerPath === undefined
    // A recording that has just BECOME mappable is the editor's ordinary case: an author types the
    // first latitude and longitude, and the map they asked for has somewhere to point at last. That
    // is a new answer to the page's question, not a re-application of its default over a reader's
    // own choice — which is why it is a transition and not something refresh() does every time.
    if (!hadPath && this.observerPath) this.applyObserverMapDefault()
    if (!this.observerPath) {
      this.setObserverMapOpen(false)
      this.observerMapBounds = undefined
      return
    }
    const traced = this.tracesShownState ? this.currentSighting.traces.flatMap(trace => trace.points) : []
    const bounds = ObserverMapView.fitted(this.observerPath, traced)
    // Only a real change of ground throws the photograph away. An editor nudging a coordinate moves
    // these bounds by a metre on every keystroke, and refetching a tile grid for that would be one
    // request per keypress for an image indistinguishable from the one already held.
    if (!this.observerMapBounds || !this.sameGround(this.observerMapBounds, bounds)) {
      if (this.observerMapBounds) this.observerMapView.refit(this.observerMapBounds, bounds)
      this.observerMapBounds = bounds
      this.forgetObserverMapImagery()
      if (!this.observerMapPanel.hidden) void this.loadObserverMapImagery()
    } else if (mapsChanged) void this.loadObserverMapImagery()
  }

  /** Whether two boxes are the same piece of country for a reader's purposes — within a twentieth
   * of their own width on every edge. */
  private sameGround(a: GeoBounds, b: GeoBounds): boolean {
    const tolerance = Math.abs(a.east - a.west) / 20
    return (
      Math.abs(a.north - b.north) < tolerance &&
      Math.abs(a.south - b.south) < tolerance &&
      Math.abs(a.west - b.west) < tolerance &&
      Math.abs(a.east - b.east) < tolerance
    )
  }

  /**
   * Fetches the aerial photograph for the current map bounds, once.
   *
   * Only ever from the reader opening the map, never from loading a recording: these are real tile
   * requests to a third party, and an embedded player that fired them for every case dossier a page
   * happens to list would be spending someone else's quota on maps nobody asked to see.
   *
   * A failure is not an error state here. The path, the cone and the scale are drawn from the
   * recording itself and need no network at all; the photograph is context. So a refused,
   * offline or blocked fetch leaves the map standing and says what is missing.
   */
  private async loadObserverMapImagery(): Promise<void> {
    void this.offerMapBackdrops()
    const view = this.observerMapViewBounds
    if (!view || this.observerMapPanel.hidden || this.observerMapImageryLoading) return
    if (this.observerMapNeedsSurroundings) void this.observerMapSurroundings.load(this.observerMapViewReach!, this.observerMapView.aspect)
    // A frozen photograph is the one there is: asked for once, whatever the reader does with the map since.
    const choice = this.mapBackdropChoice
    const stated = choice ? undefined : this.statedMapShown
    const snapshots = choice || stated ? undefined : this.observerMapSnapshotImagery
    if (snapshots ? this.observerMapImageryBounds !== undefined : !this.observerMapImageryNeededFor(view)) return
    // Zoomed, the map moves — the reader drags it, and it follows the observer — so it is asked for
    // with half a view of ground on every side, at twice the pixels to keep the same sharpness:
    // the next stretch is already there when the map slides onto it. The fitted box never moves
    // and is asked for as it is.
    // Turned, its corners reach past the box too.
    const zoomed = this.observerMapView.changed || this.observerMapTurn.upDeg !== 0
    const bounds = zoomed ? ObserverMapView.expand(view, UfoElement.OBSERVER_MAP_IMAGERY_AHEAD) : view
    const pixels = ObserverMapView.IMAGERY_PX * (zoomed ? 1 + 2 * UfoElement.OBSERVER_MAP_IMAGERY_AHEAD : 1)
    const { aspect } = this.observerMapView
    this.observerMapImageryBounds = bounds
    this.observerMapImageryViewWidth = view.east - view.west
    this.observerMapImageryLoading = true
    const provider = snapshots ? undefined : (stated ?? choice?.backdrop)?.imagery ?? defaultImageryProvider()
    // Another ground or another time may have been asked for while this was in flight.
    const superseded = () => this.observerMapImageryBounds !== bounds || this.mapBackdropChoice !== choice
    try {
      const imagery = provider ? await provider.getImageryTexture(bounds, { width: pixels * Math.max(1, aspect), height: pixels * Math.max(1, 1 / aspect) }) : await snapshots!.getImagery()
      // The recording may have been swapped while this was in flight — a page playing several in
      // turn does exactly that — and painting one observer's ground under another's path is worse
      // than painting no ground at all.
      if (superseded()) return
      this.observerMapImagery = imagery
      this.observerMapImageryCredit = (provider ?? snapshots!).attribution
      this.observerMapImageryFailed = false
    } catch {
      if (superseded()) return
      // A coarser photograph already held is still the right ground: only say it is missing when
      // there is none.
      this.observerMapImageryFailed = this.observerMapImagery === undefined
    } finally {
      if (!superseded()) this.observerMapImageryLoading = false
    }
    this.paintObserverMap(this.currentTime)
    // The map may have moved on while this was in flight.
    this.scheduleObserverMapImagery()
  }

  /** The ground on show, with what a turned map's corners reach past it. */
  private get observerMapViewReach(): GeoBounds | undefined {
    const view = this.observerMapViewBounds
    return view && this.observerMapTurn.upDeg !== 0 ? ObserverMapView.expand(view, UfoElement.OBSERVER_MAP_IMAGERY_LOOKAHEAD) : view
  }

  /**
   * Whether the map shows ground its frozen photograph does not reach, to a reader who inspects the scene: only to them, since freezing is
   * there to spare everyone else the request. Once that photograph has come, or failed to.
   */
  private get observerMapNeedsSurroundings(): boolean {
    if (!this.inspecting || !this.observerMapSnapshotImagery || this.mapBackdropChoice || this.statedMapShown) return false
    const reach = this.observerMapViewReach
    return reach !== undefined && (this.observerMapImagery !== undefined || this.observerMapImageryFailed)
      && MapSurroundings.missing(reach, this.observerMapImagery?.bounds)
  }

  /** How much ground a zoomed map asks for beyond its view, per side, as a fraction of the view. */
  private static readonly OBSERVER_MAP_IMAGERY_AHEAD = 0.5
  /** How much of that it keeps in hand: the next photograph is asked for while a quarter of a view
   * is still covered ahead, not once the gap is on screen. */
  private static readonly OBSERVER_MAP_IMAGERY_LOOKAHEAD = 0.25

  /**
   * Whether the ground now shown needs a photograph of its own — never asked for, not covered by the
   * one held, or zoomed far enough into it that its pixels would show. Asked once per piece of
   * ground, failed or not: a refused request is not retried until the reader moves on.
   */
  private observerMapImageryNeededFor(view: GeoBounds): boolean {
    const asked = this.observerMapImageryBounds
    if (!asked) return true
    const held = this.observerMapImagery?.bounds ?? asked
    const ahead = this.observerMapView.changed || this.observerMapTurn.upDeg !== 0 ? ObserverMapView.expand(view, UfoElement.OBSERVER_MAP_IMAGERY_LOOKAHEAD) : view
    const covered = ahead.west >= held.west && ahead.east <= held.east && ahead.south >= held.south && ahead.north <= held.north
    const sharp = view.east - view.west > this.observerMapImageryViewWidth / 2
    return !covered || !sharp
  }

  /**
   * What the imagery provider's licence requires be shown wherever its tiles are — undefined until
   * a map has actually fetched some.
   *
   * Public so a composing element can put it where a reader will find it (see
   * `<rr0-sighting>`'s credits, and creditShownExternally, which is how this element then stops
   * printing it over the map itself).
   */
  get observerMapCredit(): string | undefined {
    return this.observerMapImageryCredit
  }

  /** Every licence line owed for the map as it is drawn now: its photograph's, and that of the ground around it where there is some. */
  get observerMapCredits(): string[] {
    const around = this.observerMapNeedsSurroundings ? this.observerMapSurroundings.attribution : undefined
    return [...new Set([this.observerMapCredit, around].filter(credit => credit !== undefined))]
  }

  /**
   * The map's photograph as the recording froze it (see Snapshots's `map`), set by the scene that reads the recording's annexes; undefined
   * to have it asked of the imagery source live. A change throws away the photograph held, and the map, if open, takes the new one.
   */
  set observerMapSnapshot(snapshots: SnapshotMapImagery | undefined) {
    if (snapshots === this.observerMapSnapshotImagery) return
    this.observerMapSnapshotImagery = snapshots
    // What was chosen is now what the recording keeps.
    if (this.mapBackdropChoice?.backdrop?.period === snapshots?.period) this.mapBackdropChoice = undefined
    this.fillMapBackdrops()
    this.forgetObserverMapImagery()
    if (!this.observerMapPanel.hidden) {
      void this.loadObserverMapImagery()
      this.paintObserverMap(this.currentTime)
    }
  }

  get observerMapSnapshot(): SnapshotMapImagery | undefined {
    return this.observerMapSnapshotImagery
  }

  private observerMapSnapshotImagery?: SnapshotMapImagery

  /**
   * Where a composing element that reads the recording's annexes (see `<rr0-scene>`) finds the map's frozen photograph for a recording's
   * `snapshots`: asked as each recording arrives, so that its map never opens on a live request first. Absent, the map asks live.
   */
  observerMapSnapshotSource?: (snapshots: Snapshots | undefined) => SnapshotMapImagery | undefined

  /** The line along the bottom of the map: the licence where nowhere else carries it, and the
   * missing-imagery note either way. */
  private get observerMapFooterLine(): string | undefined {
    if (this.observerMapImageryFailed) return (this.messages?.mapImageryUnavailable ?? "")
    // A photograph of another time always says so on the map itself: nothing else tells it from the ground of the day. Whose it is goes
    // with the other credits (see observerMapCredit).
    if (this.mapBackdropPeriod && this.creditShownExternally) return this.mapBackdropPeriod
    return this.creditShownExternally ? undefined : this.observerMapCredits.join(" · ") || undefined
  }

  /** Matches the drawing surface to the size CSS gave the panel, at the display's own pixel
   * density — a map drawn at CSS resolution and scaled up is a map whose road markings are guesses.
   * Read here rather than on every frame: this is a layout read, and the panel only changes size
   * when the stage does. */
  /**
   * Moves the map out from in front of the phenomenon.
   *
   * The top-right corner is the emptiest part of nearly every sky this project draws, which is why
   * the map lives there — but "nearly" is not "always", and a map that covers the very thing the
   * reader opened it to place is worse than no map. When the drawn phenomenon reaches under it, it
   * goes to the other corner; when both corners are covered it temporarily disappears.
   *
   * The two thresholds are not the same number on purpose. It leaves as soon as anything touches
   * it and only comes back once the sky is clear by a margin, so an object drifting along its edge
   * does not make it hop from corner to corner.
   */
  private mapShapeBounds: Array<{ x: number; y: number; width: number; height: number }> = []
  private mapSceneBounds: Array<{ x: number; y: number; width: number; height: number }> = []

  /** Scene subjects (including an aircraft's accumulated trail), in normalized picture coordinates. */
  setMapSubjectBounds(bounds: ReadonlyArray<{ x: number; y: number; width: number; height: number }>): void {
    this.mapSceneBounds = bounds.map(box => ({ x: box.x * this.canvas.width, y: box.y * this.canvas.height,
      width: box.width * this.canvas.width, height: box.height * this.canvas.height }))
    this.keepObserverMapClear()
  }

  private keepObserverMapClear(): void {
    if (this.observerMapPanel.hidden || this.observerMapFrame.placed) return
    const box = this.observerMapBoxPx
    if (!box) return
    const subjects = [...this.mapShapeBounds, ...this.mapSceneBounds]
    const covers = (left: number, right: number, slack: number): boolean => {
      for (const bounds of subjects) {
        if (bounds.x + bounds.width < left - slack || bounds.x > right + slack) continue
        if (bounds.y > box.bottom + slack || bounds.y + bounds.height < box.top - slack) continue
        return true
      }
      return false
    }
    const rightCorner: [number, number] = [this.canvas.width - box.aside - box.width, this.canvas.width - box.aside]
    const leftCorner: [number, number] = [0, box.width]
    const margin = UfoElement.OBSERVER_MAP_CLEARANCE_PX
    const rightCovered = covers(...rightCorner, 0)
    const leftCovered = covers(...leftCorner, 0)
    this.observerMapPanel.classList.toggle("subject-overlap", rightCovered && leftCovered && !this.observerMapAsked)
    if (this.observerMapPanel.classList.contains("on-the-left")) {
      // Back to the corner it prefers, but only once that corner is clear by the margin — the
      // asymmetry IS the anti-flicker: leaving costs nothing, returning has to be sure.
      if (!rightCovered && (leftCovered || !covers(rightCorner[0], rightCorner[1], margin))) this.observerMapPanel.classList.remove("on-the-left")
      return
    }
    if (covers(rightCorner[0], rightCorner[1], 0) && !covers(leftCorner[0], leftCorner[1], 0)) {
      this.observerMapPanel.classList.add("on-the-left")
    }
  }

  /** Where the map panel sits over the picture, in the fixed pixels shapes are drawn in — measured
   * when the stage is sized rather than every frame, which would be a layout read per tick. */
  private observerMapBoxPx?: { width: number; top: number; bottom: number; aside: number }

  /** How far the phenomenon has to clear the map before it comes back to the corner it prefers. */
  private static readonly OBSERVER_MAP_CLEARANCE_PX = 24

  private sizeObserverMapCanvas(): void {
    const width = this.observerMapPanel.clientWidth
    if (width === 0) return
    const height = this.observerMapPanel.clientHeight || width
    const ratio = globalThis.devicePixelRatio ?? 1
    const [pixelsWide, pixelsHigh] = [Math.round(width * ratio), Math.round(height * ratio)]
    this.observerMapRenderer.pixelRatio = pixelsWide / width
    // Within a pixel, a map left as it is styled is square: it shows the box it is fitted to, and its photograph as it was asked for.
    this.observerMapView.aspect = Math.abs(pixelsWide - pixelsHigh) <= 1 ? 1 : pixelsWide / pixelsHigh
    this.measureObserverMapBox()
    if (this.observerMapCanvas.width === pixelsWide && this.observerMapCanvas.height === pixelsHigh) return
    this.observerMapCanvas.width = pixelsWide
    this.observerMapCanvas.height = pixelsHigh
  }

  /** The panel's own rectangle, expressed in the canvas's fixed drawing pixels — see
   * observerMapBoxPx. Both are laid out inside the same stage, so one pair of rects converts. */
  private measureObserverMapBox(): void {
    const panel = this.observerMapPanel.getBoundingClientRect()
    const picture = this.canvas.getBoundingClientRect()
    if (picture.width === 0 || picture.height === 0) return
    const scaleX = this.canvas.width / picture.width
    const scaleY = this.canvas.height / picture.height
    // How far from the right it stands when it is there (see --observer-map-right): kept while it is on the left.
    const aside = this.observerMapPanel.classList.contains("on-the-left") ? this.observerMapBoxPx?.aside ?? 0 : Math.max(0, (picture.right - panel.right) * scaleX)
    this.observerMapBoxPx = {
      aside,
      width: panel.width * scaleX,
      top: (panel.top - picture.top) * scaleY,
      bottom: (panel.bottom - picture.top) * scaleY
    }
  }

  /**
   * Draws the map at the instant now on screen — called from onFrame, so it advances with playback
   * and follows the seek bar, which is what makes it a reading of the recording rather than an
   * illustration beside it.
   */
  private paintObserverMap(t: number): void {
    if (this.observerMapPanel.hidden || !this.observerPath || !this.observerMapBounds) return
    const pose = resolveObserverPoseAt(this.currentSighting, t)
    // Where the VIEW points, not merely where the record says he faced — see ObserverMapFrame.
    const gazeDeg = pose?.headingDeg === undefined ? undefined : pose.headingDeg + this.lookYawDeg
    const upDeg = this.observerMapFacesGaze ? gazeDeg ?? 0 : 0
    const { aspect } = this.observerMapView
    if (upDeg !== this.observerMapTurn.upDeg || aspect !== this.observerMapTurn.aspect) this.observerMapTurn = new MapTurn(upDeg, aspect)
    // A zoomed map recentres on the observer rather than let them walk off it — but not while the reader
    // is dragging it, which would fight their hand; the release brings them back. Nor while inspecting, when the
    // ground the reader looks at is theirs to choose, however far from the observer: the map stays where it was put.
    if (pose?.lat !== undefined && pose.lng !== undefined && !this.observerMapDrag?.moved && !this.inspecting &&
      this.observerMapView.keepInView(this.observerMapBounds, { lat: pose.lat, lng: pose.lng }, UfoElement.OBSERVER_MAP_FOLLOW_MARGIN, this.observerMapTurn)) {
      this.scheduleObserverMapImagery()
    }
    const instrument = this.currentSighting.instrumentAt(t)
    const markers: ObserverMapMarker[] = []
    const current = this.milestonesOnShow.length > 0 ? resolveMilestoneAt(this.milestonesOnShow, t) : undefined
    for (const milestone of this.milestonesShown ? sortedMilestones(this.milestonesOnShow) : []) {
      const at = resolveObserverPoseAt(this.currentSighting, milestone.t)
      if (at?.lat === undefined || at.lng === undefined) continue
      markers.push({
        label: this.said.read(milestone.label) ?? "",
        note: this.said.read(milestone.note),
        t: milestone.t,
        lat: at.lat,
        lng: at.lng,
        current: milestone === current
      })
    }
    this.observerMapRenderer.paint({
      bounds: this.observerMapViewBounds!,
      surroundings: this.observerMapNeedsSurroundings ? this.observerMapSurroundings.imagery : undefined,
      imagery: this.observerMapImagery,
      pictures: this.mapPictures.drawn(this.currentSighting.maps?.images ?? [], this.addressOf),
      placedPicture: this.placedPicture,
      path: this.observerPath,
      position: pose?.lat !== undefined && pose.lng !== undefined ? { lat: pose.lat, lng: pose.lng } : undefined,
      headingDeg: gazeDeg,
      upDeg,
      northLabel: gazeDeg === undefined ? undefined : this.observerMapFacesGaze ? this.messages?.mapNorthUp : this.messages?.mapGazeUp,
      // The instrument's real field, through its own projection — the wedge is only evidence if it
      // is the wedge this device actually took in. See ImageProjection.halfWidthAngleDeg.
      coneHalfAngleDeg: pose
        ? ImageProjection.of(instrument, ApparentSize.CANVAS_HEIGHT_PX, pose.fovDeg).halfWidthAngleDeg(this.canvas.width / ApparentSize.CANVAS_HEIGHT_PX)
        : undefined,
      ...this.observerMapPhenomenaAt(t),
      markers,
      traces: (this.tracesShownState ? this.currentSighting.traces : []).map(trace => ({
        kind: trace.kind,
        points: trace.points,
        color: trace.color,
        label: this.said.read(trace.title)
      })),
      decor: this.observerMapDecorAt(t),
      witnesses: this.observerMapWitnessesAt(t),
      observerAccount: this.witnesses?.ownKey,
      observerLabel: this.said.read(this.currentSighting.observer?.title) ?? (this.messages?.observerHere ?? ""),
      nightFraction: this.observerMapNightFraction,
      attribution: this.observerMapFooterLine
    })
  }

  /**
   * Shows or hides the account's own named moments — the marks along the bar, the caption naming the
   * one being played, and the lettered points on the map, which are three views of the same few
   * facts and so go together.
   *
   * Public for the same reason as toggleObserverMap.
   */
  toggleMilestones(): void {
    this.setMilestonesShown(!this.milestonesShown)
  }

  private setMilestonesShown(shown: boolean): void {
    this.milestonesShown = shown
    this.milestoneMarks.hidden = !shown
    this.momentsBox.hidden = !shown || this.milestonesOnShow.length === 0
    this.refreshSeekSegments(this.player.seekableDuration, sortedMilestones(this.milestonesOnShow).map(milestone => milestone.t))
    this.milestonesButton.setAttribute("aria-pressed", String(shown))
    this.updateMilestonesButton()
    // The caption is driven by the playhead, not by this — asking it again is what makes it appear
    // and disappear on the spot instead of at the next frame.
    this.showMilestoneAt(this.currentTime)
    this.paintObserverMap(this.currentTime)
  }

  /** The button is there when there is something for it to show. A recording that names no moment
   * gets none — most name none. */
  private updateMilestonesButton(): void {
    this.milestonesButton.hidden = this.milestonesOnShow.length === 0
    this.momentsButton.title = (this.messages?.moments ?? "")
    UfoElement.setIcon(this.milestonesButton, this.milestonesShown ? PlayerIcons.MILESTONES_ON : PlayerIcons.MILESTONES_OFF)
    const label = this.milestonesShown ? (this.messages?.hideMilestones ?? "") : (this.messages?.showMilestones ?? "")
    this.milestonesButton.title = label
    this.milestonesButton.setAttribute("aria-label", label)
  }

  /**
   * Where the recording's own scenery stands, on the ground rather than in front of the camera.
   *
   * `DecorObject.eastM`/`northM` are metres from the observer's pose at **t=0**, not from wherever
   * they happen to be now — the same reference the 3D scene anchors to (see
   * SceneRenderer.updateDecorAnchoring, which exists because treating them as an offset from the
   * CURRENT pose made every building follow the observer around). Resolving them against that one
   * pose is what leaves the shack where the shack was while the observer drives past it.
   *
   * Empty for a recording whose t=0 pose has no coordinates at all: a metre offset from nowhere is
   * not a place, and guessing one would put scenery on ground it was never on.
   *
   * A cultivated field is left off it entirely (see DecorKind's own "crop"). What this map draws is
   * what the observer's own view is checked AGAINST — was the shack inside what they could see, was
   * the car between them and it — and the ground they walked over is neither. It is also a matter of
   * counting: Masse's field is a hundred and forty rows, and a hundred and forty markers along his
   * path drew two solid blue bars either side of it, which read as walls he was walking between
   * rather than as the field he was walking through.
   */
  private observerMapDecorAt(t: number): ObserverMapDecor[] {
    const reference = resolveObserverPoseAt(this.currentSighting, 0)
    if (reference?.lat === undefined || reference.lng === undefined) return []
    return this.currentSighting.decor.filter(object => object.kind !== "crop" && object.kind !== "observer" && (this.observerMapShowsSetting || DecorInterest.of(object))).map(object => {
      const placement = resolveDecorPlacementAt(object, t)
      const { lat, lng } = localMetersToGeo(placement.eastM, -placement.northM, reference.lat!, reference.lng!)
      return { lat, lng, headingDeg: placement.headingDeg, setting: !DecorInterest.of(object), label: this.said.read(object.title) ?? (this.messages?.decorHere ?? "") }
    })
  }

  /** The other witnesses, where they are then (see CaseWitnesses): apart from the decor, whose squares told nobody from a shed. */
  private observerMapWitnessesAt(t: number): ObserverMapWitness[] {
    const reference = resolveObserverPoseAt(this.currentSighting, 0)
    if (reference?.lat === undefined || reference.lng === undefined) return []
    return CaseWitnesses.presentAt(this.currentSighting, t, this.witnesses).map(({ account, name, eastM, northM, headingDeg }) => {
      const label = this.said.read(name) ?? (this.messages?.decorHere ?? "")
      return { ...localMetersToGeo(eastM, -northM, reference.lat!, reference.lng!), headingDeg, label, initials: WitnessInitials.of(label), account: account?.key }
    })
  }

  /** Where what is seen then is, or which way when that is not known, by what is on show: the account, or the reading drawn in its place. */
  private observerMapPhenomenaAt(t: number): { bearings: ObserverMapBearing[], phenomena: ObserverMapPhenomenon[] } {
    let seen = this.seenInSkyAt?.(t)
    if (!seen) {
      const account = new Map<string, SeenInSky>()
      const { timeline } = this.currentSighting
      for (const sourceId of timeline.sourceIds) {
        const shape = timeline.getSeenShapeAt(t, sourceId)
        if (shape) account.set(sourceId, shape)
      }
      seen = account
    }
    const things = seen
    const word = this.messages?.shape ?? ""
    const nameOf = (id: string) => UfoElement.shapeName(this.said.read(things.get(id)?.title), id, word)
    const bearings = PhenomenonBearings.of(things).map(({ azimuthDeg, altitudeDeg, halfWidthDeg, sourceIds: [widest] }) =>
      ({ azimuthDeg, altitudeDeg, halfWidthDeg, label: nameOf(widest) }))
    const phenomena: ObserverMapPhenomenon[] = []
    const reference = resolveObserverPoseAt(this.currentSighting, 0)
    if (reference?.lat !== undefined && reference.lng !== undefined) {
      for (const [id, { place, aim, transparency }] of things) {
        if (!place || transparency >= 1) continue
        phenomena.push({ ...localMetersToGeo(place.eastM, -place.northM, reference.lat, reference.lng), azimuthDeg: aim?.azimuthDeg, altitudeDeg: aim?.altitudeDeg, label: nameOf(id) })
      }
    }
    return { bearings, phenomena }
  }

  /** Draws the map again at the same instant, when what is on show has changed (see seenInSkyAt). */
  repaintObserverMap(): void {
    this.paintObserverMap(this.currentTime)
  }

  /**
   * How dark it was where the map is looking, 0 to 1 — undefined until something tells this element
   * where the Sun was.
   *
   * Nothing here works it out. This player carries no astronomy at all and must not start: the
   * library that answers "where was the Sun at 02:45 on 24 July 1948" costs more than this whole
   * bundle, and the point of `<rr0-ufo>` is that a page can drop it into an article for the price of
   * a picture. `<rr0-scene>` already computes the real Sun for its own sky, so it is the one that
   * says (see its updateAstronomy). A bare player is left with the photograph as it came, which is
   * honest: it has not been told anything about the light.
   */
  private observerMapNightFraction?: number

  /**
   * Told by a composing element that knows where the Sun was — see observerMapNightFraction.
   *
   * Fully dark by −12°, the end of nautical twilight, rather than by 0°: the ground is still lit
   * for a while after the Sun has set, and a map that went black the instant it crossed the horizon
   * would be wrong about every dusk sighting this project has.
   */
  setSunAltitude(altitudeDeg: number | undefined): void {
    const night = altitudeDeg === undefined ? undefined : Math.max(0, Math.min(1, -altitudeDeg / 12))
    if (night === this.observerMapNightFraction) return
    this.observerMapNightFraction = night
    this.paintObserverMap(this.currentTime)
  }

  /** Turns what is painted over the scene along with the scene — see lookYawDeg. Called by a
   * composing element; a bare player has no way to turn the view and so never leaves zero. */
  setLookOffset(yawDeg: number, pitchDeg: number): void {
    if (yawDeg === this.lookYawDeg && pitchDeg === this.lookPitchDeg) return
    this.lookYawDeg = yawDeg
    this.lookPitchDeg = pitchDeg
    // The overlay painted again at the same instant, and the map's cone where the picture now looks. Not refresh(): its seek told the
    // composing scene the instant had moved, and the scene restated the whole world for every move of a drag (see SceneElement.setLookOffset).
    this.repaintOverlay()
    this.updateObserverMap()
  }

  /** How far the reader's own turn moves the overlay, in the pixels shapes are drawn in — public
   * because a composing element testing what the decor hides has to ask about the point a shape is
   * actually PAINTED at, not the one the timeline stores (see SceneElement.pushPhenomenaAt). */
  get frameShiftPx(): { x: number; y: number } {
    return this.frameShift
  }

  /**
   * How far everything painted on this overlay has moved off the recorded pose, pixels — a reader
   * having turned the view (see setLookOffset), and the observer's own walk having turned the
   * instrument under them (see Gait).
   *
   * Read by whoever tests those shapes against the 3D scenery behind them as well as by whoever
   * paints them (see SceneElement's occlusion sampling), which is the whole reason it is one value
   * and not two: a shape drawn a centimetre to the left of where it is tested for occlusion comes
   * out in front of a wall it is behind.
   */
  private get frameShift(): { x: number; y: number } {
    const gait = this.gaitAt(this.currentTime)
    const yawDeg = this.lookYawDeg + gait.yawDeg
    const pitchDeg = this.lookPitchDeg + gait.pitchDeg
    // A picture widened to the screen keeps its own frame in the middle (see displayFrameSizePx).
    const margin = this.screenMarginPx
    if (yawDeg === 0 && pitchDeg === 0) return margin
    const pose = resolveObserverPoseAt(this.currentSighting, this.currentTime)
    // The frame's own height, not the picture's: a taller picture holds more field, not a bigger degree (see displayFrameSizePx).
    const projection = ImageProjection.of(this.currentSighting.instrumentAt(this.currentTime), ApparentSize.CANVAS_HEIGHT_PX, pose?.fovDeg ?? 60)
    const yaw = yawDeg * Math.PI / 180
    const pitch = pitchDeg * Math.PI / 180
    const across = projection.offsetPx({ across: Math.sin(yaw), up: 0, ahead: Math.cos(yaw) })?.x ?? 0
    const up = projection.offsetPx({ across: 0, up: Math.sin(pitch), ahead: Math.cos(pitch) })?.y ?? 0
    return { x: margin.x - across, y: margin.y + up }
  }

  /** What the observer's own walking is doing to the instrument at t — nothing for a observer who
   * stood still, which is most of them. Rebuilt on demand rather than cached, for the reason
   * Gait.of gives: an editor moves keyframes without the recording ever changing identity. */
  private gaitAt(t: number): GaitOffset {
    return Gait.bodyAt(this.currentSighting, t, this.steadyBody, this.statedLook)
  }

  /** Whether the recording's sound is silenced — by the reader, with the button beside play. Kept
   * here and told to whoever else makes sound over it (see SceneElement's weather) by an event. */
  private mutedState = false

  get muted(): boolean {
    return this.mutedState
  }

  set muted(muted: boolean) {
    if (muted === this.mutedState) return
    this.mutedState = muted
    // Unmuting from nothing has nothing to restore: back to a heard level.
    if (!muted && this.volumeState === 0) this.volumeState = UfoElement.RESTORED_VOLUME
    this.applyLevel()
  }

  /** How loud, 0 to 1, when not muted. Kept while muted, so that unmuting gives it back. */
  private volumeState = 1

  private static readonly RESTORED_VOLUME = 0.5

  get volume(): number {
    return this.volumeState
  }

  set volume(volume: number) {
    this.setVolume(volume)
  }

  private setVolume(volume: number): void {
    this.volumeState = Math.min(Math.max(volume, 0), 1)
    this.mutedState = this.volumeState === 0
    this.applyLevel()
  }

  /** What is actually heard: nothing when muted, the volume otherwise. */
  get level(): number {
    return this.mutedState ? 0 : this.volumeState
  }

  private applyLevel(): void {
    this.sightingAudio.setLevel(this.level)
    this.updateMuteButton()
    this.dispatchEvent(new CustomEvent("mutedchange", { bubbles: true, composed: true, detail: { muted: this.mutedState, volume: this.volumeState } }))
  }

  toggleMuted(): void {
    if (!this.hasSound) return
    this.muted = !this.mutedState
  }

  /**
   * Whether a composing element has something to hear besides the sound track: the vehicle the observer rode in,
   * the weather, an engine in the decor. The scene sets it, since those are played by the scene and not by this player,
   * which the same button silences.
   */
  ambientSound?: (sighting: Sighting) => boolean

  /** Whether the recording has anything to hear (see hasSound): what decides whether a sound control can be pressed, here or in an editor's. */
  get audible(): boolean {
    return this.hasSound
  }

  /** Draws the sound controls again, for whoever answers ambientSound once it knows more than it did (see SceneElement). */
  refreshSoundControls(): void {
    this.updateMuteButton()
  }

  /** Whether the recording has anything to hear: a sound track, or what the scene plays around it. None at all means nobody was asked, which is not silence. */
  private get hasSound(): boolean {
    return this.currentSighting.soundTrack.allKeyframes.length > 0 || this.ambientSound?.(this.currentSighting) === true
  }

  private updateMuteButton(): void {
    // With no sound track the button is still there, as a muted speaker that cannot be pressed, and there is no volume to set.
    const silent = !this.hasSound
    this.miniMuteButton.hidden = silent
    this.miniMuteButton.setAttribute("aria-pressed", String(this.mutedState))
    UfoElement.setIcon(this.miniMuteButton, this.mutedState ? PlayerIcons.MUTED : PlayerIcons.VOLUME)
    const miniLabel = this.mutedState ? (this.messages?.unmute ?? "") : (this.messages?.mute ?? "")
    this.miniMuteButton.title = miniLabel
    this.miniMuteButton.setAttribute("aria-label", miniLabel)
    this.muteButton.disabled = silent
    this.volumeInput.hidden = silent
    if (silent) {
      UfoElement.setIcon(this.muteButton, PlayerIcons.MUTED)
      this.muteButton.title = (this.messages?.noSound ?? "")
      this.muteButton.setAttribute("aria-label", (this.messages?.noSound ?? ""))
      this.muteButton.setAttribute("aria-pressed", "true")
      return
    }
    UfoElement.setIcon(this.muteButton, this.mutedState ? PlayerIcons.MUTED : PlayerIcons.VOLUME)
    const label = this.mutedState ? (this.messages?.unmute ?? "") : (this.messages?.mute ?? "")
    this.muteButton.title = label ? `${label} (M)` : ""
    this.muteButton.setAttribute("aria-label", label)
    this.muteButton.setAttribute("aria-pressed", String(this.mutedState))
    this.volumeInput.value = String(this.level)
  }

  private updateFullscreenButton(): void {
    const isFullscreen = this.isFullscreen
    UfoElement.setIcon(this.fullscreenButton, isFullscreen ? PlayerIcons.EXIT_FULLSCREEN : PlayerIcons.ENTER_FULLSCREEN)
    const label = isFullscreen ? this.messages?.exitFullscreen : this.messages?.fullscreen
    this.fullscreenButton.title = label ? `${label} (F)` : ""
    this.fullscreenButton.setAttribute("aria-label", label ?? "")
  }

  /**
   * Auto-detects the visitor's preferred UI language from `navigator.languages`, falling back to
   * English (already baked into the template) when none of their preferences are supported —
   * see selectLocale. There is deliberately no language-picker UI: this is the only mechanism.
   */
  /**
   * Which of a recording's languages this reader reads — see SaidText.
   *
   * Built on demand and cached, not at construction: it reads the nearest `[lang]` ancestor, and
   * an element still being upgraded has no ancestors yet. Dropped on connection so that moving
   * this element into a section declaring another language is honoured.
   */
  private get said(): SaidTexts {
    return this.saidTexts ??= new SaidTexts(HostLocale.preferencesFor(this))
  }

  private saidTexts?: SaidTexts

  private async loadLocaleMessages(): Promise<void> {
    const language = selectLocale(HostLocale.preferencesFor(this), UFO_SUPPORTED_LANGUAGES) as UfoLanguage
    // Connected again in the same language (moved within one page): nothing to fetch.
    if (language === this.messagesLanguage) return
    this.messagesLanguage = language
    const messages = await UFO_MESSAGES.load(language)
    if (this.messagesLanguage === language) {
      this.applyMessages(messages)
    }
  }

  private messagesLanguage?: UfoLanguage

  /**
   * Both counters' titles: what the value is, and — when there is a second reading to switch to —
   * what clicking will do.
   *
   * A control that looks exactly like static text has to say so somewhere, and the title is the
   * only place a counter this small can say it. With no start time recorded there is nothing to
   * switch to, so it stays plain text and says nothing it cannot do.
   */
  private updateTimeLabelTitles(): void {
    const hint = this.showClockTime ? (this.messages?.switchToElapsed ?? "") : (this.messages?.switchToClockTime ?? "")
    const suffix = this.canSwitchTimeDisplay ? ` — ${hint}` : ""
    this.timeStartLabel.title = (this.messages?.currentPosition ?? "") + suffix
    this.timeEndLabel.title = (this.messages?.duration ?? "") + suffix
    this.timePill.classList.toggle("switchable", this.canSwitchTimeDisplay)
    // "16:10 à 16:12" for the time of day, "0:12 / 2:00" for the time elapsed (see UfoMessages.clockTimeSeparator).
    this.timeSeparator.textContent = this.canShowClockTime ? (this.messages?.clockTimeSeparator ?? "/") : "/"
    if (this.canSwitchTimeDisplay) {
      this.timePill.setAttribute("role", "button")
      this.timePill.setAttribute("tabindex", "0")
    } else {
      this.timePill.removeAttribute("role")
      this.timePill.removeAttribute("tabindex")
    }
  }

  private applyMessages(messages: UfoMessages): void {
    this.messages = messages
    // Everything that says something says it now: nothing did before (see messages).
    if (this.videoButton) this.videoButton.messages = messages
    this.labelVideoButton()
    this.volumeInput.title = messages.volume
    this.volumeInput.setAttribute("aria-label", messages.volume)
    this.updateMoreButton()
    this.viewingMenu.messages = messages
    this.inspectButton.title = messages.inspect
    this.inspectButton.setAttribute("aria-label", messages.inspect)
    this.updateStartState()
    if (!this.referencesMenu.hidden) this.renderReferencesMenu()
    this.refreshMilestoneMarks()
    this.paintObserverMap(this.currentTime)
    this.updateTimeLabelTitles()
    this.updatePlayPauseButton()
    this.updateFullscreenButton()
    this.updateMuteButton()
    this.updateObserverMapButton()
    this.updateReferencesButton()
    this.updateTracesButton()
    this.updateMilestonesButton()
    this.renderIssues()
    this.renderModelFailures()
  }

  /**
   * Caches the sighting's real-world reported duration/start (see sightingDurationMs) and sets
   * the player's playback rate and the seek bar's end label from them, rather than from
   * `timeline.duration` (how long the recording itself took to author).
   */
  private updateTimeLabels(): void {
    const event = this.currentSighting.event
    const durationMs = sightingDurationMs(event)
    this.realDurationMs = durationMs !== undefined && durationMs > 0 ? durationMs : undefined
    this.realStartMs = event.time ? sightingTimeToMs(event.time) : undefined

    const timelineDuration = this.currentSighting.timeline.duration
    // Only stretches when there's actually some raw recorded motion to stretch (preserves the
    // original "quick drag, auto-stretched" behavior exactly). When timelineDuration is 0 —
    // nothing recorded yet, e.g. a duration was just declared before any motion was placed —
    // dividing by realDurationMs would give playbackRate 0, freezing Play the instant it's
    // pressed; falling back to 1 (real-time pace) instead lets it actually advance.
    this.player.playbackRate =
      this.realDurationMs !== undefined && timelineDuration > 0 ? timelineDuration / this.realDurationMs : 1
    // Lets an editor scrub to and place a keyframe anywhere across the full real declared
    // duration before anything's been recorded there yet (see Player.seekableDuration's own doc
    // comment) — but ONLY while there's nothing recorded to stretch, the exact same condition
    // playbackRate uses just above, and for the same reason: once motion exists, the stretch
    // already maps the timeline's whole [0, timelineDuration] range onto the full real duration,
    // so every real instant is reachable within it and extending the range beyond only adds
    // positions with two conflicting meanings. Extending it anyway is what made a real
    // observation's clock run FORWARDS to the declared end at t=timelineDuration and then jump
    // BACKWARDS for the rest of the bar (Socorro on rr0.org: 17:50:20 at 30% of the bar, then
    // 17:50:07 just after, the same 20 seconds shown twice with the object frozen throughout) —
    // formatPosition reads t <= timelineDuration as stretched timeline-ms and anything beyond as
    // raw real-ms, two different time bases on one slider.
    this.player.durationOverrideMs = timelineDuration > 0 ? 0 : (this.realDurationMs ?? 0)

    this.timeEndLabel.textContent = this.formatEndOfTimeline()
    this.timeStartLabel.textContent = this.formatPosition(this.player.time)
    this.paintMiniProgress(this.player.time)
    // Whether there is a second reading to switch to is decided by realStartMs, which was only
    // just recomputed a few lines above: a sighting loaded after construction changes the answer.
    this.updateTimeLabelTitles()
  }

  /**
   * Turns a `Timeline` position (ms since recording start, i.e. what Player deals in) into what's
   * actually displayed: a real clock time (e.g. "02:47") when a real start/duration are both
   * known, an elapsed real duration ("0:00" based) when only the duration is known, or the
   * recording's own elapsed time when neither is known — see updateTimeLabels.
   */
  private formatPosition(t: number): string {
    if (this.realDurationMs === undefined) return formatElapsed(t)
    const timelineDuration = this.currentSighting.timeline.duration
    // Only rescales within what's actually been recorded so far (the original "stretch a
    // finished recording to match its real reported length" behavior). Beyond that — scrubbed
    // into not-yet-recorded territory, made reachable by Player.durationOverrideMs — there's no
    // recorded pacing to stretch, so t is already a real-ms position (1 timeline-ms == 1 real-ms
    // is the natural default until real recorded data establishes a different scale).
    const realElapsedMs = timelineDuration > 0 && t <= timelineDuration ? (t / timelineDuration) * this.realDurationMs : t
    return this.canShowClockTime
      ? formatClockTime(msToTimeOfDay(this.realStartMs! + realElapsedMs))
      : formatElapsed(realElapsedMs)
  }

  /** How far into the observation `t` is, as elapsed time: what a thumbnail's handle says while dragged. */
  private formatElapsedAt(t: number): string {
    const timelineDuration = this.currentSighting.timeline.duration
    if (this.realDurationMs === undefined) return formatElapsed(t)
    return formatElapsed(timelineDuration > 0 && t <= timelineDuration ? (t / timelineDuration) * this.realDurationMs : t)
  }

  /** How long is left to play from `t`, as elapsed time whatever the counters read: a thumbnail's corner, as on the video sites. */
  private formatRemaining(t: number): string {
    const timelineDuration = this.currentSighting.timeline.duration
    if (this.realDurationMs === undefined) return formatElapsed(Math.max(0, timelineDuration - t))
    const realElapsedMs = timelineDuration > 0 && t <= timelineDuration ? (t / timelineDuration) * this.realDurationMs : t
    return formatElapsed(Math.max(0, this.realDurationMs - realElapsedMs))
  }

  /**
   * The fixed end-of-timeline label — always the *full* real declared duration (clock time or
   * elapsed), or the recording's own length when no real duration is known. Unlike
   * formatPosition, doesn't scale by `timeline.duration`: a single-keyframe/static recording
   * (timeline.duration === 0) still has a full declared real duration to show as its end.
   */
  private formatEndOfTimeline(): string {
    if (this.realDurationMs === undefined) return formatElapsed(this.currentSighting.timeline.duration)
    return this.canShowClockTime
      ? formatClockTime(msToTimeOfDay(this.realStartMs! + this.realDurationMs))
      : formatElapsed(this.realDurationMs)
  }
}

function msToTimeOfDay(ms: number): SightingTime {
  const date = new Date(ms)
  return { hour: date.getUTCHours(), minute: date.getUTCMinutes(), second: date.getUTCSeconds() }
}

function formatClockTime(time: SightingTime): string {
  if (time.hour === undefined) return "0:00"
  const pad = (n: number) => String(n).padStart(2, "0")
  // A truthy check (not `!== undefined`): a computed end time always has a `second` field (even
  // when it's exactly 0, e.g. a whole-minute duration), which shouldn't force ":00" onto a
  // display otherwise matching the source data's minute-level precision.
  return time.second
    ? `${pad(time.hour)}:${pad(time.minute ?? 0)}:${pad(time.second)}`
    : `${pad(time.hour)}:${pad(time.minute ?? 0)}`
}

function formatElapsed(ms: number): string {
  const totalSeconds = Math.round(ms / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${String(seconds).padStart(2, "0")}`
}

export const UFO_ELEMENT_NAME = "rr0-ufo"

export function registerUfo(): void {
  if (!customElements.get(UFO_ELEMENT_NAME)) {
    customElements.define(UFO_ELEMENT_NAME, UfoElement)
  }
}

/** Fired by <rr0-ufo> (and so through every component that holds one) once a loaded recording has
 * been checked: `detail.issues` is the list of RecordingIssue, empty when there is nothing to say. */
/** Sent, bubbling and crossing shadow roots, as the replay advances: `detail.at` is where it is, in seconds of the observation. Ten
 * times a second at most (see sayTimeMoved); never per frame. */
export const TIME_CHANGE_EVENT = "timechange"

export const RECORDING_ISSUES_EVENT = "recordingissues"

/** Fired by a minified <rr0-ufo> (see MINIFIED_ATTRIBUTE) when the mouse leaves it and it pauses: a composing element
 * puts its cover back up. */
export const MINIFIED_RESET_EVENT = "minifiedreset"
