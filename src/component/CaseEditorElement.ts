import { PlaybackOption } from "./PlaybackOption.js"
import { caseHeaderCss, caseInfoIcon, caseRenderIcon } from "./CaseHeader.js"
import { CaseFile } from "../engine/persistence/caseJson.js"
import { NARRATIVE_READINGS_EVENT, NARRATIVE_TITLE_EVENT, type NarrativeReading } from "../engine/narrative/NarrativeProvider.js"
import { Icons } from "./Icons.js"
import { WindowClose } from "./WindowClose.js"
import { EditorTheme } from "./EditorTheme.js"
import { CaseKindFilter, CaseTimeline, type CaseTimelineCard } from "./CaseTimeline.js"
import { ColumnResize } from "./ColumnResize.js"
import type { SightingRecordingJson } from "../engine/persistence/sightingJson.js"
import { SightingFetch } from "../engine/net/SightingFetch.js"
import { ShareDialogElement, type ShareSubject } from "./ShareDialogElement.js"
import type { ShareMessages } from "./messages/ShareMessages.js"
import { AppLocation } from "./AppLocation.js"
import type { InputFileElement, InputFilePick } from "./InputFileElement.js"
import { SaidTexts, type SaidText } from "../engine/model/SaidText.js"
import { ReadingVerdicts } from "../engine/interpretation/ReadingVerdict.js"
import { ReadingCheck } from "../engine/interpretation/ReadingCheck.js"
import { BestCaseSearch } from "../engine/interpretation/BestCaseSearch.js"
import { ReadingSensitivityElement } from "./ReadingSensitivityElement.js"
import type { ComparedReading } from "./ReadingsComparisonElement.js"
import type { HvsInput } from "./HvsElement.js"
import type { CaseAnalysisElement, CaseAnalysisSource } from "./CaseAnalysisElement.js"
import { ScenarioSweepElement } from "./ScenarioSweepElement.js"
import { Provenance } from "../engine/persistence/Provenance.js"
import { READING_CHECK_TEXTS } from "../engine/interpretation/messages/ReadingCheckTexts.js"
import type { ReadingFinding } from "../engine/interpretation/Interpretation.js"
import { HostLocale, selectLocale } from "../i18n/locale.js"
import { RecordingExport, type ExportMode } from "./RecordingExport.js"
import { CaseSession } from "./CaseSession.js"
import { ElementList } from "./ElementList.js"
import { register as registerDateInput } from "./DateInputElement.js"
import type { SightingTime } from "../engine/model/Sighting.js"
import type { CaseTrack } from "./CaseSession.js"
import type { AgentRef } from "../engine/interpretation/Interpretation.js"
import { CaseTemplates, type CaseStart } from "../engine/questionnaire/CaseTemplate.js"
import { INTERVIEW_CHANGE_EVENT, INTERVIEW_LINK_VALUE_EVENT, INTERVIEW_SEEK_EVENT, QUESTIONNAIRE_FEED_EVENT, type InterviewLinkValue, type InterviewValueLink, QUESTIONNAIRE_SEND_EVENT, type QuestionnaireSend } from "./interviewEvents.js"
import type { InterviewJson, InterviewMedium, InterviewPassage } from "../engine/persistence/interviewJson.js"
import type { SourceChoices } from "./BasisInputElement.js"
import { FormatVersion, FormatVersionError } from "../engine/persistence/FormatVersion.js"
import { fromSightingJson } from "../engine/persistence/sightingJson.js"
import type { Sighting } from "../engine/model/Sighting.js"
import type { SightingElement } from "./SightingElement.js"
import type { InterviewEditorElement, InterviewEvent } from "./InterviewEditorElement.js"
import { InlineTitle } from "./InlineTitle.js"
import { AddMenu } from "./AddMenu.js"
import type { SightingFileEditor } from "./SightingFileEditor.js"
import type { SightingEditorMessages } from "./messages/SightingEditorMessages.js"
import { register as registerSightingEditor, CASE_OBSERVATION_EVENT } from "./SightingEditorElement.js"
import type { SightingEditorElement } from "./SightingEditorElement.js"
import type { CaseEditorMessages } from "./messages/CaseEditorMessages.js"
import { CASE_EDITOR_MESSAGES, SIGHTING_EDITOR_MESSAGES, UFO_SUPPORTED_LANGUAGES } from "./messages/index.js"
import { Messages } from "../i18n/MessageCatalog.js"
import type { UfoLanguage } from "./messages/index.js"
import { InputFont } from "./InputFont.js"
import { MessageStyle } from "./MessageStyle.js"
import { InterpretationKinds } from "../modules/interpretations/InterpretationKind.js"
import { InterpretationRegistry } from "../modules/interpretations/interpretationSources.js"
import { IN_PLACE_ATTRIBUTE, MODE_CHANGE_EVENT, READ_EVENT, ReadEdit, type ReadEditDetail } from "./ReadEditEvents.js"
import { ReadEditSwitch } from "./ReadEditSwitch.js"
import { OpenFiles, type OpenFile } from "../engine/net/OpenFiles.js"

export const CASE_EDITOR_ELEMENT_NAME = "rr0-case-editor"

const TEMPLATE = `
<style>
  /* What the layout adapts to: the width this editor is given, never the window's. */
  :host { display: block; container-type: inline-size; }
  /* Hidden while a reader shows what it holds (see ReadEditSwitch): the display above would otherwise keep it on show. */
  :host([hidden]) { display: none; }
  ${WindowClose.CSS}
  /* The colours of the file's text editor (see SightingFileEditor): a key, a string, a number or a word, and a mistake. Dark mode redefines them. */
  :host { --file-key: #1a5fb4; --file-string: #26662f; --file-literal: #a5321f; --rr0-alert: #c33; }
  @media (prefers-color-scheme: dark) { :host { --file-key: #8cb8ff; --file-string: #8fd39a; --file-literal: #ffa08a; } }
  [hidden] { display: none !important; }
  /* The case, above: what it is, then its observations and what is done with them. */
  /* The case is the container the element stands in (the page's own frame, when there is one): it draws none of its own, so that
     there is one container for the case and one inside it for the observation. */
  .case-panel { margin-bottom: .6em; }
  .case-panel h2 { margin: 0 0 .4em; font-size: 1.05em; }
  .case-panel h3 { margin: .6em 0 .3em; font-size: .95em; }
  .row { display: flex; align-items: center; gap: .5em; flex-wrap: wrap; margin-bottom: .5em; }
  .row label, .row .field { display: flex; align-items: center; gap: .4em; }
  rr0-date-input { display: inline-flex; align-items: center; gap: .3em; flex-wrap: wrap; }
  .row.recordings label { flex: 1 1 14em; min-width: 0; }
  .row.recordings select { flex: 1 1 auto; min-width: 0; max-width: 100%; text-overflow: ellipsis; }
  .row button { white-space: nowrap; }
  .icon-btn { width: 1.8em; height: 1.8em; padding: 0; line-height: 1; cursor: pointer; }
  /* The observation being edited, inside: a frame of its own once there is a case around it. */
  /* The event picked, in the frame every list of the editor puts its picked element in (see ElementList): its id, then the observation
     or the interview. A recording alone, not in a case, has no list and no frame. */
  #event-item { display: block; }
  #event-item:not(.in-case) { border: 0; padding: 0; margin: 0; }
  .event-id-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: .5em; }
  .event-id-row[hidden] { display: none; }
  /* Nothing to say when the event names no author. */
  .event-id-row:not(:has(> :not([hidden]))) { display: none; }
  .history-slot[hidden] { display: none; }
  .history-slot .history { display: inline-flex; gap: 8px; }
  .history-slot .history .icon-btn { box-sizing: border-box; width: 36px; height: 36px; min-width: 36px; padding: 0; display: inline-flex; align-items: center; justify-content: center; }
  .history-slot .history .icon-btn:disabled { opacity: .35; cursor: default; }
  .group-panel { border: 1px solid var(--tab-line, color-mix(in srgb, CanvasText 35%, transparent)); border-top: 0; border-radius: 0 0 4px 4px;
    background: color-mix(in srgb, CanvasText 5%, Canvas); padding: .5em .75em; margin: 0 0 .5em; }
  .group-panel[hidden] { display: none; }
  .group-panel > .row:last-child { margin-bottom: 0; }
  /* A recording alone is not in a case: the events panel is then no frame around it. In a case, the tabs touch the panel under them. */
  #case:not(.in-case) > #group-events { border: 0; padding: 0; margin: 0; background: none; }
  #case.in-case > .case-panel { margin-bottom: 0; }
  .file-note { margin: .3em 0; }
  .file-editor { min-height: 18em; margin-top: .5em; }
  ${InputFont.CSS}
  .toolbar input[type="url"] { width: 18em; max-width: 100%; }
  dialog#dialog:not(.anchored) {
    position: fixed; inset: 0; margin: auto; box-sizing: border-box;
    max-width: min(30em, 92vw); max-height: calc(100dvh - 16px); overflow: auto;
    border: 1px solid var(--line-strong); border-radius: 10px;
  }
  /* By its id: the rule that makes room for the ✕ (see WindowClose) sets position: relative, and must not win here. */
  dialog#dialog.anchored { position: fixed; z-index: 30; margin: 0; inset: auto; box-shadow: 0 8px 28px rgba(0, 0, 0, .22); border: 1px solid var(--line, #ccc); border-radius: 10px; }
  dialog #dialog-title { margin: 0 32px 12px 0; }
  dialog input:disabled { opacity: .75; }
  dialog label { display: flex; align-items: center; gap: .5em; margin: .4em 0; }
  dialog label > span { flex: 0 0 9em; }
  dialog label.check > span { flex: 1 1 auto; }
${PlaybackOption.css}
  .row.header { justify-content: space-between; }
  /* A dot after what it speaks of — the case's title, the recording's last tab. It takes its room whether it shows or not, so that
     it comes and goes without moving anything. */
  .title { display: flex; align-items: center; gap: .35em; }
  .dirty { color: #b45309; line-height: 1; cursor: help; align-self: center; margin-left: .3em; }
  .dirty[hidden] { display: inline !important; visibility: hidden; }
  .row.header h2 { margin: 0; }
  dialog input[type="text"], dialog input[type="date"], dialog input[type="url"], dialog select { flex: 1 1 auto; min-width: 0; }
  dialog .actions { display: flex; justify-content: flex-end; flex-wrap: wrap; gap: .5em; margin-top: .6em; }
  .recording-id-error { margin: .2em 0; }
  ${MessageStyle.rules([".file-note"], [], ["#dialog-error", ".recording-id-error"])}
  ${ElementList.CSS}
  ${AddMenu.CSS}
  /* ---- The design handoff's look (design_handoff_editeurs_ufoathome, §2 and §4) ---- */
  :host {
    ${EditorTheme.TOKENS}
    --rr0-field-radius: 8px;
    --rr0-input-font-size: 15px;
    container-type: inline-size;
    font: 400 15px/1.5 var(--sans);
    -webkit-font-smoothing: antialiased;
  }
  ${EditorTheme.HEAD}
  ${EditorTheme.fields(".case")}
  /* The dialog (adding an event, a question) is outside the case's card: its fields and buttons look as the editor's do, not as the
     browser draws them bare. */
  ${EditorTheme.fields("dialog")}
  dialog { background: var(--ground-raised); color: var(--ink); font: 400 15px/1.5 var(--sans); }
  /* A case is a card, as the observation alone is: the observation it holds draws none of its own then (see SightingEditorElement.embedded). */
  .case.in-case { max-width: 68rem; margin: 0 auto; background: var(--ground-raised); color: var(--ink); border: 1px solid var(--line-strong); border-radius: 12px; overflow: clip; }
  /* Given the width (the app on a computer), the whole of it: the recording's editor lays itself out in two columns from there. */
  @container (min-width: 760px) { .case.in-case { max-width: none; } }
  /* And the case's events stay beside the one open, as the reader's history does (see caseTemplate): the list on the left, kept in sight
     while the event scrolls, the event on the right. Narrower, it is the one or the other, the way back to the case above the event. */
  @container (min-width: 760px) {
    #group-events.one-open { display: grid; grid-template-columns: var(${ColumnResize.PROPERTY}, clamp(15rem, 36%, 22rem)) minmax(0, 1fr); column-gap: 18px; align-items: start; }
    #group-events.one-open > * { grid-column: 2; }
    #group-events.one-open > #case-overview[hidden] { display: flex !important; }
    #group-events.one-open > #case-overview { grid-column: 1; grid-row: 1 / span 6; position: sticky; top: 0; max-height: var(--rr0-editor-height, 100dvh); display: flex; flex-direction: column; }
    /* The grip on the list's edge, as tall as it: the list's width, dragged (see ColumnResize). */
    #group-events.one-open > .column-resize { display: block; grid-column: 1; grid-row: 1 / span 6; margin-right: -15px; }
    /* Narrower than its fields, the case's column is its events' marks alone (see CaseTimeline.CSS): no button folds it away. */
    #group-events.one-open > #case-overview { container: case-overview / inline-size; }
  }
  .case-panel { margin: 0; }
  .editor-head .head-text.title { display: block; }
  /* The case's title keeps room to be read on a line or two, and the actions go under it when they do not fit beside it: squeezed by them,
     a title broke into one word a line. */
  .editor-head { flex-wrap: wrap; row-gap: 10px; }
  .editor-head .head-text.title { flex: 1 1 14em; }
  .editor-head .head-actions { flex: 0 1 auto; flex-wrap: wrap; justify-content: flex-end; min-width: 0; }
  .editor-head .check { display: inline-flex; align-items: center; gap: 8px; font-size: 14px; color: var(--ink-dim); }
  ${caseHeaderCss}
  .editor-head .head-actions { display: inline-flex; gap: 4px; margin-left: auto; }
  .editor-head .head-actions .icon-btn { display: inline-grid; place-items: center; box-sizing: border-box; flex: none;
    width: 26px; height: 26px; min-width: 0; min-height: 0; padding: 0; border-radius: 3px; border: 1px solid var(--line-strong); }
  .editor-head .head-actions .icon-btn[hidden] { display: none; }
  .editor-head .head-actions .icon-btn > svg { width: 14px; height: 14px; }
  .editor-head .case-summary { flex: 1 0 100%; margin-block: 0; }
  /* Fall back to the middle of the viewport when neither side has room, including
     after changing the fields in the add dialog. Older browsers center it directly. */
  dialog#dialog.anchored {
    box-sizing: border-box; position: fixed; inset: 0; margin: auto;
    max-width: min(32rem, 100vw - 16px); max-height: calc(100dvh - 16px); overflow: auto;
  }
  @supports (position-try-fallbacks: flip-block) and (position-area: bottom span-left) {
    [data-dialog-anchor] { anchor-name: --case-dialog-button; }
    dialog#dialog.anchored { position-anchor: --case-dialog-button; }
    dialog#dialog.anchored {
      inset: auto; margin: 6px 0; position-area: bottom span-left;
      position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline, --case-center;
    }
    @position-try --case-center { position-area: none; inset: 0; margin: auto; }
  }
  .editor-head .dirty { display: none !important; }
  #case-tabs { display: inline-flex; gap: 4px; }
  #save-case { scroll-margin-block: calc(var(--rr0-sticky-top, 0px) + 1rem) 1rem; }
  .editor-head .head-actions #save-case:enabled,
  .crumbs > #event-info[aria-expanded="true"],
  .editor-head .head-actions .icon-btn[aria-expanded="true"],
  .editor-head .head-actions .icon-btn[aria-pressed="true"],
  #group-readings[aria-pressed="true"] {
    background: var(--rr0-button-on, color-mix(in srgb, var(--sky) 28%, var(--ground-raised)));
    color: var(--ink);
  }
  .case.in-case > .group-panel { margin: 0; padding: 20px 18px 24px; border: 0; border-radius: 0; background: none; color: var(--ink); }
  .case.in-case #events-row { display: none !important; }
  #event-item.in-case { border: 0; padding: 0; margin: 0; }
  /* What it is and its id on one line, the id in code, quieter: "DOSSIER 232JKB". Written in place, as the title (see InlineTitle). */
  .case-id { min-width: 3em; }
  .case-id:empty::before { font-family: var(--sans); font-style: italic; }
  /* The list's buttons, at its end: the tab says what the list is. */
  .events-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 8px 12px; margin: 4px 0 12px; }
  .section-title { margin: 0; font: 600 12px/1.3 var(--sans); letter-spacing: .12em; text-transform: uppercase; color: var(--glow-dim); }
  /* The chronology is common to the case's reader (see CaseTimeline), in the editor's tokens; what follows is the editor's own. */
  ${CaseTimeline.CSS}
  ${ColumnResize.CSS}
  ${InlineTitle.CSS}
  /* The case's column at its narrowest: its events' marks, nothing of the case's fields or of the list's head. */
  @container case-overview (max-width: 6rem) {
    #case-overview > :not(.event-scroll) { display: none !important; }
    #case-overview .event-list { padding-left: 30px; }
  }
  :host {
    ${CaseTimeline.EDITOR_TOKENS}
  }
  .event-tools .event-fold { align-self: center; margin-right: 4px; }
  /* The filter over the list: a button per kind, lit while its events are shown, with how many of them the case holds. */
  .events-search { box-sizing: border-box; flex: 1 1 12rem; min-width: 0; height: 36px; padding: 5px 12px; border: 1px solid var(--line-strong);
    border-radius: 999px; background: transparent; color: inherit; font: 13px/1.4 var(--rr0-sans, system-ui, sans-serif); }
  .events-none[hidden] { display: none; }
  .events-none { margin: 0 0 10px; font: 13px/1.4 var(--rr0-sans, system-ui, sans-serif); color: var(--ink-faint); }
  /* What a reading's findings come to, as the editor's groups say what their fields do: red when it contradicts what is established, orange
     when it is not settled, green when it holds (see ReadingVerdict). */
  .event-card[data-verdict="incompatible"] { border-color: var(--error); }
  .event-card[data-verdict="unsettled"] { border-color: var(--glow-solid); }
  .event-card[data-verdict="compatible"] { border-color: var(--ok); }
  .event-card[data-verdict] { border-width: 1.5px; }
  .verdict { font-weight: 700; }
  .event-card[data-verdict="incompatible"] .verdict { color: var(--error); }
  .event-card[data-verdict="unsettled"] .verdict { color: var(--warn); }
  .event-card[data-verdict="compatible"] .verdict { color: var(--ok); }
  .findings { grid-column: 1 / -1; margin: 4px 0 0; padding: 0; list-style: none; display: grid; gap: 3px; font-size: 13px; line-height: 1.4; color: var(--ink-dim); }
  /* The analysis, in a tab of its own (see CaseAnalysisElement): the editor's colours, its pills those of the head. */
  #group-analysis { padding: 14px 18px; }
  #group-analysis rr0-case-analysis { --rr0-sans: var(--sans); }
  .event-tools rr0-reading-sensitivity { align-self: center; }
  .findings li { display: grid; grid-template-columns: 1.2em minmax(0, 1fr); column-gap: 4px; }
  .findings li > .finding-against { grid-column: 2; color: var(--ink-faint); }
  .finding-mark { font-weight: 700; text-align: center; }
  .findings li[data-outcome="holds"] .finding-mark { color: var(--ok); }
  .findings li[data-outcome="fails"] .finding-mark { color: var(--error); }
  .findings li[data-outcome="untested"] .finding-mark { color: var(--ink-faint); }
  .event-tools { float: right; position: relative; z-index: 1; display: flex; gap: 2px; margin: -3px -6px 0 6px; }
  .event-delete, .event-tool { display: grid; place-items: center; width: 28px; height: 28px; min-width: 0; min-height: 0;
    padding: 0; border: 0; border-radius: 6px; background: none; color: var(--ink-dim); }
  .event-delete:hover:not(:disabled) { color: var(--error); }
  .event-tool:hover:not(:disabled) { color: var(--ink); }
  .event-delete:disabled, .event-tool:disabled { opacity: .4; }
  /* A frozen event: its padlock shut and lit, and its card dimmed on its left edge, so that a list says at a glance which are still worked on. */
  /* A frozen card's edge, thickened inside it: a wider border would move what is placed from its edge, the rail and the mark on it. */
  .event-card[data-sealed] { border-left-color: var(--glow-dim); box-shadow: inset 2px 0 0 var(--glow-dim); }
  .event-card[data-sealed] .event-freeze { color: var(--glow); }
  .sealed-chip { font-size: 12px; letter-spacing: .04em; text-transform: uppercase; color: var(--glow); }
  /* Said over a frozen event's editor, which takes no input while it is frozen. */
  .frozen-note { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin: 0 0 14px; padding: 10px 14px;
    border: 1px solid var(--glow-dim); border-radius: 10px; background: var(--warn-bg); font-size: 14px; }
  .frozen-note[hidden] { display: none; }
  /* A field frozen with its event has to LOOK frozen: one that takes nothing while looking as it always did is the silent loss again. */
  .event-id-row input:disabled { opacity: .5; cursor: not-allowed; }
  /* The event open: the way back to the case, its kind over its title as on its card, and on the right its Undo and Redo. */
  .crumbs { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; grid-template-areas: "kind kind kind" "title nav info" "about about about";
    align-items: center; column-gap: 10px; row-gap: 4px; margin: 0 0 12px; padding: 0 0 12px; border-bottom: 1px solid var(--line); }
  .crumbs > .crumb-meta { grid-area: kind; }
  #crumb-by { min-width: 0; overflow-wrap: anywhere; }
  #crumb-author { margin-inline-start: 0; }
  .crumbs > .crumb-title { grid-area: title; }
  .crumbs > .crumb-nav { grid-area: nav; display: flex; gap: 6px; }
  .crumbs > .crumb-nav[hidden] { display: none; }
  .crumbs > #event-info { grid-area: info; box-sizing: border-box; width: 36px; height: 36px; min-width: 36px; padding: 0; display: inline-flex; align-items: center; justify-content: center; }
  .crumbs > #event-info[hidden] { display: none; }
  .event-info-panel { grid-area: about; font: 400 13px/1.5 var(--tl-sans); color: var(--ink-dim); overflow-wrap: anywhere; }
  .event-info-panel[hidden] { display: none; }
  .event-info-panel button { min-width: 0; min-height: 0; padding: 0; border: 0; background: none; color: inherit; font: inherit; text-decoration: underline; cursor: pointer; }
  .event-info-panel button:hover { color: var(--ink); }
  .event-info-panel ul { margin: 4px 0 0; padding-inline-start: 1.2em; }
  .event-info-panel a { color: inherit; }
  .cited { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin: 0 0 14px; padding: 10px 14px;
    border: 1px solid var(--glow-dim); border-radius: 10px; background: var(--warn-bg); font-size: 14px; }
  .cited[hidden] { display: none; }
  @container (max-width: 640px) {
    .editor-head { flex-wrap: wrap; }
    .editor-head .head-actions { flex: 0 1 auto; flex-wrap: wrap; min-width: 0; }
  }
</style>
<div id="case" class="case">
<!-- The case on top (see the design handoff, §4): what it is, with the one Save there is, on while there is something to save, which
     saves the observations too when asked; then its two tabs. -->
<section id="case-panel" class="case-panel" aria-labelledby="case-heading" hidden>
  <header class="editor-head header">
    <div class="head-text title case-identity">
      <!-- What it is, and its id beside it, written where it is shown as the title is (dicté 2026-12-01 : « Dossier 232JKB » en code). -->
      <div class="kicker-line"><span id="case-kicker" class="kicker"></span><span id="case-id" class="case-id"></span></div>
      <h1 id="case-heading" class="editor-title"></h1>
      <span id="dirty" class="dirty" role="status" hidden></span>
    </div>
    <div class="head-actions">
      <!-- What is edited, read (see ReadEditSwitch): in place on a page that switches, else the player on its address. -->
      <button id="read-case" type="button" class="icon-btn" hidden><svg class="icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3.2v9.6L12.5 8z"/></svg></button>
      <!-- The editor on this case, for somebody else (see ShareDialogElement): off while the case has no address to give. -->
      <button id="share-case" type="button" class="icon-btn" aria-haspopup="dialog" disabled><svg class="icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 3 14 7.5 9.5 12V9.3C5.8 9.2 3.8 10.4 2.5 12.8c.4-3.9 2.4-6.6 7-7.3V3z"/></svg></button>
      <button id="save-case" aria-haspopup="dialog" type="button" class="icon-btn" disabled><svg class="icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2.5v8"/><path d="m4.5 7 3.5 3.5L11.5 7"/><path d="M3 13.5h10"/></svg></button>
      <div id="case-tabs">
        <button id="label-events-group" class="icon-btn group-tab" type="button" aria-controls="group-events" aria-expanded="true">${Icons.FOLDER}<span id="events-count" hidden></span></button>
        <button id="render-button" class="icon-btn" type="button" aria-controls="event-item" aria-pressed="false">${caseRenderIcon}</button>
        <button id="label-analysis-group" class="icon-btn group-tab" type="button" aria-controls="group-analysis" aria-expanded="false">${Icons.ANALYSIS}</button>
        <button id="label-case-file-group" class="icon-btn group-tab" type="button" aria-controls="group-case-file" aria-expanded="false">${Icons.FILES}</button>
      </div>
      <button id="case-info" type="button" class="icon-btn" aria-controls="case-summary" aria-expanded="false">${caseInfoIcon}</button>
    </div>
    <p id="case-summary" class="case-summary" hidden></p>
  </header>
  <rr0-share-dialog id="share-dialog"></rr0-share-dialog>
</section>
  <section class="group-panel" id="group-events" aria-labelledby="label-events-group">
    <div id="column-resize" class="column-resize"></div>
    <!-- The case itself while no event is open: its events in the order of time (see renderEvents). Its title and its id are the head's,
         written in place (see InlineTitle). No date: dates are its events' (dicté 2026-12-01 : « les dates ne sont que pour les
         événements »); rr0.org dates a case by its first observation. The tab says what the list is: no heading over it. -->
    <div id="case-overview" class="case-overview" hidden>
      <div class="events-head">
        <input id="events-search" class="events-search" type="search" autocomplete="off" spellcheck="false">
        <button id="add" type="button" class="icon-btn" aria-haspopup="dialog">${Icons.PLUS}</button>
      </div>
      <!-- What the list shows, by kind: a way of reading the chronology, never written in the case (see CaseKindFilter). -->
      <div class="event-filter-row">
        <div id="event-filter" class="event-filter" role="group" hidden></div>
        <button id="group-readings" type="button" class="icon-btn" aria-pressed="false"><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="4" cy="3.5" r="1.6"/><path d="M4 5.1v7.4M4 8.5h3.5M4 12.5h3.5"/><path d="M9.5 8.5h4M9.5 12.5h4"/></svg></button>
      </div>
      <p id="events-none" class="events-none" role="status" hidden></p>
      <div id="event-scroll" class="event-scroll">
        <ol id="event-list" class="event-list"></ol>
        <rr0-scenario-sweep id="scenario-sweep"></rr0-scenario-sweep>
      </div>
    </div>
    <p id="case-problems" class="recording-id-error" role="status" hidden></p>
    <!-- Laid out as every list of the editor is (see ElementList): the picker, 🗑, "+", then the frame of the event picked. -->
    <div id="events-row" class="element-list-row">
      <label class="element-list-picker"><select id="track"></select></label>
      <button id="delete" type="button" class="icon-btn">${Icons.TRASH}</button>
    </div>
    <div id="event-item" class="element-list-body">
    <!-- The event open, in the case: what kind of event above which, as its card says it, and its Undo and Redo. -->
    <nav id="event-crumbs" class="crumbs" hidden>
      <span class="crumb-meta">
        <span id="crumb-kind" class="kind-pill"></span>
        <span id="crumb-by" hidden><span id="crumb-by-label"></span> <span id="crumb-author"></span></span>
      </span>
      <!-- What the event is called, freely, written in place (see InlineTitle): the chip before it says what kind of event it is. -->
      <span id="crumb-title" class="crumb-title"></span>
      <!-- The observation's Undo and Redo, where the events before and after were stepped to: the history beside it does that
           (dicté 2026-11-21, « pour gagner de la hauteur »; see SightingEditorElement.historyControls). -->
      <span id="history-slot" class="history-slot crumb-nav"></span>
      <!-- Last of the row and lit while its panel is open, as the player's own (see sightingTemplate). -->
      <button id="event-info" type="button" class="icon-btn" aria-controls="event-info-panel" aria-expanded="false">${caseInfoIcon}</button>
      <div id="event-info-panel" class="event-info-panel" hidden>
        <button id="event-credits" type="button" aria-controls="event-credits-list" aria-expanded="false"></button>
        <ul id="event-credits-list" hidden></ul>
      </div>
    </nav>
    <!-- Over the observation opened from an interview's link to one of its moments: where it was quoted, and the way back (§5). -->
    <div id="cited" class="cited" role="status" hidden>
      <span id="cited-text"></span>
      <button id="cited-back" type="button" class="pill-btn"><span id="label-back-to-interview"></span></button>
    </div>
    <!-- Who made the event. Not its id: made from its title when the case gives it none (see CaseSession.proposedId), and written in the
         case's file only (dicté 2026-11-21). -->
    <div class="event-id-row" hidden>
      <!-- Who held this interview. Readings show their authors in the header. -->
      <label id="row-event-author" class="row" hidden><span id="label-event-author"></span> <input id="event-author" type="text" size="20" autocomplete="off"/></label>
    </div>
    <!-- Over a frozen event: why its editor takes no input, and the way to thaw it (see CaseEventJson.sealed). -->
    <p id="frozen-note" class="frozen-note" role="status" hidden>
      <span id="frozen-text"></span>
      <button id="thaw" type="button" class="pill-btn"><span id="label-thaw"></span></button>
    </p>
    <section id="recording" class="recording">
      <rr0-sighting-editor id="editor"><span id="recording-dirty" slot="tab-status" class="dirty" role="status" hidden>●</span></rr0-sighting-editor>
    </section>
    <section id="interview-section" class="recording" hidden>
      <rr0-interview-editor id="interview"></rr0-interview-editor>
    </section>
    </div>
  </section>
  <section class="group-panel" id="group-analysis" aria-labelledby="label-analysis-group" hidden></section>
  <section class="group-panel" id="group-case-file" aria-labelledby="label-case-file-group" hidden>
    <div class="row toolbar">
      <span class="input-file-row"><span id="label-import-file"></span> <rr0-input-file id="import" name="import" accept="application/json,.json" placeholder="https://…/case.json"></rr0-input-file></span>
      <button id="export" type="button"></button>
    </div>
    <p id="case-file-note" class="file-note" hidden role="status"></p>
    <div id="case-file-editor" class="file-editor"></div>
  </section>
</div>
<dialog id="dialog" aria-labelledby="dialog-title">
  <form method="dialog" id="form">
    <h3 id="dialog-title"></h3>
    <p id="dialog-message" hidden></p>
    <p id="dialog-error" role="alert" hidden></p>
    <div id="fields-add">
      <label><span id="label-kind"></span> <select id="kind"><option value="observation"></option><option value="reading"></option><option value="interview"></option></select></label>
      <label id="row-of"><span id="label-of"></span> <select id="of"></select></label>
      <label id="row-source"><span id="label-source"></span> <select id="source">
        <option value="blank"></option><option value="file"></option>
      </select></label>
      <label id="row-witness"><span id="label-witness"></span> <select id="witness"></select></label>
      <label id="row-medium"><span id="label-medium"></span> <select id="medium"></select></label>
      <label id="row-observer"><span id="label-observer"></span> <input id="observer" type="text"/></label>
      <label id="row-title"><span id="label-title"></span> <input id="title" type="text"/></label>
      <label id="row-author"><span id="label-author"></span> <input id="author" type="text"/></label>
      <label id="row-date"><span id="label-date"></span> <input id="date" type="date"/></label>
      <div id="row-file" class="row-input-file"><span id="label-file"></span> <rr0-input-file id="add-source" name="add-source" accept="application/json,.json" no-button keep-file></rr0-input-file></div>
    </div>
    <div id="fields-export">
      <label class="check"><input id="export-recordings" type="checkbox" checked/> <span id="label-export-recordings"></span></label>
      ${PlaybackOption.html}
    </div>
    <div class="actions">
      <button id="cancel" type="button" class="pill-btn"></button>
      <button id="ok" type="submit" value="ok" class="pill-btn primary"></button>
    </div>
  </form>
</dialog>
`

