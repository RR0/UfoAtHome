import { EditorTheme } from "./EditorTheme.js"
import { SightingHypotheses } from "./SightingHypotheses.js"
import { SummaryDescription } from "./SummaryDescription.js"
import { WitnessMenu } from "./WitnessMenu.js"
export const html = `
<div class="toolbar" id="toolbar" hidden>
  <!-- The case this account belongs to, when it was read from one: an observation of a case is shown in its frame, not as a lone
       recording (the info panel also lists it, but behind a button nobody opens to find out where they are). -->
  <slot name="case-item-title"></slot>
  <span id="case-of" class="case-of" hidden></span>
  <span id="account" class="account">
    <span id="account-prefix"></span>
    <span id="observer-text"></span><select id="observer" aria-labelledby="account-prefix" hidden></select>
  </span>
  <!-- What to replay the account with: the raw account, the observer's own reading of it, or an
       analyst's from the case (see InterpretationJson). Only there when there is a choice. -->
  <label id="interpretation-choice" class="interpretation-choice" hidden>
    <span id="interpretation-label"></span> <select id="interpretation"></select>
  </label>
  <!-- The playback layer's own toggles, taken out of the picture and put here — see
       UfoElement.hostControls. -->
  <span id="scene-controls" class="scene-controls">
    <!-- Whether the account is shown beside the interpretation on show, as outlines, and
         measured against it — see SceneElement.compareAccount. Only while an interpretation is. -->
    <button id="compare-account" type="button" aria-pressed="false" hidden>◌</button>
  </span>
  <!-- The way into this very observation in the online editor, where what the recording does not
       say shows as missing. Beside "?" rather than inside its panel, which is where it used to hide
       behind the version link. Hidden for a recording with no address (set by script, pasted),
       which the editor could not open. -->
  <a id="edit-link" class="edit-link" target="_blank" rel="noopener" hidden><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M11.3 1.3a1 1 0 0 1 1.4 0l2 2a1 1 0 0 1 0 1.4l-8.5 8.5-3.4.9.9-3.4 8.6-8.4Zm-7 9.2-.5 1.7 1.7-.5 6.9-6.9-1.2-1.2-6.9 6.9Z" fill="currentColor"/></svg></a>
  <!-- Turns the strip of what the recording states on and off, beside the way into the editor and the panel: it was behind the panel,
       which is one place too far for something a reader turns on while watching (dicté). -->
  <button id="labels-button" class="info-btn" type="button" aria-pressed="false"><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="3.1" cy="4.2" r="1.1" fill="currentColor" stroke="none"/><circle cx="3.1" cy="8" r="1.1" fill="currentColor" stroke="none"/><circle cx="3.1" cy="11.8" r="1.1" fill="currentColor" stroke="none"/><path d="M6.4 4.2h7.1M6.4 8h7.1M6.4 11.8h4.5"/></svg></button>
  <button id="info-button" class="info-btn" type="button" aria-expanded="false"><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><circle cx="8" cy="3.6" r="1.4" fill="currentColor"/><path d="M6 6.5h3v6h1.5V14h-4.5v-1.5H7.5V8H6Z" fill="currentColor"/></svg></button>
  <div id="info-panel" class="info-panel" hidden>
    <button id="info-close" class="info-close" type="button">×</button>
    <section>
      <h3 id="info-observation-heading"></h3>
      <dl id="info-observation-list" class="info-dl"></dl>
    </section>
    <!-- Both fold-out blocks sit ABOVE the footer, never after it: the footer is sticky to the
         panel's bottom edge, so anything following it in the flow opens underneath it — which is
         exactly how clicking Credits came to reveal a list nobody could see. -->
    <ul id="info-credits-list" class="info-ul" hidden></ul>
    <div class="info-footer">
      <a id="info-app-link" href="https://ufoathome.org" target="_blank" rel="noopener"></a>
      <span class="info-footer-actions">
        <button id="info-performance" class="info-credits-toggle" type="button"></button>
        <button id="info-credits-toggle" class="info-credits-toggle" type="button" aria-expanded="false"></button>
      </span>
    </div>
  </div>
</div>
<!-- Sharing the replay (see ShareDialogElement): the dialog is everyone's, what the replay lets its reader choose of it is slotted in. -->
<rr0-share-dialog id="share-dialog">
  <div slot="options">
    <!-- Only for a recording that is one of a case's: share the case (opening on one of its recordings) or one recording. -->
    <div id="share-scope-row" class="share-scope" hidden>
      <label><span id="share-scope-label"></span> <select id="share-scope"></select></label>
      <label id="share-opens-row"><span id="share-opens-label"></span> <select id="share-opens"></select></label>
    </div>
    <!-- How the shared replay opens. -->
    <fieldset id="share-replay-options" class="share-flags">
      <span class="share-start">
        <label><input id="share-start-on" type="checkbox"/> <span id="share-start-label"></span></label>
        <input id="share-start" class="share-start-input" type="number" min="0" step="1" value="0"/>
        <span id="share-start-unit">s</span>
      </span>
      <label><input id="share-opt-labels" type="checkbox" checked/> <span id="share-opt-labels-label"></span></label>
      <label><input id="share-opt-map" type="checkbox"/> <span id="share-opt-map-label"></span></label>
      <label><input id="share-opt-milestones" type="checkbox" checked/> <span id="share-opt-milestones-label"></span></label>
      <label><input id="share-opt-compare" type="checkbox"/> <span id="share-opt-compare-label"></span></label>
    </fieldset>
  </div>
</rr0-share-dialog>
<div id="ufo-slot"></div>
<!-- The interpretation's bodies against what the observer said, at the instant on show — see
     BodyConfrontation. Only while an interpretation is. -->
<div id="confrontation" class="confrontation" hidden>
  <span id="confrontation-heading" class="confrontation-heading"></span>
  <ul id="confrontation-list"></ul>
</div>
<!-- What the reading of the case on show was tested against, and what that gave (see ReadingVerdict): its verdict, then each finding. Only
     while a reading is, and one that has findings. -->
<div id="reading-findings" class="reading-findings" hidden>
  <button id="reading-chip" type="button" class="reading-chip" aria-expanded="false" aria-controls="reading-findings-list"><span class="dot"></span><span id="reading-verdict" class="reading-verdict"></span></button>
  <ul id="reading-findings-list" hidden></ul>
  <rr0-reading-sensitivity id="reading-sensitivity"></rr0-reading-sensitivity>
</div>
<!-- The variants the recording keeps (see InterpretationJson.variant): one chip a candidate, with
     its verdict, leading to it; and, while one is on show, each value it moves, the account's struck
     beside the variant's. The account itself never changes. -->
<div id="variant-chips" class="variant-chips" hidden></div>
<div id="variant-moved" class="variant-moved" hidden></div>
<!-- What this recording states, field by field, in the same words the editor uses for the same
     fields — the very same SightingSummary the editor shows under its own render. Off unless
     the page asks for it (show-labels) or the reader does (the info panel's own toggle): a player
     dropped into an article is there to be watched, and forty labels under it is a data sheet.
     Read-only here, unlike in the editor, where each one is a way back to its field. -->
<div id="param-summary" class="param-summary" hidden></div>
`

