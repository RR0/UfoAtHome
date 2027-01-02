import { ActionMenu } from "./ActionMenu.js"
import { CitedMarks } from "./CitedMarks.js"
import { EditorTheme } from "./EditorTheme.js"
export const html = `
<div class="stage" id="stage">
  <div class="frame" id="frame">
    <canvas id="canvas" tabindex="-1" width="640" height="360"></canvas>
    <!-- What the editor draws over the picture to be handled (the frame of a selected object, its handles): on a canvas of the
         screen's own resolution, drawn in the picture's coordinates, since the picture's own is 360 pixels high and stretched
         to the screen, which blurred every line of it (see UfoElement.paintChrome). Inert to the pointer. -->
    <canvas id="chrome" class="chrome" aria-hidden="true"></canvas>
    <!-- Where the observer stood and which way they faced, on real ground — see ObserverMapRenderer.
         In a corner of the frame, not of the stage: a stage wider than the frame left it half out beside the picture. Its toggle stands in the playback bar, and it is inert to the pointer: the canvas beneath it is the
         recording, and clicking it plays. -->
    <div id="observer-map-panel" class="observer-map-panel" hidden>
      <canvas id="observer-map-canvas" width="240" height="240"></canvas>
      <!-- Wheel and drag do the same on the canvas; these are for whoever has neither. -->
      <div class="map-zoom">
        <button id="map-zoom-in" type="button">+</button>
        <button id="map-zoom-out" type="button">−</button>
        <button id="map-fit" type="button" hidden>⤢</button>
      </div>
      <!-- Photographs of the same ground at other times, where there are any (see MapBackdrop). -->
      <select id="map-backdrop" class="map-backdrop" hidden></select>
    </div>
  </div>
  <div id="tooltip" class="tooltip" hidden></div>
  <!-- For a recording with several pictures, the button above opens this list instead of toggling
       them all: one row per picture, to show it or hide it and to say how much of it shows. Fixed
       above the button (see UfoElement.placeReferencesMenu), so it is not cut by the playback bar. -->
  <div id="references-menu" class="references-menu" role="group" hidden></div>
  <!-- What a play or pause just did, shown for a moment over the picture as on a video site (see
       UfoElement.flashPlayback). Inert to the pointer: a click through it still reaches the canvas. -->
  <div id="playback-flash" class="playback-flash" aria-hidden="true"></div>
  <!-- A thumbnail's only chrome (see MINIFIED_ATTRIBUTE): the played bar along the bottom edge, the time left above its right end,
       the sound button in the top-right corner. Hidden in every other player. -->
  <!-- The bar is also where a click sets the position, as on the video sites: a band taller than the line, for a pointer to find. -->
  <div id="mini-bar" class="mini-bar" aria-hidden="true"><div class="mini-track"><div id="mini-played" class="mini-played"></div><div id="mini-dot" class="mini-dot"></div><span id="mini-scrub-time" class="mini-scrub-time" hidden></span></div></div>
  <span id="mini-remaining" class="mini-remaining"></span>
  <button id="mini-mute" type="button" class="mini-mute" aria-pressed="false" hidden></button>
  <!-- What is being played, top left over the picture as on a video site, and there with the controls
       only (see UfoElement.syncPlayerTitle). Inert to the pointer. -->
  <div id="player-title" class="player-title auto-hide" hidden></div>
  <!-- The corner's own row, rather than one absolutely-positioned button per corner: a second
       button placed by its own right offset would have to hardcode the first one's width, and
       every language names them differently the moment either grows a label. Empty in the player,
       where every control stands in the playback bar and the map has the corner to itself; the
       fullscreen button comes back here only when that bar is hidden (see UfoElement.showToolbar). -->
  <div class="corner-buttons auto-hide" id="corner-buttons">
    <button id="milestones" type="button" aria-pressed="true" hidden></button>
    <!-- The toggles below are parsed here and moved at once — into the playback bar, before the
         fullscreen button, or wherever a composing element hosts them (see UfoElement.hostControls).
         The pictures of the place (see SceneReference)
         have a slider for how much of them shows, then a button for whether they show at all. -->
    <button id="references" type="button" aria-pressed="true" hidden></button>
    <input id="reference-opacity" type="range" min="0" max="1" step="0.05" value="0.5" hidden/>
    <!-- An investigator's lines laid over the place (see InvestigatorTrace): offered only when the
         recording carries some, and shown until the reader hides them. -->
    <button id="traces" type="button" aria-pressed="true" hidden></button>
    <button id="observer-map" type="button" aria-pressed="false" hidden></button>
  </div>
  <!-- What in the recording was not played as written (see RecordingIssue): a key nothing reads, a
       value made up because the file left it out. Hidden for a recording with nothing to say, which
       is every recording made in the editor; for one written by hand, it is where a mistake shows
       before it is taken for what the author meant. -->
  <div class="issues auto-hide" id="issues" hidden>
    <button id="issues-button" type="button" aria-expanded="false" aria-controls="issues-panel">⚠ <span id="issues-count"></span></button>
    <div id="issues-panel" class="issues-panel" hidden>
      <p id="issues-title"></p>
      <ul id="issues-list"></ul>
    </div>
  </div>
  <!-- A body whose 3D model could not be had, said rather than drawn as a shape it is not (see
       BodySystem.modelFailures), with a way to ask again when that may bring it. Not hidden with the
       controls: the picture lacks something while it is up. -->
  <div class="model-failures" id="model-failures" role="alert" hidden>
    <ul id="model-failures-list"></ul>
    <button id="model-failures-retry" type="button" hidden></button>
  </div>
  <!-- The account's own sentence and the controls, stacked from the bottom edge up. One box rather
       than two independently-anchored ones: the caption used to sit at a fixed 2.6em from the
       bottom, which is a guess at the toolbar's height, and a caption long enough to wrap to two
       lines then ran under it — Socorro's (E) lost the whole of its second line. Stacked, the
       caption sits on whatever height the toolbar actually has, in any language and at any font
       size. -->
  <div class="bottom-stack" id="bottom-stack">
  <!-- What the account calls the moment now on screen (see Milestone) — above the controls rather
       than inside them, because it is a sentence and the toolbar is a row of buttons. Empty and
       hidden for the recordings that name no moment, which is most of them. -->
  <div id="milestone-caption" class="milestone-caption" hidden></div>
  <!-- Laid out as the video sites lay theirs out, so that a reader's habits carry over: the bar over
       the picture with no panel behind it, and under it the buttons, each on a translucent dark
       shape of its own. -->
  <div class="toolbar auto-hide" id="toolbar">
   <div class="toolbar-inner">
    <!-- The moments cut the bar into segments (see refreshMilestoneMarks); what has played, and what
         the pointer is over, fill them. The range input on top keeps the pointer, the keyboard and
         the accessibility of a slider, and draws nothing itself. The marks stay real buttons over
         it, for whoever reaches a moment by keyboard. -->
    <div id="seek-track" class="seek-track">
      <div id="seek-segments" class="seek-segments" aria-hidden="true"></div>
      <div id="seek-dot" class="seek-dot" aria-hidden="true"></div>
      <input id="seek" type="range" min="0" max="0" value="0" step="1"/>
      <div id="milestone-marks" class="milestone-marks"></div>
      <!-- Moments of this observation that something outside it points at — a passage of an interview of the case, say (see
           UfoElement.citedMoments). On the bar, where a reader looking for them would look. -->
      <div id="cited-marks" class="cited-marks"></div>
      <!-- What is under the pointer: the moment's name and time, and the picture itself when the
           element composing this one can draw it (see UfoElement.seekPreviewPainter). -->
      <div id="seek-preview" class="seek-preview" hidden>
        <canvas id="seek-preview-canvas" class="seek-preview-canvas" width="480" height="270" hidden></canvas>
        <div class="seek-preview-caption"><span id="seek-preview-time" class="seek-preview-time"></span><span id="seek-preview-title" class="seek-preview-title"></span></div>
      </div>
    </div>
    <div class="controls">
      <div class="controls-left">
        <button id="play-pause" aria-keyshortcuts="K Space" type="button" class="round"></button>
        <!-- The slider unfolds beside the button while the pointer is over either, as on the video sites. -->
        <div class="volume">
          <button id="mute" aria-keyshortcuts="M" type="button" class="round" aria-pressed="false"></button>
          <input id="volume" type="range" min="0" max="1" step="0.05" value="1"/>
        </div>
        <!-- The position and the length in one place, and one click for both: they switch together
             between the time of day and the time elapsed. -->
        <span id="time" class="time-pill">
          <span id="time-start" class="time-label">0:00</span>
          <span class="time-separator" aria-hidden="true">/</span>
          <span id="time-end" class="time-label">0:00</span>
        </span>
        <!-- For a recording whose account names moments: the moment now on show, and a list of them to
             go to — one choice and the recording is there. See UfoElement.refreshMomentsPicker. -->
        <div id="moments" class="moments" hidden>
          <button id="moments-button" type="button" class="moments-button" aria-haspopup="true" aria-expanded="false">
            <span id="moments-current" class="moments-current"></span><svg viewBox="0 0 24 24" width="1.2em" height="1.2em" aria-hidden="true" focusable="false"><path d="M8.6 16.6 10 18l6-6-6-6-1.4 1.4 4.6 4.6z" fill="currentColor"/></svg>
          </button>
        </div>
      </div>
      <ul id="moments-menu" class="moments-menu" hidden></ul>
      <!-- Everything else, on one shape: the toggles parsed above land here, then the fullscreen
           button that closes the row. -->
      <div class="controls-right" id="controls-right">
        <!-- Only in a player too narrow for everything: it folds the buttons below away, and unfolds
             them over the ones on the left (see UfoElement.fitControls). -->
        <button id="controls-more" type="button" class="controls-more" aria-expanded="false"></button>
        <button id="fullscreen" aria-keyshortcuts="F" type="button"></button>
      </div>
    </div>
   </div>
  </div>
  </div>
</div>
`

