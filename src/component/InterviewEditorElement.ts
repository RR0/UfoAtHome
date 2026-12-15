import type { DataSource } from "../engine/source/DataSource.js"
import { ModuleRegistry } from "../modules/ModuleRegistry.js"
import type { InterviewSeal, SealRecipient } from "../engine/questionnaire/QuestionnaireSeal.js"
import type { SealOpener } from "../engine/questionnaire/SealOpener.js"
import type { CaseEventJson } from "../engine/persistence/caseJson.js"
import { EditorTheme } from "./EditorTheme.js"
import { HintElement } from "./HintElement.js"
import { register as registerInputFile, type InputFileElement, type InputFilePick } from "./InputFileElement.js"
import type { AgentRef } from "../engine/interpretation/Interpretation.js"
import { SaidTexts } from "../engine/model/SaidText.js"
import type { SaidText } from "../engine/model/SaidText.js"
import { SightingFetch } from "../engine/net/SightingFetch.js"
import { HostLocale, selectLocale } from "../i18n/locale.js"
import { INTERVIEW_MESSAGES, loadSightingEditorMessages, UFO_SUPPORTED_LANGUAGES } from "./messages/index.js"
import type { UfoLanguage } from "./messages/index.js"
import type { InterviewMessages } from "./messages/InterviewMessages.js"
import type { SightingFileEditor } from "./SightingFileEditor.js"
import { InterviewMedia } from "./messages/InterviewMedia.js"
import { INTERVIEW_CHANGE_EVENT, INTERVIEW_LINK_VALUE_EVENT, INTERVIEW_SEEK_EVENT, QUESTIONNAIRE_FEED_EVENT, type InterviewLinkValue, type InterviewValueLink, QUESTIONNAIRE_SEND_EVENT, type QuestionnaireSend } from "./interviewEvents.js"
import type { QuestionnaireForm } from "./QuestionnaireForm.js"
import { register as registerInterview } from "./InterviewElement.js"
import type { InterviewElement, ShownReplay } from "./InterviewElement.js"
import type { InterviewAttachment, InterviewJson, InterviewRedaction, InterviewSegment } from "../engine/persistence/interviewJson.js"
import { InterviewAttachments } from "../engine/persistence/InterviewAttachments.js"
import { InterviewFile } from "../engine/persistence/interviewJson.js"
import { CompactTabs } from "./CompactTabs.js"
import { InterviewEdits } from "../engine/persistence/InterviewEdits.js"
import { InterviewPlayer } from "./InterviewPlayer.js"
import { AddMenu } from "./AddMenu.js"
import { Icons } from "./Icons.js"
import { WindowClose } from "./WindowClose.js"
import { InputFont } from "./InputFont.js"
import { MessageStyle } from "./MessageStyle.js"
import { dataSourceById } from "../engine/source/DataSource.js"
import { SourceCredentials } from "../engine/source/SourceCredentials.js"
import { TRANSCRIPTION_SOURCES } from "../modules/providers/transcription/transcriptionSources.js"
import type { TranscriptionProgress } from "../engine/transcription/TranscriptionProvider.js"

export const INTERVIEW_EDITOR_ELEMENT_NAME = "rr0-interview-editor"

export { INTERVIEW_CHANGE_EVENT, INTERVIEW_SEEK_EVENT }

/** What a turn added says or does: speak, show a reconstruction of the case, show a picture or a video. */
type TurnKind = "say" | "show-event" | "show-file"

type InterviewGroup = "summary" | "form" | "exchanges" | "file"

/** An observer of the case an interview may have been held with. */
export interface InterviewWitness {
  /** The id of the observer's sighting event in the case: what `interviewOf` names. */
  id: string
  label: string
  /** The named moments of that observation (see Milestone), which a passage of the witness's can be linked to. */
  moments?: InterviewMoment[]
}

/** A reconstruction of the case that may be shown to the witness in an interview: a sighting or a reading, and whether it is frozen. */
export interface InterviewReconstruction {
  /** The id of its event in the case: what `shows` names. */
  id: string
  label: string
  /** Only a frozen one can be shown: the witness's feedback must stay about what they saw (see CaseEventJson.shows). */
  sealed: boolean
  /** How long its replay lasts, in seconds, when it says: what a turn showing it whole lasts. */
  duration?: number
}

/** A named moment of an observation, as an interview links to it: when, in seconds of the observation, its letter, and what happens then. */
export interface InterviewMoment {
  at: number
  label: string
  note?: string
}

export type InterviewEvent = CaseEventJson & { by?: AgentRef[] }

