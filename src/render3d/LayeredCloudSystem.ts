import { LightPollutionAround } from "../engine/atmosphere/LightPollutionAround.js"
import { Color, CustomBlending, Mesh, NormalBlending, OneFactor, OneMinusSrcAlphaFactor, Vector3 } from "three"
import type { Group, Object3D, ShaderMaterial, SphereGeometry } from "three"
import type { CloudInstance, CloudLayer } from "../engine/model/CloudLayer.js"
import { resolveCloudLayers } from "../engine/model/CloudLayer.js"
import type { CloudPick } from "./CloudManipulation.js"
import type { Weather } from "../engine/model/Weather.js"
import { buildCloudGeometry, buildCloudMaterial, CloudField } from "./CloudSystem.js"
import type { CloudUniforms } from "./CloudSystem.js"
import { CLOUD_EARTH_RADIUS_M, cloudSeed, createCloudDetail, createCloudNoise, VolumetricCloudLayer } from "./VolumetricClouds.js"
import type { CloudLight } from "./VolumetricClouds.js"
import { RainbowEffect } from "./RainbowEffect.js"
import type { SolarLayer } from "./SolarField.js"
import type { IceHaloEffect } from "./IceHaloEffect.js"

export type CloudRendering = "surface" | "volume"
type Deck = { layer: CloudLayer; parentId: string; instance?: CloudInstance; volume?: VolumetricCloudLayer; surface?: Mesh<SphereGeometry, ShaderMaterial>; uniforms?: CloudUniforms }

/** Owns a stable render object per layer. Timeline interpolation only changes uniforms. */
export class LayeredCloudSystem {
  private readonly decks = new Map<string, Deck>()
  private noise?: ReturnType<typeof createCloudNoise>
  private detail?: ReturnType<typeof createCloudDetail>
  private halo?: IceHaloEffect
  /** The beams the decks are lit by from below, and the eye they were placed from (see setLights). */
  private lights: readonly CloudLight[] = []
  private lightsEye = { x: 0, y: 0, z: 0 }
  /** The towns' light on the decks' base (see setLightFromBelow). */
  private below: [number, number, number] = [0, 0, 0]

  constructor(private readonly group: Group, private readonly radius: number, private readonly mode: CloudRendering) {}

  setHorizonSlope(slope: number): void {
    for (const deck of this.decks.values()) {
      deck.volume?.setHorizonSlope(slope)
      if (deck.surface && deck.uniforms) deck.uniforms.rimDrop.value = this.radius * slope * deck.surface.scale.y
    }
  }

