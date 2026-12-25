import { BufferAttribute, BufferGeometry, Color, Group, Mesh, MeshPhysicalMaterial, Vector2, Vector4 } from "three"
import { TerrainReach } from "./terrain/TerrainReach.js"
import { SeaState } from "../engine/place/SeaState.js"

/**
 * The open sea round someone who is on it: its surface out to the horizon, raised in the waves the wind makes and mirroring the sky.
 *
 * WHY: offshore, the relief is the seabed. A ship stood on nothing over a floor kilometres down, black at night and blue by day only where the
 * photograph of the sea is, whose far edge cut the sky in triangles where the horizon should be.
 *
 * ITS SHAPE: sea level, lowered by the Earth's curve as the relief is (see TerrainReach.curvatureDropM), so that it ends at the true horizon,
 * which is what hides what sets behind it. A disc of rings round the eye, each farther from the last as they go: the grid is as fine as the
 * waves near the ship and as coarse as the picture far off. Out to where the surface of a calm sea is well under the horizon.
 *
 * ITS WAVES: those of SeaState, a sum of trains of the wind's spectrum, at their own speeds, laid on the ground and not on the eye, so that a ship
 * passes over them. The shape near the eye is theirs; past where the grid can hold a train, its slope only turns the light; past where a pixel
 * holds it, it is counted with the rest of the slopes too small to draw, as roughness, by Cox and Munk's law for the wind. So the glitter
 * under a light has the length it has at sea, at any distance.
 *
 * AS WHAT: water, as WaterSystem's: Fresnel's reflection of the eye's probe, over a dark body, bluer than a river's.
 *
 * WHERE: only where someone is over the sea itself (see SeaState.isAtSea). Loaded on demand (see SceneRenderer.syncOpenSea).
 */
export class OpenSea {
  /** After the ground, before what is laid on it, as WaterSystem.RENDER_ORDER. */
  static readonly RENDER_ORDER = 1.03
  /** Clear ocean water's upwelling light, as a diffuse albedo (linear): a few per cent, blue (Morel's case 1 waters). */
  static readonly BODY_ALBEDO: [number, number, number] = [0.006, 0.018, 0.034]
  static readonly IOR = 1.33
  static readonly SECTORS = 256
  static readonly RINGS = 220
  /** The first ring's radius, m, and how far past the calm sea's horizon the last one is, as a share of its distance: a crest there still shows. */
  static readonly NEAREST_M = 1.5
  static readonly PAST_HORIZON = 1.25
  /** The least distance the last ring is at, m: an eye at the level of the waves sees their crests past its own horizon. */
  static readonly LEAST_REACH_M = 12000

  readonly group = new Group()
  private readonly mesh: Mesh<BufferGeometry, MeshPhysicalMaterial>
  private readonly material = new MeshPhysicalMaterial({ color: new Color(...OpenSea.BODY_ALBEDO), roughness: 0.3, metalness: 0, ior: OpenSea.IOR })
  private state = new SeaState(0, 0)
  private readonly uniforms = {
    /** Each train: its wave vector (rad/m, x and z), its height, m, and its phase now, rad. */
    uSeaTrains: { value: Array.from({ length: SeaState.TRAINS }, () => new Vector4()) },
    /** Where the curve is centred, from the eye, m. */
    uSeaCurve: { value: new Vector2() },
    uSeaReach: { value: OpenSea.LEAST_REACH_M },
    /** The mean square slope of the whole sea. */
    uSeaSlopes: { value: 0.003 }
  }

