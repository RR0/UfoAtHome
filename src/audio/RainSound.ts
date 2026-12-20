/** Stereo showers at three densities. Unequal periods keep the combined pattern from repeating
 * every few seconds. Synthesis runs once, never on a frame or in a timer per drop. */
export class RainSound {
  private static readonly HZ = 24000

  static build(context: BaseAudioContext): AudioBuffer[] {
    let seed = 73153
    const random = () => {
      seed = Math.imul(seed, 1664525) + 1013904223 | 0
      return (seed >>> 0) / 4294967296
    }
    const hz = RainSound.HZ
    // A short splash with a quieter rising resonance. Vary both the surface and the drop.
    const drops = Array.from({ length: 48 }, () => {
      const samples = new Float32Array(480)
      const pitch = 2 * Math.PI * (550 + 3500 * random() ** 2)
      const decay = 145 + 300 * random()
      const tone = .04 + .36 * random() ** 2
      let low = 0
      for (let i = 0; i < samples.length; i++) {
        const t = i / hz
        const noise = random() * 2 - 1
        low += .24 * (noise - low)
        samples[i] = Math.min(1, i / 6) * Math.exp(-decay * t)
          * ((noise - low) * .65 + tone * Math.sin(pitch * t * (1 + 16 * t)))
      }
      return samples
    })
    function wash(left: Float32Array, right: Float32Array, weight: number, pole: number) {
      let fastL = 0, slowL = 0, fastR = 0, slowR = 0
      for (let i = 0; i < left.length; i++) {
        const a = random() * 2 - 1, b = random() * 2 - 1
        fastL += pole * (a - fastL)
        fastR += pole * (b - fastR)
        slowL += .009 * (fastL - slowL)
        slowR += .009 * (fastR - slowR)
        const l = weight * ((fastL - slowL) * 3 + a * .12)
        const r = weight * ((fastR - slowR) * 3 + b * .12)
        // Some of the distant sound reaches both ears together.
        const common = .17 * (l + r)
        left[i] = .81 * l + common
        right[i] = .81 * r + common
      }
    }
    return [[5.83, 9], [4.37, 87], [3.19, 510]].map(([seconds, rate], layer) => {
      const n = Math.round(seconds * hz)
      const buffer = context.createBuffer(2, n, hz)
      const left = buffer.getChannelData(0), right = buffer.getChannelData(1)
      // Distant impacts merge into a continuous wash. The dense layer carries more low frequencies.
      wash(left, right, [.009, .055, .24][layer], [.48, .24, .065][layer])
      // Nearby impacts arrive at irregular intervals, with the same drop heard in both ears.
      const level = [1, .74, .6][layer]
      for (let t = random() / rate; t < seconds; t -= Math.log(1 - random()) / rate) {
        const start = Math.floor(t * hz)
        const drop = drops[Math.floor(random() * drops.length)]
        const pan = random()
        const strength = (.12 + .55 * random() ** 2) * level
        const l = strength * Math.sqrt(1 - pan), r = strength * Math.sqrt(pan)
        let li = start, ri = (start + n + Math.round(12 * (1 - 2 * pan))) % n
        for (let i = 0; i < drop.length; i++) {
          left[li++] += l * drop[i]
          right[ri++] += r * drop[i]
          if (li === n) li = 0
          if (ri === n) ri = 0
        }
      }
      return buffer
    })
  }
}