  update(weather: Weather, eyeM: number): void {
    const layers = resolveCloudLayers(weather).flatMap(sourceLayer => {
      const layer = { ...sourceLayer, darkness: sourceLayer.darkness ?? weather.cloudDarkness }
      return [
      { layer, parentId: layer.id, key: JSON.stringify([layer.id]), instance: undefined as CloudInstance | undefined },
      // An individual cloud is a piece of its layer's field — the layer's type, noise scale, seed
      // and coverage threshold, so that it is one of its neighbours and not a mass of another
      // texture set among them (see VolumetricClouds' densityAt). Its own are where it stands, its
      // base and thickness, its density and its darkness.
      ...(layer.instances ?? []).map(instance => ({ parentId: layer.id, key: JSON.stringify([layer.id, instance.id]), instance,
        layer: { ...layer, id: `${layer.id}/${instance.id}`, baseM: instance.baseM, thicknessM: instance.thicknessM,
          density: instance.density, darkness: instance.darkness ?? layer.darkness,
          seed: instance.seed ?? cloudSeed(layer), instances: undefined } }))
    ]})
    const only = layers.length === 1 ? layers[0].layer : undefined
    const sheet = only?.lightShafts && only.type !== "cirrus" ? only : undefined
    const wanted = new Set(layers.map(entry => entry.key))
    for (const [id, deck] of this.decks) if (!wanted.has(id)) {
      this.disposeDeck(deck)
      this.decks.delete(id)
    }
    // Back-to-front for disjoint layers. Overlapping volumes require joint integration in a later pass.
    const sorted = [...layers].sort((a, b) => Math.abs(b.layer.baseM + b.layer.thicknessM / 2 - eyeM) - Math.abs(a.layer.baseM + a.layer.thicknessM / 2 - eyeM))
    sorted.forEach(({ layer, key, instance, parentId }, index) => {
      // Explicit masses are volumes in both comparison modes — and so is a layer that holds any,
      // whatever the mode: a volume set among a surface's flat texture is a thing of another kind
      // (which is exactly how the catalogue page, which never asks for volumes, showed it).
      const volumetric = instance !== undefined
        || (layer !== sheet && layer.type !== "cirrus" && (this.mode === "volume" || (layer.instances?.length ?? 0) > 0))
      let deck = this.decks.get(key)
      if (deck && !!deck.volume !== volumetric) {
        this.disposeDeck(deck)
        this.decks.delete(key)
        deck = undefined
      }
      if (!deck) {
        deck = { layer, parentId, instance }
        if (volumetric) {
          this.noise ??= createCloudNoise()
          this.detail ??= createCloudDetail()
          deck.volume = new VolumetricCloudLayer(this.noise, this.radius, this.detail)
          this.group.add(deck.volume.mesh)
        } else {
          const built = buildCloudMaterial(new Color(1, 1, 1), layer.coverage, Math.max(1, Math.abs(layer.baseM - eyeM) * 0.25 * 1400 / Math.max(50, layer.sizeM)), layer.type === "cirrus" ? 1 : 0)
          deck.uniforms = built.uniforms
          deck.surface = new Mesh(buildCloudGeometry(this.radius), built.material)
          this.group.add(deck.surface)
        }
        this.decks.set(key, deck)
      }
      deck.layer = layer
      deck.instance = instance
      const order = LayeredCloudSystem.deckOrder(layer.baseM < eyeM, index, layers.length)
      if (deck.volume) {
        // A layer's deck leaves room for its own individual clouds, each drawn by its own deck.
        deck.volume.update(layer, eyeM, instance, instance ? [] : layer.instances ?? [])
        deck.volume.mesh.renderOrder = order
      }
      if (deck.surface && deck.uniforms) {
        deck.surface.renderOrder = order
        deck.surface.scale.y = layer.baseM < eyeM ? -1 : 1
        deck.surface.visible = layer.coverage > 0 && layer.density > 0
        deck.uniforms.coverage.value = layer.coverage
        deck.uniforms.opticalDensity.value = layer.type === "cirrus" ? layer.density / 0.35 : layer.density
        deck.uniforms.darkness.value = Math.max(0, Math.min(1, layer.darkness ?? weather.cloudDarkness))
        deck.uniforms.fieldScale.value = 0.25 * 1400 / Math.max(50, layer.sizeM)
        deck.uniforms.layerHeight.value = Math.max(1, Math.abs(layer.baseM - eyeM) * deck.uniforms.fieldScale.value)
        deck.uniforms.fibrous.value = layer.type === "cirrus" ? 1 : 0
        deck.uniforms.uBelowM.value = eyeM - layer.baseM
        const gaps = layer === sheet ? layer.openings : undefined
        const u = deck.uniforms
        u.gapCount.value = Math.min(u.gapCenters.value.length, gaps?.length ?? 0)
        if (gaps) for (let i = 0; i < u.gapCount.value; i++) {
          const g = gaps[i], scale = u.fieldScale.value, seed = cloudSeed(layer)
          const b = g.bearingDeg * Math.PI / 180, x = Math.sin(b), z = -Math.cos(b)
          const along = Math.max(1, g.radiusM) * scale, across = Math.max(1, g.halfWidthM) * scale
          u.gapCenters.value[i].set(g.eastM * scale + seed % 97, -g.northM * scale + seed % 37, 0, 0)
          u.gapAxes.value[i].set(x / along, z / along, -z / across, x / across)
        }
      }
    })
    // The strongest ice deck may be another one now, or a new one.
    if (this.halo) this.hostHalo(this.halo)
    // A deck built or moved since keeps the beams' light, as bright as what is under its base now lets through.
    if (this.lights.length > 0) this.setLights(this.lights, this.lightsEye)
    this.setLightFromBelow(this.below, this.towns)
  }

