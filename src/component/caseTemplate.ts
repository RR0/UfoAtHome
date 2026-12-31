import { caseHeaderCss, caseInfoIcon, caseRenderIcon } from "./CaseHeader.js"
import { CaseTimeline } from "./CaseTimeline.js"
import { ColumnResize } from "./ColumnResize.js"

/** What a case looks like when it is read, not edited — see CaseElement. */
export const caseHtml = `
<header class="case-head">
  <div class="case-bar">
    <div class="case-identity">
      <div class="kicker-line"><span id="case-kind" class="kicker"></span><span id="case-id" class="case-id"></span></div>
      <h2 id="case-title" class="editor-title"></h2>
    </div>
    <!-- The same pair the observation carries, for the case: the way into the editor, and what the case says of itself. -->
    <!-- The same three in the same order as an observation carries (see sightingTemplate): the way into the editor, this element's own
         toggle, and what it says of itself. A reader moving between a case and an observation finds the buttons where they were. -->
    <span class="case-actions">
      <!-- Sharing the case: its address and the element that shows it whole (an observation of it is shared from its own player). -->
      <button id="share" type="button" class="icon-btn" aria-haspopup="dialog"></button>
      <button id="edit" type="button" class="icon-btn"><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M11.3 1.3a1 1 0 0 1 1.4 0l2 2a1 1 0 0 1 0 1.4l-8.5 8.5-3.4.9.9-3.4 8.6-8.4Zm-7 9.2-.5 1.7 1.7-.5 6.9-6.9-1.2-1.2-6.9 6.9Z" fill="currentColor"/></svg></button>
      <!-- The case's history, shown or put away: a folder, what holds the events, not a clock (dicté 2026-12-16). -->
      <button id="timeline-button" type="button" class="icon-btn" aria-pressed="true"><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M1.8 4.2a1 1 0 0 1 1-1h3.4l1.5 1.6h5.5a1 1 0 0 1 1 1v6.9a1 1 0 0 1-1 1H2.8a1 1 0 0 1-1-1z"/></svg></button>
      <!-- What is open, its rendering, shown or put away: lit while shown, as the history and the analysis are (dicté 2026-12-16). -->
      <button id="render-button" type="button" class="icon-btn" aria-pressed="true">${caseRenderIcon}</button>
      <!-- The analysis of the case in place of what is open, and back (see CaseAnalysisElement): its readings compared, its report. -->
      <button id="analysis-button" type="button" class="icon-btn analysis-btn" aria-pressed="false"><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 13.5h11"/><path d="M4.5 11V8M7.5 11V4.5M10.5 11V6.5"/></svg></button>
      <button id="info" type="button" class="icon-btn" aria-expanded="false" aria-controls="case-summary">${caseInfoIcon}</button>
    </span>
  </div>
  <p id="case-summary" class="case-summary" hidden></p>
  <rr0-share-dialog id="share-dialog"></rr0-share-dialog>
</header>
<!-- The chronology and what is open, one above the other; side by side when the case is given the width for both (see .case-layout). -->
<div class="case-layout">
<section id="case-timeline" class="case-timeline">
  <div class="events-bar">
    <h3 class="events-heading"><span id="events-icon" class="events-icon" aria-hidden="true"></span><span id="events-heading"></span></h3>
  </div>
  <!-- Only the events whose words hold what is typed here (see CaseTimeline.search): the history of a case of fifty events is long. -->
  <input id="events-search" class="events-search" type="search" autocomplete="off" spellcheck="false" hidden>
  <div class="event-filter-row">
    <div id="event-filter" class="event-filter" role="group" hidden></div>
    <!-- Each reading under the observation it reads, or every event in the order of time: the reader's choice, remembered. -->
    <button id="group-readings" type="button" class="icon-btn" aria-pressed="false"><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="4" cy="3.5" r="1.6"/><path d="M4 5.1v7.4M4 8.5h3.5M4 12.5h3.5"/><path d="M9.5 8.5h4M9.5 12.5h4"/></svg></button>
  </div>
  <p id="events-none" class="events-none" role="status" hidden></p>
  <div class="event-scroll"><ol id="case-events" class="event-list"></ol></div>
</section>
<!-- The grip between the two, on the history's edge: its width, dragged. -->
<div id="column-resize" class="column-resize"></div>
<!-- One above the other, says where the list ends and what it shows begins; side by side, the two columns say it. -->
<h3 id="render-bar" class="events-heading render-bar"><span class="events-icon" aria-hidden="true">${caseRenderIcon}</span><span id="render-heading"></span></h3>
<!-- What is open, in the order of time whatever the order they were opened in. -->
<div id="open-events" class="open-events"></div>
<!-- The analysis, where what is open was: loaded the first time it is asked for. -->
<div id="analysis" class="case-analysis" hidden></div>
</div>
`