const TEMPLATE = `
<style>
  :host { display: block; }
  /* The colours of the transcript's text editor (see SightingFileEditor): a key, a string, a number or a word, and a mistake. Dark mode redefines them. */
  :host { --file-key: #1a5fb4; --file-string: #26662f; --file-literal: #a5321f; --rr0-alert: #c33; }
  @media (prefers-color-scheme: dark) { :host { --file-key: #8cb8ff; --file-string: #8fd39a; --file-literal: #ffa08a; } }
  [hidden] { display: none !important; }
  /* Two groups as the recording's editor has its own (see sightingEditorTemplate): the open tab raised and joined to its panel. */
  .group-tabs { --tab-line: color-mix(in srgb, CanvasText 35%, transparent); --tab-surface: color-mix(in srgb, CanvasText 5%, Canvas);
    --tab-recessed: color-mix(in srgb, CanvasText 11%, Canvas); --tab-accent: #4a9eff;
    display: flex; flex-wrap: wrap; align-items: flex-end; gap: 0; margin: 0; padding: 0; border-bottom: 1px solid var(--tab-line); }
  .group-tab { -webkit-user-select: none; user-select: none; font: inherit; font-weight: 600; cursor: pointer; color: color-mix(in srgb, CanvasText 70%, transparent); background: var(--tab-recessed);
    border: 1px solid var(--tab-line); border-radius: 8px 8px 0 0; padding: .4em .6em; margin: 0 0 -1px -1px; position: relative; }
  .group-tab:hover { color: CanvasText; background: color-mix(in srgb, CanvasText 16%, Canvas); }
  .group-tab[aria-expanded="true"] { color: CanvasText; background: var(--tab-surface); border-bottom-color: var(--tab-surface); box-shadow: inset 0 2px 0 var(--tab-accent); z-index: 1; }
  .group-tab:focus-visible { outline: 2px solid #4af; outline-offset: -2px; }
  .group-panel { border: 1px solid var(--tab-line, color-mix(in srgb, CanvasText 35%, transparent)); border-top: 0; border-radius: 0 0 4px 4px;
    background: color-mix(in srgb, CanvasText 5%, Canvas); padding: .5em .75em; margin: 0 0 .5em; }
  .row { display: flex; align-items: center; gap: .5em; flex-wrap: wrap; margin-bottom: .5em; }
  .group-panel > .row:last-child { margin-bottom: 0; }
  label { display: flex; align-items: center; gap: .4em; }
  label.wide { flex: 1 1 100%; align-items: flex-start; }
  label.wide textarea { flex: 1 1 auto; min-width: 0; min-height: 9em; }
  label.fill { flex: 1 1 100%; }
  label.fill input { flex: 1 1 auto; }
  input[type="text"] { min-width: 0; }
  #by { width: 16em; }
  input[type="url"] { width: 18em; max-width: 100%; }
  ${InputFont.CSS}
  select { min-width: 0; max-width: 100%; text-overflow: ellipsis; }
  fieldset.witnesses { display: flex; flex-wrap: wrap; align-items: center; gap: .25em .75em; border: 0; margin: 0; padding: 0; min-width: 0; }
  fieldset.witnesses legend { float: left; padding: 0; margin-right: .4em; }
  #exchanges { --rr0-interview-max-height: 32em; --rr0-interview-overflow: auto; }
  .file-note { margin: .3em 0; }
  ${MessageStyle.rules([".file-note"])}
  .file-editor { min-height: 18em; margin-top: .5em; }
  /* ---- The design handoff's look (design_handoff_editeurs_ufoathome, §2 and §5) ---- */
  :host {
    ${EditorTheme.TOKENS}
    --rr0-field-radius: 8px;
    --rr0-input-font-size: 15px;
    container-type: inline-size;
    font: 400 15px/1.5 var(--sans);
    color: var(--ink);
  }
  ${EditorTheme.HEAD}
  ${EditorTheme.fields(".interview-app")}
  .recordings-window :is(button, input, select) { font: inherit; }
  .recordings-window .pill-btn { min-height: 36px; }
  /* Its parts, underlined, as the case's are. */
  #tabs { --compact-tabs-gap: 8px; display: flex; gap: 6px; padding: 0; border-bottom: 1px solid var(--line); }
  ${CompactTabs.CSS}
  #tabs .group-tab {
    display: inline-flex; align-items: center; gap: 8px; min-height: 0; margin: 0 0 -1px; padding: 12px 10px;
    border: 0; border-bottom: 2px solid transparent; border-radius: 0; background: none; box-shadow: none; color: var(--ink-dim); font: 600 15px/1.2 var(--sans);
  }
  /* A pictogram before each name, as the case's and the observation's tabs have. */
  #tabs .group-tab > svg { flex: none; width: 16px; height: 16px; }
  #tabs .group-tab:hover { background: none; color: var(--ink); }
  #tabs .group-tab[aria-expanded="true"] { color: var(--ink); border-bottom-color: var(--glow-solid); background: none; box-shadow: none; }
  .interview-app > .group-panel { margin: 0; padding: 18px 0 0; border: 0; border-radius: 0; background: none; color: var(--ink); }
  /* Fields: the label above, the value under it, on a grid that fills the width; the title and what was established the whole width. */
  #group-summary { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 14px 16px; }
  #group-summary > .row { display: contents; }
  #group-summary label, #group-transcript label { display: flex; flex-direction: column; align-items: stretch; gap: 6px; font: 600 13px/1.3 var(--sans); color: var(--ink-dim); }
  #group-summary :is(label.fill, label.wide) { grid-column: 1 / -1; }
  #group-summary :is(input, select, textarea), #group-transcript input[type="text"] { box-sizing: border-box; width: 100%; font-weight: 400; }
  #group-summary input[type="text"], #group-transcript input[type="text"] { height: 38px; }
  #group-summary textarea { min-height: 9em; }
  fieldset.witnesses { flex-direction: column; align-items: flex-start; gap: 6px; font: 600 13px/1.3 var(--sans); color: var(--ink-dim); }
  /* A witness's name stays on one line beside its box: shrunk to its words, the label broke "Q. B." in two. */
  #group-summary fieldset.witnesses label { flex-direction: row; align-items: center; gap: 8px; font-weight: 400; color: var(--ink); white-space: nowrap; }
  #group-summary fieldset.speakers { grid-column: 1 / -1; }
  #group-summary fieldset.speakers label { flex-direction: row; align-items: center; gap: 8px; font-weight: 400; color: var(--ink); }
  #group-summary fieldset.speakers select { width: auto; }
  /* The exchanges, one card an intervention, the speaker's colour down its side: a list that scrolls past 520 px (440 on a phone). */
  #exchanges { --rr0-interview-max-height: 520px; --rr0-interview-line: var(--line-strong); }
  #exchanges .rr0-interview-turns { padding-right: 4px; }
  #exchanges .intervention { margin: 0 0 10px; padding: 6px 4px; border: 1px solid var(--line-strong); border-left: 3px solid var(--speaker); border-radius: 10px; background: var(--ground); }
  #exchanges .intervention:hover { background: var(--ground-sunken); }
  #exchanges .turn .who { display: inline-block; margin-bottom: 4px; padding: 1px 9px; border-radius: 999px; background: color-mix(in srgb, var(--speaker) 18%, transparent); color: var(--ink); font: 700 12px/1.5 var(--sans); }
  #exchanges .turn .said { font-size: 15px; line-height: 1.55; color: var(--ink); }
  #exchanges .turn .ref { border-color: var(--glow-dim); background: var(--warn-bg); color: var(--ink); font: 600 12px/1.6 var(--sans); padding: 1px 9px; }
  #exchanges .turn.flash { background: var(--warn-bg); }
  #exchanges .rr0-interview-status { padding: 8px 12px; border-radius: 8px; background: var(--warn-bg); color: var(--ink-dim); font-size: 13px; }
  #group-transcript > .row { margin-bottom: 12px; }
  @container (max-width: 640px) { #exchanges { --rr0-interview-max-height: 440px; } }
  ${InterviewPlayer.CSS}
  ${HintElement.CSS}
  ${WindowClose.CSS}
  ${AddMenu.CSS}
  ${Icons.CSS}
  /* Who has proofread it, said once above the exchanges, with a box each to say they have (see renderReview); the reader's own line goes. */
  #exchanges .rr0-interview-status { display: none; }
  .review { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 16px; margin: 0 0 10px; padding: 10px 14px;
    border-radius: 10px; background: var(--warn-bg); font-size: 13px; color: var(--ink-dim); }
  .review[data-done] { background: var(--neutral-bg); }
  .review-boxes { display: flex; flex-wrap: wrap; gap: 14px; }
  .review-boxes label { display: inline-flex; align-items: center; gap: 6px; color: var(--ink); }
  /* Where the words selected, or the passage taken out pressed, are: why it is taken out, and what to do with it. Fixed, as it is placed
     against what it is about (see openRedactPop); in the top layer where popovers are known. */
  .redact-pop { position: fixed; inset: auto; margin: 0; text-align: start; width: min(24em, calc(100vw - 32px)); box-sizing: border-box; padding: 10px 12px;
    border: 1px solid var(--line-strong); border-radius: 10px; background: var(--ground-raised); color: var(--ink); box-shadow: 0 6px 24px rgba(0, 0, 0, .18); }
  .redact-pop[hidden] { display: none; }
  .selection-choice { display: flex; flex-wrap: wrap; gap: 8px; }
  .selection-choice[hidden], .redact-pop.choosing :is(.redact-reason, .redact-note, .redact-actions) { display: none; }
  /* The values of the observation a turn is the source of (see valueLinks), as its links to moments are said. */
  #exchanges .turn .value-refs { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; margin-top: 6px; }
  #exchanges .turn .value-ref { min-height: 0; max-width: calc(100% - 2em); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding: 1px 9px;
    border: 1px solid var(--glow-dim); border-radius: 999px; background: none; color: var(--ink); font: 600 12px/1.6 var(--sans); cursor: pointer; }
  #exchanges .turn .value-ref q { font-weight: 400; color: var(--ink-dim); }
  /* The words the popover is about, still marked once typing the reason has taken the selection away. */
  ::highlight(rr0-said-cited) { background-color: var(--warn-bg, #fde9b0); color: inherit; }
  ::highlight(rr0-redact-pending) { background-color: var(--warn-bg, #fde9b0); color: inherit; text-decoration: underline 2px var(--glow-dim, #c90); }
  .redact-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; margin-top: 8px; }
  .redact-actions button[hidden] { display: none; }
  /* Right, as every "+" of the editors is. */
  .turn-add-row { display: flex; justify-content: flex-end; margin: 10px 0 0; }
  .turn-draft { display: flex; flex-direction: column; gap: 8px; margin: 10px 0 0; padding: 10px 12px; border: 1px dashed var(--line); border-radius: 10px; }
  .turn-draft .draft-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; }
  .turn-draft label { display: inline-flex; align-items: center; gap: 6px; font: 600 13px/1.3 var(--sans); color: var(--ink-dim); }
  .turn-draft textarea { width: 100%; box-sizing: border-box; min-height: 4.5em; font: inherit; }
  .turn-draft .draft-title { margin: 0; font: 700 13px/1.3 var(--sans); }
  .turn-draft .buttons { display: flex; gap: 8px; justify-content: flex-end; }
  .transcribe { margin: 0 0 12px; padding: 10px 12px; border: 1px solid var(--line); border-radius: 10px; }
  .transcribe-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; }
  .transcribe-row label { display: inline-flex; align-items: center; gap: 6px; font: 600 13px/1.3 var(--sans); color: var(--ink-dim); }
  .transcribe-row input[type="password"] { width: 14em; }
  .transcribe .source-credit { font-size: 12px; color: var(--ink-faint); }
  .transcribe-note { margin: .4em 0 0; }
  .transcribe progress { width: 100%; margin-top: 6px; }
  .redact-reason { display: flex; flex-direction: column; align-items: stretch; gap: 4px; text-align: start; font: 600 12px/1.3 var(--sans); color: var(--ink-dim); }
  .redact-reason input { box-sizing: border-box; width: 100%; font-weight: 400; }
  .redact-note { margin: 6px 0 0; font-size: 13px; color: var(--ink-faint); }
  .redact-note:empty { display: none; }
  .redact-note.error { color: var(--error); }
  /* Each turn: its time, which plays from there; what is taken out as a label that says how much, and puts it back while it is known. */
  /* The time and the name at the top of a long turn: a third row takes what the words need beyond them (two rows shared it, and put the
     name half way down a turn of a minute). */
  #exchanges .turn { display: grid; grid-template-columns: 7.5em minmax(0, 1fr); grid-template-rows: auto auto 1fr; column-gap: 14px; padding: 8px 10px; }
  #exchanges .turn > .turn-time { grid-row: 1; grid-column: 1; align-self: start; }
  #exchanges .turn > .who { grid-column: 1; align-self: start; }
  #exchanges .turn > :not(.who, .turn-time) { grid-column: 2; }
  #exchanges .turn > .said, #exchanges .turn > .redacted { grid-row: 1 / span 3; }
  /* What a turn shows, when nothing is said with it, stands where words would: beside its speaker, not under them. */
  #exchanges .turn:not(:has(> .said, > .redacted)) > .shown { grid-row: 1 / span 3; align-self: start; margin-top: 0; }
  #exchanges .turn.goes-on > .who, #exchanges .turn.is-redacted > .who { display: block; visibility: hidden; }
  /* The name is the menu of whose voice it is (see speakerMenu): a turn going on with the same voice shows it on its hover, to be said
     another's. */
  #exchanges .turn.goes-on > .who:has(.who-pick) { visibility: visible; opacity: 0; }
  #exchanges .turn.goes-on:is(:hover, :focus-within) > .who:has(.who-pick) { opacity: 1; }
  /* The whole chip is the button, not its words. */
  #exchanges .turn .who:has(> .who-pick) { padding: 0; }
  #exchanges .turn .who-pick { display: block; box-sizing: border-box; width: 100%; min-height: 0; padding: 1px 9px; border: 0; border-radius: inherit; background: none;
    color: inherit; font: inherit; text-align: start; cursor: pointer; }
  #exchanges .turn .who-pick:is(:hover, :focus-visible) { background: color-mix(in srgb, var(--speaker) 22%, transparent); }
  /* The time is on the turn itself here: the reader's tooltip of it would say it twice. */
  #exchanges .turn[data-time]::after { content: none !important; display: none !important; }
  .turn-time { justify-self: start; min-height: 0; padding: 0; border: 0; background: none; color: var(--sky); font: 600 13px/1.4 var(--mono); cursor: pointer; }
  .turn-time:hover:not(:disabled) { background: none; text-decoration: underline; }
  #exchanges .bar.redacted-label { width: auto; height: auto; padding: 0 8px; border: 1px dashed var(--line-strong); border-radius: 999px; background: none; color: var(--ink-faint);
    font: 600 12px/1.6 var(--sans); vertical-align: baseline; cursor: default; }
  #exchanges .bar.redacted-label { cursor: pointer; }
  #exchanges .bar.redacted-label:hover { border-color: var(--glow-dim); color: var(--ink); }
  .turn-tools { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 4px 12px; margin-top: 6px; }
  .turn-tools button { min-height: 0; padding: 2px 4px; border: 0; background: none; color: var(--ink-faint); font: 600 13px/1.4 var(--sans); }
  .turn-tools button:hover:not(:disabled) { background: none; color: var(--ink); }
  .turn-tools .icon-btn { min-width: 0; }
  #exchanges .turn.current { background: var(--warn-bg); border-radius: 8px; }
  #exchanges .intervention:has(.turn.current) { border-color: var(--glow-dim); }
  #exchanges .turn .refs { align-items: center; }
  #exchanges .turn .ref { display: inline-block; max-width: calc(100% - 2em); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  #exchanges .turn .ref .moment-letter { display: inline-grid; place-items: center; width: 1.4em; height: 1.4em; margin-right: 4px; border-radius: 50%; background: var(--glow-solid); color: var(--glow-on-solid); font: 700 11px/1 var(--sans); }
  #exchanges .turn .ref-unlink { min-height: 0; padding: 0 4px; border: 0; background: none; color: var(--ink-faint); font: 600 13px/1 var(--sans); }
  /* The questionnaire as a form: its sections one under the other, a question above its answer, the answer the width of the form. */
  .form-fields { display: grid; gap: 18px; }
  .form-intro, .form-source, .form-section-intro, .form-hint { margin: 0; color: var(--ink-dim); font: 400 14px/1.45 var(--sans); }
  .form-section { display: grid; gap: var(--form-gap, 14px); margin: 0; padding: 12px 14px 14px; border: 1px solid var(--line); border-radius: 8px; }
  .form-section:not([open]) { display: block; padding-bottom: 12px; }
  .form-section > summary { display: flex; align-items: baseline; gap: 10px; cursor: pointer; font: 600 15px/1.3 var(--sans); color: var(--ink); }
  .form-section-count { margin-left: auto; font: 400 12px/1.3 var(--sans); color: var(--ink-faint); font-variant-numeric: tabular-nums; white-space: nowrap; }
  /* Between the questions, a line. */
  .form-section { --form-gap: 14px; }
  .form-field + .form-field { border-top: 1px solid var(--line); padding-top: var(--form-gap); }
  .form-field { display: grid; gap: 6px; }
  .form-field > label { font: 600 14px/1.35 var(--sans); color: var(--ink); }
  .form-field .required { color: var(--ink-faint); }
  .form-field textarea { box-sizing: border-box; width: 100%; min-height: 4.5em; resize: vertical; }
  .form-field input:not([type="radio"]) { box-sizing: border-box; width: 100%; max-width: 32rem; }
  .form-choices { display: flex; flex-wrap: wrap; gap: 6px 16px; font: 400 14px/1.3 var(--sans); }
  .form-choices label { display: inline-flex; align-items: center; gap: 4px; }
  .form-choices .form-choice-other input[type="text"] { width: 14rem; }
  /* A number, or a direction: its list of points, then its figure, its unit after it. */
  .form-measure-precise:not([hidden]) { display: inline-flex; align-items: center; gap: 8px; font: 400 14px/1.3 var(--sans); }
  .form-field .form-measure-precise input[type="number"] { width: 6rem; }
  /* How a date or a time is said reads as part of its question, as in the case's date: a link, not a button. */
  .form-when-mode { min-height: 0; padding: 0; border: 0; background: none; color: inherit; font: 400 13px/1.3 var(--sans); text-decoration: underline; text-decoration-style: dotted;
    text-underline-offset: .15em; cursor: pointer; }
  .form-when-mode:hover:not(:disabled) { background: none; text-decoration-style: solid; }
  .form-when-mode:disabled { text-decoration: none; cursor: default; }
  /* The questionnaire's pictures are drawn on white: on a dark page they keep the paper they were drawn for. */
  .form-figure { margin: 0; justify-self: start; max-width: min(100%, 16rem); }
  .form-figure img { display: block; max-width: 100%; height: auto; padding: 6px; border-radius: 6px; background: #fff; }
  #exchanges .sealed-open { grid-column: 2 / -1; display: grid; gap: 4px; justify-items: start; margin-top: 4px; }
  #exchanges .sealed-open .opened { margin: 0; padding: 4px 8px; border-left: 3px solid var(--glow-dim); background: var(--neutral-bg); }
  #exchanges .sealed-open .opened-note { margin: 0; color: var(--ink-faint); font: 400 12px/1.35 var(--sans); }
  #exchanges .sealed-open .opened-note:empty { display: none; }
  .form-confidential { margin: 0; padding-left: 22px; color: var(--ink-dim); font: 400 13px/1.4 var(--sans);
    background: no-repeat left 2px / 15px url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%23888' stroke-width='1.6'%3E%3Crect x='3' y='7' width='10' height='7' rx='1.5'/%3E%3Cpath d='M5.5 7V5a2.5 2.5 0 0 1 5 0v2'/%3E%3C/svg%3E"); }
  .form-confidential.nowhere { color: var(--warn, #b26b00); }
  .form-figure figcaption { margin-top: 4px; color: var(--ink-dim); font: 400 12px/1.35 var(--sans); }
  /* The files a witness gives (a map, a sketch, a photo drawn over), a picture shown as one, each taken out by its ×; the picker under them. */
  .form-file-list { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 8px; }
  .form-file-list li { display: flex; align-items: flex-start; gap: 4px; max-width: 12rem; }
  .form-file-list a { display: flex; flex-direction: column; gap: 4px; overflow-wrap: anywhere; font: 400 12px/1.35 var(--sans); }
  .form-file-list img { display: block; max-width: 100%; max-height: 8rem; object-fit: contain; border-radius: 4px; background: #fff; }
  .form-file-remove { font: inherit; line-height: 1; padding: 2px 6px; cursor: pointer; }
  .form-file-add { display: flex; flex-wrap: wrap; align-items: center; gap: .3em; }
  .form-file-add .input-file-mode { white-space: nowrap; }
  .form-feed { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 16px; color: var(--ink-dim); font: 400 13px/1.4 var(--sans); }
  .turn-edit { display: flex; flex-direction: column; gap: 6px; }
  .turn-edit textarea { box-sizing: border-box; width: 100%; min-height: 6em; }
  .turn-edit .hint { font-size: 12px; color: var(--ink-faint); }
  .turn-edit .buttons { display: flex; gap: 8px; }
</style>
<div class="interview-app">
<!-- The player: what plays the interview's recordings, with who speaks along it (see InterviewPlayer). -->
<div id="player"></div>
<div id="tabs" class="group-tabs">
  <button class="group-tab" type="button" aria-controls="group-summary" aria-expanded="true">${Icons.SUMMARY}<span id="label-summary-group"></span></button>
  <button id="form-tab" class="group-tab" type="button" aria-controls="group-form" aria-expanded="false" hidden>${Icons.SUMMARY}<span id="label-form-group"></span></button>
  <button class="group-tab" type="button" aria-controls="group-exchanges" aria-expanded="false">${Icons.INTERVIEW}<span id="label-exchanges-group"></span></button>
  <button class="group-tab" type="button" aria-controls="group-transcript" aria-expanded="false">${Icons.FILES}<span id="label-file-group"></span></button>
</div>
<section class="group-panel" id="group-summary" aria-labelledby="label-summary-group">
  <!-- No title here: the case shows it over the interview, and it is written there, where it is shown (see CaseEditorElement, InlineTitle). -->
  <div class="row">
    <fieldset id="witness" class="witnesses"><legend id="label-witness"></legend></fieldset>
    <label><span id="label-medium"></span> <select id="medium"></select></label>
    <label><span id="label-time"></span> <input id="time" type="text" size="16" placeholder="2026-10-13 21:27"/></label>
    <label><span id="label-by"></span> <input id="by" type="text" autocomplete="off" spellcheck="false"/></label>
  </div>
  <div class="row">
    <!-- Who speaks in the transcript, with what reading it aloud is to know of each (see InterviewVoice). -->
    <fieldset id="speakers" class="witnesses speakers" hidden><legend id="label-speakers"></legend></fieldset>
  </div>
  <div class="row">
    <label class="wide"><span id="label-summary"></span> <textarea id="summary"></textarea></label>
  </div>
</section>
<section class="group-panel" id="group-form" aria-labelledby="label-form-group" hidden>
  <p id="form-note" class="file-note" role="status" hidden></p>
  <div id="form-fields" class="form-fields"></div>
  <div class="form-feed"><button id="form-feed" type="button" class="pill-btn primary"></button> <span id="form-feed-hint"></span></div>
  <div class="form-feed"><button id="form-send" type="button" class="pill-btn"></button> <span id="form-send-hint"></span></div>
  <p id="form-sent" class="file-note" role="status" hidden></p>
  <p id="form-fed" class="file-note" role="status" hidden></p>
</section>
<section class="group-panel" id="group-exchanges" aria-labelledby="label-exchanges-group" hidden>
  <!-- Transcribing the recording (see TranscriptionProvider): what with, what it sends or downloads, how far it has got. -->
  <div id="transcribe" class="transcribe">
    <div class="transcribe-row">
      <span><button id="transcribe-start" type="button" class="pill-btn primary"></button> <span id="transcribe-hint"></span></span>
      <label><span id="label-transcribe-with"></span> <select id="transcribe-source"></select></label>
      <a id="transcribe-credit" class="source-credit" target="_blank" rel="noopener noreferrer"></a>
      <label id="transcribe-key-row" hidden><span id="label-transcribe-key"></span> <input id="transcribe-key" type="password" autocomplete="off" spellcheck="false"/> <a id="transcribe-key-get" class="source-credit" target="_blank" rel="noopener noreferrer"></a></label>
      <button id="transcribe-stop" type="button" class="pill-btn" hidden></button>
    </div>
    <p id="transcribe-note" class="transcribe-note" role="status"></p>
    <progress id="transcribe-progress" hidden></progress>
  </div>
  <div id="review" class="review" hidden></div>
  <div id="redact-pop" class="redact-pop" role="dialog" hidden>
    <!-- What to do with the words selected, where they may also be linked (see linksValues): link them to a value, or take them out. -->
    <div id="selection-choice" class="selection-choice" hidden>
      <button id="selection-link" type="button" class="pill-btn primary"></button>
      <button id="selection-take-out" type="button" class="pill-btn"></button>
    </div>
    <label class="redact-reason"><span id="label-redact-reason"></span><input id="redact-reason" type="text" list="redact-reasons" autocomplete="off"/></label>
    <datalist id="redact-reasons"></datalist>
    <p id="redact-note" class="redact-note" role="status"></p>
    <div class="redact-actions">
      <button id="redact-restore" type="button" class="pill-btn"></button>
      <button id="redact-take" type="button" class="pill-btn primary"></button>
    </div>
  </div>
  <rr0-interview id="exchanges"></rr0-interview>
  <!-- A turn added: what kind first (speech, a reconstruction shown, a picture or a video shown), then its fields, here, where it will stand. -->
  <div class="turn-add-row"><button id="turn-add" type="button" class="pill-btn"></button></div>
  <form id="turn-draft" class="turn-draft" hidden></form>
</section>
<section class="group-panel" id="group-transcript" aria-labelledby="label-file-group" hidden>
  <div class="row">
    <label class="fill"><span id="label-url"></span> <input id="url" type="text" autocomplete="off" spellcheck="false" placeholder="interview-….json"/></label>
  </div>
  <div class="row toolbar">
    <span class="input-file-row"><span id="label-import-file"></span> <rr0-input-file id="import" name="import" accept="application/json,.json,.txt,.md,.vtt,.srt,.csv,.tsv,text/*" placeholder="https://…/interview.json"></rr0-input-file></span>
    <button id="save" type="button"></button>
  </div>
  <p id="file-note" class="file-note" hidden role="status"></p>
  <div id="file-editor" class="file-editor"></div>
</section>
</div>
`

/**
 * An interview of a case, as an event of type `interview` (see CaseFile.INTERVIEW_EVENT): who held it, with which witness, when, and what
 * it established. The counterpart, in a case, of what `<rr0-sighting-editor>` is for an observer's account: where the case editor shows an
 * account it puts that editor, where it shows an interview it puts this element.
 *
 * Two groups, as the recording's editor has its own. The SUMMARY holds the event's fields, which the element edits in place (`event`) and says
 * so with an `interviewchange` event; it keeps no copy. The FILE holds the interview's transcript, the file at the event's `url` (see
 * InterviewJson) with that address, as text to edit, to load from a file or an address, and to save; it is completed from the transcript's own schema
 * (interviewSchema.json). The transcript is the host's to keep: `transcriptText` gives it what the author has already edited, and
 * `documentUrl` is what the `url` is relative to, which is how the file is fetched the first time.
 *
 * `witnesses` are the case's observers, one of which the interview is `interviewOf`. With the `readonly` attribute it only shows.
 *
 * Titles and summaries are text that may be said in several languages (see SaidText): what is typed is written in the reader's language and
 * the other languages stay as they were.
 */
export class InterviewEditorElement extends HTMLElement {
  private readonly shadow = this.attachShadow({ mode: "open" })

