import { Messages } from "../../i18n/MessageCatalog.js"
import type { CaseExportMessages } from "./CaseExportMessages.js"
import type { ReadingSensitivityMessages } from "./ReadingSensitivityMessages.js"
import type { MediaMetadataMessages } from "./MediaMetadataMessages.js"
import type { VideoAnalysisMessages } from "./VideoAnalysisMessages.js"
import type { HvsMessages } from "./HvsMessages.js"
import type { ScenarioSweepMessages } from "./ScenarioSweepMessages.js"
import type { UfoMessages } from "./UfoMessages.js"
import type { SightingEditorMessages } from "./SightingEditorMessages.js"
import type { SightingMessages } from "./SightingMessages.js"
import type { CaseMessages } from "./CaseMessages.js"
import type { UfoAtHomeMessages } from "./UfoAtHomeMessages.js"
import type { TagNames } from "./TagNames.js"
import type { SceneNames } from "./SceneNames.js"
import type { CloudEditorMessages } from "./CloudEditorMessages.js"
import type { BodyEditorMessages } from "./BodyEditorMessages.js"
import type { CaseEditorMessages } from "./CaseEditorMessages.js"
import type { InterviewMessages } from "./InterviewMessages.js"
import type { ShareMessages } from "./ShareMessages.js"

export const UFO_SUPPORTED_LANGUAGES = ["en", "fr", "es", "it"] as const
export type UfoLanguage = (typeof UFO_SUPPORTED_LANGUAGES)[number]

/** Lazy-loaded so a page rendering in the fallback language (en, already baked into the
 * template's default text) never downloads the other language's messages module. */
const loaders: Record<UfoLanguage, () => Promise<UfoMessages>> = {
  en: () => import("./UfoMessages_en.js").then(m => m.ufoMessages_en),
  fr: () => import("./UfoMessages_fr.js").then(m => m.ufoMessages_fr),
  es: () => import("./UfoMessages_es.js").then(m => m.ufoMessages_es),
  it: () => import("./UfoMessages_it.js").then(m => m.ufoMessages_it)
}

/** The texts of Ufo, one chunk per language (see MessageCatalog). */
export const UFO_MESSAGES = Messages.catalog<UfoMessages>(loaders)

export function loadUfoMessages(language: UfoLanguage): Promise<UfoMessages> {
  return UFO_MESSAGES.load(language)
}

const recorderLoaders: Record<UfoLanguage, () => Promise<SightingEditorMessages>> = {
  en: () => import("./SightingEditorMessages_en.js").then(m => m.sightingEditorMessages_en),
  fr: () => import("./SightingEditorMessages_fr.js").then(m => m.sightingEditorMessages_fr),
  es: () => import("./SightingEditorMessages_es.js").then(m => m.sightingEditorMessages_es),
  it: () => import("./SightingEditorMessages_it.js").then(m => m.sightingEditorMessages_it)
}

/** The texts of SightingEditor, one chunk per language (see MessageCatalog). */
export const SIGHTING_EDITOR_MESSAGES = Messages.catalog<SightingEditorMessages>(recorderLoaders)

export function loadSightingEditorMessages(language: UfoLanguage): Promise<SightingEditorMessages> {
  return SIGHTING_EDITOR_MESSAGES.load(language)
}

const sightingLoaders: Record<UfoLanguage, () => Promise<SightingMessages>> = {
  en: () => import("./SightingMessages_en.js").then(m => m.sightingMessages_en),
  fr: () => import("./SightingMessages_fr.js").then(m => m.sightingMessages_fr),
  es: () => import("./SightingMessages_es.js").then(m => m.sightingMessages_es),
  it: () => import("./SightingMessages_it.js").then(m => m.sightingMessages_it)
}

/** The texts of Sighting, one chunk per language (see MessageCatalog). */
export const SIGHTING_MESSAGES = Messages.catalog<SightingMessages>(sightingLoaders)

export function loadSightingMessages(language: UfoLanguage): Promise<SightingMessages> {
  return SIGHTING_MESSAGES.load(language)
}

const caseLoaders: Record<UfoLanguage, () => Promise<CaseMessages>> = {
  en: () => import("./CaseMessages_en.js").then(m => m.caseMessages_en),
  fr: () => import("./CaseMessages_fr.js").then(m => m.caseMessages_fr),
  es: () => import("./CaseMessages_es.js").then(m => m.caseMessages_es),
  it: () => import("./CaseMessages_it.js").then(m => m.caseMessages_it)
}

/** The texts of the case reader, one chunk per language (see MessageCatalog). */
export const CASE_MESSAGES = Messages.catalog<CaseMessages>(caseLoaders)

export function loadCaseMessages(language: UfoLanguage): Promise<CaseMessages> {
  return CASE_MESSAGES.load(language)
}

const ufoAtHomeLoaders: Record<UfoLanguage, () => Promise<UfoAtHomeMessages>> = {
  en: () => import("./UfoAtHomeMessages_en.js").then(m => m.ufoAtHomeMessages_en),
  fr: () => import("./UfoAtHomeMessages_fr.js").then(m => m.ufoAtHomeMessages_fr),
  es: () => import("./UfoAtHomeMessages_es.js").then(m => m.ufoAtHomeMessages_es),
  it: () => import("./UfoAtHomeMessages_it.js").then(m => m.ufoAtHomeMessages_it)
}

