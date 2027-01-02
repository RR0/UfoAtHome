import { PlaybackOption } from "./PlaybackOption.js"
import { FieldQualifier } from "./FieldQualifier.js"
import { HelpPopover } from "./HelpPopover.js"
import { PointMenu } from "./PointMenu.js"
import { NarrativeMediaTypes } from "../engine/narrative/NarrativeProvider.js"
import { SightingHypotheses } from "./SightingHypotheses.js"
import { SummaryDescription } from "./SummaryDescription.js"
import { InputFont } from "./InputFont.js"
import { MessageStyle } from "./MessageStyle.js"
import { ElementList } from "./ElementList.js"
import { Icons } from "./Icons.js"
import { WindowClose } from "./WindowClose.js"
import { SectionFolds } from "./SectionFolds.js"
import { ColumnResize } from "./ColumnResize.js"
import { TimelineTracks } from "./TimelineTracks.js"
import { CitedMarks } from "./CitedMarks.js"
import { UncertainConditionsForm } from "./UncertainConditionsForm.js"
import { EventsPanel } from "./EventsPanel.js"
import { SceneFieldOverlay } from "./SceneFieldOverlay.js"
import { WitnessErrorView } from "./WitnessErrorView.js"
import { CandidatesView } from "./CandidatesView.js"
import { EditorTheme } from "./EditorTheme.js"
export const html = `
<!-- From top to bottom, as the design handoff lays it out: what this recording is and its Save, the scene, the
     sections as a row of chips (only one open at a time, see SightingEditorElement.toggleGroup), and the open section. The header goes
     when another editor holds this one (see embedded): the holder says what is open, saves it, and puts Undo and Redo on its own line. -->
<div class="app">
<header class="editor-head" id="editor-head">
  <div class="head-text">
    <span id="label-editor-kicker" class="kicker"></span>
    <h1 id="editor-title" class="editor-title"></h1>
  </div>
  <div class="head-actions">
    <!-- Step back and forward through what was edited, whichever section it was edited in: the File section's text editor keeps the history (see SightingEditorElement.undo). -->
    <span class="history" role="group">
      <button id="undo" type="button" class="icon-btn" disabled><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4 3 7l3 3"/><path d="M3 7h6.5a3.5 3.5 0 0 1 0 7H8"/></svg></button>
      <button id="redo" type="button" class="icon-btn" disabled><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m10 4 3 3-3 3"/><path d="M13 7H6.5a3.5 3.5 0 0 0 0 7H8"/></svg></button>
    </span>
    <!-- What the editor holding this one adds to its actions, for a recording that is no case's: Read (see CaseEditorElement). -->
    <slot name="head-actions"></slot>
    <!-- The editor on this recording, for somebody else: a link to it, or its element for another page (see ShareDialogElement). Off while
         the recording has no address to give. -->
    <button id="share" type="button" class="pill-btn" aria-haspopup="dialog" disabled><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 3 14 7.5 9.5 12V9.3C5.8 9.2 3.8 10.4 2.5 12.8c.4-3.9 2.4-6.6 7-7.3V3z"/></svg><span id="label-share"></span></button>
    <!-- The one way to keep what was done: the file, downloaded. Nothing is kept in the browser. -->
    <button id="save" type="button" class="pill-btn" disabled><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2.5v8"/><path d="m4.5 7 3.5 3.5L11.5 7"/><path d="M3 13.5h10"/></svg><span id="label-save"></span></button>
  </div>
</header>
<!-- Why the recording was not saved, when it would be read back as something else than what is meant (see RecordingActors). -->
<p id="network-note" class="save-refused" role="alert" hidden></p>
<p id="save-refused" class="save-refused" role="alert" hidden></p>
<!-- Why the recording asked for was not loaded (see SightingEditorElement.showLoadError). -->
<p id="load-error" class="save-refused" role="alert" hidden></p>
<rr0-share-dialog id="share-dialog"></rr0-share-dialog>
<div class="scene-card">

<!-- A case opened for editing: the recordings it lists (the accounts, and the readings of them, which
     are recordings of their own), one open at a time. Hidden for a single recording. Just above the render, as the player puts its own pickers: what
     is picked here is what the render shows. -->
<div class="render-line">
<!-- The playback layer's own toggles, taken out of the picture — see UfoElement.hostControls. -->
<div id="scene-controls" class="scene-controls"></div>
</div>
<div id="ufo-slot"></div>
<!-- What Alt does while the view is turned by a drag (see SightingEditorElement.showViewDragHint). -->
<p id="view-drag-hint" class="view-drag-hint" role="status" hidden></p>
<div class="toolbar playback-row">
  <button id="play-pause" aria-keyshortcuts="K Space" type="button" class="icon-btn" data-icon="▶">${Icons.PLAY}</button>
  <!-- The sound: the player's own button is hidden here with its controls (see SightingEditorElement.syncSoundControls), and stands where the player has it: between play and the time. -->
  <div class="editor-volume">
    <button id="editor-mute" aria-keyshortcuts="M" type="button" class="icon-btn" aria-pressed="false"></button>
    <input id="editor-volume" type="range" min="0" max="1" step="0.05" value="1"/>
  </div>
  <span id="time-start" class="time-label">0:00</span>
  <button id="previous-mark" type="button" class="icon-btn">${Icons.PREVIOUS_MARK}</button>
  <!-- The keyframes of what the open group edits, and the named moments — see TimelineMarks. -->
  <div class="seek-track">
    <input id="seek" type="range" min="0" max="0" value="0" step="1"/>
    <div id="timeline-marks" class="timeline-marks"></div>
    <!-- The moments a passage of the case's interviews tells of, as the case's reader marks them: each a way to its instant. -->
    <div id="cited-marks" class="cited-marks"></div>
  </div>
  <button id="next-mark" type="button" class="icon-btn">${Icons.NEXT_MARK}</button>
  <span id="time-end" class="time-label">0:00</span>
  <!-- Lays the tracks out after the sections' chips (see TimelineTracks): the timeline then leaves the picture and stays in view. -->
  <button id="toggle-tracks" type="button" class="icon-btn" aria-expanded="false" aria-controls="timeline-tracks"><svg class="icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11"/></svg></button>
</div>
</div>
<!-- Drags the scene taller or shorter, which gives the form under it the height it leaves (see SightingEditorElement.resizeScene). -->
<div id="scene-resize" class="scene-resize" role="separator" aria-orientation="horizontal" tabindex="0"></div>
<nav id="group-tabs" class="section-chips">
  <button class="group-tab" type="button" aria-controls="group-observation" aria-expanded="false">${Icons.SUMMARY}<span id="label-observation-group"></span></button>
  <button class="group-tab" type="button" aria-controls="group-observer" aria-expanded="false">${Icons.WITNESS}<span id="label-observer-group"></span></button>
  <button class="group-tab" type="button" aria-controls="group-temporal" aria-expanded="false">${Icons.CLOCK}<span id="label-temporal-group"></span></button>
  <button class="group-tab" type="button" aria-controls="group-decor" aria-expanded="false">${Icons.ENVIRONMENT}<span id="label-decor-group"></span></button>
  <button class="group-tab" type="button" aria-controls="group-weather" aria-expanded="false">${Icons.SKY}<span id="label-weather-group"></span></button>
  <button class="group-tab" type="button" aria-controls="group-shape" aria-expanded="false">${Icons.PHENOMENON}<span id="label-shape-group"></span></button>
  <button class="group-tab" type="button" aria-controls="group-sound" aria-expanded="false">${Icons.SOUND}<span id="label-sound-group"></span></button>
  <button class="group-tab" type="button" aria-controls="group-reference" aria-expanded="false">${Icons.PICTURES}<span id="label-reference-group"></span></button>
  <button class="group-tab" type="button" aria-controls="group-file" aria-expanded="false">${Icons.FILES}<span id="label-file-group"></span></button>
  <!-- What an element that holds this editor puts after the last tab (see CaseEditorElement): a mark of its own, which takes its room whether it shows or not. -->
  <slot name="tab-status"></slot>
</nav>
<!-- A passage of an interview is being linked to a value: what to do, and the way out (see SightingEditorElement.pointSource). -->
<div id="point-banner" class="point-banner" role="status" hidden><span id="point-text"></span><button id="point-cancel" type="button"></button></div>
<!-- The tracks, laid out after the sections' chips rather than under the scene: the chips stay where they are when the tracks unfold. -->
<div id="timeline-tracks" hidden></div>
<!-- Given the width, the titles of the open group's sections, each a link to its section shown under the render (see SectionFolds.indexIn). -->
<nav id="section-index" class="section-index"></nav>
<div id="section-index-resize" class="column-resize"></div>
<section class="group-panel" id="group-observation" aria-labelledby="label-observation-group" hidden>
  <!-- One section, its id held back: what a case names this account by, set once (see SectionFolds). -->
  <div class="form-section">
  <div class="toolbar">
    <!-- The observation's own id, not the observer's nor the case's: what a case and the
         interpretations filed in it name this account by (see Sighting.id). -->
    <label class="adv"><span id="label-sighting-id"></span> <input id="sightingId" type="text" placeholder="1964-04-24-ZamoraLonnie"/></label>
    <label><span id="label-tags"></span> <input id="tags" type="text"/></label>
  </div>
  <!-- The account, the author's note to whoever reads it, and the button that reads them.
       The description IS the account: a paragraph in the observer's own words,
       which is what SightingEvent.description has always been documented to hold. What some
       recordings put there instead — how a size was calculated, which relief source was measured —
       belongs in the numbers those calculations produced, and saying it twice is how the two come
       to disagree. So drafting reads this and rewrites the rest of the recording rather than this.
       The note beside it is the other kind of text: what the author tells the assistant (which
       document is which, what to leave aside). Not testimony, so not saved: see NarrativeRequest.note.
       Its own row, pulled out of the one-line fields above, because a paragraph among a row of
       one-line fields makes both harder to read. See SightingEditorElement.draftFromDescription. -->
  <div class="toolbar narrative">
    <label class="wide"><span id="label-description"></span>
      <textarea id="description" rows="4"></textarea></label>
    <label class="wide"><span id="label-narrative-note"></span>
      <textarea id="narrative-note" rows="2"></textarea></label>
    <!-- The documents of the case, handed over with the account and kept no more than the note: a
         draft is read from them, the recording does not carry them. See NarrativeRequest.attachments. -->
    <span class="input-file-row narrative-attach"><span id="label-narrative-attachments"></span> <rr0-input-file id="narrative-attachments" name="narrative-attachments" multiple accept="${NarrativeMediaTypes.ACCEPT}" placeholder="https://…"></rr0-input-file></span>
    <ul id="narrative-attachment-list" class="narrative-attachment-list" hidden></ul>
    <!-- Which provider drafts, and the settings it declares (a key, a model…), rendered from the
         provider itself: see NarrativeSetting, and SightingEditorElement.renderNarrativeSettings. -->
    <span class="narrative-source"><span id="label-narrative-source"></span> <span id="narrative-source-row"></span></span>
    <span id="narrative-settings" class="narrative-settings"></span>
    <button id="narrative-draft" type="button"></button>
    <button id="narrative-stop" type="button" hidden></button>
    <output id="narrative-status" for="description"></output>
  </div>
  </div>
  <!-- What the draft claims and what it could not: the part that makes the rest usable. Empty (and
       so invisible) until there has been a draft. -->
  <div id="narrative-report" class="narrative-report" hidden></div>
  <!-- Everything this reconstruction actually asserts, on one wrapping strip: only fields that are SET appear (37 of 75 on
       a real case), so it reads as a statement rather than as a second copy of the form. In the Summary section, where the
       design handoff puts what the recording states and what is left to fill in: under the scene it pushed the sections
       out of sight on a real case. Each chip carries its section and its field, so clicking one opens the right section and
       puts the caret in the right input (see SightingEditorElement.refreshParamSummary); a value a data source supplied
       rather than the author is marked, which is the one thing the form itself never showed at a glance. -->
  <!-- Folded by default: the form says the same field by field, and the room is the scene's and the form's (see the chips' count). -->
  <details id="param-summary-fold" class="param-summary-fold">
    <summary id="label-param-summary"></summary>
    <div id="param-summary" class="param-summary"></div>
  </details>
</section>
<section class="group-panel" id="group-observer" aria-labelledby="label-observer-group" hidden>
  <div class="toolbar">
    <!-- The observers, laid out as every list of the editor is (see ElementList): the one whose account this is first, then the
         other observers the scene places (decor of the kind "observer"); 🎯, 🗑 and "+" for those; under it, the frame of the one
         picked: this account's own observer fields, or the decor fields of another, moved here while they are edited from this tab
         (see SightingEditorElement.placeDecorItem). -->
    <div id="observer-list-header" class="decor-list-part"></div>
    <div id="observer-item">
    <div id="observer-principal">
    <div class="form-section">
    <h3 class="section-title"><span id="label-section-identity"></span></h3>
    <label><span id="label-observer-title"></span> <input id="observerTitle" type="text"/></label>
    <label><span id="label-observer-last-name"></span> <input id="observerLastName" type="text"/></label>
    <label><span id="label-observer-first-names"></span> <input id="observerFirstNames" type="text"/></label>
    <label><span id="label-observer-id"></span> <input id="observerId" type="text"/></label>
    <!-- Who this observer is and how their account travelled — see Account. None of it is about
         the phenomenon, which is why it sits here and not with the shape, and why it had to exist:
         Poher's credibility criteria read these and a recording could state none of them. How MANY
         people saw the thing is not here on purpose: a recording is one person's account, and the
         count belongs to the case that gathers them. Blank means unknown. -->
    <p id="observer-identity-hint" class="file-note"></p>
    </div>
    <!-- Where this witness was, as the rest of what is said of them: no group of its own any more, since a witness who moves has no one
         place, and every other witness of the scene is placed from this one (see placeDecorItem for theirs). -->
    <div class="form-section" id="position-section">
    <h3 class="section-title"><span id="label-section-coordinates"></span></h3>
    <!-- An account names a place, it doesn't give coordinates ("on the Valensole plateau", never
         43.8379 / 5.9840) — so the name is what this group asks for first, and the latitude and
         longitude below are what answering it produces. Searched only on Enter or the button, never
         per keystroke: see NominatimPlaceProvider's own doc comment on why that restraint matters. -->
    <!-- What the observer said, kept as they said it: the name and the coordinates under it are worked out from it, never written over it
         (see SightingEvent.placeSaid). The search asks the name, or these words while there is no name. -->
    <div class="place-search-row place-said-row">
      <label><span id="label-place-said"></span>
        <input id="placeSaid" type="text" autocomplete="off" class="place-name"/></label>
    </div>
    <div class="place-search-row">
      <!-- Whether the place is precise: imprecise, the places it may have been are said under (see uncertainParts). In a case only. Put
           after the name of the place, as a date's "précise"/"imprécise" (see FieldQualifier); the label names its field, so that a click
           on "Lieu" goes to it, not to the switch. -->
      <label for="placeName"><span id="label-place-name"></span><button id="place-uncertain" type="button" class="place-uncertain" hidden></button>
        <input id="placeName" type="text" autocomplete="off" class="place-name"/></label>
      <button id="search-place" type="button"></button>
      <label id="place-match-row" hidden><span id="label-place-match"></span> <select id="placeMatch"></select></label>
      <!-- "2 lieux trouvés selon [Nominatim]" — the picker sits where the count is reported, not in
           a settings drawer: who answered is part of the answer. See DataSource.ts. -->
      <output id="place-status" class="place-status" for="placeName"><span id="place-status-text"></span><span id="place-source-row" class="inline-source" hidden></span></output>
    </div>
    <div id="uncertain-place" class="uncertain-part" hidden></div>
    <!-- As degrees, or from a decor object ("20 m south of the house"): see PositionInputElement. The fields keep the ids lat and lng. -->
    <div class="observer-position"><span id="label-position"></span> <rr0-input-position name="observer" native="geo" lat-id="lat" lng-id="lng"></rr0-input-position></div>
    <label><span id="label-elevation"></span>
      <rr0-input-quantity unit="m"><input id="elevation" type="number" min="-500" max="9000" step="1" value="0"/></rr0-input-quantity></label>
    <output id="ground-elevation" class="ground-elevation" for="lat lng"></output>
    </div>
    <div class="form-section">
    <h3 class="section-title"><span id="label-section-gaze"></span></h3>
    <label><span id="label-heading"></span> <input id="heading" type="number" min="0" max="360" step="1"/> <span id="heading-unit">&deg;</span></label>
    <label><span id="label-pitch"></span> <input id="pitch" type="number" min="-90" max="90" step="1" value="0"/> &deg;</label>
    <!-- Above SEA LEVEL, not above the ground: "0 m" is simply false for an observer in the Alps, and
         an editor that offers it invites a recording that says so. The ground's own height at the
         location becomes the field's floor and its default the moment the location is known — see
         SightingEditorElement.applyGroundElevation. -->
    <!-- The night sky of the place, towns and all — see Sighting.lightPollution. Blank is a natural
         sky, which is what every recording that says nothing gets. -->
    </div>
    <!-- What the observer did, as events whose values the player works out (see EventsPanel): absent from a recording that states none. -->
    <div class="form-section events-section" id="events-section" hidden>
    <h3 class="section-title"><span id="label-section-events" class="events-title"></span></h3>
    <div class="events-body"></div>
    </div>
    <div id="profile-section" class="form-section">
    <h3 class="section-title"><span id="label-section-profile"></span></h3>
    <label><span id="label-observer-age"></span> <input id="observerAge" type="number" min="0" max="120" step="1" size="4"/></label>
    <label class="adv"><span id="label-observer-birth"></span> <rr0-date-input name="observer-birth" date-only></rr0-date-input></label>
    <label><span id="label-observer-occupation"></span> <input id="observerOccupation" type="text"/></label>
    </div>
    <div id="testimony-section" class="form-section">
    <h3 class="section-title"><span id="label-section-testimony"></span></h3>
    <label><span id="label-account-source"></span> <select id="accountSource">
      <option id="option-source-unknown" value=""></option>
      <option id="option-source-on-site" value="on-site"></option>
      <option id="option-source-interview" value="interview"></option>
      <option id="option-source-telephone" value="telephone"></option>
      <option id="option-source-questionnaire" value="questionnaire"></option>
      <option id="option-source-letter" value="letter"></option>
      <option id="option-source-social-media" value="social-media"></option>
      <option id="option-source-press" value="press"></option>
      <option id="option-source-report" value="report"></option>
    </select></label>
    <label><span id="label-account-url"></span> <input id="accountUrl" type="url" placeholder="https://…"/></label>
    <!-- Three states and not a checkbox: a report that says nothing about follow-up is not a report
         that says none happened, and the methods reading this score the two differently. -->
    <label><span id="label-account-followed-up"></span> <select id="accountFollowedUp">
      <option id="option-followed-unknown" value=""></option>
      <option id="option-followed-yes" value="yes"></option>
      <option id="option-followed-no" value="no"></option>
    </select></label>
    <!-- Everything that is about WHAT THE OBSERVER LOOKED THROUGH, grouped with the picker that names it:
         the filter in front of it and the settings of the device (see below). Which of them show, and
         which are read-only, follows the instrument chosen. -->
    </div>
    <!-- Ballester-Guasp's strangeness factors as the investigators judged them, filled by AccountEvaluationFields. -->
    <div id="strangeness-section" class="form-section"></div>
    <div id="instrument-group" class="instrument-group form-section" role="group" aria-labelledby="label-section-vision">
      <h3 class="section-title"><span id="label-section-vision"></span></h3>
      <div class="field"><span id="label-instrument"></span> <rr0-popover-picker id="instrument" aria-labelledby="label-instrument"></rr0-popover-picker></div>
      <!-- The one looked through at the playhead when it is another (see ObserverPose.instrument): an eye, then a camera run for. -->
      <label><span id="label-pose-instrument"></span> <select id="poseInstrument"></select></label>
      <!-- Beside the device, and the device's own: a solar filter is for an eye or a telescope, a solar film for a
           camera, so which ones are offered follows the device (see Filter.usableWith). -->
      <label><span id="label-filter"></span> <select id="filter"></select></label>
      <!-- What the device was SET to, when it could be set at all: the lens's focal length (shown as
           the field of view for an eye, which has no focal length), how far it was stopped down, and
           how long its shutter stayed open. Each falls back to the instrument's own value and each is
           disabled when the device fixes it — an Instamatic's owner had nothing to choose. See
           Instrument.ts and ObserverPose.fNumber/exposureSeconds. -->
      <label><span id="label-focal-length"></span> <input id="focalLength" type="number" min="1" max="2000" step="0.1"/> <span id="unit-focal-length"></span>
        <output id="focal-fov" class="apparent-size inline" for="focalLength"></output></label>
      <label class="adv"><span id="label-f-number"></span> f/<input id="fNumber" type="number" min="0.7" max="64" step="0.1"/></label>
      <label class="adv"><span id="label-exposure"></span> <input id="exposureSeconds" type="text" inputmode="decimal" size="7" placeholder="1/250"/> s</label>
      <label><span id="label-film-stock"></span> <select id="filmStock"></select></label>
      <label class="adv"><span id="label-iso"></span> ISO <input id="iso" type="number" min="1" max="409600" step="1"/></label>
      <label class="adv"><span id="label-metering"></span> <select id="metering">
        <option value="" id="metering-device"></option><option value="average" id="metering-average"></option>
        <option value="highlights" id="metering-highlights"></option></select></label>
      <!-- A thermal device's display (see Sighting.thermalDisplay, ThermalGainMode): shown only for one. -->
      <label><span id="label-thermal-gain"></span> <select id="thermalGain">
        <option value="" id="thermal-gain-device"></option><option value="auto" id="thermal-gain-auto"></option>
        <option value="equalized" id="thermal-gain-equalized"></option><option value="manual" id="thermal-gain-manual"></option></select></label>
      <label><span id="label-thermal-level"></span> <input id="thermalLevel" type="number" min="-80" max="300" step="0.5"/> &deg;C</label>
      <label><span id="label-thermal-span"></span> <rr0-input-quantity unit="K" difference><input id="thermalSpan" type="number" min="0.5" max="300" step="0.5" placeholder="20"/></rr0-input-quantity></label>
      <label><span id="label-thermal-polarity"></span> <select id="thermalPolarity">
        <option value="" id="thermal-polarity-device"></option><option value="white-hot" id="thermal-polarity-white"></option>
        <option value="black-hot" id="thermal-polarity-black"></option></select></label>
      <label class="adv"><span id="label-focus-distance"></span> <rr0-input-quantity unit="m"><input id="focusDistance" type="number" min="0.1" max="30000" step="0.1" placeholder="&#8734;"/></rr0-input-quantity></label>
      <!-- With the instrument and not with the place: latitude and heading say where the observer
           stood and which way they faced, and this says nothing about either. It is how the device
           was HELD — a camera askew, a head leaned over — which is why it belongs beside the focal
           length and the aperture whose own spikes it turns. -->
      <label class="adv"><span id="label-roll"></span> <input id="roll" type="number" min="-180" max="180" step="1" value="0"/> &deg;</label>
      <!-- How much the body holding it moves the view at rest — see Sighting.sway: 1 a person, 0 a
           tripod. Blank is the default (1, or 0 for a paralysed observer). -->
      <label class="adv"><span id="label-sway"></span> <input id="sway" type="number" min="0" max="3" step="0.1" placeholder="1"/></label>
      <!-- What the picture was taken through besides the lens, and what was on that glass: what lays more ghosts and halos over every light
           of it (see LensStateJson). Shown for an instrument that records a picture only: an eye has no glass of its own. -->
      <label class="adv lens-row"><span id="label-lens-glass"></span> <select id="lens-glass">
        <option value="" id="lens-glass-none"></option><option value="filter" id="lens-glass-filter"></option>
        <option value="window" id="lens-glass-window"></option><option value="windscreen" id="lens-glass-windscreen"></option>
      </select></label>
      <label class="adv lens-row"><span id="label-lens-drops"></span> <input id="lens-drops" type="number" min="0" max="1" step="0.1"/></label>
      <label class="adv lens-row"><span id="label-lens-condensation"></span> <input id="lens-condensation" type="number" min="0" max="1" step="0.1"/></label>
      <label class="adv lens-row"><span id="label-lens-dirt"></span> <input id="lens-dirt" type="number" min="0" max="1" step="0.1"/></label>
      <label class="adv lens-row"><input id="lens-sheltered" type="checkbox"/> <span id="label-lens-sheltered"></span></label>
    </div>
    <div class="form-section" data-fold="all">
    <h3 class="section-title"><span id="label-section-perception"></span></h3>
    <rr0-provider-settings id="observerPerception"></rr0-provider-settings>
    </div>
    </div>
    <div id="observer-decor-host"></div>
    </div>
  </div>
</section>
<!-- Its own group, no longer a fieldset nested inside Location. What stands around the observer is
     the single largest thing this editor asks for — 34 controls against Location's own 8 — so
     folded in there it made Location the tallest panel by far (313px) and, with one panel open at
     a time, the one that alone still overflowed a phone. Split out, neither half does. The two
     stay adjacent because a decor object is placed RELATIVE to the location above it. -->
<section class="group-panel" id="group-decor" aria-labelledby="label-decor-group" hidden>
  <!-- Where the data of this group is read from, one kind at a time (see SightingEditorElement.sourcePickers): out of the way of what
       the group edits, behind the gear at its top right. Who answered is still said where the answer is reported. -->
  <button class="group-settings" type="button" id="decor-settings-button" popovertarget="decor-settings" style="anchor-name: --decor-settings" aria-haspopup="dialog"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path fill="currentColor" d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.49.49 0 0 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6a3.6 3.6 0 1 1 0-7.2 3.6 3.6 0 0 1 0 7.2z"/></svg></button>
  <div class="group-settings-panel" id="decor-settings" popover style="position-anchor: --decor-settings" role="dialog" aria-labelledby="label-decor-settings">
    <div class="group-settings-title" id="label-decor-settings"></div>
    <div id="decor-source-rows" class="terrain-source-rows"></div>
  </div>
  <div class="toolbar">
    <!-- The list of the decor, laid out as every list of the editor is (see ElementList): the picker, 🎯, 🗑, then the kind to add and
         "+", on one line; under it, the frame of everything that is set on the picked object, gone while there is none. -->
    <div id="decor-list-header" class="decor-list-part"></div>
    <div id="decor-item">
      <!-- The base properties — name, place, heading, colour, measures — are drawn from what a decor object says it has (see
           DecorBaseParameterSets and ParameterForm). The model it is drawn as is the last of them: a window of pictures over the same choice. -->
      <div id="decor-base" class="decor-parameters"></div>
      <!-- The properties the kind of this object says it has beyond placement and size — floors, windows, a
           bridge's railing, a line's poles — drawn from what the kind publishes (see DecorParameterSets and
           ParameterForm), so that the editor knows no kind. -->
      <div id="decor-parameters" class="decor-parameters"></div>
      <!-- Lit, lamps, and where the observer sits: drawn the same way, after the properties of the kind. -->
      <div id="decor-state" class="decor-parameters"></div>
      <details id="decor-history">
        <summary></summary>
        <p></p>
        <div class="decor-parameters">
          <label><span></span><input id="decor-history-date" type="text" maxlength="10"/></label>
          <label><span></span><input id="decor-history-source" type="text"/></label>
          <label><span></span><input id="decor-history-source-date" type="text" maxlength="10"/></label>
          <button type="button" id="decor-history-save"></button>
          <button type="button" id="decor-history-remove" hidden></button>
        </div>
      </details>
    </div>
    <!-- The scenery the editor takes, by itself, from a survey of the place (see SurroundingsPlanter): a choice of the survey it is taken from, or none (the first of the registry by default,
         and kept by the browser, since asking sends the place to a service), and what it says of what it took: how many trees, buildings, bridges
         and lines, or that the survey could not be reached. Empty where no survey covers the place, which is most of the world. It sits
         on a line of its own, below what the list of the decor draws, and is read out by whoever listens to the page. -->
    <!-- What was around the observer that makes a noise — see Around and AroundPanel, which draws its fields. -->
    <div class="form-section around-section" id="around-section" data-fold="all">
    <h3 class="section-title"></h3>
    <div class="around-body"></div>
    </div>
    <!-- What state the fields were in, when something says it: see Crops and CropsPanel, which draws its field. -->
    <div class="form-section" id="crops-section" data-fold="all">
    <h3 class="section-title"></h3>
    <div class="crops-body"></div>
    </div>
    <div id="scenery" class="decor-scenery form-section">
      <h3 class="section-title"><span id="label-section-survey"></span></h3>
      <span id="scenery-picker"><span id="label-scenery-source" hidden></span><select id="scenery-source"><option value="none" id="option-scenery-none"></option></select>
      <label id="scenery-radius-row"><span id="label-scenery-radius"></span> <rr0-input-quantity unit="m"><input type="number" id="scenery-radius" min="20" max="3000" step="10" value="100"/></rr0-input-quantity></label>
      <button id="scenery-file-link" type="button" class="source-file-link" hidden></button></span>
      <span id="scenery-status" role="status" aria-live="polite"></span>
      <div id="decor-removed" hidden>
        <label><span></span> <select></select></label>
        <button type="button"></button>
      </div>
      <span id="woodland-status" role="status" aria-live="polite" hidden></span>
      <span id="scenery-warning" class="scenery-warning" role="alert" hidden></span>
    </div>
  </div>
</section>
<!-- Asked once the scenery of a place has come (see SightingEditorElement.offerToKeep): what of the data asked of sources to keep in the
     observation from now on, each group checked, and what to go on asking at every play. Closing it otherwise keeps everything live. Out of every group, since the place
     is often set where the Environment group is hidden, and a popover inside a hidden group is never shown. -->
<div id="keep-offer" class="group-settings-panel keep-offer" popover role="dialog" aria-labelledby="keep-offer-title">
  <span id="keep-offer-title" class="group-settings-title"></span>
  <span id="keep-offer-hint" class="keep-offer-hint"></span>
  <div id="keep-offer-groups" class="keep-offer-groups"></div>
  <div class="keep-offer-buttons"><button id="keep-offer-keep" type="button"></button><button id="keep-offer-live" type="button"></button></div>
</div>
<section class="group-panel" id="group-temporal" aria-labelledby="label-temporal-group" hidden>
  <div class="toolbar">
    <!-- Two ways to say the same thing, and the native picker is the default because a
         reconstruction needs a full instant to compute a sky at all: of the nine recordings that
         exist, eight state one to the minute. The EDTF text field is what the ninth needs, and
         what the wider corpus needs far more often — of 241 case files on rr0.org, 43% state a
         bare year and only 17% a date with a time. So the text field is never removed, only
         folded away.

         The picker writes THROUGH the text field rather than into the model: it composes an EDTF
         string, puts it here, and goes down the same applyEdtfTimeInput path as a typed one. One
         write path, one parse, one validation — and the stored raw string therefore stays
         canonical whichever control produced it, which matters because formatEdtfTime returns it
         verbatim and would otherwise display a stale string over fresh numbers. -->
    <div class="form-section">
    <h3 class="section-title"><span id="label-section-period"></span></h3>
    <label><span id="label-observation-time"></span>
      <!-- A date is precise (a picker) or said in EDTF (a text: a year, a month, a time with no date, or a doubt: [?~%] at the
           end of the value, or before one of its parts, as @rr0/time reads it: see parseEdtfTime). See DateInputElement
           for the controls it makes (obs-time-native, obs-time) and the button that swaps them. -->
      <rr0-date-input name="obs-time"></rr0-date-input></label>
    <!-- The dates a case leaves open, shown while this date is imprecise or the case states some (see uncertainParts). -->
    <div id="uncertain-time" class="uncertain-part" hidden></div>
    <label><span id="label-observation-end-time"></span>
      <rr0-date-input name="obs-end-time"></rr0-date-input></label>
    <!-- Beside the dates it reads, not after the duration, and never held back: a time read in the wrong zone is hours off.
         The zone is the RULE, the number is what that rule produced for this sighting's own date —
         summer time included, and as it was then (see engine/time/TimeZones.ts). Pick a zone and
         the number is derived and read-only; leave it on the manual entry and type the number
         yourself, which is all a recording used to be able to say. -->
    <label><span id="label-utc-offset"></span> <select id="timeZone"></select>
      <input id="utcOffsetHours" type="number" min="-12" max="14" step="0.5"/> UTC&plusmn;h</label>
    <span id="time-zone-warning" class="scenery-warning" role="alert" hidden></span>
    <label><span id="label-duration"></span> <rr0-duration-input name="durationSeconds"></rr0-duration-input></label>
    </div>
    <div class="form-section">
    <!-- The named moments of the account (see Milestone) — in the Moment group, because they are
         instants: they name times of the account, not anything about a shape. Added at
         the playhead, which is the only instant a reader has in mind when they name one. -->
    <!-- Laid out as every list of the editor is (see ElementList): the picker, 🎯, 🗑, "+", then the frame of the picked moment.
         Titled, since this tab is not only its moments. -->
    <h3 class="section-title"><span id="label-milestones"></span></h3>
    <div class="element-list-row" id="milestone-row">
      <label class="element-list-picker"><select id="milestone" aria-labelledby="label-milestones"></select></label>
      <!-- A select says nothing when the moment already shown is picked again, which is the one to go
           back to after playing on past it: this goes there whatever the list shows. -->
      <button id="go-to-milestone" type="button" class="icon-btn">${Icons.TARGET}</button>
      <button id="delete-milestone" type="button" class="icon-btn">${Icons.TRASH}</button>
      <span id="milestone-empty" class="element-list-empty"></span>
      <button id="add-milestone" type="button" class="icon-btn element-list-add">${Icons.PLUS}</button>
    </div>
    <div class="element-list-body" id="milestone-item">
      <label><span id="label-milestone-label"></span> <input id="milestoneLabel" type="text" size="4"/></label>
      <label><span id="label-milestone-note"></span> <input id="milestoneNote" type="text"/></label>
    </div>
    <!-- What the interviews of a case say of this observation's moments, given by the case that holds both (see passages): each its moment,
         which the playhead goes to, and its quotation, which opens the passage. None outside a case. -->
    <ul id="moment-passages" class="moment-passages" hidden></ul>
    </div>
  </div>
</section>
<!-- The recording itself, as the file it will be saved as. Last on the strip because it is about the
     whole rather than about any one thing: it is where a recording comes in (a file, an address)
     and goes out (Export), and where it can be read and edited as the text it is, in both
     directions with the form (see SightingEditorElement.loadFileEditor). The editor is a chunk of
     its own, fetched the first time this group is opened — CodeMirror is the heaviest thing the
     component could carry and most authors never need it. -->
<section class="group-panel" id="group-file" aria-labelledby="label-file-group" hidden>
  <!-- The files the recording is made of, one picked at a time as every list of the editor is (see ElementList): the recording itself, and
       the annexes it carries snapshots beside it so that it plays without asking third parties (see Snapshots, SnapshotsPanel). -->
  <div class="element-list-row" id="file-item-row">
    <label class="element-list-picker"><select id="file-item" aria-labelledby="label-file-group"></select></label>
  </div>
  <p id="file-note" class="file-note" hidden role="status"></p>
  <div class="element-list-body" id="file-recording">
    <div class="toolbar">
      <span class="input-file-row"><span id="label-import-file"></span> <rr0-input-file id="import" name="import" accept="application/json,.json,application/zip,.zip" placeholder="https://…/sighting.json"></rr0-input-file></span>
      <button id="export" type="button"></button>
      ${PlaybackOption.html}
      <!-- What the reconstruction holds geographically, for Google Earth or QGIS: see GeographicFigures. -->
      <button id="export-kml" type="button"></button>
      <button id="export-geojson" type="button"></button>
      <!-- How the keyframes are written, in the text below and in the file saved: see RecordingText.of. -->
      <label class="check"><input id="whole-keyframes" type="checkbox"/> <span id="label-whole-keyframes"></span></label>
    </div>
  <!-- A question about what an edit of the text just touched: data the editor reads dynamically (see SightingEditorElement.askAboutWeather). Modal: the author has to say what they mean before anything else is done, and the edit stands meanwhile. Escape is the safe answer, which puts back what was read. -->
  <dialog id="file-ask" class="file-ask" aria-labelledby="file-ask-text">
    <p id="file-ask-text"></p>
    <div class="file-ask-buttons">
      <button id="file-ask-stop" type="button"></button>
      <button id="file-ask-keep" type="button"></button>
    </div>
  </dialog>
  <!-- Asked at Save, the one way a recording leaves the editor, when it names or locates a person (see IdentityGuard). -->
  <dialog id="identity-ask" class="file-ask" aria-labelledby="identity-ask-text">
    <p id="identity-ask-text"></p>
    <ul id="identity-ask-found"></ul>
    <div class="file-ask-buttons">
      <button id="identity-ask-initials" type="button"></button>
      <button id="identity-ask-keep" type="button"></button>
      <button id="identity-ask-back" type="button"></button>
    </div>
  </dialog>
  </div>
  <!-- One annex: where it is (a file of its own, or the recording itself when it is kept inside it), when and from whom it was taken, its text
       when it is one. -->
  <div class="element-list-body snapshot-data" id="snapshot-data" hidden>
    <div class="toolbar">
      <span class="input-file-row"><span id="label-annex-source"></span> <rr0-input-file id="annex-source" name="annex-source" no-button placeholder="https://…"></rr0-input-file></span>
      <button id="annex-export" type="button"></button>
    </div>
    <p class="row"><span id="snapshot-state" class="snapshot-group-state"></span> <button id="snapshot-refresh" type="button"></button></p>
    <p id="snapshot-note" class="snapshot-note" hidden role="status"></p>
    <div id="annex-editor" class="file-editor" hidden></div>
  </div>
  <!-- A part of the recording's own text (its weather, its place, its night sky): inside the recording, or in an annex beside it (see
       SectionFilePanel). Its text is the recording's own. -->
  <div class="element-list-body snapshot-data" id="file-section" hidden>
    <div class="toolbar">
      <span class="input-file-row"><span id="label-section-annex-source"></span> <rr0-input-file id="section-annex-source" name="section-annex-source" no-button accept="application/json,.json" placeholder="https://…/sighting.weather.json"></rr0-input-file></span>
      <button id="section-annex-export" type="button"></button>
    </div>
    <p id="section-annex-state" class="snapshot-group-state"></p>
    <p id="section-annex-note" class="snapshot-note" hidden role="status"></p>
  </div>
  <!-- The modules of the page and those the recording names (see ModulesPanelElement): built the first time it is shown. -->
  <div class="element-list-body" id="file-modules" hidden>
    <rr0-modules-panel id="modules-panel"></rr0-modules-panel>
  </div>
  <!-- The recording as text: the recording's own item, and an item kept inside it, its section shown (see showFileItem). -->
  <div id="file-editor" class="file-editor"></div>
</section>
<section class="group-panel" id="group-weather" aria-labelledby="label-weather-group" hidden>
  <!-- Where the data of this group is read from, one kind at a time (see SightingEditorElement.sourcePickers): opened by the word
       "sources" of "Sky from the sources", to which it is anchored (see applyMessages); there is no gear of its own. -->
  <div class="group-settings-panel" id="weather-settings" popover style="position-anchor: --weather-settings" role="dialog" aria-labelledby="label-weather-settings">
    <div class="group-settings-title" id="label-weather-settings"></div>
    <div id="weather-source-rows" class="terrain-source-rows"></div>
  </div>
  <div class="toolbar">
    <!-- Weather is the one thing in this editor that isn't account: it's a measurable fact about
         a place at an instant, and the Location and Temporal groups above already state both. So
         it's looked up from a real record by default (see SightingEditorElement.inferWeather) and
         shown read-only on that basis — a reanalysis value is a measurement to report, not a dial
         to tune. Unchecking hands the fields back to the observer, whose account then outranks the
         record and is never overwritten by it (Sighting.weatherSource). -->
    <div class="weather-source-row">
      <!-- Where the weather is read from: a record, asked again whenever the date or the place change, or the recording's own file,
           where the observer's account or a record asked once is kept and never asked again. The box under it is what the editor
           reasons on (see onWeatherInferredToggled): the picker ticks it for a record and unticks it for the file. -->
      <span id="weather-picker"><span id="label-weather-inferred" hidden></span><select id="weatherSource"></select> <a id="weather-credit" class="source-credit" target="_blank" rel="noopener noreferrer"></a><button id="weather-file-link" type="button" class="source-file-link" hidden></button></span>
      <input id="weatherInferred" type="checkbox" checked hidden/>
      <!-- Clamped to one line unless the reader asks for the rest (see #sky-details below). What
           these two lines say is worth saying — which record answered, and what else was up there
           that night — but they say it in prose, and the sky line runs to 575 characters on a night
           with cirrus in it. Left to flow, the two of them were most of this group's height: 550px
           of it on a phone, where the render then no longer fitted under the panel at all. -->
      <output id="weather-source" class="weather-source" for="lat lng obs-time"><span id="weather-source-text"></span><span id="weather-source-row" class="inline-source" hidden></span><a id="weather-source-link" target="_blank" rel="noopener noreferrer" hidden></a></output>
    </div>
    <!-- Not account either, and not even a lookup: a meteor shower is a position in the Earth's
         own orbit and a comet's orbit is a solved problem, so the date and the place alone decide
         both. Read-only on purpose — it states what else was in that patch of sky, and whether that
         explains anything is the reader's conclusion, never the file's claim. See MeteorShowers.ts
         and Comets.ts. -->
    <!-- Ticked, the sky holds what the sources know of that date and place besides what the recording states: the meteors of the
         showers and the sporadics, the fireballs a camera network recorded, the re-entries on record, the satellites tracked. Unticked,
         it is a sky entered by hand, the meteors the witness saw stated as re-entries (see Sighting.skySources). -->
    <!-- One line: the box, whose word "sources" opens the menu where they are chosen (see syncSkySourcesInput); an (i) beside it saying on
         hover which record answered (the weather's source, moved into it, see attachSkySourcesInfo); the buttons showing what is up there,
         at the right. What is up there is said under it. -->
    <div class="sky-sources-row">
      <label class="check"><input id="sky-sources" type="checkbox" checked/> <span id="label-sky-sources"></span></label>
      <button id="sky-sources-info" type="button" class="info-button" hidden>i</button>
      <span id="sky-sources-info-pop" class="why-pop" role="tooltip"></span>
      <!-- Unavailable, the box says why on hover in this tooltip rather than in a title: its words lead to the date and the place to fill. -->
      <span id="sky-sources-why" class="why-pop" role="tooltip"></span>
      <!-- A shooting star for the meteor and a comet for the comet. The meteor button used to carry
           the comet glyph, which was only ever unambiguous while there was nothing else up there. -->
      <span class="sky-buttons">
        <button id="show-meteor" type="button" class="icon-btn" disabled>${Icons.METEOR}</button>
        <button id="show-comet" type="button" class="icon-btn" disabled>${Icons.COMET}</button>
        <button id="show-nova" type="button" class="icon-btn" disabled>${Icons.STAR}</button>
        <button id="show-satellite" type="button" class="icon-btn" disabled>${Icons.SATELLITE}</button>
        <button id="show-fireball" type="button" class="icon-btn" disabled>${Icons.FIREBALL}</button>
      </span>
    </div>
    <output id="sky-candidates" class="weather-source" for="lat lng obs-time"></output>
    <div class="form-section" data-fold="all">
    <h3 class="section-title"><span id="label-section-night-sky"></span></h3>
    <label><span id="label-light-pollution"></span> <input id="lightPollution" type="number" min="15" max="22" step="0.01" placeholder="22"/> mag/arcsec&sup2;</label>
    <!-- The figure where the observer started (see Sighting.lightPollution); along the way of one who moves, the atlas's are kept as
         a track (see LightPollutionTrack), which the status line counts.
         Where that figure came from: "18.79 according to [World Atlas 2015]" while the atlas owns it,
         nothing once the author has typed their own (see SightingEditorElement.lookUpLightPollution). -->
    <output id="light-pollution-status" class="place-status" for="lightPollution"><span id="light-pollution-status-text"></span><span id="light-pollution-source-row" class="inline-source" hidden></span></output>
    </div>
  </div>
  <!-- The weather in three parts — what falls (first, and open on arrival: the user's own order), the
       clouds, and what blows — as a strip of handles
       inside the group, one part open at a time, the same way the eight groups themselves work:
       a dozen controls in one row read as one undifferentiated dial bank. The storm sits with what
       falls, not with the clouds it is made of: a thunderstorm is what a weather CODE reports
       (Open-Meteo's, where the provider reads it from; METAR's TS beside RA and GR), a discrete
       present-weather event like hail, where a cloud layer is a continuous thing with a height. -->
  <div class="group-tabs" id="weather-tabs">
    <button class="subgroup-tab" type="button" aria-controls="weather-precipitation" aria-expanded="true"><span id="label-precipitation-group"></span></button>
    <button class="subgroup-tab" type="button" aria-controls="weather-clouds" aria-expanded="false"><span id="label-clouds-group"></span></button>
    <button class="subgroup-tab" type="button" aria-controls="weather-wind" aria-expanded="false"><span id="label-wind-group"></span></button>
    <button class="subgroup-tab" type="button" aria-controls="weather-aircraft" aria-expanded="false"><span id="label-aircraft-group"></span></button>
  </div>
  <section class="subgroup-panel" id="weather-precipitation" aria-labelledby="label-precipitation-group">
    <div class="toolbar">
      <label><span id="label-precipitation-type"></span>
        <select id="precipitationType" class="weather-field">
          <option id="option-precipitation-none" value="none"></option>
          <option id="option-precipitation-rain" value="rain"></option>
          <option id="option-precipitation-snow" value="snow"></option>
          <option id="option-precipitation-hail" value="hail"></option>
        </select>
      </label>
      <label><span id="label-precipitation-intensity"></span> <input id="precipitationIntensity" class="weather-field" type="range" min="0" max="1" step="0.05" value="0"/></label>
      <label><span id="label-precipitationSize"></span> <input id="precipitationSize" class="weather-field" type="range" min="0" max="1" step="0.05"/></label>
      <label><span id="label-precipitationBounce"></span> <input id="precipitationBounce" class="weather-field" type="range" min="0" max="1" step="0.05"/></label>
      <label><span id="label-puddles"></span> <input id="puddles" class="weather-field" type="range" min="0" max="1" step="0.05"/></label>
      <label><span id="label-puddleEvaporation"></span> <input id="puddleEvaporation" class="weather-field" type="number" min="0" step="any"/></label>
      <label><span id="label-snowCover"></span> <input id="snowCover" class="weather-field" type="range" min="0" max="1" step="0.01"/></label>
      <label><span id="label-snowAccumulation"></span> <input id="snowAccumulation" class="weather-field" type="number" min="0" step="any"/></label>
      <label><span id="label-snowMelt"></span> <input id="snowMelt" class="weather-field" type="number" min="0" step="any"/></label>
      <label><span id="label-hailCover"></span> <input id="hailCover" class="weather-field" type="range" min="0" max="1" step="0.01"/></label>
      <label><span id="label-hailAccumulation"></span> <input id="hailAccumulation" class="weather-field" type="number" min="0" step="any"/></label>
      <label><span id="label-hailMelt"></span> <input id="hailMelt" class="weather-field" type="number" min="0" step="any"/></label>
      <label><span id="label-storm"></span> <input id="storm" class="weather-field" type="checkbox"/></label>
    </div>
  </section>
  <section class="subgroup-panel" id="weather-clouds" aria-labelledby="label-clouds-group" hidden>
    <div class="toolbar">
      <style>#cloud-editor { flex-basis: 100%; min-width: 0; } #cloud-editor .cloud-panel { min-width: 0; } #cloud-editor .cloud-fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 8px; } #cloud-editor .cloud-list { grid-column: 1 / -1; min-width: 0; } #cloud-editor button:not(.icon-btn) { width: auto; min-height: 2em; padding: .25em .65em; } #cloud-editor label { display: flex; flex-direction: column; align-items: start; } #cloud-editor label[hidden] { display: none !important; } #cloud-editor input, #cloud-editor select { max-width: 100%; box-sizing: border-box; } #cloud-editor p { font-size: .85em; } #cloud-editor .cloud-parameters { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 8px; } #cloud-editor .cloud-parameters .parameter-group { display: contents; border: 0; padding: 0; margin: 0; } #cloud-editor .cloud-parameters[hidden] { display: none; } #cloud-editor .cloud-parameters label { display: block; } #cloud-editor .cloud-parameters label > span { display: block; } #cloud-editor input.parameter-derived::placeholder { opacity: .65; }</style><div id="cloud-editor"></div>
      <label hidden><span id="label-cloud-cover"></span> <input id="cloudCover" class="weather-field" type="range" min="0" max="1" step="0.05" value="0"/></label>
      <!-- The HIGH deck, kept apart from the total: it is not about how much sky was hidden but about
           whether there were ICE CRYSTALS in it, which is what halos and sundogs need. See
           IceHalos.ts. -->
      <label hidden><span id="label-high-cloud"></span> <input id="highCloudCover" class="weather-field" type="range" min="0" max="1" step="0.05" value="0"/></label>
      <!-- The one weather control that stays live even when a record owns every other one, because no
           record holds it: what the crystals were doing up there was never measured. See
           Weather.iceCrystalAlignment. -->
      <label hidden><span id="label-ice-alignment"></span> <input id="iceCrystalAlignment" class="weather-field" type="range" min="0" max="1" step="0.05" value="0.65"/></label>
      <!-- Stated like the alignment, and for the same reason: nobody counted the crystals. See
           Weather.rareIceCrystals. -->
      <label hidden><span id="label-rare-ice"></span> <input id="rareIceCrystals" class="weather-field" type="range" min="0" max="1" step="0.05" value="0.05"/></label>
      <label hidden><span id="label-cloud-darkness"></span> <input id="cloudDarkness" class="weather-field" type="range" min="0" max="1" step="0.05" value="0"/></label>
      <label hidden><span id="label-cloud-base"></span>
        <rr0-input-quantity unit="m" units="m km ft mi"><input id="cloudBase" class="weather-field" type="number" min="0" max="20000" step="50" placeholder="1000"/></rr0-input-quantity></label>
    </div>
  </section>
  <section class="subgroup-panel" id="weather-wind" aria-labelledby="label-wind-group" hidden>
    <div class="toolbar">
      <label><span id="label-wind-direction"></span> <input id="windDirection" class="weather-field" type="number" min="0" max="360" step="1" value="0"/> &deg;</label>
      <label><span id="label-wind-speed"></span> <rr0-input-quantity unit="m/s"><input id="windSpeed" class="weather-field" type="number" min="0" max="30" step="0.5" value="0"/></rr0-input-quantity></label>
    </div>
  </section>
  <!-- The aircraft a record says were around the witness: searched for like the weather, never written into the recording. -->
  <section class="subgroup-panel" id="weather-aircraft" aria-labelledby="label-aircraft-group" hidden>
    <div class="toolbar">
      <div class="aircraft-source"><label for="aircraftSource" id="label-aircraft-source"></label> <span id="aircraft-source-row" class="source-picker"></span></div>
      <div id="aircraft-flights"></div>
      <p class="aircraft-own"><span id="aircraft-own-hint"></span> <button id="add-own-aircraft" type="button"></button></p>
    </div>
  </section>
  <!-- What happened in that sky as facts (see SkyEventsJson), beside the state it was in: neither the decor, which outlasts the
       observation, nor the interpretation, which reads the account. -->
  <!-- The parts of the kinds of events of the sky the registry holds (see SkyEventKind, SightingEditorElement.syncSkyEventParts) go here, before this mark: lanterns, launches, beams, fireballs. -->
  <template id="sky-event-parts"></template>
</section>
<!-- Its own group rather than a row of the Shape group below: what the object sounded like is
     keyframed on the very same clock as its shape (a craft silent on the ground and heard only as
     it lifts off is two keyframes), but it belongs to the sighting, not to any one drawn part of
     it — see SoundTrack.ts. The kind dropdown is filled from SOUND_KINDS in script, so adding a
     timbre never means editing markup and element ids (same rule as the data-source pickers). -->
<section class="group-panel" id="group-sound" aria-labelledby="label-sound-group" hidden>
  <div class="toolbar">
    <div class="form-section">
    <h3 class="section-title"><span id="label-section-heard"></span></h3>
    <label><span id="label-sound-kind"></span> <select id="soundKind" class="sound-field"></select></label>
    <label><span id="label-sound-volume"></span> <input id="soundVolume" class="sound-field" type="range" min="0" max="1" step="0.05" value="0"/></label>
    <label><span id="label-sound-pitch"></span>
      <input id="soundPitch" class="sound-field" type="range" min="30" max="4000" step="10" value="100"/>
      <output id="sound-pitch-value" class="apparent-size" for="soundPitch"></output></label>
    </div>
    <div class="form-section">
    <h3 class="section-title"><span id="label-section-sound-recording"></span></h3>
    <!-- The rare case where the sound was actually captured: it then plays instead of the
         synthesized description (see SightingSound.src), and the embed stops being self-contained,
         which is why nothing defaults to it. -->
    <label><span id="label-sound-src"></span> <input id="soundSrc" class="sound-field" type="url"/></label>
    </div>
  </div>
</section>
<!-- Pictures of the place laid over the reconstruction (see SceneReference): one dropdown of them,
     the fields of the selected one, and two ways to add one — an address, or a file from the
     author's own disk, which is embedded in the recording. The registration is typed here for now
     (heading, pitch, roll, field), with the observer's own pose one click away since a picture from
     the observer's spot most often looks where they looked; lining a picture up on the rendered
     relief by dragging it is the next step, not this one. -->
<section class="group-panel" id="group-reference" aria-labelledby="label-reference-group" hidden>
  <div class="toolbar">
    <!-- Laid out as every list of the editor is (see ElementList): the picker, 🗑, then where the picture to add comes from (an
         address, a file from the author's own disk, embedded in the recording, or street-level pictures near the spot) and "+";
         under it, the frame of the picked picture. -->
    <div class="element-list-row" id="reference-row">
      <label class="element-list-picker"><select id="reference"></select></label>
      <button id="delete-reference" type="button" class="icon-btn">${Icons.TRASH}</button>
      <span id="reference-empty" class="element-list-empty"></span>
      <button id="add-reference" type="button" class="icon-btn element-list-add">${Icons.PLUS}</button>
    </div>
    <!-- Street-level pictures somebody took near the observer's spot — see PanoramaxPictures. Each
         comes with where it was taken from and which way it looked, a registration already made. -->
    <div class="decor-add-row">
      <select id="reference-street" hidden></select>
      <button id="reference-street-add" type="button" hidden></button>
    </div>
    <div class="element-list-body" id="reference-item">
    <div class="form-section">
    <h3 class="section-title"><span id="label-section-picture"></span></h3>
    <div class="field-pair">
      <label><span id="label-reference-title"></span> <input id="referenceTitle" class="reference-field" type="text"/></label>
      <span class="input-file-row"><span id="label-reference-src"></span> <rr0-input-file id="reference-source" name="reference-source" accept="image/*,video/*" no-button placeholder="https://…/photo.jpg"></rr0-input-file></span>
    </div>
    <rr0-media-metadata id="reference-metadata"></rr0-media-metadata>
    <!-- Why the picture could not be read, right under where it was asked for (see PictureFailure). -->
    <span id="reference-failure" class="reference-failure" role="alert" hidden></span>
    <label><span id="label-reference-kind"></span>
      <select id="referenceKind" class="reference-field">
        <option value="photo" id="reference-kind-photo"></option>
        <option value="panorama" id="reference-kind-panorama"></option>
        <option value="video" id="reference-kind-video"></option>
      </select></label>
    <label><span id="label-reference-credit"></span> <input id="referenceCredit" class="reference-field" type="text"/></label>
    <label class="adv"><span id="label-reference-credit-url"></span> <input id="referenceCreditUrl" class="reference-field" type="url"/></label>
    <label><span id="label-reference-t"></span> <input id="referenceT" class="reference-field" type="number" min="0" max="86400" step="0.1" placeholder="—"/> s</label>
    <label class="reference-video-field" hidden><span id="label-reference-video-from"></span> <input id="referenceVideoFrom" class="reference-field" type="number" min="0" step="0.01" placeholder="—"/> s</label>
    <label class="reference-video-field" hidden><span id="label-reference-video-to"></span> <input id="referenceVideoTo" class="reference-field" type="number" min="0" step="0.01" placeholder="—"/> s</label>
    <label class="reference-video-field" hidden><span id="label-reference-video-rate"></span> <input id="referenceVideoRate" class="reference-field" type="number" min="0.05" max="16" step="0.01" placeholder="1"/> &times;</label>
    <label><span id="label-reference-drawing"></span> <input id="referenceDrawing" class="reference-field" type="checkbox"/></label>
    <label><span id="label-reference-opacity"></span> <input id="referenceOpacity" class="reference-field" type="range" min="0" max="1" step="0.05" value="0.5"/></label>
    </div>
    <div class="form-section" data-fold="all">
    <h3 class="section-title"><span id="label-section-pose"></span></h3>
    <label><span id="label-reference-heading"></span> <input id="referenceHeading" class="reference-field" type="number" min="0" max="360" step="any"/> &deg;</label>
    <label><span id="label-reference-pitch"></span> <input id="referencePitch" class="reference-field" type="number" min="-90" max="90" step="any"/> &deg;</label>
    <label><span id="label-reference-roll"></span> <input id="referenceRoll" class="reference-field" type="number" min="-180" max="180" step="any"/> &deg;</label>
    <label><span id="label-reference-fov"></span> <input id="referenceFov" class="reference-field" type="number" min="0.01" max="179" step="any"/> &deg;</label>
    <button id="reference-use-pose" type="button"></button>
    <button id="reference-remove-key" type="button" hidden></button>
    <!-- Lining the picture up on the rendered scene, by hand and by landmarks — see
         SightingEditorElement.canvasMode and PictureRegistration. While this group is open the
         canvas belongs to the selected picture: a drag turns it, the wheel changes its field, and
         a click names a landmark on it, then the same landmark in the render. -->
    <button id="reference-adopt-pose" type="button"></button>
    <span id="reference-status" class="apparent-size"></span>
    </div>
    <div class="form-section">
    <!-- The details the picture is lined up on (see PictureLandmark), a list of the picture laid out as every list is: one row
         each in the dropdown with how far it still is from fitting, the selected one bolder on the canvas, its name editable,
         and a "+" that arms the next two clicks to name a new one. -->
    <h3 class="section-title"><span id="label-reference-landmarks"></span></h3>
    <div class="element-list-row" id="reference-landmark-row">
      <label class="element-list-picker"><select id="reference-landmarks" aria-labelledby="label-reference-landmarks"></select></label>
      <button id="delete-reference-landmark" type="button" class="icon-btn">${Icons.TRASH}</button>
      <span id="reference-landmark-empty" class="element-list-empty"></span>
      <button id="add-reference-landmark" type="button" class="icon-btn element-list-add">${Icons.PLUS}</button>
    </div>
    <!-- What the next click does once "+" is pressed, and how well the landmarks fit: said here, under the "+" just pressed,
         and not in the folded Pose section above, where nobody saw that the button had done anything. -->
    <span id="reference-landmark-status" class="apparent-size" role="status"></span>
    <div class="element-list-body" id="reference-landmark-item">
      <label><span id="label-reference-landmark-label"></span> <input id="referenceLandmarkLabel" type="text"/></label>
    </div>
    </div>
    <div class="form-section" id="reference-ghosts-section">
    <!-- The ghosts of the lens in the picture (see GhostFinder): looked for on demand, shown on the picture itself with what each is the
         ghost of and the lens's axis they lie across. Loaded only when asked for (see GhostSearchView). Offered for a photo only: the
         search reads one still picture. -->
    <h3 class="section-title"><span id="label-reference-ghosts"></span></h3>
    <button id="reference-find-ghosts" type="button"></button>
    <button id="reference-ghosts-shown" type="button" aria-pressed="true" hidden></button>
    <span id="reference-ghosts-status" class="apparent-size"></span>
    </div>
    <!-- The objects moving in a video reference, followed and measured (see VideoAnalysisElement), which can be added to the account as
         shapes: offered for a video only, the analysis loaded once the section is unfolded. -->
    <div class="form-section" id="reference-analysis-section" hidden>
    <h3 class="section-title"><span id="label-reference-analysis"></span></h3>
    <div id="reference-analysis-host"></div>
    </div>
    </div>
    <div class="form-section" data-fold="all">
    <!-- What an investigator drew over the place, from their own file (see InvestigatorTrace): lines
         of sight, axes, markers. Drawn over the scene as theirs, not as part of the reconstruction. A list of its own, laid out
         as every list is; its "+" reads a KML, KMZ or GeoJSON file. -->
    <h3 class="section-title"><span id="label-trace-import"></span></h3>
    <div class="element-list-row" id="trace-row">
      <label class="element-list-picker"><select id="trace" aria-labelledby="label-trace-import"></select></label>
      <button id="delete-trace" type="button" class="icon-btn">${Icons.TRASH}</button>
      <span id="trace-empty" class="element-list-empty"></span>
      <button id="add-trace" type="button" class="icon-btn element-list-add">${Icons.PLUS}</button>
    </div>
    <!-- Where the lines added by "+" are read from: a file of the author's, or an address. -->
    <span id="trace-import-row" class="input-file-row" hidden><rr0-input-file id="trace-import" name="trace-import" accept=".kml,.kmz,.geojson,.json,application/vnd.google-earth.kml+xml,application/vnd.google-earth.kmz,application/geo+json,application/json" placeholder="https://…/lines.kmz"></rr0-input-file></span>
    <span id="trace-status" class="apparent-size"></span>
    <div class="element-list-body" id="trace-item">
      <label><span id="label-trace-title"></span> <input id="traceTitle" class="trace-field" type="text"/></label>
      <label><span id="label-trace-source"></span> <input id="traceSource" class="trace-field" type="text"/></label>
    </div>
    </div>
    <!-- What the witness's map is drawn on, beside the maps known here (see MapsPanel): maps of other services, and images laid over them. -->
    <div class="form-section" id="map-sources-section" data-fold="all">
    <h3 class="section-title"></h3>
    <div class="maps-body"></div>
    </div>
    <div class="form-section" id="map-images-section" data-fold="all">
    <h3 class="section-title"></h3>
    <div class="maps-body"></div>
    </div>
  </div>
</section>
<section class="group-panel" id="group-shape" aria-labelledby="label-shape-group" hidden>
  <p id="phenomenon-intro" class="message-info"></p>
  <div class="phenomenon-actions" hidden>
    <div id="reconstruction-row" hidden>
      <label id="label-reconstruction" for="reconstruction"></label>
      <select id="reconstruction"></select>
      <button id="add-reconstruction" type="button" class="icon-btn element-list-add">${Icons.PLUS}</button>
    </div>
  <!-- The shapes beside the bodies as outlines (see SceneElement.compareAccount), or the bodies alone: the player's own choice. -->
    <div id="account-compare-row" class="account-view" hidden>
      <input id="account-compare" type="checkbox" aria-labelledby="label-account-compare" checked/>
      <span id="label-account-compare"><label for="account-compare" id="compare-prefix"></label> <a id="back-to-account"></a></span>
    </div>
  </div>
  <section class="subgroup-panel" id="shape-shapes" aria-labelledby="label-section-shapes">
  <h3 class="section-title" id="label-section-shapes"></h3>
  <div class="toolbar">
    <!-- Laid out as every list of the editor is (see ElementList): the picker, 🗑, "+", then the frame of what is set on the
         picked shape, gone while there is none. -->
    <div class="element-list-row" id="shape-row">
      <label class="element-list-picker"><select id="source" aria-labelledby="label-section-shapes"></select></label>
      <button id="delete-shape" type="button" class="icon-btn">${Icons.TRASH}</button>
      <span id="shape-empty" class="element-list-empty"></span>
      <button id="add-shape" type="button" class="icon-btn element-list-add">${Icons.PLUS}</button>
    </div>
    <div class="element-list-body" id="shape-item">
    <div class="form-section">
    <h3 class="section-title"><span id="label-section-appearance"></span></h3>
    <label><span id="label-shape-title"></span> <input id="shapeTitle" type="text"/></label>
    <!-- What the witness said of the stars between the lights of the group this shape is in (see StarsBetween): a property of the group,
         shown only while the shape is in one of three lights or more, the outermost, which is what one click on it selects. -->
    <label id="stars-between-row" hidden><span id="label-stars-between"></span>
      <select id="starsBetween"><option value=""></option><option value="none"></option><option value="seen"></option></select></label>
    <label><span id="label-color"></span> <input id="color" type="color" value="#39ff14"/></label>
    <label><span id="label-transparency"></span> <input id="transparency" type="range" min="0" max="1" step="0.05" value="0"/></label>
    <label><span id="label-halo"></span> <input id="haloScale" type="range" min="0" max="3" step="0.1" value="1.5"/></label>
    <!-- Next to the halo, which it will be confused with, and named for the edge rather than for
         the light: a halo is a glow AROUND the shape, this is the outline itself losing its
         position. What it is worth as a distance, through the instrument the recording states, is
         printed beside the size estimate below. -->
    <!-- Not a bigger halo: a halo is a coloured fringe, and no fringe reads as painful. This is
         the light's own behaviour — a veil that washes out the field around it, the spikes its
         aperture throws, and a core clipped to white. See BaseShape.brightness. -->
    <label class="adv"><span id="label-brightness"></span> <input id="brightness" type="range" min="0" max="1" step="0.05" value="0"/></label>
    <label class="adv"><span id="label-blur"></span> <input id="blur" type="range" min="0" max="1" step="0.05" value="0"/></label>
    </div>
    <div class="form-section">
    <h3 class="section-title"><span id="label-section-size"></span></h3>
    <!-- Three readings of ONE relation, apparent width = f(real width, distance), kept in step.
         Only the apparent width is the recording's (BaseShape.angular); the real width is derived
         from it, and the distance is where the scene DRAWS the shape (see PhenomenonDepth), never a
         statement. Edit any one and one of the other two follows — the held one never moves, and
         with nothing held the real width is what a thing keeps: a distance edit changes how big it
         looks, and a width edit changes the other width at the distance it stands (the shape is
         resized on the canvas, which is what "try a size at a distance" always did). -->
    <label><span id="label-apparent-width"></span>
      <input id="apparentWidth" type="number" min="0" max="180" step="0.1"/>°
      <output id="apparent-size" class="apparent-size inline" for="apparentWidth"></output></label>
    <label><span id="label-real-width"></span>
      <rr0-input-quantity unit="m"><input id="realWidth" type="number" min="0" max="30000" step="0.1"/></rr0-input-quantity></label>
    <label><span id="label-object-distance"></span>
      <rr0-input-quantity unit="m" units="m km ft mi"><input id="objectDistance" type="number" min="0" max="30000" step="1"/></rr0-input-quantity></label>
    <!-- The shape's turn on the drawing (BaseShape.angle), as its handle sets it: clockwise on screen, in degrees. -->
    <label><span id="label-shape-rotation"></span>
      <input id="shapeRotation" type="number" min="-180" max="180" step="1"/> &deg;</label>
    <label><span id="label-size-lock"></span>
      <select id="sizeLock">
        <option id="option-lock-none" value="none"></option>
        <option id="option-lock-apparent" value="apparent"></option>
        <option id="option-lock-real" value="real"></option>
        <option id="option-lock-distance" value="distance"></option>
      </select></label>
    <!-- Shown only while a distance of the reader's own is in force — whichever field put it there:
         the distance itself, or the real width with the apparent width held. -->
    <button id="clear-distance-hypothesis" type="button"></button>
    <output id="real-size" class="apparent-size" for="realWidth"></output>
    <output id="depth-basis" class="apparent-size" for="objectDistance"></output>
    <!-- The depth of field, read backwards. The scene blurs the WORLD from its distance and leaves
         the observer's object alone, because that distance is the unknown; a blur the observer
         STATED runs the geometry the other way and bounds it. See DepthOfField's own doc comment,
         which says so before anything existed to say it with. -->
    <output id="blur-bound" class="apparent-size" for="blur"></output>
    </div>
    <div class="form-section">
    <h3 class="section-title"><span id="label-section-path"></span></h3>
    <div class="record-row">
      <button id="record" type="button" class="record-btn"></button>
      <label class="adv"><span id="label-sampling-rate"></span> <input id="samplingRate" type="number" min="1" max="1000" step="1"/> ms</label>
    </div>
    </div>
    </div>
  </div>
  <!-- What the phenomenon did, as events whose shapes the player works out (see EventsPanel): after the shapes, whose list it is not. -->
  <div class="form-section events-section" id="phenomenon-events-section" hidden>
  <h3 class="section-title"><span id="label-section-phenomenon-events" class="events-title"></span></h3>
  <div class="events-body"></div>
  </div>
  </section>
  <section class="subgroup-panel" id="shape-bodies" aria-labelledby="label-section-bodies" hidden>
    <h3 class="section-title" id="label-section-bodies"></h3>
    <div class="toolbar">
      <style>#body-editor { flex-basis: 100%; min-width: 0; } #body-editor .body-list, #body-editor .body-keys { flex-basis: 100%; min-width: 0; } #body-editor .body-editor, #body-editor .body-fields { display: flex; flex-wrap: wrap; gap: 8px; align-items: end; } #body-editor .body-fields { flex-basis: 100%; min-width: 0; } #body-editor .body-fields[hidden], #body-editor [hidden] { display: none !important; } #body-editor select { min-width: 0; width: 100%; } #body-editor .body-intro { flex-basis: 100%; margin: 0; } #body-editor .body-explains { flex-basis: 100%; min-width: 0; box-sizing: border-box; margin: 0; } #body-editor #body-explains { display: flex; flex-wrap: wrap; gap: .3em 1em; } #body-editor #body-explains label { white-space: normal; } #body-editor .body-track { margin: 0; } #body-editor details { flex-basis: 100%; min-width: 0; } #body-editor details[open] { display: flex; flex-wrap: wrap; gap: 8px; align-items: end; } #body-editor details > summary { flex-basis: 100%; } #body-editor input, #body-editor select { max-width: 100%; box-sizing: border-box; } #body-editor input[type="color"] { width: 3em; padding: 0; } #body-editor #body-id, #body-editor #body-outline-node { width: 10em; } #body-editor #body-title { field-sizing: content; min-width: 18em; max-width: 100%; } #body-editor label { min-width: 0; max-width: 100%; } #body-editor .body-parameters { flex-basis: 100%; min-width: 0; display: flex; flex-wrap: wrap; gap: 8px; align-items: end; } #body-editor .body-parameters[hidden] { display: none !important; } #body-editor .parameter-group { display: contents; border: 0; padding: 0; margin: 0; } #body-editor .parameter-set { display: flex; flex-wrap: wrap; gap: .3em 1em; } #body-editor .parameter-row { flex-basis: 100%; } #body-editor input.invalid { outline: 2px solid #c33; } #body-editor input[data-key="title"] { field-sizing: content; min-width: 18em; max-width: 100%; } #body-editor input[data-key="id"], #body-editor input[data-key="outlineNode"] { width: 10em; } #body-editor input.parameter-derived::placeholder { opacity: .65; }</style><div id="body-editor"></div>
    </div>
    <!-- What the bodies did, as events whose keyframes the player works out (see EventsPanel): the picked body's, after its fields. -->
    <div class="form-section events-section" id="bodies-events-section" hidden>
    <h3 class="section-title"><span id="label-section-bodies-events" class="events-title"></span></h3>
    <div class="events-body"></div>
    </div>
  </section>
</section>
</div>
<!-- The point the context menus open at, which they are anchored to (see PointMenu). -->
<div id="menu-point" class="menu-point" aria-hidden="true"></div>
<div id="context-menu" class="context-menu point-menu" hidden popover="manual" role="menu">
  <button id="context-group" type="button" role="menuitem"></button>
  <button id="context-ungroup" type="button" role="menuitem"></button>
  <button id="context-duplicate" type="button" role="menuitem"></button>
  <hr/>
  <button id="context-bring-to-front" type="button" role="menuitem"></button>
  <button id="context-send-to-back" type="button" role="menuitem"></button>
  <hr/>
  <button id="context-add-vertex" type="button" role="menuitem"></button>
  <button id="context-delete-vertex" type="button" role="menuitem"></button>
  <hr/>
  <button id="context-delete" type="button" role="menuitem" class="context-delete"></button>
</div>
<div id="decor-context-menu" class="context-menu point-menu" hidden popover="manual" role="menu">
  <button id="context-window-witness" type="button" role="menuitem" hidden></button>
  <div id="context-window-items" class="context-window-items"></div>
  <button id="context-view-account" type="button" role="menuitem"></button>
  <div class="submenu-trigger">
    <span id="label-context-masks" class="submenu-label" role="menuitem" aria-haspopup="true"></span>
    <div id="context-masks-submenu" class="submenu" role="menu"></div>
  </div>
</div>
`