export const css = `${ActionMenu.CSS}${CitedMarks.CSS}${EditorTheme.CHOICE_LABELS}
:host {
  display: block;
  font-family: sans-serif;
}
/* height:100% is a no-op fallback (resolves to auto) whenever .stage's own parent/host has no
   definite height of its own (the normal, standalone case — .stage's height stays driven by
   .frame's content, unchanged) — but it matters when this element is embedded with a definite
   host size from outside (e.g. <rr0-scene>'s .ufo-overlay sizing this element to fill its own
   #stage while THAT is fullscreen): it lets .toolbar/.corner-buttons, anchored to .stage below,
   actually reach that outer element's true edges instead of only .frame's letterboxed ones.
   display:flex + centering is unconditional (not just under :fullscreen below) for the same
   nested-embedding case: this .stage is never itself the real fullscreen element when nested
   inside <rr0-scene>'s .ufo-overlay (only the *outer* stage is, so :fullscreen never matches
   here even while genuinely full-viewport-sized) — without this, .frame just sat at .stage's
   top-left in that oversized box instead of centered, misaligning every shape's canvas
   coordinates against the outer 3D scene's own (correctly centered) letterboxed content the
   instant .stage's height actually exceeds .frame's. Harmless in the normal standalone case:
   .stage's height already matches .frame's exactly there (see above), so there's no extra
   space to center within regardless. */
/* The WIDGET's own box, which does not move when the instrument does. A camera's format changes
   the shape of the PICTURE, not the shape of the page: a square 126 frame or a phone held upright
   is letterboxed inside this box, leaving space to either side that is honest — it is sky the
   device never recorded. Without a definite height here the frame would size the widget instead,
   and choosing an Instamatic would double the height of the page. Ignored, as it should be,
   wherever a real height is imposed (fullscreen, or nested inside <rr0-scene>). */
.stage {
  position: relative;
  width: 100%;
  /* AUTO, with the aspect ratio deciding the height — never a percentage.
     A percentage height resolves against a parent whose own height this box is producing, and that
     cycle does not always settle the same way: in a page column 585 px wide it came out 851 px tall
     on rr0.org's case dossiers and 329 px in a bare page of the same width, from the same CSS. A
     portrait box for a 16:9 recording, with the overlay stretched two and a half times vertically
     over a 3D scene that had correctly reshaped itself to match. The ratio alone has no cycle to
     settle: the width is definite, so the height follows from it.
     The two places a real height IS imposed override this below — fullscreen, and (in
     ufoTemplate) an overlay stretched over an outer stage by inset:0. */
  height: auto;
  aspect-ratio: 640 / 360;
  /* What lets .frame measure the stage's height in its own width rule — see .frame. */
  container-type: size;
  display: flex;
  align-items: center;
  justify-content: center;
}
/* Stretched over an outer stage by <rr0-scene> (see its .ufo-overlay rule, position:absolute with
   inset:0): there the height is genuinely imposed from outside and this box has to take all of it,
   or the toolbar and the corner buttons anchored to it stop reaching the real edges — which is what
   they are anchored to it FOR. The host carries that class, so the two cases are told apart by the
   one thing that actually differs between them, rather than by a percentage that has to guess. */
:host(.ufo-overlay) .stage {
  height: 100%;
}
/* The browser's own fullscreen UA styles force the fullscreened element (.stage) to fill the
   whole viewport (100vw/100vh) regardless of its content's aspect ratio. .toolbar/.corner-buttons
   are anchored to .stage itself (not .frame) specifically so they stay pinned to the true screen
   edges, full width, like a normal video player's controls — not stuck to the letterboxed
   content's own (possibly smaller, centered) box above/around them. */
.stage:fullscreen {
  width: 100vw;
  height: 100vh;
  background: #000;
}
/* max-width/max-height are unconditional (not just a :fullscreen override): percentages resolve
   against .stage's height, which is only definite when .stage itself has one (fullscreen, or the
   nested-in-<rr0-scene> case above) — otherwise they're inert, so this is always safe. When
   definite, the browser's aspect-ratio/min-max interplay algorithm correctly derives whichever
   of width/height is the tighter constraint from the other — a real "contain, centered" fit,
   not just a single-axis cap that can let the other axis overflow and crop instead of shrink. */
.frame {
  position: relative;
  /* Contained inside the stage's own box rather than sizing it: the HEIGHT is taken from the
     stage and the width follows the format, so a square or upright frame leaves space to either
     side instead of making the widget taller. Width first (100%) with a max-height cap would not
     do it — a max-height clamp does not shrink a definite width back, it just breaks the ratio. */
  /* A contain fit in both orientations — see the identical rule in sceneTemplate.ts, whose stage
     this overlay's stage is stretched over: the same arithmetic on the same box gives the same
     frame, which is what keeps the overlay's canvas over the scene's. */
  width: 100%;
  width: min(100%, calc(100cqh * var(--frame-aspect, 640 / 360)));
  height: auto;
  /* The instrument's own format — see Instruments.aspectOf. An eye and an unidentified camera
     have no frame of their own, and fall back to the shape this project draws its scene in. */
  aspect-ratio: var(--frame-aspect, 640 / 360);
}
canvas {
  /* A finger held on the picture or the map asks for a menu there (see LongPress), not for the text beside them. */
  -webkit-touch-callout: none;
  -webkit-user-select: none;
  user-select: none;
  display: block;
  width: 100%;
  height: 100%;
  background: var(--ufo-canvas-background, #050510);
  border: var(--ufo-canvas-border, 1px solid #333);
  box-sizing: border-box;
}
/* Over the picture, on the same box (its border is as wide, so that the two share one content box, and invisible). */
canvas.chrome {
  position: absolute;
  top: 0;
  left: 0;
  background: transparent;
  border-color: transparent;
  pointer-events: none;
}
/* Hover feedback for the editor (<rr0-sighting-editor>): what the pointer is over is drawn INSIDE
   the canvas, so only script can hit-test it — but the appearance stays here, in CSS. The
   component only ever states what is under the pointer (data-cursor="move", "resize-ns", ...);
   which actual cursor that means is this stylesheet's business alone. Plain <rr0-ufo> playback
   never sets the attribute, so it keeps the default arrow throughout.
   Directions are SCREEN axes, already accounting for the shape's own rotation (see
   ShapeHandles.resizeAxisFor) — a 45-degree-rotated shape's top-left handle really does resize
   along the screen's north-east/south-west diagonal, so that is the cursor it gets. */
canvas[data-cursor="record"] {
  cursor: crosshair;
}
canvas[data-cursor="select"] {
  cursor: pointer;
}
canvas[data-cursor="move"] {
  cursor: move;
}
canvas[data-cursor="vertex"] {
  cursor: cell;
}
canvas[data-cursor="pan"] {
  cursor: grab;
}
/* Naming a landmark on a picture, or the same landmark in the render — see
   SightingEditorElement.nameLandmarkAt. */
canvas[data-cursor="landmark"] {
  cursor: crosshair;
}
canvas[data-cursor="panning"] {
  cursor: grabbing;
}
canvas[data-cursor="resize-ew"] {
  cursor: ew-resize;
}
canvas[data-cursor="resize-ns"] {
  cursor: ns-resize;
}
canvas[data-cursor="resize-nwse"] {
  cursor: nwse-resize;
}
canvas[data-cursor="resize-nesw"] {
  cursor: nesw-resize;
}
/* No native CSS cursor means "rotate", so this one is drawn here: a circular arrow, white with a
   black outline so it stays readable over both a bright daytime sky and a night one. 12 12 is its
   hotspot (the 24x24 image's own center, i.e. the middle of the circle it draws). The grab
   fallback applies if the data URI cursor is ever rejected. */
canvas[data-cursor="rotate"] {
  cursor: url("data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%2224%22%20height=%2224%22%3E%3Cpath%20d=%22M12%205A7%207%200%201%201%206.1%208.5%22%20fill=%22none%22%20stroke=%22%23000%22%20stroke-width=%224%22%20stroke-linecap=%22round%22/%3E%3Cpath%20d=%22M12%201.5%2012%208.5%2017%205Z%22%20fill=%22%23000%22%20stroke=%22%23000%22%20stroke-width=%223%22%20stroke-linejoin=%22round%22/%3E%3Cpath%20d=%22M12%205A7%207%200%201%201%206.1%208.5%22%20fill=%22none%22%20stroke=%22%23fff%22%20stroke-width=%221.6%22%20stroke-linecap=%22round%22/%3E%3Cpath%20d=%22M12%201.5%2012%208.5%2017%205Z%22%20fill=%22%23fff%22/%3E%3C/svg%3E") 12 12, grab;
}
/* Anchored once, for the caption and the controls together — see the markup. Transparent to the
   pointer as a box; the toolbar takes its own clicks back below. */
.bottom-stack {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  flex-direction: column;
  pointer-events: none;
  /* Over the scene's loader (z-index 1 in sceneTemplate: this overlay takes part in that stack, a shadow root making none): the black screen of
     the first frame is not for covering the way to play, to pause or to move the timeline. */
  z-index: 4;
}
.toolbar {
  pointer-events: auto;
  display: grid;
  grid-template-rows: 1fr;
  /* The one column may not grow to its content: an "auto" one did, so a row of buttons wider than
     the player was never narrower than itself — it simply ran out of the picture, and the fit that
     folds the buttons (see UfoElement.fitControls) never saw an overflow to fold. */
  grid-template-columns: minmax(0, 1fr);
  padding: 0 0.7em 0.5em;
  transition: opacity 0.15s ease, grid-template-rows 0.15s ease;
  color: #fff;
}
.toolbar-inner {
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 0.1em;
}
/* A hidden toolbar also gives its height back to the caption. */
@media (hover: hover) {
  .auto-hide {
    opacity: 0;
    pointer-events: none;
  }
  .toolbar.auto-hide {
    grid-template-rows: 0fr;
  }
  .toolbar.auto-hide .toolbar-inner {
    overflow: hidden;
  }
}
/* A compound class selector (0,2,0) so this reliably beats the plain .toolbar rule above (0,1,0)
   regardless of declaration order — set via UfoElement's showToolbar setter by a composing
   element (see SightingEditorElement) that drives its own external playback controls instead, since
   this overlay's flex:1 seek bar would otherwise intercept nearly the full width of the canvas's
   bottom edge, blocking shape drag/resize there. */
.toolbar.hidden {
  display: none;
}
/* The bar itself: no panel behind it, only the segments' own light lines over the picture. Its box
   is taller than the line it draws, so that it can be found and grabbed with a finger. */
.seek-track {
  position: relative;
  height: 1.3em;
  display: flex;
  align-items: center;
  cursor: pointer;
}
/* The moments' segments, cut apart by a thin gap — see UfoElement.refreshMilestoneMarks. Each is as
   long as the time it covers (flex-grow set from script), so a segment's width says how long that
   part of the account lasts. */
.seek-segments {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  bottom: 0;
  display: flex;
  gap: 2px;
  align-items: center;
  pointer-events: none;
}
.seek-segment {
  position: relative;
  flex: 1 1 0;
  min-width: 0;
  height: 3px;
  border-radius: 2px;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.3);
  box-shadow: 0 0 2px rgba(0, 0, 0, 0.35);
  transition: height 0.1s ease;
}
/* Two levels, as on the video sites: the whole bar thickens once the pointer is over it, and the
   segment under the pointer thickens a little more — it is the one that would be jumped to. */
.seek-track:hover .seek-segment,
.seek-track:has(:focus-visible) .seek-segment {
  height: 5px;
}
.seek-track:hover .seek-segment.hovered {
  height: 7px;
}
/* Filled up to the pointer while it is over the bar, lighter than what has played. */
.seek-hover,
.seek-played {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 0;
}
.seek-hover {
  background: rgba(255, 255, 255, 0.5);
}
.seek-played {
  background: #f03;
}
/* The playhead is drawn here rather than left to the input's own thumb, which stands a half-thumb in
   from each end and so never sits over the fill it ends. Seen only while the bar is being
   reached for, as on the video sites. */
.seek-dot {
  position: absolute;
  top: 50%;
  left: 0;
  width: 13px;
  height: 13px;
  margin: -6.5px 0 0 -6.5px;
  border-radius: 50%;
  background: #f03;
  transform: scale(0);
  transition: transform 0.1s ease;
  pointer-events: none;
}
.seek-track:hover .seek-dot,
.seek-track:has(:focus-visible) .seek-dot {
  transform: scale(1);
}
/* The input takes the whole bar and every gesture on it, and draws nothing: a zero-width thumb, so
   that a position along the input is the same position along the segments. */
.seek-track #seek {
  position: relative;
  flex: 1;
  width: 100%;
  min-width: 0;
  height: 100%;
  margin: 0;
  padding: 0;
  opacity: 0;
  appearance: none;
  cursor: pointer;
  /* A drag along the bar is the bar's, and a drag across it is still the page's scroll. */
  touch-action: pan-y;
}
.seek-track #seek::-webkit-slider-thumb {
  appearance: none;
  width: 0;
  height: 100%;
}
.seek-track #seek::-moz-range-thumb {
  width: 0;
  height: 100%;
  border: 0;
}
/* Over the bar, and transparent to the pointer: the marks are for the keyboard and for the
   accessibility tree; the segments are what shows. */
.milestone-marks[hidden] {
  display: none;
}
.milestone-marks {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  bottom: 0;
  pointer-events: none;
}
.milestone-mark {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 10px;
  padding: 0;
  transform: translateX(-50%);
  border: none;
  background: none;
  pointer-events: none;
  color: inherit;
  font: inherit;
  opacity: 0;
}
/* Said, not hidden until pointed at like a milestone: these are the only sign on the bar that a witness spoke of that instant. */
.cited-marks {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.cited-mark {
  position: absolute;
  top: 50%;
  width: 18px;
  height: 18px;
  padding: 0;
  display: grid;
  place-items: center;
  transform: translate(-50%, -50%);
  border: 1px solid rgba(0, 0, 0, .55);
  border-radius: 50%;
  background: #fc3;
  color: #1a1a1a;
  pointer-events: auto;
  cursor: pointer;
}
.cited-mark svg {
  width: 12px;
  height: 12px;
  stroke-width: 2;
}
.cited-mark:hover, .cited-mark:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 1px;
}
.milestone-mark:focus-visible {
  opacity: 1;
  outline: 2px solid #fff;
}
/* What the pointer is over: the moment's picture, its name, its time — above the bar, following
   the pointer and kept inside the picture. */
.seek-preview {
  width: 244px;
  position: absolute;
  bottom: 100%;
  left: 0;
  margin-bottom: 0.6em;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.2em;
  max-width: 100%;
  color: #fff;
  font-size: 0.85em;
  text-align: center;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.9);
  pointer-events: none;
}
.seek-preview[hidden],
.seek-preview-canvas[hidden] {
  display: none;
}
.seek-preview-canvas {
  width: 240px;
  height: auto;
  border: 2px solid #fff;
  border-radius: 6px;
  background: #000;
}
/* Until the first picture has been drawn there is nothing to show: its frame stays, so that the
   preview does not jump when the picture arrives. */
.seek-preview-canvas:not([data-ready]) {
  visibility: hidden;
}
/* The time and the moment's sentence on one line, on one shape, the sentence cut short with an
   ellipsis at the width of the picture rather than wrapped. */
.seek-preview-caption {
  display: flex;
  gap: 0.6em;
  align-items: baseline;
  max-width: 100%;
  box-sizing: border-box;
  padding: 0.35em 0.9em;
  border-radius: 1.2em;
  background: rgba(0, 0, 0, 0.55);
  text-shadow: none;
  white-space: nowrap;
}
.seek-preview-time {
  flex: 0 0 auto;
  font-weight: 400;
  font-variant-numeric: tabular-nums;
}
.seek-preview-title {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}
.seek-preview-title:empty {
  display: none;
}
.playback-flash {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 64px;
  height: 64px;
  margin: -32px 0 0 -32px;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.55);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
  opacity: 0;
  z-index: 3;
}
.playback-flash svg {
  width: 34px;
  height: 34px;
}
.playback-flash.flashing {
  animation: playback-flash 0.6s ease-out;
}
@keyframes playback-flash {
  from { opacity: 1; transform: scale(0.8); }
  to { opacity: 0; transform: scale(1.5); }
}
@media (prefers-reduced-motion: reduce) {
  @keyframes playback-flash {
    from { opacity: 1; }
    to { opacity: 0; }
  }
}
.milestone-caption {
  padding: 0 0.8em 0.35em;
  color: #fff;
  font-size: 0.85em;
  text-align: center;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.9);
  pointer-events: none;
}
/* Same trap as .toolbar.hidden above and .context-menu[hidden] in the editor: a class that sets
   its own display outranks the UA sheet's [hidden]. */
.milestone-caption[hidden] {
  display: none;
}
.stage.caption-held .milestone-caption {
  visibility: hidden;
}
/* The same hold takes the controls too: behind the loader there is nothing to play, pause or seek (the
   clock is held), and on a phone, where they are always shown, they covered its "this is a
   simulation". They come with the first frame. visibility, not display: the fit that folds the buttons
   measures them. The map of where the observer stood too: the cover picture is laid over the frame alone, and a map in a corner of a stage wider
   than the frame stood half under it and half out beside it (McMinnville's, the lens ghosts'). */
.stage.controls-held .toolbar,
.stage.controls-held .corner-buttons,
.stage.controls-held .observer-map-panel,
.stage.controls-hidden :is(.auto-hide, .observer-map-panel, .references-menu, .video-options) {
  visibility: hidden;
}
/* U hides the bar even while hovered. Give the caption its space immediately,
   keeping just the same bottom padding as when the bar folds away on idle. */
.stage.controls-hidden .toolbar {
  height: 0;
  overflow: hidden;
}
.milestone-caption b {
  font-weight: 700;
}
/* The words alone take the pointer, not the line they are centred on: beside them, a drag still turns the view. */
.stage.caption-selectable .milestone-caption > * {
  pointer-events: auto;
  -webkit-user-select: text;
  user-select: text;
  cursor: text;
}
/* A recording not played yet says a click plays it, as a video under its cover does — see UfoElement.updateStartState. An editor's
   own cursor (data-cursor) still wins. */
.stage.unstarted #canvas:not([data-cursor]),
.stage.minified #canvas:not([data-cursor]) {
  cursor: pointer;
}
/* A thumbnail (see MINIFIED_ATTRIBUTE): none of a player's controls, only its own three. */
.mini-bar,
.mini-remaining,
.mini-mute {
  display: none;
}
.stage.minified .toolbar,
.stage.minified .corner-buttons,
.stage.minified .player-title,
.stage.minified .issues,
.stage.minified .milestone-caption,
.stage.minified .playback-flash,
.stage.minified .observer-map-panel {
  display: none !important;
}
.stage.minified .mini-bar {
  display: block;
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 14px;
  cursor: pointer;
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.15s;
  z-index: 3;
}
.mini-track {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 3px;
  background: rgba(255, 255, 255, 0.3);
  transition: height 0.1s;
}
/* Hovered, the line along the edge becomes a timeline to drag, as on the video sites: inset from the edges, with a handle at the
   position (see UfoElement's mini bar). */
.stage.minified:hover .mini-bar {
  height: 26px;
}
.stage.minified:hover .mini-track {
  left: 12px;
  right: 12px;
  bottom: 10px;
  height: 4px;
  border-radius: 2px;
}
.mini-dot {
  display: none;
  position: absolute;
  top: 50%;
  left: 0;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #f00;
  transform: translate(-50%, -50%);
}
.stage.minified:hover .mini-dot {
  display: block;
}
.mini-bar:hover .mini-dot,
.mini-bar.scrubbing .mini-dot {
  width: 14px;
  height: 14px;
}
/* The position being dragged to, over the handle. */
.mini-scrub-time {
  position: absolute;
  bottom: 12px;
  transform: translateX(-50%);
  color: #fff;
  font-size: 12px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.9);
  white-space: nowrap;
  pointer-events: none;
}
.mini-scrub-time[hidden] {
  display: none;
}
/* Above the timeline while it is there. */
.stage.minified:hover .mini-remaining {
  bottom: 26px;
}
.mini-played {
  height: 100%;
  width: 0;
  background: #f00;
}
.stage.minified .mini-remaining {
  display: block;
  position: absolute;
  right: 6px;
  bottom: 8px;
  padding: 1px 4px;
  border-radius: 4px;
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
  font-size: 12px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  line-height: 1.4;
  pointer-events: none;
  z-index: 3;
}
.stage.minified .mini-mute:not([hidden]) {
  display: flex;
  align-items: center;
  justify-content: center;
  position: absolute;
  top: 6px;
  right: 6px;
  width: 32px;
  height: 32px;
  padding: 6px;
  border: none;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
  cursor: pointer;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.15s;
  z-index: 3;
}
.stage.minified .mini-mute svg {
  width: 100%;
  height: 100%;
}
.stage.minified:hover .mini-bar,
.stage.minified:not(.paused) .mini-bar,
/* Once played, the bar stays under the cover, saying how far the reader got, as on the video sites. */
.stage.minified:not(.unstarted) .mini-bar,
.stage.minified:hover .mini-mute:not([hidden]) {
  opacity: 1;
}
/* Only while hovered: at rest a click anywhere on the thumbnail, its bar included, is the page's. */
.stage.minified:hover .mini-bar,
.stage.minified:hover .mini-mute:not([hidden]) {
  pointer-events: auto;
}
/* Only where there is a hover to speak of: a touch screen keeps ":hover" on whatever was touched last,
   and a focus ring on the button just tapped — either would keep the controls over the picture for
   ever after a tap, where they are meant to go after a few seconds (see UfoElement.revealControls). */
@media (hover: hover) {
  /* A keyboard user must still see the focused control. The canvas itself can have
     :focus-visible after F, and must not keep the controls up. Leave open menus in place. */
  .stage:not(.fullscreen-idle):is(:hover, :has(:focus-visible)) .auto-hide,
  .stage.fullscreen-idle:has(.auto-hide :focus-visible, [aria-expanded="true"]) .auto-hide {
    opacity: 1;
    pointer-events: auto;
  }
  .stage:not(.fullscreen-idle):is(:hover, :has(:focus-visible)) .toolbar.auto-hide,
  .stage.fullscreen-idle:has(.auto-hide :focus-visible, [aria-expanded="true"]) .toolbar.auto-hide {
    grid-template-rows: 1fr;
  }
  .stage:not(.fullscreen-idle):is(:hover, :has(:focus-visible)) .toolbar.auto-hide .toolbar-inner,
  .stage.fullscreen-idle:has(.auto-hide :focus-visible, [aria-expanded="true"]) .toolbar.auto-hide .toolbar-inner {
    overflow: visible;
  }
}
/* No hover on a touch screen: the controls are there while paused, and after a touch while playing
   (see UfoElement.revealControls); playing untouched, the picture is all there is. */
@media (hover: none) {
  .auto-hide {
    opacity: 0;
    pointer-events: none;
  }
  .toolbar.auto-hide {
    grid-template-rows: 0fr;
  }
  .toolbar.auto-hide .toolbar-inner {
    overflow: hidden;
  }
  .stage.paused:not(.quiet) .auto-hide,
  .stage.touched .auto-hide {
    opacity: 1;
    pointer-events: auto;
  }
  .stage.paused:not(.quiet) .toolbar.auto-hide,
  .stage.touched .toolbar.auto-hide {
    grid-template-rows: 1fr;
  }
  .stage.paused:not(.quiet) .toolbar.auto-hide .toolbar-inner,
  .stage.touched .toolbar.auto-hide .toolbar-inner {
    overflow: visible;
  }
}
/* The title of what is played, over a fade from the top edge so that it reads on any picture, as on a video
   site. It stays clear of the corner's own buttons on the right, and of the warning sign when there is one. */
.player-title {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  padding: 0.7em 6em 1.6em 0.9em;
  color: #fff;
  font-size: 1.05em;
  font-weight: 600;
  line-height: 1.25;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.9);
  background: linear-gradient(to bottom, rgba(0, 0, 0, 0.6), rgba(0, 0, 0, 0));
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  /* A label never takes the pointer, whatever else says so: it spans the whole width of the top, over the corner of the observer's map, and the rule that
     gives the controls over the picture their pointer while it is hovered (more specific than this) gave it too. The pointer that went
     under the title left the map, and its zoom buttons went with it, before it could reach them. */
  pointer-events: none !important;
  z-index: 2;
}
.player-title[hidden] {
  display: none;
}
.stage:has(.issues:not([hidden])) .player-title {
  padding-left: 3.2em;
}
.issues {
  position: absolute;
  top: 0.4em;
  left: 0.4em;
  max-width: calc(100% - 0.8em);
  font-size: 0.85em;
}
/* Same trap as .corner-buttons button[hidden]: a class setting display outranks the UA [hidden]. */
.issues[hidden], .issues-panel[hidden] {
  display: none;
}
.issues button {
  border: none;
  border-radius: 3px;
  padding: 0.25em 0.5em;
  cursor: pointer;
  font: inherit;
  background: rgba(0, 0, 0, 0.6);
  color: #ffc857;
}
.issues button:hover, .issues button:focus-visible {
  background: rgba(0, 0, 0, 0.8);
}
/* The player's own panels are dark whatever the page is, and so are the controls on them: drawn for a light page, an unticked box was a
   plain white square, which a reader took for a bullet and not for a switch (Opera, issue 1). */
.viewing-menu, .references-menu, .video-options {
  color-scheme: dark;
}
.viewing-menu input[type="checkbox"], .references-menu input[type="checkbox"], .video-options input[type="checkbox"] {
  flex: none;
  width: 1.15em;
  height: 1.15em;
  margin: 0;
  accent-color: #f03;
  cursor: pointer;
}
/* A box's line is a single target, clicked rather than selected. */
.viewing-row:has(input[type="checkbox"]), .references-menu .reference-row label, .video-options label:not(.disabled):has(input[type="checkbox"]) {
  cursor: pointer;
  user-select: none;
  -webkit-user-select: none;
}
.references-menu {
  position: fixed;
  z-index: 40;
  box-sizing: border-box;
  max-width: min(22em, calc(100vw - 1em));
  max-height: 60vh;
  overflow: auto;
  padding: 0.5em 0.7em;
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.88);
  color: #fff;
  font-size: 0.85rem;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.5);
}
.references-menu[hidden] {
  display: none;
}
.references-menu .reference-row {
  display: grid;
  grid-template-columns: 1fr 6em;
  align-items: center;
  gap: 0.6em;
  padding: 0.25em 0;
}
.references-menu .reference-row label {
  display: flex;
  align-items: center;
  gap: 0.5em;
  min-width: 0;
  cursor: pointer;
}
.references-menu .reference-row label span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.references-menu input[type="range"] {
  width: 100%;
  margin: 0;
  accent-color: #f03;
}
.model-failures {
  position: absolute;
  top: 2.6em;
  left: 50%;
  transform: translateX(-50%);
  box-sizing: border-box;
  max-width: calc(100% - 0.8em);
  padding: 0.5em 0.8em;
  border-radius: 3px;
  background: rgba(0, 0, 0, 0.82);
  color: #ff8a80;
  font-size: 0.85em;
  line-height: 1.3;
  z-index: 3;
}
.model-failures[hidden], .model-failures button[hidden] {
  display: none;
}
.model-failures ul {
  margin: 0;
  padding: 0;
  list-style: none;
}
.model-failures li + li {
  margin-top: 0.2em;
}
.model-failures button {
  margin-top: 0.4em;
  border: 1px solid rgba(255, 255, 255, 0.5);
  border-radius: 3px;
  padding: 0.2em 0.7em;
  cursor: pointer;
  font: inherit;
  background: transparent;
  color: #fff;
}
.model-failures button:hover, .model-failures button:focus-visible {
  background: rgba(255, 255, 255, 0.15);
}
.issues-panel {
  margin-top: 0.3em;
  padding: 0.5em 0.8em;
  max-height: 14em;
  overflow: auto;
  border-radius: 3px;
  background: rgba(0, 0, 0, 0.82);
  color: #fff;
}
.issues-panel p {
  margin: 0 0 0.4em;
  color: #ffc857;
}
.issues-panel ul {
  margin: 0;
  padding-left: 1.1em;
}
.issues-panel li {
  margin: 0.2em 0;
  overflow-wrap: anywhere;
}
.corner-buttons {
  position: absolute;
  top: 0.4em;
  right: 0.4em;
  display: flex;
  gap: 0.3em;
}
/* Same trap as .toolbar.hidden and .milestone-caption[hidden]: a class or rule that sets its own
   display outranks the UA sheet's [hidden], and both of these are hidden for the recordings that
   have nothing for them to show — no coordinates, or no named moment. */
.corner-buttons button[hidden],
.corner-buttons input[hidden] {
  display: none;
}
/* The picture slider sits in the row like a button, at a button's height, and no wider than a
   thumb can be dragged with any precision. */
.corner-buttons input[type="range"] {
  width: 5.5em;
  height: 1.8em;
  margin: 0;
  padding: 0 0.3em;
  border-radius: 3px;
  background: rgba(0, 0, 0, 0.55);
  accent-color: #39f;
}
.corner-buttons button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.8em;
  height: 1.8em;
  padding: 0;
  border: none;
  border-radius: 3px;
  cursor: pointer;
  font-size: 1em;
  line-height: 1;
  /* A light veil rather than a dark square: these sit ON the picture, so the less of it they cover
     the better — just enough shade for the white glyph to read on a pale sky, deepening under the
     pointer, which is when a reader actually needs to find it. */
  background: rgba(0, 0, 0, 0.22);
  color: rgba(255, 255, 255, 0.9);
  transition: opacity 0.15s ease, background-color 0.15s ease;
}
/* Lit while on, as every switch is: filled, here over the picture, in a blue its white glyph reads on. */
.corner-buttons button[aria-pressed="true"] {
  background: rgba(51, 120, 220, 0.75);
}
/* In the picture's top-right corner, which the playback bar leaves free. A share of the stage
   rather than a fixed pixel size, so it stays the same fraction of the picture in a 320 px embed and in fullscreen — but
   floored, since a map too small to tell a road from a wash is not worth the tiles it costs. */
.observer-map-panel {
  position: absolute;
  /* Over the marks laid on the picture (the horizon, the points of the compass, see SceneFieldOverlay), which pass behind it. */
  z-index: 1;
  top: 0.4em;
  /* Whoever lays buttons of its own down that side moves it clear of them: its north mark is pressed. */
  right: var(--observer-map-right, 0.4em);
  width: clamp(140px, 30%, 280px);
  aspect-ratio: 1;
  border: 1px solid rgba(255, 255, 255, 0.35);
  border-radius: 3px;
  overflow: hidden;
  background: rgba(0, 0, 0, 0.55);
  /* Its marks answer the pointer: hovering one names it, clicking one goes to it — a named moment
     is an instant, everything else is a place to turn and look at. Closing it is the button that
     opened it, which is where a reader looks for it anyway. */
}
.observer-map-panel[hidden] {
  display: none;
}
/* Under the corner's buttons when there are any — the fullscreen button, when the playback bar is
   hidden (see UfoElement.showToolbar). */
.stage:has(.corner-buttons > :not([hidden])) .observer-map-panel {
  top: 2.7em;
}
/* Out of the phenomenon's way — see UfoElement.keepObserverMapClear. The corner it normally sits in
   is the emptiest part of most of these skies, which is exactly why it is there; when it is not,
   the recording wins and the map moves. */
.observer-map-panel.subject-overlap {
  visibility: hidden;
  pointer-events: none;
}
.observer-map-panel.on-the-left {
  right: auto;
  left: 0.4em;
}
.observer-map-panel canvas {
  display: block;
  width: 100%;
  height: 100%;
  /* The wheel and a drag belong to the map, not to the page scrolling or the browser panning. */
  touch-action: none;
}
.observer-map-panel canvas.dragging {
  cursor: grabbing;
}
/* Top left, clear of the north arrow on the right and the scale along the bottom. Shown while the
   map is hovered, like every other control laid over a picture. */
.map-zoom {
  position: absolute;
  top: 4px;
  left: 4px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.map-zoom button {
  width: 1.5em;
  height: 1.5em;
  padding: 0;
  border: 1px solid rgba(255, 255, 255, 0.4);
  border-radius: 3px;
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
  font-size: 0.85em;
  line-height: 1;
  cursor: pointer;
}
.map-zoom button[hidden],
.map-backdrop[hidden] {
  display: none;
}
/* Between the zoom buttons and the north arrow. */
.map-backdrop {
  position: absolute;
  top: 4px;
  left: calc(4px + 1.8em);
  max-width: calc(100% - 5em);
  height: 1.7em;
  padding: 0 0.2em;
  border: 1px solid rgba(255, 255, 255, 0.4);
  border-radius: 3px;
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
  font: inherit;
  font-size: 0.75em;
  cursor: pointer;
}
.map-backdrop option {
  background: #222;
  color: #fff;
}
@media (hover: hover) {
  .map-zoom,
  .map-backdrop {
    opacity: 0;
  }
  .observer-map-panel:hover :is(.map-zoom, .map-backdrop),
  .observer-map-panel:has(:focus-visible) :is(.map-zoom, .map-backdrop) {
    opacity: 1;
  }
}
/* The buttons under the bar, each on a translucent dark shape — over the picture, never a panel of
   their own — and the fewer of the picture they cover the better. */
.controls {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5em;
}
.controls-left,
.controls-right {
  display: flex;
  align-items: center;
  gap: 0.4em;
  min-width: 0;
}
.controls-right {
  margin-left: auto;
  padding: 0.25em 0.3em;
  border-radius: 1.3em;
  background: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(4px);
}
.controls button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  min-width: 2.1em;
  height: 2.1em;
  padding: 0 0.3em;
  border: none;
  border-radius: 1.05em;
  cursor: pointer;
  font-size: 1em;
  line-height: 1;
  background: transparent;
  color: rgba(255, 255, 255, 0.92);
  transition: background-color 0.15s ease;
}
/* What a film is made with, over the picture above the button that opens it (see VideoButton). Its own type, as
   a tooltip's: nothing it says is the page's. */
.video-options {
  position: absolute;
  right: 0.6em;
  bottom: 3.6em;
  z-index: 6;
  display: grid;
  gap: 0.5em;
  min-width: 13em;
  padding: 0.8em 0.9em;
  border-radius: 0.7em;
  background: rgba(16, 18, 22, 0.94);
  color: rgba(255, 255, 255, 0.94);
  font: 400 13px/1.3 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.45);
}
.video-options[hidden] {
  display: none;
}
.video-options label {
  display: flex;
  align-items: center;
  gap: 0.5em;
  cursor: pointer;
}
.video-options label.disabled {
  opacity: 0.45;
  cursor: default;
}
.video-options .video-size {
  flex-direction: column;
  align-items: stretch;
  gap: 0.25em;
}
.video-options select {
  font: inherit;
  padding: 0.25em 0.35em;
  border-radius: 0.35em;
  border: 1px solid rgba(255, 255, 255, 0.25);
  background: rgba(255, 255, 255, 0.08);
  color: inherit;
}
.video-options .video-bound {
  display: flex;
  align-items: center;
  gap: 0.5em;
}
.video-options .video-bound label {
  flex: 1;
  justify-content: space-between;
}
.video-options .video-bound input {
  width: 5.5em;
  font: inherit;
  font-variant-numeric: tabular-nums;
  padding: 0.2em 0.35em;
  border-radius: 0.35em;
  border: 1px solid rgba(255, 255, 255, 0.25);
  background: rgba(255, 255, 255, 0.08);
  color: inherit;
}
.video-options .video-bound input::placeholder {
  color: rgba(255, 255, 255, 0.5);
}
.video-options .video-bound input[aria-invalid="true"] {
  border-color: #ff6b6b;
}
.video-options .video-here {
  padding: 0.2em 0.55em;
  border: 1px solid rgba(255, 255, 255, 0.25);
  border-radius: 0.35em;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.video-options .video-here:hover,
.video-options .video-here:focus-visible {
  background: rgba(255, 255, 255, 0.12);
}
.video-options .video-start:disabled {
  opacity: 0.45;
  cursor: default;
}
.video-options .video-start {
  margin-top: 0.2em;
  padding: 0.45em 0.8em;
  border: none;
  border-radius: 0.45em;
  background: #e8eaed;
  color: #111;
  font: 600 13px/1 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  cursor: pointer;
}
.video-options .video-start:hover,
.video-options .video-start:focus-visible {
  background: #fff;
}
/* The kit for a video generator: made from the same options as the film, and second to it (see VideoButton). */
.video-options .video-kit {
  padding: 0.4em 0.8em;
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 0.45em;
  background: transparent;
  color: inherit;
  font: 500 12px/1.2 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  cursor: pointer;
}
.video-options .video-kit:hover,
.video-options .video-kit:focus-visible {
  background: rgba(255, 255, 255, 0.12);
}
.video-options .video-kit:disabled {
  opacity: 0.45;
  cursor: default;
}
.video-options .video-kit[hidden] {
  display: none;
}
/* A film being made shows how far it has got in place of its glyph (see VideoButton). */
.controls button.filming {
  min-width: 3.6em;
  font-size: 0.8em;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.controls .round {
  min-width: 2.6em;
  height: 2.6em;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(4px);
}
/* One hover for every button, on whatever it stands on: a veil a little lighter than the shape it is
   laid over, kept within it — the pill's buttons have a little padding of their own for it to fill. */
.controls button:hover,
.controls button:focus-visible,
.time-pill.switchable:hover,
.time-pill.switchable:focus-visible,
.corner-buttons button:hover,
.corner-buttons button:focus-visible {
  background-image: linear-gradient(rgba(255, 255, 255, 0.2), rgba(255, 255, 255, 0.2));
  color: #fff;
}
/* Lit, it stays its blue under the pointer: its glyph changes instead. */
.corner-buttons button[aria-pressed="true"]:is(:hover, :focus-visible) { background-image: none; color: #bfe0ff; }
/* A player with no room for everything (see UfoElement.fitControls): the buttons fold behind a
   chevron, the fullscreen button staying in sight; unfolded, they take the row over from the play
   button, the sound and the time, which come back when it is folded again. */
.controls-more {
  display: none !important;
}
.controls.narrow .controls-more {
  display: inline-flex !important;
}
.controls.narrow:not(.more-open) .controls-right > :not(.controls-more):not(#fullscreen) {
  display: none !important;
}
.controls.narrow.more-open .controls-left {
  display: none;
}
/* The opacity slider is the widest thing in the row: a little shorter where there is little room. It
   is folded with the other buttons, and there when they are unfolded — never dropped, since on a
   phone there is no other way to reach it. */
.controls.narrow #reference-opacity {
  width: 4em;
}
/* Unfolded, the buttons still may not all fit a very small player: the pill then scrolls sideways,
   its scrollbar out of sight, rather than run out of the picture. */
.controls.narrow.more-open .controls-right {
  max-width: 100%;
  overflow-x: auto;
  scrollbar-width: none;
}
.controls.narrow.more-open .controls-right::-webkit-scrollbar {
  display: none;
}
/* Further steps of the same fit: the length of the recording goes from the time, then the sound. */
.controls.nomoments .moments {
  display: none;
}
.controls.compact .time-separator,
.controls.compact #time-end {
  display: none;
}
.controls.tiny .volume {
  display: none;
}
/* A toggle that is on says so by its glyph, solid where it was an outline — see PlayerIcons. */
.controls button svg {
  display: block;
}
/* Same trap as .corner-buttons: a display of its own outranks the UA sheet's [hidden]. */
.controls button[hidden],
.controls input[hidden] {
  display: none;
}
/* The pictures' opacity slider, beside its button: a thumb's width, no more, and never the seek
   bar's own stretch. */
.controls #reference-opacity {
  flex: 0 0 auto;
  width: 5.5em;
  margin: 0;
  accent-color: #f03;
}
.controls button:disabled {
  cursor: default;
  opacity: 0.4;
}
.time-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.3em;
  padding: 0 0.9em;
  height: 2.6em;
  border-radius: 1.3em;
  background: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(4px);
  color: #fff;
  font-variant-numeric: tabular-nums;
  font-size: 0.9em;
  white-space: nowrap;
}
.time-pill.switchable {
  cursor: pointer;
}
.time-label {
  text-align: center;
}
/* The moment picker: the current moment's name on a shape of its own, after the time, and the list it
   opens above the row. */
.moments[hidden] {
  display: none;
}
.controls .moments-button {
  display: inline-flex;
  align-items: center;
  gap: 0.2em;
  max-width: 11em;
  height: 2.6em;
  padding: 0 0.8em 0 1em;
  border: none;
  border-radius: 1.3em;
  background: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(4px);
  color: #fff;
  font: inherit;
  font-size: 0.9em;
  cursor: pointer;
}
.controls .moments-button:hover,
.controls .moments-button:focus-visible {
  background-image: linear-gradient(rgba(255, 255, 255, 0.2), rgba(255, 255, 255, 0.2));
}
.moments-button svg {
  flex: 0 0 auto;
}
.moments-current {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.moments-menu {
  position: absolute;
  left: 0;
  bottom: 100%;
  z-index: 4;
  margin: 0 0 0.4em;
  padding: 0.3em;
  list-style: none;
  width: max-content;
  max-width: min(24em, 100%);
  max-height: 14em;
  overflow-y: auto;
  border-radius: 0.8em;
  background: rgba(20, 20, 20, 0.92);
  backdrop-filter: blur(6px);
  color: #fff;
  font-size: 0.9em;
}
.moments-menu[hidden] {
  display: none;
}
/* The display settings (see ViewingMenu), over the right end of the row as the moments are over its left. */
.viewing-menu {
  position: absolute;
  right: 0;
  bottom: 100%;
  z-index: 4;
  display: flex;
  flex-direction: column;
  gap: 0.6em;
  margin: 0 0 0.4em;
  padding: 0.7em 0.9em;
  width: max-content;
  max-width: min(22em, 100%);
  border-radius: 0.8em;
  background: rgba(20, 20, 20, 0.92);
  backdrop-filter: blur(6px);
  color: #fff;
  font-size: 0.9em;
}
.viewing-menu[hidden] {
  display: none;
}
.viewing-row {
  display: flex;
  align-items: center;
  gap: 0.5em;
  white-space: nowrap;
}
.viewing-row:has(input:disabled, select:disabled) {
  opacity: 0.55;
}
.viewing-row input[type="number"] {
  font-size: 13px;
}
.viewing-note {
  margin: 0;
  max-width: 22em;
  line-height: 1.35;
  opacity: 0.8;
  white-space: normal;
}
.viewing-note[hidden] {
  display: none;
}
/* Buttons of the row's own kind are shaped for icons (a fixed height, a round corner): the list's are
   lines of text. */
.controls .moments-menu button {
  display: block;
  flex: none;
  width: 100%;
  min-width: 0;
  height: auto;
  padding: 0.5em 0.8em;
  border: none;
  border-radius: 0.5em;
  background: none;
  color: inherit;
  font: inherit;
  line-height: 1.3;
  text-align: left;
  cursor: pointer;
}
.controls .moments-menu button:hover,
.controls .moments-menu button:focus-visible {
  background: rgba(255, 255, 255, 0.18);
}
.controls .moments-menu button[aria-current="true"] {
  background: rgba(255, 255, 255, 0.1);
  font-weight: 600;
}
/* The position, a little heavier than the length it is read against. */
#time-start {
  font-weight: 600;
}
/* The dark shape is the component's, not the button's: it is what grows when the slider unfolds, so
   the slider is on it instead of hanging out of the button's circle over the picture. */
.volume {
  display: flex;
  align-items: center;
  border-radius: 1.3em;
  background: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(4px);
}
.controls .volume .round {
  background: transparent;
  backdrop-filter: none;
}
/* Folded until the pointer is over the button or the slider, or the keyboard is on either. */
.volume input[type="range"] {
  width: 0;
  min-width: 0;
  margin: 0;
  opacity: 0;
  accent-color: #fff;
  transition: width 0.15s ease, margin 0.15s ease, opacity 0.15s ease;
}
.volume:has(:focus-visible) input[type="range"] {
  width: 4.5em;
  margin: 0 0.6em 0 0.3em;
  opacity: 1;
}
/* Unfolded by hovering ONLY where there is a hover. On a touch screen the first tap on a control whose
   :hover rule changes the page is taken for the hover and does nothing else — which was the mute button
   asking for two taps. There the slider is unfolded by the controls being shown at all (a touch brought
   them), and the tap on the button is the click it is. */
@media (hover: hover) {
  .volume:hover input[type="range"] {
    width: 4.5em;
    margin: 0 0.6em 0 0.3em;
    opacity: 1;
  }
}
@media (hover: none) {
  .stage.touched .volume input[type="range"],
  .stage.paused:not(.quiet) .volume input[type="range"] {
    width: 4.5em;
    margin: 0 0.6em 0 0.3em;
    opacity: 1;
  }
}
.time-separator {
  opacity: 0.75;
}
/* A small picture — a catalogue card, a sidebar embed. The map is not offered there: at this size
   it would be too small to read and would cover most of the sky it is meant to explain, and its
   button is what pushed the playback bar's last controls out of the picture. The bar itself
   tightens so what remains fits, and folds what still does not (see UfoElement.fitControls).
   The stage is the container (see .stage). */
@container (max-width: 420px) {
  #observer-map,
  .observer-map-panel {
    display: none !important;
  }
  .toolbar {
    padding: 0 0.35em 0.3em;
  }
  .controls-left,
  .controls-right {
    gap: 0.15em;
  }
  .time-pill {
    padding: 0 0.6em;
  }
}
.tooltip {
  position: absolute;
  z-index: 1;
  padding: 0.2em 0.5em;
  background: rgba(0, 0, 0, 0.7);
  color: #fff;
  font-family: sans-serif;
  font-size: 0.85em;
  border-radius: 3px;
  pointer-events: none;
  /* A name on one line; a longer saying (Alt held, see UfoElement.shapeDetail) wraps rather than leaving the stage. */
  width: max-content;
  max-width: min(26em, calc(100% - 8px));
}
`