/** The texts of the application element, one chunk per language (see MessageCatalog). */
export const UFOATHOME_MESSAGES = Messages.catalog<UfoAtHomeMessages>(ufoAtHomeLoaders)

export function loadUfoAtHomeMessages(language: UfoLanguage): Promise<UfoAtHomeMessages> {
  return UFOATHOME_MESSAGES.load(language)
}

const shareLoaders: Record<UfoLanguage, () => Promise<ShareMessages>> = {
  en: () => import("./ShareMessages_en.js").then(m => m.shareMessages_en),
  fr: () => import("./ShareMessages_fr.js").then(m => m.shareMessages_fr),
  es: () => import("./ShareMessages_es.js").then(m => m.shareMessages_es),
  it: () => import("./ShareMessages_it.js").then(m => m.shareMessages_it)
}

/** The texts of Share, one chunk per language (see MessageCatalog). */
export const SHARE_MESSAGES = Messages.catalog<ShareMessages>(shareLoaders)

export function loadShareMessages(language: UfoLanguage): Promise<ShareMessages> {
  return SHARE_MESSAGES.load(language)
}

/**
 * What tags are called in `language` — empty for English, which is the language they are stored
 * in and therefore already shown in (see TagNames).
 *
 * Lazy like the message modules above, and for the same reason: a page reading in English never
 * downloads a dictionary that would only map every term onto itself.
 */
export function loadTagNames(language: UfoLanguage): Promise<TagNames> {
  switch (language) {
    case "fr": return import("./TagNames_fr.js").then(m => m.tagNames_fr)
    case "es": return import("./TagNames_es.js").then(m => m.tagNames_es)
    case "it": return import("./TagNames_it.js").then(m => m.tagNames_it)
    default: return Promise.resolve({})
  }
}

const bodyEditorLoaders: Record<UfoLanguage, () => Promise<BodyEditorMessages>> = {
  en: () => import("./BodyEditorMessages_en.js").then(m => m.bodyEditorMessages_en),
  fr: () => import("./BodyEditorMessages_fr.js").then(m => m.bodyEditorMessages_fr),
  es: () => import("./BodyEditorMessages_es.js").then(m => m.bodyEditorMessages_es),
  it: () => import("./BodyEditorMessages_it.js").then(m => m.bodyEditorMessages_it)
}





const caseEditorLoaders: Record<UfoLanguage, () => Promise<CaseEditorMessages>> = {
  en: () => import("./CaseEditorMessages_en.js").then(m => m.caseEditorMessages_en),
  fr: () => import("./CaseEditorMessages_fr.js").then(m => m.caseEditorMessages_fr),
  es: () => import("./CaseEditorMessages_es.js").then(m => m.caseEditorMessages_es),
  it: () => import("./CaseEditorMessages_it.js").then(m => m.caseEditorMessages_it)
}

const readingSensitivityLoaders: Record<UfoLanguage, () => Promise<ReadingSensitivityMessages>> = {
  en: () => import("./ReadingSensitivityMessages_en.js").then(m => m.readingSensitivityMessages_en),
  fr: () => import("./ReadingSensitivityMessages_fr.js").then(m => m.readingSensitivityMessages_fr),
  es: () => import("./ReadingSensitivityMessages_es.js").then(m => m.readingSensitivityMessages_es),
  it: () => import("./ReadingSensitivityMessages_it.js").then(m => m.readingSensitivityMessages_it)
}

/** The texts of a reading's sensitivity, shown by the case's player and its editor alike (see ReadingSensitivityElement). */
export const READING_SENSITIVITY_MESSAGES = Messages.catalog<ReadingSensitivityMessages>(readingSensitivityLoaders)

/** The texts of what a picture's or a video's file says of itself (see MediaMetadataElement). */
export const MEDIA_METADATA_MESSAGES = Messages.catalog<MediaMetadataMessages>({
  en: () => import("./MediaMetadataMessages_en.js").then(m => m.mediaMetadataMessages_en),
  fr: () => import("./MediaMetadataMessages_fr.js").then(m => m.mediaMetadataMessages_fr),
  es: () => import("./MediaMetadataMessages_es.js").then(m => m.mediaMetadataMessages_es),
  it: () => import("./MediaMetadataMessages_it.js").then(m => m.mediaMetadataMessages_it)
})

/** The texts of the analysis of a video (see VideoAnalysisElement). */
export const VIDEO_ANALYSIS_MESSAGES = Messages.catalog<VideoAnalysisMessages>({
  en: () => import("./VideoAnalysisMessages_en.js").then(m => m.videoAnalysisMessages_en),
  fr: () => import("./VideoAnalysisMessages_fr.js").then(m => m.videoAnalysisMessages_fr),
  es: () => import("./VideoAnalysisMessages_es.js").then(m => m.videoAnalysisMessages_es),
  it: () => import("./VideoAnalysisMessages_it.js").then(m => m.videoAnalysisMessages_it)
})

