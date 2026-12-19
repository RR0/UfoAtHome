/**
 * The editors' pictograms: 16 px, drawn with a 1.7 stroke in the text's own colour, so they read on a light panel and a dark one alike
 * and follow a button's state (hover, disabled) as its label does. No emoji: a system draws those in its own colours, at its own size
 * and weight, and two systems never draw one alike (see the design handoff, §1.6).
 *
 * Each icon is markup to put in a button that has an `aria-label` or a `title` of its own: the drawing says nothing to whoever reads
 * the page aloud.
 */
export class Icons {
  private static draw(paths: string, fill = "none"): string {
    return `<svg class="icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="${fill}" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`
  }

  static readonly TRASH = Icons.draw(`<path d="M2.5 4.5h11"/><path d="M6 4.5V3h4v1.5"/><path d="M4 4.5l.7 9h6.6l.7-9"/><path d="M6.8 7v4.5M9.2 7v4.5"/>`)
  /** Turns the view toward what is picked. */
  static readonly TARGET = Icons.draw(`<circle cx="8" cy="8" r="5"/><circle cx="8" cy="8" r="1.6"/><path d="M8 1v2.2M8 12.8V15M1 8h2.2M12.8 8H15"/>`)
  static readonly PLAY = Icons.draw(`<path d="M5 3.2v9.6L12.6 8z"/>`, "currentColor")
  static readonly PAUSE = Icons.draw(`<path d="M5.5 3.5v9M10.5 3.5v9"/>`)
  static readonly RECORD = Icons.draw(`<circle cx="8" cy="8" r="4.2" fill="var(--error, #d93025)" stroke="none"/>`)
  static readonly STOP = Icons.draw(`<rect x="4" y="4" width="8" height="8" rx="1.2"/>`, "currentColor")
  /** To the keyframe or the moment before, or after. */
  static readonly PREVIOUS_MARK = Icons.draw(`<path d="M6.5 4 2.5 8l4 4"/><path d="M11 5.2 13.8 8 11 10.8 8.2 8z"/>`)
  static readonly NEXT_MARK = Icons.draw(`<path d="M9.5 4l4 4-4 4"/><path d="M5 5.2 7.8 8 5 10.8 2.2 8z"/>`)
  static readonly CLOSE = Icons.draw(`<path d="M4 4l8 8M12 4l-8 8"/>`)
  static readonly PLUS = Icons.draw(`<path d="M8 3v10M3 8h10"/>`)
  /** One sheet over another: what cloning an event of a case does (see CaseEditorElement). */
  static readonly COPY = Icons.draw(`<rect x="5.5" y="5.5" width="8" height="8" rx="1.3"/><path d="M10.5 3.2h-7a1.3 1.3 0 0 0-1.3 1.3v7"/>`)
  /** The history of a case: its events in the order of time. */
  /** A case: what holds its events, the history of them shown or put away. */
  static readonly FOLDER = Icons.draw(`<path d="M1.8 4.2a1 1 0 0 1 1-1h3.4l1.5 1.6h5.5a1 1 0 0 1 1 1v6.9a1 1 0 0 1-1 1H2.8a1 1 0 0 1-1-1z"/>`)
  /** The analysis of a case: what bears on all of it (see CaseAnalysisElement). */
  static readonly ANALYSIS = Icons.draw(`<path d="M2.5 13.5h11"/><path d="M4.5 11V8M7.5 11V4.5M10.5 11V6.5"/>`)
  static readonly CLOCK = Icons.draw(`<circle cx="8" cy="8" r="6"/><path d="M8 4.6V8l2.4 1.6"/>`)
  /** An interview, on the rail of a case's events: what was said, in a bubble. */
  static readonly INTERVIEW = Icons.draw(`<path d="M13.3 9.2a1.6 1.6 0 0 1-1.6 1.6H6.2L3 13.4V4.4a1.6 1.6 0 0 1 1.6-1.6h7.1a1.6 1.6 0 0 1 1.6 1.6z"/><path d="M5.8 6.1h5.1M5.8 8.4h3.2"/>`)
  /** Shut and open padlocks: an event frozen, and one that can be (see CaseEventJson.sealed). */
  static readonly LOCK = Icons.draw(`<rect x="3.2" y="7.2" width="9.6" height="6.4" rx="1.4"/><path d="M5.6 7.2V5.4a2.4 2.4 0 0 1 4.8 0v1.8"/>`)
  static readonly LOCK_OPEN = Icons.draw(`<rect x="3.2" y="7.2" width="9.6" height="6.4" rx="1.4"/><path d="M5.6 7.2V5.4a2.4 2.4 0 0 1 4.6-.7"/>`)
  /** What the sky held at that hour, shown on demand: a meteor, a comet, a new star, a satellite, a fireball. */
  static readonly METEOR = Icons.draw(`<path d="M2.5 2.5l7 7"/><path d="M5.5 2.5l5 5"/><circle cx="11.5" cy="11.5" r="2"/>`)
  static readonly COMET = Icons.draw(`<circle cx="11" cy="11" r="2.4"/><path d="M9.3 9.3 2.5 2.5M9 11.2 3 7M11.2 9 7 3"/>`)
  static readonly STAR = Icons.draw(`<path d="M8 2.2l1.7 3.6 3.9.5-2.9 2.7.8 3.9L8 11l-3.5 1.9.8-3.9-2.9-2.7 3.9-.5z"/>`)
  static readonly SATELLITE = Icons.draw(`<rect x="6.3" y="6.3" width="3.4" height="3.4" transform="rotate(45 8 8)"/><path d="M5.4 5.4 3 3M10.6 10.6 13 13"/><path d="M1.8 4.2 4.2 1.8M11.8 14.2l2.4-2.4"/><path d="M10.5 3.5a3 3 0 0 1 2 2"/>`)
  static readonly FIREBALL = Icons.draw(`<circle cx="10.5" cy="10.5" r="2.6"/><path d="M8.6 8.6 3 3M8 10.6 4.5 8.5M10.6 8 8.5 4.5"/>`)