  /**
   * Lights the volumetric decks from below with these beams (see CloudLight), placed from `eye`; what was given before is replaced. A surface
   * deck (the cirrus, or every deck when the page asks for the light rendering) is not lit by them: a beam lights the base of a cloud, which a
   * surface does not have.
   */
  setLights(lights: readonly CloudLight[], eye: { x: number, y: number, z: number }): void {
    if (lights.length === 0 && this.lights.length === 0) return
    this.lights = lights
    this.lightsEye = { x: eye.x, y: eye.y, z: eye.z }
    for (const deck of this.decks.values()) deck.volume?.setLights(lights, this.lightsEye)
  }

  /**
   * Has the ice deck an ice display is refracted through draw that display itself — see
   * IceHaloEffect.hosted for why. The deck is the one the display is masked by (cirrusMask): the
   * strongest cirrus. Without one, the display keeps drawing itself.
   *
   * Drawn in the same drawing as the veil, the display has to be added as light and the veil laid
   * over it at once, which PREMULTIPLIED blending does: `veil·α + display·(1 − α) + behind·(1 − α)`
   * is what the display drawn first and the veil laid over it gave. The one difference is what was
   * drawn between the two: the stars and the Sun's and Moon's discs now lie under the display's
   * light, as they lie behind the crystals that make it, where before they covered it.
   */
  hostHalo(halo: IceHaloEffect | undefined): void {
    this.halo = halo
    const host = halo ? this.cirrusDeck : undefined
    for (const deck of this.decks.values()) {
      if (deck.surface) LayeredCloudSystem.carryHalo(deck.surface.material, deck === host ? halo : undefined)
    }
    if (halo) halo.hosted = host !== undefined
  }

  private static carryHalo(material: ShaderMaterial, halo: IceHaloEffect | undefined): void {
    const uniforms = material.uniforms
    if (halo) {
      if (uniforms.uHaloShown === halo.deckUniforms.uHaloShown) return
      Object.assign(uniforms, halo.deckUniforms)
      uniforms.uPremultiplied.value = 1
      material.blending = CustomBlending
      material.blendSrc = material.blendSrcAlpha = OneFactor
      material.blendDst = material.blendDstAlpha = OneMinusSrcAlphaFactor
    } else {
      if (uniforms.uPremultiplied.value === 0) return
      uniforms.uHaloShown = { value: 0 }
      uniforms.uPremultiplied.value = 0
      material.blending = NormalBlending
    }
  }

  /**
   * Where a deck sits among the sky's transparent draws. Decks above the eye stand behind the
   * rainbow, which is rain fallen from them; a deck below the eye stands between the eye and that
   * rain, and is drawn over the bow — see RainbowEffect.RENDER_ORDER. Within each group the layers
   * keep the timeline's own order, and every deck stays under the precipitation (6).
   */
  static deckOrder(belowEye: boolean, index: number, count: number): number {
    const rank = index / Math.max(1, count)
    return belowEye ? RainbowEffect.RENDER_ORDER + 0.1 + 0.3 * rank : 4 + rank
  }

