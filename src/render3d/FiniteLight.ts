import { AddEquation, CustomBlending, OneFactor, ShaderChunk, SrcAlphaFactor, type Material } from "three"

/**
 * Keeps what a material writes within what the picture can hold: no more than BRIGHTEST, never less than nothing, never "not a number".
 *
 * The picture is drawn into half floats, whose largest value is 65 504. A material lit far past it (a smooth surface catching the Sun's own
 * glint) wrote infinity; the passes after it (the ghosts, the glow, the probe's blur) took that infinity into sums and differences and made
 * "not a number" of it, which shows black and spreads, and the probe, a photograph of the scene that the water then reflects, carried it
 * into the next photograph: on an iPhone, the gulls of Lorient went white at the bottom of the frame, then black, all of it, for good, even
 * paused or played back from the start (2026-11-17).
 *
 * Done in three's own chunk, once for the page, as the air is (see AerialFog.install): every lit material ends there. A GPU's clamp gives
 * a finite answer for "not a number" (it takes the other operand), which a test `x != x` would not do once a compiler assumed it never is.
 */
export class FiniteLight {
  /** The most a material writes, relative: under a half float's largest, as SceneRenderer.BRIGHTEST_RELATIVE. */
  static readonly BRIGHTEST = 60000

  private static installed = false

  static install(): void {
    if (FiniteLight.installed) return
    FiniteLight.installed = true
    ShaderChunk.opaque_fragment = `
      outgoingLight = clamp( outgoingLight, 0.0, ${FiniteLight.BRIGHTEST.toFixed(1)} );
      ${ShaderChunk.opaque_fragment}
      #ifdef ${FiniteLight.ADDED}
        ${FiniteLight.ADDED_GLSL}
      #endif`
  }

  private static readonly ADDED = "ADDED_LIGHT"

  /** Ends the fragment shader of a material that adds its light (see adds): its light, and in alpha what is kept of what is behind it. */
  static readonly ADDED_GLSL = `gl_FragColor.rgb = clamp( gl_FragColor.rgb * gl_FragColor.a, 0.0, ${FiniteLight.BRIGHTEST.toFixed(1)} );
        gl_FragColor.a = 1.0 - max( gl_FragColor.r, max( gl_FragColor.g, gl_FragColor.b ) ) / ${FiniteLight.BRIGHTEST.toFixed(1)};`

  /**
   * Makes `material` add its light to what is behind it without the sum ever passing BRIGHTEST. Each light held to it was not enough: the
   * head of the Chelyabinsk bolide on its own trail, each near 60 000, add up past a half float's 65 504. A Mac's GPU holds such a sum to
   * the largest it can store, but an iPhone showed a black patch there (2026-12-27).
   *
   * What is behind is kept in the share the light leaves under BRIGHTEST: s + d (1 - s / BRIGHTEST) is never over it, and for a light a
   * thousandth of it or less is the plain sum. A shader of its own must end with ADDED_GLSL; three's materials get it from their chunk.
   */
  static adds(material: Material): void {
    FiniteLight.install()
    material.defines = { ...material.defines, [FiniteLight.ADDED]: "" }
    material.transparent = true
    material.blending = CustomBlending
    material.blendEquation = AddEquation
    material.blendSrc = OneFactor
    material.blendDst = SrcAlphaFactor
    // Alpha is added as AdditiveBlending does: over a lamp's pixel it takes the lamp's mark away (see LampMark).
    material.blendSrcAlpha = OneFactor
    material.blendDstAlpha = OneFactor
  }
}