export const caseCss = `
:host { display: block; color: var(--rr0-ink, inherit); container-type: inline-size; }
/* The buttons' own colours, light and dark, the very ones an observation's popups are drawn with (see sightingTemplate's --pop-*): a page
   that gives its own (--rr0-button-bg, -fg, -border, -hover, -on, -ring, inherited from anywhere, :root included) has them win. */
:host { --btn-bg: #f2f2f2; --btn-fg: #222; --btn-border: #ccc; --btn-hover: #e4e4e4; --btn-on: #dbe6f7; --btn-ring: #9bb6e0; --btn-on-ink: #1a5fb4; }
@media (prefers-color-scheme: dark) {
  :host { --btn-bg: #2c2e33; --btn-fg: #e6e6e6; --btn-border: #4a4c52; --btn-hover: #3a3d43; --btn-on: #274066; --btn-ring: #4f7bc4; --btn-on-ink: #8cb8ff; }
}
.case-head { display: grid; gap: 6px; margin: 0 0 12px; }
${caseHeaderCss}
.case-bar { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 10px 16px; }
.case-actions { display: flex; flex-wrap: wrap; gap: 4px; margin-left: auto; }
/* The very square the observation's own row wears (see sightingTemplate's .edit-link and .info-btn): same size, same border, same
   background, so that the two rows are one set of buttons seen in two places. */
.icon-btn {
  flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center; width: 1.8em; height: 1.8em; box-sizing: border-box;
  padding: 0; border: 1px solid var(--rr0-button-border, var(--btn-border)); border-radius: 3px; background: var(--rr0-button-bg, var(--btn-bg));
  color: var(--rr0-button-fg, var(--btn-fg)); cursor: pointer;
}
.icon-btn:hover, .icon-btn:focus-visible { background: var(--rr0-button-hover, var(--btn-hover)); }
/* Lit while what it shows is shown, the history as the analysis (dicté 2026-12-16 : « les états des icônes ne sont pas cohérents »): the
   history's button was lit when the history was put away, the analysis's when it was shown. */
.icon-btn[aria-expanded="true"], .icon-btn[aria-pressed="true"] { background: var(--rr0-button-on, var(--btn-on)); }
/* Lit, it stays lit under the pointer (dicté 2026-12-16 : « sinon on ne sait plus si ce qu'on survole est déjà activé ou pas »): its glyph
   takes the ring's colour instead. */
.icon-btn:is([aria-expanded="true"], [aria-pressed="true"]):is(:hover, :focus-visible) { background: var(--rr0-button-on, var(--btn-on));
  color: var(--rr0-button-ring, var(--btn-on-ink)); }
.case-analysis[hidden], .open-events[hidden] { display: none; }
.case-summary { margin: 0; opacity: .85; }
/* The chronology itself is common to the editor (see CaseTimeline): what cannot be done while reading is absent, not greyed out. */
.case-timeline { margin: 0 0 14px; }
.case-timeline[hidden] { display: none; }
.events-bar { display: flex; align-items: center; gap: 8px; margin: 0 0 8px; }
#group-readings { margin-left: auto; }
.events-search { box-sizing: border-box; width: 100%; margin: 0 0 10px; padding: 5px 12px; border: 1px solid color-mix(in srgb, currentColor 22%, transparent);
  border-radius: 999px; background: transparent; color: inherit; font: 13px/1.4 var(--rr0-sans, system-ui, sans-serif); }
.events-search[hidden], .events-none[hidden] { display: none; }
.events-none { margin: 0 0 10px; font: 13px/1.4 var(--rr0-sans, system-ui, sans-serif); opacity: .7; }
/* Lit when grouping, as every switch of the case is (see .icon-btn[aria-pressed]). */
#group-readings[hidden], #share[hidden] { display: none; }
.events-heading { display: flex; align-items: center; gap: 6px; margin: 0; font: 600 12px/1.4 var(--rr0-sans, system-ui, sans-serif); letter-spacing: .08em; text-transform: uppercase; opacity: .7; }
.events-icon { display: inline-flex; }
.events-icon svg { width: 14px; height: 14px; }
/* What is open: one block per event, each saying which it is, in the order of time. */
/* One column as wide as the case, never as wide as what is in it: an implicit "auto" column grew to the player's own widest content,
   McMinnville's longest reading in its choice (228 letters), and the stage, 16:9 of that, put the photograph beyond the case's edge. */
.open-events { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; }
/* Where the list ends and what is chosen in it is shown: a rule over the whole width of the case, and its own heading as the list has. */
.render-bar { margin: 26px 0 12px; padding-top: 14px; border-top: 3px solid color-mix(in srgb, currentColor 45%, transparent); }
.render-bar:has(> #render-heading:empty) > .events-icon { display: none; }
.case-layout:has(> .open-events:is([hidden], :empty)) > .render-bar, .case-layout:has(> .case-timeline[hidden]) > .render-bar { display: none; }
/* Given the width (the app on a computer), the chronology in a column of its own beside what is open, kept in view as that scrolls; the
   whole width to what is open when the chronology is put away. The width the case is given, never the window's. */
@container (min-width: 760px) {
  .case-layout { display: grid; grid-template-columns: var(${ColumnResize.PROPERTY}, minmax(16rem, 1fr)) minmax(0, 2.6fr); gap: 20px; align-items: start; }
  .case-layout > .render-bar { display: none; }
  .case-layout > .case-timeline { grid-column: 1; grid-row: 1; }
  .case-layout > .open-events { grid-column: 2; grid-row: 1; }
  .case-layout > .case-analysis { grid-column: 2; grid-row: 1; }
  .case-layout > .column-resize { display: block; grid-column: 1; grid-row: 1; margin-right: -16px; }
  .case-layout:has(> .case-timeline[hidden]) { grid-template-columns: minmax(0, 1fr); }
  .case-layout:has(> .case-timeline[hidden]) > :is(.open-events, .case-analysis, .column-resize) { grid-column: 1; }
  .case-layout:has(> .case-timeline[hidden]) > .column-resize { display: none; }
  /* Neither what is open nor the analysis: the history alone takes the width. */
  .case-layout:has(> .open-events[hidden]):has(> .case-analysis[hidden]) { grid-template-columns: minmax(0, 1fr); }
  .case-layout:has(> .open-events[hidden]):has(> .case-analysis[hidden]) > .column-resize { display: none; }
  /* Narrower than its cards, the history is its events' marks alone (see CaseTimeline.CSS). */
  .case-layout > .case-timeline { container: case-history / inline-size; }
  .case-layout > .case-timeline:not([hidden]) { position: sticky; top: 0; max-height: 100dvh; display: flex; flex-direction: column; margin: 0; }
  /* A dialogue open alone beside the chronology has the height the chronology has (dicté : « toute la hauteur »), not the 22 lines kept
     under a player when they are one above the other; kept in view as the page scrolls, as the chronology is. */
  .case-layout > .open-events:has(> .open-event:only-child rr0-interview) { position: sticky; top: 0; }
  .open-event:only-child rr0-interview { max-height: calc(var(--rr0-editor-height, 100dvh) - 3rem); }
}
.case-layout:has(.case-timeline[hidden]) .open-heading { display: none; }
.open-heading { display: flex; align-items: center; gap: 10px; }
/* In the player's own row (see sightingTemplate's case-item-title): who and what at the left, its buttons at the right. */
.open-item { display: grid; gap: 2px; }
.open-item > .crumb-title:empty { display: none; }
.open-event { display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; }
.open-event > .open-title { margin: 0; font: 600 13px/1.4 var(--rr0-sans, system-ui, sans-serif); letter-spacing: .04em; text-transform: uppercase; }
.open-event > .open-title > .open-name { flex: 1; min-width: 0; opacity: .7; }
/* An interview's title holds its Play, at the right, and stays in view under the page's header while its dialogue is: what plays is stopped from there. */
.open-event > .open-title:has(> .open-play) { position: sticky; top: var(--rr0-sticky-top, 0px); z-index: 4; display: flex; align-items: center;
  justify-content: space-between; gap: 8px; padding: 4px 0; background: var(--rr0-interview-sticky-background, Canvas); }
.open-play { display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 30px; padding: 0; flex: none; cursor: pointer;
  border: 1px solid color-mix(in srgb, currentColor 30%, transparent); border-radius: 50%; background: transparent; color: inherit; }
.open-play[hidden] { display: none; }
.open-play svg { width: 16px; height: 16px; }
.open-event rr0-interview { padding: 10px 12px; border: 1px solid color-mix(in srgb, currentColor 18%, transparent); border-radius: 10px;
  font-size: 14px; line-height: 1.5; max-height: 22em; overflow-y: auto; }
${CaseTimeline.CSS}
${ColumnResize.CSS}
/* The history in a column of its own scrolls, and a column that scrolls clips what passes its edge: the marks on the rail stand half outside
   the list, so the list is set in by as much as they and their ring stick out (as in the case editor). Asked of the column itself, the one
   container it is in: a query on the case's width, which is not its container, was never true for it. */
@container case-history (min-width: 0) {
  .case-timeline .event-list { padding-left: 30px; }
}
@container case-history (max-width: 6rem) {
  .case-timeline > :not(.event-scroll) { display: none !important; }
  .case-timeline .event-list { padding-left: 30px; }
}
`