  /** ageS: how long the fields have been left to evolve, see VolumetricCloudLayer.setAge. */
  setOffsets(globalM: { x: number; z: number }, layersM: Record<string, { x: number; z: number }>, ageS = 0): void {
    for (const deck of this.decks.values()) {
      const offset = layersM[deck.parentId] ?? globalM
      deck.volume?.setOffset(offset.x, offset.z)
      deck.volume?.setAge(ageS)
      if (!deck.uniforms) continue
      const scale = deck.uniforms.fieldScale.value
      const seed = cloudSeed(deck.layer)
      deck.uniforms.fieldOffset.value.set(offset.x * scale + seed % 97, 0, offset.z * scale + seed % 37)
    }
  }

  /**
   * How much of the Sun a cloud `heightM` above the ground sees, from 0 (set for it) to 1.
   *
   * NOT the sine of the Sun's altitude: that is how much light a horizontal ground takes, and a
   * cloud's side faces the Sun whatever its height. Scaled by it, a setting Sun lit Valensole's
   * clouds with 3% of its light, and they were one flat brown on the side facing it as on the other.
   * What really takes a low Sun away from a cloud is the Earth's own curve: from its height the
   * horizon dips (a degree at a kilometre), so a cloud keeps its sunset glow after the ground has
   * lost it. The fade spans the disc (0.27°) and the horizon refraction (0.57°).
   */
  static sunVisibility(sunAltitudeDeg: number, heightM: number): number {
    const dipDeg = Math.acos(CLOUD_EARTH_RADIUS_M / (CLOUD_EARTH_RADIUS_M + Math.max(0, heightM))) * 180 / Math.PI
    const t = Math.min(1, Math.max(0, (sunAltitudeDeg + dipDeg + 0.84) / 1.14))
    return t * t * (3 - 2 * t)
  }

  /** `sunlight` is the Sun's colour on a surface facing it, NOT scaled by its altitude: each deck
   * takes from it what its own height sees (see sunVisibility). skyRadiance is
   * the diffuse irradiance divided by π for a horizontal cloud layer. */
  setLighting(direction: Vector3, sunlight: Color, ambient: Color, skyRadiance: Color): void {
    const sunAltitudeDeg = Math.asin(Math.max(-1, Math.min(1, direction.y / Math.max(1e-9, direction.length())))) * 180 / Math.PI
    for (const deck of this.decks.values()) {
      const uniforms = deck.volume?.uniforms ?? deck.uniforms!
      uniforms.sunDir.value.copy(direction)
      // A volume gates each of its samples by its own height (see VolumetricClouds); a surface by its base.
      uniforms.sunColor.value.copy(sunlight)
      if (!deck.volume) uniforms.sunColor.value.multiplyScalar(LayeredCloudSystem.sunVisibility(sunAltitudeDeg, deck.layer.baseM))
      uniforms.ambientColor.value.copy(ambient)
      deck.volume?.uniforms.skyRadiance.value.copy(skyRadiance)
    }
  }

  /**
   * The light of the towns on the base of the volumetric decks, as a luminance in the scene's light (see SceneRenderer.townsUnderClouds):
   * black for none. A surface deck is not lit by it.
   */
  setLightFromBelow(rgb: readonly [number, number, number], towns?: Float32Array): void {
    this.below = [rgb[0], rgb[1], rgb[2]]
    this.towns = towns
    for (const deck of this.decks.values()) {
      if (!deck.volume) continue
      deck.volume.uniforms.belowColor.value.setRGB(rgb[0], rgb[1], rgb[2])
      // Where the towns lie (see LightPollutionAround.cloudTable): undefined keeps the base lit the same all round.
      deck.volume.uniforms.townsRatio.value.set(this.towns ?? LayeredCloudSystem.EVEN_TOWNS)
    }
  }

  private static readonly EVEN_TOWNS = new Float32Array(LightPollutionAround.AZIMUTHS * LightPollutionAround.RADII_M.length).fill(1)
  /** Where the towns lie under the decks (see setLightFromBelow). */
  private towns?: Float32Array