type DialogMode = "add" | "delete" | "export" | "leave" | "discard"

/**
 * Edits a case: the recordings its `case.json` lists, the accounts of the observers and the readings
 * of them, one on show at a time in an `<rr0-sighting-editor>` that it holds and that knows nothing
 * of the case. It gives that editor one recording at a time and takes it back when another is
 * chosen, keeps what was changed (see CaseSession), and puts on the editor's own render line the
 * picker and what is done with a recording: interpret an account (a reading is another observation,
 * see InterpretationEventJson), add an account — blank, from a file or from an address — and
 * delete one, which it refuses while a reading still interprets it. Exporting the case and what
 * changed as a zip stands in the editor's file group.
 *
 * What the case lists is its EVENTS, and the picker lists them: an observer's account ("Account by Q. B."), a reading of one, an interview
 * ("Interview of Q. B."). An account or a reading is shown in the `<rr0-sighting-editor>`; an interview, which is no recording, is shown
 * in an `<rr0-interview-editor>` that takes its place and edits the event in place.
 *
 * `src` is passed to the editor, which fetches it: a `case.json` is handed back here (its
 * `caseloaded` event), a plain recording stays the editor's own and this element shows nothing more
 * than the editor. `track` names the recording a case opens on.
 */
/** The tabs of the case's strip: its events, its analysis, its file. */
type CaseGroup = "events" | "analysis" | "file"

export class CaseEditorElement extends HTMLElement {
  private readonly shadow = this.attachShadow({ mode: "open" })
  private readonly editor: SightingEditorElement
  private session?: CaseSession
  private current?: CaseTrack
  /** Whether the case's own fields and its list of events are on show, rather than one event (see the design handoff, §4). */
  private listShown = true
  /** The interview on show, when the picker is on one: then no track is. */
  private currentInterview?: InterviewEvent
  private readonly interviewElement: InterviewEditorElement
  /** The interview element, fetched and defined the first time an interview is shown: most cases have none (see ensureInterview). */
  private interviewReady?: Promise<void>
  /** The group on show: the events, or the file `case.json` as text. */
  private group: CaseGroup = "events"
  /** The analysis of the case, made the first time its tab is opened (see openGroup). */
  private analysis?: CaseAnalysisElement
  /** The file's text editor, loaded the first time the File group is opened (CodeMirror is heavy and most authors never need it). */
  private fileEditor?: SightingFileEditor
  private fileEditorLoading?: Promise<SightingFileEditor>
  /** The text the case last gave the editor, or the editor gave the case: what tells an edit of the author's from one of ours. */
  private fileApplied = ""
  /** The recording editor's words, for the file's text editor: none before they come, in the reader's language only. */
  private editorMessages?: SightingEditorMessages
  /** Empty texts until the reader's come (see Messages.none): nothing shows before them, and English is never fetched for nothing. */
  private messages: CaseEditorMessages = Messages.none<CaseEditorMessages>()
  /** Settled once the element's words, in its reader's language, are on show. */
  ready: Promise<void> = Promise.resolve()
  private said = new SaidTexts(["en"])
  private localeToken = 0
  private language: UfoLanguage = "en"
  private dialogMode: DialogMode = "add"
  /** What loading waits for, while the author is asked about changes that would be lost. */
  private pendingLoad?: () => void
  private dirtyTimer?: number

  constructor() {
    super()
    registerSightingEditor()
    registerDateInput()
    ShareDialogElement.register()
    // Defined before the template is parsed, so that its own are made as what they are: a tag defined later is upgraded only where it is in the
    // page, and an editor New has already taken out (see ReadEditSwitch.startNew) still starts its case, its panels then plain elements.
    ScenarioSweepElement.register()
    this.shadow.innerHTML = TEMPLATE
    customElements.upgrade(this.shadow)
    for (const input of this.shadow.querySelectorAll<InputFileElement>("rr0-input-file")) input.build()
    this.editor = this.shadow.getElementById("editor") as SightingEditorElement
    // The same width as the case's reader keeps: one history, read or edited.
    this.columns = new ColumnResize(this.byId("column-resize"), this.byId("group-events"), () => this.byId("case-overview"), ColumnResize.CASE_HISTORY_KEY,
      ColumnResize.PROPERTY, 44)
    this.interviewElement = this.shadow.getElementById("interview") as InterviewEditorElement
    this.interviewElement.addEventListener(INTERVIEW_CHANGE_EVENT, event => this.interviewChanged((event as CustomEvent<{ field: string, text?: string }>).detail))
    this.interviewElement.addEventListener(QUESTIONNAIRE_SEND_EVENT, event => void this.sendCase((event as CustomEvent<QuestionnaireSend>).detail))
    this.interviewElement.addEventListener(QUESTIONNAIRE_FEED_EVENT, event => void this.feedObservation((event as CustomEvent<{ event: InterviewEvent, json: InterviewJson, report: (count: number) => void }>).detail))
    this.interviewElement.addEventListener(INTERVIEW_SEEK_EVENT, event => void this.followToObservation((event as CustomEvent<{ sighting?: string, at: number }>).detail))
    // A turn of the witness linked to the value it states, pointed at in their observation (see SightingEditorElement.pointSource).
    this.interviewElement.setAttribute("links-values", "")
    this.interviewElement.addEventListener(INTERVIEW_LINK_VALUE_EVENT, event => void this.linkValue((event as CustomEvent<InterviewLinkValue>).detail))
    this.editor.addEventListener("caseloaded", event => {
      event.preventDefault()
      const { json, url } = (event as CustomEvent<{ json: unknown, url?: string }>).detail
      // A case a reader handed over with no address of its own (see OpenFiles.local) is one picked from the disk, as here.
      void this.openCase(json as Parameters<typeof CaseFile.sightingUrls>[0], url ?? location.href, url !== undefined && !OpenFiles.local(url))
    })
    // A recording loaded alone (the `src` attribute, the editor's own fields) is not the open case's any more: a case is made around it, as
    // everything is in a case.
    // A witness of the scene linked to their own observation: the menu's "their account" opens it, as the list does.
    this.editor.addEventListener(CASE_OBSERVATION_EVENT, event => {
      const id = (event as CustomEvent<{ id: string }>).detail.id
      const track = this.session?.tracks.find(candidate => candidate.event.id === id)
      if (track) void this.showTrack(track)
    })
    this.editor.addEventListener("recordingloaded", event => {
      this.closeCase()
      this.makeCase(true, (event as CustomEvent<SightingRecordingJson>).detail)
    })
    // A reading edited is set against its account again: what it took beyond what is known shows on the fields once the changes stop.
    // Not at each of them: the editor says "sightingchange" at every tick of its playback too, and the check, which searches the whole
    // sky for the reading's best case, took 300 ms of every frame there (some 3 images a second on Mount Rainier).
    // A value's basis window asked for the passage it rests on: its interview, at that turn (see BasisInputElement.OPEN_SAID_EVENT).
    // The identifications a draft read in the documents, added beside the observation it drafted (see SightingEditorElement.handOverReadings).
    // The title a draft gave the observation, for its event when it has none (see SightingEditorElement.handOverTitle).
    this.editor.addEventListener(NARRATIVE_TITLE_EVENT, event => {
      if (this.titleDraftedEvent((event as CustomEvent<{ title: string }>).detail.title)) event.preventDefault()
    })
    this.editor.addEventListener(NARRATIVE_READINGS_EVENT, event => {
      if (this.addDraftedReadings((event as CustomEvent<{ readings: NarrativeReading[] }>).detail.readings)) event.preventDefault()
    })
    this.editor.addEventListener("basisopensaid", event => void this.openSaid((event as CustomEvent<{ said: { interview?: string, segment: number, range?: [number, number] } }>).detail.said))
    this.editor.addEventListener("observernamechange", () => {
      if (this.currentInterview || this.current?.kind !== "observer" || !this.session) return
      this.session.keep(this.current, this.editor.sightingData)
      this.refreshEventAuthor()
      this.refreshOverview()
      this.refreshDirty()
    })
    this.editor.addEventListener("recordingedit", () => {
      if (!this.session || !this.current) return
      window.clearTimeout(this.dirtyTimer)
      this.refreshDirty()
    })
    this.editor.addEventListener("sightingchange", () => {
      clearTimeout(this.checkReadingTimer)
      this.checkReadingTimer = setTimeout(() => this.checkReading(), CaseEditorElement.CHECK_READING_AFTER_MS)
    })
    // The case keeps the watch over what would be lost by leaving, for the recordings it holds: the editor does not.
    this.editor.guardsLeaving = false
    // Loading a recording or a case into the editor replaces what is open: asked first when changes were not exported.
    this.editor.addEventListener("beforeload", event => {
      if (!this.dirty) return
      event.preventDefault()
      this.pendingLoad = (event as CustomEvent<{ proceed: () => void }>).detail.proceed
      this.openDialog("discard", this.messages.discardTitle, this.messages.discardQuestion)
    })
    for (const type of ["input", "change", "datechange", "click", "pointerup", "keyup"]) this.shadow.addEventListener(type, () => this.scheduleDirtyCheck(), true)
    this.caseId = new InlineTitle(this.byId("case-id"), id => this.writeCaseField("id", id))
    this.byId("case-id").spellcheck = false
    this.caseSummary = new InlineTitle(this.byId("case-summary"), value => this.writeCaseField("summary", value))
    const info = this.byId("case-info")
    info.addEventListener("click", () => {
      const summary = this.caseSummary.element
      summary.hidden = !summary.hidden
      info.setAttribute("aria-expanded", String(!summary.hidden))
    })
    this.byId("event-info").addEventListener("click", () => this.showEventInfo(this.byId("event-info-panel").hidden))
    this.byId("event-credits").addEventListener("click", () => this.showCredits(this.byId("event-credits-list").hidden))
    this.caseTitle = new InlineTitle(this.byId("case-heading"), title => this.writeCaseField("title", title))
    this.crumbAuthor = new InlineTitle(this.byId("crumb-author"), value => this.writeEventAuthor(value))
    this.eventTitle = new InlineTitle(this.byId("crumb-title"), title => this.writeEventTitle(title))
    this.byId("track").addEventListener("change", () => {
      // The list goes at once: the event takes its place while it loads. What was quoted is no longer what is on show.
      this.byId("cited").hidden = true
      this.listShown = false
      this.refreshOverview()
      const item = this.session ? this.items(this.session)[Number((this.byId("track") as HTMLSelectElement).value)] : undefined
      if (!item) return
      if (item.interview) void this.showInterview(item.interview)
      else void this.showTrack(item.track)
    })
    for (const tab of this.shadow.querySelectorAll<HTMLButtonElement>("#case-tabs .group-tab")) {
      tab.addEventListener("click", () => this.openGroup(CaseEditorElement.GROUPS[tab.getAttribute("aria-controls") ?? ""] ?? "events"))
    }
    this.inputFile("import").addEventListener("filepick", event => {
      const pick = (event as CustomEvent<InputFilePick>).detail
      if (pick.file) void this.importFromFile(pick.file)
      else void this.importFromUrl(pick.url)
    })
    this.byId("add").addEventListener("click", () => this.askAdd())
    this.byId("group-readings").addEventListener("click", () => {
      this.grouping = !this.grouping
      CaseTimeline.rememberGrouping(this.grouping)
      this.refreshOverview()
    })
    // Typed in, the list keeps only the events that hold it, the readings folded away included (see renderEvents).
    this.byId("events-search").addEventListener("input", event => {
      this.query = (event.target as HTMLInputElement).value
      this.refreshOverview()
    })
    this.byId("cited-back").addEventListener("click", () => {
      const from = this.citedFrom
      if (!from || !this.session) return
      const index = (this.items(this.session) as { interview?: InterviewEvent }[]).findIndex(item => item.interview === from)
      if (index >= 0) this.openEvent(index)
    })
    this.byId("render-button").addEventListener("click", () => {
      if (!this.session) return
      // Keep the loaded document and its undo history while only the list is visible.
      this.listShown = this.group === "events" && !this.listShown
      if (this.listShown && !this.currentInterview) this.editor.pause()
      if (this.group !== "events") this.openGroup("events")
      else this.refreshRow()
    })
    this.shareDialog = this.byId("share-dialog") as ShareDialogElement
    this.shareDialog.subject = this.shareSubject
    this.byId("share-case").addEventListener("click", () => this.openShare())
    this.byId("read-case").addEventListener("click", () => this.read())
    this.byId("save-case").addEventListener("click", () => this.askExport(this.byId("save-case")))
    this.byId("delete").addEventListener("click", () => this.askDelete(this.byId("delete")))
    this.byId("event-author").addEventListener("input", () => this.writeEventAuthor(this.input("event-author").value))
    this.byId("thaw").addEventListener("click", () => {
      const track = this.current
      if (!this.session || !track) return
      this.session.seal(track, false)
      this.refreshRow()
    })
    this.byId("export").addEventListener("click", () => this.askExport())
    this.byId("source").addEventListener("change", () => this.syncSourceFields())
    this.byId("kind").addEventListener("change", () => this.syncSourceFields())
    this.input("author").addEventListener("input", () => this.syncReadingDate())
    this.byId("of").addEventListener("change", () => this.syncSourceFields())
    this.input("export-recordings").addEventListener("change", () => {
      const playback = this.input("export-playback")
      playback.disabled = !this.input("export-recordings").checked
      if (playback.disabled) playback.checked = false
      else if (this.onlySealed()) playback.disabled = playback.checked = true
      if (this.dialogMode !== "leave") return
      const note = this.byId("dialog-message")
      note.textContent = this.messages.caseOnlyOnExit
      note.hidden = this.input("export-recordings").checked
    })
    this.byId("cancel").addEventListener("click", () => {
      if (this.dialogMode === "leave") this.proceedAfterDialog()
      else this.closeDialog()
    })
    // Escape closes the dialog without going through the button.
    this.byId("dialog").addEventListener("close", () => { if (!this.dialog.open) this.pendingLoad = undefined })
    this.byId("form").addEventListener("submit", event => {
      event.preventDefault()
      void this.submitDialog()
    })
  }

