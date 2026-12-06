import { describe, expect, test } from "vitest"
import { SoundClock } from "../../src/audio/SoundClock.js"

class FakeParam {
  value = 0
  readonly scheduled: [number, number][] = []

  setValueAtTime(value: number, atS: number): void {
    this.scheduled.push([value, atS])
  }
}

class FakeSource {
  onended: (() => void) | null = null
  stoppedAt?: number
  disconnected = false

  stop(atS: number): void {
    this.stoppedAt = atS
  }

  disconnect(): void {
    this.disconnected = true
  }
}

const contextAt = (currentTime: number) => ({ currentTime }) as unknown as BaseAudioContext

describe("SoundClock", () => {
  test("is the context's own time to the reader's speakers, and sets a value at once", () => {
    const context = contextAt(12)
    const param = new FakeParam()
    expect(SoundClock.now(context)).toBe(12)
    expect(SoundClock.isFilm(context)).toBe(false)
    SoundClock.set(context, param as unknown as AudioParam, 0.5)
    expect(param.value).toBe(0.5)
    expect(param.scheduled).toEqual([])
  })

  test("is the frame being drawn in a film, where a value is scheduled at it, until the film is done", () => {
    // An offline context's own time stays at 0 until it is rendered, after the last frame.
    const context = contextAt(0)
    const param = new FakeParam()
    SoundClock.film(context, 2.5)
    expect(SoundClock.now(context)).toBe(2.5)
    SoundClock.set(context, param as unknown as AudioParam, 0.5)
    expect(param.value).toBe(0)
    expect(param.scheduled).toEqual([[0.5, 2.5]])
    SoundClock.film(context, undefined)
    expect(SoundClock.now(context)).toBe(0)
    expect(SoundClock.isFilm(context)).toBe(false)
  })

  test("takes the nodes apart only once every source has ended, not when it is asked to stop", () => {
    const sources = [new FakeSource(), new FakeSource()]
    const node = new FakeSource()
    SoundClock.stopThen(sources as unknown as AudioScheduledSourceNode[], [node as unknown as AudioNode], 3)
    expect(sources.map(source => source.stoppedAt)).toEqual([3, 3])
    expect(node.disconnected).toBe(false)
    sources[0].onended?.()
    expect(node.disconnected).toBe(false)
    sources[1].onended?.()
    expect(node.disconnected).toBe(true)
  })
})