  /** The editor's groups, one each, on their tabs: what a tab still says when it has no room left for its name. */
  static readonly SUMMARY = Icons.draw(`<rect x="3" y="2" width="10" height="12" rx="1.5"/><path d="M5.5 5.5h5M5.5 8h5M5.5 10.5h3"/>`)
  static readonly WITNESS = Icons.draw(`<circle cx="8" cy="5" r="2.6"/><path d="M2.8 14c.6-3 2.6-4.6 5.2-4.6s4.6 1.6 5.2 4.6"/>`)
  static readonly LOCATION = Icons.draw(`<path d="M8 14.3s4.5-4.3 4.5-7.8a4.5 4.5 0 0 0-9 0c0 3.5 4.5 7.8 4.5 7.8z"/><circle cx="8" cy="6.5" r="1.6"/>`)
  static readonly DATE = Icons.draw(`<rect x="2.3" y="3.3" width="11.4" height="10.4" rx="1.5"/><path d="M2.3 6.6h11.4M5.3 1.8v2.8M10.7 1.8v2.8"/>`)
  static readonly ENVIRONMENT = Icons.draw(`<path d="M1.5 14h13"/><path d="M2.8 14V8.3L6.3 5.5l3.5 2.8V14"/><path d="M12.2 14V9.4"/><circle cx="12.2" cy="7.4" r="2.1"/>`)
  static readonly SKY = Icons.draw(`<path d="M4.6 12.5h7a2.6 2.6 0 0 0 .3-5.2 3.8 3.8 0 0 0-7.3-.6 2.9 2.9 0 0 0 0 5.8z"/>`)
  static readonly PHENOMENON = Icons.draw(`<ellipse cx="8" cy="9" rx="6.3" ry="2.1"/><path d="M4.6 7.8a3.4 3.4 0 0 1 6.8 0"/><path d="M5 13.4l.6-1.4M11 13.4l-.6-1.4M8 14v-1.4"/>`)
  static readonly SOUND = Icons.draw(`<path d="M2.5 6.2h2.3L8 3.5v9L4.8 9.8H2.5z"/><path d="M10.5 6a2.8 2.8 0 0 1 0 4M12.3 4.2a5.4 5.4 0 0 1 0 7.6"/>`)
  static readonly PICTURES = Icons.draw(`<rect x="2" y="3" width="12" height="10" rx="1.5"/><circle cx="5.8" cy="6.4" r="1.2"/><path d="M2.5 12l3.8-3.6 2.4 2.2 2.2-1.8 2.6 2.5"/>`)
  static readonly FILES = Icons.draw(`<path d="M4 1.8h5.2L12.5 5v9.2H4z"/><path d="M9 1.8V5.2h3.5"/>`)