  static get observedAttributes(): string[] {
    return ["src", IN_PLACE_ATTRIBUTE]
  }

  attributeChangedCallback(name: string, _old: string | null, value: string | null): void {
    if (name === IN_PLACE_ATTRIBUTE) {
      // Switched in place by itself: the page needs nothing more than the attribute (see ReadEditSwitch).
      if (value !== null && !this.switcher) {
        new ReadEditSwitch(reader => this.after(reader), this,
          mode => this.dispatchEvent(new CustomEvent(MODE_CHANGE_EVENT, { detail: mode, bubbles: true, composed: true })))
      }
      this.refreshCaseState()
    }
    if (name === "src" && value) this.editor.setAttribute("src", value)
  }

  private readonly warnBeforeLeaving = (event: BeforeUnloadEvent): void => {
    if (this.leaving || !this.dirty) return
    event.preventDefault()
    event.returnValue = ""
  }

  disconnectedCallback(): void {
    document.removeEventListener("click", this.askBeforeFollowing, true)
    window.removeEventListener("beforeunload", this.warnBeforeLeaving)
    window.clearTimeout(this.dirtyTimer)
  }

  /**
   * Whether anything would be lost by leaving: in a case, the case or any recording of it changed and not exported; and for a
   * recording alone, the recording. What the editor holds is read first, since the case only sees it when asked.
   */
  get dirty(): boolean {
    if (!this.session) return this.editor.dirty
    this.commit()
    return this.session.dirty
  }

  /** Shows whether there is something to lose, a moment after the author stops: a recording is large, and this reads all of it. */
  private scheduleDirtyCheck(): void {
    window.clearTimeout(this.dirtyTimer)
    this.dirtyTimer = window.setTimeout(() => this.refreshDirty(), 600)
  }

  /**
   * Shows what there is to lose, at the two levels it is lost at: the case (anything of it, or of any recording, not
   * exported) and the recording on show (changed since it was loaded, in a case, or since it was loaded or exported, alone).
   */
  private refreshDirty(): void {
    const session = this.session
    if (session) this.commit()
    this.byId("dirty").hidden = !(session && session.dirty)
    this.refreshCaseState()
    const recording = session ? (this.current !== undefined && session.changed(this.current)) : this.editor.dirty
    this.byId("recording-dirty").hidden = !recording
  }

  /** Set once the author agreed to leave, so that the page going away is not asked about a second time. */
  private leaving = false

