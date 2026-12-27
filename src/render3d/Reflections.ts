import { Material, MeshStandardMaterial, Object3D, PMREMGenerator, Scene, ShaderChunk, Texture, Vector3, WebGLRenderer } from "three"
import { BuildingBatches } from "./BuildingBatches.js"
import { ReflectionProbe } from "./ReflectionProbe.js"
import { GlassMaterial } from "./GlassMaterial.js"

/** A body of an interpretation, as the reflections need it: where it stands, and what to hide. */
export interface Reflector {
  id: string
  holder: Object3D
  /** Whether anything of it is smooth enough for a reflection to show a SHAPE — glass, a polish, a
   * metal. A matt body mirrors only a blur that the eye's own probe gives as well as its own would,
   * and is not worth six renders of the scene. */
  shiny: boolean
}

/**
 * Three's filter, kept to the probes' own size: since r187 it enlarges any smaller view to 256 pixels, four times the work for the same
 * photograph, up to four times a second. If three renames this step the filter only goes back to its larger size.
 */
class ProbeFilter extends PMREMGenerator {
  declare private _cubeSize: number

  _setSize(): void {
    this._cubeSize = ReflectionProbe.SIZE
  }
}

/**
 * The reflections of the scene: one probe at the observer's eye for the decor, and one at the centre
 * of each body of the interpretation (see ReflectionProbe).
 *
 * EVERYTHING REFLECTS. A share of the light that meets any surface leaves at the mirror angle, by
 * Fresnel's law — a few per cent head-on for paint, stone or glass, most of it at grazing incidence,
 * nearly all of it from a metal, in the metal's colour — and the rougher the surface, the more that
 * mirror image is blurred. three.js works that out for its physical materials if it is handed
 * something to mirror; it is handed the probe's photograph, filtered for every roughness, per
 * material. Not as the scene's environment: three hands that to its Lambert materials too — the
 * ground, the relief, the roads, the decor's own shapes — whose colour it then MULTIPLIES by the
 * environment's. And the specular part only: an environment also lights a surface diffusely, which
 * the hemisphere light built from the same sky already does, so three's line that adds it is taken
 * out rather than counted twice; the hemisphere light's own reflection gives way to the probe's in turn. Glass is the far end of it and mirrors the sharp photograph itself
 * (GlassMaterial).
 *
 * WHEN: a probe is six renders of the scene, so one probe is photographed a frame, the stalest, and
 * none twice in REFRESH_MS — a quarter of a second behind at worst, and nothing at all while the
 * scene is still. A street lamp's own glint on a shiny surface does not wait for it: the lamp is a
 * light of the scene, and three draws its highlight at every frame.
 */
export class Reflections {
  /** How long a probe's photograph is good for while the scene moves. */
  static readonly REFRESH_MS = 250

  private readonly buildings = new BuildingBatches()
  private readonly generator: PMREMGenerator
  private readonly eye: ReflectionProbe
  private readonly probes = new Map<string, ReflectionProbe>()

  constructor(renderer: WebGLRenderer) {
    Reflections.install()
    this.generator = new ProbeFilter(renderer)
    this.eye = new ReflectionProbe(this.generator)
  }

  /** What the decor mirrors: the eye's probe, once it has been taken. */
  static decor?: Texture