  /** The parts of the Sky group and of the Phenomenon group, on their tabs (dicté 2026-11-21 : « onglets avec icônes »). */
  static readonly RAIN = Icons.draw(`<path d="M4.6 9.3h6.6a2.3 2.3 0 0 0 .3-4.6 3.4 3.4 0 0 0-6.5-.5 2.6 2.6 0 0 0-.4 5.1z"/><path d="M5.6 11.3l-.8 2.2M8.3 11.3l-.8 2.2M11 11.3l-.8 2.2"/>`)
  static readonly WIND = Icons.draw(`<path d="M2 6.2h8.3a2 2 0 1 0-2-2"/><path d="M2 9.6h10.3a1.9 1.9 0 1 1-1.9 1.9"/><path d="M2 13h4.5"/>`)
  static readonly AIRCRAFT = Icons.draw(`<path d="M8 1.8c.6 0 .9.8.9 1.8v3l5.1 2.9v1.3L8.9 9.4v2.8l1.6 1.2v1.1L8 13.8l-2.5.7v-1.1l1.6-1.2V9.4L2 10.8V9.5l5.1-2.9v-3c0-1 .3-1.8.9-1.8z"/>`)
  static readonly LANTERN = Icons.draw(`<path d="M5.2 4.6h5.6l-.9 7.2H6.1z"/><path d="M6.5 4.6V3h3v1.6"/><path d="M8 11.8v2.4"/><path d="M8 7.2c.7.6.7 1.5 0 2.1-.7-.6-.7-1.5 0-2.1z"/>`)
  static readonly BIRD = Icons.draw(`<path d="M1.8 7.8c2-1.8 4-1.6 6.2.9 2.2-2.5 4.2-2.7 6.2-.9"/>`)
  static readonly BALLOON = Icons.draw(`<path d="M8 1.8c2.6 0 4.3 2 4.3 4.4 0 2.7-2.3 4.8-4.3 5.6-2-.8-4.3-2.9-4.3-5.6 0-2.4 1.7-4.4 4.3-4.4z"/><path d="M8 11.8c-.6 1-.2 1.6.4 2.4"/>`)
  static readonly AIRSHIP = Icons.draw(`<ellipse cx="7.4" cy="6.8" rx="5.6" ry="2.9"/><path d="M12.4 5.4 14.6 3.8v6l-2.2-1.6"/><path d="M6 9.7h2.8v1.6H6z"/>`)
  static readonly KITE = Icons.draw(`<path d="M8.6 1.6 13 5.4 8.6 10.6 4.2 5.4z"/><path d="M8.6 1.6v9M4.2 5.4H13"/><path d="M8.6 10.6c-.8 1.1.4 1.6-.2 2.6s-1.4 1.3-1.2 2.2"/>`)
  /** A curtain of rays, folded. */
  static readonly AURORA = Icons.draw(`<path d="M1.8 6.2c2-2.2 4.2.8 6.2-1.2s4.2.8 6.2-1.2"/><path d="M3.6 6v5.6M6.4 6v7M9.4 5.2v6.2M12.2 4.6v5"/>`)
  static readonly DRONE = Icons.draw(`<rect x="6" y="6.5" width="4" height="3" rx=".8"/><path d="M6 7 3.8 4.8M10 7l2.2-2.2M6 9l-2.2 2.2M10 9l2.2 2.2"/><path d="M2 4.8h3.6M10.4 4.8H14M2 11.2h3.6M10.4 11.2H14"/>`)
  static readonly LAUNCH = Icons.draw(`<path d="M8 1.8c2 1.6 3 3.9 3 6.6V11H5V8.4c0-2.7 1-5 3-6.6z"/><path d="M5 9.2 3.2 11v2.2L5 12M11 9.2l1.8 1.8v2.2L11 12"/><path d="M7 13.2 8 15l1-1.8"/><circle cx="8" cy="6.5" r="1.1"/>`)
  /** Two beams fanned up from a lamp, a patch where each meets the clouds. */
  static readonly SEARCHLIGHT = Icons.draw(`<path d="M7.2 12.2 4 4.2M8.8 12.2 12 4.2"/><ellipse cx="3.6" cy="3.2" rx="1.8" ry=".8"/><ellipse cx="12.4" cy="3.2" rx="1.8" ry=".8"/><path d="M6 12.4h4v1.8H6z"/>`)
  static readonly BEAM = Icons.draw(`<path d="M7.4 12.6 4.2 2M8.6 12.6 11.8 2"/><path d="M6.2 12.6h3.6v1.8H6.2z"/>`)
  static readonly SHAPES = Icons.draw(`<circle cx="5.6" cy="6" r="3.2"/><rect x="8.2" y="8.2" width="5.8" height="5.8" rx="1"/>`)
  static readonly BODIES = Icons.draw(`<path d="M8 1.8 13.5 4.8v6.4L8 14.2 2.5 11.2V4.8z"/><path d="M2.5 4.8 8 7.8l5.5-3M8 7.8v6.4"/>`)