const hvsLoaders: Record<UfoLanguage, () => Promise<HvsMessages>> = {
  en: () => import("./HvsMessages_en.js").then(m => m.hvsMessages_en),
  fr: () => import("./HvsMessages_fr.js").then(m => m.hvsMessages_fr),
  es: () => import("./HvsMessages_es.js").then(m => m.hvsMessages_es),
  it: () => import("./HvsMessages_it.js").then(m => m.hvsMessages_it)
}

/** The words of the HVS table (see HvsElement). */
export const HVS_MESSAGES = Messages.catalog<HvsMessages>(hvsLoaders)

const scenarioSweepLoaders: Record<UfoLanguage, () => Promise<ScenarioSweepMessages>> = {
  en: () => import("./ScenarioSweepMessages_en.js").then(m => m.scenarioSweepMessages_en),
  fr: () => import("./ScenarioSweepMessages_fr.js").then(m => m.scenarioSweepMessages_fr),
  es: () => import("./ScenarioSweepMessages_es.js").then(m => m.scenarioSweepMessages_es),
  it: () => import("./ScenarioSweepMessages_it.js").then(m => m.scenarioSweepMessages_it)
}

/** The texts of the sweep of a case's uncertain conditions, in its editor and on the command line (see ScenarioSweepElement, scripts/scenario-sweep.ts). */
export const SCENARIO_SWEEP_MESSAGES = Messages.catalog<ScenarioSweepMessages>(scenarioSweepLoaders)

const caseExportLoaders: Record<UfoLanguage, () => Promise<CaseExportMessages>> = {
  en: () => import("./CaseExportMessages_en.js").then(m => m.caseExportMessages_en),
  fr: () => import("./CaseExportMessages_fr.js").then(m => m.caseExportMessages_fr),
  es: () => import("./CaseExportMessages_es.js").then(m => m.caseExportMessages_es),
  it: () => import("./CaseExportMessages_it.js").then(m => m.caseExportMessages_it)
}

/** The words of the report's export, shown by the case's player and its editor alike (see CaseExportElement). */
export const CASE_EXPORT_MESSAGES = Messages.catalog<CaseExportMessages>(caseExportLoaders)

const interviewLoaders: Record<UfoLanguage, () => Promise<InterviewMessages>> = {
  en: () => import("./InterviewMessages_en.js").then(m => m.interviewMessages_en),
  fr: () => import("./InterviewMessages_fr.js").then(m => m.interviewMessages_fr),
  es: () => import("./InterviewMessages_es.js").then(m => m.interviewMessages_es),
  it: () => import("./InterviewMessages_it.js").then(m => m.interviewMessages_it)
}

/** The texts of Interview, one chunk per language (see MessageCatalog). */
export const INTERVIEW_MESSAGES = Messages.catalog<InterviewMessages>(interviewLoaders)

export function loadInterviewMessages(language: UfoLanguage): Promise<InterviewMessages> {
  return INTERVIEW_MESSAGES.load(language)
}

/** The texts of CaseEditor, one chunk per language (see MessageCatalog). */
export const CASE_EDITOR_MESSAGES = Messages.catalog<CaseEditorMessages>(caseEditorLoaders)

export function loadCaseEditorMessages(language: UfoLanguage): Promise<CaseEditorMessages> {
  return CASE_EDITOR_MESSAGES.load(language)
}

/** The texts of BodyEditor, one chunk per language (see MessageCatalog). */
export const BODY_EDITOR_MESSAGES = Messages.catalog<BodyEditorMessages>(bodyEditorLoaders)

export function loadBodyEditorMessages(language: UfoLanguage): Promise<BodyEditorMessages> {
  return BODY_EDITOR_MESSAGES.load(language)
}

/** What the scene and its catalogues call things, and what it says of them, one chunk per language (see MessageCatalog). */
export const SCENE_NAMES = Messages.catalog<SceneNames>({
  en: () => import("./SceneNames_en.js").then(m => m.sceneNames_en),
  fr: () => import("./SceneNames_fr.js").then(m => m.sceneNames_fr),
  es: () => import("./SceneNames_es.js").then(m => m.sceneNames_es),
  it: () => import("./SceneNames_it.js").then(m => m.sceneNames_it)
})

export function loadSceneNames(language: UfoLanguage): Promise<SceneNames> {
  return SCENE_NAMES.load(language)
}

/** The cloud editor's texts, one chunk per language (see MessageCatalog). */
export const CLOUD_EDITOR_MESSAGES = Messages.catalog<CloudEditorMessages>({
  en: () => import("./CloudEditorMessages_en.js").then(m => m.cloudEditorMessages_en),
  fr: () => import("./CloudEditorMessages_fr.js").then(m => m.cloudEditorMessages_fr),
  es: () => import("./CloudEditorMessages_es.js").then(m => m.cloudEditorMessages_es),
  it: () => import("./CloudEditorMessages_it.js").then(m => m.cloudEditorMessages_it)
})

