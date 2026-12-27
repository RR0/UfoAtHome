import { CLOUD_FIELD_SIZE, CLOUD_FIELD_SCALE_M } from "../engine/atmosphere/CloudField.js"
import {
  Color, CustomBlending, DstColorFactor, HalfFloatType, Mesh, OrthographicCamera, PlaneGeometry, RedFormat,
  Scene, ShaderMaterial, Vector3, WebGLRenderTarget, ZeroFactor
} from "three"
import type { WebGLRenderer } from "three"
import { openingKey, SURFACE_TRANSMISSION_GLSL } from "./CloudSystem.js"
import type { CloudUniforms } from "./CloudSystem.js"
import { DiscTransmission } from "./DiscTransmission.js"
import { cloudTransmissionShader, VolumetricCloudLayer } from "./VolumetricClouds.js"
import { extinctionState, withinDrift } from "./CloudExtinction.js"

type Layer = VolumetricCloudLayer | CloudUniforms

// Concentrate samples around the eye, with a continuous inverse in the lighting shader.
const N = CLOUD_FIELD_SIZE
const SCALE_M = CLOUD_FIELD_SCALE_M
const HALF = (N - 1) / 2
const vertexShader = "void main() { gl_Position = vec4(position.xy, 0., 1.); }"
const target = (n: number) => new WebGLRenderTarget(n, n, {
  type: HalfFloatType, format: RedFormat, depthBuffer: false
})

/** A light ray through a receiver below the clouds crosses the map's
 * reference plane at a horizontal displacement -height * L.xz / L.y.
 * Use the main eye for all passes, including cube faces and mirrors. */
export const CLOUD_SHADOW_GLSL = `
vec3 cloudBeamAt(vec3 world, vec3 atEye) {
  if (fogColor.projection.z <= 0.) return atEye;
  vec3 p = world - fogColor.eye;
  vec2 ground = p.xz - p.y * fogColor.projection.xy;
  vec2 q = sign(ground) * (sqrt(1.0 + (12.0 / ${SCALE_M}.0) * abs(ground)) - 1.0) / 6.0;
  float edge = max(abs(q.x), abs(q.y));
  // The ground approximation ends at the edge and below the lowest
  // cloud. Keep the existing lighting of objects flying above the deck.
  float fade = smoothstep(0.85, 1.0, max(edge, p.y / fogColor.projection.z));
  vec2 uv = 0.5 + q * (${HALF}.0 / ${N}.0);
  float through = texture2D(fogColor.cloudMap, uv).r;
  return mix(fogColor.clearBeam * through, atEye, fade);
}
`

/** Nine parallel fields of direct transmission, one per ray of the
 * resolved source. Multiply the decks ray by ray before averaging over
 * the disc. Averaging each deck separately would invent paths through
 * non-overlapping openings. No readback and no cloud radiance in the map. */
export class CloudShadows {
  readonly shift = new Vector3()
  private readonly fieldOffset = { value: new Vector3() }
  private surfaceKey?: string
  private previous: number[] = []
  private readonly rays = target(N * 3)
  private readonly map = target(N)
  private readonly scene = new Scene()
  private readonly camera = new OrthographicCamera()
  private readonly colour = new Color()
  private readonly materials = new Map<Layer, ShaderMaterial>()
  private readonly directions = { value: [] as Vector3[] }
  private readonly resolve = new ShaderMaterial({
    vertexShader, depthTest: false, depthWrite: false,
    uniforms: { rays: { value: this.rays.texture } },
    fragmentShader: `
      uniform sampler2D rays;
      void main() {
        ivec2 at = ivec2(gl_FragCoord.xy);
        float mean = 0.;
        for (int j = 0; j < 3; j++) for (int i = 0; i < 3; i++) {
          int rank = abs(i - 1) + abs(j - 1);
          float weight = rank == 0 ? ${DiscTransmission.WEIGHTS[0]}
            : (rank == 1 ? ${DiscTransmission.WEIGHTS[1]} : ${DiscTransmission.WEIGHTS[2]});
          mean += weight * texelFetch(rays, at + ivec2(i, j) * ${N}, 0).r;
        }
        gl_FragColor = vec4(mean);
      }`
  })
  private readonly plane = new Mesh(new PlaneGeometry(2, 2), this.resolve)

  constructor() {
    this.plane.frustumCulled = false
    this.scene.add(this.plane)
  }