  constructor() {
    this.group.name = "open-sea"
    this.material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, this.uniforms)
      shader.vertexShader = OpenSea.patchVertex(shader.vertexShader)
      shader.fragmentShader = OpenSea.patchFragment(shader.fragmentShader)
    }
    this.material.customProgramCacheKey = () => "open-sea"
    this.mesh = new Mesh(OpenSea.disc(), this.material)
    this.mesh.name = "open-sea"
    this.mesh.renderOrder = OpenSea.RENDER_ORDER
    this.mesh.frustumCulled = false
    // Its shape is the shader's: a ray would meet the flat disc it is made from.
    this.mesh.raycast = () => {}
    this.group.add(this.mesh)
  }

  /**
   * Lays the sea as it is at `tMs`, seen from an eye at (eyeX, eyeZ) of the scene.
   *
   * @param levelY The height of the sea's level in the scene, where the curve is centred.
   * @param eyeAboveM How high the eye is above that level, which sets how far the sea is laid.
   * @param curve Where the Earth curves away from in the scene (see SceneRenderer.curveCentre).
   * @param passed How far the eye has gone over the water since the recording's start, m east and south.
   */
  update(tMs: number, eyeX: number, eyeZ: number, levelY: number, eyeAboveM: number, curve: { x: number, z: number }, passed: { x: number, z: number },
    windMs: number, windTowardsDeg: number): void {
    if (this.state.windMs !== windMs || this.state.windTowardsDeg !== windTowardsDeg) this.state = new SeaState(windMs, windTowardsDeg)
    this.mesh.position.set(eyeX, levelY, eyeZ)
    this.uniforms.uSeaCurve.value.set(curve.x - eyeX, curve.z - eyeZ)
    this.uniforms.uSeaReach.value = Math.max(OpenSea.LEAST_REACH_M, OpenSea.PAST_HORIZON * TerrainReach.horizonDistanceM(eyeAboveM))
    this.uniforms.uSeaSlopes.value = this.state.meanSquareSlope
    // The phase of each train where the eye is, worked out in doubles: a phase over kilometres and minutes is past a float's reach.
    this.uniforms.uSeaTrains.value.forEach((uniform, i) => {
      const train = this.state.trains[i]
      if (!train) return uniform.set(0, 0, 0, 0)
      const phase = train.kx * passed.x + train.kz * passed.z - train.omega * tMs / 1000 + train.phase
      return uniform.set(train.kx, train.kz, train.amplitudeM, phase % (2 * Math.PI))
    })
  }

  dispose(): void {
    this.mesh.geometry.dispose()
    this.material.dispose()
    this.group.removeFromParent()
  }

  /** The disc, each vertex a direction round the eye (x, z) and how far out it is, 0 to 1 (y): the shader lays it out. */
  private static disc(): BufferGeometry {
    const { SECTORS, RINGS } = OpenSea
    const positions = new Float32Array(((RINGS + 1) * SECTORS + 1) * 3)
    positions[1] = -1
    let at = 3
    for (let ring = 0; ring <= RINGS; ring++) {
      for (let sector = 0; sector < SECTORS; sector++) {
        const angle = sector / SECTORS * 2 * Math.PI
        positions[at++] = Math.cos(angle)
        positions[at++] = ring / RINGS
        positions[at++] = Math.sin(angle)
      }
    }
    const index: number[] = []
    const vertex = (ring: number, sector: number) => 1 + ring * SECTORS + sector % SECTORS
    for (let sector = 0; sector < SECTORS; sector++) index.push(0, vertex(0, sector + 1), vertex(0, sector))
    for (let ring = 0; ring < RINGS; ring++) {
      for (let sector = 0; sector < SECTORS; sector++) {
        const [a, b, c, d] = [vertex(ring, sector), vertex(ring, sector + 1), vertex(ring + 1, sector), vertex(ring + 1, sector + 1)]
        index.push(a, b, c, b, d, c)
      }
    }
    const geometry = new BufferGeometry()
    geometry.setAttribute("position", new BufferAttribute(positions, 3))
    geometry.setAttribute("normal", new BufferAttribute(new Float32Array(positions.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3))
    geometry.setIndex(index)
    return geometry
  }

  private static patchVertex(source: string): string {
    return source
      .replace("#include <common>", `#include <common>
        uniform vec4 uSeaTrains[${SeaState.TRAINS}];
        uniform vec2 uSeaCurve;
        uniform float uSeaReach;
        varying vec2 vSeaAt;`)
      .replace("#include <begin_vertex>", `
        float seaOut = position.y < 0.0 ? 0.0 : ${OpenSea.NEAREST_M.toFixed(1)} * pow(uSeaReach / ${OpenSea.NEAREST_M.toFixed(1)}, position.y);
        vec2 seaAt = position.xz * seaOut;
        vSeaAt = seaAt;
        vec2 seaFromCentre = seaAt - uSeaCurve;
        // What the grid holds here: the wider of the step to the next ring and to the next vertex round.
        float seaStep = seaOut * max(log(uSeaReach / ${OpenSea.NEAREST_M.toFixed(1)}) / ${OpenSea.RINGS.toFixed(1)}, ${(2 * Math.PI / OpenSea.SECTORS).toFixed(5)});
        float seaHeight = 0.0;
        for (int i = 0; i < ${SeaState.TRAINS}; i++) {
          vec4 train = uSeaTrains[i];
          float held = 1.0 - smoothstep(0.8, 1.6, seaStep * length(train.xy));
          seaHeight += held * train.z * cos(dot(train.xy, seaAt) + train.w);
        }
        vec3 transformed = vec3(seaAt.x, seaHeight - dot(seaFromCentre, seaFromCentre) / ${(2 * TerrainReach.SIGHT_EARTH_RADIUS_M).toFixed(1)}, seaAt.y);`)
  }

  private static patchFragment(source: string): string {
    return source
      .replace("#include <common>", `#include <common>
        uniform vec4 uSeaTrains[${SeaState.TRAINS}];
        uniform float uSeaSlopes;
        varying vec2 vSeaAt;`)
      .replace("#include <roughnessmap_fragment>", `
        vec2 seaSlope = vec2(0.0);
        float seaDrawn = 0.0;
        vec2 seaDx = dFdx(vSeaAt), seaDy = dFdy(vSeaAt);
        for (int i = 0; i < ${SeaState.TRAINS}; i++) {
          vec4 train = uSeaTrains[i];
          // How far its phase goes over a pixel: past a radian or two it is no longer drawn, but counted.
          float turned = max(abs(dot(train.xy, seaDx)), abs(dot(train.xy, seaDy)));
          float held = 1.0 - smoothstep(0.7, 2.0, turned);
          seaSlope -= held * train.z * train.xy * sin(dot(train.xy, vSeaAt) + train.w);
          seaDrawn += held * held * 0.5 * train.z * train.z * dot(train.xy, train.xy);
        }
        // Beckmann's width is the root of the mean square slope left undrawn, and three squares the roughness it is given.
        float roughnessFactor = clamp(pow(max(uSeaSlopes - seaDrawn, 0.001), 0.25), 0.05, 1.0);`)
      .replace("#include <normal_fragment_maps>", `
        normal = normalize((viewMatrix * vec4(normalize(vec3(-seaSlope.x, 1.0, -seaSlope.y)), 0.0)).xyz);
        // A slope that faces away is behind the crest in front of it: what is seen there is a slope that faces the eye.
        float seaFacing = dot(normal, normalize(vViewPosition));
        if (seaFacing < 0.02) normal = normalize(normal + (0.02 - seaFacing) * normalize(vViewPosition));`)
  }
}