  /** The sections of the groups, in the index beside the render, which is folded to them where it is narrow (dicté 2026-11-21). */
  static readonly ID_CARD = Icons.draw(`<rect x="2" y="3.5" width="12" height="9" rx="1.5"/><circle cx="5.8" cy="7.2" r="1.4"/><path d="M3.8 10.8c.4-1.1 1.1-1.6 2-1.6s1.6.5 2 1.6M9.5 6.5h3M9.5 9h2.5"/>`)
  static readonly STRANGE = Icons.draw(`<circle cx="8" cy="8" r="6"/><path d="M6.3 6.3a1.8 1.8 0 1 1 2.5 1.7c-.5.2-.8.6-.8 1.1v.4"/><path d="M8 11.6v.1"/>`)
  static readonly EYE = Icons.draw(`<path d="M1.5 8s2.4-4.3 6.5-4.3S14.5 8 14.5 8 12.1 12.3 8 12.3 1.5 8 1.5 8z"/><circle cx="8" cy="8" r="2"/>`)
  static readonly PERCEPTION = Icons.draw(`<circle cx="8" cy="8" r="2"/><path d="M8 2v2M8 12v2M2 8h2M12 8h2M3.8 3.8l1.4 1.4M10.8 10.8l1.4 1.4M3.8 12.2l1.4-1.4M10.8 5.2l1.4-1.4"/>`)
  static readonly GAUGE = Icons.draw(`<path d="M2.5 11a5.5 5.5 0 0 1 11 0"/><path d="M8 11l2.6-3.2"/><circle cx="8" cy="11" r=".9"/>`)
  static readonly HAZE = Icons.draw(`<path d="M2 5.5h12M3.5 8.5h9M2 11.5h12"/>`)
  static readonly MOON = Icons.draw(`<path d="M10.8 2.6a5.6 5.6 0 1 0 2.6 9.6 4.6 4.6 0 0 1-2.6-9.6z"/>`)
  static readonly SLIDERS = Icons.draw(`<path d="M2.5 4h11M2.5 8h11M2.5 12h11"/><circle cx="6" cy="4" r="1.3" fill="var(--ground-raised, Canvas)"/><circle cx="10.5" cy="8" r="1.3" fill="var(--ground-raised, Canvas)"/><circle cx="5" cy="12" r="1.3" fill="var(--ground-raised, Canvas)"/>`)
  static readonly GLOBE = Icons.draw(`<circle cx="8" cy="8" r="6"/><path d="M2 8h12M8 2c1.8 1.7 2.6 3.7 2.6 6S9.8 12.3 8 14M8 2C6.2 3.7 5.4 5.7 5.4 8s.8 4.3 2.6 6"/>`)
  static readonly GAZE = Icons.draw(`<circle cx="8" cy="8" r="6"/><path d="M10.6 5.4 9 9 5.4 10.6 7 7z"/>`)
  static readonly EVENTS = Icons.draw(`<path d="M2 8h12"/><circle cx="4" cy="8" r="1.4"/><circle cx="8.5" cy="8" r="1.4"/><circle cx="12.5" cy="8" r="1.4"/>`)
  static readonly TOWN = Icons.draw(`<path d="M1.5 13.5h13"/><path d="M3 13.5V9l2.5-2L8 9v4.5"/><path d="M10 13.5v-6h3.5v6"/>`)
  static readonly FLAG = Icons.draw(`<path d="M4 14V2.5"/><path d="M4 3h7.5l-1.8 2.6L11.5 8.2H4"/>`)
  static readonly MIC = Icons.draw(`<rect x="6" y="2" width="4" height="7.5" rx="2"/><path d="M3.8 7.8a4.2 4.2 0 0 0 8.4 0M8 12v2"/>`)
  static readonly CAMERA = Icons.draw(`<path d="M2 5.5h2.6l1.2-1.8h4.4l1.2 1.8H14V13H2z"/><circle cx="8" cy="9" r="2.3"/>`)
  static readonly LANDMARK = Icons.draw(`<path d="M1.5 13.5 6 5l3 5.2 1.6-2.4 3.9 5.7z"/>`)
  static readonly GHOST = Icons.draw(`<path d="M8 2.2 13 5.1v5.8L8 13.8 3 10.9V5.1z"/>`)
  static readonly TRACE = Icons.draw(`<path d="M2.5 12.5c2-4 4-1 6-4s3.5-3 5-5"/><circle cx="2.5" cy="12.5" r="1"/><circle cx="13.5" cy="3.5" r="1"/>`)
  static readonly APPEARANCE = Icons.draw(`<path d="M8 2l1.5 4.5L14 8l-4.5 1.5L8 14l-1.5-4.5L2 8l4.5-1.5z"/>`)
  static readonly RULER = Icons.draw(`<rect x="1.8" y="5.5" width="12.4" height="5" rx="1"/><path d="M4.5 5.5v2M7 5.5v2.6M9.5 5.5v2M12 5.5v2.6"/>`)
  static readonly PATH = Icons.draw(`<path d="M2.5 12C4 6 9 3.5 13 4"/><path d="M10.5 2.3 13 4l-2 2.3"/>`)
  static readonly IDEA = Icons.draw(`<path d="M5.5 10.5a4 4 0 1 1 5 0c-.6.5-.9 1-.9 1.6v.4H6.4v-.4c0-.6-.3-1.1-.9-1.6z"/><path d="M6.5 14.2h3"/>`)