export const css = `${FieldQualifier.CSS}${PointMenu.CSS}${UncertainConditionsForm.CSS}${InputFont.CSS}${ElementList.CSS}${Icons.CSS}${WindowClose.CSS}${SectionFolds.CSS}${SectionFolds.INDEX_CSS}${ColumnResize.CSS}${TimelineTracks.CSS}${CitedMarks.CSS}${EventsPanel.CSS}${SceneFieldOverlay.CSS}${WitnessErrorView.CSS}${CandidatesView.CSS}
:host {
  color-scheme: light dark;
  display: block;
  font-family: sans-serif;
}
.decor-list-part {
  display: contents;
}
/* The fields of the observer of this account keep the toolbar's flow inside the frame; another observer's are on a line of their own. */
#observer-principal {
  display: contents;
}
#observer-principal[hidden] {
  display: none;
}
#observer-decor-host {
  flex-basis: 100%;
  min-width: 0;
}
#observer-decor-host:empty {
  display: none;
}
/* Already in the frame of the observer picked: not a second one. */
#observer-decor-host > .element-list-body {
  border: 0;
  padding: 0;
  margin: 0;
}
/* What a list is, above it, where its tab holds more than the list (the moments of the Time tab). */
.element-list-title {
  flex-basis: 100%;
  font-weight: 600;
  margin-top: .3em;
}
/* What the scenery taken from a survey says of itself: quiet, on a line of its own below the decor. */
.decor-scenery {
  flex-basis: 100%;
}
.decor-scenery {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5em;
}
/* As wide as the zone it names: America/Denver is not America/Denv. */
#timeZone { flex: 0 1 auto; field-sizing: content; min-width: 0; max-width: 100%; }
#utcOffsetHours { flex: 1 1 4em; min-width: 4em; }
/* A warning, as every message is drawn (see MessageStyle at the end). */
.scenery-warning {
  flex-basis: 100%;
}
.scenery-warning[hidden] {
  display: none;
}

#weather-precipitation .toolbar > [hidden], #shape-shapes .toolbar > [hidden] { display: none !important; }
.toolbar {
  display: flex;
  align-items: center;
  gap: 0.5em;
  margin-bottom: 0.5em;
  flex-wrap: wrap;
}
/* A field as wide as what it holds, from its own min/max/step — see NumberFields, which sets each
   one's width. What stands here is only what a field with no bounds of its own falls back to, and
   the colour swatches, which hold no text at all. */
/* The instrument and what is set on it, as one box: the picker names the device, and the filter, focal length,
   aperture, exposure, focus, roll and sway are that device's. */
.instrument-group [hidden] { display: none !important; }
.toolbar input[type="number"] {
  width: 7em;
}
.toolbar input[type="color"] {
  width: 3em;
  padding: 0;
}
.presets {
  display: flex;
  gap: 0.25em;
}
button.preset {
  cursor: pointer;
}
button.preset[aria-pressed="true"] {
  outline: 2px solid #39f;
  font-weight: bold;
}
/* Every number field short enough that the browser's own ~14em default was mostly empty space —
   a sampling rate of 100 in a field wide enough for a paragraph. Six em holds a longitude to six
   decimals, which is the widest thing in the list. Deliberately NOT here: #durationSeconds and
   #utcOffsetHours, whose placeholders are sentences ("observation length", "from longitude") that
   6em would cut off, and #objectSize/#objectDistance for the same reason. */
#lat, #lng, #heading, #pitch, #roll, #elevation, #focalLength, #fNumber, #focusDistance, #samplingRate, #cloudBase, #windDirection, #windSpeed, #puddleEvaporation, #snowAccumulation, #snowMelt, #hailAccumulation, #hailMelt, #decorEast, #decorNorth, #decorHeading, #decorAltitude, #decorWidth, #decorLength, #decorHeight, #decorFloors, #decorOccupiedFloor, #decorWindowFront, #decorWindowBehind, #decorWindowLeft, #decorWindowRight, #decorWindowFrontLeft, #decorWindowFrontRight, #decorWindowBehindLeft, #decorWindowBehindRight {
  width: 6em;
}
.time-qualifier {
  font-size: 0.9em;
}
/* Stated, not left to the UA sheet: this component has been bitten three times by a class that
   sets its own display outranking the [hidden] attribute, and these two swap on every mode
   change. */
.time-qualifier[hidden], input[hidden] {
  display: none;
}
#obs-time, #obs-end-time {
  width: 12em;
}
/* What happens at a moment: the rest of its row, from 22em, a sentence being longer than any fixed width. */
#milestone-item label:has(> #milestoneNote) {
  flex: 1 1 auto;
  display: flex;
  align-items: center;
  gap: 0.3em;
}
#milestoneNote {
  flex: 1 1 22em;
  min-width: 22em;
}
/* As wide as the name they hold, from 10em: "Cirrus SR20 F-HOBS on final (night circuits)" is not "Cirrus SR20 F-HOBS or". */
#observerId, #observerTitle, #observerLastName, #observerFirstNames, #sightingId, #tags, #shapeTitle, #decorTitle {
  field-sizing: content;
  min-width: 10em;
  max-width: 100%;
}
/* The whole disclosure sits on its own line: five stacked rows inside a row of inline labels
   would otherwise be laid out beside the field before it. */
/* Shared by Duration (no sane default — real playback pacing needs some notion of the
   observation's length, so an empty value is flagged rather than just left blank) and the two
   EDTF date fields (rejected text that doesn't parse as EDTF — see SightingEditorElement.
   applyEdtfTimeInput). Cleared automatically once the field holds a valid/derivable value.
   Light-mode colors by default (this widget has no fixed background of its own — every other
   input just inherits the host page's own light/dark styling — so a hardcoded dark fill here
   read as a stray dark box on a light host page); the dark-mode pair below is what was actually
   tuned for legibility earlier (white text on dark red), unchanged, just now gated correctly
   instead of always-on. Mirrors rr0.org's own site-wide theming convention — a light-mode
   default overridden inside a prefers-color-scheme:dark media query, not a manual toggle (see
   e.g. rr0.org's own link.css/rr0.css). */
:host {
  /* The colours of the File group's editor: a key, a string, and a number or a word. Said here and
     not in the editor, so that dark mode redefines three values rather than a theme. */
  --file-key: #1a5fb4;
  --file-string: #26662f;
  --file-literal: #a5321f;
  /* The one alert colour, said once. input.invalid's border was the only thing wearing it, and the
     two "something is missing" marks below now wear it too — so a reader learns one colour rather
     than three, and changing it changes all of them. */
  --rr0-alert: #c33;
}
input.invalid {
  border-color: var(--rr0-alert);
  background: #fde8e8;
  color: #611;
}
@media (prefers-color-scheme: dark) {
  :host {
    --file-key: #8cb8ff;
    --file-string: #8fd39a;
    --file-literal: #ffa08a;
  }
  input.invalid {
    background: #3a1414;
    color: #fff;
  }
}
/* Reads back what the Real size / Distance pair actually produces on screen — an apparent size in
   degrees, and in full Moons, the only unit of apparent size most accounts come with. Purely
   informative (an output, never an input), so it stays visually quieter than the fields it
   comments on. */
/* Never a backtick in here: this whole stylesheet is a template literal, and one would end it.
   nowrap was a fair rule while these outputs were short — "i.e. 2.2 deg, 4.2x the Moon" wants to
   stay on one line. Two of them are not short: the real-width estimate is a whole sentence and the
   blur bound another, and on a phone they ran straight out of the element's own box. They wrap;
   the short ones still have nothing to wrap. min-width:0 is what lets them, since a flex item
   otherwise refuses to shrink below its own content. */
.apparent-size {
  min-width: 0;
  max-width: 100%;
  overflow-wrap: break-word;
  /* A line of its own, always. These change on every pointer move of a resize ("i.e. 8 deg" becomes
     "i.e. 9 deg", the real-width sentence grows a word), and as ordinary flex items their new length
     re-wrapped the whole toolbar around them: every control below jumped, twice a frame, for as
     long as the drag lasted. Given the full line outright, a readout can only ever change its own
     text. Tabular figures keep even that from moving. */
  flex-basis: 100%;
  min-height: 1.3em;
  font-variant-numeric: tabular-nums;
}
#apparent-size {
  white-space: nowrap;
}
/* A readout inside a label, after its field, is not a flex item and takes no line of its own. */
.apparent-size.inline {
  display: inline;
  flex-basis: auto;
  min-height: 0;
  margin-left: 0.4em;
}

/* Record and the sampling rate it records at are one control, not two: grouping them makes them a
   single flex item of the wrapping toolbar, so they stay on the same line together wherever that
   line happens to break, instead of the button drifting up next to whatever field precedes it.
   flex-basis: 100% then gives them that line outright, always — the pair is wider than whatever
   the appearance fields leave at the end of theirs, so it was going to wrap anyway; taking the
   whole line makes that a deliberate row rather than a break that moves with the window width. */
.scene-controls {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 0.3em;
  margin: 0.3em 0;
}
.scene-controls [hidden] {
  display: none;
}
.scene-controls button {
  width: 1.8em;
  height: 1.8em;
  padding: 0;
  font-size: 1em;
  line-height: 1;
}
/* Lit while on, as every switch is: filled, not ringed. */
.scene-controls button[aria-pressed="true"],
.scene-controls button[aria-pressed="true"]:hover {
  background: light-dark(#dbe6f7, #274066);
  border-color: light-dark(#9bb6e0, #4f7bc4);
}
/* Lit, it stays lit under the pointer: its glyph changes instead. */
.scene-controls button[aria-pressed="true"]:is(:hover, :focus-visible) { color: light-dark(#1a5fb4, #8cb8ff); }
.scene-controls input[type="range"] {
  width: 5.5em;
  margin: 0;
}
.record-row {
  display: flex;
  align-items: center;
  gap: 0.5em;
  flex-basis: 100%;
}
/* Same "one control, its own line" treatment as .record-row above, and for a stronger reason: this
   row states whether everything below it in the group is the observer's word or a looked-up record,
   so it has to read as a heading for them rather than as one more field wrapped in among them. */
/* "Position" on a line of its own, as a field's name, above the names of its numbers (see PositionInputElement). */
.observer-position > #label-position { display: block; margin-bottom: 6px; font: 600 13px/1.3 var(--sans); color: var(--ink-dim); }
/* The names of a position's numbers (Latitude, East…) as every field's name of a form section. */
.form-section rr0-input-position .position-axis > .basis-label > :first-child { font: 600 13px/1.3 var(--sans); color: var(--ink-dim); }
.weather-source-row {
  display: flex;
  align-items: center;
  gap: 0.5em;
  flex-basis: 100%;
  flex-wrap: wrap;
}
/* A picker sitting inside a sentence ("2 places found according to [Nominatim]") rather than in a
   settings drawer: who answered is part of the answer, and a credit nobody can act on is just fine
   print. Sized down to the surrounding status text so it reads as part of it. */
.inline-source {
  display: inline-flex;
  align-items: baseline;
  gap: 0.35em;
}
.inline-source select {
  font: inherit;
  max-width: 14em;
}
/* The [hidden] attribute's own display:none (from the UA stylesheet) loses to the plain
   .inline-source rule above — a class selector outweighs an attribute selector at equal
   specificity-position — so an inline picker stayed on screen no matter what toggled it: third
   occurrence of this exact trap, after .icon-btn[hidden] and .context-menu[hidden] (see their own
   comments). Caught by looking at the rendered toolbar, not by the code: a weather picker still
   crediting ERA5 while nothing had been asked of it. Any new class that sets its own display and
   is toggled via [hidden] needs this line too. */
.inline-source[hidden] {
  display: none;
}
/* Relief and imagery have no sentence to sit in, so they get their own row under the coordinates
   they describe the ground of. */
.terrain-source-rows {
  display: flex;
  align-items: center;
  gap: 1em;
  flex-basis: 100%;
  flex-wrap: wrap;
  font-size: 0.85em;
  opacity: 0.8;
}
.terrain-source-rows label {
  display: inline-flex;
  align-items: center;
  gap: 0.35em;
}
.source-credit {
  color: inherit;
  text-decoration: underline dotted;
}
.aircraft-own {
  flex-basis: 100%;
  margin: 0;
}
#aircraft-flights, .aircraft-source {
  flex-basis: 100%;
  min-width: 0;
}
.aircraft-flights-scroll {
  max-height: 16em;
  overflow-y: auto;
}
.aircraft-flights-table {
  width: 100%;
  border-collapse: collapse;
  font-variant-numeric: tabular-nums;
}
.aircraft-flights-table th {
  position: sticky;
  top: 0;
  text-align: left;
  font-weight: 500;
  background: var(--ground-raised);
}
.aircraft-flights-table th, .aircraft-flights-table td {
  padding: 0.2em 0.6em 0.2em 0;
  white-space: nowrap;
}
.aircraft-flights-table td:first-child {
  white-space: normal;
}
.aircraft-flights-table tbody tr {
  cursor: pointer;
  border-top: 1px solid var(--line);
}
.aircraft-flights-table tbody tr:hover {
  background: var(--ground-sunken);
}
.aircraft-flights-table tbody tr[aria-disabled="true"] {
  cursor: default;
}
/* An aircraft the recording declares in its decor, among the candidates of a record. */
.aircraft-flights-table .flight-basis {
  font-size: 0.85em;
  padding: 0 0.4em;
  border: 1px solid var(--line);
  border-radius: 0.6em;
  color: var(--ink-dim);
}
.aircraft-flights-table tbody tr.absent {
  opacity: 0.55;
}
.aircraft-flights-table tbody tr[aria-selected="true"] {
  box-shadow: inset 2px 0 0 var(--ink);
}
/* The key of a source that needs one, and what that source says back: each on its own line under the picker. */
.source-key {
  display: flex;
  align-items: center;
  gap: 0.35em;
  margin-top: 0.4em;
}
.source-status {
  display: block;
  margin-top: 0.4em;
}
.source-key[hidden],
.source-status:empty {
  display: none;
}
/* The surveys hidden under the mesh of the place: a box each, under its picker. */
.place-mesh-hides {
  border: 0;
  margin: 0.4em 0 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 0.2em 0.8em;
}
.place-mesh-hides legend {
  padding: 0;
  margin-bottom: 0.2em;
}
.place-mesh-hides[hidden] {
  display: none;
}
/* Where a source read from the recording's file is: a link to its item of the Files group, as the credit of a source asked live is. */
/* The survey's radius means nothing while no survey is asked: the labels of the toolbar are flex, which [hidden] alone does not undo. */
#scenery-radius-row[hidden] {
  display: none;
}
.source-file-link {
  font: inherit;
  color: inherit;
  background: none;
  border: 0;
  padding: 0;
  cursor: pointer;
  text-decoration: underline dotted;
}
.source-file-link:disabled {
  cursor: inherit;
  text-decoration: none;
}
/* Same "one control, its own line" treatment as .record-row/.weather-source-row — the name and
   what searching it resolved to belong together, above the coordinates they produce. */
.place-search-row {
  display: flex;
  align-items: center;
  gap: 0.5em;
  flex-basis: 100%;
  flex-wrap: wrap;
}
/* Wide enough for a real place name with its region and country, which is what gets stored (see
   PlaceMatch.name) — a name short enough to fit a default input is exactly the ambiguous kind. */
.uncertain-part { grid-column: 1 / -1; }
.uncertain-part[hidden] { display: none; }
/* Said as the date's precise/imprecise is (see DateInputElement's .edtf-mode): a word with a link's underline, nothing of a button. */
.place-uncertain { min-height: 0; padding: 0; border: 0; background: none; color: inherit; font: inherit; text-decoration: underline dotted; text-underline-offset: 3px; cursor: pointer; }
.place-uncertain[hidden] { display: none; }
.place-name {
  width: 24em;
}
/* How many places matched, and the credit the data requires — quieter than the field it explains,
   same role and styling as .weather-source/.apparent-size. */
/* What was around the observer (see AroundPanel): its counts on one wrapped line. */
.around-counted { display: flex; flex-wrap: wrap; align-items: center; gap: 0.25em 1em; }
.crops-body label { display: inline-flex; align-items: center; gap: 0.5em; }
.around-heading { font-size: inherit; font-weight: 600; margin: 0.6em 0 0.2em; flex-basis: 100%; }
.place-status,
.ground-elevation {
  min-width: 0;
  max-width: 100%;
  overflow-wrap: break-word;
}
.ground-elevation:empty { display: none; }
/* Says which record the locked fields came from, and when for — quieter than the fields it
   explains, same role and styling as .apparent-size. The link goes to the exact request that
   produced them, so the claim stays checkable rather than just asserted. */
/* Each said whole, as the information it is (see MessageStyle), on as many lines as it takes. */
.weather-source {
  display: block;
  min-width: 0;
  flex: 1 1 100%;
}
.weather-source[hidden] {
  display: none;
}
.sky-sources-row { flex-basis: 100%; display: flex; flex-wrap: wrap; align-items: center; gap: .5em; }
.sky-sources-row > .sky-buttons { margin-left: auto; display: flex; flex-wrap: wrap; gap: .5em; }
/* (i): a small round letter, its bubble shown on hover (see attachSkySourcesInfo). */
.sky-sources-row > .info-button { box-sizing: border-box; width: 1.35em; height: 1.35em; min-width: 0; min-height: 0; padding: 0; border: 1px solid currentColor;
  border-radius: 50%; background: none; color: var(--ink-dim, inherit); font: italic 600 .75em/1 var(--serif, serif); cursor: help; opacity: .75; }
.sky-sources-row > .info-button[hidden] { display: none; }
.sky-sources-row > .info-button:is(:hover, :focus-visible) { opacity: 1; }
#sky-sources-info-pop .weather-source-row { display: block; }
/* White on the bubble: more specific than the muted colour of the messages it was (MessageStyle). */
#sky-sources-info-pop #weather-source, #sky-sources-info-pop #weather-source * { color: inherit; font-size: inherit; }
/* The two bubbles of the line: why the box is unavailable, and which record answered. */
#sky-sources-why, #sky-sources-info-pop { max-width: 26em; padding: .35em .6em; border-radius: 4px; background: rgba(0, 0, 0, .88); color: #fff;
  font: 400 .8rem/1.35 var(--sans, sans-serif); }
${HelpPopover.css("#sky-sources-info-pop")}
#sky-sources-why .source-file-link { color: inherit; text-decoration: underline; min-height: 0; min-width: 0; line-height: inherit; vertical-align: baseline; }
${HelpPopover.css("#sky-sources-why")}
/* Every link this widget draws — the geocoder's attribution, the weather record's, the account
   reader's. Takes the host page's own text color rather than its link color: this widget has no
   background of its own (see input.invalid's comment on the same constraint), and a host's link
   blue against a host's dark page was unreadable — the surrounding label color is legible wherever
   this is embedded, by construction. The underline is what still reads as a link. */
.place-status a,
.weather-source a,
/* Locked because they were looked up, not because they're unavailable — so they stay exactly as
   legible as the fields around them, and only the affordance goes away. The UA's own disabled
   styling (grey text over a translucent grey fill, which on a dark host page turns into grey on
   near-black) is meant to say "unavailable"; forcing the system Field/FieldText pair back says
   "read-only" instead. -webkit-text-fill-color is needed alongside the color property: on Blink/WebKit it is
   what actually paints a disabled control's text. Scoped by .weather-field rather than by the
   group, since Circumstances also holds Light intensity, a view preference that is never locked. */
.weather-field:disabled {
  opacity: 1;
  cursor: not-allowed;
}
input.weather-field[type="number"]:disabled,
select.weather-field:disabled {
  background-color: Field;
  color: FieldText;
  -webkit-text-fill-color: FieldText;
}
/* Wraps rather than scrolls sideways. A horizontally scrolling strip would keep the row to one
   line on a phone, but at the cost of putting half the groups off-screen with nothing to say they
   are there — the whole complaint being answered here is exactly that kind of invisibility. Two
   wrapped lines of 8 handles at 375px is still a twentieth of what the stacked groups cost. */
/* Real tabs: a strip sharing one baseline, the open tab raised and joined to the panel below it (same
   surface, no line between them), the others recessed and lighter. Mixed from CanvasText and Canvas,
   which this widget's own color-scheme (light dark) makes follow the host page's scheme: a tab that
   merges with its panel needs a SOLID surface, and a fixed colour read wrong on one of the two schemes. */
.group-tabs {
  --tab-line: color-mix(in srgb, CanvasText 35%, transparent);
  --tab-surface: color-mix(in srgb, CanvasText 5%, Canvas);
  --tab-recessed: color-mix(in srgb, CanvasText 11%, Canvas);
  --tab-accent: #4a9eff;
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  /* No space between tabs, either way: they touch, sharing their borders (see .group-tab's margins). */
  gap: 0;
  margin: 0;
  padding: 0;
  border-bottom: 1px solid var(--tab-line);
}
/* Undo and redo have a place of their own at the right end of the strip, reserved for them: the tabs wrap
   before it, never into it. As one more item of the wrapping row they dropped onto a line of their own when
   the tabs filled the width, and left a gap between the tabs and the panel. */
#group-tabs {
  position: relative;
  /* One button wide: the two are stacked, so the reserve is a column and not a row. */
  padding-inline-end: 2.4em;
  /* ...and as tall as the stack (two squares and the margin between them), so that a strip of a single
     row does not let it climb out of the strip. The tabs stay on the baseline. */
  min-height: 3.7em;
}
.history {
  position: absolute;
  inset-inline-end: 0.2em;
  top: 0.2em;
  display: inline-flex;
  flex-direction: column;
  gap: 0.3em;
}
/* A little wider than tall (the squares read as taller than wide on the author's screen), whatever a host page says of
   its buttons (a minimum height, a padding): one size on every side. */
.history .icon-btn {
  box-sizing: border-box;
  flex: none;
  width: 1.8em;
  height: 1.55em;
  min-width: 1.8em;
  min-height: 1.55em;
  max-width: 1.8em;
  max-height: 1.55em;
  padding: 0;
}
.history .icon-btn:disabled {
  opacity: 0.35;
  cursor: default;
}
.group-tab, .subgroup-tab {
  -webkit-user-select: none;
  user-select: none;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
  color: color-mix(in srgb, CanvasText 70%, transparent);
  background: var(--tab-recessed);
  border: 1px solid var(--tab-line);
  border-radius: 8px 8px 0 0;
  padding: 0.4em 0.6em;
  /* Overlapping its neighbours by one border, and the strip's baseline by one, so that nothing separates
     two tabs, on a line or from one line to the next. */
  margin: 0 0 -1px -1px;
  position: relative;
}
.group-tab:hover, .subgroup-tab:hover {
  color: CanvasText;
  background: color-mix(in srgb, CanvasText 16%, Canvas);
}
/* The open tab is raised, joined to its panel (the panel has no top border, and this overlaps the baseline
   with the panel's own surface) and marked by an accent along its top. */
.group-tab[aria-expanded="true"], .subgroup-tab[aria-expanded="true"] {
  color: CanvasText;
  background: var(--tab-surface);
  border-bottom-color: var(--tab-surface);
  box-shadow: inset 0 2px 0 var(--tab-accent);
  z-index: 1;
}
.group-tab:focus-visible, .subgroup-tab:focus-visible {
  outline: 2px solid #4af;
  outline-offset: -2px;
}
.group-panel, .subgroup-panel {
  border: 1px solid var(--tab-line, color-mix(in srgb, CanvasText 35%, transparent));
  border-top: 0;
  border-radius: 0 0 4px 4px;
  background: color-mix(in srgb, CanvasText 5%, Canvas);
  /* The text goes with the surface it stands on: both from this widget's own color scheme. Left to inherit the
     host page's colour, labels came out pale on a light panel (and dark on a dark one) whenever the host's text
     and the system's scheme disagreed. */
  color: CanvasText;
  padding: 0.5em 0.75em;
  margin: 0 0 0.5em;
}
/* Stated rather than left to the UA sheet's own hidden rule. That rule works only for as long as
   .group-panel itself never sets a display — the day it becomes a grid or a flex container, that
   declaration outranks the UA one and every panel is permanently open, with the attribute set and
   nothing happening. This component has already been bitten by exactly that once (.icon-btn), so
   the guard is written down. */
/* The gear of a group whose data comes from somewhere (see the group-settings buttons): at its top right, the group's fields kept clear of it. */
.group-panel { position: relative; }
.group-panel > .group-settings {
  position: absolute; top: 4px; right: 4px; z-index: 1;
  display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; padding: 0;
  border: 1px solid transparent; border-radius: 4px; background: none; color: inherit; opacity: .7; cursor: pointer;
}
.group-panel > .group-settings:hover, .group-panel > .group-settings:focus-visible { opacity: 1; border-color: color-mix(in srgb, CanvasText 35%, transparent); }
.group-panel:has(> .group-settings) > .toolbar { padding-right: 32px; }
.group-settings-panel {
  padding: .6em .8em; border: 1px solid color-mix(in srgb, CanvasText 30%, transparent); border-radius: 4px;
  background: Canvas; color: CanvasText; box-shadow: 0 2px 8px rgba(0, 0, 0, .25); max-width: min(32em, 92vw);
}
.group-settings-panel:popover-open { display: flex; flex-direction: column; gap: .5em; }
@supports (position-area: bottom span-left) {
  .group-settings-panel:popover-open { inset: auto; position-area: bottom span-left; margin: .2em 0 0 0; position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline; }
}
.group-settings-title { font-weight: 600; font-size: .9em; }
/* In the middle of the page, wherever the author is: the place that brought the scenery is set in more than one group. */
.keep-offer:popover-open { inset: 0; margin: auto; position-area: none; width: max-content; height: max-content; }
.keep-offer-hint { font-size: .85em; opacity: .85; }
.keep-offer-groups { display: flex; flex-direction: column; gap: .2em; }
.keep-offer-buttons { display: flex; gap: .5em; justify-content: flex-end; }
.group-settings-panel .terrain-source-rows { flex-direction: column; align-items: flex-start; }
.group-panel[hidden], .subgroup-panel[hidden] {
  display: none;
}
.group-panel > .toolbar, .subgroup-panel > .toolbar {
  margin-bottom: 0;
}
/* The rule above flattens every panel toolbar's own spacing, which is right when there is one of
   them and wrong the moment a panel has two: the Observation panel's account row would sit welded
   to the fields above it. */
.group-panel > .toolbar + .toolbar {
  margin-top: 0.5em;
}
/* A paragraph, not a field: it takes the whole line and its label sits above it rather than
   beside it, which is the only way a four-row textarea reads as one thing with its own name. */
.toolbar > label.wide {
  flex: 1 1 100%;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 0.25em;
}
.toolbar > label.checkbox {
  gap: 0.35em;
}
/* A strip of handles inside a panel, the weather's parts: as far from the toolbar above it as the toolbar's rows are from each other. */
.group-panel > .group-tabs {
  margin-top: 14px;
}
#description,
#narrative-note {
  resize: vertical;
}
/* A page given and not read, said beside a draft that ran without it: its own line, in the colour of what went wrong. */
#narrative-status .unread {
  display: block;
  color: var(--rr0-alert);
}
/* The documents picked, one per line, each with the means of taking it back. */
.narrative-attachment-list {
  flex: 1 1 100%;
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-wrap: wrap;
  gap: 0.4em 0.6em;
}
.narrative-attachment-list[hidden] {
  display: none;
}
/* Each document a closed chip, drawn as .param-chip is (its border from the host's own ink), its
   file name cut rather than the row. */
.narrative-attachment-list li {
  display: inline-flex;
  align-items: center;
  gap: 0.5em;
  max-width: 100%;
  font-size: 0.85em;
  border: 1px solid color-mix(in srgb, currentColor 40%, transparent);
  border-radius: 999px;
  padding: 0.3em 0.4em 0.3em 0.85em;
}
/* What it is, before its name: a page (read by the assistant itself) dashed, and a globe; a file solid, and a sheet. */
.narrative-attachment-list li.page {
  border-style: dashed;
}
.narrative-attachment-list .kind {
  flex: none;
  display: inline-flex;
  margin-left: -0.35em;
  opacity: 0.75;
}
.narrative-attachment-list .kind svg {
  width: 1.1em;
  height: 1.1em;
}
/* The address field takes the room the row has and no more: grown to a long address, it pushed Load out of the panel. */
.narrative-attach {
  min-width: 0;
  max-width: 100%;
}
.narrative-attach > rr0-input-file {
  flex: 1 1 0;
  min-width: 0;
}
.narrative-attach rr0-input-file input[type="url"] {
  field-sizing: fixed;
  flex: 1 1 auto;
  width: auto;
  min-width: 0;
  max-width: none;
}
.narrative-attachment-list .name {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
/* Its removal a badge inside it, round like .tab-badge: quiet until pointed at, then the alert
   colour of what it does. */
.narrative-attachment-list .remove {
  flex: none;
  display: inline-grid;
  place-items: center;
  width: 1.3em;
  height: 1.3em;
  /* Not the touch target every other button of this sheet gets: a badge is inside its chip. */
  min-width: 0;
  min-height: 0;
  padding: 0;
  border: none;
  border-radius: 999px;
  font: inherit;
  font-size: 0.85em;
  font-weight: 700;
  line-height: 1;
  cursor: pointer;
  color: inherit;
  background: color-mix(in srgb, currentColor 18%, transparent);
}
.narrative-attachment-list .remove:hover,
.narrative-attachment-list .remove:focus-visible {
  background: var(--rr0-alert);
  color: #fff;
}
/* A provider's own settings sit in the row like any other field; a key is long, a workspace id
   shorter, a model a list. */
.narrative-settings {
  display: contents;
}
/* Each beside its name, as every field of the row: a field that is too long for what is left moves to the next line whole. */
.narrative-settings > label {
  display: inline-flex;
  align-items: center;
  gap: 0.3em;
  max-width: 100%;
  white-space: nowrap;
}
#narrative-key {
  width: 16em;
}
/* As wide as what it says: its value as it is typed, and its placeholder while empty (a minimum set where it is built). */
#narrative-workspace {
  field-sizing: content;
  max-width: 100%;
}
/* A failure has to be visible without opening a console. The status line carries three quite
   different things — working, written, refused — and only the last is a problem, so only the last
   is coloured. Same palette as an invalid field, and the same reason it is stated rather than left
   to a system colour: this widget has no background of its own. */
/* (Drawn as an error by MessageStyle, at the end of this sheet.) */
/* What the draft claims, and what the account never said. A table would be the obvious shape and
   the wrong one: the quotes are sentences of wildly differing length, and a column sized for the
   longest of them wastes the width every other row needed. */
.narrative-report {
  display: flex;
  flex-direction: column;
  gap: 0.35em;
  margin-top: 0.5em;
  max-height: 14em;
  overflow-y: auto;
  font-size: 0.9em;
}
/* Stated, and not left to the UA sheet: this element sets its own display, which outranks the
   built-in hidden rule and would leave an empty box standing open before the first draft. */
.narrative-report[hidden] {
  display: none;
}
.narrative-report .claim {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35em;
  align-items: baseline;
}
/* Dimmed from whatever the host page's own text colour is, never a fixed one: this widget has no
   background of its own and sits on light and dark pages alike (see the note above the palette). */
.narrative-report .claim code {
  color: color-mix(in srgb, currentColor 72%, transparent);
  font-size: 0.95em;
}
.narrative-report .claim q,
.narrative-report .claim span {
  color: color-mix(in srgb, currentColor 85%, transparent);
}
/* A guess reads as a guess without having to find its heading again: this group is what an author
   has to go and check, and it is the one thing in the report that is not evidence. */
.narrative-report .claim.assumed code {
  color: color-mix(in srgb, currentColor 90%, transparent);
  font-weight: 600;
}
.narrative-report .claim.assumed span {
  font-style: italic;
}
/* A field, or a tab, that would answer a question nothing in the recording does.
   Deliberately not input.invalid's red: a gap is not a mistake. Nobody typed anything wrong here —
   the observer said nothing, and the mark is an invitation rather than a complaint. A dashed
   underline in the host's own text colour says "something is missing here" without claiming
   anything is broken. */
/* Something is missing here. Two marks, one vocabulary: the SOLID one is a value the reconstruction
   cannot be computed without, the dashed one a question the account simply never answered. Both in
   the alert colour, because both are the same kind of statement about the record; neither touches
   the text's own colour or the field's background, because neither is a mistake — nobody typed
   anything wrong, and input.invalid's red box is reserved for when they did.

   Only the DURATION is solid. Nothing else in this format has to be there: a recording with no date
   still says what was seen, and a reader who fills it in later gains coverage rather than repairs a
   fault. But playback has no pacing without a length, so an empty duration is the one blank that
   stops the reconstruction being one.

   An OUTLINE and not a text-decoration, which is what the first attempt used and why nothing showed:
   an underline underlines TEXT, and a field that is missing a value is by definition empty, so there
   was nothing for it to draw under. An outline sits outside the border box and shifts no layout. */
.wanted {
  outline: 1px dashed var(--rr0-alert);
  outline-offset: 1px;
}
.missing-required {
  outline: 2px solid var(--rr0-alert);
  outline-offset: 1px;
}
/* How many of a panel's questions it still has no answer for, on its own tab — the only thing a
   reader sees while that panel is closed. A number rather than a mark, because "three" and "one"
   send somebody to different panels first and a mark says neither.

   Full strength when one of them is the required blank, faded when they are only what stands
   between this recording and complete coverage. Opacity rather than a second colour: the two are
   the same kind of statement at two strengths, and a reader should not have to learn a palette. */
.tab-badge {
  display: inline-block;
  margin-left: 0.45em;
  padding: 0 0.4em;
  border-radius: 999px;
  background: var(--rr0-alert);
  color: #fff;
  font-size: 0.8em;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  vertical-align: 0.05em;
}
.tab-badge.optional {
  opacity: 0.45;
}
.tab-badge[hidden] {
  display: none;
}
/* An assessment about the recording as a whole has nowhere to send a click, so it does not offer
   the pointer every other chip does. One that names a group it is about keeps it, and leads there
   (see Assessor.about, and onParamSummaryClick, which ignores a panel of -1). */
.param-nest[data-group="assessment"] .param-chip[data-panel="-1"] {
  cursor: default;
}
.narrative-report .gaps {
  margin: 0.35em 0 0;
  padding-left: 1.2em;
}
.narrative-report h4 {
  margin: 0.25em 0 0;
  font-size: 1em;
  font-weight: 600;
}
/* flex-basis:100% on a flex-wrap:wrap container's own child forces it onto a fresh line — nothing
   else fits beside a 100%-wide item — which is what puts the Add controls below whatever decor
   properties are currently showing (see SightingEditorElement.syncDecorVisibility), rather than just
   trailing after them on whatever horizontal space happens to be left. */
/* The properties a kind publishes (see DecorParameterSets, ParameterForm): groups side by side, their fields
   wrapping inside, with room between a unit and the next field. */
#decor-history { flex-basis: 100%; min-width: 0; }
#decor-removed { flex-basis: 100%; min-width: 0; }
#decor-removed select { max-width: 100%; }
#decor-history summary { cursor: pointer; overflow-wrap: anywhere; }
#decor-history p { font-size: .9em; max-width: 65ch; }
#decor-history label { display: grid; gap: .25em; min-width: 0; }
#decor-history label:nth-child(2) { flex: 1 1 15em; }
#decor-history input { min-width: 0; width: 100%; box-sizing: border-box; }
#decor-history .decor-parameters { align-items: end; }
.decor-parameters {
  flex-basis: 100%;
  min-width: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: flex-start;
}
.decor-parameters[hidden], .decor-parameters .parameter-group[hidden] { display: none; }
.decor-parameters .parameter-group {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 14px;
  align-items: center;
  min-width: 0;
  box-sizing: border-box;
  margin: 0;
}
.decor-parameters input.parameter-derived::placeholder { opacity: 0.65; }
.decor-parameters .parameter-note { margin: 0; opacity: .75; font-size: .9em; }
.decor-add-row {
  display: flex;
  flex-basis: 100%;
  align-items: center;
  justify-content: flex-end;
  gap: 0.5em;
}
.account-view { display: inline-flex; align-items: center; gap: .4em; flex: 1 1 auto; }
.account-view[hidden], #back-to-account[hidden], #reconstruction-row[hidden] { display: none; }
.render-line { display: flex; flex-wrap: wrap; align-items: center; gap: .25em .75em; }
.render-line > .scene-controls { margin: 0 0 0 auto; flex: 0 0 auto; }
/* A reading is titled with a sentence: the picker is as wide as the row lets it be and cuts the rest. */
#import-url {
  flex: 1 1 16em;
}
.file-note {
  margin: 0.5em 0;
}
.snapshot-data {
  margin-bottom: 0.5em;
  /* Its content starts at the top of the frame, as every list's does: a paragraph's own margins made the first line taller, and the
     toolbar on it was centred lower in the annexes than in the recording. */
  align-items: flex-start;
}
.snapshot-data > p {
  margin: 0;
}
.annex-storage {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.3em 1em;
}
.snapshot-note {
  margin: 0.3em 0 0;
}
#observer-identity-hint {
  flex-basis: 100%;
  margin: 0;
}
.file-ask {
  max-width: min(34em, calc(100vw - 2em));
  padding: 1em 1.2em;
  border: 1px solid color-mix(in srgb, CanvasText 35%, transparent);
  border-radius: 8px;
  background: Canvas;
  color: CanvasText;
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.35);
}
.file-ask::backdrop {
  background: rgba(0, 0, 0, 0.45);
}
.file-ask p {
  margin: 0 0 1em;
  line-height: 1.4;
}
.file-ask ul {
  margin: 0 0 1em;
  padding-left: 1.2em;
}
.file-ask-buttons {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 0.5em;
}
.param-summary {
  display: flex;
  flex-wrap: wrap;
  /* Each chip at its own height, centred on the line: stretched to the height of a boxed group
     beside it (see .param-nest), a chip kept its text at the top of a taller pill. */
  align-items: center;
  gap: 0.3em;
  margin-top: 0.5em;
}
.param-summary:empty {
  display: none;
}
/* A chip holding chips: everything said about ONE sub-element — the observer, a decor object —
   boxed under its name, so a Heading inside a box saying Environment needs no prefix to say which
   heading it is. Drawn as a frame rather than as a filled pill: the members already carry an
   outline each, and a second solid shape around them would read as a button they sit on. */
.param-nest {
  transition: border-color 0.12s, background-color 0.12s;
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.3em;
  border: 1px solid color-mix(in srgb, currentColor 22%, transparent);
  border-radius: 12px;
  padding: 0.25em 0.5em;
  max-width: 100%;
  /* A flex item is never narrower than its content unless it says so: a nest holding a chip that
     stays on one line (a long place name) was as wide as that line, past the edge of a phone. */
  min-width: 0;
}
/* Hovering anywhere in the box, its name or a member's gap included, lights the whole frame and
   its name, so the group reads as one thing before one of its chips is picked. */
.param-nest:hover {
  border-color: color-mix(in srgb, currentColor 70%, transparent);
  background: color-mix(in srgb, currentColor 8%, transparent);
}
${SummaryDescription.CSS}
${SightingHypotheses.CSS}
.param-nest:hover .param-nest-label {
  color: inherit;
}
.param-nest-label {
  font-weight: 600;
  color: color-mix(in srgb, currentColor 62%, transparent);
  letter-spacing: 0.02em;
  text-transform: uppercase;
  font-size: 0.85em;
}
/* Deliberately quieter than the fields it summarises: this is meant to be scanned, and 37 chips
   competing with the render above them would be worse than the scrolling it replaces. */
/* Every colour here is a mix of the HOST PAGE's own text colour, never a fixed grey. These chips
   were written when this element was only ever embedded in a dark page; on a light one, #bbb on
   white was barely there at all — and it was the only part of the element that went pale, since
   everything else already inherits. Deriving from currentColor follows whatever page the component
   is dropped into, which is more than a prefers-color-scheme query can do: that reads the system,
   and a page is free to disagree with it. */
.param-chip {
  font: inherit;
  font-size: 0.85em;
  cursor: pointer;
  /* Stated, and not left out: a <button> gets "color: buttontext" from the UA sheet, which is
     black whatever the page around it says — the very dark-on-dark this chip was rewritten to
     stop doing. */
  color: inherit;
  background: transparent;
  border: 1px solid color-mix(in srgb, currentColor 40%, transparent);
  border-radius: 999px;
  padding: 0.1em 0.6em;
  /* A chip stays on one line — half its value is the shape of it — but a long description on a
     narrow screen would otherwise push the whole strip past the element's own edge, so it gives
     up its tail rather than the layout. Clicking it opens the field that holds the whole thing. */
  white-space: nowrap;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
}
.param-chip:hover {
  border-color: color-mix(in srgb, currentColor 70%, transparent);
}
.param-chip:hover .param-chip-label {
  color: inherit;
}
/* The chip keeps the host's own ink; only its LABEL steps back. Fading the whole chip, as this
   rule used to, made the value unrecoverable: a child asking for currentColor gets the faded
   colour its parent computed, so the number — the only part worth reading from across the room —
   came out exactly as pale as the word introducing it. */
.param-chip-label {
  color: color-mix(in srgb, currentColor 78%, transparent);
}
.param-chip:focus-visible {
  outline: 2px solid #4af;
  outline-offset: 1px;
}
.param-chip .param-chip-value {
  font-weight: 600;
}
/* A value nobody typed: read from a record (ERA5's weather, Nominatim's coordinates, the terrain
   provider's ground height) or computed from one. The form shows this by disabling the field,
   which is invisible the moment the field is — so the distinction that matters most to this
   project, what the observer said versus what the archives say, gets its own mark here. */
.param-chip.from-source .param-chip-value {
  /* Blended with the host's own text colour so the blue lightens on a dark page and darkens on a
     light one; the italic is what carries the distinction where the hue cannot. */
  color: color-mix(in srgb, #3a9fd8 72%, currentColor);
  font-weight: normal;
  font-style: italic;
}
.param-chip .param-chip-swatch {
  display: inline-block;
  width: 0.7em;
  height: 0.7em;
  border: 1px solid color-mix(in srgb, currentColor 45%, transparent);
  border-radius: 2px;
  vertical-align: -1px;
}
/* Below the rendered scene, not overlaid on it (unlike <rr0-ufo>'s own internal toolbar, hidden
   here via showToolbar — see SightingEditorElement's constructor) — its seek bar needs the whole
   width for scrubbing, which would otherwise intercept shape drags near the bottom of the canvas. */
.seek-track {
  position: relative;
  flex: 1;
  display: flex;
  align-items: center;
  min-width: 0;
}
#seek {
  flex: 1;
  min-width: 0;
}
/* The moments an interview tells of, marked as the case's reader marks them (see UfoElement's .cited-mark): said, not hidden until
   pointed at, these being the only sign on the bar that a witness spoke of that instant; and pressed, unlike the marks, to go there. Its
   colours said more precisely than the scene card's buttons' (a light ink, over the scene), which won, and its icon read white on yellow. */
.cited-marks { position: absolute; inset: 0; pointer-events: none; }
.scene-card .seek-track .cited-mark.cited-mark { position: absolute; top: 50%; z-index: 1; width: 18px; height: 18px; min-height: 0; padding: 0; display: grid;
  place-items: center; transform: translate(-50%, -50%); border: 1px solid rgba(0, 0, 0, .55); border-radius: 50%; background: #fc3;
  color: #1a1a1a; pointer-events: auto; cursor: pointer; }
.scene-card .seek-track .cited-mark svg { width: 12px; height: 12px; stroke-width: 2; }
.scene-card .seek-track .cited-mark.cited-mark:is(:hover, :focus-visible) { outline: 2px solid #fff; outline-offset: 1px; background: #fc3; color: #1a1a1a; }
/* Over the bar and transparent to the pointer: the bar itself snaps a press to the nearest mark. */
.timeline-marks {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.timeline-mark {
  position: absolute;
  width: 2px;
  transform: translateX(-50%);
  background: currentColor;
}
/* Under the thumb's track, so the thumb still reads as the playhead. */
.timeline-mark.keyframe {
  bottom: 0;
  height: 30%;
  opacity: 0.6;
}
/* Where an event starts: the observer's colour on the tracks, as tall as a keyframe's. */
.timeline-mark.event {
  bottom: 0;
  height: 45%;
  background: #7fd4ff;
}
.timeline-mark.milestone {
  top: 10%;
  bottom: 10%;
  /* The map's colour for a named moment, and not the bar's own blue, which it would vanish into. */
  background: #ffd27a;
}
/* Switched by a click, as every switch of the editors says (see UnitSwitch): dotted, plain while hovered. */
.time-label.switchable {
  cursor: pointer;
  text-decoration: underline dotted;
  text-underline-offset: .15em;
}
.time-label.switchable:hover,
.time-label.switchable:focus-visible {
  text-decoration-style: solid;
}
.time-label {
  font-variant-numeric: tabular-nums;
  font-size: 0.85em;
  min-width: 3em;
  text-align: center;
}
.record-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 1.8em;
  padding: 0 10px;
  border-radius: 3px;
  cursor: pointer;
  font-size: 1em;
  line-height: 1;
  color: #e33;
}
.record-btn .record-label { color: var(--ink); font-weight: 600; }
.icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.8em;
  height: 1.8em;
  padding: 0;
  border-radius: 3px;
  cursor: pointer;
  font-size: 1em;
  line-height: 1;
}
.icon-btn:disabled {
  cursor: default;
  opacity: 0.4;
}
/* An armed "+" (Add a landmark): pressed until its clicks on the canvas are given. */
.element-list-add[aria-pressed="true"], #map-image-place[aria-pressed="true"] {
  outline: 2px solid #39f;
}
/* The pointer lands on the button, never on its glyph: over a DISABLED button the browser shows
   the tooltip only when the button itself is what is hovered, so the star — whose open middle put
   the svg under the pointer — said nothing while the others, hovered on their strokes, did. */
.icon-btn > .icon {
  pointer-events: none;
}
/* The [hidden] attribute's own display:none (from the browser's UA stylesheet) loses to the
   plain .icon-btn rule above — a class selector outweighs an attribute selector at equal
   specificity-position — same fix, same reason, as .context-menu[hidden] below (see its own
   comment): needed once delete-decor (an .icon-btn) started being hidden entirely rather than
   just disabled when there's no decor object to delete (see SightingEditorElement.
   syncDecorVisibility). Important, since the shared icon rule button:has(> .icon:only-child)
   outranks it too, and left every sky button on show, clickable and pointing at nothing. */
.icon-btn[hidden] {
  display: none !important;
}
/* position:fixed (viewport-relative), left/top set from the triggering pointer event's own
   clientX/clientY in JS — works the same regardless of which shadow tree this menu lives in or
   how the page has scrolled, unlike an absolutely-positioned element nested under this host. */
.context-menu {
  position: fixed;
  z-index: 10;
  display: flex;
  flex-direction: column;
  min-width: 9em;
  padding: 0.3em 0;
  background: light-dark(#fff, #1e1f22);
  color: light-dark(#222, #e6e6e6);
  border: 1px solid light-dark(#ccc, #4a4c52);
  border-radius: 4px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.25);
  font-size: 0.9em;
}
/* The [hidden] attribute's own display:none (from the browser's UA stylesheet) loses to the
   plain .context-menu rule above — a class selector outweighs an attribute selector at equal
   specificity-position, so display:flex won every time regardless of the hidden attribute,
   and the menu could never actually disappear no matter what toggled it (Escape, outside
   click, ...). This higher-specificity override is what actually lets [hidden] win. */
.context-menu[hidden] {
  display: none;
}
.context-menu button:not(.window-close) {
  display: block;
  width: 100%;
  padding: 0.4em 0.8em;
  border: none;
  background: none;
  text-align: left;
  cursor: pointer;
  color: inherit;
  font: inherit;
}
/* An item that does not apply here is not offered: its own display above would show it anyway. */
.context-menu button[hidden] { display: none; }
.context-menu button:not(.window-close):hover {
  background: light-dark(#eef, #3a3d46);
}
.context-menu button:not(.window-close):disabled {
  cursor: default;
  opacity: 0.4;
}
.context-menu button:not(.window-close):disabled:hover {
  background: none;
}
.context-menu hr {
  width: 100%;
  margin: 0.3em 0;
  border: none;
  border-top: 1px solid light-dark(#eee, #3a3c42);
}
.context-delete {
  color: #c33;
}
/* "Masks ▸" — a CSS-only hover/focus flyout (no JS show/hide state machine needed) listing every
   shape/source currently in the recording as a checkbox, for DecorObject.occludesSourceIds (see
   its own doc comment: which shapes, if any, this decor object sits in front of — a per-shape
   choice since a recording can have more than one). :focus-within (not hover-only, unlike the
   playback toolbar's own deliberately hover-only auto-hide — see UfoElement's template) is exactly
   right here: keeping it open while a checkbox inside has keyboard focus is what makes toggling
   more than one checkbox by keyboard actually usable, and this menu doesn't auto-hide on any other
   trigger the way the toolbar does. */
.submenu-trigger {
  position: relative;
}
.submenu-trigger > .submenu-label {
  display: flex;
  justify-content: space-between;
  gap: 1.5em;
  padding: 0.4em 0.8em;
  cursor: default;
}
/* Every submenu's arrow at the right edge of the menu, one under the other. */
.submenu-trigger > .submenu-label::after {
  content: "▸";
}
.submenu-trigger:hover > .submenu-label,
.submenu-trigger:focus-within > .submenu-label {
  background: light-dark(#eef, #3a3d46);
}
.submenu {
  display: none;
  position: absolute;
  left: 100%;
  top: 0;
  min-width: 9em;
  max-height: 16em;
  overflow-y: auto;
  padding: 0.3em 0;
  background: light-dark(#fff, #1e1f22);
  color: light-dark(#222, #e6e6e6);
  border: 1px solid light-dark(#ccc, #4a4c52);
  border-radius: 4px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.25);
  font-size: 0.9em;
}
.submenu-trigger:hover > .submenu,
.submenu-trigger:focus-within > .submenu {
  display: block;
}
.submenu label {
  display: flex;
  align-items: center;
  gap: 0.4em;
  padding: 0.3em 0.8em;
  cursor: pointer;
  white-space: nowrap;
}
.submenu-empty {
  display: block;
  padding: 0.3em 0.8em;
  color: #888;
  white-space: nowrap;
}
/* What the menu of a window sets of it (see refreshContextWindowItems): its items among the menu's own. */
.context-window-items {
  display: contents;
}
.context-window-items > label {
  display: flex;
  align-items: center;
  gap: 0.4em;
  padding: 0.4em 0.8em;
  cursor: pointer;
}
.context-window-items > label:hover {
  background: light-dark(#eef, #3a3d46);
}
.submenu label:hover {
  background: light-dark(#eef, #3a3d46);
}
${MessageStyle.rules(
  ["#scenery-status", "#woodland-status", ".apparent-size", ".place-status", ".ground-elevation", ".weather-source", ".file-note", ".snapshot-note", ".snapshot-group-state", "#observer-identity-hint", "#narrative-status", "#cloud-status", "#body-key-note", "#body-editor .body-intro", ".launch-intro", ".cloud-panel > p", ".cloud-panel details > p"],
  [".scenery-warning"],
  ["#narrative-status.error", ".reference-failure", ".save-refused"]
)}
/* ---- The design handoff's look (design_handoff_editeurs_ufoathome, README §1–3.1) ----
   The site's own tokens (site/style.css), each a light-dark() pair: they follow the colour scheme this
   widget is used in exactly as Canvas and CanvasText do. The scene keeps its own colours in both. */
:host {
${EditorTheme.TOKENS}
  --rr0-field-radius: 8px;
  --rr0-input-font-size: 15px;
  /* What the layout adapts to: the width this editor is given, never the window's. */
  container-type: inline-size;
  font: 400 15px/1.5 var(--sans);
  -webkit-font-smoothing: antialiased;
}
.app {
  max-width: 68rem;
  margin: 0 auto;
  background: var(--ground-raised);
  color: var(--ink);
  border: 1px solid var(--line-strong);
  border-radius: 12px;
  overflow: clip;
  /* No taller than the screen: the scene and the sections' chips stay in view, and the open section scrolls under them. The scene gives up
     height before the form does. A section shorter than what is left ends the editor where it ends, with no blank under it. */
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  max-height: 100dvh;
  --rr0-scene-max-height: 50dvh;
}
.app > :is(.editor-head, .save-refused, .scene-card, #group-tabs, #timeline-tracks) { flex: none; }
.save-refused { margin: 0; padding: 4px 24px 8px; }
.save-refused[hidden] { display: none; }
${PlaybackOption.css}
/* A grip under the scene: a line to drag up or down, wider where the pointer finds it. */
.app > .scene-resize { flex: none; position: relative; height: 8px; margin: -4px 0; z-index: 5; cursor: ns-resize; touch-action: none; }
.app > .scene-resize::after { content: ""; position: absolute; left: 50%; top: 50%; width: 36px; height: 4px; margin: -2px 0 0 -18px; border-radius: 2px;
  background: var(--line-strong, rgba(127, 127, 127, .5)); opacity: 0; transition: opacity .15s ease; }
.app > .scene-resize:is(:hover, :focus-visible, .dragging)::after { opacity: 1; }
.app > .scene-resize:focus-visible { outline: none; }
.app > .group-panel { flex: 0 1 auto; min-height: 0; overflow-y: auto; }
/* A box to tick in a row of fields stands as tall as they do, its label level with their middle (the toolbars align on their foot). */
.app .toolbar > label:has(> input[type="checkbox"]) { display: inline-flex; align-items: center; gap: 8px; min-height: 38px; }
/* Held by another editor (see embedded): no card of its own inside that one's. */
.app.embedded { border: 0; border-radius: 0; max-width: none; }
${EditorTheme.HEAD}
.scene-card { background: #0b1020; }
.scene-card > .render-line { padding: 6px 12px; background: var(--ground-raised); }
.scene-card > .render-line:not(:has(:not(:empty))) { display: none; }
.scene-card > .playback-row { margin: 0; padding: 8px 14px; background: var(--ground-raised); border-top: 1px solid var(--line); }
#group-observation > .param-summary-fold { margin: 18px 0 0; padding: 14px 0 0; border-top: 1px solid var(--line); }
.param-summary-fold > summary { cursor: pointer; font: 600 13px/1.3 var(--sans); color: var(--ink-dim); }
.param-summary-fold > .param-summary { margin-top: 10px; }
/* The groups, as a row of tabs underlined as the case's are (dicté 2026-11-21 : « des onglets soulignés partout »), that scrolls sideways
   rather than wrapping. Each underline says its group's state, in the colour the chips' outline had: complete, something still to
   answer, wrong; the open one's is full and thicker, the others' paler. */
#group-tabs.section-chips {
  display: flex;
  flex-wrap: nowrap;
  align-items: stretch;
  gap: 6px;
  min-height: 0;
  margin: 0;
  padding: 0 18px;
  padding-inline-end: 18px;
  border: 0;
  border-top: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
  overflow-x: auto;
  scrollbar-width: none;
}
/* In a case, under the event's own head and its line: one line between them, not two. */
.app.embedded > #group-tabs.section-chips { border-top: 0; }
.point-banner { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 12px; margin: 8px 0; padding: 8px 12px;
  border: 1px solid var(--glow-dim); border-radius: 10px; background: var(--neutral-bg); font: 400 13px/1.45 var(--sans); color: var(--ink); }
.point-banner[hidden] { display: none; }
.point-banner[data-state="done"] { border-color: transparent; }
.point-banner[data-state="done"] button { display: none; }
.section-chips > .group-tab {
  --tab-state: var(--ok);
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 0;
  height: auto;
  margin: 0 0 -1px;
  padding: 11px 10px 10px;
  border: 0;
  border-bottom: 2px solid color-mix(in srgb, var(--tab-state) 45%, transparent);
  border-radius: 0;
  background: none;
  color: var(--ink-dim);
  box-shadow: none;
  font: 600 15px/1.2 var(--sans);
}
.section-chips > .group-tab:hover { background: none; color: var(--ink); }
/* Its state, as its underline: complete, or with something still to answer, or wrong. */
.section-chips > .group-tab:has(.tab-badge:not([hidden])) { --tab-state: var(--glow-solid); }
.app:has(#group-observation [aria-invalid="true"]) [aria-controls="group-observation"],
.app:has(#group-observer [aria-invalid="true"]) [aria-controls="group-observer"],
.app:has(#group-temporal [aria-invalid="true"]) [aria-controls="group-temporal"],
.app:has(#group-decor [aria-invalid="true"]) [aria-controls="group-decor"],
.app:has(#group-weather [aria-invalid="true"]) [aria-controls="group-weather"],
.app:has(#group-shape [aria-invalid="true"]) [aria-controls="group-shape"],
.app:has(#group-sound [aria-invalid="true"]) [aria-controls="group-sound"],
.app:has(#group-reference [aria-invalid="true"]) [aria-controls="group-reference"],
.app:has(#group-file [aria-invalid="true"]) [aria-controls="group-file"] { --tab-state: var(--error); }
/* No room for every name: the pictograms alone (see fitGroupTabs). */
.section-chips.compact > .group-tab:not([aria-expanded="true"], :hover, :focus-visible) { padding-inline: 9px; }
/* ...except the open one, which always says what it is, and the one pointed at or reached by keyboard, which says it then. The name folds away rather than vanishing, so that a tab opened grows into
   its name and the one closed shrinks back to its pictogram, instead of the strip jumping. Still read aloud, folded: only its width goes. */
.section-chips > .group-tab { transition: padding 0.2s ease; }
.section-chips > .group-tab > span:not(.tab-badge) {
  display: inline-block;
  max-width: 12em;
  overflow: hidden;
  white-space: nowrap;
  transition: max-width 0.2s ease, margin 0.2s ease, opacity 0.2s ease;
}
.section-chips.compact > .group-tab:not([aria-expanded="true"], :hover, :focus-visible) > span:not(.tab-badge) { max-width: 0; margin-inline-start: -6px; opacity: 0; }
/* Measured at once, not halfway through a fold (see fitGroupTabs). */
.section-chips.measuring > .group-tab, .section-chips.measuring > .group-tab > span { transition: none; }
.section-chips > .group-tab[aria-expanded="true"] { color: var(--ink); border-bottom: 3px solid var(--tab-state); padding-bottom: 9px; background: none; box-shadow: none; }
/* The count stays for whoever reads the tab aloud; the underline says it to the eye. */
.section-chips .tab-badge { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.app > .group-panel {
  margin: 0;
  /* Its top padding is what what sticks at its top (the text's search panel) rises by, to stick at its edge rather than below it. */
  --group-panel-padding-top: 20px;
  padding: var(--group-panel-padding-top) 18px 24px;
  border: 0;
  border-radius: 0;
  background: var(--ground-raised);
  color: var(--ink);
}
.group-panel > .group-settings { top: 20px; right: 18px; }
/* Fields: the label above, 13px, the value under it at 15px, on a grid that fills the width. */
.group-panel .toolbar { gap: 14px 16px; align-items: end; }
.group-panel .toolbar > label:not(:has(> input[type="checkbox"], > input[type="radio"])) {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  column-gap: 6px;
  row-gap: 6px;
  font: 600 13px/1.3 var(--sans);
  color: var(--ink-dim);
}
.group-panel .toolbar > label:not(:has(> input[type="checkbox"], > input[type="radio"])) > :first-child { grid-column: 1 / -1; }
.group-panel .toolbar > label > :is(input, select, textarea) { font-weight: 400; }
.group-panel .toolbar > label.wide { display: flex; }
${EditorTheme.fields(".app")}
/* A group's parts: tabs underlined as the groups' are, each with its pictogram (dicté 2026-11-21 : « le même principe d'onglets avec
   icônes, et arrête les boutons de groupes »), the part open underlined; a line under them all. */
.phenomenon-actions { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin: 0 0 16px; }
.group-panel .group-tabs:has(> .subgroup-tab) {
  display: flex;
  flex-wrap: wrap;
  gap: 0 4px;
  margin-bottom: 16px;
  padding: 0;
  border: 0;
  border-bottom: 1px solid var(--line);
  border-radius: 0;
  background: none;
}
/* As specific as the rule above, which would otherwise push the strip up out of the row's middle. */
#reconstruction-row { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: .6em; flex: 1 1 18em; min-width: 0; }
#phenomenon-intro { margin: 0 0 12px; }
#compare-prefix { display: inline; cursor: pointer; font: inherit; color: inherit; }
#back-to-account[href] { color: var(--sky, LinkText); text-decoration: underline; }
#label-section-bodies, #label-section-shapes { margin: 0 0 10px; }
.phenomenon-actions:not([hidden]) ~ :is(#shape-shapes, #shape-bodies) { border-top: 1px solid var(--line); padding-top: 14px; }
#reconstruction, #label-reconstruction { grid-area: 1 / 1; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
#reconstruction { width: 100%; }
#label-reconstruction { z-index: 1; margin: 0 2em 0 .75em; pointer-events: none; }
#reconstruction-row:has(option:checked) #label-reconstruction { opacity: 0; }
.phenomenon-actions[hidden] { display: none; }
.subgroup-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 0;
  margin: 0 0 -1px;
  padding: 9px 8px 8px;
  border: 0;
  border-bottom: 2px solid transparent;
  border-radius: 0;
  background: none;
  color: var(--ink-dim);
  box-shadow: none;
  font: 600 14px/1.2 var(--sans);
}
.subgroup-tab > svg { flex: none; width: 15px; height: 15px; }
.subgroup-tab:hover { background: none; color: var(--ink); }
.subgroup-tab[aria-expanded="true"] { color: var(--ink); border-bottom-color: var(--glow-solid); background: none; box-shadow: none; }
/* What the Sky says of the date and place, and its buttons for what else was up there, kept apart from the fields of the part open under
   it: the labels of those fields, just under the buttons, read as theirs (dicté 2026-11-21). */
#group-weather > .toolbar:has(#show-meteor) { margin-bottom: 22px; padding-bottom: 14px; border-bottom: 1px solid var(--line); }
.subgroup-panel { margin: 0; padding: 0; border: 0; background: transparent; color: inherit; }
.account-view { display: inline-flex; align-items: center; gap: 10px; font: 600 13px/1.3 var(--sans); color: var(--ink-dim); }
.app .element-list-body { border-color: var(--line); border-radius: 0 10px 10px 10px; }
.context-menu { background: var(--ground-raised); color: var(--ink); border: 1px solid var(--line-strong); border-radius: 10px; box-shadow: 0 10px 30px rgba(0, 0, 0, .3); }
.context-menu hr { border: 0; border-top: 1px solid var(--line); }
/* A panel's sections: a title in capitals, then its fields on a grid that fills the width, the label above each. */
.form-section {
  flex: 1 1 100%;
  display: grid;
  /* Never narrower than what its most demanding field needs to show its whole placeholder (see PlaceholderFields), the section's width
     at most: all of its columns, so that its fields stay one to a cell, level. */
  grid-template-columns: repeat(auto-fill, minmax(min(100%, max(170px, var(--placeholder-column, 0px))), 1fr));
  gap: 14px 16px;
  align-items: start;
  min-width: 0;
  margin: 0;
  padding: 18px 0;
  border: 0;
  border-top: 1px solid var(--line);
}
/* The HVS weighing is one element, its tables its own: the whole width of the section, not one of its columns (see HvsElement). */
.form-section.hvs-section:not([hidden]) { display: block; }
/* The first section of a panel opens it: no rule above it, the chips row stands there. */
.group-panel > .toolbar:first-child > .form-section:first-child, .group-panel > .form-section:first-child,
#observer-principal > .form-section:first-child, .element-list-body > .form-section:first-child { border-top: 0; padding-top: 4px; }
.form-section:last-child { padding-bottom: 0; }
.section-title { grid-column: 1 / -1; margin: 0 0 -2px; font: 600 12px/1.3 var(--sans); letter-spacing: .12em; text-transform: uppercase; color: var(--glow-dim); }
/* What is not a field takes the whole line: a paragraph, a note, a list, a row of buttons, another section's toolbar. */
.form-section > :is(.toolbar, p, output, .file-note, .element-list-row, .element-list-body, .record-row, .place-search-row, rr0-provider-settings, .decor-add-row, span:not(.input-file-row), div:not(.field)) { grid-column: 1 / -1; }
/* The passages of the case's interviews about the moments: the moment's button and the first line of its quotation on one level. */
.moment-passages { grid-column: 1 / -1; list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; font-size: 14px; }
.moment-passages li { display: flex; gap: 10px; align-items: flex-start; }
.moment-passages .at { flex: none; box-sizing: border-box; min-height: 0; height: 30px; padding: 0 12px 0 9px; display: inline-flex; align-items: center; gap: 4px;
  font: 600 13px/1 var(--sans); font-variant-numeric: tabular-nums; white-space: nowrap; }
.moment-passages .at svg { width: 14px; height: 14px; }
.moment-passages .excerpt { min-height: 0; margin: 0; padding: 5px 0 0; border: 0; border-radius: 0; background: none; font: 400 14px/1.45 var(--sans);
  text-align: left; color: var(--sky, LinkText); text-decoration: underline; text-underline-offset: .15em; cursor: pointer; }
/* What has nothing to say takes no line: an empty output kept its row and the grid's gap (three of them under Size, with two shapes selected). */
/* A section offered only for some cases (a video's objects) is gone when hidden, whatever its layout says. */
.form-section[hidden] { display: none; }
.form-section > :is(output, p):empty { display: none; }
.form-section > .toolbar { margin: 0; }
/* A field: its label on a line of its own above it, its value under it, filling the column unless it is a number (fitted to its own
   values, see NumberFields), its unit right after it, and what is said about it (an output) under them. */
.form-section > :is(label, .field):not(:has(> input[type="checkbox"], > input[type="radio"])) {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  min-width: 0;
  font: 600 13px/1.3 var(--sans);
  color: var(--ink-dim);
}
.form-section > :is(label, .field):not(:has(> input[type="checkbox"], > input[type="radio"])) > :first-child { flex: 1 0 100%; }
/* The kinds of reported trace: their name on its line, as a field's is, then each box kept with its own. */
#physicalTraces { display: flex; flex-wrap: wrap; gap: 6px 16px; font: 600 13px/1.3 var(--sans); color: var(--ink-dim); }
#physicalTraces > :first-child { flex: 1 0 100%; }
#physicalTraces > label { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; font-weight: 400; user-select: none; }
/* Two fields whose values are long texts (a picture's name, "MM1, plate 23 of the Condon report", and its address): side by side, sharing
   the line, where it is wide enough for both, one under the other where it is not, never one cut short in a column beside nothing. */
.form-section > .field-pair { grid-column: 1 / -1; display: flex; flex-wrap: wrap; gap: 14px 16px; min-width: 0; }
.field-pair > :is(label, .input-file-row) { flex: 1 1 28ch; display: flex; flex-wrap: wrap; align-items: center; gap: 6px; min-width: 0;
  font: 600 13px/1.3 var(--sans); color: var(--ink-dim); }
.field-pair > :is(label, .input-file-row) > :first-child { flex: 1 0 100%; }
.field-pair > :is(label, .input-file-row) > :is(input, rr0-input-file) { flex: 1 1 0; min-width: 0; font-weight: 400; }
.field-pair > .input-file-row > rr0-input-file > input:not([type="file"]) { flex: 1 1 auto; width: auto; min-width: 0; }
/* A file or an address: laid out as a field, but on a line of its own, an address being long, and never over the next field. */
.form-section > .input-file-row { grid-column: 1 / -1; display: flex; flex-wrap: wrap; align-items: center; gap: 6px; min-width: 0;
  font: 600 13px/1.3 var(--sans); color: var(--ink-dim); }
.form-section > .input-file-row > :first-child { flex: 1 0 100%; }
.form-section > .input-file-row > rr0-input-file { flex: 1 1 0; min-width: 0; font-weight: 400; }
.form-section > .input-file-row > rr0-input-file > input:not([type="file"]) { flex: 1 1 auto; width: auto; min-width: 0; }
.form-section > :is(label, .field) > :is(input:not([type="checkbox"]):not([type="radio"]):not([type="number"]):not([type="color"]), select, textarea, rr0-popover-picker, rr0-input-file) { flex: 1 1 0; min-width: 0; font-weight: 400; }
/* A date or a duration holds its own "precise / imprecise" switch beside its field: as wide as both need. */
.form-section > :is(label, .field) > :is(rr0-date-input, rr0-duration-input) { flex: 1 1 auto; flex-wrap: wrap; min-width: 0; max-width: 100%; font-weight: 400; }
/* Its field as wide as what it says, said exactly or in text alike (see PlaceholderFields), never stretched across the cell, so that the
   start and the end are the same length whichever way each is said; never past its column into the next one either. */
.form-section :is(rr0-date-input, rr0-duration-input) :is(.edtf-field, .duration-field) { flex: 0 1 auto; min-width: 0; max-width: 100%; }
/* Never shorter than "dd/mm/yyyy --:--" with its calendar: a section that holds a date and time has columns wide enough for the switch and
   that beside it. */
.form-section:has(rr0-date-input:not([date-only])) { grid-template-columns: repeat(auto-fill, minmax(min(100%, max(260px, var(--placeholder-column, 0px))), 1fr)); }
.form-section :is(rr0-date-input, rr0-duration-input) input { box-sizing: border-box; min-width: 0; max-width: 100%; width: 100%; }
.form-section > :is(label, .field) > input[type="color"] { flex: 1 1 0; height: 38px; padding: 3px; border: 1px solid var(--line-strong); border-radius: 8px; background: var(--ground); }
.form-section > :is(label, .field) > input[type="number"] { flex: none; font-weight: 400; }
.form-section > :is(label, .field) > rr0-input-quantity { flex: none; }
.form-section > :is(label, .field) > rr0-input-quantity > input[type="number"] { font-weight: 400; }
.form-section > :is(label, .field) > output { flex: 1 0 100%; font-weight: 400; }
.form-section > label:has(> input[type="checkbox"]) { display: flex; align-items: center; gap: 8px; font: 600 13px/1.3 var(--sans); color: var(--ink-dim); }
/* The fields of a row line up on their labels, which a value said under one of them (an output) does not move; a slider stands as tall as
   a field, so that its track is level with the middle of the fields beside it, and a box to tick on the line of their values. */
.app :is(.form-section, .toolbar) > label > input[type="range"] { height: 38px; margin: 0; }
.form-section > label:has(> input[type="checkbox"]) { align-self: end; min-height: 38px; }
.form-section .record-row { display: flex; flex-wrap: wrap; align-items: end; gap: 14px 16px; }
/* The scene, with nothing over it at rest (see the design handoff, §3.2): its toggles and its timeline show while the pointer is
   over it, while one of them has the focus, and for a moment after a touch (data-shown, see SightingEditorElement.showOverlays). */
.scene-card { position: relative; }
.scene-card > .view-drag-hint { position: absolute; z-index: 4; top: 10px; left: 10px; max-width: calc(100% - 80px); margin: 0; padding: 4px 9px;
  border-radius: 6px; background: rgba(0, 0, 0, .62); color: #e8ecf4; font: 500 12px/1.4 var(--sans); pointer-events: none; }
.scene-card > .view-drag-hint[data-held] { background: rgba(0, 0, 0, .72); color: #fff; font-weight: 600; }
.scene-card > .view-drag-hint[hidden] { display: none; }
.scene-card > .render-line, .scene-card > .playback-row {
  position: absolute; z-index: 4; opacity: 0; pointer-events: none; transition: opacity .15s ease;
}
.scene-card:is(:hover, :focus-within, [data-shown]) > :is(.render-line, .playback-row) { opacity: 1; pointer-events: auto; }
/* The witness's map stands beside that column, not under it. */
.scene-card { --observer-map-right: 52px; }
.scene-card > .render-line { top: 10px; right: 10px; display: flex; flex-direction: column; align-items: flex-end; gap: 8px; padding: 0; background: none; }
.scene-card > .render-line .scene-controls { display: flex; flex-direction: column; align-items: flex-end; gap: 8px; margin: 0; }
.scene-card > :is(.render-line, .playback-row) :is(button, input[type="range"]) { color: #e8ecf4; }
/* The sound's slider folds beside its button until the pointer or the keyboard is on either, as the player's does. */
.editor-volume { display: flex; align-items: center; }
.editor-volume input[type="range"] { width: 0; min-width: 0; margin: 0; opacity: 0; transition: width 0.15s ease, margin 0.15s ease, opacity 0.15s ease; }
.editor-volume:is(:hover, :focus-within) input[type="range"]:not([hidden]) { width: 4.5em; margin: 0 0.4em; opacity: 1; }
.scene-card > .render-line button {
  background: rgba(7, 10, 18, .66); border: 1px solid rgba(255, 255, 255, .18); -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px);
}
.scene-card > .playback-row {
  left: 0; right: 0; bottom: 0; margin: 0; padding: 8px 14px;
  background: rgba(7, 10, 18, .66); -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); color: #e8ecf4; border: 0;
}
.scene-card > .playback-row .icon-btn { background: transparent; border-color: rgba(255, 255, 255, .18); }
/* With the tracks laid out, the timeline leaves the picture and stays under it. */
.scene-card[data-tracks] > .playback-row {
  position: static; opacity: 1; pointer-events: auto;
  background: var(--ground-raised); color: var(--ink); -webkit-backdrop-filter: none; backdrop-filter: none; border-top: 1px solid var(--line);
}
.scene-card[data-tracks] > .playback-row :is(button, input[type="range"]) { color: var(--ink); }
.scene-card[data-tracks] > .playback-row .icon-btn { border-color: var(--line-strong); }
#toggle-tracks[aria-expanded="true"] { background: var(--glow-solid); border-color: var(--glow-solid); color: var(--glow-on-solid); }
.app > #timeline-tracks { background: var(--ground-raised); color: var(--ink); border-bottom: 1px solid var(--line); }
/* What a click in the scene opened, pointed out for a moment. */
.flash { background: var(--warn-bg) !important; border-radius: 8px; box-shadow: 0 0 0 6px var(--warn-bg); transition: background .3s ease, box-shadow .3s ease; }
@media (prefers-reduced-motion: reduce) { .scene-card > :is(.render-line, .playback-row) { transition: none; } }
/* Given the width (the app on a computer): the chips of the groups across the whole width, so that they all show on one line; under them
   the titles of the open group's sections in a column of their own on the left, 11rem wide (dicté 2026-11-21 : the longest wrap on
   two or three lines; its width dragged on its edge), and on the right the render, the tracks and the section chosen in that index, alone, scrolling on its own (dicté :
   « passer le contenu des sous-sections d'un groupe dans la 3e colonne, sous le rendu »). The editor is the height of the screen. The
   width this editor is given, never the window's: held by a case, it is the case's. */
@container (min-width: 760px) {
  .app {
    /* The screen's height, or what a page that has something above it says is left (see UfoAtHomeElement). */
    max-width: none; height: var(--rr0-editor-height, 100dvh); max-height: none;
    display: grid; grid-template-columns: var(--rr0-section-index-width, 11rem) minmax(0, 1fr);
    grid-template-rows: auto auto auto auto auto minmax(0, 1fr);
    grid-template-areas: "head head" "notes notes" "tabs tabs" "index scene" "index tracks" "index panel";
  }
  .app > .editor-head { grid-area: head; }
  .app > .save-refused { grid-area: notes; }
  .app > .scene-card { grid-area: scene; border-left: 1px solid var(--line); --rr0-scene-max-height: var(--rr0-scene-wide-height, calc((var(--rr0-editor-height, 100dvh) - 9.5rem) * .34)); }
  /* The render a third of what the screen leaves under the header (its bar and its timeline come on top of that), the section shown
     having the rest; its grip, above the tracks, gives it more or less, remembered apart from the height it has in one column. */
  .app > .scene-resize { grid-area: tracks; align-self: start; margin: -4px 0 0; }
  .app > #group-tabs { grid-area: tabs; }
  .app > #timeline-tracks { grid-area: tracks; border-left: 1px solid var(--line); }
  .app > .group-panel { grid-area: panel; border-left: 1px solid var(--line); }
  .app > .section-index { grid-area: index; display: block; padding: 10px 0; overflow-y: auto; overflow-x: hidden; background: var(--ground-raised); }
  .app > .column-resize { display: block; grid-column: 1; grid-row: 4 / span 3; margin-right: -6px; }
  ${SectionFolds.INDEXED_CSS}
}
@container (max-width: 640px) {
  .editor-head { flex-wrap: wrap; }
  .app > .group-panel, #group-tabs.section-chips, .editor-head { padding-left: 14px; padding-right: 14px; }
}
/* The case already provides the gutters around the scene and its forms. */
.app.embedded > .group-panel, .app.embedded > #group-tabs.section-chips { padding-inline: 0; }
.app.embedded > .group-panel > .group-settings { right: 0; }
`