  /**
   * Photographs the stalest probe that has not yet seen the scene as it is now (`version`, see
   * SceneRenderer.render), if its REFRESH_MS are up.
   *
   * @param screenOnly What is drawn with the scene but belongs to the screen (the compass, the lens
   *   flare), hidden from every probe.
   * @param eyeHidden What is also kept out of the eye's own probe: what is drawn for the eye alone
   *   and would be counted as light round it if photographed (see ProbeIrradiance).
   * @param onEye Called with the eye's photograph each time it is taken.
   * @param refreshMs How long a probe's photograph is good for: REFRESH_MS while the scene is on
   *   screen, none while it is held behind the loader and nothing else needs the GPU.
   * @param batch Groups repeated decor once for all six faces, after hiding the subject.
   * @returns In how many ms another probe will be due, if one is still waiting for this version of
   *   the scene — the caller asks for a frame then, since a still scene asks for none — or
   *   undefined once every probe has seen it.
   */
  refresh(renderer: WebGLRenderer, scene: Scene, eye: Vector3, reflectors: readonly Reflector[], screenOnly: readonly Object3D[],
    decor: readonly Object3D[], version: number, eyeHidden: readonly Object3D[] = [], onEye?: (photograph: Texture) => void,
    refreshMs = Reflections.REFRESH_MS, batch?: (draw: () => void) => void): number | undefined {
    for (const id of [...this.probes.keys()]) {
      if (reflectors.some(reflector => reflector.id === id && reflector.shiny)) continue
      this.probes.get(id)!.dispose()
      this.probes.delete(id)
    }
    const all: { probe: ReflectionProbe, reflector?: Reflector }[] = [{ probe: this.eye }]
    for (const reflector of reflectors) {
      if (!reflector.shiny) continue
      let probe = this.probes.get(reflector.id)
      if (!probe) {
        probe = new ReflectionProbe(this.generator)
        this.probes.set(reflector.id, probe)
      }
      all.push({ probe, reflector })
    }
    const now = performance.now()
    const behind = () => all.filter(({ probe }) => probe.capturedVersion !== version)
    const ready = behind().filter(({ probe }) => now - probe.capturedAtMs >= refreshMs)
    if (ready.length > 0) {
      const stalest = ready.reduce((a, b) => (b.probe.capturedAtMs < a.probe.capturedAtMs ? b : a))
      const grouped = (draw: () => void) => this.buildings.draw(scene, decor, () => batch ? batch(draw) : draw())
      if (stalest.reflector) {
        const position = stalest.reflector.holder.getWorldPosition(this.scratch)
        stalest.probe.capture(renderer, scene, position, [stalest.reflector.holder, ...screenOnly], grouped)
        Reflections.reflectOn(stalest.reflector.holder, stalest.probe)
      } else {
        Reflections.withoutGlassOf(decor, stalest.probe,
          () => stalest.probe.capture(renderer, scene, eye, [...screenOnly, ...eyeHidden], grouped, onEye))
        Reflections.decor = stalest.probe.filtered
        for (const object of decor) Reflections.reflectOn(object, stalest.probe)
        for (const reflector of reflectors) if (!reflector.shiny) Reflections.reflectOn(reflector.holder, stalest.probe)
      }
      stalest.probe.capturedVersion = version
    }
    const waiting = behind()
    if (waiting.length === 0) return undefined
    return Math.max(16, Math.min(...waiting.map(({ probe }) => refreshMs - (now - probe.capturedAtMs))))
  }

  private readonly scratch = new Vector3()

  /**
   * Runs `capture` with the glass that mirrors `probe`'s own photograph left out: a photograph being taken cannot be read, and WebGL
   * refuses the draw as a feedback loop. What stands behind that glass is photographed as if through an open window. The glass that
   * mirrors another probe's stays.
   */
  static withoutGlassOf(objects: readonly Object3D[], probe: { sharp?: Texture }, capture: () => void): void {
    const hidden = new Set<GlassMaterial>()
    for (const object of objects) {
      object.traverseVisible(child => {
        const material = (child as { material?: Material | Material[] }).material
        for (const each of Array.isArray(material) ? material : material ? [material] : []) {
          if (each instanceof GlassMaterial && each.visible && each.surroundings === probe.sharp) hidden.add(each)
        }
      })
    }
    for (const each of hidden) each.visible = false
    try {
      capture()
    } finally {
      for (const each of hidden) each.visible = true
    }
  }

  /** Hands a probe's photographs to every material under `object`: the sharp one to glass, the
   * filtered one to every physical material. */
  static reflectOn(object: Object3D, probe: { sharp?: Texture, filtered?: Texture } = { filtered: Reflections.decor }): void {
    object.traverse(child => {
      const material = (child as { material?: Material | Material[] }).material
      for (const each of Array.isArray(material) ? material : material ? [material] : []) {
        if (each instanceof GlassMaterial) {
          if (probe.sharp) each.setSurroundings(probe.sharp)
        } else if (each instanceof MeshStandardMaterial && probe.filtered && each.envMap !== probe.filtered) {
          each.envMap = probe.filtered
          each.needsUpdate = true
        }
      }
    })
  }

  dispose(): void {
    this.buildings.dispose()
    this.eye.dispose()
    for (const probe of this.probes.values()) probe.dispose()
    this.generator.dispose()
  }

  private static installed = false

  /** Takes the diffuse part out of what a physical material's environment gives it — see the class
   * comment — and has its reflection stand in for the hemisphere light's instead of adding to it: three
   * reflects that light too (since r188), and the probe has photographed the very sky it stands for.
   * Once for the page: three's chunks are global. */
  private static install(): void {
    if (Reflections.installed) return
    Reflections.installed = true
    const diffuse = "irradiance += getIBLIrradiance( geometryNormal );"
    const mirrored = "radiance += iblRadiance;"
    const coat = "clearcoatRadiance += getIBLRadiance("
    const chunk = ShaderChunk.lights_fragment_maps
    if (![diffuse, mirrored, coat].every(line => chunk.includes(line))) {
      console.warn("Reflections: three's lights_fragment_maps changed; the sky's light will be counted twice")
      return
    }
    ShaderChunk.lights_fragment_maps = chunk
      .replace(diffuse, "// The sky's diffuse light is the hemisphere light's (see Reflections).")
      .replace(mirrored, "radiance = iblRadiance;")
      .replace(coat, "clearcoatRadiance = getIBLRadiance(")
  }
}
