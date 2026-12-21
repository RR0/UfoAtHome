import { Color, ColorManagement, DataTexture, FloatType, Fog, RGBAFormat, ShaderChunk, Vector3, Vector4 } from "three"
import type { Material, MeshLambertMaterial, RGB, Texture } from "three"
import { AerialPerspective } from "../engine/atmosphere/AerialPerspective.js"
import type { Rgb } from "../engine/atmosphere/AerialPerspective.js"
import { AtmosphereProfile } from "../engine/atmosphere/AtmosphereProfile.js"
import { aerialSampling, type AerialVolume } from "./AerialVolume.js"
import { CLOUD_SHADOW_GLSL } from "./CloudShadows.js"
import { AerialAdjacency } from "../engine/atmosphere/AerialAdjacency.js"

/** Three calls fog.color.getRGB for each material. Supply the angular
 * texture alongside the usual channels through the same uniform, so each
 * camera reads its own scene's field, including during offscreen passes. */
class Airlight extends Color {
  readonly data = new Float32Array(AerialPerspective.AZIMUTHS * 4)
  readonly ring = new DataTexture(this.data, AerialPerspective.AZIMUTHS, 1, RGBAFormat, FloatType)
  volume?: AerialVolume
  readonly replaced = new Vector4()
  readonly clearBeam = new Vector3()
  readonly eye = new Vector3()
  readonly projection = new Vector3()
  cloudMap?: Texture
  casts = true
  through = 0

  override getRGB(target: RGB & {
    volume?: Texture, scale?: number, replaced?: Vector4, pattern?: boolean
    ring?: DataTexture, through?: number, clearBeam?: Vector3, eye?: Vector3, projection?: Vector3, cloudMap?: Texture, casts?: boolean
  }, colorSpace?: string): RGB {
    // Only the scene's linear targets have radiance in the same units.
    if ("isColor" in target) {
      target.ring = this.ring
      target.volume = this.volume?.texture ?? this.ring
      target.scale = this.volume?.scale ?? 0
      target.replaced = this.replaced
      target.pattern = !this.volume || !!this.volume.residual
      target.clearBeam = this.clearBeam
      target.eye = this.eye
      target.projection = this.projection
      target.cloudMap = this.cloudMap ?? this.ring
      target.casts = this.casts
      target.through = !colorSpace || colorSpace === ColorManagement.workingColorSpace ? this.through : 0
    }
    return super.getRGB(target, colorSpace)
  }
}

/**
 * The air between the eye and everything real in the scene — see AerialPerspective — drawn by
 * three.js's own fog, whose chunks it replaces.
 *
 * Replaces, rather than adds a pass, because every material that stands for something real
 * already takes the fog (the ground, the relief, the decor, the roads, the bodies of an
 * interpretation, whatever glTF they arrive as), and everything that must not (the sky, which is
 * that same air seen whole; the stars; the account's own phenomena, which are what the observer
 * SAW and already hold whatever haze was in the way) already says `fog: false`. So one change
 * reaches all of them, and a model loaded tomorrow is hazed without anyone remembering to.
 *
 * What the stock fog could not do, and why it was only ever a disguise for the ground disc's rim:
 * a single grey factor on the distance from the camera plane. Air is not that. It dims blue more
 * than red, so a thing is reddened while the air laid over it is blue; it thins with height, so a
 * crew at 1 500 m sees through a fraction of the haze a man on the ground does; and it depends on
 * the weather. Here, per channel, `T = exp(−(σ_air·ρ_air + σ_haze·ρ_haze)·d)`, the densities
 * averaged along the actual line from the eye to the fragment, and the fragment becomes
 * `colour·T + airlight·(1 − T)`. High-altitude airglow is excluded from that local airlight.
 *
 * The near and far slots carry extinction at 550 nm at the scene's ground. The colour is the
 * mean airlight. Solar and lunar radiance come from the finite spectral path when available.
 * Other sources and the fallback use a directional horizon approximation.
 */
export class AerialFog extends Fog {
  override color = new Airlight()
  private offsets?: Float32Array

  constructor() {
    super(0, 0, 0)
    this.color.setRGB(0, 0, 0)
    AerialFog.install()
    this.color.ring.needsUpdate = true
  }