export const css = `${WitnessMenu.CSS}${EditorTheme.CHOICE_LABELS}
:host {
  color-scheme: light dark;
  display: block;
  font-family: sans-serif;
}
/* Normal document flow, above the canvas — unlike the video player's own toolbar (ufoTemplate.ts),
   this row itself never overlays the scene, so it needs none of that toolbar's hover/auto-hide
   dance: once there's something to show, it just stays visible like any other page content. Its
   own info panel (below) is the one thing that overlays — anchored to this row via
   position:relative — so opening it never shifts the canvas or the rest of the page. */
.toolbar {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.5em;
  /* On a phone the account's choice of observer, the interpretation and the buttons do not fit on
     one line: the ones that do not go to the next, rather than the first being squeezed to nothing. */
  flex-wrap: wrap;
  margin-bottom: 0.5em;
  /* Room for what a button draws OUTSIDE itself — the 2px outline of a pressed toggle, a focus
     ring. Flush against its host, that ring was cut off by any page that clips this element:
     ufoathome.org's own player wraps it in overflow:hidden, and so can any page it is embedded in. */
  padding: 3px 3px 0;
}
/* Inside a dossier this toolbar holds the byline too, given by the dossier (case-item-title). Keep the pickers
   when the list is put away, and the standalone player unchanged. */
:host([case-named][hide-pickers]) .toolbar {
  margin-bottom: 12px; padding: 0 0 12px; border-bottom: 1px solid color-mix(in srgb, currentColor 14%, transparent);
}
:host([case-named][hide-pickers]) .account { display: none; }
:host(:not([hide-pickers])) slot[name="case-item-title"] { display: none; }
slot[name="case-item-title"]::slotted(*) { flex: 1 1 9rem; min-width: 0; }
.case-of {
  /* Before the account's own name, dimmer than it: it says where this observation stands, the account says what it is. */
  min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; opacity: .75;
}
.case-of::after { content: "·"; padding: 0 .4em; opacity: .6; }
.account {
  /* Shrinks to what the buttons leave and then wraps, the choice of observer under its words: it was
     kept on one line and clipped to "Com…", with the choice itself out of reach, on a phone. */
  min-width: 0;
}
.account select {
  max-width: min(100%, 20em);
}
/* When there is no witness picker, still distinguish the name from the following reading label. */
.account:has(+ .interpretation-choice:not([hidden])) #observer-text {
  font-weight: 600;
  margin-inline-end: 0.5em;
}
/* The interpretation's name is long ("A straight, level flight 100 m up, in the plane fitted to…"), and
   the row has room: the choice takes what the account's own name and the buttons leave, instead of a
   cap that cut it after a dozen letters. */
.interpretation-choice {
  flex: 1 1 0;
  min-width: 12em;
  display: flex;
  align-items: center;
  gap: 0.4em;
  white-space: nowrap;
}
/* An author rule for display beats the hidden attribute: without this the label stayed laid out,
   192px of "Interpretation" and an empty-looking choice, on a recording that has no interpretation
   to choose, and on a phone squeezed the account's own choice of observer down to "Com…". */
.interpretation-choice[hidden] {
  display: none;
}
.interpretation-choice select {
  flex: 1 1 0;
  min-width: 0;
  text-overflow: ellipsis;
}
/* Keep the action buttons together on narrow screens, below the two choices. */
@media (max-width: 480px) {
  .interpretation-choice { flex-basis: 100%; min-width: 0; }
}
.confrontation {
  margin-top: 0.4em;
  font-size: 0.85em;
}
.confrontation ul {
  display: inline;
  margin: 0;
  padding: 0;
  list-style: none;
}
.confrontation li {
  display: inline;
  margin-left: 0.8em;
  font-variant-numeric: tabular-nums;
}
/* What the interpretation fails to reproduce. Red, and not struck through: a strike is kept for a
   observer's word the facts contradict, and here it is the interpretation that is at fault. */
.variant-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 0.5em;
}
.variant-chips[hidden], .variant-moved[hidden] {
  display: none;
}
.variant-chips button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 2px 10px;
  border: 1px solid color-mix(in srgb, currentColor 30%, transparent);
  border-radius: 999px;
  background: none;
  color: inherit;
  font: inherit;
  font-size: 0.85em;
  cursor: pointer;
}
/* What is pressed is lit as every switch of the reader is (see .info-btn[aria-pressed]), in the page's colours when it gives them. */
.variant-chips button[aria-pressed="true"] {
  border-color: var(--rr0-button-ring, var(--pop-on-border));
  background: var(--rr0-button-on, var(--pop-on));
  font-weight: 600;
}
.variant-chips .dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}
.variant-chips [data-verdict="consolidated"] .dot { background: #2e9d5b; }
.variant-chips [data-verdict="contested"] .dot { background: #e08a2c; }
.variant-chips [data-verdict="incompatible"] .dot { background: #e04848; }
.variant-moved {
  margin-top: 0.4em;
  font-size: 0.85em;
  font-variant-numeric: tabular-nums;
}
.variant-moved span {
  margin-right: 1em;
}
.variant-moved .reading {
  font-style: italic;
}
.variant-moved s {
  opacity: .65;
  text-decoration-color: #e04848;
}
.confrontation .disagrees {
  color: #d33;
}
.reading-findings {
  margin-top: 0.4em;
  font-size: 0.85em;
}
.reading-findings[hidden] {
  display: none;
}
/* A chip, as the description's: its verdict and how many tests, the tests themselves a click away. */
.reading-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.4em;
  padding: 0.1em 0.7em;
  border: 1px solid color-mix(in srgb, currentColor 40%, transparent);
  border-radius: 999px;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.reading-chip[aria-expanded="true"] { background: var(--rr0-button-on, var(--pop-on)); border-color: var(--rr0-button-ring, var(--pop-on-border)); }
.reading-chip .dot { width: 0.6em; height: 0.6em; border-radius: 50%; background: currentColor; }
.reading-findings[data-verdict="incompatible"] .dot { background: #e04848; }
.reading-findings[data-verdict="unsettled"] .dot { background: #e08a2c; }
.reading-findings[data-verdict="compatible"] .dot { background: #2e9d5b; }
.reading-findings ul[hidden] { display: none; }
.reading-findings rr0-reading-sensitivity { margin-top: 0.3em; font-size: 1em; color: inherit; }
.reading-findings .reading-chip[hidden] { display: none; }
.reading-findings ul {
  margin: 0.2em 0 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 0.15em;
}
.reading-findings li {
  display: grid;
  grid-template-columns: 1.2em minmax(0, 1fr);
  column-gap: 0.3em;
}
.reading-findings .finding-mark { font-weight: 700; text-align: center; }
.reading-findings li[data-outcome="holds"] .finding-mark { color: #2e8b3e; }
.reading-findings li[data-outcome="fails"] .finding-mark { color: #d33; }
.reading-findings li[data-outcome="untested"] .finding-mark { opacity: 0.6; }
.reading-findings .finding-against { grid-column: 2; opacity: 0.7; }
/* The toggles the playback layer lends this toolbar (see UfoElement.hostControls): the look they
   have in the picture's corner, at the toolbar's own scale. */
.scene-controls {
  display: inline-flex;
  align-items: center;
  gap: 0.3em;
  margin-left: auto;
}
.scene-controls [hidden] {
  display: none;
}
/* The squares of this row take their colours from the page when it gives them (--rr0-button-bg, -fg, -border, -hover, -on, -ring,
   inherited from anywhere, :root included), and otherwise from the popups' own light/dark palette below: a light grey square was
   left glaring on a dark page. */
.scene-controls button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.8em;
  height: 1.8em;
  padding: 0;
  border: 1px solid var(--rr0-button-border, var(--pop-border));
  border-radius: 3px;
  cursor: pointer;
  font-size: 1em;
  line-height: 1;
  background: var(--rr0-button-bg, var(--pop-fill));
  color: var(--rr0-button-fg, var(--pop-fg));
}
/* Lit while what it shows is shown, as a case's buttons are (dicté 2026-12-16 : « bleu = sélectionné/activé »): filled, not ringed,
   the labels' switch included, which showed nothing pressed. */
.scene-controls button[aria-pressed="true"],
.info-btn:is([aria-expanded="true"], [aria-pressed="true"]) {
  background: var(--rr0-button-on, var(--pop-on));
  border-color: var(--rr0-button-ring, var(--pop-on-border));
}
.scene-controls input[type="range"] {
  width: 5.5em;
  margin: 0;
  accent-color: var(--rr0-button-ring, var(--pop-on-border));
}
/* The pen and the "i" wear the same square as the toggles the playback layer lends this row (see
   .scene-controls button), so the row reads as one set of buttons. */
.edit-link {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.8em;
  height: 1.8em;
  box-sizing: border-box;
  border-radius: 3px;
  border: 1px solid var(--rr0-button-border, var(--pop-border));
  background: var(--rr0-button-bg, var(--pop-fill));
  color: var(--rr0-button-fg, var(--pop-fg));
}
.edit-link:hover, .edit-link:focus-visible,
.info-btn:hover, .info-btn:focus-visible,
.scene-controls button:hover, .scene-controls button:focus-visible {
  background: var(--rr0-button-hover, var(--pop-fill-hover));
}
/* Lit, it stays lit under the pointer, or one could not tell whether what is pointed at is on: its glyph takes the ring's colour instead. */
.scene-controls button[aria-pressed="true"]:is(:hover, :focus-visible),
.info-btn:is([aria-expanded="true"], [aria-pressed="true"]):is(:hover, :focus-visible) {
  background: var(--rr0-button-on, var(--pop-on));
  color: var(--rr0-button-ring, var(--pop-tag));
}
/* Same trap as elsewhere: a rule setting display outranks the UA sheet's [hidden]. */
.edit-link[hidden] {
  display: none;
}
.info-btn {
  /* Named so the info panel can anchor itself to this button from the top layer — see
     .info-panel:popover-open below. */
  anchor-name: --info-button;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.8em;
  height: 1.8em;
  box-sizing: border-box;
  border-radius: 3px;
  border: 1px solid var(--rr0-button-border, var(--pop-border));
  background: var(--rr0-button-bg, var(--pop-fill));
  color: var(--rr0-button-fg, var(--pop-fg));
  cursor: pointer;
  font-size: 1em;
  line-height: 1;
  padding: 0;
}
/* The panel's own look, independent of where it is placed. It caps its height and scrolls: a real
   case description runs to a paragraph or more, and its footer holds the link to this
   observation's editor — the close button and that footer are pinned to its edges rather than
   scrolling away with the content, since they are how you leave it and what you came for. */
/* Deliberately quieter than the render it sits under, and wrapping rather than scrolling: this is
   meant to be scanned in one pass, and a strip that hides half of itself off the right edge would
   be worse than not showing it. */
.param-summary {
  display: flex;
  flex-wrap: wrap;
  /* Each chip at its own height, centred on the line: stretched to the height of a boxed group
     beside it (see .param-nest), a chip kept its text at the top of a taller pill. */
  align-items: center;
  gap: 0.3em;
  margin-top: 0.5em;
  font-size: 0.85em;
}
.param-summary[hidden] {
  display: none;
}
/* A chip holding chips: everything said about ONE sub-element — the observer, a decor object —
   boxed under its name, so a Heading inside a box saying Environment needs no prefix to say which
   heading it is. Drawn as a frame rather than as a filled pill: the members already carry an
   outline each, and a second solid shape around them would read as a button they sit on. */
.param-nest {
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
${SummaryDescription.CSS}
${SightingHypotheses.CSS}
.param-nest-label {
  font-weight: 600;
  color: color-mix(in srgb, currentColor 62%, transparent);
  letter-spacing: 0.02em;
  text-transform: uppercase;
  font-size: 0.85em;
}
.param-label {
  /* Mixed from the host page's own text colour rather than fixed — see the same rule in
     template.ts for why. Only the introducing word steps back: the value keeps the host's ink,
     which a child cannot recover once the whole chip has been faded. */
  border: 1px solid color-mix(in srgb, currentColor 40%, transparent);
  border-radius: 999px;
  padding: 0.1em 0.6em;
  white-space: nowrap;
  /* One line, as a chip is, but a long value gives up its tail rather than the width of the page. */
  max-width: 100%;
  box-sizing: border-box;
  overflow: hidden;
  text-overflow: ellipsis;
}
.param-label-label {
  color: color-mix(in srgb, currentColor 78%, transparent);
}
.param-label .param-label-value {
  font-weight: 600;
}
/* A value no observer gave: read from a record (ERA5's weather, a terrain provider's ground) — the
   distinction this whole project turns on, and the one thing a plain list of numbers loses. */
.param-label.from-source .param-label-value {
  color: color-mix(in srgb, #3a9fd8 72%, currentColor);
  font-weight: normal;
  font-style: italic;
}
.param-label .param-label-swatch {
  display: inline-block;
  width: 0.7em;
  height: 0.7em;
  border: 1px solid #666;
  border-radius: 2px;
  vertical-align: -1px;
}
/* What the popups (the info panel) are drawn with: light by default, and the
   dark set when the system asks for it, as the editor does. The form controls follow through
   color-scheme. */
:host {
  --pop-bg: #fff;
  --pop-fg: #222;
  --pop-border: #ccc;
  --pop-soft: #eee;
  --pop-faint: #666;
  --pop-fill: #f2f2f2;
  --pop-fill-hover: #e4e4e4;
  --pop-on: #dbe6f7;
  --pop-on-border: #9bb6e0;
  --pop-link: #06c;
  --pop-derived: #2a6fb0;
  --pop-assumed: #b06a00;
  --pop-tag: #1a5fb4;
  --pop-attr: #8a4b00;
  --pop-string: #1a7f37;
}
@media (prefers-color-scheme: dark) {
  :host {
    --pop-bg: #1e1f22;
    --pop-fg: #e6e6e6;
    --pop-border: #4a4c52;
    --pop-soft: #34363b;
    --pop-faint: #a0a3aa;
    --pop-fill: #2c2e33;
    --pop-fill-hover: #3a3d43;
    --pop-on: #274066;
    --pop-on-border: #4f7bc4;
    --pop-link: #7fb2ff;
    --pop-derived: #7fb2ff;
    --pop-assumed: #e0a040;
    --pop-tag: #8cb8ff;
    --pop-attr: #e0a860;
    --pop-string: #7fd08a;
  }
}
.info-panel {
  padding: 0.6em 0.8em;
  border: 1px solid var(--pop-border);
  border-radius: 4px;
  background: var(--pop-bg);
  color: var(--pop-fg);
  max-width: 28em;
  overflow-y: auto;
  /* Its own scrolling shouldn't carry on into the page behind it once it reaches an end. */
  overscroll-behavior: contain;
  font-size: 0.9em;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.25);
}
/* Placement wherever the browser has the popover API: the top layer, which is the only way out of
   an ancestor's clipping. Anchored under the "?" button, this panel was being CUT OFF by a host
   page's own wrapper in overflow:hidden (rr0.org's layout) — not merely pushed off-screen, so no
   scrolling could bring it back and its footer was plainly unreachable. A top-layer popover is
   clipped by nothing at all; the UA's own [popover] rules centre it in the viewport, leaving it
   needing only a height cap. */
.info-panel:popover-open {
  display: block;
  max-height: 80vh;
}
/* Back under the "?" button it belongs to, rather than centred in the viewport as the UA's own
   [popover] rules place it. Anchor positioning is what makes that possible from the top layer:
   the panel is no longer a descendant of anything, so there is nothing left to position it
   against but the button itself. Where the browser lacks it, the centred placement above stands —
   correct, just less connected to what opened it. */
@supports (position-area: bottom span-left) {
  .info-panel:popover-open {
    position-anchor: --info-button;
    /* The UA centres a popover with inset:0 + margin:auto; both have to go for the anchor to
       have any say. */
    inset: auto;
    /* The BASE position, not a fallback: fallbacks are only ever consulted when the base itself
       overflows, so leaving the base centred (as the UA has it) meant the anchored options were
       never even tried. */
    position-area: bottom span-left;
    margin: 0.3em 0 0 0;
    /* Fit the space this side actually offers, and scroll inside it. This is what keeps the panel
       anchored at all: the browser judges whether a position option overflows by the element's
       UNCONSTRAINED height, so a percentage or viewport cap still reads as "doesn't fit" and hands
       over to the next option — with a description long enough (Socorro's wants 515px against the
       465 a normal window leaves below the button) that meant every anchored option was rejected
       and the panel went back to the middle of the screen. A stretch cap has no such effect: the
       used height IS the available space, so the option genuinely fits. Declared twice for the
       browsers that only know the prefixed spelling; the later valid one wins. */
    max-height: -webkit-fill-available;
    max-height: stretch;
    /* Only reached if a browser understands neither stretch spelling above (so the panel keeps its
       full height and really does overflow): above the button, then the viewport centre.
       Deliberately no position-try-order — most-height ranks the centred option first, since the
       whole viewport is always taller than either side of the button, which is exactly how the
       panel ended up centred everywhere. */
    position-try-fallbacks: --info-panel-above, --info-panel-centred;
  }
  @position-try --info-panel-above {
    position-area: top span-left;
    margin: 0 0 0.3em 0;
    max-height: -webkit-fill-available;
    max-height: stretch;
  }
  @position-try --info-panel-centred {
    position-area: none;
    inset: 0;
    margin: auto;
    max-height: 80vh;
  }
}
/* Placement without the popover API (browsers older than 2024): the plain absolutely-positioned
   overlay this has always been, capped against the viewport. Still clippable by a host page — the
   very limitation the popover path above removes — but no worse than what those browsers had. */
.info-panel:not([popover]) {
  position: absolute;
  top: 100%;
  right: 0;
  z-index: 2;
  margin-top: 0.3em;
  max-height: 70vh;
}
/* Floated rather than absolutely positioned, so it stays pinned to the top of the panel's own
   scrolling content (position: absolute would anchor it to the panel's full height and scroll out
   of sight); the heading beside it simply wraps around it. */
.info-close {
  position: sticky;
  float: right;
  top: 0;
  margin-left: 0.4em;
  width: 1.6em;
  height: 1.6em;
  border: none;
  background: transparent;
  color: var(--pop-faint);
  cursor: pointer;
  font-size: 1.1em;
  line-height: 1;
  padding: 0;
}
.info-panel h3 {
  margin: 0 0 0.2em;
  font-size: 0.95em;
}
.info-dl {
  margin: 0;
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 0.15em 0.6em;
}
.info-dl dt {
  color: var(--pop-faint);
}
.info-dl dd {
  margin: 0;
}
/* How a line is known (see SightingElement.basisOf): quiet when the observer said it, louder the
   further it is from what they said. */
.basis {
  display: inline-block;
  margin-left: 0.3em;
  padding: 0 0.35em;
  border-radius: 3px;
  border: 1px solid currentColor;
  font-size: 0.75em;
  line-height: 1.4;
  white-space: nowrap;
  cursor: help;
}
.basis-stated {
  color: var(--pop-faint);
  border-color: var(--pop-border);
}
.basis-derived {
  color: var(--pop-derived);
}
.basis-assumed {
  color: var(--pop-assumed);
}
/* The smaller, secondary row below the observation details — app identity on the left, the
   credits reveal on the right, matching the reduced visual weight of "fine print" rather than
   competing with the sighting's own metadata for attention. */
/* What the replay lets its reader choose of what is shared, slotted into the share dialog (see ShareDialogElement). */
.share-scope {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.5em 1.5em;
  margin-bottom: 0.7em;
  font-size: 0.9em;
}
.share-scope[hidden], .share-scope label[hidden] {
  display: none;
}
/* As wide as what it names, and no wider than the dialog: "T1, at the GEIPAN simulation" is not "T1, at the GEIPAN simulatior". */
.share-scope label {
  max-width: 100%;
}
.share-scope select {
  font: inherit;
  field-sizing: content;
  max-width: 100%;
}
.share-flags {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.45em 1em;
  margin: 0 0 0.8em;
  padding: 0;
  border: none;
  font-size: 0.9em;
}
.share-start {
  display: flex;
  align-items: center;
  gap: 0.4em;
  grid-column: 1 / -1;
}
.share-start-input {
  width: 4.5em;
  font: inherit;
}
.info-footer-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.8em;
}
.info-footer {
  position: sticky;
  bottom: 0;
  /* Opaque, or the scrolling content would show through it — inherited rather than repeated, so
     it can never drift from the panel's own background. */
  background: inherit;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.8em;
  margin-top: 0.6em;
  padding-top: 0.4em;
  padding-bottom: 0.2em;
  border-top: 1px solid var(--pop-soft);
  font-size: 0.8em;
}
#info-app-link {
  color: var(--pop-faint);
}
.info-credits-toggle {
  border: none;
  background: none;
  padding: 0;
  color: var(--pop-link);
  cursor: pointer;
  font-size: 1em;
  text-decoration: underline;
}
.info-ul {
  margin: 0.4em 0 0;
  padding-left: 1.2em;
}
`