  /**
   * Leaving by one of the page's own links is asked here, in the page, since a browser asks for the page being left
   * only when it chooses to — and not at all of a page nobody typed in. A modified click, a new tab, a link to the
   * same page are left alone.
   */
  private readonly askBeforeFollowing = (event: MouseEvent): void => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    const anchor = event.composedPath().find((node): node is HTMLAnchorElement => node instanceof HTMLAnchorElement)
    if (!anchor || !anchor.href || (anchor.target && anchor.target !== "_self") || anchor.hasAttribute("download")) return
    const target = new URL(anchor.href, location.href)
    if (target.href === location.href || (target.origin === location.origin && target.pathname === location.pathname && target.search === location.search && target.hash !== "")) return
    if (!this.dirty) return
    event.preventDefault()
    event.stopPropagation()
    if (this.dialog.open) this.closeDialog()
    this.pendingLoad = () => {
      this.leaving = true
      location.assign(target.href)
    }
    if (this.session) {
      const save = this.byId("save-case")
      save.scrollIntoView?.({ block: "nearest", behavior: "instant" })
      this.askExport(save, "leave")
    } else {
      this.openDialog("discard", this.messages.discardTitle, this.messages.leaveQuestion, this.messages.leaveOk)
    }
  }

  connectedCallback(): void {
    document.addEventListener("click", this.askBeforeFollowing, true)
    window.addEventListener("beforeunload", this.warnBeforeLeaving)
    const src = this.getAttribute("src")
    if (src && this.editor.getAttribute("src") !== src) this.editor.setAttribute("src", src)
    this.ready = this.loadLocale()
    // Started blank: a case, with a blank observation in it; its questionnaires when a case template says how it starts (see caseStart). Not
    // when a file was asked for meanwhile, which comes in its own case.
    if (!src && !this.session) this.ready = this.ready.then(() => this.getAttribute("src") || this.session ? undefined : this.startCase(this.caseStart))
  }

  /**
   * How a case started blank here is to start (see CaseTemplate), set before the editor is placed: the questionnaires its witness is asked to fill
   * in, and where it opens. None: a case with a blank observation, and no questionnaire.
   */
  caseStart?: CaseStart

  /**
   * Starts a case around the blank observation on show; as `start` says when there is one: its questionnaires, each an interview of the case, the
   * first one's form open when it starts there. Their answers are what the observation is then given (see QuestionnaireFeed).
   */
  async startCase(start?: CaseStart): Promise<void> {
    if (start) this.caseStart = start
    this.makeCase(false)
    if (!start?.questionnaires?.length) return
    const added = await this.addStartQuestionnaires()
    if (added[0] && CaseTemplates.step(start) === "questionnaire") await this.showInterview(added[0])
  }

  /** The recording on show, whichever it is. */
  get sightingData(): SightingRecordingJson {
    return this.editor.sightingData
  }

  set sightingData(readable: SightingRecordingJson) {
    // One version of the format is read, and a file of any other is refused rather than misread (see FormatVersion).
    const json = FormatVersion.recording(readable)
    this.closeCase()
    this.editor.documentUrl = undefined
    this.editor.sightingData = json
    // In a case of its own, as everything is.
    this.makeCase(false, json)
  }

  /** Opens or shuts what is to be known of the recording on show; its credits wait for their own link, as in the player's panel. */
  private showEventInfo(shown: boolean): void {
    this.byId("event-info").setAttribute("aria-expanded", String(shown))
    this.byId("event-info-panel").hidden = !shown
    this.showCredits(false)
  }

  /** What the recording on show owes to others, read as it is asked for: the map's photograph may have changed since. */
  private showCredits(shown: boolean): void {
    const list = this.byId("event-credits-list")
    if (shown) this.editor.fillCredits(list)
    this.byId("event-credits").setAttribute("aria-expanded", String(shown))
    list.hidden = !shown
  }

  /** The editor that holds the recording on show, for whoever needs more of it than this element offers. */
  get sightingEditor(): SightingEditorElement {
    return this.editor
  }

  /** The case being edited, if one is open. */
  get caseSession(): CaseSession | undefined {
    return this.session
  }

  private byId(id: string): HTMLElement {
    return this.shadow.getElementById(id)!
  }

  private async loadLocale(): Promise<void> {
    const token = ++this.localeToken
    const preferences = HostLocale.preferencesFor(this)
    const language = selectLocale(preferences, UFO_SUPPORTED_LANGUAGES) as UfoLanguage
    const [messages, editorMessages, checkWords] = await Promise.all([CASE_EDITOR_MESSAGES.load(language), SIGHTING_EDITOR_MESSAGES.load(language), READING_CHECK_TEXTS.load(language)])
    if (token !== this.localeToken) return
    this.said = new SaidTexts(preferences)
    this.language = language
    this.messages = messages
    this.readingCheck = new ReadingCheck(checkWords)
    this.bestCases = new BestCaseSearch(checkWords)
    this.editorMessages = editorMessages
    this.applyMessages()
    this.refreshRow()
    // The interviews a value may be said to rest on are named in the words that have just come, not in none.
    void this.showInterviewSources()
    const share = await this.shareDialog.useLanguage(language)
    if (!share || token !== this.localeToken) return
    this.shareMessages = share
    this.byId("share-case").setAttribute("aria-label", share.share)
    this.refreshCaseState()
  }

  private applyMessages(): void {
    // The dialog's ✕ and its click beside it, answering as Cancel and Escape do (see WindowClose).
    WindowClose.dialog(this.dialog, this.messages.cancel, () => this.closeDialog())
    const m = this.messages
    const text = (id: string, value: string): void => { this.byId(id).textContent = value }
    text("case-kicker", m.caseHeading)
    const eye = this.byId("render-button")
    eye.title = m.showRender
    eye.setAttribute("aria-label", m.showRender)
    text("label-back-to-interview", m.backToInterview)
    this.byId("case-info").title = m.caseSummary
    this.byId("case-info").setAttribute("aria-label", m.caseSummary)
    this.byId("event-info").title = m.eventInfo
    this.byId("event-info").setAttribute("aria-label", m.eventInfo)
    text("event-credits", m.eventCredits)
    this.byId("save-case").title = m.exportButton
    this.byId("save-case").setAttribute("aria-label", m.exportButton)
    this.byId("read-case").setAttribute("aria-label", m.readButton)
    this.byId("read-case").title = m.readTitle
    for (const [id, label] of [["label-events-group", m.eventsTab], ["label-analysis-group", m.analysisTab], ["label-case-file-group", m.fileTab]]) {
      const button = this.byId(id)
      button.title = label
      button.setAttribute("aria-label", label)
    }
    text("label-import-file", m.importFile)
    // The picker has no label: what it shows is the event, and what kind it is, in each option.
    this.byId("track").setAttribute("aria-label", m.event)
    text("label-kind", m.kindField)
    text("label-witness", m.witnessField)
    text("label-medium", m.mediumField)
    for (const id of ["dirty", "recording-dirty"]) {
      this.byId(id).title = m.unsavedChanges
      this.byId(id).setAttribute("aria-label", m.unsavedChanges)
    }
    text("export", m.exportButton)
    if (this.editorMessages) {
      text("label-export-playback", this.editorMessages.exportPlayback)
      text("export-playback-hint", this.editorMessages.exportPlaybackHint)
    }
    text("label-export-recordings", m.exportAlso)
    text("label-title", m.titleField)
    text("label-author", m.authorField)
    text("label-date", m.caseTime)
    text("label-of", m.interpretationOf)
    text("label-source", m.sourceField)
    text("label-observer", m.observerField)
    text("label-file", m.fileField)
    for (const input of this.shadow.querySelectorAll<InputFileElement>("rr0-input-file")) input.messages = m
    text("ok", m.ok)
    text("cancel", m.cancel)
    const source = this.byId("source") as HTMLSelectElement
    ;[m.sourceBlank, m.sourceFile].forEach((label, index) => { source.options[index].textContent = label })
    const kind = this.byId("kind") as HTMLSelectElement
    ;[m.kindObservation, m.kindReading, m.kindInterview].forEach((label, index) => { kind.options[index].textContent = label })
    const group = this.byId("group-readings")
    group.title = m.groupReadings
    group.setAttribute("aria-label", m.groupReadings)
    this.columns.label(m.resizeColumns)
    this.byId("add").title = m.addHint
    this.byId("add").setAttribute("aria-label", m.addHint)
    this.byId("delete").title = m.deleteRecording
    this.byId("label-thaw").textContent = m.thawButton
    this.byId("delete").setAttribute("aria-label", m.deleteRecording)
  }

  // -- The groups ----------------------------------------------------------------------------------

  /** Each header action by the panel it shows. */
  private static readonly GROUPS: Readonly<Record<string, CaseGroup>> = { "group-events": "events", "group-analysis": "analysis", "group-case-file": "file" }

  /** Show one case panel at a time, keeping the selected item when switching panels. */
  private openGroup(group: CaseGroup, inspect?: CaseTrack): void {
    this.group = group
    for (const tab of this.shadow.querySelectorAll<HTMLButtonElement>("#case-tabs .group-tab")) {
      tab.setAttribute("aria-expanded", String(CaseEditorElement.GROUPS[tab.getAttribute("aria-controls") ?? ""] === group))
    }
    if (group === "analysis") void this.showAnalysis(inspect)
    if (group === "file") {
      void this.loadFileEditor().then(() => this.syncFileEditor(), () => this.showFileNote(this.messages.loadFailed, "error"))
    } else {
      this.leaveFile()
    }
    this.refreshRow()
  }

  /** What is on show, from where things stand: the picker and the event, or the file; a recording alone has neither tab. */
  private applySections(): void {
    const session = this.session
    const events = session === undefined || this.group === "events"
    this.byId("events-row").hidden = session === undefined
    this.byId("group-events").hidden = !events
    this.byId("group-case-file").hidden = session === undefined || this.group !== "file"
    this.byId("group-analysis").hidden = session === undefined || this.group !== "analysis"
    this.byId("recording").hidden = this.currentInterview !== undefined
    this.byId("interview-section").hidden = this.currentInterview === undefined
    this.byId("history-slot").hidden = this.currentInterview !== undefined
  }

  private showFileNote(message: string | undefined, kind: "info" | "error" = "info"): void {
    MessageStyle.show(this.byId("case-file-note"), message, kind)
  }

  /** The case as the text of its file. */
  private fileText(): string {
    return this.session ? JSON.stringify(this.session.json, null, 2) + "\n" : ""
  }

  /** The text editor, a chunk of its own fetched the first time the File group is opened. */
  private loadFileEditor(): Promise<SightingFileEditor> {
    this.fileEditorLoading ??= (async () => {
      await this.ready
      this.showFileNote(this.messages.fileLoading)
      try {
        const [{ SightingFileEditor }, { default: schema }] = await Promise.all([import("./SightingFileEditor.js"), import("../generated/caseSchema.json")])
        const text = this.fileText()
        this.fileApplied = text
        this.fileEditor = new SightingFileEditor(this.byId("case-file-editor"), text, edited => this.onFileEdited(edited), this.editorMessages!.fileEditorLabel,
          { baseline: text, phrases: this.editorMessages!.fileSearchPhrases, schema: schema as never, language: this.language })
        return this.fileEditor
      } catch (error) {
        this.fileEditorLoading = undefined
        throw error
      } finally {
        this.showFileNote(undefined)
      }
    })()
    return this.fileEditorLoading
  }

  /** Puts the case in the text when the File group is opened, or after the case was changed from somewhere else (loaded, edited on the form). */
  private syncFileEditor(): void {
    if (!this.fileEditor || !this.session) return
    this.commit()
    const text = this.fileText()
    this.fileApplied = text
    this.fileEditor.replaceText(text, false)
    this.showFileNote(undefined)
  }

  /**
   * The author edited the text. What reads as a case is the case now: its events are those of the text, the recordings it still lists keep
   * what was loaded or edited of them. What does not read yet leaves the case as it was, and says so, until it does.
   */
  private onFileEdited(text: string): void {
    const session = this.session
    if (!session) return
    // Back to the text the case already has, from one it could not read: nothing to apply, and nothing wrong any more.
    if (text === this.fileApplied) {
      this.showFileNote(undefined)
      return
    }
    let json: unknown
    try {
      json = JSON.parse(text)
    } catch {
      this.showFileNote(this.messages.fileInvalid, "error")
      return
    }
    if (!CaseFile.isCase(json)) {
      this.showFileNote(this.messages.fileInvalid, "error")
      return
    }
    try {
      CaseFile.check(json)
    } catch (error) {
      this.showFileNote(error instanceof FormatVersionError ? error.said(this.messages.formatVersionError) : this.messages.fileInvalid, "error")
      return
    }
    this.fileApplied = text
    this.showFileNote(undefined)
    // Spaces, blank lines, a different order of lines: the same case, which is not a change of it.
    if (JSON.stringify(json) === JSON.stringify(session.json)) return
    session.replaceJson(json)
    // What was on show may be gone from the case: the picker then falls back on what is there when the events are shown again.
    if (this.current && !session.tracks.includes(this.current)) this.current = undefined
    if (this.currentInterview && !session.interviews.includes(this.currentInterview)) this.currentInterview = undefined
    this.refreshRow()
    this.scheduleDirtyCheck()
  }

  /** Back to the events: what the text did to the case may have taken away what was on show. */
  private leaveFile(): void {
    const session = this.session
    if (!session) return
    if (this.current === undefined && this.currentInterview === undefined) {
      const next = session.tracks.find(track => track.kind === "observer") ?? session.tracks[0]
      if (next) void this.showTrack(next)
    } else if (this.currentInterview) {
      this.interviewElement.event = this.currentInterview
    }
  }

  /** Runs what replaces the case, after asking when changes would be lost. */
  private guarded(action: () => void): void {
    if (!this.dirty) {
      action()
      return
    }
    this.pendingLoad = action
    this.openDialog("discard", this.messages.discardTitle, this.messages.discardQuestion)
  }

  private async importFromFile(file: File): Promise<void> {
    try {
      const json = JSON.parse(await file.text())
      this.guarded(() => void this.importCase(json, new URL("case.json", location.href).href, false))
    } catch {
      this.showFileNote(this.messages.loadFailed, "error")
    }
  }

  private async importFromUrl(url: string): Promise<void> {
    try {
      const absolute = new URL(url, location.href).href
      const json = await SightingFetch.json(absolute)
      this.guarded(() => void this.importCase(json, absolute, true))
    } catch {
      this.showFileNote(this.messages.loadFailed, "error")
    }
  }

  /** Opens a case read from a file or an address, in the place of the one open. */
  private async importCase(json: unknown, url: string, fromAddress: boolean): Promise<void> {
    if (!CaseFile.isCase(json)) {
      this.showFileNote(this.messages.fileNotACase)
      return
    }
    try {
      await this.openCase(json, url, fromAddress)
    } catch (error) {
      this.showFileNote(error instanceof FormatVersionError ? error.said(this.messages.formatVersionError) : this.messages.fileNotACase)
      return
    }
    this.syncFileEditor()
    this.showFileNote(undefined)
  }

  // -- The case ------------------------------------------------------------------------------------

  /**
   * Opens a case: the recordings it lists are the tracks, one on show at a time. Opens on the one the
   * `track` attribute names, else the first account.
   */
  /** @param fromAddress Whether `url` is where the case was read from, rather than where a file picked from the disk would stand. */
  private async openCase(json: Parameters<typeof CaseFile.sightingUrls>[0], url: string, fromAddress: boolean): Promise<void> {
    CaseFile.check(json)
    const session = new CaseSession(json, url)
    this.sourceUrl = fromAddress ? url : undefined
    this.wrappedFrom = undefined
    if (session.tracks.length === 0) throw new Error("A case with no recording has nothing to edit")
    this.session = session
    this.current = undefined
    const wanted = this.getAttribute("track")
    // Relative to the case, as a recording of it is.
    const absolute = wanted ? new URL(wanted, url).href : undefined
    const start = session.tracks.find(track => track.url === absolute) ?? session.tracks.find(track => track.kind === "observer") ?? session.tracks[0]
    // A case opens on itself, its events listed; on one of them only when it is asked for by name.
    this.listShown = absolute === undefined
    await this.showTrack(start)
    void this.readAccounts(session)
  }

  /**
   * Reads the observations of the case not read yet, once the first is on show: the witness's own reading is in the file of the observation
   * (see CaseSession.separateWitnessReading), and was missing from the list until that observation was opened. One after the other, each
   * listed as it comes. One that cannot be read says so when it is opened.
   */
  private async readAccounts(session: CaseSession): Promise<void> {
    for (const track of session.tracks.filter(({ kind, recording }) => kind === "observer" && !recording)) {
      if (this.session !== session) return
      if (track.recording) continue
      const listed = session.tracks.length
      try {
        await this.loadTrack(track)
      } catch {
        continue
      }
      this.readAhead.add(track)
      if (this.session === session && session.tracks.length !== listed) this.refreshOverview()
    }
  }

  /** The observations read for the list and not opened yet: opening one is still the first time the editor holds it (see showTrack). */
  private readonly readAhead = new WeakSet<CaseTrack>()

  private closeCase(): void {
    if (!this.session) return
    this.session = undefined
    this.current = undefined
    this.currentInterview = undefined
    this.editor.readingOf = undefined
    this.editor.reconstructionChoices = undefined
    this.refreshRow()
  }

  /**
   * Keeps what the editor holds in the track on show, to be put back when it is shown again — once the author has done
   * something to it. A recording only looked at keeps what was loaded: the editor fills in what it can derive (a weather, a
   * zone) a moment after, and that is not a change anybody made, nor one worth warning about.
   */
  /**
   * Adds each reading a draft gave to the case, as a reading of the observation on show: its scene is the observation's as just drafted,
   * its bodies the reading's own. Says whether it could, which it cannot outside a case or on anything but an observation.
   */
  /**
   * Titles the observation on show with the title its draft gave it, if its event has none and is not frozen: a title someone typed, or
   * the file came with, is theirs. Whether it was.
   */
  private titleDraftedEvent(title: string): boolean {
    const session = this.session
    const account = this.current
    if (!session || !account || account.kind !== "observer" || this.currentInterview || title.trim() === "") return false
    if (CaseSession.sealed(account.event)) return false
    const event = account.event as { title?: unknown }
    if (this.said.read(event.title as never)) return false
    event.title = this.said.write(undefined, title.trim(), this.language)
    session.touch()
    this.refreshRow()
    this.scheduleDirtyCheck()
    return true
  }

  private addDraftedReadings(readings: readonly NarrativeReading[]): boolean {
    const session = this.session
    const account = this.current
    if (!session || !account || account.kind !== "observer" || this.currentInterview) return false
    // The observation as drafted, which the readings take their scene from: kept whether or not the editor has yet marked itself edited,
    // which it does only once the draft's change has settled. Kept only when edited, the readings took the blank observation's scene:
    // no time, no place, no look, nothing to render.
    if (CaseSession.sealed(account.event)) return false
    this.session!.keep(account, this.editor.sightingData)
    for (const drafted of readings) {
      const reading = session.addReading(account, drafted.time ?? this.readingDate(account, drafted.by ?? ""), drafted.title, drafted.by ? [{ title: drafted.by }] : undefined)
      reading.recording!.interpretation = {
        ...(drafted.title !== undefined ? { title: drafted.title } : {}),
        ...drafted.interpretation
      } as SightingRecordingJson["interpretation"]
    }
    this.refreshRow()
    return true
  }

  private commit(): void {
    if (this.session && this.current && this.editor.edited) this.session.keep(this.current, this.editor.sightingData)
  }

  private async loadTrack(track: CaseTrack): Promise<void> {
    const session = this.session
    if (!track.recording) {
      const fetched = await SightingFetch.recording(track.url)
      // The overview and the editor may fetch the same account concurrently. Keep the
      // already unpacked recording when the second response arrives.
      if (track.recording) return
      track.recording = FormatVersion.recording(fetched as SightingRecordingJson)
      track.loaded = JSON.stringify(track.recording)
    }
    if (session?.tracks.includes(track)) session.separateWitnessReading(track)
  }

  /**
   * Gives the editor the other observations of the case: their ids and titles to link a witness of the scene to, and, read, those its
   * witnesses are linked to (DecorObject.sighting), which say where they stand (see WitnessLinks). All of them are read, for a link the author
   * makes now to place its witness at once. An account that cannot be read leaves its witness where the file has them.
   */
  private async giveCase(session: CaseSession, track: CaseTrack): Promise<void> {
    const others = session.tracks.filter(other => other !== track && other.kind === "observer" && other.event.id !== undefined)
    const read = new Map<string, Sighting>()
    for (const other of others) {
      try {
        await this.loadTrack(other)
        read.set(other.event.id!, fromSightingJson(other.recording!))
      } catch {
        // Unread, the witness stays where the file has them.
      }
    }
    this.editor.setCase(id => read.get(id), others.map(other => ({ value: other.event.id!, label: (other.event.title ?? other.event.id!) as SaidText })))
  }

  /** Shows a recording of the case in the editor, the one on show having been kept first. */
  private async showTrack(track: CaseTrack): Promise<void> {
    const session = this.session
    if (!session) return
    this.commit()
    this.currentInterview = undefined
    this.editor.passages = undefined
    // Behind the loader until it is whole, as the player shows a recording (see SightingEditorElement.holdForNewScene).
    this.editor.holdForNewScene()
    try {
      const ahead = this.readAhead.delete(track) && !session.changed(track)
      const fresh = !track.recording || ahead
      await this.loadTrack(track)
      // A reading's `explains` are the shapes of the account it reads: that one is loaded too.
      let account = session.accountOf(track)
      // Older cases refer to the recording id, which is only known after loading the account.
      if (track.kind === "reading" && !account) {
        for (const candidate of session.tracks) {
          if (candidate.kind !== "observer" || candidate.recording) continue
          await this.loadTrack(candidate).catch(() => undefined)
          account = session.accountOf(track)
          if (account) break
        }
      }
      if (account) await this.loadTrack(account)
      this.layMostFavourable(track)
      this.current = track
      this.editor.documentUrl = track.url
      this.editor.readingOf = account?.recording
      // The readings of an account are candidates of its own (see CandidatesView): they are read for it.
      const readings = track.kind === "observer" ? session.readingsOf(track) : []
      for (const reading of readings) {
        await this.loadTrack(reading).catch(() => undefined)
        this.layMostFavourable(reading)
      }
      // Their plain values: a kind computes from numbers, and a value written with its provenance ({ value, basis }) is not one. That holds
      // of the interpretation as a whole too: a reading may say on what it rests as a whole ({ value: { bodies… }, basis, source }), and its
      // bodies are then under `value`. Read raw, such a reading had no `bodies` and failed the whole recording's loading.
      this.editor.readings = readings
        .map(reading => ({ reading, interpretation: CaseEditorElement.plainInterpretation(reading.recording) }))
        .filter(({ interpretation }) => interpretation?.bodies?.length || InterpretationKinds.computes(interpretation, InterpretationRegistry.kinds()))
        .map(({ reading, interpretation }) => ({ id: reading.event.id ?? session.proposedId(reading), label: this.labelOf(reading, session.tracks.indexOf(reading)), interpretation: interpretation! }))
      const witnessed = track.kind === "observer" ? readings.find(reading => CaseSession.isWitnessReading(reading, track))
        : account && CaseSession.isWitnessReading(track, account) ? track : undefined
      this.editor.witnessReading = CaseEditorElement.plainInterpretation(witnessed?.recording)
      this.editor.hvs = track.kind === "observer" ? this.hvsOf(session, track) : undefined
      // Before the recording, for its witnesses linked to their own observations to stand where those have them as it loads (see WitnessLinks).
      await this.giveCase(session, track)
      this.editor.sightingData = structuredClone(track.recording!)
      // Loaded again, the editor's fields hold no marks: checked whatever was checked before.
      this.checked = undefined
      this.checkReading()
      // What the editor holds right after loading is what "changed" is measured from: it does not
      // write a recording back byte for byte, and a track only looked at is not one to write.
      if (fresh && !track.aside) session.keep(track, this.editor.sightingData, true)
      if (account && account.loaded === undefined) session.keep(account, account.recording!, true)
    } catch {
      this.showError(this.messages.loadFailed)
    }
    this.refreshRow()
    void this.showPassages(track)
    void this.showInterviewSources()
    this.showUncertainParts(track)
    if (this.toLocate.has(track)) {
      const countries = this.toLocate.get(track)
      this.toLocate.delete(track)
      await this.editor.locateSaidPlace(countries)
    }
  }

  /**
   * The observations given where their witness said they were (see feedObservation), to be looked up when next shown: in the countries their
   * questionnaire says, if it does.
   */
  private readonly toLocate = new WeakMap<CaseTrack, string[] | undefined>()

  /**
   * Gives the observation on show the parts of the case's uncertain conditions that are said of it (see SightingEditorElement.uncertainParts):
   * its dates, its places. None for a reading, which reads an account's.
   */
  private showUncertainParts(track: CaseTrack): void {
    const session = this.session
    const panel = this.byId("scenario-sweep") as ScenarioSweepElement
    if (typeof panel.releaseParts === "function") panel.releaseParts()
    if (!session || track.kind !== "observer" || typeof panel.conditionsPart !== "function") {
      this.editor.uncertainParts = undefined
      return
    }
    this.editor.uncertainParts = {
      time: panel.conditionsPart("time"),
      places: panel.conditionsPart("places"),
      timeStated: () => session.json.conditions?.time !== undefined,
      placesStated: () => session.json.conditions?.places !== undefined
    }
  }

  private passagesToken = 0
  private sourcesToken = 0

  /**
   * Gives the recording on show the case's interviews and their turns of speech, so that a value of it can be said to rest on the passage
   * where the witness said it (see ValueSource.said and Provenance's note on citations as the history of what was said).
   *
   * The interviews belong to the case and the editor of a recording knows none: without this it offers no passage, which is right for a
   * recording opened on its own and wrong inside a case.
   */
  private async showInterviewSources(): Promise<void> {
    const session = this.session
    const token = ++this.sourcesToken
    this.editor.interviewSources = undefined
    if (!session || session.interviews.length === 0) return
    const { InterviewFile } = await import("../engine/persistence/interviewJson.js")
    const items = this.items(session) as { interview?: InterviewEvent }[]
    const only = session.interviews.length === 1
    const choices: NonNullable<SourceChoices["interviews"]> = []
    for (const interview of session.interviews) {
      const json = await this.transcriptOf(interview)
      if (!json || !Array.isArray(json.segments)) continue
      const id = interview.id
      choices.push({
        // The only interview a case holds needs no id in what is written (see SaidIn.interview); one of several without an id cannot be pointed at.
        ...(only || id === undefined ? {} : { id }),
        label: this.optionLabel({ interview }, items.findIndex(candidate => candidate.interview === interview)),
        segments: json.segments.map((segment, index) => {
          const said = InterviewFile.said(segment) ?? ""
          const quoted = said.length > 80 ? `${said.slice(0, 77)}…` : said
          return { index, label: said === "" ? "" : `${InterviewFile.speakerName(json, segment.speaker)}${this.messages.colon}${quoted}` }
        })
      })
    }
    if (token !== this.sourcesToken || choices.length === 0) return
    this.editor.interviewSources = choices
  }

  /**
   * Marks on the reading on show the fields of the values it took beyond what is known of its account's (see ReadingCheck): its time and
   * place outside their ranges, and the hour for a Sun that does not light the scene as the picture does (the hour is what moving the
   * Sun usually means, though the place and the heading move it too, as the field's title says). Nothing on an account.
   */
  /** See the "sightingchange" listener: how long the recording has to stay as it is before its reading is checked again. */
  private static readonly CHECK_READING_AFTER_MS = 250
  private checkReadingTimer?: ReturnType<typeof setTimeout>
  /** The reading last checked, as it was then (see checkReading): a pause after playing changed nothing, and the check is not run again. */
  private checked?: { track: CaseTrack, account: unknown, text: string }

  private checkReading(): void {
    clearTimeout(this.checkReadingTimer)
    const track = this.current
    const account = track && this.session ? this.session.accountOf(track) : undefined
    if (!track || track.kind !== "reading" || !account?.recording) {
      this.checked = undefined
      this.editor.markBeyondKnown([])
      this.editor.setReadingBounds({})
      return
    }
    // Not again for a reading that has not changed: each check searches the whole sky for its best case, 300 to 600 ms that froze the
    // editor at every pause of Mount Rainier's playback. Its text is some 25 ms of it.
    const reading = this.editor.sightingData
    const text = JSON.stringify(reading)
    if (this.checked && this.checked.track === track && this.checked.account === account.recording && this.checked.text === text) return
    this.checked = { track, account: account.recording, text }
    // What the bounds of the account's values say, the fields themselves keep to; the rest (the Sun) is marked below.
    const known = Provenance.strip(account.recording).provenance
    const rangeOf = (path: string) => known.at(path)?.range
    const time = rangeOf("time"), lat = rangeOf("place.locations.0.lat"), lng = rangeOf("place.locations.0.lng")
    // The hour, by the light: the nearest of that day at which the reading's Sun, with its place and heading as they are now, lights the
    // scene as the picture shows it.
    const lighting = Provenance.strip(account.recording).recording.lighting
    this.editor.setReadingBounds({
      ...(typeof time === "string" ? { time } : {}),
      ...(lighting ? { hour: (asked: SightingTime) => ReadingCheck.nearestLit(lighting, asked, this.editor.sightingData) } : {}),
      ...(Array.isArray(lat) ? { lat } : {}),
      ...(Array.isArray(lng) ? { lng } : {})
    })
    const failed = (this.readingCheck?.findingsOf(account.recording, reading) ?? []).filter(finding => finding.outcome === "fails" && finding.path)
    this.editor.markBeyondKnown(failed.map(finding => ({
      path: finding.path === "lighting" ? "time" : finding.path!,
      why: this.said.read(finding.text as never) ?? ""
    })))
  }

  /** The transcript of an interview of the case as an object: what the author edited, else the file at its address (relative to the case). */
  private async transcriptOf(interview: InterviewEvent): Promise<InterviewJson | undefined> {
    const session = this.session
    if (!session) return undefined
    try {
      // Imported as in showPassages: a case editor that opens no interview does not load it.
      const { InterviewFile } = await import("../engine/persistence/interviewJson.js")
      const text = session.transcriptText(interview)
      if (text !== undefined) return InterviewFile.read(JSON.parse(text))
      if (interview.url) return InterviewFile.read(await SightingFetch.json(new URL(interview.url, session.url ?? location.href).href))
    } catch {
      // an interview whose transcript cannot be read tells of nothing
    }
    return undefined
  }

  /**
   * Under an observation, the passages of the case's interviews that tell of its moments, each a link back to the passage and the time a link to the
   * moment itself: the other way round from an interview's passage that follows to the observation.
   */
  private async showPassages(track: CaseTrack): Promise<void> {
    const session = this.session
    const token = ++this.passagesToken
    this.editor.passages = undefined
    // A case without interviews has no passages to look for, and none of the interview code to load.
    if (!session || track.kind !== "observer" || session.interviews.length === 0) return
    // The words that frame a quotation are the language's: none till it has come (see loadLocale), and a passage would say its speaker only.
    const [{ InterviewFile }] = await Promise.all([import("../engine/persistence/interviewJson.js"), this.ready])
    if (token !== this.passagesToken) return
    const id = track.event.id ?? session.proposedId(track)
    const found: { interview: InterviewEvent, json: InterviewJson, passage: InterviewPassage }[] = []
    for (const interview of session.interviews) {
      const json = await this.transcriptOf(interview)
      if (!json || !Array.isArray(json.segments)) continue
      // An interview's file may not say whom it was held with: the case's event does.
      const held = { ...json, interviewOf: json.interviewOf ?? interview.interviewOf }
      for (const passage of InterviewFile.passagesAbout(held, id)) found.push({ interview, json, passage })
    }
    if (token !== this.passagesToken || this.current !== track || found.length === 0) return
    // Listed by the editor, under the observation's own Moments: the quotation is the link to the passage, in the interview it is from, which
    // the tooltip names ("Reported in Interview of Q. B.").
    const items = this.items(session) as { interview?: InterviewEvent }[]
    this.editor.passages = found.sort((a, b) => a.passage.at - b.passage.at).map(({ interview, json, passage }) => {
      const where = `${this.messages.passagesHeading} ${this.optionLabel({ interview }, items.findIndex(candidate => candidate.interview === interview))}`
      const said = InterviewFile.quoted(passage)
      return {
        at: passage.at,
        clock: InterviewFile.clock(passage.at, true),
        said: said === "" ? where : `${InterviewFile.speakerName(json, passage.speaker)}${this.messages.colon}${this.messages.quoted.replace("{text}", said.length > 120 ? `${said.slice(0, 117)}…` : said)}`,
        cited: InterviewFile.cited(json, passage, title => this.said.read(title),
          this.said.read(interview.title as never) || this.said.read(json.title) || this.interviewName(session, interview), this.messages.colon),
        where,
        open: () => void this.showInterview(interview).then(() => this.interviewElement.revealSegment(passage.index, passage.range))
      }
    })
  }

  /**
   * A turn of the interview on show is to be linked to the value it states: the observation it tells of is shown (the one of its first
   * moment, else the one of whom the interview was held with), at that moment when it is linked to one, and the value is pointed at there.
   */
  private async linkValue(link: InterviewLinkValue): Promise<void> {
    const session = this.session
    const interview = this.currentInterview
    // One of several interviews without an id cannot be named in what is written (see SaidIn.interview).
    if (!session || !interview || (session.interviews.length > 1 && interview.id === undefined)) return
    const ref = link.refs[0]
    const observers = session.tracks.filter(candidate => candidate.kind === "observer")
    const track = (ref?.sighting === undefined ? undefined : observers.find(candidate => (candidate.event.id ?? session.proposedId(candidate)) === ref.sighting))
      ?? session.intervieweesOf(interview).find(candidate => candidate.kind === "observer")
      ?? observers[0]
    if (!track) return
    this.listShown = false
    await this.showTrack(track)
    if (ref) this.editor.seekTo(ref.at)
    // As the window's list of passages names it (see showInterviewSources): the only interview of a case needs no id.
    const said = { ...(session.interviews.length === 1 ? {} : { interview: interview.id }), segment: link.segment, ...(link.range ? { range: link.range } : {}) }
    const quote = link.quote.length > 120 ? `${link.quote.slice(0, 117)}…` : link.quote
    await this.editor.pointSource({ said }, this.messages.quoted.replace("{text}", quote))
    // Back to where the author left the interview, linked or given up: the turn, which says what it is now the source of. Not when they
    // went elsewhere meanwhile (another event opened).
    if (this.current !== track) return
    this.listShown = false
    await this.showInterview(interview)
    void this.interviewElement.revealSegment(link.segment, link.range)
  }

  /**
   * Gives the interview on show what each of its turns is the source of: the values of the observations whose source is said to be it
   * (see ValueSource.said), named as the observation's editor names its fields, at the moment they are held at.
   */
  private async refreshValueLinks(interview: InterviewEvent): Promise<void> {
    const session = this.session
    if (!session) return
    const { InterviewFile } = await import("../engine/persistence/interviewJson.js")
    const only = session.interviews.length === 1
    const observers = session.tracks.filter(track => track.kind === "observer" && track.recording)
    const links: InterviewValueLink[] = []
    for (const track of observers) {
      const recording = track.recording!
      for (const { path, source } of Provenance.strip(recording).provenance.sourced()) {
        const said = source.said
        if (!said || !(said.interview === interview.id || (said.interview === undefined && only))) continue
        const name = this.editor.valueName(path, recording)
        if (!name) continue
        const moment = name.t === undefined ? undefined : this.momentsOf(track).find(candidate => Math.abs(candidate.at - name.t! / 1000) < 0.05)
        const when = moment?.label ?? (name.t !== undefined && name.t > 0 ? InterviewFile.clock(name.t / 1000) : undefined)
        const whose = observers.length > 1 ? this.labelOf(track, session.tracks.indexOf(track)) : undefined
        links.push({
          segment: said.segment,
          ...(said.range ? { range: said.range } : {}),
          label: [whose, name.field, name.shape, when].filter(Boolean).join(" · "),
          open: () => void this.openValue(track, path),
          unlink: () => this.unlinkValue(track, path, interview)
        })
      }
    }
    if (this.currentInterview === interview) this.interviewElement.valueLinks = links
  }

  /** Shows the turn of an interview a value rests on: the interview it names, or the case's only one. */
  private async openSaid(said: { interview?: string, segment: number, range?: [number, number] }): Promise<void> {
    const session = this.session
    if (!session) return
    const interview = said.interview === undefined
      ? (session.interviews.length === 1 ? session.interviews[0] : undefined)
      : session.interviews.find(candidate => candidate.id === said.interview)
    if (!interview) return
    this.listShown = false
    await this.showInterview(interview)
    void this.interviewElement.revealSegment(said.segment, said.range)
  }

  /** Shows a value an interview's turn is the source of, in its observation. */
  private async openValue(track: CaseTrack, path: string): Promise<void> {
    this.listShown = false
    await this.showTrack(track)
    this.editor.revealValue(path)
  }

  /** Takes an interview's turn away from what a value rests on: the value keeps its basis, and rests on nothing named. */
  private unlinkValue(track: CaseTrack, path: string, interview: InterviewEvent): void {
    const session = this.session
    if (!session || !track.recording) return
    const { recording, provenance } = Provenance.strip(track.recording)
    const entry = provenance.at(path)
    if (!entry) return
    const { source: _, ...rest } = entry
    provenance.set(path, rest)
    session.keep(track, Provenance.restore(recording, provenance))
    session.touch()
    this.refreshRow()
    this.scheduleDirtyCheck()
    void this.refreshValueLinks(interview)
  }

  /** A passage of an interview was followed to the moment it tells of: the observation is shown at that time. */
  private async followToObservation(target: { sighting?: string, at: number, quote?: string }): Promise<void> {
    const session = this.session
    if (!session) return
    // An observation, or a reading shown to the witness (see InterviewSegment.shows); the first observation when the target names none of them.
    const track = session.tracks.find(candidate => (candidate.event.id ?? session.proposedId(candidate)) === target.sighting)
      ?? session.tracks.find(candidate => candidate.kind === "observer")
    if (!track) return
    const from = this.currentInterview
    this.listShown = false
    await this.showTrack(track)
    // On the Date section, where the moments are, with the playhead on the one quoted (§5).
    this.editor.openSection("group-temporal")
    this.editor.seekTo(target.at)
    this.showCited(from, track, target)
    // The link was followed from the interview's form, above the render: the render is what is wanted in view.
    this.editor.showRender()
  }

  /**
   * A recording's interpretation as plain values, whether its values or the interpretation as a whole are written with their provenance
   * (see Provenance.strip). Only the interpretation is unwrapped: the rest of a recording can weigh megabytes, and is not looked at here.
   */
  private static plainInterpretation(recording: SightingRecordingJson | undefined): SightingRecordingJson["interpretation"] {
    return recording?.interpretation === undefined ? undefined : Provenance.strip(recording.interpretation).recording
  }

  /** What the picker offers, in order: the case's recordings, then its interviews. */
  private items(session: CaseSession): { track: CaseTrack, interview?: undefined }[] | { track?: undefined, interview: InterviewEvent }[] {
    return [...session.tracks.map(track => ({ track })), ...session.interviews.map(interview => ({ interview }))] as never
  }

  /** Whom an interview was held with, by their names; "" when it names nobody of the case. */
  private interviewName(session: CaseSession, interview: InterviewEvent): string {
    return session.intervieweesOf(interview).map(witness => this.witnessName(witness) || this.labelOf(witness, session.tracks.indexOf(witness))).join(", ")
  }

  /**
   * What an option says of an event: whose account it is, whom the interview was held with. A reading is called what its interpretation is.
   * Where a chip says what kind of event it is (its card, the line over it open), the name does not say it again (dicté 2026-11-29 : « soit
   * on préfixe, soit on tag avec un chip, mais pas les deux »): "Kenneth Arnold" under an Observation chip, not "Observation of Kenneth Arnold".
   */
  private optionLabel(item: { track?: CaseTrack, interview?: InterviewEvent }, index: number, chipped = false): string {
    const session = this.session!
    if (item.interview) {
      // Under its chip, an interview is called what its title says, freely; whom it was held with only while it says nothing.
      const titled = chipped ? this.said.read(item.interview.title as never) : undefined
      if (titled) return titled
      const witnesses = session.intervieweesOf(item.interview)
      const name = this.interviewName(session, item.interview) || this.said.read(item.interview.title as never)
      if (!name) return this.messages.untitledInterview.replace("{n}", String(session.interviews.indexOf(item.interview) + 1))
      // Whom it was held with, and, where they were heard more than once, which time: one witness's accounts (a radio interview, a
      // newspaper's, a letter, a book) were all "Interview of" them, and could not be told apart.
      const own = item.interview.title ? this.said.read(item.interview.title as never) : ""
      const several = witnesses.length > 0 && session.interviews.some(other => other !== item.interview
        && session.intervieweesOf(other).some(witness => witnesses.includes(witness)))
      const said = chipped ? name : `${this.messages.interviewOf} ${name}`
      return several && own ? `${said} (${own})` : said
    }
    const track = item.track!
    // An observation is called by its title alone: "Observation of" a title, or of "the witness", said nothing an observation does not
    // (dicté 2026-12-06).
    return this.labelOf(track, index)
  }

  /** Shows an interview of the case where the recording was: the picker is then on it, and no recording is. */
  private async showInterview(interview: InterviewEvent): Promise<void> {
    const session = this.session
    if (!session) return
    this.commit()
    this.current = undefined
    this.passagesToken++
    this.editor.passages = undefined
    this.currentInterview = interview
    this.refreshRow()
    await this.ensureInterview()
    // Another event may have been chosen while the element was fetched.
    if (this.currentInterview !== interview) return
    // The moments of the witnesses' observations, which a passage of theirs can be linked to: their recordings are read for them.
    for (const witness of session.intervieweesOf(interview)) await this.loadTrack(witness).catch(() => undefined)
    if (this.currentInterview !== interview) return
    this.interviewElement.witnesses = session.tracks.filter(track => track.kind === "observer")
      .map(track => ({ id: track.event.id ?? session.proposedId(track), label: this.labelOf(track, session.tracks.indexOf(track)), moments: this.momentsOf(track) }))
    // What may be shown to the witness in it: every reconstruction of the case, frozen or not, the editor letting only a frozen one be chosen.
    this.interviewElement.reconstructions = session.tracks
      .map(track => ({ id: track.event.id ?? session.proposedId(track), label: this.labelOf(track, session.tracks.indexOf(track)), sealed: CaseSession.sealed(track.event),
        ...(CaseSession.replaySeconds(track) !== undefined ? { duration: CaseSession.replaySeconds(track) } : {}) }))
    // What a turn shows is replayed in it as the interview plays there: the reconstruction as the case holds it, frozen.
    const { registerSighting, SIGHTING_ELEMENT_NAME, HIDE_PICKERS_ATTRIBUTE } = await import("./SightingElement.js")
    registerSighting()
    if (this.currentInterview !== interview) return
    this.interviewElement.shownPlayer = id => {
      const track = session.tracks.find(candidate => (candidate.event.id ?? session.proposedId(candidate)) === id)
      if (!track?.recording) return undefined
      const replay = document.createElement(SIGHTING_ELEMENT_NAME) as SightingElement
      replay.setAttribute(HIDE_PICKERS_ATTRIBUTE, "")
      replay.sightingData = structuredClone(track.recording)
      return replay
    }
    // The transcript is the case's to keep between visits, and what its address is relative to is the case's.
    this.interviewElement.documentUrl = session.url
    this.interviewElement.transcriptText = session.transcriptText(interview)
    this.interviewElement.valueLinks = []
    this.interviewElement.event = interview
    void this.refreshValueLinks(interview)
  }

  /** Fetches and defines `<rr0-interview-editor>`, once: the editor of an interview is a chunk of its own that a case without interviews never loads. */
  private ensureInterview(): Promise<void> {
    this.interviewReady ??= import("./InterviewEditorElement.js").then(({ register }) => {
      register()
      customElements.upgrade(this.shadow)
    }, error => {
      this.interviewReady = undefined
      throw error
    })
    return this.interviewReady
  }

  /** An interview edited: the case is changed, and a witness chosen who has no id yet is given the one that was offered for them. */
  private interviewChanged(change: { field: string, text?: string }): void {
    const { field } = change
    const session = this.session
    const interview = this.currentInterview
    if (!session || !interview) return
    if (field === "transcript" && change.text !== undefined) session.keepTranscript(interview, change.text)
    // A witness named, by the select or by the file's text, who has no id yet is given the one that was offered for them.
    for (const reference of [interview.interviewOf].flat()) {
      const witness = session.tracks.find(track => track.kind === "observer" && (track.event.id ?? session.proposedId(track)) === reference)
      if (witness) session.ensureId(witness)
    }
    // A reconstruction shown is named the same way, by the id that was offered for it.
    for (const reference of [interview.shows].flat()) {
      const shown = session.tracks.find(track => (track.event.id ?? session.proposedId(track)) === reference)
      if (shown) session.ensureId(shown)
    }
    session.touch()
    this.refreshRow()
    this.scheduleDirtyCheck()
  }

  /** The events, in the order of time, with where each stands in `items` (which the picker lists them by): see CaseTimeline.inTime. */
  private eventsInTime(session: CaseSession): { item: { track?: CaseTrack, interview?: InterviewEvent }, index: number }[] {
    const items = this.items(session) as { track?: CaseTrack, interview?: InterviewEvent }[]
    return CaseTimeline.inTime(items, {
      when: item => this.eventTime(item),
      kind: item => this.kindOf(item),
      read: item => {
        const account = item.track?.kind === "reading" ? session.accountOf(item.track) : undefined
        return account ? [{ track: account }] : []
      }
    })
  }

  /** The named moments of an observation, as an interview links to them (see InterviewMoment). */
  private momentsOf(track: CaseTrack): { at: number, label: string, note?: string }[] {
    return (track.recording?.milestones ?? []).map(milestone => {
      const note = this.said.read(milestone.note as never)
      return { at: milestone.t / 1000, label: this.said.read(milestone.label as never) ?? "", ...(note ? { note } : {}) }
    })
  }

  /** The interview a moment of the observation on show was quoted from, if it was opened from it. */
  private citedFrom?: InterviewEvent

  /** Says over the observation that its moment was quoted in `from`, with what was said, and offers the way back there. */
  private showCited(from: InterviewEvent | undefined, track: CaseTrack, target: { at: number, quote?: string }): void {
    const banner = this.byId("cited")
    this.citedFrom = from
    if (!from || !this.session) {
      banner.hidden = true
      return
    }
    const moment = this.momentsOf(track).find(candidate => Math.abs(candidate.at - target.at) < 0.05)
    const quote = (target.quote ?? "").length > 120 ? `${target.quote!.slice(0, 117)}…` : target.quote ?? ""
    this.byId("cited-text").textContent = this.messages.citedMoment
      .replace("{k}", moment?.label ?? `${Math.round(target.at)} s`)
      .replace("{title}", this.optionLabel({ interview: from }, 0))
      .replace("{quote}", quote)
    banner.hidden = false
  }

  /** What kind an event is, for its pill and its colour. */
  private kindOf(item: { track?: CaseTrack, interview?: InterviewEvent }): "observation" | "interview" | "reading" {
    return item.interview ? "interview" : item.track!.kind === "reading" ? "reading" : "observation"
  }

  private kindLabel(kind: "observation" | "interview" | "reading"): string {
    return CaseTimeline.kindLabel(kind, this.messages)
  }

  private isWitness(account: CaseTrack, by: AgentRef[] = []): boolean {
    return CaseFile.isWitness(account.recording?.observer, by, agent => this.authorName(agent))
  }

  private eventTime(item: { track?: CaseTrack, interview?: InterviewEvent }): string {
    const track = item.track
    if (!track) return item.interview?.time ?? ""
    if (track.event.time || track.kind !== "reading") return track.event.time ?? ""
    const account = this.session?.accountOf(track)
    return account && this.isWitness(account, track.event.by) ? CaseSession.observationTime(account) ?? "" : ""
  }

  private refreshReconstructions(session: CaseSession | undefined): void {
    const current = this.current
    const account = current?.kind === "observer" ? current : current && session?.accountOf(current)
    if (!session || !current || !account || this.currentInterview) {
      this.editor.reconstructionChoices = undefined
      return
    }
    const readings = session.readingsOf(account)
    const tracks = [account, ...readings]
    const witness = this.isWitness(account, current.event.by)
    this.editor.reconstructionChoices = {
      witness,
      author: this.authorsSaid(current.event.by),
      labels: readings.map(track => {
        const title = this.labelOf(track, session.tracks.indexOf(track))
        const author = this.authorsText(track.event.by)
        return author ? author + " — " + title : title
      }),
      choose: index => {
        if (session !== this.session || current !== this.current || this.currentInterview) return
        const at = this.editor.playheadSeconds
        let target = index === undefined ? undefined : tracks[index]
        if (index === undefined) {
          if (current === account) session.keep(account, this.editor.sightingData)
          const observer = account.recording?.observer
          target = session.addReading(account, CaseSession.observationTime(account), CaseSession.witnessTitle, observer ? [observer] : undefined)
        }
        if (!target || !session.tracks.includes(target)) return
        void this.showTrack(target).then(() => {
          if (this.current !== target) return
          if (target.kind === "reading") this.editor.openBodies()
          this.editor.seekTo(at)
        })
      }
    }
  }

  private refreshOverview(): void {
    const session = this.session
    this.refreshReconstructions(session)
    const overview = this.byId("case-overview")
    const crumbs = this.byId("event-crumbs")
    this.byId("render-button").setAttribute("aria-pressed", String(!!session && this.group === "events" && !this.listShown))
    overview.hidden = !session || !this.listShown
    crumbs.hidden = !session || this.listShown
    this.byId("event-item").hidden = session !== undefined && this.listShown
    this.byId("group-events").classList.toggle("one-open", session !== undefined && !this.listShown)
    this.caseSummary.show(this.said.read(session?.json.summary) ?? "", this.messages.caseSummary, this.messages.caseSummary)
    this.caseTitle.show(session ? this.said.read((session.json as Record<string, unknown>).title as never) ?? "" : "", this.messages.caseTitle, this.messages.titleHint)
    if (!session) return
    const events = this.eventsInTime(session)
    this.renderEvents(session, events)
    this.sweepScenarios(session)
    const open = events.findIndex(({ item }) => item.interview ? item.interview === this.currentInterview : item.track === this.current)
    const current = events[open]
    this.revealOpenEvent(this.byId("event-scroll"), current?.item.interview ?? current?.item.track)
    // An interview draws no scene, and owes nobody a credit for one. Another event on show starts with its own panel shut.
    this.byId("event-info").hidden = !current || !!current.item.interview
    if (this.infoEvent !== current?.item.track || current?.item.interview) this.showEventInfo(false)
    this.infoEvent = current?.item.track
    if (current) {
      const kind = this.kindOf(current.item)
      const pill = this.byId("crumb-kind")
      pill.textContent = this.kindLabel(kind)
      pill.dataset.kind = kind
      // Its title, freely, all of it written in place: the chip before it says what kind of event it is (dicté 2026-11-29 : « le titre doit
      // être complètement libre, le record qu'il désigne est typé »), an interview being "Call with somebody" as well as anything else.
      const interview = current.item.interview
      if (interview) {
        this.eventTitle.editable = !this.interviewElement.hasAttribute("readonly")
        // Untitled, it says whom it was held with, as a placeholder.
        this.eventTitle.show(this.said.read(interview.title as never) ?? "", this.optionLabel(current.item, current.index, true) || this.messages.caseTitle, this.messages.titleHint)
      } else {
        const track = current.item.track!
        this.eventTitle.editable = !CaseSession.sealed(track.event)
        const title = this.titleOf(track)
        this.eventTitle.show(title ?? "", title === undefined ? this.labelOf(track, current.index) || this.messages.caseTitle : this.messages.caseTitle, this.messages.titleHint)
      }
    }
  }

  /** The event last brought into sight in the history (see revealOpenEvent). */
  private revealed?: unknown

  /**
   * Brings the event open beside the history into sight in it, centred, when it is not: one opened from elsewhere (a reading the sweep of scenarios
   * plays, a link) may be far down a long case. Only when the open event changes: the history scrolled by hand stays where it was put.
   */
  private revealOpenEvent(viewport: HTMLElement, event: unknown): void {
    if (this.listShown || event === undefined || event === this.revealed) return
    this.revealed = event
    requestAnimationFrame(() => {
      const row = viewport.querySelector<HTMLElement>("[data-open]")
      if (!row) return
      const box = viewport.getBoundingClientRect()
      const at = row.getBoundingClientRect()
      if (at.top >= box.top && at.bottom <= box.bottom) return
      viewport.scrollTo({ top: viewport.scrollTop + at.top - box.top - Math.max(0, (box.height - at.height) / 2), behavior: "smooth" })
    })
  }

  /** What one of an event's authors is called: the entry it names on RR0, or the name it was described with (see AgentRef). */
  private authorName(agent: AgentRef): string {
    if ("people" in agent) return agent.people
    if ("org" in agent) return agent.org
    const described = agent as { title?: unknown, id?: string }
    return this.said.read(described.title as never) ?? described.id ?? ""
  }

  /** An event's authors as the author of the case types them: one name each, separated by commas. */
  private authorsText(by: AgentRef[] | undefined): string {
    return (by ?? []).map(agent => this.authorName(agent)).filter(name => name !== "").join(", ")
  }

  /** The same names as a card says them, the last two joined by the language's own word: "Antoine Cousyn and the GEIPAN". */
  private authorsSaid(by: AgentRef[] | undefined): string {
    const names = (by ?? []).map(agent => this.authorName(agent)).filter(name => name !== "")
    if (names.length < 2) return names.join("")
    return `${names.slice(0, -1).join(", ")} ${this.messages.linkAnd} ${names[names.length - 1]}`
  }

  /**
   * The authors typed, back as the file holds them. A name that has not changed keeps the reference it was: an investigator the case
   * named by their RR0 entry does not become a loose name because the author of the case put a comma elsewhere on the line.
   */
  private authorsFrom(text: string, was: AgentRef[] | undefined): AgentRef[] | undefined {
    const names = text.split(",").map(name => name.trim()).filter(name => name !== "")
    if (names.length === 0) return undefined
    return names.map(name => (was ?? []).find(agent => this.authorName(agent) === name) ?? { title: name } as AgentRef)
  }

  /**
   * Which kinds of event the list shows. All of them until the author says otherwise, and the choice holds while the case is open: it is a
   * way of reading a long chronology, not something to write in the case.
   */
  /** Whether each reading is drawn under the observation it reads, as the reader can (the same choice, remembered for both). */
  private grouping = CaseTimeline.groupingRemembered()
  /** The grip between the case's events and the one open beside them. */
  private readonly columns: ColumnResize
  /** The case's title, its heading, written where it is shown. */
  private readonly caseTitle: InlineTitle
  private readonly caseSummary: InlineTitle
  /** The event whose information panel may be open. */
  private infoEvent?: CaseTrack
  /** The case's id, beside what it is, written in place as its title is. */
  private readonly caseId: InlineTitle
  /** The open event's title, in the line over it under its chip (an interview's, a reading's, an observation's), written there too. */
  private readonly eventTitle: InlineTitle
  private readonly crumbAuthor: InlineTitle
  /** The observations whose readings are folded away while grouped, by their place among the events. */
  private readonly folded = new Set<number>()
  private readonly kindFilter = new CaseKindFilter()
  /** What the search field over the list holds: only the events whose words hold it are listed (see CaseTimeline.search). */
  private query = ""

  /** One card per event, in the order of time, on a line: its kind, what it is called, when and its id, what it is linked to, and its
   * removal. A click anywhere on it but the removal opens it. */
  private renderEvents(session: CaseSession, events: { item: { track?: CaseTrack, interview?: InterviewEvent }, index: number }[]): void {
    const m = this.messages
    const list = this.byId("event-list")
    // Every event on the same footing, in the order of time: a case is a chronology, and a reading of the first observation may well have
    // been made after the second. What reads what is said by the links a card carries. Asked to (the same choice as the reader's), each
    // reading is set under the first observation it reads instead, which can fold them away. The filter above the list tames a long one.
    this.kindFilter.render(this.byId("event-filter"), events.map(({ item }) => this.kindOf(item)), m, () => this.refreshOverview())
    const inTime = events.filter(({ item }) => this.kindFilter.has(this.kindOf(item)))
    this.byId("events-count").textContent = String(inTime.length)
    this.byId("label-events-group").title = `${m.eventsTab} (${inTime.length})`
    type Item = { track?: CaseTrack, interview?: InterviewEvent }
    const readOf = (item: Item): Item[] => {
      // An interview, of whom it was held with (see CaseTimeline.grouped).
      if (item.interview) {
        const witnesses = session.intervieweesOf(item.interview)
        return witnesses.flatMap(witness => inTime.map(({ item: other }) => other).filter(other => other.track === witness))
      }
      const ids = [item.track?.event.interpretationOf].flat().filter((id): id is string => id !== undefined)
      return inTime.map(({ item: other }) => other)
        .filter(other => other.track?.kind === "observer" && ids.some(id => other.track!.event.id === id || other.track!.recording?.id === id))
    }
    const hasReadings = inTime.some(({ item }) => this.kindOf(item) === "reading" || (item.interview !== undefined && session.intervieweesOf(item.interview).length > 0))
    const group = this.byId("group-readings")
    group.hidden = !hasReadings
    group.setAttribute("aria-pressed", String(this.grouping))
    const listed: { item: Item, index: number, under?: Item }[] = this.grouping
      ? CaseTimeline.grouped(inTime, { kind: item => this.kindOf(item), read: readOf })
      : inTime
    const indexOf = new Map(inTime.map(({ item, index }) => [item, index]))
    const isOpen = (item: Item) => !this.listShown && (item.interview ? item.interview === this.currentInterview : item.track === this.current)
    // None folded away while the list is searched: a reading that holds what is looked for is found where it is.
    const shown = listed.filter(({ item, under }) => under === undefined || this.query.trim() !== "" || !this.folded.has(indexOf.get(under)!) || isOpen(item))
    const cards = shown.map(({ item, index, under }): CaseTimelineCard => {
      const kind = this.kindOf(item)
      const event = (item.track?.event ?? item.interview)!
      const card: CaseTimelineCard = {
        at: index, kind, title: this.optionLabel(item, index, true),
        meta: this.eventTime(item).replace("T", " "), id: event.id,
        by: kind === "observation" ? this.witnessName(item.track!) : this.authorsSaid(event.by),
        // Lit when it is the one open: beside it in two columns, the list says which it is.
        open: isOpen(item),
        ...(under ? { nested: true } : {})
      }
      const count = this.grouping && kind === "observation" ? listed.filter(other => other.under === item).length : 0
      if (count > 0) card.readings = { count, folded: this.folded.has(index) }
      if (item.track?.kind === "observer") {
        // Not those set under it: where they stand says it (see CaseTimeline.grouped).
        const told = session.interviews.filter(interview => session.intervieweesOf(interview).includes(item.track!)
          && !listed.some(other => other.under === item && other.item.interview === interview))
          .map(interview => ({ at: session.tracks.length + session.interviews.indexOf(interview), title: this.optionLabel({ interview }, 0) }))
        if (told.length > 0) card.links = { heading: m.passagesHeading, to: told }
      } else if (item.track) {
        // A reading says every observation it reads, wherever they sit in the chronology: this is the only place that says it. Named as the
        // event is called, without "Observation of" before it: the sentence already says what it reads, and French would want an article it
        // cannot put in front of a label.
        const others = [item.track.event.interpretationOf].flat().filter((id): id is string => id !== undefined)
          .map(id => session.tracks.find(other => other.kind === "observer" && (other.event.id === id || other.recording?.id === id)))
          .filter((other): other is CaseTrack => other !== undefined)
          // Set under the observation it reads, it no longer names that one: where it stands says it. The others are what it is also about.
          .filter(other => other !== under?.track)
          .map(other => ({ at: session.tracks.indexOf(other), title: this.labelOf(other, session.tracks.indexOf(other)) }))
        if (others.length > 0) card.links = { heading: under ? m.alsoAbout : m.readingOf, to: others }
      }
      return card
    })
    // What the editor adds to a card the reader draws as well: what a reading's findings come to, whether it is frozen, and what can be done
    // to the event.
    const timeline = new CaseTimeline(list, at => this.openEvent(at), at => this.openEvent(at), at => {
      if (!this.folded.delete(at)) this.folded.add(at)
      this.refreshOverview()
    })
    timeline.render(cards, m, (card, { card: element, body, links }) =>
      this.dress(session, events.find(({ index }) => index === card.at)!.item, card.at, element, body, links))
    // Searched after the editor has dressed its cards: a reading's verdict is among what is looked for.
    const search = this.byId("events-search") as HTMLInputElement
    search.placeholder = m.searchEvents
    search.setAttribute("aria-label", m.searchEvents)
    const found = timeline.search(this.query)
    const none = this.byId("events-none")
    none.textContent = m.noEventFound
    none.hidden = this.query.trim() === "" || found > 0
  }

  /** Adds to the card of the event at `index` what only the editor shows: a reading's verdict and findings, a padlock, the corner's tools. */
  private dress(session: CaseSession, item: { track?: CaseTrack, interview?: InterviewEvent }, index: number, card: HTMLElement, body: HTMLElement,
                links: HTMLElement): void {
    const m = this.messages
    const said = links.textContent !== ""
    const findings = item.track?.kind === "reading" ? this.findingsOf(item.track) : undefined
    const verdict = ReadingVerdicts.of(findings)
    if (verdict) {
      card.dataset.verdict = verdict
      const chip = document.createElement("span")
      chip.className = "verdict"
      chip.textContent = m.readingVerdict[verdict]
      links.prepend(chip, ...(said ? [document.createTextNode(" · ")] : []))
    }
    const sealed = item.track !== undefined && CaseSession.sealed(item.track.event)
    if (sealed) {
      const before = links.textContent !== ""
      card.dataset.sealed = ""
      const chip = document.createElement("span")
      chip.className = "sealed-chip"
      chip.textContent = m.sealedChip
      links.prepend(chip, ...(before ? [document.createTextNode(" · ")] : []))
    }
    const tools = document.createElement("span")
    tools.className = "event-tools"
    // Only a recording is cloned or frozen: an interview is neither, since hearing the witness again is holding another one.
    if (item.track) {
      // What can be made of it: a copy to carry on with, a reading of it, an interview to show it to the witness.
      const more = document.createElement("button")
      more.type = "button"
      more.className = "icon-btn event-tool event-more"
      more.innerHTML = Icons.PLUS
      more.title = m.eventMore
      more.setAttribute("aria-label", m.eventMore)
      tools.append(more)
      const menu = new AddMenu(more, `event-more-${index}`, kind => void this.addFromCard(index, kind as "clone" | "reading" | "presentation"),
        kind => `event-more-${index}-${kind}`)
      const observer = item.track.kind === "observer"
      menu.setKinds([
        { value: "clone", label: m.cloneChoice },
        { value: "reading", label: m.readThisEvent, hidden: !observer },
        { value: "presentation", label: m.presentEvent }
      ])
      const freeze = document.createElement("button")
      freeze.type = "button"
      freeze.className = "icon-btn event-tool event-freeze"
      freeze.innerHTML = sealed ? Icons.LOCK : Icons.LOCK_OPEN
      // Shown to the witness, it stays frozen: thawing it would let the feedback heard about it drift from what was shown.
      const shown = sealed && session.showingInterviews(item.track).length > 0
      freeze.title = shown ? m.thawShown : sealed ? m.unfreezeEvent : m.freezeEvent
      freeze.setAttribute("aria-label", freeze.title)
      freeze.setAttribute("aria-pressed", String(sealed))
      freeze.disabled = shown
      freeze.addEventListener("click", () => void this.toggleFrozen(index))
      tools.prepend(freeze)
    }
    const remove = document.createElement("button")
    remove.type = "button"
    remove.className = "icon-btn event-delete"
    remove.innerHTML = Icons.TRASH
    remove.title = sealed ? m.deleteFrozen : m.deleteRecording
    remove.setAttribute("aria-label", remove.title)
    remove.disabled = sealed
    remove.addEventListener("click", () => void this.deleteFromList(index, remove))
    tools.insertBefore(remove, tools.querySelector(".event-more"))
    // What folds an observation's readings joins the corner's tools, first: on its own it stood in that same corner, under them.
    const heading = body.querySelector(".event-heading")!
    const fold = heading.querySelector(".event-fold")
    if (fold) tools.prepend(fold)
    if (findings && findings.length > 0) body.append(this.findingsList(findings))
    const reading = item.track
    if (reading?.kind === "reading" && reading.recording) {
      const sensitivity = ReadingSensitivityElement.create()
      sensitivity.onInspect = () => this.openGroup("analysis", reading)
      sensitivity.show(session.accountOf(reading)?.recording, reading.recording)
      tools.prepend(sensitivity)
    }
    heading.prepend(tools)
  }

  /**
   * What a reading found, once its recording is read: a reading is fetched when it is opened, and its card is drawn before that, so it is
   * fetched for the card and the list drawn again then. Nothing while it is on its way, or when it could not be read.
   */
  private findingsOf(track: CaseTrack): ReadingFinding[] | undefined {
    const account = this.session?.accountOf(track)
    const missing = [track, account].filter((needed): needed is CaseTrack => needed !== undefined && !needed.recording)
    if (missing.length > 0) {
      for (const needed of missing) {
        if (this.fetchingFindings.has(needed)) continue
        this.fetchingFindings.add(needed)
        this.loadTrack(needed).then(() => this.refreshOverview(), () => undefined)
      }
      if (!track.recording) return undefined
    }
    const written = CaseEditorElement.plainInterpretation(track.recording)?.findings ?? []
    // What comes of it by itself, set against the account it reads: its values within what is known of the account's, its Sun lighting
    // the scene as the picture does (see ReadingCheck). Written first, the author's own tests.
    const checked = account?.recording && this.readingCheck ? this.readingCheck.findingsOf(account.recording, track.recording!) : []
    return [...written, ...checked]
  }

  private readonly fetchingFindings = new WeakSet<CaseTrack>()

  /** What sets a reading against its account, in the reader's language: none before the words have come. */
  private readingCheck?: ReadingCheck

  /** What sets a reading in its most favourable configuration (see layMostFavourable), in the reader's language. */
  private bestCases?: BestCaseSearch

  /** The readings already set in their most favourable configuration, which is done once, when one and its account are first read. */
  private readonly laid = new WeakSet<CaseTrack>()

  /**
   * Sets a reading that says how its instrument or the sky made the phenomenon in its most favourable configuration, as its findings
   * measure it (see BestCaseSearch.bestSceneOf): how it is always shown, whatever its file placed there. What it is then is what it was
   * read as, not a change of the author's: its file is written only when they change something else of it.
   */
  private layMostFavourable(track: CaseTrack): void {
    if (track.kind !== "reading" || !track.recording || this.laid.has(track) || !this.bestCases) return
    const account = this.session?.accountOf(track)?.recording
    if (!account) return
    this.laid.add(track)
    const scene = this.bestCases.bestSceneOf(account, track.recording)
    if (!scene) return
    track.recording = scene
    track.loaded = JSON.stringify(scene)
  }

  /** A reading's tests, each with its mark (holds ✓, fails ✗, could not be made ?) and, for a failure, what it failed against. */
  private findingsList(findings: readonly ReadingFinding[]): HTMLUListElement {
    const m = this.messages
    const list = document.createElement("ul")
    list.className = "findings"
    for (const finding of findings) {
      const line = document.createElement("li")
      line.dataset.outcome = finding.outcome
      const mark = document.createElement("span")
      mark.className = "finding-mark"
      mark.textContent = { holds: "✓", fails: "✗", untested: "?" }[finding.outcome]
      mark.title = m.findingOutcome[finding.outcome]
      mark.setAttribute("aria-label", m.findingOutcome[finding.outcome])
      const text = document.createElement("span")
      text.textContent = this.said.read(finding.text as never) ?? ""
      line.append(mark, text)
      if (finding.outcome === "fails") {
        const against = document.createElement("span")
        against.className = "finding-against"
        against.textContent = ` (${m.findingAgainst[finding.against ?? "established"]})`
        line.append(against)
      }
      list.append(line)
    }
    return list
  }

  /** Opens the event listed `index` in the picker: the list goes, and the event takes its place. */
  private openEvent(index: number): void {
    const select = this.byId("track") as HTMLSelectElement
    select.value = String(index)
    select.dispatchEvent(new Event("change"))
    requestAnimationFrame(() => this.bringEditorIntoView())
  }

  /** Keep the title and author in view when opening an item. */
  private bringEditorIntoView(): void {
    const editor = this.byId("event-crumbs")
    if (!editor.checkVisibility?.()) return
    const box = editor.getBoundingClientRect()
    if (Math.abs(box.top) > 1) editor.scrollIntoView?.({ block: "start", behavior: "smooth" })
  }

  /**
   * Clones an event of the list: its recording is fetched if it was not, copied under an id of its own, and opened, since the copy is what
   * the author carries on with. The original is left as it stands — frozen if it was, which is why a clone is wanted in the first place.
   */
  private async cloneFromList(index: number): Promise<void> {
    const session = this.session
    const item = session ? (this.items(session) as { track?: CaseTrack }[])[index] : undefined
    const track = item?.track
    if (!session || !track) return
    try {
      await this.loadTrack(track)
    } catch {
      this.showError(this.messages.loadFailed)
      return
    }
    const clone = session.clone(track)
    if (!clone) return
    this.refreshRow()
    const to = (this.items(session) as { track?: CaseTrack }[]).findIndex(other => other.track === clone)
    if (to >= 0) this.openEvent(to)
  }

  /**
   * What the "+" of an event's card adds: a copy of it, a reading of it (the dialog asking the rest, set on this observation), or an interview
   * that shows it to the witness, once frozen (see CaseSession.addPresentation).
   */
  private async addFromCard(index: number, kind: "clone" | "reading" | "presentation"): Promise<void> {
    const session = this.session
    const track = session ? (this.items(session) as { track?: CaseTrack }[])[index]?.track : undefined
    if (!session || !track) return
    if (kind === "clone") return this.cloneFromList(index)
    if (kind === "reading") {
      this.askAdd()
      ;(this.byId("kind") as HTMLSelectElement).value = "reading"
      ;(this.byId("of") as HTMLSelectElement).value = String(session.tracks.indexOf(track))
      this.syncSourceFields()
      return
    }
    // What is on screen of it is written back before it is frozen, as freezing it from its padlock does.
    if (this.current === track && !CaseSession.sealed(track.event)) {
      if (!await this.editor.prepareNetworkEdits() || this.current !== track || this.session !== session) return
      this.commit()
    }
    const label = this.labelOf(track, session.tracks.indexOf(track))
    const interview = session.addPresentation(track, this.today(), this.messages.presentationTitle.replace("{title}", label), this.language)
    this.refreshRow()
    await this.showInterview(interview)
  }

  /** Freezes the event of the list, or thaws it: what rests on a reconstruction stays true only while that reconstruction does not move. */
  private async toggleFrozen(index: number): Promise<void> {
    const session = this.session
    const item = session ? (this.items(session) as { track?: CaseTrack }[])[index] : undefined
    const track = item?.track
    if (!session || !track) return
    // What the editor holds of it is written back before it is frozen, so that freezing keeps the state on screen and not the one on file.
    if (!CaseSession.sealed(track.event) && this.current === track) {
      if (!await this.editor.prepareNetworkEdits() || this.current !== track || this.session !== session) return
      this.commit()
    }
    session.seal(track, !CaseSession.sealed(track.event))
    this.refreshRow()
  }

  /**
   * A frozen event on show: the note says why, and the editor is made inert, so that nothing can be typed into a reconstruction that work
   * already rests on. It is the whole editor and not each field: a value that could not be written while the form invited it would be the
   * same silent loss the freezing exists to prevent.
   */
  /**
   * Who made the event on show: a reading's author, an interview's interviewer. An account has none here, its author being the witness it
   * is the account of. Written where the case holds it, and on a reading's own recording too, so that the recording shared on its own
   * still says whose reading it is.
   */
  private refreshEventAuthor(): void {
    const track = this.currentInterview ? undefined : this.current
    this.byId("crumb-by").hidden = !track
    if (track) {
      const observation = track.kind === "observer"
      const field = observation ? this.messages.observerField : this.messages.authorField
      this.byId("crumb-by-label").textContent = this.messages.byAuthor
      this.crumbAuthor.editable = !CaseSession.sealed(track.event)
      this.crumbAuthor.show(observation ? this.witnessName(track) : this.authorsText(track.event.by), field, field)
    }
    this.byId("row-event-author").hidden = !this.currentInterview
    if (!this.currentInterview) return
    this.byId("label-event-author").textContent = this.messages.interviewerField
    const input = this.input("event-author")
    if (this.shadow.activeElement !== input) input.value = this.authorsText(this.currentInterview.by)
  }

  /** Keeps what was typed of the authors, as the file holds them. */
  private writeEventAuthor(value: string): void {
    const session = this.session
    const track = this.currentInterview ? undefined : this.current
    if (track?.kind === "observer") {
      if (!CaseSession.sealed(track.event)) this.editor.observerName = value
      return
    }
    const event = this.currentInterview ?? track?.event
    if (!session || !event || (track && CaseSession.sealed(track.event))) return
    const by = this.authorsFrom(value, event.by)
    if (by) event.by = by
    else delete event.by
    // Where a reader of the file finds it: under `value` when the reading says on what its interpretation rests as a whole. Written
    // beside `value`, it was lost on reading. The rest of the file keeps its provenance as written.
    const interpretation = track?.recording?.interpretation === undefined ? undefined : Provenance.within(track.recording.interpretation)
    if (interpretation) {
      if (by) interpretation.by = by
      else delete interpretation.by
    }
    session.touch()
    this.refreshOverview()
    this.refreshDirty()
  }

  private showFrozen(frozen: boolean): void {
    this.byId("frozen-note").hidden = !frozen
    // Shown to the witness in an interview, it stays frozen, and the note says so where it would have offered to thaw it.
    const shown = frozen && this.session !== undefined && this.current !== undefined && this.session.showingInterviews(this.current).length > 0
    this.byId("frozen-text").textContent = frozen ? (shown ? this.messages.frozenShownNote : this.messages.frozenNote) : ""
    this.byId("thaw").hidden = shown
    // The attribute and not the property: it is what a browser reads, and what a test can see.
    this.editor.toggleAttribute("inert", frozen)
  }

  /**
   * Asks to delete an event from the list: it is made the one the deletion is about, without leaving the list, and asked beside the bin
   * that was pressed (`button`), not in a window at the top of a page the reader had scrolled down.
   */
  private async deleteFromList(index: number, button: HTMLElement): Promise<void> {
    const session = this.session
    const item = session ? (this.items(session) as { track?: CaseTrack, interview?: InterviewEvent }[])[index] : undefined
    if (!item) return
    ;(this.byId("track") as HTMLSelectElement).value = String(index)
    if (item.interview) await this.showInterview(item.interview)
    else await this.showTrack(item.track!)
    // Asked under the bin still on screen: showing the event may have drawn the list again, and the one pressed with it.
    this.askDelete(button.isConnected ? button : this.deleteButtonAt(index) ?? button)
  }

  /** The bin of the card at `index` in the list as it is drawn now. */
  private deleteButtonAt(index: number): HTMLElement | undefined {
    return this.shadow.querySelector<HTMLElement>(`.event-card[data-at="${index}"] .event-delete`) ?? undefined
  }

  /** Whether there is anything to save: Save, on or off, is all the header says of it. */
  private refreshCaseState(): void {
    const nothingToSave = !(this.session?.dirty ?? false)
    ;(this.byId("save-case") as HTMLButtonElement).disabled = nothingToSave
    const share = this.byId("share-case") as HTMLButtonElement
    share.disabled = this.caseAddress === undefined
    share.title = this.caseAddress === undefined ? this.shareMessages?.unavailable ?? "" : this.shareMessages?.share ?? ""
    // Read in place whatever is held, on a page that switches; else on the player, which needs an address to open.
    const read = this.byId("read-case")
    read.hidden = !this.hasAttribute(IN_PLACE_ATTRIBUTE) && this.readAddress() === undefined
    // Among the actions on show: the case's header in a case, else the recording editor's own, which is the one drawn then. Moved, not
    // copied: it stays in this element's tree, and keeps its looks.
    if (this.session && read.parentElement !== share.parentElement) share.before(read)
    else if (!this.session && read.parentElement !== this.editor) {
      read.slot = "head-actions"
      this.editor.append(read)
    }
  }

  /** What switches this editor and a reader in place, once IN_PLACE_ATTRIBUTE is set: its own, or that of the page it is in (see ReadEditSwitch). */
  switcher?: ReadEditSwitch

  /** The address what is edited stands at, if it has one: the case's, else the recording's alone. */
  private readAddress(): string | undefined {
    return this.session ? this.caseAddress : this.editor.address
  }

  /**
   * Reads what is edited: handed to the page, which shows it in a reader in place of this editor (see ReadEditSwitch), the files held here
   * read as they are now (see OpenFiles). A page that does not switch is not handed anything: the player opens on the file's address, in a
   * tab of its own, and reads what stands there.
   */
  private read(): void {
    const address = this.readAddress()
    if (this.hasAttribute(IN_PLACE_ATTRIBUTE)) {
      const detail = this.holdForReading()
      if (ReadEdit.ask(this, READ_EVENT, detail)) return
      OpenFiles.releaseCopies()
    }
    if (address === undefined) return
    const track = this.session && this.sourceUrl !== undefined ? this.sharedTrack : undefined
    window.open(`${AppLocation.home()}/play/?file=${encodeURIComponent(address)}${track ? `&events=${encodeURIComponent(CaseEditorElement.fileKey(track))}` : ""}`, "_blank", "noopener")
  }

  /** How a case names one of its events by its file: its name without `.json` (see CaseElement's OPEN_EVENTS_ATTRIBUTE). */
  private static fileKey(url: string): string {
    return new URL(url, location.href).pathname.split("/").pop()!.replace(/\.json$/i, "")
  }

  /**
   * Holds what is edited under the addresses a reader reads it by (see OpenFiles): a case, with every recording of it loaded so far, at the
   * addresses the case lists them at; a recording alone at its own. What was never read from an address stands beside the page, under the
   * name it would be saved as, and is said to be local: there is nothing to share of it.
   */
  private holdForReading(): ReadEditDetail {
    const files = new Map<string, OpenFile>()
    const session = this.session
    if (session) {
      this.commit()
      const local = this.sourceUrl === undefined
      files.set(session.url, { json: session.json, changed: session.dirty, local })
      for (const track of session.tracks) {
        // The recording a case was made around, read from an address, still has it.
        const stands = this.wrappedFrom !== undefined && track.aside === true
        if (track.recording) files.set(track.url, { json: track.recording, changed: session.changed(track), local: local && !stands })
      }
      // The transcripts edited or made here, at the addresses the case gives them: an interview added and not saved yet reads as it is written.
      for (const interview of session.interviews) {
        const text = interview.url ? session.transcriptText(interview) : undefined
        if (text === undefined) continue
        try {
          files.set(new URL(interview.url!, session.url).href, { json: JSON.parse(text), changed: session.transcriptEdited(interview), local })
        } catch {
          // A transcript whose text does not parse is read from its address, as it was saved.
        }
      }
      OpenFiles.releaseCopies()
      OpenFiles.hold(files)
      return { src: session.url, ...(this.sharedTrack ? { track: this.sharedTrack } : {}) }
    }
    const address = this.editor.address
    const src = address ?? new URL("recording.json", location.href).href
    files.set(src, { json: this.editor.sightingData, changed: this.editor.dirty, local: address === undefined })
    OpenFiles.releaseCopies()
    OpenFiles.hold(files)
    return { src }
  }

  /** Does `action`, which replaces what is edited, once the author agreed to lose what was not saved (see ReadEditSwitch). */
  askBeforeReplacing(action: () => void): void {
    this.guarded(() => {
      // Agreed: nothing is to be asked again as the page replaces this editor.
      this.leaving = true
      action()
    })
  }

  /**
   * Opens the recording of the case at `url`, as a reader asked to edit it (see ReadEditSwitch). The event list when the case has no such
   * recording, and nothing done when it is the one already on show.
   */
  async openTrack(url: string): Promise<void> {
    const session = this.session
    if (!session) return
    const absolute = new URL(url, location.href).href
    const track = session.tracks.find(candidate => candidate.url === absolute)
    if (!track || (track === this.current && !this.listShown && !this.currentInterview)) return
    this.listShown = false
    await this.showTrack(track)
  }

  /** The address the case was read from: what sharing it gives. Undefined for a case picked from the disk, or made here. */
  private sourceUrl?: string
  /** The address of the recording the case was made around, when it was read from one (see makeCase). */
  private wrappedFrom?: string

  /**
   * The address what is edited is shared and read by: the case's; for a case made around a recording read from an address, while that
   * recording is all the case holds, the recording's, which opens again as that same case. None for anything else made here.
   */
  private get caseAddress(): string | undefined {
    if (this.sourceUrl !== undefined) return this.sourceUrl
    return this.wrappedFrom !== undefined && (this.session?.json.events ?? []).length === 1 ? this.wrappedFrom : undefined
  }
  private readonly shareDialog: ShareDialogElement
  private shareMessages?: ShareMessages

  /** The recording on show, as the `track` a link or an element names to open on it; none while an interview is. */
  private get sharedTrack(): string | undefined {
    return this.currentInterview ? undefined : this.current?.url
  }

  /** What the share dialog shares: the editor on the case at its address, opening on the recording on show, and nothing else. */
  private readonly shareSubject: ShareSubject = {
    module: "rr0-sighting-editor",
    link: () => {
      // A recording alone at its address names no track: it is what opens.
      const track = this.sourceUrl !== undefined ? this.sharedTrack : undefined
      return `${AppLocation.home()}/edit/?file=${encodeURIComponent(this.caseAddress ?? "")}${track ? `&track=${encodeURIComponent(track)}` : ""}`
    },
    element: () => {
      const track = this.sourceUrl !== undefined ? this.sharedTrack : undefined
      return `<rr0-case-editor src="${this.caseAddress ?? ""}"${track ? ` track="${track}"` : ""}></rr0-case-editor>`
    }
  }

  /** What is shared is the case at its address: said so when what is on screen is not that case any more. */
  private openShare(): void {
    if (this.caseAddress === undefined) return
    this.shareDialog.note = this.session?.dirty ? this.shareMessages?.unsaved : undefined
    this.shareDialog.open()
  }

  /**
   * Shows the analysis of the case in its tab (see CaseAnalysisElement): its code loaded the first time, drawn again from the case as it is
   * being edited each time the tab is opened.
   */
  private async showAnalysis(inspect?: CaseTrack): Promise<void> {
    const session = this.session
    if (!session) return
    if (!this.analysis) {
      const { CaseAnalysisElement } = await import("./CaseAnalysisElement.js")
      if (this.session !== session || this.group !== "analysis" || this.analysis) return
      this.analysis = CaseAnalysisElement.create(this.analysisSource)
      this.byId("group-analysis").append(this.analysis)
    } else this.analysis.refresh()
    if (inspect) {
      await this.analysis.ready
      if (this.session === session && this.group === "analysis") {
        this.analysis.showSensitivity(this.comparedReading(session, inspect))
      }
    }
  }

  private comparedReading(session: CaseSession, track: CaseTrack): ComparedReading {
    const account = session.accountOf(track)
    return {
      key: track,
      title: this.labelOf(track, session.tracks.indexOf(track)),
      witness: account ? this.labelOf(account, session.tracks.indexOf(account)) : "",
      ...(track.recording ? { reading: track.recording } : {}),
      ...(account?.recording ? { account: account.recording } : {}),
      open: () => {
        this.openGroup("events")
        this.openFromTable(session, track)
      }
    }
  }

  /** What the analysis reads the case through: as it is being edited, each recording loaded where it was not yet. */
  private readonly analysisSource: CaseAnalysisSource = {
    caseJson: () => this.session!.json,
    readings: async load => {
      const session = this.session
      if (!session) return []
      if (load) {
        const needed = session.tracks.filter(track => track.kind === "reading").flatMap(track => [track, session.accountOf(track)])
          .filter((track): track is CaseTrack => track !== undefined && !track.recording)
        await Promise.all([...new Set(needed)].map(track => this.loadTrack(track).catch(() => undefined)))
      }
      return session.tracks.filter(track => track.kind === "reading").map(track => this.comparedReading(session, track))
    },
    recording: id => this.session ? this.recordingOf(this.session, id) : Promise.resolve(undefined),
    interview: event => this.transcriptOf(event as InterviewEvent),
    openAccount: id => {
      const track = this.session?.tracks.find(candidate => candidate.event.id === id)
      if (!track) return
      this.openGroup("events")
      void this.showTrack(track)
    },
    report: async () => {
      const session = this.session
      if (!session) throw new Error("No case")
      this.commit()
      await Promise.all(session.tracks.filter(track => !track.recording).map(track => this.loadTrack(track).catch(() => undefined)))
      const recordings = new Map<string, SightingRecordingJson>()
      for (const track of session.tracks) if (track.recording) recordings.set(track.url, track.recording)
      return { caseJson: session.json, caseUrl: session.url, recordings }
    },
    labels: () => {
      const session = this.session
      return new Map(session ? session.tracks.flatMap((track, index) => track.event.id === undefined ? [] : [[track.event.id, this.labelOf(track, index)] as const]) : [])
    }
  }

  /** The recording of the event `id` of the case, as it is being edited: loaded first if it was not. */
  private async recordingOf(session: CaseSession, id: string): Promise<SightingRecordingJson | undefined> {
    const track = session.tracks.find(candidate => candidate.event.id === id)
    if (!track) return undefined
    if (!track.recording) await this.loadTrack(track).catch(() => undefined)
    return track === this.current ? this.editor.sightingData : track.recording
  }

  /**
   * What the observation `track` is weighed by the HVS protocol with, in its Summary: the case, its recordings, and the choice by hand of
   * the readings that test a hypothesis, written in the case (see HvsHypothesisJson.readings).
   */
  private hvsOf(session: CaseSession, track: CaseTrack): HvsInput | undefined {
    const account = track.event.id
    if (account === undefined) return undefined
    return {
      caseJson: () => session.json,
      recording: id => this.recordingOf(session, id),
      account,
      choose: (hypothesis, readings) => {
        const found = session.json.hvs?.hypotheses?.find(candidate => candidate.id === hypothesis)
        if (!found) return
        if (readings === undefined) delete found.readings
        else found.readings = readings
        session.touch()
        this.scheduleDirtyCheck()
        this.editor.redrawHvs()
      }
    }
  }

  /**
   * Offers to state what the case leaves open of its place and date, and to play its readings over the scenarios they give (see
   * ScenarioSweepElement), under the events: the readings kept are added to the case as readings of the accounts they read.
   */
  private sweepScenarios(session: CaseSession): void {
    const panel = this.byId("scenario-sweep") as ScenarioSweepElement
    panel.show({
      caseJson: () => session.json,
      load: async url => {
        const track = session.tracks.find(candidate => candidate.event.url === url)
        if (!track) throw new Error(`No event of the case lists ${url}`)
        await this.loadTrack(track)
        return track.recording!
      },
      keep: readings => {
        let added = 0
        for (const { recording, title, readingUrl } of readings) {
          const reading = session.tracks.find(track => track.event.url === readingUrl)
          const account = reading ? session.accountOf(reading) : undefined
          if (!reading || !account) continue
          session.addObservation(recording, this.today(), title, { account, ...(reading.event.by ? { by: reading.event.by } : {}) })
          added++
        }
        if (added > 0) this.refreshOverview()
        return added
      },
      setConditions: conditions => {
        if (conditions) session.json.conditions = conditions
        else delete session.json.conditions
        session.touch()
        this.scheduleDirtyCheck()
        this.editor.refreshUncertainParts()
      }
    })
  }

  /** Opens a reading as its card does, through the picker of events: the list goes, the reading takes its place. */
  private openFromTable(session: CaseSession, track: CaseTrack): void {
    const index = (this.items(session) as { track?: CaseTrack }[]).findIndex(item => item.track === track)
    if (index < 0) return
    const picker = this.byId("track") as HTMLSelectElement
    picker.value = String(index)
    picker.dispatchEvent(new Event("change"))
  }

  private labelOf(track: CaseTrack, index: number): string {
    const title = this.titleOf(track)
    if (title) return title
    // Untitled, it says what it lacks, to have its author give it one (dicté 2026-12-06), rather than its file's name.
    if (track.kind === "observer") return this.messages.observationTitle
    const number = this.session!.tracks.filter(other => other.kind === "reading").indexOf(track) + 1
    return this.messages.untitledReading.replace("{n}", String(number || index + 1))
  }

  private witnessName(track: CaseTrack): string {
    const observer = track.recording?.observer
    return this.said.read(observer?.title as never) || [...(observer?.firstNames ?? []), observer?.lastName].filter(Boolean).join(" ")
  }

  /** The observation title belongs to the event. Older cases sometimes copied the witness name into it. */
  private titleOf(track: CaseTrack): string | undefined {
    if (track.kind === "observer") {
      const title = this.said.read(track.event.title as never)
      return title && title !== this.witnessName(track) ? title : undefined
    }
    // Its title as a reader of the file has it: the interpretation may be written with its provenance as a whole, the title too. Only the
    // title is unwrapped: this is read for every card of the list.
    const interpretation = track.recording?.interpretation === undefined ? undefined : Provenance.within(track.recording.interpretation)
    const title = Provenance.strip(interpretation?.title).recording
    const said = this.said.read(track.event.title as never) ?? this.said.read(title as never)
    if (said) return said
    return undefined
  }

  /**
   * The open event's title, as typed over it: an interview's is its own (see InterviewEditorElement.writeTitle); a recording's is the case's
   * event's, which the case's file holds and which comes before what the recording says (see titleOf). Emptied, the recording's shows again.
   */
  private writeEventTitle(title: string): void {
    if (this.currentInterview) {
      this.interviewElement.writeTitle(title)
      return
    }
    const track = this.current
    const session = this.session
    if (!track || !session) return
    const event = track.event as { title?: unknown }
    const written = this.said.write(event.title as never, title, this.language)
    if (written === undefined) delete event.title
    else event.title = written
    session.touch()
    this.refreshRow()
    this.scheduleDirtyCheck()
  }

  /**
   * Makes a case around the recording on show, which stays exactly where it is: the editor is not given it again, so what is
   * being edited is not lost, and the case appears above it. Nothing is written anywhere: the case is the one an export makes.
   * A recording read from an address keeps it, the case beside it (see CaseSession.around).
   */
  private makeCase(withQuestionnaires = true, original?: SightingRecordingJson): void {
    if (this.session) return
    const recording = original?.witnessReading || original?.interpretation?.bodies?.length ? structuredClone(original) : this.editor.sightingData
    // Stated with what it says of where it came from, the time is its value.
    const time = recording.time as string | { value: string } | undefined
    const edtf = typeof time === "object" ? time.value : time
    const when = edtf ? CaseEditorElement.rr0TimeOf(edtf) : undefined
    this.session = CaseSession.around(recording, when, undefined, this.editor.documentUrl, location.href)
    this.sourceUrl = undefined
    this.wrappedFrom = this.editor.address
    // What was being edited stays on show, in the case now around it.
    this.listShown = false
    this.current = this.session.tracks[0]
    this.session.keep(this.current, recording)
    if (this.session.separateWitnessReading(this.current)) {
      this.editor.sightingData = structuredClone(this.current.recording!)
      this.listShown = true
    }
    this.refreshRow()
    if (withQuestionnaires) void this.addStartQuestionnaires()
  }

  /**
   * Adds to the case the questionnaires its start asks its first witness to fill in (see caseStart), and lists them: none when this editor was not
   * started from a case template.
   */
  private async addStartQuestionnaires(): Promise<InterviewEvent[]> {
    const session = this.session
    const witness = session?.tracks.find(track => track.kind === "observer")
    const asked = this.caseStart?.questionnaires ?? []
    if (!session || !witness || asked.length === 0) return []
    const { QuestionnaireTemplates } = await import("../engine/questionnaire/QuestionnaireTemplate.js")
    const added: InterviewEvent[] = []
    for (const id of asked) {
      const template = await QuestionnaireTemplates.load(id).catch(() => undefined)
      if (!template || this.session !== session) continue
      added.push(session.addQuestionnaire(witness, this.today(), template, this.caseStart?.recipient) as InterviewEvent)
    }
    if (added.length > 0) {
      this.refreshRow()
      this.scheduleDirtyCheck()
    }
    return added
  }

  /**
   * Sets in the witness's observation what their answers to a questionnaire say of it (see QuestionnaireFeed), each value citing its answer, and tells
   * the interview how many it set. The observation is the one the interview was held with; what was being edited of it is kept first.
   */
  private async feedObservation(detail: { event: InterviewEvent, json: InterviewJson, report: (count: number) => void }): Promise<void> {
    const session = this.session
    const track = session?.intervieweeOf(detail.event)
    if (!session || !track || CaseSession.sealed(track.event)) {
      detail.report(0)
      return
    }
    this.commit()
    await this.loadTrack(track)
    const [{ QuestionnaireFeed }, { QuestionnaireTemplates }] = await Promise.all([import("../engine/questionnaire/QuestionnaireFeed.js"), import("../engine/questionnaire/QuestionnaireTemplate.js")])
    const named = detail.json.questionnaire?.id
    const template = named ? await QuestionnaireTemplates.load(named) : undefined
    if (!template || !track.recording) {
      detail.report(0)
      return
    }
    const recording = structuredClone(track.recording) as unknown as Record<string, unknown>
    const fed = QuestionnaireFeed.apply(recording, detail.json, template, detail.event.id)
    if (fed.length > 0) {
      session.keep(track, recording as unknown as SightingRecordingJson)
      session.touch()
      this.refreshRow()
      this.scheduleDirtyCheck()
    }
    detail.report(fed.length)
    // Where the witness said they were is looked up as Localiser would, unless they were located already, once their observation is on show.
    if (fed.some(value => value.path === "place.said")) this.toLocate.set(track, template.countries)
    if (fed.length > 0 && this.current === track) await this.showTrack(track)
  }

  /** The case's own fields, written back as typed: a case holds them as plain text, and an empty one is not kept. */
  private writeCaseField(field: "id" | "title" | "summary" | "time", value: string): void {
    const json = this.session?.json as Record<string, unknown> | undefined
    if (!json) return
    // A title may be said in several languages (see SaidText): the one read is the one written, the others kept.
    const written = field === "title" || field === "summary" ? this.said.write(json[field] as never, value, this.language) : value.trim() === "" ? undefined : value
    if (written === undefined || written === "") delete json[field]
    else json[field] = written
    this.session?.touch()
    this.scheduleDirtyCheck()
  }

  /** RR0 writes "1950-05-11 19:45" where EDTF writes "1950-05-11T19:45". */
  private static rr0TimeOf(edtf: string): string {
    return edtf.replace(/^(\d{4}-\d\d-\d\d)T/, "$1 ")
  }

  /** The case on top, when there is one, and the picker of its recordings with what can be done with the one on show. */
  private refreshRow(): void {
    const session = this.session
    this.applySections()
    this.byId("case-panel").hidden = session === undefined
    this.refreshOverview()
    this.byId("case").classList.toggle("in-case", session !== undefined)
    this.byId("event-item").classList.toggle("in-case", session !== undefined)
    this.holdEditor(session !== undefined)
    if (!session) {
      this.refreshDirty()
      return
    }
    this.caseId.show(String((session.json as Record<string, unknown>).id ?? ""), this.messages.caseId, this.messages.caseId)
    const select = this.byId("track") as HTMLSelectElement
    const items = this.items(session) as { track?: CaseTrack, interview?: InterviewEvent }[]
    select.replaceChildren(...items.map((item, index) => new Option(this.optionLabel(item, index), String(index))))
    const shown = this.currentInterview ? items.findIndex(item => item.interview === this.currentInterview) : this.current ? items.findIndex(item => item.track === this.current) : 0
    select.value = String(Math.max(0, shown))
    // Any recording can leave the case, while the case keeps one; an interview can always. A frozen one leaves only once thawed.
    const frozen = this.currentInterview === undefined && this.current !== undefined && CaseSession.sealed(this.current.event)
    ;(this.byId("delete") as HTMLButtonElement).disabled = frozen || (this.currentInterview === undefined && session.tracks.length <= 1)
    this.showFrozen(frozen)
    this.refreshEventAuthor()
    this.refreshRecordingId(session)
    this.refreshDirty()
  }

  /**
   * The observation's editor inside a case or on its own. In a case, the case's header says what is open and saves it, so the editor
   * draws none of its own, and its Undo and Redo go on the line of the event's id. On its own, a recording that is no case's, it is the
   * editor as it stands alone: its title, its Undo and Redo, Share and Save, and no event line, there being no event.
   */
  private holdEditor(inCase: boolean): void {
    this.editor.embedded = inCase
    if (inCase) this.byId("history-slot").append(this.editor.historyControls)
    this.shadow.querySelector<HTMLElement>(".event-id-row")!.hidden = !inCase
  }

  /** What is wrong with the ids of the case's events, said over them: two events with one id, a reading naming none of them. */
  private refreshRecordingId(session: CaseSession): void {
    const { duplicateIds, unresolved, unsealedShown } = session.problems()
    const messages = [
      ...duplicateIds.map(id => this.messages.idDuplicated.replace("{id}", id)),
      ...unresolved.map(({ reference }) => this.messages.readingUnresolved.replace("{id}", reference)),
      ...unsealedShown.map(({ reference }) => this.messages.shownUnsealed.replace("{id}", reference))
    ]
    const note = this.byId("case-problems")
    note.hidden = messages.length === 0
    note.textContent = messages.join(" ")
  }

  // -- The dialog ----------------------------------------------------------------------------------

  private get dialog(): HTMLDialogElement {
    return this.byId("dialog") as HTMLDialogElement
  }

  /** @param anchor What the dialog is about, when it is a popover under it rather than a window in the middle (see anchored). */
  private openDialog(mode: DialogMode, heading: string, message?: string, okLabel?: string, anchor?: HTMLElement): void {
    this.dialogMode = mode
    this.byId("dialog-title").hidden = !!anchor && mode === "delete"
    this.byId("dialog-title").textContent = heading
    const note = this.byId("dialog-message")
    note.textContent = message ?? ""
    note.hidden = message === undefined
    this.showError(undefined)
    this.byId("fields-add").hidden = mode !== "add"
    this.byId("fields-export").hidden = mode !== "export" && mode !== "leave"
    this.byId("cancel").textContent = mode === "leave" ? this.messages.quit : this.messages.cancel
    this.byId("ok").toggleAttribute("autofocus", mode === "leave")
    this.byId("ok").hidden = false
    this.byId("ok").textContent = okLabel ?? (mode === "discard" ? this.messages.discardOk : this.messages.ok)
    this.dialog.classList.toggle("anchored", anchor !== undefined)
    if (anchor) {
      this.anchor?.removeAttribute("data-dialog-anchor")
      anchor.setAttribute("data-dialog-anchor", "")
      if (typeof this.dialog.show === "function") this.dialog.show()
      else this.dialog.setAttribute("open", "")
      // As a popover closes: on Escape, and on a press beside it that is not on what opened it.
      this.beside ??= (event: Event) => {
        const path = event.composedPath()
        if (event instanceof KeyboardEvent ? event.key === "Escape" : !path.includes(this.dialog) && !path.includes(this.anchor!)) this.closeDialog()
      }
      this.anchor = anchor
      document.addEventListener("pointerdown", this.beside, true)
      document.addEventListener("keydown", this.beside, true)
      return
    }
    if (typeof this.dialog.showModal === "function") this.dialog.showModal()
    else this.dialog.setAttribute("open", "")
  }

  /** What closes the dialog when it is a popover: a press beside it, Escape (see openDialog). */
  private beside?: (event: Event) => void
  /** What the dialog is a popover of, while it is one: a press on it is not a press beside it. */
  private anchor?: HTMLElement

  private closeDialog(): void {
    this.anchor?.removeAttribute("data-dialog-anchor")
    this.anchor = undefined
    if (this.beside) {
      document.removeEventListener("pointerdown", this.beside, true)
      document.removeEventListener("keydown", this.beside, true)
    }
    // Leaving the dialog, agreeing or not, ends what waited for it: agreeing took it first.
    this.pendingLoad = undefined
    if (typeof this.dialog.close === "function") this.dialog.close()
    else this.dialog.removeAttribute("open")
  }

  private showError(message: string | undefined): void {
    const error = this.byId("dialog-error")
    error.textContent = message ?? ""
    error.hidden = message === undefined
  }

  private input(id: string): HTMLInputElement {
    return this.byId(id) as HTMLInputElement
  }

  private inputFile(id: string): InputFileElement {
    return this.byId(id) as InputFileElement
  }

  private today(): string {
    return new Date().toISOString().slice(0, 10)
  }

  /** Adds a recording: an observation, or, when an account is named, a reading of it (another observation, see InterpretationEventJson). */
  private askAdd(): void {
    const session = this.session
    if (!session) return
    this.openDialog("add", this.messages.addTitle, undefined, undefined, this.byId("add"))
    const of = this.byId("of") as HTMLSelectElement
    of.replaceChildren(...session.tracks.filter(track => track.kind === "observer")
      .map(track => new Option(this.labelOf(track, session.tracks.indexOf(track)), String(session.tracks.indexOf(track)))))
    const kind = this.byId("kind") as HTMLSelectElement
    kind.value = "observation"
    // A reading reads an observation: none to read, none to add.
    kind.options[1].disabled = of.options.length === 0
    const observers = session.tracks.filter(track => track.kind === "observer")
    ;(this.byId("witness") as HTMLSelectElement).replaceChildren(...observers.map(track => new Option(this.witnessName(track) || this.labelOf(track, session.tracks.indexOf(track)), String(session.tracks.indexOf(track)))))
    // What an interview is held through: one of the media, the first of which is where it starts.
    ;(this.byId("medium") as HTMLSelectElement).replaceChildren()
    ;(this.byId("source") as HTMLSelectElement).value = "blank"
    for (const id of ["observer", "title", "author"]) this.input(id).value = ""
    this.inputFile("add-source").clear()
    this.input("date").value = ""
    this.syncSourceFields()
  }

  /** What the dialog asks depends on what is added: an observer for an observation, a title and an author for a reading. */
  /** The media an interview may be held through, the first of which is where it starts: fetched when an interview is the kind added, not before. */
  private async fillMedia(): Promise<void> {
    const { InterviewMedia } = await import("./messages/InterviewMedia.js")
    const select = this.byId("medium") as HTMLSelectElement
    if (select.options.length > 0) return
    select.replaceChildren(...InterviewMedia.ALL.map(medium => new Option(InterviewMedia.label(medium, this.language), medium)))
  }

  private syncSourceFields(): void {
    const kind = (this.byId("kind") as HTMLSelectElement).value
    const interview = kind === "interview"
    const source = (this.byId("source") as HTMLSelectElement).value
    const reading = kind === "reading"
    // An interview is described here, not loaded: no source, no interpretation; it asks whom it was held with, a title and who held it.
    this.byId("row-source").hidden = interview
    this.byId("row-of").hidden = !reading
    this.byId("row-witness").hidden = !interview
    this.byId("row-medium").hidden = !interview
    if (interview) void this.fillMedia()
    this.byId("row-file").hidden = interview || source !== "file"
    this.byId("row-observer").hidden = interview || reading
    this.byId("row-author").hidden = !(interview || reading)
    this.byId("label-title").textContent = reading ? this.messages.titleField : this.messages.plainTitleField
    this.byId("label-author").textContent = interview ? this.messages.interviewerField : this.messages.investigatorField
    this.input("date").disabled = reading
    if (reading) this.syncReadingDate()
  }

  private readingDate(account: CaseTrack, author: string): string | undefined {
    return author && this.isWitness(account, [{ title: author }]) ? CaseSession.observationTime(account) : this.today()
  }

  private syncReadingDate(): void {
    if (!this.input("date").disabled) return
    const account = this.session?.tracks[Number((this.byId("of") as HTMLSelectElement).value)]
    const when = account && this.readingDate(account, this.input("author").value.trim())
    this.input("date").value = when?.match(/^\d{4}-\d{2}-\d{2}/)?.[0] ?? ""
  }

  private onlySealed(): boolean {
    const tracks = this.session?.tracks ?? []
    return tracks.length > 0 && tracks.every(track => CaseSession.sealed(track.event))
  }

  private askExport(anchor?: HTMLElement, mode: "export" | "leave" = "export"): void {
    if (!this.session) return
    if (this.dialog.open && this.dialogMode === "leave") return
    this.input("export-recordings").checked = true
    const playback = this.input("export-playback")
    playback.checked = playback.disabled = this.onlySealed()
    this.byId("playback-option").hidden = mode === "leave"
    const title = mode === "leave" ? this.messages.saveBeforeLeaving : this.messages.exportTitle
    this.openDialog(mode, title, undefined, this.messages.exportButton, anchor)
  }

  /** @param anchor The button it was asked from: the question is put under it (see openDialog). */
  private askDelete(anchor?: HTMLElement): void {
    const session = this.session
    if (session && this.currentInterview) {
      this.openDialog("delete", this.messages.deleteRecording, this.messages.deleteInterviewQuestion, undefined, anchor)
      return
    }
    const track = this.current
    if (!session || !track) return
    if (track.kind === "observer") {
      const readings = session.readingsOf(track).length
      if (readings > 0) {
        this.openDialog("delete", this.messages.deleteRecording, this.messages.deleteRefused.replace("{n}", String(readings)), undefined, anchor)
        this.byId("ok").hidden = true
        return
      }
    }
    this.openDialog("delete", this.messages.deleteRecording, track.kind === "reading" ? this.messages.deleteReadingQuestion : this.messages.deleteObservationQuestion, undefined, anchor)
  }

  private proceedAfterDialog(): void {
    const proceed = this.pendingLoad
    this.closeDialog()
    proceed?.()
  }

  private async submitDialog(): Promise<void> {
    switch (this.dialogMode) {
      case "delete":
        this.closeDialog()
        this.deleteCurrent()
        return
      case "discard":
        this.proceedAfterDialog()
        return
      case "leave":
      case "export": {
        const proceed = this.pendingLoad
        const save = this.byId("ok") as HTMLButtonElement
        if (save.disabled) return
        const cancel = this.byId("cancel") as HTMLButtonElement
        const recordings = this.input("export-recordings")
        const playback = this.input("export-playback")
        const optimize = this.dialogMode === "export" && recordings.checked && playback.checked && !playback.disabled
        save.disabled = cancel.disabled = recordings.disabled = playback.disabled = true
        try {
          const saved = await this.exportCase(recordings.checked, optimize ? "playback" : "editable")
          // Escape or the close button may have cancelled navigation during the download.
          if (!this.dialog.open || this.pendingLoad !== proceed) return
          if (!saved) this.showError(this.messages.loadFailed)
          else if (this.dialogMode === "leave") this.proceedAfterDialog()
          else this.closeDialog()
        } catch {
          if (this.dialog.open && this.pendingLoad === proceed) this.showError(this.messages.saveFailed)
        } finally {
          save.disabled = cancel.disabled = recordings.disabled = false
          playback.disabled = !recordings.checked || this.onlySealed()
        }
        return
      }
      case "add":
        if (await this.addRecording()) {
          this.closeDialog()
          this.listShown = false
          this.refreshRow()
          requestAnimationFrame(() => this.bringEditorIntoView())
        }
    }
  }

  // -- What is done to the case --------------------------------------------------------------------

  /**
   * Adds what the dialog describes — blank, or read from a file or an address — as an observation, or
   * as a reading of the account it names. A blank reading shares the whole scene of that account; says
   * what went wrong in the dialog.
   */
  private async addRecording(): Promise<boolean> {
    const session = this.session
    if (!session) return false
    this.commit()
    if ((this.byId("kind") as HTMLSelectElement).value === "interview") {
      const witness = session.tracks[Number((this.byId("witness") as HTMLSelectElement).value)]
      const title = this.input("title").value.trim()
      const author = this.input("author").value.trim()
      const interview = session.addInterview(witness, this.input("date").value || this.today(),
        title !== "" ? title : undefined, author !== "" ? author.split(",").map(name => ({ people: name.trim() })).filter(agent => agent.people !== "") : undefined,
        (this.byId("medium") as HTMLSelectElement).value as InterviewMedium)
      await this.showInterview(interview)
      return true
    }
    const of = (this.byId("of") as HTMLSelectElement).value
    const account = (this.byId("kind") as HTMLSelectElement).value === "reading" && of !== "" ? session.tracks[Number(of)] : undefined
    const source = (this.byId("source") as HTMLSelectElement).value
    if (account && source === "blank") {
      if (account.kind !== "observer" || !account.recording) return false
      const title = this.input("title").value.trim()
      const author = this.input("author").value.trim()
      const reading = session.addReading(account, this.readingDate(account, author),
        title !== "" ? title : undefined, author !== "" ? [{ title: author }] : undefined)
      void this.showTrack(reading)
      return true
    }
    const observer = this.input("observer").value.trim()
    const when = this.input("date").value.trim()
    let recording: SightingRecordingJson
    try {
      if (source === "blank") {
        const stem = (observer || "observation").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "observation"
        recording = {
          version: 5,
          id: `${when ? `${when}-` : ""}${stem}`,
          ...(observer ? { observer: { title: observer } } : {}),
          ...(when ? { time: when } : {}),
          timeline: { keyframes: [], order: [], groups: [] }
        } as unknown as SightingRecordingJson
      } else {
        const loaded = await this.readFile()
        if (CaseFile.isCase(loaded)) {
          this.showError(this.messages.isACase)
          return false
        }
        recording = loaded as SightingRecordingJson
        if (observer && !recording.observer?.title) recording = { ...recording, observer: { ...recording.observer, title: observer } }
      }
    } catch {
      this.showError(this.messages.loadFailed)
      return false
    }
    const title = this.input("title").value.trim() || undefined
    const author = this.input("author").value.trim()
    const track = session.addObservation(recording, account ? this.readingDate(account, author) : when || undefined, title,
      account ? { account, by: author !== "" ? [{ title: author }] : undefined } : undefined)
    void this.showTrack(track)
    return true
  }

  /** The recording the dialog was given: a file of the author's, or the one at the address typed. */
  private async readFile(): Promise<unknown> {
    const given = this.inputFile("add-source").value
    if (!given) throw new Error("No file")
    if (given.url) return SightingFetch.recording(new URL(given.url, location.href).href)
    const file = given.file!
    const text = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = () => reject(reader.error)
      reader.readAsText(file)
    })
    return JSON.parse(text)
  }

  /** Deletes the recording on show — a reading, or an account no reading interprets — and shows another. */
  private deleteCurrent(): void {
    const session = this.session
    const interview = this.currentInterview
    if (session && interview) {
      if (!session.deleteInterview(interview)) return
      this.currentInterview = undefined
      const next = session.tracks.find(other => other.kind === "observer") ?? session.tracks[0]
      if (next) void this.showTrack(next)
      return
    }
    const track = this.current
    if (!session || !track) return
    const next = track.kind === "reading"
      ? session.accountOf(track) ?? session.tracks.find(other => other.kind === "observer")
      : session.tracks.find(other => other !== track)
    const removed = track.kind === "reading" ? session.deleteReading(track) : session.deleteObservation(track).deleted
    if (!removed) return
    this.current = undefined
    if (next) void this.showTrack(next)
  }

  /**
   * The case, and with `withRecordings` every recording it lists beside it — the ones not looked at yet are fetched for it —
   * as one zip laid out as the case is; the case alone as the plain file. Says whether it could be written.
   */
  private async exportCase(withRecordings = true, mode: ExportMode = "editable"): Promise<boolean> {
    const session = this.session
    if (!session) return true
    this.commit()
    if (withRecordings) {
      try {
        for (const track of session.tracks) await this.loadTrack(track)
      } catch {
        return false
      }
    }
    const written = await this.archive(withRecordings, mode)
    this.download(written.blob, written.name)
    if (mode === "playback") return true
    session.markExported(withRecordings)
    this.fileEditor?.markSaved()
    this.refreshDirty()
    return true
  }

  /**
   * The case as it is written: with `withRecordings`, every recording, transcript and file a witness gave in this page beside it, as one zip laid out
   * as the case is; the case alone as the plain file when it is all there is.
   */
  private async archive(withRecordings: boolean, mode: ExportMode = "editable"): Promise<{ blob: Blob, name: string }> {
    const session = this.session!
    if (withRecordings && this.current && !CaseSession.sealed(this.current.event) && this.editor.edited) {
      if (!await this.editor.prepareNetworkEdits() || this.session !== session) throw new Error("Cannot prepare the recording")
      this.commit()
    }
    const files = session.files(withRecordings, true)
    // The files the witnesses gave in this page (a map, a sketch, a photo), written beside their interview.
    const given = withRecordings ? session.attachments() : []
    if (files.length === 1 && given.length === 0) return { blob: new Blob([files[0].content], { type: "application/json" }), name: files[0].path }
    const { zipSync, strToU8 } = await import("fflate")
    const archive: Record<string, Uint8Array> = Object.create(null)
    for (const file of files) archive[file.path] = strToU8(file.content)
    for (const file of files.slice(1)) {
      const track = session.tracks.find(item => item.url === new URL(file.path, session.url).href)
      if (!track?.recording?.snapshots) continue
      const json = JSON.parse(file.content) as SightingRecordingJson
      const folder = file.path.slice(0, file.path.lastIndexOf("/") + 1)
      const base = file.path.slice(folder.length).replace(/\.json$/i, "")
      const annexes = await RecordingExport.caseFiles(json, track.url, base, () => this.editor.snapshotSources(), CaseSession.sealed(track.event), mode)
      for (const [name, bytes] of annexes) {
        const path = folder + name
        if (archive[path] && archive[path] !== bytes) throw new Error("Conflicting annexes: " + path)
        archive[path] = bytes
      }
      archive[file.path] = strToU8(JSON.stringify(json, null, 2) + "\n")
    }
    for (const file of given) archive[file.path] = new Uint8Array(await file.blob.arrayBuffer())
    return { blob: new Blob([zipSync(archive) as BlobPart], { type: "application/zip" }), name: `${session.json.id ?? "case"}${mode === "playback" ? ".playback" : ""}.zip` }
  }

  /**
   * Sends the case, every file of it, to whom its questionnaire is for (see QuestionnaireSend): through the device's own sharing where it takes files
   * (a phone's mail, with the case attached), else the case saved and a message prepared in the reader's mail, to attach it to.
   */
  private async sendCase(send: QuestionnaireSend): Promise<void> {
    const session = this.session
    if (!session) return
    this.commit()
    let written: { blob: Blob, name: string }
    try {
      for (const track of session.tracks) await this.loadTrack(track)
      written = await this.archive(true)
    } catch (error) {
      send.report("failed", error instanceof Error ? error.message : String(error))
      return
    }
    const file = new File([written.blob], written.name, { type: written.blob.type })
    const body = send.body.replaceAll("{file}", written.name)
    const share = navigator as Navigator & { canShare?: (data: ShareData) => boolean }
    if (typeof share.share === "function" && share.canShare?.({ files: [file] })) {
      try {
        await share.share({ files: [file], title: send.subject, text: body })
        send.report("shared", written.name)
        return
      } catch (error) {
        // Dismissed by the reader: nothing else is done.
        if (error instanceof DOMException && error.name === "AbortError") return
      }
    }
    this.download(written.blob, written.name)
    const mail = document.createElement("a")
    mail.href = `mailto:${send.email ? encodeURIComponent(send.email).replace("%40", "@") : ""}?subject=${encodeURIComponent(send.subject)}&body=${encodeURIComponent(`${body}\n\n${send.attach.replaceAll("{file}", written.name)}`)}`
    mail.click()
    send.report("prepared", written.name)
  }

  private download(blob: Blob, name: string): void {
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = name
    link.click()
    URL.revokeObjectURL(url)
  }
}

export function register(): void {
  registerSightingEditor()
  if (!customElements.get(CASE_EDITOR_ELEMENT_NAME)) customElements.define(CASE_EDITOR_ELEMENT_NAME, CaseEditorElement)
}