  /**
   * The pictogram of a section, by the key its `data-icon` gives, else the id of its title (or of what names it), else its own id; none
   * for a section it does not know, which the index then marks with its title's first letter.
   */
  static section(key: string): string | undefined {
    return ({
      "label-section-identity": Icons.ID_CARD, "label-section-profile": Icons.WITNESS, "label-section-testimony": Icons.INTERVIEW,
      "strangeness-section": Icons.STRANGE, "label-section-vision": Icons.EYE, "label-section-perception": Icons.PERCEPTION,
      "witness-conditions": Icons.GAUGE, "viewing-conditions": Icons.HAZE, "moon-gauge": Icons.MOON, "error-parameters": Icons.SLIDERS,
      "label-section-coordinates": Icons.GLOBE, "label-section-gaze": Icons.GAZE, "label-section-events": Icons.EVENTS,
      "label-section-night-sky": Icons.STAR, "around-section": Icons.TOWN, "crops-section": Icons.ENVIRONMENT, "label-section-survey": Icons.ENVIRONMENT,
      "label-section-period": Icons.DATE, "label-milestones": Icons.FLAG, "label-section-heard": Icons.SOUND,
      "label-section-sound-recording": Icons.MIC, "label-section-picture": Icons.PICTURES, "label-section-pose": Icons.CAMERA,
      "label-reference-landmarks": Icons.LANDMARK, "label-reference-ghosts": Icons.GHOST, "label-trace-import": Icons.TRACE,
      "label-section-appearance": Icons.APPEARANCE, "label-section-size": Icons.RULER, "label-section-path": Icons.PATH,
      "label-section-phenomenon-events": Icons.EVENTS, "label-section-bodies-events": Icons.EVENTS, "candidates": Icons.IDEA
    } as Record<string, string>)[key]
  }

