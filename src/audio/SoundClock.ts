/**
 * The instant a sound is played at, on its context's own timeline.
 *
 * To the reader's speakers, that is the context's own currentTime: what is asked is heard now. Into a film (see VideoExport), the context is
 * an OfflineAudioContext rendered once, after every frame has been drawn: its currentTime stays at 0 until then, and every change asked
 * "now" would land at the film's first instant. So a film's context is told, frame by frame, the instant of the frame being drawn, and
 * every change is scheduled there instead: the sound is laid out ahead on the timeline, and rendered in one pass. This is what lets a
 * browser with no OfflineAudioContext.suspend (Firefox) make a film with its sound, and every browser the same one.
 *
 * Only what would be heard at once on a running context has to be scheduled: a node's value set where it is made is its value from the
 * start, which on a film's timeline is where it is first heard. What changes later, what stops, and what is taken apart once it has been
 * heard, goes through here.
 */
export class SoundClock {

  /** The instant of the frame being drawn, by film context. */
  private static readonly films = new WeakMap<BaseAudioContext, number>()

  /** Now, on `context`'s timeline: the frame being drawn in a film, the context's own time otherwise. */
  static now(context: BaseAudioContext): number {
    return SoundClock.films.get(context) ?? context.currentTime
  }

  /** Whether `context` is a film's, laid out ahead rather than heard as it goes. */
  static isFilm(context: BaseAudioContext): boolean {
    return SoundClock.films.has(context)
  }

  /** Tells a film's `context` the instant of the frame now drawn, in seconds from its start; undefined when the film is done. */
  static film(context: BaseAudioContext, atS: number | undefined): void {
    if (atS === undefined) SoundClock.films.delete(context)
    else SoundClock.films.set(context, atS)
  }

  /** Sets `param` to `value` from now: at once to the reader's speakers, at the frame's instant in a film. */
  static set(context: BaseAudioContext, param: AudioParam, value: number): void {
    if (SoundClock.isFilm(context)) param.setValueAtTime(value, SoundClock.now(context))
    else param.value = value
  }

  /**
   * Stops `sources` at `atS` and takes `nodes` apart once they have: in a film, the graph is taken apart as it is rendered, not as it is
   * laid out, or the sound would be gone from the whole of it.
   */
  static stopThen(sources: readonly AudioScheduledSourceNode[], nodes: readonly AudioNode[], atS: number): void {
    let left = sources.length
    const takeApart = () => {
      for (const node of nodes) node.disconnect()
    }
    if (left === 0) return takeApart()
    for (const source of sources) {
      source.onended = () => {
        source.disconnect()
        if (--left === 0) takeApart()
      }
      try {
        source.stop(atS)
      } catch {
        // Already stopped.
        source.onended = null
        source.disconnect()
        if (--left === 0) takeApart()
      }
    }
  }
}