  /** The strongest cirrus veil drives the existing single-veil halo approximation. */
  get cirrusMask(): { cover: number; layerHeight: number; offset: Vector3; iceCrystalAlignment?: number } | undefined {
    const deck = this.cirrusDeck
    return deck?.uniforms ? { cover: deck.layer.coverage, layerHeight: deck.uniforms.layerHeight.value,
      offset: deck.uniforms.fieldOffset.value, iceCrystalAlignment: deck.layer.iceCrystalAlignment } : undefined
  }

  private get cirrusDeck(): Deck | undefined {
    return [...this.decks.values()].filter(deck => deck.layer.type === "cirrus" && deck.uniforms)
      .sort((a, b) => b.layer.coverage - a.layer.coverage)[0]
  }

  /** Every mesh the decks are drawn with — what hides the stars behind them (see PointLayerPass). */
  get meshes(): Object3D[] {
    return [...this.decks.values()].flatMap(deck => [deck.volume?.mesh, deck.surface].filter((mesh): mesh is NonNullable<typeof mesh> => mesh !== undefined))
  }

  /** Keep each receiver paired with its actual extinction field, including
   * individually placed clouds. The thin-sheet option only selects geometry. */
  get solarLayers(): SolarLayer[] {
    const layers: SolarLayer[] = []
    for (const { volume, surface, uniforms } of this.decks.values()) {
      if (volume?.mesh.visible) layers.push({ layer: volume, material: volume.mesh.material })
      else if (surface?.visible && uniforms) layers.push({ layer: uniforms, material: surface.material })
    }
    return layers
  }

  get shadowLayers(): (VolumetricCloudLayer | CloudUniforms)[] {
    return this.solarLayers.map(({ layer }) => layer)
  }

  releasePictures(): void {
    for (const deck of this.decks.values()) deck.volume?.releasePicture()
  }

  get volumes(): VolumetricCloudLayer[] {
    return [...this.decks.values()].flatMap(deck => deck.volume?.mesh.visible ? [deck.volume] : [])
  }

  /** Hit-test the visible density, not the much larger proxy sphere used for rendering. */
  pickInstance(direction: Vector3): CloudPick | undefined {
    let closest = Infinity, picked: CloudPick | undefined
    for (const deck of this.decks.values()) {
      if (!deck.instance || !deck.volume?.mesh.visible) continue
      const u = deck.volume.uniforms
      const center = u.localCenter.value.clone().sub(u.offsetM.value)
      center.y -= u.eyeM.value + (center.x ** 2 + center.z ** 2) / (2 * 6371000)
      const distance = center.dot(direction)
      if (distance <= 0 || distance >= closest || deck.volume.transmissionAt(direction) > 0.98) continue
      closest = distance
      picked = { layerId: deck.parentId, instanceId: deck.instance.id, center }
    }
    return picked
  }

  /** @param waterOnly Through the water decks alone, leaving the cirrus out. */
  transmissionAt(direction: { x: number; y: number; z: number }, waterOnly = false): number {
    let through = 1
    for (const deck of this.decks.values()) {
      if (waterOnly && deck.layer.type === "cirrus") continue
      if (deck.volume) through *= deck.volume.transmissionAt(direction)
      else if (deck.uniforms) through *= CloudField.transmissionAt(direction, deck.uniforms, this.radius)
      if (through === 0) break
    }
    return through
  }

  private disposeDeck(deck: Deck): void {
    deck.volume?.dispose()
    if (deck.surface) {
      deck.surface.removeFromParent()
      deck.surface.geometry.dispose()
      deck.surface.material.dispose()
    }
  }

  dispose(): void {
    // The display draws itself again, whatever deck replaces this system.
    if (this.halo) this.halo.hosted = false
    this.halo = undefined
    for (const deck of this.decks.values()) this.disposeDeck(deck)
    this.decks.clear()
    this.noise?.dispose()
    this.detail?.dispose()
  }
}
