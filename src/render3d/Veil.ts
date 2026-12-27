import { Color, Mesh, PlaneGeometry, ShaderMaterial } from "three"
import { FiniteLight } from "./FiniteLight.js"

/**
 * The veiling glare round a bright source at the eye: the light an eye's media scatter sideways on
 * the way to the retina, which lays a luminance over everything near the source's direction.
 *
 * Its law is Stiles and Holladay's, the one the CIE's disability glare keeps: a veiling luminance
 * of k·E/θ² candela per square metre at θ degrees from a source giving an illuminance E, lux, at
 * the eye, with k = 10. It is why the stars near a full Moon are gone, why a planet low in the dusk
 * wears a halo, and why a streetlamp's surroundings drown: nothing to do with the air, all of it in
 * the eye. Inside the source's own disc there is no angle left to divide by, and the veil is held.
 *
 * The Sun's own veil is drawn by the lens flare's pass, over the whole frame (see LensFlareEffect's
 * glare()); this is the same law for everything else bright enough to have one.
 */
export class Veil {
  /** Stiles and Holladay's constant: cd/m² of veil per lux at the eye, times degrees squared. */
  static readonly K = 10
  /**
   * The same constant for a camera's or a phone's lens: the glass and its barrel scatter far less than an eye's media, so the Sun's white
   * core through a lens is smaller than the one an eye is dazzled by. ASSUMED about a tenth, then checked on a phone's photograph of a halo
   * (Royan, 29 October 2026, see the halo demo): its white core is a degree and a half across.
   */
  static readonly LENS_K = 1.5
  /** Where a veil stops being worth drawing: a thousandth of the eye's semi-saturation. */
  static readonly FAINTEST = 1e-3
  /**
   * Where a veil that is in the eye is drawn: over the relief (1), the decor (2), the clouds (5) and the rain (6), as it is over
   * everything one sees. The default of 0 draws it under the relief, which cut the glare of a body off along the horizon.
   */
  static readonly OVER_EVERYTHING = 7
  /**
   * Never wider than this, whatever the source. The law is measured out to about thirty degrees, but a source brighter than the Sun (the
   * Chelyabinsk superbolide) still saturates the eye there, and a veil cut at thirty was a white disc with a hard rim: past what was
   * measured, the law is carried on, and faded out over the outer half of the radius (see FRAGMENT).
   */
  static readonly MAX_RADIUS_DEG = 80

  readonly mesh: Mesh<PlaneGeometry, ShaderMaterial>

  constructor(name: string, renderOrder = 0) {
    this.mesh = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
      uniforms: {
        uColor: { value: new Color(0, 0, 0) },
        uTanRadius: { value: 0.1 },
        uSourceDeg: { value: 0.25 },
        uInnerDeg: { value: 0 },
        uShare: { value: 1 }
      },
      vertexShader: Veil.VERTEX,
      fragmentShader: Veil.FRAGMENT,
      depthWrite: false,
      depthTest: false,
      fog: false
    }))
    FiniteLight.adds(this.mesh.material)
    this.mesh.name = name
    this.mesh.renderOrder = renderOrder
    this.mesh.frustumCulled = false
    this.mesh.visible = false
  }

  /** How far out a veil of this strength (k·E, relative) is worth drawing, degrees. */
  static radiusDeg(strength: number): number {
    return Math.min(Veil.MAX_RADIUS_DEG, Math.sqrt(Math.max(strength, 0) / Veil.FAINTEST))
  }

  /**
   * Stands the veil round a source at `position`.
   *
   * @param illuminance The source's illuminance at the eye, per channel, relative like the scene's
   *   light (see ScatteredSky.relativeScale).
   * @param sourceDeg The source's own angular radius, degrees: the veil is held inside it.
   * @param innerDeg For a point: the angle inside which the veil is held, degrees — the point's own
   *   image, drawn for itself (see PointSources). A first version faded the veil out inside a
   *   degree instead, and Venus wore a dark ring between its point and its glow, like a Moon.
   */
  shine(position: { x: number, y: number, z: number }, illuminance: readonly [number, number, number], sourceDeg: number, innerDeg = 0): void {
    const strength = Veil.K * Math.max(illuminance[0], illuminance[1], illuminance[2])
    const radiusDeg = Veil.radiusDeg(strength)
    if (radiusDeg <= Math.max(sourceDeg, innerDeg)) {
      this.mesh.visible = false
      return
    }
    this.mesh.visible = true
    this.mesh.position.set(position.x, position.y, position.z)
    const uniforms = this.mesh.material.uniforms
    ;(uniforms.uColor.value as Color).setRGB(Veil.K * illuminance[0], Veil.K * illuminance[1], Veil.K * illuminance[2])
    uniforms.uTanRadius.value = Math.tan((radiusDeg * Math.PI) / 180)
    uniforms.uSourceDeg.value = sourceDeg
    uniforms.uInnerDeg.value = innerDeg
  }

  hide(): void {
    this.mesh.visible = false
  }

  /** How much of the source the eye sees, 0 to 1: a Moon behind the roof of the van the observer drives has no veil in the eye. */
  set share(share: number) {
    this.mesh.material.uniforms.uShare.value = share
  }

  dispose(): void {
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }

  private static readonly VERTEX = /* glsl */ `
    uniform float uTanRadius;
    varying vec2 vOffset;
    void main() {
      vOffset = position.xy;
      vec4 centre = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      // Across the line of sight to the source, not across the camera's axis: the same disc round the source for every camera that draws it,
      // and its angles exact. Laid in the camera's own plane, it was not drawn at all by a face of the eye's cube that sees the source from the side
      // (see EquidistantProjectionPass), and the veil of the Chelyabinsk bolide ended on an arc where that face began.
      vec3 toward = normalize(centre.xyz);
      vec3 across = normalize(cross(toward, abs(toward.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
      vec3 up = cross(across, toward);
      centre.xyz += (across * position.x + up * position.y) * uTanRadius * length(centre.xyz);
      gl_Position = projectionMatrix * centre;
    }
  `

  private static readonly FRAGMENT = /* glsl */ `
    uniform vec3 uColor;
    uniform float uTanRadius;
    uniform float uSourceDeg;
    uniform float uInnerDeg;
    uniform float uShare;
    varying vec2 vOffset;
    void main() {
      float reach = length(vOffset);
      if (reach > 1.0) discard;
      float theta = max(degrees(atan(reach * uTanRadius)), max(uSourceDeg, uInnerDeg));
      float edge = degrees(atan(uTanRadius));
      // Less the veil at the edge, so the quad ends where the veil is already at its faintest, and faded over the outer half: a veil so
      // strong it is still white at its edge would otherwise end on a rim.
      float veil = max(1.0 / (theta * theta) - 1.0 / (edge * edge), 0.0) * (1.0 - smoothstep(0.5 * edge, edge, theta));
      gl_FragColor = vec4(uColor * veil * uShare, 1.0);
      ${FiniteLight.ADDED_GLSL}
    }
  `
}
