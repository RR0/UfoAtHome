/** Relative acoustic response of nearby contacts. Gains are in dB, rebound is a fraction
 * of the bounce requested by the author. These are sound design settings, not measurements. */
const responses = {
  dirt:    [-5, 0, 0, 0, -6, .32],
  gravel:  [-2, 0, 2, 0,  1, .62],
  paved:   [ 0, 0, 0, 1,  3, 1],
  snow:    [-11,0, 0, 0,-16, .04],
  foliage: [-3, 0, 0, 5, -2, .15],
  water:   [-2, 0, 9, 0, -8, 0],
  metal:   [-1,12, 0, 3,  1, 1],
  glass:   [-2, 0, 0,11,  2, .87]
} as const

export type ImpactMaterial = keyof typeof responses

export class ImpactSurface {
  private weight = 0
  private readonly sums = [0, 0, 0, 0, 0, 0]

  add(material: ImpactMaterial, weight = 1): this {
    const response = responses[material]
    this.weight += weight
    for (let i = 0; i < response.length; i++) this.sums[i] += weight * response[i]
    return this
  }

  get rebound(): number {
    return this.weight ? this.sums[5] / this.weight : 1
  }

  /** Keep resonances at fixed pitches as the listener moves between materials. */
  static bus(context: BaseAudioContext, output: AudioNode) {
    const input = context.createGain()
    const params = [input.gain]
    let tail: AudioNode = input
    for (const [hz, q] of [[530, 9], [1180, 3], [3240, 10], [2600, 0]]) {
      const filter = context.createBiquadFilter()
      filter.type = q ? "peaking" : "highshelf"
      filter.frequency.value = hz
      filter.Q.value = q
      params.push(filter.gain)
      tail = tail.connect(filter)
    }
    tail.connect(output)
    const previous: number[] = []
    return { input, update(surface: ImpactSurface, now: number) {
      for (let i = 0; i < params.length; i++) {
        const db = surface.weight ? surface.sums[i] / surface.weight : 0
        const target = i ? db : 10 ** (db / 20)
        if (previous[i] === target) continue
        if (previous[i] === undefined) params[i].value = target
        else params[i].setTargetAtTime(target, now, .08)
        previous[i] = target
      }
    } }
  }
}
