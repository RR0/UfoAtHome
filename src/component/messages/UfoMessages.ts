/** Contract for `<rr0-ufo>`'s user-visible label strings — implemented per language under this
 * directory (`UfoMessages_en.ts`, `UfoMessages_fr.ts`) and loaded via `loadUfoMessages`. */
import type { RecordingIssueTemplates } from "../../engine/persistence/RecordingIssue.js"

export interface UfoMessages {
  play: string
  /** The title of a recording not yet played, over its cover or its first frame: what a click on it does. */
  clickToPlay: string
  /** Before a shape's number, what one nobody named is called (see UfoElement.shapeName). */
  shape: string
  pause: string
  noDuration: string
  currentPosition: string
  duration: string
  /** Appended to both counters' titles to say what clicking one does. Only ever shown when the
   * observation has a start time, since with no clock there is nothing to switch to. */
  switchToElapsed: string
  /** Between the two counters when they show the time of day: a span of time reads "16:10 to 16:12", where "16:10 / 16:12" read as
   * a fraction. Elapsed time keeps the slash, the position over the length, as on every video player. */
  clockTimeSeparator: string
  switchToClockTime: string
  fullscreen: string
  exitFullscreen: string
  /** The button that films the recording and saves the film (see VideoButton); while it is being made, {percent} of it is made and a
   * click stops it; and why it failed, {reason}. */
  recordVideo: string
  recordingVideo: string
  videoFailed: string
  /** What a film is made with, chosen before it is (see VideoButton): its size, the picture's own on screen being {size}; whether the
   * account's caption, the time and the map are laid over it; and the button that makes it. */
  videoSize: string
  videoSizeScreen: string
  videoCaption: string
  videoTime: string
  videoMap: string
  videoStart: string
  /** The button that makes the kit for a video generator (see GenerativeKit), and what it is for. */
  videoKit: string
  videoKitHint: string
  /** Where the film starts and ends, and the button that sets either to where the playback stands, with its hint. */
  videoFrom: string
  videoTo: string
  videoHere: string
  videoHereHint: string
  /** What the film's file says of itself, in its metadata: a simulation, not the observation filmed. */
  videoDescription: string
  /** The player's display settings (see ViewingMenu): the button and its title; the box that makes the screen a window onto the
   * witness's sky; the angle the reader sees their screen's width under, its unit after it; what that does; and why it does nothing for
   * a recording made through a device. */
  viewing: string
  viewingWindow: string
  /** The shape of the reader's screen, and its two choices (see Viewing.window). */
  viewingScreen: string
  viewingFlat: string
  viewingCurved: string
  viewingScreenDeg: string
  viewingHint: string
  viewingDevice: string
  /** Inspecting the scene from the witness's place (see PlayerInspection): the button's title, saying the gestures; what is said over the
   * scene while inspecting ({deg} the field, {times} the magnification); the heading ({deg}, {point} of the compass) and the horizon's
   * tilt ({deg}). */
  inspect: string
  inspectBadge: string
  inspectHeading: string
  inspectHorizon: string
  /** Inspection of a visual account suspends the witness’s visual limitations. */
  inspectObjective: string
  /** Added to the inspection's badge while the picture is shown without what its exposure burns out (Shift held). */
  inspectUnclipped: string
  /** The button beside play, for the recording's sound (the reader's gesture, so a verb). */
  mute: string
  /** The slider of the sound's level. */
  volume: string
  unmute: string
  /** The sound button's tooltip when the recording has no sound track: nobody was asked, so there is nothing to hear. */
  noSound: string
  /** The chevron that folds and unfolds the buttons a narrow player has no room for. */
  /** The moment picker beside the time: what it says before any moment is reached, and its title. */
  moments: string
  moreControls: string
  fewerControls: string
  /** Names the reader's own gesture, not the feature — see the project's wording rules. */
  showObserverMap: string
  hideObserverMap: string
  /** In the menu of a right click, or a finger held, on the map. */
  hideMap: string
  /** Shown on the map instead of the imagery when the tiles cannot be fetched — the path is still
   * drawn, so this says what is missing rather than that the map failed. */
  mapImageryUnavailable: string
  /** The map's own zoom buttons, and the one that puts back the box fitted to the path. */
  zoomMapIn: string
  zoomMapOut: string
  fitMap: string
  /** The choice of the photograph the map is laid over, and its first entry; the others are spans of years (see MapBackdrop). */
  mapBackdrop: string
  mapBackdropToday: string
  /** What hovering bare ground says when a click there moves the observer — the editor's map only. */
  placeObserverHere: string
  /** The account's own named moments (see Milestone) — the marks on the bar, the caption, and the
   * lettered points on the map, which go together. */
  /** The corner button that lays the recording's pictures of the place over the scene, and the
   * slider beside it — see SceneReference. */
  showReferences: string
  hideReferences: string
  showTraces: string
  hideTraces: string
  referenceOpacity: string
  /** The name of the menu that lists the pictures, for a recording with several. */
  referencesMenu: string
  showMilestones: string
  hideMilestones: string
  /** What the map calls the two things a recording may not have named: the observer themselves, and
   * a piece of scenery with no title. A hover has to say something. */
  observerHere: string
  decorHere: string
  /** What pressing the map's north mark does: the witness's gaze up, or north up again. */
  mapGazeUp: string
  mapNorthUp: string
  /** The warning over a recording that was not played as written — see RecordingIssue. {count} is
   * how many problems; the button shows the number alone. */
  recordingIssues: string
  /** One line per problem, {path} being where in the file. */
  issueTemplates: RecordingIssueTemplates
  /** Over a body whose 3D model could not be loaded, and which is therefore not drawn rather than drawn as a shape it is not (see
   * BodySystem.modelFailures). {body} is the body's title. */
  modelNotLoaded: string
  /** The same, for a model the catalogue does not have: asking again will not bring it. */
  modelUnknown: string
  /** The button that asks again for the models that could not be loaded. */
  retryModels: string
}