  private material(layer: Layer): ShaderMaterial {
    const volume = layer instanceof VolumetricCloudLayer
    const material = new ShaderMaterial({
      vertexShader, depthTest: false, depthWrite: false,
      uniforms: { ...(volume ? layer.uniforms : { ...layer, fieldOffset: this.fieldOffset }), directions: this.directions },
      transparent: true, blending: CustomBlending, blendSrc: DstColorFactor, blendDst: ZeroFactor,
      fragmentShader: `
        ${volume ? cloudTransmissionShader("") : SURFACE_TRANSMISSION_GLSL}
        uniform vec3 directions[9];
        void main() {
          ivec2 tile = ivec2(gl_FragCoord.xy) / ${N};
          vec2 index = gl_FragCoord.xy - vec2(tile) * ${N}.0;
          vec2 q = (index - ${N}.0 * 0.5) / ${HALF}.0;
          vec2 origin = q * (1.0 + 3.0 * abs(q)) * ${SCALE_M}.0;
          vec3 ray = directions[tile.y * 3 + tile.x];
          float t = ${volume ? "transmissionFrom(origin, ray, 1.e9)" : "surfaceBeam(origin, ray)"};
          gl_FragColor = vec4(t);
        }`
    })
    this.materials.set(layer, material)
    return material
  }

  // In a single thin deck, all nine sampling locations translate by the
  // same vector. Anchor the grid to the field in 4 m steps and apply the
  // entire residual at lookup (under a quarter of the finest grid step on
  // either axis). Deterministic on seek. Volumes also evolve and curve.
  private surface(layers: Layer[], source: DiscTransmission): string | undefined {
    this.shift.setScalar(0)
    const u = layers[0]
    if (layers.length !== 1 || u instanceof VolumetricCloudLayer) return
    const scale = u.fieldScale.value
    const anchor = this.fieldOffset.value.copy(u.fieldOffset.value)
      .divideScalar(4 * scale).round().multiplyScalar(4 * scale)
    this.shift.subVectors(u.fieldOffset.value, anchor).divideScalar(scale)
    return [anchor.x, anchor.z, scale, u.layerHeight.value, u.coverage.value, u.opticalDensity.value,
      u.fibrous.value, openingKey(u), ...source.directions.flatMap(d => d.toArray())].join(",")
  }

  draw(renderer: WebGLRenderer, layers: Layer[], source: DiscTransmission, playing = false) {
    for (const [layer, material] of this.materials) if (!layers.includes(layer)) {
      material.dispose()
      this.materials.delete(layer)
    }
    const key = this.surface(layers, source)
    if (key && key === this.surfaceKey) return this.map.texture
    // A volume also deforms. Bound drift from the last raster to 1/16
    // of the finest ground cell and at most 5 microradians per incident ray.
    // Always use the current density on a still or seek.
    const limit = SCALE_M / (16 * HALF)
    const state = key || !playing ? [] : [...source.directions.flatMap(d => d.toArray().map(v => v * limit / .000005)),
      ...layers.flatMap(extinctionState)]
    if (!key && playing && this.materials.size === layers.length && layers.every(layer => this.materials.has(layer))
      && withinDrift(state, this.previous, limit)) return this.map.texture
    this.surfaceKey = undefined
    const previous = renderer.getRenderTarget()
    const face = renderer.getActiveCubeFace(), level = renderer.getActiveMipmapLevel()
    const clear = renderer.autoClear, alpha = renderer.getClearAlpha(), shadows = renderer.shadowMap.autoUpdate
    renderer.getClearColor(this.colour)
    this.directions.value = source.directions
    try {
      renderer.autoClear = false
      renderer.shadowMap.autoUpdate = false
      renderer.setRenderTarget(this.rays)
      renderer.setClearColor(0xffffff, 1)
      renderer.clear(true, false, false)
      for (const layer of layers) {
        const material = this.materials.get(layer) ?? this.material(layer)
        if (!key && !(layer instanceof VolumetricCloudLayer)) this.fieldOffset.value.copy(layer.fieldOffset.value)
        this.plane.material = material
        renderer.render(this.scene, this.camera)
      }
      renderer.setRenderTarget(this.map)
      this.plane.material = this.resolve
      renderer.render(this.scene, this.camera)
      this.previous = state
      this.surfaceKey = key
      return this.map.texture
    } finally {
      renderer.setRenderTarget(previous, face, level)
      renderer.setClearColor(this.colour, alpha)
      renderer.autoClear = clear
      renderer.shadowMap.autoUpdate = shadows
    }
  }

  dispose(): void {
    this.rays.dispose()
    this.map.dispose()
    this.resolve.dispose()
    this.plane.geometry.dispose()
    for (const material of this.materials.values()) material.dispose()
    this.materials.clear()
  }
}