  /** Where a transcript comes in: a file of the author's, or an address (see InputFileElement). */
  private get importInput(): InputFileElement {
    return this.shadow.getElementById("import") as InputFileElement
  }
  /** Its words, in the page's language (see loadLocale): nothing is drawn before, in no language. */
  private messages!: InterviewMessages
  private said = new SaidTexts(["en"])
  private language: UfoLanguage = "en"
  private localeToken = 0
  private current?: InterviewEvent
  private options: InterviewWitness[] = []
  private shownOptions: InterviewReconstruction[] = []
  private group: InterviewGroup = "summary"
  /** What the transcript's address is relative to: the case's. */
  private base?: string
  /** The transcript as edited or loaded since the interview was shown; undefined until it is, when it is fetched from the event's `url`. */
  private text?: string
  private fileEditor?: SightingFileEditor
  private fileEditorLoading?: Promise<SightingFileEditor>
  /** The interview the file editor shows the transcript of. */
  private shownFor?: InterviewEvent
  /** The player over the tabs (see InterviewPlayer). */
  /** Settles once the editor has its words and is drawn: nothing of it shows before, in no language. */
  ready: Promise<void> = Promise.resolve()
  /** Made with the editor's first words (see loadLocale). */
  private player?: InterviewPlayer
  /** The transcript as last drawn: what the exchanges' tools act on. */
  private drawn?: InterviewJson
  /**
   * What was taken out in this session, to put it back while the page stays: by `segment:nth` for a stretch (the nth taken out of that
   * segment), `segment:all` for a whole turn. Never written anywhere: the file published keeps no trace of it.
   */
  /**
   * Whether a turn of the witness offers to be linked to a value of their observation (see INTERVIEW_LINK_VALUE_EVENT): set by a host that
   * links it. An attribute, `links-values`: the case editor says it before this element is loaded, which a field would have lost.
   */
  private shownValueLinks: InterviewValueLink[] = []

  /** The values of the observations each turn is the source of, said under it (see InterviewValueLink): given by the host, which knows them. */
  set valueLinks(links: InterviewValueLink[]) {
    this.shownValueLinks = links
    if (this.drawn) this.drawExchanges(this.drawn)
  }

  get valueLinks(): InterviewValueLink[] {
    return this.shownValueLinks
  }

  get linksValues(): boolean {
    return this.hasAttribute("links-values")
  }

  set linksValues(links: boolean) {
    this.toggleAttribute("links-values", links)
  }
  private readonly takenOut = new Map<string, string>()
  /** What the popover is about: words selected in a passage, as offsets in it, or a passage taken out (its whole when "all"). */
  private redactTarget?: { kind: "selection", index: number, from: number, to: number, quote?: string } | { kind: "bar", index: number, nth: number | "all", restorable?: string }
  /** The exchanges being drawn again after the last edit. */
  private exchangesShown: Promise<void> = Promise.resolve()
  /** The reason last given to take words out, given again to what is taken out next. */
  private lastReason?: string
  /** What transcribes the recording, chosen among TRANSCRIPTION_SOURCES: kept for the page, as a key is. */
  private static transcriptionSourceId = TRANSCRIPTION_SOURCES[0].id
  /** The transcription under way, to stop it; undefined when none is. */
  private transcribing?: AbortController

  constructor() {
    super()
    this.shadow.innerHTML = TEMPLATE
    // Made now, since its controls are looked up below and an element of a shadow root is not upgraded before the root is in a page.
    customElements.upgrade(this.shadow)
    this.importInput.build()
    for (const id of ["time", "by", "url", "summary", "witness", "medium"]) {
      this.shadow.getElementById(id)!.addEventListener(id === "witness" || id === "medium" ? "change" : "input", () => this.write(id))
    }
    for (const tab of this.shadow.querySelectorAll<HTMLButtonElement>("#tabs .group-tab")) {
      tab.addEventListener("click", () => this.openGroup(InterviewEditorElement.GROUPS[tab.getAttribute("aria-controls")!] ?? "summary"))
    }
    // Its pictograms alone where its names do not fit, rather than on two lines.
    CompactTabs.watch(this.shadow.getElementById("tabs")!)
    // A new address for the transcript, once typed: the file there is what is shown, unless the author has already worked on the text.
    this.shadow.getElementById("url")!.addEventListener("change", () => {
      this.shownFor = undefined
      if (this.text === undefined && this.group === "file") void this.showTranscript()
    })
    this.importInput.addEventListener("filepick", event => {
      const pick = (event as CustomEvent<InputFilePick>).detail
      if (pick.file) void this.importFromFile(pick.file)
      else void this.importFromUrl(pick.url)
    })
    this.shadow.getElementById("save")!.addEventListener("click", () => this.save())
    this.shadow.getElementById("form-feed")!.addEventListener("click", () => this.feedObservation())
    this.shadow.getElementById("form-send")!.addEventListener("click", () => this.sendQuestionnaire())
    this.shadow.getElementById("transcribe-start")!.addEventListener("click", () => void this.transcribe())
    this.shadow.getElementById("transcribe-stop")!.addEventListener("click", () => this.transcribing?.abort())
    this.turnAddMenu = new AddMenu(this.shadow.getElementById("turn-add") as HTMLButtonElement, "turn-add-menu", kind => this.draftTurn(kind as TurnKind),
      kind => `turn-add-${kind}`)
    this.shadow.getElementById("transcribe-source")!.addEventListener("change", event => {
      InterviewEditorElement.transcriptionSourceId = (event.target as HTMLSelectElement).value
      this.transcribeOutcome = undefined
      this.renderTranscribe()
    })
    // Taken at each letter, kept in memory only (see SourceCredentials): Transcribe can be pressed as soon as there is a key.
    this.shadow.getElementById("transcribe-key")!.addEventListener("input", event => {
      SourceCredentials.set(InterviewEditorElement.transcriptionSourceId, (event.target as HTMLInputElement).value)
      this.renderTranscribeStart()
    })
    // Words selected in the exchanges: why they are to be taken out is asked where they are. A passage taken out, pressed: why it was,
    // to say otherwise, and a way to put it back while its text is known.
    const exchanges = this.shadow.getElementById("exchanges")!
    exchanges.addEventListener("pointerup", () => setTimeout(() => this.selectionMade(), 0))
    exchanges.addEventListener("keyup", event => { if (event.shiftKey) this.selectionMade() })
    exchanges.addEventListener("click", event => {
      const bar = (event.target as HTMLElement).closest<HTMLElement>(".bar.redacted-label")
      if (bar) this.openBar(bar)
    })
    exchanges.addEventListener("keydown", event => {
      const bar = (event.target as HTMLElement).closest<HTMLElement>(".bar.redacted-label")
      if (bar && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault()
        this.openBar(bar)
      }
    })
    this.shadow.getElementById("redact-take")!.addEventListener("click", () => void this.redactSelection())
    // Words selected in a witness's turn: linked to the value they state, pointed at in the observation by the host, or taken out, why asked.
    this.shadow.getElementById("selection-link")!.addEventListener("click", () => this.linkSelection())
    this.shadow.getElementById("selection-take-out")!.addEventListener("click", () => {
      this.shadow.getElementById("redact-pop")!.classList.remove("choosing")
      this.shadow.getElementById("selection-choice")!.hidden = true
      this.field("redact-reason").focus({ preventScroll: true })
    })
    this.shadow.getElementById("redact-restore")!.addEventListener("click", () => {
      const target = this.redactTarget
      this.closeRedactPop()
      if (target?.kind === "bar" && target.restorable) void this.restore(target.restorable)
    })
    const reason = this.field("redact-reason")
    reason.addEventListener("change", () => { if (this.redactTarget?.kind === "bar") void this.changeReason() })
    reason.addEventListener("keydown", event => {
      if (event.key === "Escape") this.closeRedactPop()
      if (event.key !== "Enter") return
      event.preventDefault()
      if (this.redactTarget?.kind === "selection") void this.redactSelection()
      else void this.changeReason().then(() => this.closeRedactPop())
    })
  }

  private static readonly GROUPS: Record<string, InterviewGroup> = { "group-summary": "summary", "group-form": "form", "group-exchanges": "exchanges", "group-transcript": "file" }

  static get observedAttributes(): string[] {
    return ["readonly"]
  }

  attributeChangedCallback(): void {
    this.applyReadonly()
  }

  connectedCallback(): void {
    this.ready = this.loadLocale()
    document.addEventListener("pointerdown", this.pressedElsewhere, true)
  }

  /** A press out of the popover closes it: what it was about is no longer what the author is at. */
  private readonly pressedElsewhere = (event: Event): void => {
    const pop = this.shadow.getElementById("redact-pop")
    if (pop && !pop.hidden && !event.composedPath().includes(pop)) this.closeRedactPop()
  }

  disconnectedCallback(): void {
    document.removeEventListener("pointerdown", this.pressedElsewhere, true)
    // Moving the editor in the page disconnects it and connects it again within the same task: only an editor still out of the page after
    // that has gone, and its text editor must stop (its linter keeps a timer that dispatches on the view, which fails once the window it
    // measured against is closed). See SightingEditorElement's.
    queueMicrotask(() => { if (!this.isConnected) this.releaseFileEditor() })
  }

  /** Frees the File group's text editor of an editor that left the page, keeping its text; it is made again when it is needed. */
  private releaseFileEditor(): void {
    if (!this.fileEditor) return
    this.text = this.fileEditor.text
    this.fileEditor.destroy()
    this.fileEditor = undefined
    this.fileEditorLoading = undefined
    this.shownFor = undefined
  }

  /** The event of the case shown, edited in place. */
  get event(): InterviewEvent | undefined {
    return this.current
  }

  set event(event: InterviewEvent | undefined) {
    const other = event !== this.current
    if (other) this.shownFor = undefined
    this.current = event
    this.render()
    // A questionnaire opens on its form: what a witness filling it in is there for.
    if (other && this.heldThroughQuestionnaire) this.openGroup("form")
    else if (this.group === "form") this.formShown = this.showForm()
    this.takenOut.clear()
    if (this.group === "file") void this.showTranscript()
    // Loaded whichever group is open, for the player over them — once the host has said, in the same breath, what it kept of it.
    queueMicrotask(() => { if (this.current === event) void this.showExchanges() })
  }

  /** The observers an interview may be held with. */
  set witnesses(witnesses: InterviewWitness[]) {
    this.options = witnesses
    this.render()
  }

  /** The reconstructions of the case an interview may show the witness: its sightings and readings, each frozen or not. */
  set reconstructions(reconstructions: InterviewReconstruction[]) {
    this.shownOptions = reconstructions
    this.render()
    // The exchanges name what a turn shows by what the case calls it.
    const reader = this.shadow.getElementById("exchanges") as InterviewElement | null
    if (reader) reader.shownName = id => this.shownOptions.find(option => option.id === id)?.label
  }

  /** Makes a replay of a reconstruction of the case, for a turn that shows it to play it along with the interview (see InterviewElement.playAlong). */
  set shownPlayer(make: ((id: string) => ShownReplay | undefined) | undefined) {
    (this.shadow.getElementById("exchanges") as InterviewElement).shownPlayer = make
  }

  private turnAddMenu?: AddMenu

  /** The kinds of turn the "+" adds: a reconstruction shown only when one is frozen, the feedback having to stay about what the witness saw. */
  private renderTurnKinds(): void {
    const m = this.messages
    if (!m || !this.turnAddMenu) return
    const frozen = this.shownOptions.some(option => option.sealed)
    this.turnAddMenu.setKinds([
      { value: "say", label: m.turnSay },
      { value: "show-event", label: m.turnShowEvent, ...(frozen ? {} : { disabledReason: m.showsNone }) },
      { value: "show-file", label: m.turnShowFile }
    ])
  }

  /** Closes the turn being added, without adding it. */
  private closeDraft(): void {
    const form = this.shadow.getElementById("turn-draft") as HTMLFormElement | null
    if (!form) return
    form.hidden = true
    form.replaceChildren()
  }

  /**
   * Opens, under the exchanges, the fields of a turn of the kind picked: who, when in the interview (after the last turn unless typed), and what
   * the kind asks (what is said; the reconstruction shown and its part; the picture or video shown, from the disk or an address, and its part).
   */
  private draftTurn(kind: TurnKind): void {
    const m = this.messages
    const json = this.drawn
    const form = this.shadow.getElementById("turn-draft") as HTMLFormElement
    const field = (label: string, control: HTMLElement): HTMLLabelElement => {
      const wrap = document.createElement("label")
      wrap.append(label, control)
      return wrap
    }
    const timeInput = (name: string, placeholder: string): HTMLInputElement => Object.assign(document.createElement("input"),
      { type: "text", name, size: 7, placeholder, autocomplete: "off" })
    const row = (...children: HTMLElement[]): HTMLDivElement => {
      const div = document.createElement("div")
      div.className = "draft-row"
      div.append(...children)
      return div
    }
    const title = document.createElement("p")
    title.className = "draft-title"
    title.textContent = kind === "say" ? m.turnSay : kind === "show-event" ? m.turnShowEvent : m.turnShowFile
    // Who: the speakers of the transcript; one who shows is the interviewer, one who speaks the other party than the last to speak.
    const who = document.createElement("select")
    who.name = "speaker"
    const speakers = Object.keys(json?.speakers ?? { interviewer: {}, witness: {} })
    who.replaceChildren(...speakers.map(id => new Option(json ? this.speakerLabel(json, id) : (m.roles as Record<string, string>)[id] ?? id, id)))
    const last = json?.segments.at(-1)?.speaker
    const role = (id: string): string | undefined => json?.speakers?.[id]?.role
    who.value = kind === "say" ? speakers.find(id => id !== last && role(id) !== undefined && role(id) !== role(last ?? "")) ?? speakers[0]
      : speakers.find(id => role(id) === "interviewer") ?? speakers[0]
    const at = timeInput("at", "0:00")
    // Where the last turn ends, as the time typed already: corrected rather than typed whole.
    at.value = InterviewFile.clock(InterviewEditorElement.nextTime(json))
    const rows: HTMLElement[] = [row(field(m.turnWho, who), field(m.turnAt, at))]
    if (kind === "say") {
      const text = document.createElement("textarea")
      text.name = "text"
      text.setAttribute("aria-label", m.turnText)
      text.placeholder = m.turnText
      rows.push(text)
    } else {
      const what: HTMLElement[] = []
      if (kind === "show-event") {
        const select = document.createElement("select")
        select.name = "event"
        select.replaceChildren(...this.shownOptions.map(option => {
          const choice = new Option(option.sealed ? option.label : `${option.label} (${m.showsToFreeze})`, option.id)
          choice.disabled = !option.sealed
          if (!option.sealed) choice.title = m.showsUnsealed
          return choice
        }))
        select.value = this.shownOptions.find(option => option.sealed)?.id ?? ""
        what.push(field(m.showsWhat, select))
      } else {
        const file = Object.assign(document.createElement("input"), { type: "file", name: "file", accept: "image/*,video/*" })
        const address = Object.assign(document.createElement("input"), { type: "url", name: "src", placeholder: "https://…", autocomplete: "off" })
        what.push(field(m.showsWhat, file), field(m.turnOrAddress, address))
      }
      rows.push(row(...what), row(field(m.showFrom, timeInput("from", "0:00")), field(m.showTo, timeInput("to", "0:30"))))
    }
    const add = Object.assign(document.createElement("button"), { type: "submit", className: "pill-btn primary", textContent: m.showAdd })
    const cancel = Object.assign(document.createElement("button"), { type: "button", className: "pill-btn", textContent: m.turnCancel })
    cancel.addEventListener("click", () => this.closeDraft())
    const buttons = document.createElement("div")
    buttons.className = "buttons"
    buttons.append(cancel, add)
    form.replaceChildren(title, ...rows, buttons)
    form.dataset.kind = kind
    form.onsubmit = event => {
      event.preventDefault()
      void this.addDrafted(form, kind)
    }
    form.hidden = false
    form.scrollIntoView?.({ block: "nearest" })
    ;(form.querySelector<HTMLElement>("textarea, select[name=event], input[type=file]"))?.focus()
  }

