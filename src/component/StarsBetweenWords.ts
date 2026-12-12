import { computeBodyPosition, computeMoonPhase, type ObserverGeo } from "../engine/astronomy/CelestialPositions.js"
import { NightSkyBrightness } from "../engine/atmosphere/NightSkyBrightness.js"
import type { ShapeGroupJson } from "../engine/model/Timeline.js"
import type { Sighting } from "../engine/model/Sighting.js"
import type { ShapeAim } from "../engine/shape/Shape.js"
import { StarsBetween, type StarList, type StarsBetweenResult } from "../engine/witness/StarsBetween.js"
import { visibleMagnitudeLimit } from "../render3d/skyColors.js"
import type { SightingLabels } from "./messages/SightingLabels.js"
import type { SceneNaming } from "./messages/SceneNames.js"
import { LightPollutionTrack } from "../engine/atmosphere/LightPollutionTrack.js"

/** One group of lights the witness said something of the stars between, and what that is worth. */
export interface StarsBetweenReading {
  group: ShapeGroupJson
  result: StarsBetweenResult
}

/**
 * What the witness said of the stars between the lights of each group, weighed against the stars that were there (see StarsBetween), and
 * the words that say it: shared by the editor, which says it on its sky line, and the reader, which puts it on a chip. Through the witness's
 * eye, whatever the recording was made with, since it is the witness who saw or did not.
 */
export class StarsBetweenWords {

  /** How many lights a group needs for there to be a space between them. */
  static readonly LIGHTS = 3

  constructor(private readonly m: SightingLabels["starsBetween"], private readonly naming: SceneNaming, private readonly language: string) {
  }

  /** What the readings are stated from: the groups that say something of the stars, their lights' keyframes, and the stars once come. */
  static key(sighting: Sighting, stars: StarList | undefined): string | undefined {
    const timeline = sighting.timeline
    const groups = timeline.allGroups.filter(group => group.starsBetween !== undefined)
    if (groups.length === 0) return undefined
    return JSON.stringify([groups, timeline.toJSON().keyframes, timeline.duration, sighting.lightPollution, sighting.lightPollutionTrack, stars !== undefined])
  }

  /** The readings of every group that says something of the stars between its lights, from `start`, the observation's first instant. */
  static read(sighting: Sighting, stars: StarList | undefined, start: Date, observer: ObserverGeo): StarsBetweenReading[] {
    if (!stars) return []
    const timeline = sighting.timeline
    return timeline.allGroups.flatMap(group => {
      if (group.starsBetween === undefined) return []
      const leaves = timeline.leavesOf(group.id)
      const result = StarsBetween.of({
        said: group.starsBetween,
        aimsAt: t => {
          const aims = leaves.map(id => {
            const shape = timeline.getSeenShapeAt(t, id)
            return shape && shape.transparency < 1 ? shape.aim : undefined
          })
          return aims.every(aim => aim !== undefined) ? aims as ShapeAim[] : undefined
        },
        durationMs: timeline.duration,
        dateAt: t => new Date(start.getTime() + t),
        observer,
        limitAt: date => visibleMagnitudeLimit(computeBodyPosition("Sun", date, observer).altitudeDeg, 0, StarsBetweenWords.skyLossAt(date, observer, LightPollutionTrack.at(sighting, date.getTime() - start.getTime()))),
        stars
      })
      return result ? [{ group, result }] : []
    })
  }

  /** How many magnitudes the sky's own light takes from the stars: twilight, the Moon, the light pollution the recording states. */
  static skyLossAt(date: Date, observer: ObserverGeo, lightPollution: number | undefined): number {
    const sun = computeBodyPosition("Sun", date, observer)
    const moon = computeBodyPosition("Moon", date, observer)
    return NightSkyBrightness.starLossMagnitudes(sun.altitudeDeg, {
      phaseAngleDeg: NightSkyBrightness.phaseAngleOf(computeMoonPhase(date).illuminatedFraction),
      altitudeDeg: moon.altitudeDeg
    }, lightPollution)
  }

  /** What it is worth, with the stars that passed: "\"no stars\" is a slight hint; between them passed: …". */
  verdict(result: StarsBetweenResult): string {
    const m = this.m
    const listed = result.stars.filter(star => result.said === "seen" || star.noticeable)
    const names = new Intl.ListFormat(this.language, { style: "long", type: "conjunction" }).format(listed.map(star => star.name
      ? m.named.replace("{name}", this.naming.star({ name: star.name })).replace("{mag}", this.number(star.mag))
      : m.unnamed.replace("{mag}", this.number(star.mag))))
    return m[result.verdict].replace("{stars}", names).replace("{n}", String(result.noticeable)).replace("{area}", this.number(result.areaDeg2))
  }

  /** The sky line's clause: "between the lights of {group}: {verdict}". */
  sky(groupName: string, result: StarsBetweenResult): string {
    return this.m.sky.replace("{group}", groupName).replace("{verdict}", this.verdict(result))
  }

  /** The chip's label and value: "Stars between the formation", "slight hint". */
  chip(groupName: string, result: StarsBetweenResult): { label: string, value: string } {
    return { label: this.m.chip.replace("{group}", groupName), value: this.m.short[result.verdict] }
  }

  private number(value: number): string {
    return value.toLocaleString(this.language, { maximumFractionDigits: 1 })
  }
}