  /** The pictogram of a part of a group, by the id of its panel; none for a part it does not know (one a module adds, say). */
  static part(panelId: string): string | undefined {
    return ({
      "weather-precipitation": Icons.RAIN, "weather-clouds": Icons.SKY, "weather-wind": Icons.WIND, "weather-aircraft": Icons.AIRCRAFT,
      "interpretation-lanterns": Icons.LANTERN, "interpretation-birds": Icons.BIRD, "interpretation-drones": Icons.DRONE,
      "interpretation-balloons": Icons.BALLOON, "interpretation-airships": Icons.AIRSHIP, "interpretation-kites": Icons.KITE,
      "sky-event-launches": Icons.LAUNCH, "sky-event-beams": Icons.BEAM, "sky-event-searchlights": Icons.SEARCHLIGHT, "sky-event-reentries": Icons.FIREBALL, "sky-event-auroras": Icons.AURORA,
      "shape-shapes": Icons.SHAPES, "shape-bodies": Icons.BODIES
    } as Record<string, string>)[panelId]
  }

  /** The pictogram an emoji used to stand for, where there is one. */
  private static readonly BY_GLYPH: Readonly<Record<string, string>> = {
    "🗑": Icons.TRASH, "🎯": Icons.TARGET, "+": Icons.PLUS, "✕": Icons.CLOSE, "▶": Icons.PLAY, "⏸": Icons.PAUSE, "⏺": Icons.RECORD, "⏹": Icons.STOP
  }

  /**
   * Puts in `element` the pictogram `glyph` stands for, or `glyph` itself as text when it stands for none. The glyph stays on the
   * element as `data-icon`, so what it shows can still be asked of it.
   */
  static show(element: HTMLElement, glyph: string): void {
    // Shown already: left as it is. Some are set on every frame of a replay (Play/Pause), and an icon written again under the
    // pointer between its press and its release takes the click away (the element pressed is no longer there to be clicked).
    if (element.dataset.icon === glyph && element.firstChild) return
    const icon = Icons.BY_GLYPH[glyph]
    if (icon) element.innerHTML = icon
    else element.textContent = glyph
    element.dataset.icon = glyph
  }

  /** Lays the pictograms out within the buttons that hold them, in a shadow root's style. */
  static readonly CSS = `
.icon { display: block; flex: none; }
button:has(> .icon:only-child) { display: inline-flex; align-items: center; justify-content: center; }
`
}