  /**
   * Adds the turn the draft describes, in its place among the turns: after those that start before it or then. A time that says no duration is
   * refused, said so in its field; so is a turn that says or shows nothing.
   */
  private async addDrafted(form: HTMLFormElement, kind: TurnKind): Promise<void> {
    const m = this.messages
    const input = (name: string): HTMLInputElement | undefined => form.querySelector<HTMLInputElement>(`[name="${name}"]`) ?? undefined
    const times = ["at", "from", "to"].map(name => input(name))
    const [at, from, to] = times.map(time => time ? InterviewFile.secondsOf(time.value) : undefined)
    times.forEach((time, n) => time?.setCustomValidity(Number.isNaN([at, from, to][n]) ? m.showTimeInvalid : ""))
    const text = form.querySelector<HTMLTextAreaElement>("textarea")
    text?.setCustomValidity(kind === "say" && text.value.trim() === "" ? m.turnEmpty : "")
    const event = kind === "show-event" ? form.querySelector<HTMLSelectElement>("select[name=event]")?.value ?? "" : ""
    const picked = input("file")?.files?.[0]
    const address = input("src")?.value.trim() ?? ""
    input("file")?.setCustomValidity(kind === "show-file" && !picked && address === "" ? m.turnEmpty : "")
    const wrong = [...times, text ?? undefined, input("file")].find(control => control && !control.validity.valid)
    if (wrong) {
      wrong.reportValidity()
      return
    }
    if (kind === "show-event" && event === "") return
    const speaker = form.querySelector<HTMLSelectElement>("select[name=speaker]")!.value
    const current = this.current
    const interviewUrl = current ? this.transcriptUrl(current) ?? new URL(`${current.id ?? "interview"}.json`, this.base ?? location.href).href : location.href
    const file = picked ? InterviewAttachments.add(picked, interviewUrl) : undefined
    const part = { ...(from !== undefined ? { from } : {}), ...(to !== undefined ? { to } : {}) }
    // How long what is shown lasts: its part, when both its ends are said; else to its end, when its length is known (a reconstruction's, a
    // video's once read). Speech lasts what nobody said here.
    const length = kind === "show-event" ? this.shownOptions.find(option => option.id === event)?.duration
      : kind === "show-file" && to === undefined && (file?.type?.startsWith("video/") || /\.(mp4|webm|mov|m4v|ogv)(\?|#|$)/i.test(file?.src ?? address))
        ? await InterviewEditorElement.mediaSeconds(file ? InterviewAttachments.shown(file, interviewUrl) : address) : undefined
    const lasts = kind === "say" ? 0 : from !== undefined && to !== undefined && to > from ? to - from
      : length !== undefined && length > (from ?? 0) ? Math.min(to ?? length, length) - (from ?? 0) : 0
    await this.editTranscript(json => {
      if (!json.speakers) json.speakers = {}
      json.speakers[speaker] ??= { role: speaker }
      const start = at ?? InterviewEditorElement.nextTime(json)
      const end = start + Math.max(0, lasts)
      const segment: InterviewSegment = { speaker, start, end }
      if (kind === "say") segment.text = text!.value.trim()
      else if (kind === "show-event") segment.shows = { event, ...part }
      else segment.shows = { src: file?.src ?? address, ...(file?.type ? { type: file.type } : {}), ...part }
      const after = json.segments.findIndex(other => (other.start ?? 0) > start)
      if (after < 0) json.segments.push(segment)
      else json.segments.splice(after, 0, segment)
    })
    this.closeDraft()
  }

  /**
   * Where a turn added goes unless another time is typed, in seconds: where the last turn ends, its length included when it is known, and a
   * second after it starts at least, so that what is added comes after it even when nobody said how long it lasted.
   */
  private static nextTime(json: InterviewJson | undefined): number {
    const segments = json?.segments ?? []
    if (segments.length === 0) return 0
    const ends = Math.max(...segments.map(segment => segment.end ?? segment.start ?? 0))
    const starts = Math.max(...segments.map(segment => segment.start ?? 0))
    return Math.max(ends, starts + 1)
  }

  /** How long a video at `url` lasts, in seconds, once its first bytes are read; nothing for a picture, or what cannot be read soon. */
  private static mediaSeconds(url: string): Promise<number | undefined> {
    if (url === "" || typeof document === "undefined") return Promise.resolve(undefined)
    return new Promise(resolve => {
      const video = document.createElement("video")
      const done = (seconds?: number) => {
        window.clearTimeout(timer)
        video.removeAttribute("src")
        resolve(seconds !== undefined && Number.isFinite(seconds) && seconds > 0 ? seconds : undefined)
      }
      const timer = window.setTimeout(() => done(), 3000)
      video.preload = "metadata"
      video.addEventListener("loadedmetadata", () => done(video.duration), { once: true })
      video.addEventListener("error", () => done(), { once: true })
      video.src = url
    })
  }

  /** What the transcript's `url` is relative to: the address of the case. */
  set documentUrl(url: string | undefined) {
    this.base = url
  }

  /** The transcript as the host has it, once the author has edited or loaded it; undefined when it has not been, and the file is fetched. */
  get transcriptText(): string | undefined {
    return this.text
  }

  set transcriptText(text: string | undefined) {
    this.text = text
    this.shownFor = undefined
  }

  private field(id: string): HTMLInputElement {
    return this.shadow.getElementById(id) as HTMLInputElement
  }

  private async loadLocale(): Promise<void> {
    const token = ++this.localeToken
    const preferences = HostLocale.preferencesFor(this)
    const language = selectLocale(preferences, UFO_SUPPORTED_LANGUAGES) as UfoLanguage
    const messages = await INTERVIEW_MESSAGES.load(language)
    if (token !== this.localeToken) return
    this.language = language
    this.said = new SaidTexts(preferences)
    this.messages = messages
    // Made with its first words: a player is never shown without them.
    if (!this.player) {
      this.player = new InterviewPlayer(this.shadow.getElementById("player")!, {
        timeChanged: (t, playing) => {
          this.markCurrentTurn(t)
          ;(this.shadow.getElementById("exchanges") as InterviewElement).playAlong(t, playing)
        },
        recordingsChanged: recordings => void this.editTranscript(json => {
          if (recordings.length === 0) delete json.recordings
          else json.recordings = recordings
        })
      }, messages)
      this.render()
    }
    this.render()
  }

  private applyReadonly(): void {
    const readonly = this.hasAttribute("readonly")
    for (const id of ["time", "by", "url", "summary"]) this.field(id).readOnly = readonly
    for (const box of this.shadow.querySelectorAll<HTMLInputElement>("#witness input")) box.disabled = readonly
    for (const select of this.shadow.querySelectorAll<HTMLSelectElement>("#speakers select")) select.disabled = readonly
    this.shadow.getElementById("turn-add")!.parentElement!.hidden = readonly
    if (readonly) this.closeDraft()
    this.field("medium").disabled = readonly
    this.importInput.disabled = readonly
    this.renderTranscribe()
  }

  /** What `by` says as one line: the ids of the people, the names of the organizations, separated by commas. */
  static byText(by: AgentRef[] | undefined): string {
    return (by ?? []).map(agent => "people" in agent ? agent.people : "org" in agent ? agent.org : (agent as { title?: string }).title ?? "")
      .filter(name => name !== "").join(", ")
  }

  private render(): void {
    const m = this.messages
    if (!m) return
    const text = (id: string, value: string): void => { this.shadow.getElementById(id)!.textContent = value }
    text("label-summary-group", m.summaryTab)
    text("label-file-group", m.fileTab)
    text("label-exchanges-group", m.exchangesTab)
    text("label-form-group", m.questionnaireTab)
    text("form-feed", m.feed)
    HintElement.say(this.shadow.getElementById("form-feed-hint")!, "", m.feedHint)
    // The form is a group of an interview held through a questionnaire only.
    const formTab = this.shadow.getElementById("form-tab")!
    formTab.hidden = !this.heldThroughQuestionnaire
    if (!this.heldThroughQuestionnaire && this.group === "form") this.openGroup("summary")
    text("label-witness", m.witness)
    const add = this.shadow.getElementById("turn-add")!
    add.innerHTML = Icons.PLUS
    add.append(` ${m.turnAdd}`)
    this.renderTurnKinds()
    text("label-medium", m.medium)
    text("label-time", m.time)
    text("label-by", m.by)
    text("label-summary", m.summary)
    text("label-url", m.transcript)
    HintElement.say(this.shadow.getElementById("label-import-file")!, m.importFile, m.importFileHint)
    text("redact-take", m.redactSelection)
    text("redact-restore", m.redactRestore)
    text("label-redact-reason", m.redactReasonLabel)
    text("selection-link", m.linkValue)
    text("selection-take-out", m.takeOutChoice)
    const reason = this.field("redact-reason")
    reason.placeholder = m.redactReason
    reason.title = m.redactReasonHint
    text("transcribe-start", m.transcribe)
    this.shadow.getElementById("transcribe-hint")!.replaceChildren(HintElement.of(m.transcribeHint))
    text("label-transcribe-with", m.transcribeWith)
    text("label-transcribe-key", m.transcribeKey)
    text("transcribe-key-get", m.transcribeKeyGet)
    text("transcribe-stop", m.transcribeStop)
    this.field("transcribe-key").title = m.transcribeKeyHint
    this.renderTranscribe()
    this.player?.setMessages(m)
    this.importInput.messages = m
    text("save", m.saveButton)
    this.field("url").title = m.transcriptHint
    this.field("by").title = m.byHint
    const event = this.current
    const active = this.shadow.activeElement
    const set = (id: string, value: string): void => { if (this.field(id) !== active) this.field(id).value = value }
    set("time", event?.time ?? "")
    set("by", InterviewEditorElement.byText(event?.by))
    set("url", event?.url ?? "")
    set("summary", this.said.read(event?.summary) ?? "")
    // The witnesses: one box per observer of the case, those the interview was held with checked. An interview has at least one, and may have
    // several. A witness the case does not list is kept as it is rather than silently dropped.
    const named = [event?.interviewOf].flat().filter((id): id is string => typeof id === "string")
    const boxes = this.shadow.getElementById("witness")!
    const options = [...this.options, ...named.filter(id => !this.options.some(witness => witness.id === id)).map(id => ({ id, label: id }))]
    boxes.replaceChildren(boxes.querySelector("legend")!, ...options.map(witness => {
      const label = document.createElement("label")
      const box = document.createElement("input")
      box.type = "checkbox"
      box.value = witness.id
      box.checked = named.includes(witness.id)
      label.append(box, witness.label)
      return label
    }))
    // What it was held through: one of the media, and not nothing once one is said. An event that says none shows a placeholder, as for the witness.
    const way = this.shadow.getElementById("medium") as HTMLSelectElement
    way.replaceChildren(...InterviewMedia.ALL.map(medium => new Option(InterviewMedia.label(medium, this.language), medium)))
    if (event?.medium !== undefined && !InterviewMedia.ALL.includes(event.medium)) way.append(new Option(String(event.medium), String(event.medium)))
    if (event?.medium === undefined) {
      const none = new Option(m.witnessNone, "")
      none.disabled = true
      none.hidden = true
      way.prepend(none)
    }
    way.value = event?.medium ?? ""
    this.applyReadonly()
  }

  /** The interview's title, in the language of the page: written by whoever shows it (see CaseEditorElement), not in a field here. */
  get interviewTitle(): string {
    return this.said.read(this.current?.title as SaidText | undefined) ?? ""
  }

  /** Writes the interview's title as it was typed where it is shown, as a field of its own would have. */
  writeTitle(title: string): void {
    this.write("title", title)
  }

  /** What was typed goes to the event, as it was typed; an emptied field is not kept. */
  private write(id: string, typed?: string): void {
    const event = this.current
    if (!event) return
    const value = typed ?? (id === "witness" ? "" : this.field(id).value)
    switch (id) {
      case "title": {
        const written = this.said.write(event.title as SaidText | undefined, value, this.language)
        if (written === undefined) delete event.title
        else event.title = written
        break
      }
      case "summary": {
        const written = this.said.write(event.summary, value, this.language)
        if (written === undefined) delete event.summary
        else event.summary = written
        break
      }
      case "time":
        if (value.trim() === "") delete event.time
        else event.time = value.trim()
        break
      case "url":
        if (value.trim() === "") delete event.url
        else event.url = value.trim()
        break
      case "by": {
        const people = value.split(",").map(name => name.trim()).filter(name => name !== "")
        if (people.length === 0) delete event.by
        else event.by = people.map(name => ({ people: name }))
        break
      }
      case "witness": {
        // Nothing is not a choice: an interview is held with somebody, so the last box cannot be unchecked.
        const ids = [...this.shadow.querySelectorAll<HTMLInputElement>("#witness input:checked")].map(box => box.value)
        if (ids.length === 0) {
          this.render()
          return
        }
        event.interviewOf = ids.length === 1 ? ids[0] : ids
        break
      }
      case "medium":
        if (value === "") delete event.medium
        else event.medium = value as InterviewEvent["medium"]
        break
    }
    this.dispatchEvent(new CustomEvent(INTERVIEW_CHANGE_EVENT, { bubbles: true, composed: true, detail: { field: id, event } }))
    // The placeholder of a witness or a medium not chosen yet goes once one is.
    if (id === "medium") this.render()
    // The file holds what the summary shows: it says the same.
    if (id !== "url") this.syncFileFromEvent()
  }

  // -- The groups -----------------------------------------------------------------------------------

  private openGroup(group: InterviewGroup): void {
    this.group = group
    const panels: Record<InterviewGroup, string> = { summary: "group-summary", form: "group-form", exchanges: "group-exchanges", file: "group-transcript" }
    for (const tab of this.shadow.querySelectorAll<HTMLButtonElement>("#tabs .group-tab")) {
      tab.setAttribute("aria-expanded", String(tab.getAttribute("aria-controls") === panels[group]))
    }
    for (const [name, id] of Object.entries(panels)) this.shadow.getElementById(id)!.hidden = name !== group
    if (group === "file") void this.showTranscript()
    if (group === "exchanges") void this.showExchanges()
    if (group === "form") this.formShown = this.showForm()
  }

  // -- The questionnaire -----------------------------------------------------------------------------

  private form?: QuestionnaireForm
  private formToken = 0
  /** Settles once the form shows the questionnaire as the transcript has it. */
  formShown: Promise<void> = Promise.resolve()

  /** Whether the interview was held through a questionnaire: then it is also a form to fill in. */
  private get heldThroughQuestionnaire(): boolean {
    return this.current?.medium === "questionnaire"
  }

  /**
   * Shows the questionnaire the interview was filled in on as a form: its template (the one the transcript names, else the default one), each
   * question with the witness's answer in its field. What is typed is the witness's answer, written in the transcript (see answerField).
   */
  private async showForm(): Promise<void> {
    const event = this.current
    if (!event || !this.heldThroughQuestionnaire) return
    const token = ++this.formToken
    const [{ QuestionnaireForm }, { QuestionnaireTemplates }, json] = await Promise.all([
      import("./QuestionnaireForm.js"), import("../engine/questionnaire/QuestionnaireTemplate.js"), this.transcriptJson(event)])
    await this.ready
    // The questionnaire the interview names, if this page knows it (a case template brought it, or its address): none is chosen silently.
    const id = json?.questionnaire?.id ?? ""
    const template = id ? await QuestionnaireTemplates.load(id) : undefined
    if (token !== this.formToken || this.current !== event) return
    const m = this.messages
    const note = this.shadow.getElementById("form-note")!
    MessageStyle.show(note, template ? undefined : id ? m.unknownQuestionnaire.replace("{id}", id) : m.noQuestionnaire, "warning")
    this.form ??= new QuestionnaireForm(this.shadow.getElementById("form-fields")!, (field, answer, question) => void this.answerField(field, answer, question),
      (field, files, question) => void this.giveFiles(field, files, question))
    const interviewUrl = this.transcriptUrl(event) ?? new URL(`${event.id ?? "interview"}.json`, this.base ?? location.href).href
    this.form.show(template ?? { id, title: id, sections: [] }, json, m.questionnaire, this.language, this.hasAttribute("readonly"),
      field => this.confidentialAnswers.get(this.confidentialKey(event, field)),
      { add: file => InterviewAttachments.add(file, interviewUrl), shown: file => InterviewAttachments.shown(file, interviewUrl), messages: m })
    const feed = this.shadow.getElementById("form-feed") as HTMLButtonElement
    feed.disabled = this.hasAttribute("readonly")
    // Send, to whom the questionnaire is for when the case template names them; else a message prepared for the witness to address.
    this.formRecipient = json?.questionnaire?.recipient
    this.formTitle = template ? QuestionnaireTemplates.text(template.title, this.language) : id
    const send = this.shadow.getElementById("form-send") as HTMLButtonElement
    const to = this.formRecipient ? (this.said.read(this.formRecipient.name) ?? "") : undefined
    send.textContent = to ? m.send.replace("{name}", to) : m.sendPrepare
    send.disabled = this.hasAttribute("readonly")
    HintElement.say(this.shadow.getElementById("form-send-hint")!, "", to && this.formRecipient?.email ? m.sendHint.replace("{email}", this.formRecipient.email) : m.sendPrepareHint)
  }

  /**
   * Writes the witness's answer to a field of the questionnaire in the transcript: a transcript with no question yet is first given every question of
   * the questionnaire, in its order, so that the answers come each after its own.
   */
  private async answerField(field: string, answer: string, question: string, write?: (json: InterviewJson) => void): Promise<void> {
    const { QuestionnaireTemplates } = await import("../engine/questionnaire/QuestionnaireTemplate.js")
    const event = this.current
    if (!event) return
    const asked = await this.transcriptJson(event)
    const named = asked?.questionnaire?.id
    const template = named ? await QuestionnaireTemplates.load(named) : undefined
    // A confidential answer is written taken out, sealed for the interview's recipient when it has one; in clear, it stays in this page only.
    const confidential = template ? QuestionnaireTemplates.field(template, field)?.confidential : undefined
    let redacted: InterviewRedaction | undefined
    if (confidential) {
      const key = this.confidentialKey(event, field)
      const text = answer.trim()
      if (text === "") this.confidentialAnswers.delete(key)
      else {
        this.confidentialAnswers.set(key, text)
        const recipient = asked?.questionnaire?.recipient
        const { QuestionnaireSeal } = await import("../engine/questionnaire/QuestionnaireSeal.js")
        redacted = { reason: confidential.reason, ...(recipient ? { sealed: await QuestionnaireSeal.seal(text, recipient) } : {}) }
      }
    }
    await this.editTranscript(json => {
      if (template && !json.segments.some(segment => segment.field !== undefined)) {
        const blank = QuestionnaireTemplates.interview(template)
        json.segments = blank.segments
        json.questionnaire = blank.questionnaire
        if (blank.language && !json.language) json.language = blank.language
        for (const [id, speaker] of Object.entries(blank.speakers)) json.speakers[id] ??= speaker
      }
      json.medium = "questionnaire"
      if (write) write(json)
      else QuestionnaireTemplates.answer(json, field, answer, question, redacted)
    })
  }

  /** Writes the files the witness gives in answer to a field of the questionnaire (see QuestionnaireTemplates.answerFiles), as answerField writes words. */
  private async giveFiles(field: string, files: InterviewAttachment[], question: string): Promise<void> {
    const { QuestionnaireTemplates } = await import("../engine/questionnaire/QuestionnaireTemplate.js")
    if (!this.current) return
    await this.answerField(field, "", question, json => QuestionnaireTemplates.answerFiles(json, field, files, question))
  }

  /** The opener of each module's seals, made once (see SealOpener). */
  private static readonly openers = new Map<DataSource<SealOpener>, SealOpener>()

  /** The installed module that opens what is sealed for `recipient`, if one is. */
  private static openerFor(recipient: string): { source: DataSource<SealOpener>, opener: SealOpener } | undefined {
    for (const source of ModuleRegistry.point("sealed").sources) {
      let opener = InterviewEditorElement.openers.get(source)
      if (!opener) InterviewEditorElement.openers.set(source, opener = source.create())
      if (opener.recipient === recipient) return { source, opener }
    }
    return undefined
  }

  /**
   * Under a turn sealed for a recipient whose module is installed: what opens it, the module asking for its key if it has none yet. The answer opened
   * is shown under it and kept for the form (see confidentialAnswers), in this page only.
   */
  private offerOpening(turn: HTMLElement, segment: InterviewSegment, sealed: InterviewSeal): void {
    const found = InterviewEditorElement.openerFor(sealed.for)
    const event = this.current
    if (!found || !event) return
    const m = this.messages
    const key = segment.field !== undefined ? this.confidentialKey(event, segment.field) : undefined
    const shown = document.createElement("div")
    shown.className = "sealed-open"
    const say = (text: string) => {
      const said = document.createElement("p")
      said.className = "opened"
      said.textContent = text
      const note = document.createElement("p")
      note.className = "opened-note"
      note.textContent = m.sealOpened.replace("{name}", found.source.name)
      shown.replaceChildren(said, note)
    }
    const known = key !== undefined ? this.confidentialAnswers.get(key) : undefined
    if (known !== undefined) say(known)
    else {
      const open = document.createElement("button")
      open.type = "button"
      open.className = "pill-btn"
      open.textContent = m.sealOpen.replace("{name}", found.source.name)
      open.addEventListener("click", () => {
        // Called at once, in the click: the module may ask for its key's file, which the browser lets a click do only.
        found.opener.open(sealed).then(text => {
          if (text === undefined) return
          if (key !== undefined) this.confidentialAnswers.set(key, text)
          say(text)
        }, () => MessageStyle.show(note, m.sealFailed, "error"))
      })
      const note = document.createElement("p")
      note.className = "opened-note"
      shown.replaceChildren(open, note)
    }
    turn.append(shown)
  }

  /** The confidential answers typed in this page, in clear: never written to a file (see answerField). */
  private readonly confidentialAnswers = new Map<string, string>()

  private confidentialKey(event: InterviewEvent, field: string): string {
    return `${event.id ?? event.url ?? ""}\u0000${field}`
  }

  /** Who the questionnaire shown is for, as its interview names them (see SealRecipient), once the form is shown. */
  private formRecipient?: SealRecipient
  private formTitle = ""

  /**
   * Asks the host to send the case to whom the questionnaire is for (see QUESTIONNAIRE_SEND_EVENT), at once, in the click: a device shares files for a
   * click only. Says how it went.
   */
  private sendQuestionnaire(): void {
    const m = this.messages
    const recipient = this.formRecipient
    const name = recipient ? (this.said.read(recipient.name) ?? "") : ""
    const sent = this.shadow.getElementById("form-sent")!
    const send: QuestionnaireSend = {
      ...(recipient?.email ? { email: recipient.email } : {}),
      subject: m.sendSubject.replace("{title}", this.formTitle),
      body: m.sendBody.replace("{title}", this.formTitle) + (recipient ? `\n\n${m.sendSealed.replace("{name}", name)}` : ""),
      attach: m.sendAttach,
      report: (outcome, detail) => MessageStyle.show(sent, (outcome === "shared" ? m.sent : outcome === "prepared" ? m.sendPrepared : m.sendFailed).replace("{file}", detail).replace("{error}", detail),
        outcome === "failed" ? "error" : "info")
    }
    this.dispatchEvent(new CustomEvent(QUESTIONNAIRE_SEND_EVENT, { bubbles: true, composed: true, detail: send }))
  }

  /** Asks the host to set in the witness's observation what the answers say of it, and says what it did. */
  private feedObservation(): void {
    const event = this.current
    if (!event) return
    void this.transcriptJson(event).then(json => {
      const fed = this.shadow.getElementById("form-fed")!
      const report = (count: number): void => MessageStyle.show(fed, count > 0 ? this.messages.fed.replace("{n}", String(count)) : this.messages.fedNothing, count > 0 ? "info" : "warning")
      if (!json) {
        report(0)
        return
      }
      this.dispatchEvent(new CustomEvent(QUESTIONNAIRE_FEED_EVENT, { bubbles: true, composed: true, detail: { event, json, report } }))
    })
  }

  // -- The exchanges --------------------------------------------------------------------------------

  private exchangesToken = 0

  /** The transcript as an object: the text the author has edited or loaded, else the file at the event's address. Undefined when there is none or it does not read. */
  private async transcriptJson(event: InterviewEvent): Promise<InterviewJson | undefined> {
    try {
      const text = this.fileEditor?.text ?? this.text
      if (text !== undefined) return InterviewFile.read(JSON.parse(text))
      const url = this.transcriptUrl(event)
      if (url !== undefined) return InterviewFile.read(await SightingFetch.json(url))
    } catch {
      // not readable: there is nothing to show of it
    }
    return undefined
  }

  /** Reads the interview as a dialogue: who said what, the passages taken out blacked out with their reason, the times when Alt is held. */
  private async showExchanges(): Promise<void> {
    const event = this.current
    if (!event) return
    const token = ++this.exchangesToken
    const json = await this.transcriptJson(event)
    // Drawn in the editor's words: asked for before they had come (an interview opened at a passage as soon as it is made), it waits.
    await this.ready
    if (token !== this.exchangesToken || this.current !== event) return
    this.drawExchanges(json)
  }

  /**
   * The speakers of the transcript, each with their gender: said when they stated it or the documents do, so that reading the transcript
   * aloud never gives them a voice of another (see InterviewVoice). Not said is the default: it is never guessed, from a name or otherwise.
   */
  private renderSpeakers(json: InterviewJson | undefined): void {
    const m = this.messages
    const fieldset = this.shadow.getElementById("speakers")!
    const ids = Object.keys(json?.speakers ?? {}).filter(id => json!.speakers![id].role !== InterviewFile.UNATTRIBUTED)
    fieldset.hidden = !m || !json || ids.length === 0
    if (fieldset.hidden) return
    const legend = fieldset.querySelector("legend")!
    legend.textContent = m.speakersLabel
    fieldset.title = m.genderHint
    const readonly = this.hasAttribute("readonly")
    fieldset.replaceChildren(legend, ...ids.map(id => {
      const label = document.createElement("label")
      const select = document.createElement("select")
      select.dataset.speaker = id
      select.append(new Option(m.genderUnsaid, ""), new Option(m.genderMale, "male"), new Option(m.genderFemale, "female"))
      select.value = json!.speakers![id].gender ?? ""
      select.disabled = readonly
      select.addEventListener("change", () => void this.editTranscript(edited => {
        const speaker = edited.speakers?.[id]
        if (!speaker) return
        if (select.value === "male" || select.value === "female") speaker.gender = select.value
        else delete speaker.gender
      }))
      label.append(this.speakerLabel(json!, id), select)
      return label
    }))
  }

  private drawExchanges(json: InterviewJson | undefined): void {
    const reader = this.shadow.getElementById("exchanges") as InterviewElement
    reader.documentUrl = this.current ? this.transcriptUrl(this.current) : undefined
    reader.interview = json
    this.drawn = json
    this.player?.show(json, this.current ? this.transcriptUrl(this.current) : undefined)
    this.renderReview(json)
    this.renderSpeakers(json)
    this.renderRedactReasons(json)
    this.decorateExchanges(json)
    this.renderTranscribe()
  }

  // -- Editing the exchanges (see the design handoff, §5) --------------------------------------------------------------------------

  /**
   * Changes the transcript as `change` says, as an edit of the author's: the text the File group holds is written again (with the summary's
   * fields, as always), the host is told, and the exchanges and the player are drawn again from it.
   */
  private async editTranscript(change: (json: InterviewJson) => void): Promise<void> {
    const event = this.current
    if (!event || this.hasAttribute("readonly")) return
    const json = await this.transcriptJson(event) ?? JSON.parse(this.template(event)) as InterviewJson
    if (!Array.isArray(json.segments)) json.segments = []
    change(json)
    const text = InterviewEditorElement.pretty(InterviewEditorElement.withEventFields(json as unknown as Record<string, unknown>, event))
    this.fileEditor?.replaceText(text, false)
    this.onEdited(text)
    // Done once the exchanges show the change: what follows an edit (the popover on a passage just taken out) finds it there.
    await this.exchangesShown
  }

  /**
   * Why what is taken out next is taken out: what the author last gave as a reason (see the popover), else proofreading.
   */
  private get redactReason(): SaidText {
    return this.reasonOf(this.lastReason)
  }

  /**
   * The reason `typed` makes: proofreading when it is empty. A reason this interview already gives is given again whole, in every language
   * it was written in, not only in the one it was read in; another is new, in the author's language only, as nothing translates it.
   */
  private reasonOf(typed: string | undefined): SaidText {
    typed = typed?.trim() || this.messages.redactReason
    const known = this.givenReasons(this.drawn).find(reason => this.said.read(reason) === typed)
    if (known !== undefined) return typeof known === "string" ? known : { ...known }
    return this.said.write(undefined, typed, this.language) ?? typed
  }

  /** The reasons `json` already gives for what it took out, the most given first. */
  private givenReasons(json: InterviewJson | undefined): SaidText[] {
    const counts = new Map<string, { reason: SaidText, n: number }>()
    for (const segment of json?.segments ?? []) {
      for (const redaction of [segment.redacted, ...(segment.parts ?? []).map(part => "redacted" in part ? part.redacted : undefined)]) {
        if (!redaction) continue
        const key = JSON.stringify(redaction.reason)
        const known = counts.get(key)
        if (known) known.n++
        else counts.set(key, { reason: redaction.reason, n: 1 })
      }
    }
    return [...counts.values()].sort((a, b) => b.n - a.n).map(entry => entry.reason)
  }

  /** What the Reason field offers: the reasons this interview already gives, then what passages are most often taken out for. */
  private renderRedactReasons(json: InterviewJson | undefined): void {
    const m = this.messages
    if (!m) return
    const given = this.givenReasons(json).map(reason => this.said.read(reason) ?? "").filter(text => text !== "")
    // A usual reason the interview already gives in its own words ("Private life (family…)" for "private life") is offered in those only.
    const usual = m.redactReasons.filter(text => !given.some(own => own.toLowerCase().startsWith(text.toLowerCase())))
    const offered = [...new Set([...given, ...usual])]
    this.shadow.getElementById("redact-reasons")!.replaceChildren(...offered.map(text => new Option(text, text)))
  }

  /** What a speaker is called: their name or initials, else their role. */
  private speakerLabel(json: InterviewJson, id: string): string {
    const name = InterviewFile.speakerName(json, id)
    const role = json.speakers?.[id]?.role
    // A voice a service told apart is called as it called it: "Voice A", until it is said whose it is.
    if (role === InterviewFile.UNATTRIBUTED && json.speakers[id].title) return this.messages.voiceNamed.replace("{name}", name)
    return name === role && role in this.messages.roles ? this.messages.roles[role as keyof InterviewMessages["roles"]] : name
  }

  /** Who has not proofread the transcript yet, and a box each participant ticks once they have. */
  private renderReview(json: InterviewJson | undefined): void {
    const review = this.shadow.getElementById("review")!
    // A voice still to attribute proofreads nothing: whoever it turns out to be does.
    const ids = Object.entries(json?.speakers ?? {}).filter(([, speaker]) => speaker.role !== InterviewFile.UNATTRIBUTED).map(([id]) => id)
    review.hidden = !json || ids.length === 0
    if (!json || ids.length === 0) return
    const done = (id: string) => ["approved", "covered"].includes(json.proofreading?.[id]?.status ?? "")
    const waiting = ids.filter(id => !done(id))
    const text = document.createElement("span")
    text.textContent = waiting.length === 0 ? this.messages.proofreadAll : this.messages.proofreadPending.replace("{names}", waiting.map(id => this.speakerLabel(json, id)).join(", "))
    review.toggleAttribute("data-done", waiting.length === 0)
    const boxes = document.createElement("span")
    boxes.className = "review-boxes"
    for (const id of ids) {
      const label = document.createElement("label")
      const box = document.createElement("input")
      box.type = "checkbox"
      box.checked = done(id)
      box.disabled = this.hasAttribute("readonly")
      box.addEventListener("change", () => void this.editTranscript(next => {
        next.proofreading ??= {}
        if (box.checked) next.proofreading[id] = { status: "approved", date: new Date().toISOString().slice(0, 10) }
        else next.proofreading[id] = { status: "pending" }
      }))
      label.append(box, this.messages.reviewedBy.replace("{name}", this.speakerLabel(json, id)))
      boxes.append(label)
    }
    review.replaceChildren(text, boxes)
  }

  /** The moments the passages of the witness `speaker` can be linked to: those of the observation they are the observer of. */
  private momentsOf(json: InterviewJson, speaker: string): InterviewMoment[] {
    const of = json.speakers?.[speaker]?.of ?? InterviewFile.sightingsOf(json)[0]
    return this.options.find(witness => witness.id === of)?.moments ?? this.options.flatMap(witness => witness.moments ?? [])
  }

  /** Puts on each turn drawn what the editor does with it: its time, its passages taken out said, its links to moments named, and its tools. */
  private decorateExchanges(json: InterviewJson | undefined): void {
    if (!json) return
    const m = this.messages
    const readonly = this.hasAttribute("readonly")
    for (const turn of this.shadow.querySelectorAll<HTMLElement>("#exchanges .turn[data-segment]")) {
      const index = Number(turn.dataset.segment)
      const segment = json.segments[index]
      if (!segment) continue
      if (segment.start !== undefined) {
        const time = document.createElement("button")
        time.type = "button"
        time.className = "turn-time"
        time.textContent = InterviewFile.clock(segment.start)
        time.addEventListener("click", () => this.player?.seek(segment.start!))
        turn.prepend(time)
      }
      // The passages taken out, in order: each says how much was, and can be put back while its text is known.
      const redactions = segment.redacted ? [segment.redacted] : InterviewEdits.partsOf(segment).flatMap(part => "redacted" in part ? [part.redacted] : [])
      turn.querySelectorAll<HTMLElement>(".bar").forEach((bar, nth) => {
        const words = redactions[nth]?.words
        bar.textContent = words !== undefined ? m.redactedWords.replace("{n}", String(words)) : m.redacted
        bar.classList.add("redacted-label")
        const key = segment.redacted ? `${index}:all` : `${index}:${nth}`
        if (this.takenOut.has(key)) bar.dataset.restorable = key
      })
      // A confidential answer sealed for a recipient whose module is here: opened on a click, shown in this page only.
      const sealed = segment.redacted?.sealed
      if (sealed) this.offerOpening(turn, segment, sealed)
      // The links to moments, named after the moment rather than its time, each with its own way out.
      const moments = this.momentsOf(json, segment.speaker)
      turn.querySelectorAll<HTMLButtonElement>(".ref").forEach((button, k) => {
        const ref = segment.refs?.[k]
        if (!ref) return
        const moment = moments.find(candidate => Math.abs(candidate.at - ref.at) < 0.05)
        if (moment) {
          const letter = document.createElement("span")
          letter.className = "moment-letter"
          letter.textContent = moment.label.slice(0, 2)
          button.replaceChildren(letter, m.momentLabel.replace("{k}", moment.label).replace("{text}", moment.note ?? InterviewFile.clock(ref.at)))
        }
        if (readonly) return
        const unlink = document.createElement("button")
        unlink.type = "button"
        unlink.className = "ref-unlink"
        unlink.textContent = "×"
        unlink.title = m.unlinkMoment
        unlink.setAttribute("aria-label", m.unlinkMoment)
        unlink.addEventListener("click", () => void this.editTranscript(next => {
          next.segments[index].refs?.splice(k, 1)
          if (next.segments[index].refs?.length === 0) delete next.segments[index].refs
        }))
        button.after(unlink)
      })
      const values = this.shownValueLinks.filter(link => link.segment === index)
      if (values.length > 0) turn.append(this.valueRefs(segment, values, readonly))
      if (!readonly && !segment.redacted) this.speakerMenu(turn, json, index, segment)
      if (!readonly) turn.append(this.turnTools(json, index, segment, moments))
    }
  }

  /**
   * Whose voice it is, said by a click on the name: what a transcription leaves to say, once per voice a service told apart, else turn by
   * turn (see InterviewImport.attribute), and what an import may get wrong.
   */
  private speakerMenu(turn: HTMLElement, json: InterviewJson, index: number, segment: InterviewSegment): void {
    const name = turn.querySelector<HTMLElement>(":scope > .who > span")
    if (!name) return
    const button = document.createElement("button")
    button.type = "button"
    button.className = "who-pick"
    button.textContent = name.textContent
    button.title = this.messages.whoSpeaks
    name.replaceWith(button)
    const menu = new AddMenu(button, `speaker-menu-${index}`, id => void import("../engine/persistence/interviewImport.js").then(({ InterviewImport }) => this.editTranscript(next => {
      InterviewImport.attribute(next, index, id)
    })), id => `speaker-${index}-${id}`)
    menu.setKinds(Object.keys(json.speakers ?? {}).map(id => ({
      value: id,
      label: this.speakerLabel(json, id),
      ...(id === segment.speaker ? { disabledReason: this.speakerLabel(json, id) } : {})
    })))
    // Under the name and toward the turn: a menu of "+" opens toward the left, where the name has no room.
    const panel = button.nextElementSibling as HTMLElement | null
    panel?.style.setProperty("position-area", "bottom span-right")
  }

  /** The values a turn is the source of: each opens its value in the observation, and has its own way out. */
  private valueRefs(segment: InterviewSegment, links: InterviewValueLink[], readonly: boolean): HTMLElement {
    const m = this.messages
    const refs = document.createElement("div")
    refs.className = "value-refs"
    refs.append(m.valueLinksLabel)
    const said = InterviewFile.said(segment) ?? ""
    for (const link of links) {
      const button = document.createElement("button")
      button.type = "button"
      button.className = "value-ref"
      button.append(link.label)
      if (link.range) {
        const words = said.slice(link.range[0], link.range[1])
        button.append(" ", Object.assign(document.createElement("q"), { textContent: words.length > 40 ? `${words.slice(0, 39)}…` : words }))
        button.title = words
      }
      button.addEventListener("click", () => link.open())
      refs.append(button)
      if (readonly || !link.unlink) continue
      const unlink = document.createElement("button")
      unlink.type = "button"
      unlink.className = "ref-unlink"
      unlink.textContent = "×"
      unlink.title = m.unlinkValue
      unlink.setAttribute("aria-label", m.unlinkValue)
      unlink.addEventListener("click", () => link.unlink!())
      refs.append(unlink)
    }
    return refs
  }

  /** What can be done to a turn: link it to a moment (a witness's), edit it as text, take it all out or back, delete it. */
  private turnTools(json: InterviewJson, index: number, segment: InterviewSegment, moments: InterviewMoment[]): HTMLElement {
    const m = this.messages
    const tools = document.createElement("div")
    tools.className = "turn-tools"
    const button = (label: string, act: () => void): HTMLButtonElement => {
      const element = document.createElement("button")
      element.type = "button"
      element.textContent = label
      element.addEventListener("click", act)
      return element
    }
    if (json.speakers?.[segment.speaker]?.role === "witness" && !segment.redacted) {
      const link = button(m.linkMoment, () => undefined)
      // In its place first: the menu is put beside its button.
      tools.append(link)
      const menu = new AddMenu(link, `moment-menu-${index}`, at => void this.editTranscript(next => {
        const refs = next.segments[index].refs ?? []
        if (!refs.some(ref => Math.abs(ref.at - Number(at)) < 0.05)) refs.push({ at: Number(at) })
        next.segments[index].refs = refs
      }), at => `moment-${index}-${at}`)
      menu.setKinds(moments.length > 0
        ? moments.map(moment => ({ value: String(moment.at), label: m.momentLabel.replace("{k}", moment.label).replace("{text}", moment.note ?? InterviewFile.clock(moment.at)) }))
        : [{ value: "", label: m.noMoments, disabledReason: m.noMoments }])
    }
    // A turn that only shows says nothing to edit or take out: removing it is all there is to do.
    const onlyShows = segment.shows !== undefined && !segment.text && !segment.parts
    if (!segment.redacted && !onlyShows) tools.append(button(m.editTurn, () => this.editTurn(index)))
    const restorable = this.takenOut.has(`${index}:all`) || [...this.takenOut.keys()].some(key => key.startsWith(`${index}:`))
    if (onlyShows) {
      // Nothing to take out.
    } else if (segment.redacted || (segment.parts && restorable)) {
      const back = button(m.restoreAll, () => void this.restoreAll(index))
      back.disabled = !restorable
      tools.append(back)
    } else {
      tools.append(button(m.redactAll, () => void this.editTranscript(next => {
        this.forget(index)
        this.takenOut.set(`${index}:all`, InterviewEdits.redactWhole(next.segments[index], this.redactReason))
      }).then(() => {
        // Why, asked at once where the passage now stands.
        const bar = this.shadow.querySelector<HTMLElement>(`#exchanges .turn[data-segment="${index}"] .bar.redacted-label`)
        if (bar) this.openBar(bar)
      })))
    }
    const remove = button("", () => void this.editTranscript(next => {
      next.segments.splice(index, 1)
      this.shiftTakenOut(index)
    }))
    remove.className = "icon-btn"
    remove.innerHTML = Icons.TRASH
    remove.title = m.deleteTurn
    remove.setAttribute("aria-label", m.deleteTurn)
    tools.append(remove)
    return tools
  }

  /**
   * Words were just selected in the exchanges: the popover opens under them, to say why they are to be taken out. What they are is kept
   * as offsets in their passage, as typing the reason moves the selection into the reason's field.
   */
  private selectionMade(): void {
    const m = this.messages
    if (!m || this.hasAttribute("readonly")) return
    const selection = (this.shadow as ShadowRoot & { getSelection?: () => Selection | null }).getSelection?.() ?? document.getSelection()
    const range = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : undefined
    const exchanges = this.shadow.getElementById("exchanges")!
    if (!range || range.collapsed || !exchanges.contains(range.startContainer) || !exchanges.contains(range.endContainer)) return
    const element = (node: Node) => (node instanceof Element ? node : node.parentElement)
    const said = element(range.startContainer)?.closest<HTMLElement>(".said")
    // Words of the tools under a turn, or of its time, are nothing to take out.
    if (!said && !element(range.endContainer)?.closest(".said")) return
    const onePassage = said && element(range.endContainer)?.closest(".said") === said && !element(range.startContainer)?.closest(".bar") && !element(range.endContainer)?.closest(".bar")
    const rect = range.getBoundingClientRect()
    if (!onePassage) {
      this.openRedactPop({ kind: "selection", index: -1, from: 0, to: 0 }, rect, m.selectionOnePassage)
      return
    }
    const index = Number(said.closest<HTMLElement>(".turn")!.dataset.segment)
    const from = InterviewEditorElement.offsetIn(said, range.startContainer, range.startOffset)
    const to = InterviewEditorElement.offsetIn(said, range.endContainer, range.endOffset)
    const segment = this.drawn?.segments[index]
    // What a witness says may be the source of a value of their observation, where a host links them: asked first which is meant.
    const linkable = this.linksValues && segment !== undefined && this.drawn?.speakers?.[segment.speaker]?.role === "witness"
    this.openRedactPop({ kind: "selection", index, from: Math.min(from, to), to: Math.max(from, to), quote: range.toString().trim() }, rect, undefined, linkable)
    InterviewEditorElement.markPending(range)
  }

  /** The name the words the popover is about are marked by (see the ::highlight rule), for as long as it is open. */
  private static readonly PENDING = "rr0-redact-pending"

  /**
   * Marks `range` as the words to take out, or unmarks them: the browser's own selection is gone as soon as the reason's field has the
   * focus, and the author would no longer see what they are about to take out. Where highlights are not known, nothing is marked.
   */
  private static markPending(range?: Range): void {
    const highlights = (globalThis as { CSS?: { highlights?: Map<string, unknown> } }).CSS?.highlights
    const Highlight = (globalThis as { Highlight?: new (...ranges: Range[]) => unknown }).Highlight
    if (!highlights || !Highlight) return
    if (range) highlights.set(InterviewEditorElement.PENDING, new Highlight(range.cloneRange()))
    else highlights.delete(InterviewEditorElement.PENDING)
  }

  /** A passage taken out was pressed: the popover opens under it, its reason to say otherwise, and a way to put it back while it is known. */
  private openBar(bar: HTMLElement): void {
    if (this.hasAttribute("readonly")) return
    const turn = bar.closest<HTMLElement>(".turn")
    if (!turn) return
    const index = Number(turn.dataset.segment)
    const nth = [...turn.querySelectorAll(".bar")].indexOf(bar)
    const segment = this.drawn?.segments[index]
    if (!segment) return
    const which: number | "all" = segment.redacted ? "all" : nth
    const key = `${index}:${which}`
    this.openRedactPop({ kind: "bar", index, nth: which, restorable: this.takenOut.has(key) ? key : undefined }, bar.getBoundingClientRect())
  }

  private openRedactPop(target: InterviewEditorElement["redactTarget"] & object, rect: DOMRect, error?: string, choosing = false): void {
    const pop = this.shadow.getElementById("redact-pop")!
    pop.classList.toggle("choosing", choosing)
    this.shadow.getElementById("selection-choice")!.hidden = !choosing
    const reason = this.field("redact-reason")
    InterviewEditorElement.markPending()
    this.redactTarget = target
    const take = this.shadow.getElementById("redact-take") as HTMLButtonElement
    const restore = this.shadow.getElementById("redact-restore") as HTMLButtonElement
    take.hidden = target.kind !== "selection"
    take.disabled = Boolean(error)
    restore.hidden = target.kind !== "bar" || !target.restorable
    reason.disabled = Boolean(error)
    reason.value = target.kind === "bar" ? this.said.read(this.redactionAt(this.drawn, target.index, target.nth)?.reason) ?? "" : this.lastReason ?? ""
    const note = this.shadow.getElementById("redact-note")!
    note.textContent = error ?? ""
    note.classList.toggle("error", Boolean(error))
    pop.hidden = false
    if (typeof pop.showPopover === "function" && pop.isConnected) {
      pop.setAttribute("popover", "manual")
      if (!pop.matches(":popover-open")) pop.showPopover()
    }
    // Under what it is about, or above it where there is no room under; kept within the window.
    const width = pop.offsetWidth || 320
    const height = pop.offsetHeight || 120
    const below = rect.bottom + 6 + height <= window.innerHeight
    pop.style.top = `${Math.max(8, below ? rect.bottom + 6 : rect.top - 6 - height)}px`
    pop.style.left = `${Math.max(8, Math.min(rect.left, window.innerWidth - width - 8))}px`
    if (!error && !choosing) reason.focus({ preventScroll: true })
    else if (choosing) this.shadow.getElementById("selection-link")!.focus({ preventScroll: true })
  }

  /** The words selected are to be linked to the value they state: the host points at it in the observation (see INTERVIEW_LINK_VALUE_EVENT). */
  private linkSelection(): void {
    const target = this.redactTarget
    this.closeRedactPop()
    if (target?.kind !== "selection" || target.index < 0) return
    const segment = this.drawn?.segments[target.index]
    if (!segment) return
    const whole = target.from === 0 && target.to >= (InterviewFile.said(segment) ?? "").length
    const detail: InterviewLinkValue = {
      segment: target.index,
      ...(whole ? {} : { range: [target.from, target.to] as [number, number] }),
      refs: (segment.refs ?? []).map(ref => ({ ...ref })),
      quote: target.quote ?? ""
    }
    this.dispatchEvent(new CustomEvent(INTERVIEW_LINK_VALUE_EVENT, { bubbles: true, composed: true, detail }))
  }

  private closeRedactPop(): void {
    const pop = this.shadow.getElementById("redact-pop")!
    this.redactTarget = undefined
    InterviewEditorElement.markPending()
    if (typeof pop.hidePopover === "function" && pop.matches?.(":popover-open")) pop.hidePopover()
    pop.hidden = true
  }

  /** The `nth` passage taken out of turn `index` (its whole when "all"), as `json` says it. */
  private redactionAt(json: InterviewJson | undefined, index: number, nth: number | "all"): InterviewRedaction | undefined {
    const segment = json?.segments[index]
    if (!segment) return undefined
    if (nth === "all") return segment.redacted
    return InterviewEdits.partsOf(segment).flatMap(part => "redacted" in part ? [part.redacted] : [])[nth]
  }

  /**
   * Says why the passage the popover is about was taken out, as typed in it. A gap that stands for several turns taken out one after the
   * other for the same reason (see InterviewElement) has its reason changed for all of them: it is one gap to the reader.
   */
  private async changeReason(): Promise<void> {
    const target = this.redactTarget
    if (target?.kind !== "bar") return
    const reason = this.reasonOf(this.field("redact-reason").value)
    const before = this.redactionAt(this.drawn, target.index, target.nth)
    if (!before || JSON.stringify(before.reason) === JSON.stringify(reason)) return
    await this.editTranscript(json => {
      if (target.nth !== "all") {
        const redaction = this.redactionAt(json, target.index, target.nth)
        if (redaction) redaction.reason = reason
        return
      }
      const old = JSON.stringify(json.segments[target.index].redacted?.reason)
      for (let n = target.index; n < json.segments.length; n++) {
        const redacted = json.segments[n].redacted
        if (!redacted || (n > target.index && JSON.stringify(redacted.reason) !== old)) break
        redacted.reason = reason
      }
    })
  }

  /** Takes out the words the popover is about (see InterviewEdits.redact), for the reason typed in it, or says why it cannot. */
  private async redactSelection(): Promise<void> {
    const m = this.messages
    const target = this.redactTarget
    if (target?.kind !== "selection" || target.index < 0) return
    this.lastReason = this.field("redact-reason").value.trim() || undefined
    const reason = this.redactReason
    let done = false
    await this.editTranscript(json => {
      const taken = InterviewEdits.redact(json.segments[target.index], target.from, target.to, reason)
      if (!taken) return
      done = true
      this.shiftParts(target.index, taken.nth)
      this.takenOut.set(`${target.index}:${taken.nth}`, taken.text)
    })
    if (!done) {
      const note = this.shadow.getElementById("redact-note")!
      note.textContent = m.selectionOnePassage
      note.classList.add("error")
      return
    }
    this.closeRedactPop()
    ;((this.shadow as ShadowRoot & { getSelection?: () => Selection | null }).getSelection?.() ?? document.getSelection())?.removeAllRanges()
  }

  /** Where `node`'s `offset` falls in what `said` shows, counted as the reader's text is (the labels of passages taken out are no text of it). */
  private static offsetIn(said: HTMLElement, node: Node, offset: number): number {
    let at = 0
    const walker = document.createTreeWalker(said, NodeFilter.SHOW_TEXT, {
      acceptNode: text => (text.parentElement?.closest(".bar") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT)
    })
    for (let text = walker.nextNode(); text; text = walker.nextNode()) {
      if (text === node) return at + offset
      if (node.contains(text) && node !== text) {
        const children = [...node.childNodes]
        const before = children.slice(0, offset)
        return at + before.reduce((sum, child) => sum + (child instanceof Element && child.closest(".bar") ? 0 : (child.textContent ?? "").length), 0)
      }
      at += (text.textContent ?? "").length
    }
    return at
  }

  /** Puts back what `key` (see takenOut) says was taken out. */
  private async restore(key: string): Promise<void> {
    const kept = this.takenOut.get(key)
    if (kept === undefined) return
    const [segment, nth] = key.split(":")
    const index = Number(segment)
    await this.editTranscript(json => {
      if (nth === "all") InterviewEdits.restoreWhole(json.segments[index], kept)
      else {
        InterviewEdits.restorePart(json.segments[index], Number(nth), kept)
        this.shiftParts(index, Number(nth), -1)
      }
      this.takenOut.delete(key)
    })
  }

  /** Puts back all that is known of what was taken out of turn `index`. */
  private async restoreAll(index: number): Promise<void> {
    if (this.takenOut.has(`${index}:all`)) {
      await this.restore(`${index}:all`)
      return
    }
    const parts = [...this.takenOut.keys()].filter(key => key.startsWith(`${index}:`)).map(key => Number(key.split(":")[1])).sort((a, b) => b - a)
    for (const nth of parts) await this.restore(`${index}:${nth}`)
  }

  /** The turn `index` as raw text, `⟦ … ⟧` for what is taken out, to edit in place of what it says. */
  private editTurn(index: number): void {
    const json = this.drawn
    const segment = json?.segments[index]
    const said = this.shadow.querySelector<HTMLElement>(`#exchanges .turn[data-segment="${index}"] .said`)
    if (!segment || !said) return
    const m = this.messages
    const box = document.createElement("div")
    box.className = "turn-edit"
    const area = document.createElement("textarea")
    area.value = InterviewEdits.raw(segment, nth => this.takenOut.get(`${index}:${nth}`))
    const hint = document.createElement("span")
    hint.className = "hint"
    hint.textContent = m.turnEditHint
    const buttons = document.createElement("div")
    buttons.className = "buttons"
    const save = document.createElement("button")
    save.type = "button"
    save.className = "pill-btn primary"
    save.textContent = m.saveTurn
    save.addEventListener("click", () => void this.editTranscript(next => {
      const removed = InterviewEdits.fromRaw(next.segments[index], area.value, this.redactReason)
      this.forget(index)
      for (const [nth, text] of removed) this.takenOut.set(`${index}:${nth}`, text)
    }))
    const cancel = document.createElement("button")
    cancel.type = "button"
    cancel.className = "pill-btn"
    cancel.textContent = m.cancelTurn
    cancel.addEventListener("click", () => this.drawExchanges(this.drawn))
    buttons.append(save, cancel)
    box.append(area, hint, buttons)
    said.replaceWith(box)
    area.focus()
  }

  /** Forgets what was taken out of turn `index`. */
  private forget(index: number): void {
    for (const key of [...this.takenOut.keys()]) if (key.startsWith(`${index}:`)) this.takenOut.delete(key)
  }

  /** A passage taken out (or put back, `by` -1) at `nth` of turn `index` moves those after it by one. */
  private shiftParts(index: number, nth: number, by = 1): void {
    const moved = [...this.takenOut].filter(([key]) => key.startsWith(`${index}:`) && key !== `${index}:all` && Number(key.split(":")[1]) >= nth + (by < 0 ? 1 : 0))
    for (const [key] of moved) this.takenOut.delete(key)
    for (const [key, text] of moved) this.takenOut.set(`${index}:${Number(key.split(":")[1]) + by}`, text)
  }

  /** Turn `index` was deleted: what was taken out of it goes, and of those after it moves up by one. */
  private shiftTakenOut(index: number): void {
    const entries = [...this.takenOut]
    this.takenOut.clear()
    for (const [key, text] of entries) {
      const [segment, nth] = key.split(":")
      const at = Number(segment)
      if (at < index) this.takenOut.set(key, text)
      else if (at > index) this.takenOut.set(`${at - 1}:${nth}`, text)
    }
  }

  /** The turn being said at `t` seconds of the transcript is marked, and kept in view in the list while it plays. */
  private markCurrentTurn(t: number): void {
    const segments = this.drawn?.segments ?? []
    let current = -1
    segments.forEach((segment, index) => { if (segment.start !== undefined && segment.start <= t) current = index })
    for (const turn of this.shadow.querySelectorAll<HTMLElement>("#exchanges .turn.current")) turn.classList.remove("current")
    const turn = this.shadow.querySelector<HTMLElement>(`#exchanges .turn[data-segment="${current}"]`)
    if (!turn) return
    turn.classList.add("current")
    // Measured in the list that scrolls: a turn's offsetTop counts from a positioned ancestor above it, the list being none, and the list
    // was scrolled past it by the height of what stands over it (a click on a turn's time showed another one, the same voice's next).
    const list = turn.closest<HTMLElement>(".rr0-interview-turns")
    if (!list) return
    const top = turn.getBoundingClientRect().top - list.getBoundingClientRect().top
    // Its start in view is enough for a turn taller than the list.
    const bottom = top + Math.min(turn.offsetHeight, list.clientHeight)
    if (top < 0 || bottom > list.clientHeight) list.scrollBy({ top: top - list.clientHeight / 3, behavior: "smooth" })
  }

  /**
   * Opens the dialogue at the segment that tells of an observation's moment, and shows where it is; with `range`, the words a value rests
   * on are marked and brought into view, a turn of a whole minute being longer than the screen (Saint-Lô's 33rd).
   */
  async revealSegment(index: number, range?: [number, number]): Promise<void> {
    this.openGroup("exchanges")
    await this.showExchanges()
    const reader = this.shadow.getElementById("exchanges") as InterviewElement
    reader.revealSegment(index)
    const said = range && this.shadow.querySelector<HTMLElement>(`#exchanges .turn[data-segment="${index}"] .said`)
    const words = said ? InterviewEditorElement.rangeIn(said, range[0], range[1]) : undefined
    if (!words) return
    const highlights = (globalThis as { CSS?: { highlights?: Map<string, unknown> } }).CSS?.highlights
    const Highlight = (globalThis as { Highlight?: new (...ranges: Range[]) => unknown }).Highlight
    if (highlights && Highlight) {
      highlights.set(InterviewEditorElement.CITED, new Highlight(words))
      window.setTimeout(() => highlights.delete(InterviewEditorElement.CITED), 8000)
    }
    // The words in view, not the turn: the list of turns scrolls, else the page does.
    const at = words.getBoundingClientRect?.()
    const list = said!.closest<HTMLElement>(".rr0-interview-turns")
    if (!at) return
    if (list && list.scrollHeight > list.clientHeight) list.scrollBy({ top: at.top - list.getBoundingClientRect().top - list.clientHeight / 3 })
    else window.scrollBy({ top: at.top - window.innerHeight / 3 })
  }

  /** The name the words a value rests on are marked by for a moment (see revealSegment and the ::highlight rule). */
  private static readonly CITED = "rr0-said-cited"

  /** The words from `from` to `to` of a turn's text as drawn, in the offsets of offsetIn (passages taken out not counted). */
  private static rangeIn(said: HTMLElement, from: number, to: number): Range | undefined {
    const walker = document.createTreeWalker(said, NodeFilter.SHOW_TEXT, {
      acceptNode: text => (text.parentElement?.closest(".bar") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT)
    })
    const range = document.createRange()
    let at = 0
    let started = false
    for (let text = walker.nextNode(); text; text = walker.nextNode()) {
      const length = (text.textContent ?? "").length
      if (!started && from <= at + length) {
        range.setStart(text, from - at)
        started = true
      }
      if (started && to <= at + length) {
        range.setEnd(text, to - at)
        return range
      }
      at += length
    }
    return undefined
  }

  // -- Transcribing the recording (see TranscriptionProvider) ---------------------------------------------------------------------

  /** What the last transcription came to, shown until another is asked for or another way is chosen. */
  private transcribeOutcome?: { text: string, kind: "info" | "warning" | "error" }

  /**
   * The way chosen, its credit and key, and what it will do: send the recording, or download a model. Not offered at all without a recording to
   * transcribe (an interview typed, or filled in as a questionnaire), nor to a reader.
   */
  private renderTranscribe(): void {
    this.shadow.getElementById("transcribe")!.hidden = this.hasAttribute("readonly") || (!this.transcribing && !this.player?.recordingUrl())
    const m = this.messages
    if (!m) return
    const select = this.shadow.getElementById("transcribe-source") as HTMLSelectElement
    if ([...select.options].map(option => option.value).join() !== TRANSCRIPTION_SOURCES.map(source => source.id).join()) {
      select.replaceChildren(...TRANSCRIPTION_SOURCES.map(source => {
        const option = new Option(source.name, source.id)
        option.title = source.credit
        return option
      }))
    }
    const source = dataSourceById(TRANSCRIPTION_SOURCES, InterviewEditorElement.transcriptionSourceId)
    select.value = source.id
    const credit = this.shadow.getElementById("transcribe-credit") as HTMLAnchorElement
    credit.href = source.creditUrl
    credit.textContent = source.credit
    this.shadow.getElementById("transcribe-key-row")!.hidden = !source.keyUrl
    ;(this.shadow.getElementById("transcribe-key-get") as HTMLAnchorElement).href = source.keyUrl ?? ""
    const key = this.field("transcribe-key")
    if (key !== this.shadow.activeElement) key.value = SourceCredentials.of(source.id) ?? ""
    if (this.transcribing) return
    const recording = this.player?.recordingUrl()
    this.renderTranscribeStart()
    const note = this.shadow.getElementById("transcribe-note")!
    if (this.transcribeOutcome) {
      MessageStyle.show(note, this.transcribeOutcome.text, this.transcribeOutcome.kind)
      return
    }
    if (!recording) {
      MessageStyle.show(note, m.transcribeNoRecording)
      return
    }
    const provider = source.create()
    const said = [provider.sendsAudio ? m.transcribeSends.replace("{name}", source.name) : m.transcribeLocal.replace("{mb}", String(Math.round((provider.downloadBytes ?? 0) / 1e6)))]
    if ((this.drawn?.segments?.length ?? 0) > 0) said.push(m.transcribeReplaces)
    // Sending a witness's words to someone else is said as a warning: everything else in the editor stays in the browser.
    MessageStyle.show(note, said.join(" "), provider.sendsAudio ? "warning" : "info")
  }

  /**
   * Transcribe can be pressed unless the way chosen needs the reader's key and has none. Never greyed out for want of a recording: pressed
   * then, it opens the window where one is added (see transcribe).
   */
  private renderTranscribeStart(): void {
    if (this.transcribing || !this.messages) return
    const source = dataSourceById(TRANSCRIPTION_SOURCES, InterviewEditorElement.transcriptionSourceId)
    const start = this.shadow.getElementById("transcribe-start") as HTMLButtonElement
    start.disabled = Boolean(source.keyUrl) && !SourceCredentials.of(source.id)
    start.title = start.disabled ? this.messages.transcribeErrors.noKey : ""
  }

  /** While a transcription runs: only Stop can be pressed. */
  private showTranscribing(running: boolean): void {
    ;(this.shadow.getElementById("transcribe-start") as HTMLButtonElement).disabled = running
    this.shadow.getElementById("transcribe-stop")!.hidden = !running
    ;(this.shadow.getElementById("transcribe-source") as HTMLSelectElement).disabled = running
    this.field("transcribe-key").disabled = running
    this.shadow.getElementById("transcribe-progress")!.hidden = !running
  }

  private showProgress(progress: TranscriptionProgress | "reading"): void {
    const m = this.messages
    const note = this.shadow.getElementById("transcribe-note")!
    const bar = this.shadow.getElementById("transcribe-progress") as HTMLProgressElement
    const mb = (bytes: number): string => String(Math.round(bytes / 1e6))
    if (progress === "reading") {
      bar.removeAttribute("value")
      MessageStyle.show(note, m.transcribeReading)
    } else if (progress.stage === "loading") {
      if (progress.total) {
        bar.max = progress.total
        bar.value = progress.loaded
        MessageStyle.show(note, m.transcribeLoading.replace("{loaded}", mb(progress.loaded)).replace("{total}", mb(progress.total)))
      } else {
        bar.removeAttribute("value")
        MessageStyle.show(note, m.transcribeLoadingSoFar.replace("{loaded}", mb(progress.loaded)))
      }
    } else if (progress.stage === "sending" || progress.stage === "waiting") {
      bar.removeAttribute("value")
      const name = dataSourceById(TRANSCRIPTION_SOURCES, InterviewEditorElement.transcriptionSourceId).name
      MessageStyle.show(note, (progress.stage === "sending" ? m.transcribeSending : m.transcribeWaiting).replace("{name}", name))
    } else {
      bar.max = progress.total
      bar.value = progress.done
      MessageStyle.show(note, m.transcribeProgress.replace("{done}", InterviewFile.clock(Math.round(progress.done))).replace("{total}", InterviewFile.clock(Math.round(progress.total))))
    }
  }

  /**
   * Transcribes the interview's first recording with the way chosen, and makes what was found the transcript, as an import does: every
   * stretch given to a voice still to attribute (see InterviewImport.transcribed). What the editor holds changes only once it is all done.
   */
  private async transcribe(): Promise<void> {
    const m = this.messages
    const event = this.current
    const recording = this.player?.recordingUrl()
    if (!m || !event || this.transcribing || this.hasAttribute("readonly")) return
    if (!recording) {
      this.player?.showWindow()
      return
    }
    const source = dataSourceById(TRANSCRIPTION_SOURCES, InterviewEditorElement.transcriptionSourceId)
    const provider = source.create()
    const controller = this.transcribing = new AbortController()
    this.transcribeOutcome = undefined
    this.showTranscribing(true)
    this.showProgress("reading")
    try {
      const [{ TranscriptionAudio }, { TranscriptionError }, { InterviewImport }] = await Promise.all([
        import("../engine/transcription/TranscriptionAudio.js"),
        import("../engine/transcription/TranscriptionError.js"),
        import("../engine/persistence/interviewImport.js")
      ])
      const response = await fetch(recording, { signal: controller.signal })
      if (!response.ok) throw new TranscriptionError("failed", `HTTP ${response.status}`)
      if (Number(response.headers.get("content-length") ?? 0) > TranscriptionAudio.MAX_BYTES) throw new TranscriptionError("tooLarge")
      const bytes = await response.arrayBuffer()
      if (bytes.byteLength > TranscriptionAudio.MAX_BYTES) throw new TranscriptionError("tooLarge")
      const samples = await TranscriptionAudio.decode(bytes).catch(() => { throw new TranscriptionError("failed", m.loadFailed) })
      const language = this.drawn?.language ?? this.language
      const found = await provider.transcribe({ samples, language, signal: controller.signal, progress: progress => this.showProgress(progress) })
      const held = [event.interviewOf].flat().filter((id): id is string => typeof id === "string")
      const json = InterviewImport.transcribed(found, {
        by: (event.by ?? []).flatMap(agent => "people" in agent ? [agent.people] : []),
        witnesses: this.options.filter(witness => held.length === 0 || held.includes(witness.id)).map(({ id, label }) => ({ id, label }))
      })
      if (!json) throw new TranscriptionError("failed", m.exchangesEmpty)
      if (controller.signal.aborted || this.current !== event) throw new DOMException("Aborted", "AbortError")
      // What was said, who said it and who proofread it are the transcription's now; the rest of the file (its recordings first) stays. What
      // was taken out to anonymise the old text is not taken out of the new one, and is not said of it.
      const { anonymization: _anonymization, ...kept } = await this.transcriptJson(event) ?? {}
      await this.take({
        ...kept,
        ...json,
        language,
        transcription: { method: "automatic", engine: provider.engine, note: `Transcribed in UFO@home by ${provider.engine}: whose each voice is was not known, to be attributed, then proofread.` }
      })
      this.transcribeOutcome = { text: m.transcribeDone.replace("{engine}", source.name), kind: "info" }
    } catch (error) {
      const failure = error as { name?: string, code?: keyof InterviewMessages["transcribeErrors"], detail?: string, message?: string }
      if (controller.signal.aborted || failure?.name === "AbortError") this.transcribeOutcome = { text: m.transcribeStopped, kind: "info" }
      else if (failure?.name === "TranscriptionError" && failure.code) {
        this.transcribeOutcome = { text: m.transcribeErrors[failure.code].replace("{detail}", failure.detail ?? ""), kind: "error" }
      } else this.transcribeOutcome = { text: m.transcribeErrors.failed.replace("{detail}", String(failure?.message ?? error)), kind: "error" }
    } finally {
      this.transcribing = undefined
      this.showTranscribing(false)
      this.renderTranscribe()
    }
  }

  private note(message: string | undefined, kind: "info" | "error" = "info"): void {
    MessageStyle.show(this.shadow.getElementById("file-note")!, message, kind)
  }

  /** The address the transcript is fetched from, absolute. */
  private transcriptUrl(event: InterviewEvent): string | undefined {
    return event.url ? new URL(event.url, this.base ?? location.href).href : undefined
  }

  private static pretty(json: unknown): string {
    return JSON.stringify(json, null, 2) + "\n"
  }

  /**
   * What the summary shows and the file holds, which the two say the same of: in the file's own words. A change of one is a change of the other.
   */
  private static readonly SHARED = ["title", "time", "medium", "by", "interviewOf", "summary"] as const

  /** The order a file reads best in: what the interview is, then who speaks, then what was said. Whatever else it holds follows. */
  private static readonly ORDER = ["version", "id", "language", "title", "time", "medium", "by", "interviewOf", "summary", "speakers", "transcription", "proofreading", "anonymization", "recordings", "segments"]

  private static ordered(json: Record<string, unknown>): Record<string, unknown> {
    const ordered: Record<string, unknown> = {}
    for (const key of InterviewEditorElement.ORDER) if (key in json) ordered[key] = json[key]
    for (const key of Object.keys(json)) if (!(key in ordered)) ordered[key] = json[key]
    return ordered
  }

  /** The ids of the sightings the interview was held with. */
  private static witnessesOf(interviewOf: unknown): string[] {
    return [interviewOf].flat().filter((id): id is string => typeof id === "string")
  }

  /** The shared fields the event has, as they go in the file; and the speakers the file names, kept to the interviewer and the witness the event names. */
  private static withEventFields(json: Record<string, unknown>, event: InterviewEvent): Record<string, unknown> {
    const next: Record<string, unknown> = { ...json }
    for (const key of InterviewEditorElement.SHARED) {
      if (event[key] === undefined) delete next[key]
      else next[key] = structuredClone(event[key])
    }
    const speakers = next.speakers
    if (typeof speakers === "object" && speakers !== null) {
      const kept = { ...(speakers as Record<string, Record<string, unknown>>) }
      // Several interviewers and several witnesses: the first of each is `interviewer` and `witness`, the others `interviewer2`, `witness2`… A
      // speaker the event names and the file does not is added; one the file has and the event no longer names stays, since segments may be his.
      const sync = (role: "interviewer" | "witness", key: "by" | "of", values: unknown[]): void => {
        values.forEach((value, index) => {
          const id = index === 0 ? role : `${role}${index + 1}`
          if (kept[id]) kept[id] = { ...kept[id], [key]: value }
          else if (index > 0) kept[id] = { role, [key]: value }
        })
      }
      sync("interviewer", "by", event.by ?? [])
      sync("witness", "of", InterviewEditorElement.witnessesOf(event.interviewOf))
      next.speakers = kept
    }
    return InterviewEditorElement.ordered(next)
  }

  /**
   * Puts the shared fields the file holds in the event: all of them when the author edited the text (what is not in it is no longer in the
   * summary), or only those it says when the file was loaded (a file that does not say its title leaves the one the case gave).
   * Says whether the event changed.
   */
  private applyFileToEvent(json: Record<string, unknown>, removeMissing: boolean): boolean {
    const event = this.current
    if (!event) return false
    const before = JSON.stringify(InterviewEditorElement.SHARED.map(key => event[key]))
    const said = (value: unknown): boolean => typeof value === "string" || (typeof value === "object" && value !== null && !Array.isArray(value))
    const accepted: Record<(typeof InterviewEditorElement.SHARED)[number], (value: unknown) => boolean> = {
      title: said, summary: said, time: value => typeof value === "string", medium: value => typeof value === "string",
      by: value => Array.isArray(value), interviewOf: value => typeof value === "string" || Array.isArray(value)
    }
    for (const key of InterviewEditorElement.SHARED) {
      const value = json[key]
      if (value !== undefined && accepted[key](value)) (event as unknown as Record<string, unknown>)[key] = structuredClone(value)
      else if (removeMissing) delete event[key]
    }
    // What it showed the witness is the case's to know without reading the transcript (it keeps it frozen, see CaseSession.seal): said by the
    // turns that show, whenever the file has turns.
    const shownBefore = JSON.stringify(event.shows)
    if (Array.isArray(json.segments)) {
      const shown = InterviewFile.shownEvents(json as unknown as InterviewJson)
      if (shown.length === 0) delete event.shows
      else event.shows = shown.length === 1 ? shown[0] : shown
    }
    return JSON.stringify(InterviewEditorElement.SHARED.map(key => event[key])) !== before || JSON.stringify(event.shows) !== shownBefore
  }

  /**
   * The summary was edited: the file says it too. Nothing to say it in until there is a transcript text, which is made from the event when it is
   * first needed (see template).
   */
  private syncFileFromEvent(): void {
    const event = this.current
    const text = this.fileEditor?.text ?? this.text
    if (!event || text === undefined) return
    let json: unknown
    try {
      json = JSON.parse(text)
    } catch {
      return
    }
    if (typeof json !== "object" || json === null || Array.isArray(json)) return
    const next = InterviewEditorElement.pretty(InterviewEditorElement.withEventFields(json as Record<string, unknown>, event))
    if (next === text) return
    this.text = next
    this.fileEditor?.replaceText(next, false)
    this.dispatchEvent(new CustomEvent(INTERVIEW_CHANGE_EVENT, { bubbles: true, composed: true, detail: { field: "transcript", event, text: next } }))
  }

  /** A transcript with nobody saying anything yet, naming the interview's speakers as far as the event knows them. */
  private template(event: InterviewEvent): string {
    return InterviewEditorElement.pretty(InterviewEditorElement.withEventFields({
      version: 1,
      language: this.language,
      speakers: { interviewer: { role: "interviewer" }, witness: { role: "witness" } },
      segments: []
    }, event))
  }

  /** The file editor, a chunk of its own fetched the first time the File group is opened (CodeMirror is heavy and most authors never need it). */
  private loadFileEditor(text: string): Promise<SightingFileEditor> {
    this.fileEditorLoading ??= (async () => {
      try {
        const [{ SightingFileEditor }, { default: schema }, editorMessages] = await Promise.all([
          import("./SightingFileEditor.js"), import("../generated/interviewSchema.json"), loadSightingEditorMessages(this.language)])
        this.fileEditor = new SightingFileEditor(this.shadow.getElementById("file-editor")!, text, edited => this.onEdited(edited), this.messages.editorLabel,
          { baseline: text, phrases: editorMessages.fileSearchPhrases, schema: schema as never, language: this.language })
        return this.fileEditor
      } catch (error) {
        this.fileEditorLoading = undefined
        throw error
      }
    })()
    return this.fileEditorLoading
  }

  /**
   * Shows the transcript of the interview in the text: what the author has edited or loaded, else what the file at its address holds (fetched
   * relative to the case), else a transcript with nobody speaking yet. Said while it loads, and when it cannot be read.
   */
  private async showTranscript(): Promise<void> {
    const event = this.current
    if (!event || this.shownFor === event) return
    this.note(this.messages.loading)
    let text = this.text
    if (text === undefined) {
      const url = this.transcriptUrl(event)
      if (url !== undefined) {
        try {
          const json = await SightingFetch.json(url) as Record<string, unknown>
          // The file is the whole interview: what it says of it is what the summary shows, and what the summary has that it does not say it gets.
          if (this.current === event && typeof json === "object" && json !== null && !Array.isArray(json)) {
            if (this.applyFileToEvent(json, false)) this.fileChangedEvent()
            text = InterviewEditorElement.pretty(InterviewEditorElement.withEventFields(json, event))
          } else {
            text = InterviewEditorElement.pretty(json)
          }
        } catch {
          this.note(this.messages.loadFailed, "error")
        }
      }
      text ??= this.template(event)
    }
    if (this.current !== event) return
    try {
      const editor = await this.loadFileEditor(text)
      if (this.current !== event) return
      editor.replaceText(text, false)
      this.shownFor = event
      if (this.text !== undefined || this.transcriptUrl(event) === undefined) this.note(undefined)
      else if (this.shadow.getElementById("file-note")!.textContent === this.messages.loading) this.note(undefined)
    } catch {
      this.note(this.messages.loadFailed, "error")
    }
  }

  /**
   * The author edited the text, or loaded another. The transcript is kept as it is, and says so: a text that does not read yet as JSON is kept
   * too (it is theirs), with a word of warning. An interview that had no address for it is given one beside the case, since the transcript is
   * a file the case then lists.
   */
  private onEdited(text: string): void {
    this.text = text
    let parsed: unknown
    let valid = true
    try {
      parsed = JSON.parse(text)
    } catch {
      valid = false
    }
    this.note(valid ? undefined : this.messages.invalid, "error")
    const event = this.current
    // What the text says of the interview is what the summary shows: a field it no longer has is cleared there.
    if (valid && event && typeof parsed === "object" && parsed !== null && !Array.isArray(parsed) && this.applyFileToEvent(parsed as Record<string, unknown>, true)) {
      this.fileChangedEvent()
    }
    if (event && !event.url && text.trim() !== "") {
      const id = event.id ?? "1"
      event.url = `${id.startsWith("interview") ? id : `interview-${id}`}.json`
      this.field("url").value = event.url
      this.dispatchEvent(new CustomEvent(INTERVIEW_CHANGE_EVENT, { bubbles: true, composed: true, detail: { field: "url", event } }))
    }
    this.dispatchEvent(new CustomEvent(INTERVIEW_CHANGE_EVENT, { bubbles: true, composed: true, detail: { field: "transcript", event, text } }))
    this.exchangesShown = this.showExchanges()
  }

  /** The file changed what the summary shows: shown there, and told to the host. */
  private fileChangedEvent(): void {
    this.render()
    this.dispatchEvent(new CustomEvent(INTERVIEW_CHANGE_EVENT, { bubbles: true, composed: true, detail: { field: "file", event: this.current } }))
  }

  /** Puts a transcript read from a file or an address in the text, as an edit of the author's. */
  private async take(json: unknown): Promise<void> {
    if (typeof json !== "object" || json === null || !Array.isArray((json as { segments?: unknown }).segments)) {
      this.note(this.messages.notATranscript, "error")
      return
    }
    // The file replaces the text, and what it says of the interview is what the summary then shows; what the summary has that it does not say stays.
    const event = this.current
    if (event && this.applyFileToEvent(json as Record<string, unknown>, false)) this.fileChangedEvent()
    const text = InterviewEditorElement.pretty(event ? InterviewEditorElement.withEventFields(json as Record<string, unknown>, event) : json)
    await this.loadFileEditor(text).then(editor => editor.replaceText(text, false), () => undefined)
    this.shownFor = this.current
    this.note(undefined)
    this.onEdited(text)
  }

  private async importFromFile(file: File): Promise<void> {
    try {
      const text = await file.text()
      let json: unknown
      try {
        json = JSON.parse(text)
      } catch {
        json = undefined
      }
      const hints = this.importHints()
      if (this.isQuestionnaire(json)) {
        await this.takeQuestionnaire(json ?? text, file.name)
        return
      }
      // A file that is not ours (a transcript out of a recording tool, subtitles, a text with a name before each turn) is read as best it can be.
      if (typeof json !== "object" || json === null) {
        const { InterviewImport } = await import("../engine/persistence/interviewImport.js")
        const imported = InterviewImport.parse(text, hints)
        json = imported && { ...imported, transcription: { note: `Imported from ${file.name}: who speaks and when are as the file gave them, to be checked.` } }
      }
      if (json === undefined) this.note(this.messages.notATranscript, "error")
      else await this.take(json)
    } catch {
      this.note(this.messages.loadFailed, "error")
    }
  }

  /** Who the interview is held by and with, for an import to name its speakers. */
  private importHints(): { by: string[], witnesses: { id: string, label: string }[] } {
    const event = this.current
    const held = [event?.interviewOf].flat().filter((id): id is string => typeof id === "string")
    return {
      by: (event?.by ?? []).map(agent => InterviewEditorElement.byText([agent])).filter(name => name !== ""),
      witnesses: this.options.filter(witness => held.length === 0 || held.includes(witness.id))
    }
  }

  /** Whether what was loaded is to be read as a filled questionnaire: the interview is held through one, and it is not a transcript of ours. */
  private isQuestionnaire(json: unknown): boolean {
    const ours = typeof json === "object" && json !== null && Array.isArray((json as { segments?: unknown }).segments)
    return this.current?.medium === "questionnaire" && !ours
  }

  /** A questionnaire the witness filled in, each field a question and its answer whatever the questionnaire (see QuestionnaireImport). */
  private async takeQuestionnaire(content: unknown, name: string): Promise<void> {
    const [{ QuestionnaireImport }, { QuestionnaireTemplates }] = await Promise.all([import("../engine/persistence/QuestionnaireImport.js"), import("../engine/questionnaire/QuestionnaireTemplate.js")])
    // The questionnaire it is filled in on tells where each printed question ends and its answer begins.
    const known = this.current ? await this.transcriptJson(this.current) : undefined
    const named = known?.questionnaire?.id
    const template = named ? await QuestionnaireTemplates.load(named) : undefined
    const imported = QuestionnaireImport.parse(content, this.importHints(), template)
    if (!imported) {
      this.note(this.messages.notAQuestionnaire, "error")
      return
    }
    await this.take({ ...imported, transcription: { method: "manual", note: `Imported from ${name}: one question and its answer per field, as the witness filled it in.` } })
  }

  private async importFromUrl(value: string): Promise<void> {
    try {
      const href = new URL(value, this.base ?? location.href).href
      const json = await SightingFetch.json(href)
      if (this.isQuestionnaire(json)) await this.takeQuestionnaire(json, href.split("/").pop() ?? href)
      else await this.take(json)
    } catch {
      this.note(this.messages.loadFailed, "error")
    }
  }

  /** The transcript as a file, named as the interview's address names it. */
  private save(): void {
    const text = this.fileEditor?.text ?? this.text
    if (text === undefined) return
    const name = (this.current?.url ?? "").split("/").pop() || `${this.current?.id ?? "interview"}.json`
    const url = URL.createObjectURL(new Blob([text], { type: "application/json" }))
    const link = document.createElement("a")
    link.href = url
    link.download = name
    link.click()
    URL.revokeObjectURL(url)
  }
}

export function register(): void {
  registerInterview()
  registerInputFile()
  if (!customElements.get(INTERVIEW_EDITOR_ELEMENT_NAME)) customElements.define(INTERVIEW_EDITOR_ELEMENT_NAME, InterviewEditorElement)
}