  setDirections(offsets: Float32Array | undefined, through: number, volume?: AerialVolume): void {
    this.color.through = offsets || volume ? through : 0
    this.color.volume = volume
    if (volume) {
      this.color.replaced.set(...volume.replaced, volume.altitudeM)
      offsets = volume.residual
    }
    if (!offsets || this.offsets === offsets) return
    this.offsets = offsets
    for (let i = 0; i < AerialPerspective.AZIMUTHS; i++) {
      for (let c = 0; c < 3; c++) this.color.data[i * 4 + c] = offsets[i * 3 + c]
    }
    this.color.ring.needsUpdate = true
  }

  dispose(): void {
    this.color.ring.dispose()
  }

  /** The air of this instant, for a scene whose ground is at `groundAltitudeM` above sea level. */
  setAir(air: AerialPerspective, groundAltitudeM: number, airlight: readonly [number, number, number]): void {
    const { rayleigh, aerosol } = air.extinctionAt(groundAltitudeM)
    this.near = rayleigh
    this.far = aerosol
    this.color.setRGB(airlight[0], airlight[1], airlight[2])
  }

  /**
   * Fades a flat disc laid out to `endM` out over its last stretch, from `startM`, so the sky drawn
   * behind it shows through: its edge would otherwise stand out against the sky below the horizon as
   * a line. It used to fade into one horizon colour, the sky's average all around; the sky under the
   * horizon is not one colour (at dawn the Sun's side is far brighter than the other), so the rim
   * stood out as a light or dark line wherever the relief let it through, and blinked with each of
   * a walking observer's steps as the relief's own edge rose and fell over it (Valensole). What is
   * behind the rim is the sky itself, so fading to transparent meets it exactly, whatever the
   * direction and the hour. The only surface that needs it: the relief fades out on its own (see
   * TerrainMeshBuilder), and nothing else ends at the edge of the world.
   */
  static fadeRim(material: Material, startM: number, endM: number): void {
    material.transparent = true
    material.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <fog_fragment>", `#include <fog_fragment>
          #ifdef USE_FOG
            gl_FragColor.a *= 1.0 - smoothstep(${startM.toFixed(1)}, ${endM.toFixed(1)}, length(vAerialWorld.xz - cameraPosition.xz));
          #endif`)
    }
    material.customProgramCacheKey = () => `aerial-rim-${startM.toFixed(1)}-${endM.toFixed(1)}`
    material.needsUpdate = true
  }

  /**
   * Makes a surface of ground take the air as ground seen from above does: its own light thinned along the line of sight as anything's is,
   * but what replaces it mostly the light of the ground round it rather than the sky's (see AerialAdjacency). That ground is read from the
   * surface's own picture, at the coarseness of where the light comes from (a median of two or three kilometres at a slant), never finer
   * than the picture is already drawn at; `texelM` is how much ground one of its texels covers. Only the ground: an aircraft or a house is
   * small against what surrounds it, and the sky's law stays theirs.
   *
   * Laid on the albedo, before the light: the surface's colour becomes (own · T + round · w · (1 − T)) / k, with k = T + w · (1 − T), and
   * the fog then keeps k of what is lit and lays the sky over the rest — which is the single-scattering sum, since the light is linear in
   * the albedo. The neighbourhood is lit as the point itself is, its own shade and slope not being known there.
   */
  static ground(material: MeshLambertMaterial, texelM: number): void {
    const previous = material.onBeforeCompile
    const previousKey = material.customProgramCacheKey()
    material.defines = { ...material.defines, AERIAL_ADJACENCY: "" }
    material.onBeforeCompile = (shader, renderer) => {
      previous.call(material, shader, renderer)
      const table = AerialAdjacency.table()
      shader.uniforms.aerialGroundHaze = { value: [...table.haze] }
      shader.uniforms.aerialGroundAir = { value: [...table.air] }
      shader.uniforms.aerialNeighbourRadius = { value: [...table.radiusM] }
      shader.uniforms.aerialTexelM = { value: texelM }
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform float aerialTexelM;")
        .replace("#include <emissivemap_fragment>", `#if defined(USE_FOG) && defined(USE_MAP) && defined(AERIAL_ADJACENCY)
{
  vec3 aerialT;
  vec3 aerialW;
  float aerialE;
  aerialAdjacency(aerialT, aerialW, aerialE);
  vec3 aerialK = aerialT + aerialW * (1.0 - aerialT);
  vec2 aerialTexels = vMapUv * vec2(textureSize(map, 0));
  float aerialDrawn = 0.5 * log2(max(max(dot(dFdx(aerialTexels), dFdx(aerialTexels)), dot(dFdy(aerialTexels), dFdy(aerialTexels))), 1.0));
  float aerialLevel = max(log2(max(aerialTable(aerialNeighbourRadius, aerialE) / aerialTexelM, 1.0)), aerialDrawn);
  vec3 aerialRound = diffuse * textureLod(map, vMapUv, aerialLevel).rgb;
  diffuseColor.rgb = (diffuseColor.rgb * aerialT + aerialRound * aerialW * (1.0 - aerialT)) / max(aerialK, vec3(1e-4));
}
#endif
#include <emissivemap_fragment>`)
    }
    material.customProgramCacheKey = () => `${previousKey}-aerial-ground`
    material.needsUpdate = true
  }

  private static installed = false

  /** Replaces three's fog chunks, once for the page — they are global, which is the point. */
  static install(): void {
    if (AerialFog.installed) return
    AerialFog.installed = true
    const n = AerialPerspective.AZIMUTHS
    const reference = new AerialPerspective(1)
    const rayleigh = reference.rayleighRatios
    const haze: Rgb = [reference.aerosol[0] / reference.aerosol[1], 1, reference.aerosol[2] / reference.aerosol[1]]
    const vec3 = (rgb: Rgb) => `vec3(${rgb.map(x => x.toFixed(4)).join(", ")})`
    const air = AtmosphereProfile.RAYLEIGH_SCALE_HEIGHT_M.toFixed(1)
    const hazeHeight = AtmosphereProfile.AEROSOL_SCALE_HEIGHT_M.toFixed(1)
    ShaderChunk.fog_pars_vertex = `
      #ifdef USE_FOG
        varying vec3 vAerialWorld;
      #endif`
    // From the view-space position every shader that takes fog already has, sprites included: the
    // view matrix is a rotation and a translation, so its transpose undoes the one about the eye.
    ShaderChunk.fog_vertex = `
      #ifdef USE_FOG
        vAerialWorld = cameraPosition + transpose(mat3(viewMatrix)) * mvPosition.xyz;
      #endif`
    // Three puts shadow casters first (stable sort). The celestial light is
    // inserted first, so when it casts no shadow it follows all the casters.
    // Apply cloud extinction before the ordinary terrain / object shadow.
    ShaderChunk.lights_fragment_begin = ShaderChunk.lights_fragment_begin.replace(
      "getDirectionalLightInfo( directionalLight, directLight );", `$&
        #if defined( USE_FOG ) && ! defined( FOG_EXP2 )
          if (UNROLLED_LOOP_INDEX == (fogColor.casts ? 0 : NUM_DIR_LIGHT_SHADOWS)) {
            directLight.color = cloudBeamAt(vAerialWorld, directLight.color);
          }
        #endif`)
    ShaderChunk.fog_pars_fragment = `
      #ifdef USE_FOG
        varying vec3 vAerialWorld;
        #ifdef FOG_EXP2
          uniform vec3 fogColor;
          uniform float fogDensity;
        #else
          uniform float fogNear;
          uniform float fogFar;
          struct Airlight {
            float r; float g; float b; float through; sampler2D ring;
            sampler2D volume; float scale; vec4 replaced; bool pattern;
            vec3 clearBeam; vec3 eye; vec3 projection; sampler2D cloudMap; bool casts;
          };
          uniform Airlight fogColor;
          ${CLOUD_SHADOW_GLSL}
          ${aerialSampling}
          vec3 aerialLight(vec3 ray) {
            // North is -Z and east +X. Interpolate around the closed ring.
            // Extend it over the unit disc by linear interpolation towards
            // the azimuthal mean on the vertical axis (no pole or seam).
            float horizontal = length(ray.xz);
            vec3 mean = vec3(fogColor.r, fogColor.g, fogColor.b);
            if (fogColor.through == 0.0) return mean;
            float azimuth = horizontal > 0.0 ? fract(atan(ray.x, -ray.z) * 0.15915494309189535) : 0.0;
            if (fogColor.scale > 0.0) {
              mean += fogColor.through * (aerialPath(ray, azimuth) - fogColor.replaced.xyz);
            }
            if (!fogColor.pattern || horizontal == 0.0) return max(mean, vec3(0.0));
            float bin = azimuth * ${n}.0;
            int i = min(int(bin), ${n-1});
            vec3 a = texelFetch(fogColor.ring, ivec2(i, 0), 0).rgb;
            vec3 b = texelFetch(fogColor.ring, ivec2((i + 1) % ${n}, 0), 0).rgb;
            return max(vec3(0.0), mean + mix(a, b, bin - float(i)) * (fogColor.through * horizontal / length(ray)));
          }
        #endif
        // The mean of exp(-h/H) along the straight line from the eye's height to this one's.
        float aerialMeanDensity(float from, float to, float scaleHeight) {
          float rise = to - from;
          if (abs(rise) < 0.01) return exp(-from / scaleHeight);
          return scaleHeight * (exp(-from / scaleHeight) - exp(-to / scaleHeight)) / rise;
        }
        // The air's and the haze's extinction per metre, per channel, averaged along the line from the eye to this fragment.
        void aerialExtinctions(out vec3 air, out vec3 haze) {
          air = fogNear * ${vec3(rayleigh)} * aerialMeanDensity(cameraPosition.y, vAerialWorld.y, ${air});
          haze = fogFar * ${vec3(haze)} * aerialMeanDensity(cameraPosition.y, vAerialWorld.y, ${hazeHeight});
        }
        #ifdef AERIAL_ADJACENCY
          // See AerialAdjacency: the ground's share in what the air lays over ground, sampled every ${AerialAdjacency.ELEVATION_STEP_DEG}°.
          uniform float aerialGroundHaze[${AerialAdjacency.ELEVATIONS_DEG.length}];
          uniform float aerialGroundAir[${AerialAdjacency.ELEVATIONS_DEG.length}];
          uniform float aerialNeighbourRadius[${AerialAdjacency.ELEVATIONS_DEG.length}];
          float aerialTable(float values[${AerialAdjacency.ELEVATIONS_DEG.length}], float elevationDeg) {
            float position = clamp(elevationDeg, 0.0, 90.0) / ${AerialAdjacency.ELEVATION_STEP_DEG.toFixed(1)};
            int below = min(int(floor(position)), ${AerialAdjacency.ELEVATIONS_DEG.length - 2});
            return mix(values[below], values[below + 1], position - float(below));
          }
          // T, the share w of the ground in what replaces it, and the elevation the eye is at from here.
          void aerialAdjacency(out vec3 transmittance, out vec3 groundWeight, out float elevationDeg) {
            vec3 air;
            vec3 haze;
            aerialExtinctions(air, haze);
            float distance = length(vAerialWorld - cameraPosition);
            transmittance = exp(-(air + haze) * distance);
            elevationDeg = degrees(asin(clamp((cameraPosition.y - vAerialWorld.y) / max(distance, 0.001), -1.0, 1.0)));
            groundWeight = (air * aerialTable(aerialGroundAir, elevationDeg)
              + haze * ${AtmosphereProfile.AEROSOL_SINGLE_SCATTERING_ALBEDO.toFixed(4)} * aerialTable(aerialGroundHaze, elevationDeg))
              / max(air + haze, vec3(1e-12));
          }
        #endif
      #endif`
    ShaderChunk.fog_fragment = `
      #ifdef USE_FOG
        #ifdef FOG_EXP2
          float fogFactor = 1.0 - exp(-fogDensity * fogDensity * dot(vAerialWorld - cameraPosition, vAerialWorld - cameraPosition));
          gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor);
        #else
          vec3 airlight = aerialLight(vAerialWorld - cameraPosition);
          #ifdef AERIAL_ADJACENCY
            // The ground's own share was laid in already, from the ground round it (see AerialFog.ground): only the sky's is laid here.
            vec3 aerialTransmittance;
            vec3 aerialGround;
            float aerialElevation;
            aerialAdjacency(aerialTransmittance, aerialGround, aerialElevation);
            vec3 aerialKept = aerialTransmittance + aerialGround * (1.0 - aerialTransmittance);
            gl_FragColor.rgb = gl_FragColor.rgb * aerialKept + airlight * (1.0 - aerialKept);
          #else
            vec3 aerialAir;
            vec3 aerialHaze;
            aerialExtinctions(aerialAir, aerialHaze);
            vec3 aerialTransmittance = exp(-(aerialAir + aerialHaze) * length(vAerialWorld - cameraPosition));
            gl_FragColor.rgb = gl_FragColor.rgb * aerialTransmittance + airlight * (1.0 - aerialTransmittance);
          #endif
        #endif
      #endif`
  }
}
