import {BufferAttribute, BufferGeometry, OrthographicCamera, Points, RawShaderMaterial, Scene,
  GLSL3, WebGLRenderTarget, type Texture, type WebGLRenderer} from "three"
import type {AerialSourceBasis} from "./AerialVolume.js"

export type DirectDarknessState = "dark" | "lit" | "pending"

/** Prove that both native direct-scattering coefficient terms are zero for one
 * source. Phase functions, azimuth and nonnegative irradiance cannot turn these
 * zero coefficients into light; the multiple-scattering term is not examined.
 * The caller must establish that the descriptor is the current native basis.
 * Pending/new epochs retain native rendering. No texel readback or GPU wait. */
export class AerialDirectDarkness {
  private readonly target = new WebGLRenderTarget(1, 1, {depthBuffer: false})
  private readonly geometry = new BufferGeometry()
  private readonly material = new RawShaderMaterial({
    glslVersion: GLSL3, depthTest: false, depthWrite: false, colorWrite: false,
    uniforms: {terms: {value: null}, layer: {value: 0}},
    vertexShader: `precision highp float;precision highp int;
      uniform highp sampler2D terms;uniform int layer;
      void main(){
        vec3 c=texelFetch(terms,ivec2(gl_VertexID%50,gl_VertexID/50+147*layer),0).rgb;
        bool dark=all(equal(floatBitsToUint(c)&uvec3(0x7fffffffu),uvec3(0u)));
        gl_Position=vec4(dark?2.:0.,0.,0.,1.);gl_PointSize=1.;
      }`,
    fragmentShader: "precision highp float;out vec4 value;void main(){value=vec4(1.);}",
  })
  private readonly scene = new Scene()
  private readonly camera = new OrthographicCamera()
  private entry?: {texture: Texture, revision: number, source: number, query?: WebGLQuery, state: DirectDarknessState}
  private disposed = false
  private readonly invalidate = () => { this.entry = undefined }

  constructor(private readonly renderer: WebGLRenderer) {
    this.geometry.setAttribute("position", new BufferAttribute(new Float32Array(50 * 147 * 3), 3))
    this.geometry.setDrawRange(0, 50 * 147)
    const points = new Points(this.geometry, this.material)
    points.frustumCulled = false
    this.scene.add(points)
    renderer.domElement.addEventListener("webglcontextlost", this.invalidate)
    renderer.domElement.addEventListener("webglcontextrestored", this.invalidate)
  }

  poll(basis: AerialSourceBasis, source: 1 | 2): DirectDarknessState {
    const image = basis.texture.image as {width?: number, height?: number} | undefined
    if (this.disposed || (source !== 1 && source !== 2) || !Number.isSafeInteger(basis.revision)
      || basis.revision < 0 || image?.width !== 75 || image?.height !== 294) return "pending"
    const old = this.entry
    const matches = old?.texture === basis.texture && old.revision === basis.revision && old.source === source
    // Illumination changes do not invalidate a proof about the raw zero terms.
    if (matches && !old.query) return old.state
    const gl = this.renderer.getContext() as WebGL2RenderingContext
    if (gl.isContextLost()) return "pending"
    if (matches) {
      if (old.query && gl.getQueryParameter(old.query, gl.QUERY_RESULT_AVAILABLE)) {
        old.state = gl.getQueryParameter(old.query, gl.QUERY_RESULT) ? "lit" : "dark"
        gl.deleteQuery(old.query)
        old.query = undefined
      }
      return old.state
    }
    if (old?.query) gl.deleteQuery(old.query)
    this.entry = undefined
    if (gl.getQuery(gl.ANY_SAMPLES_PASSED, gl.CURRENT_QUERY)
      || gl.getQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, gl.CURRENT_QUERY)) return "pending"
    const query = gl.createQuery()
    if (!query) return "pending"
    this.material.uniforms.terms.value = basis.texture
    this.material.uniforms.layer.value = source - 1
    const r = this.renderer, target = r.getRenderTarget(), face = r.getActiveCubeFace(), mip = r.getActiveMipmapLevel(), auto = r.autoClear
    try {
      r.autoClear = false
      r.setRenderTarget(this.target)
      gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, query)
      try { r.render(this.scene, this.camera) }
      finally { gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE) }
      this.entry = {texture: basis.texture, revision: basis.revision, source, query, state: "pending"}
    } finally {
      r.autoClear = auto
      r.setRenderTarget(target, face, mip)
      if (!this.entry) gl.deleteQuery(query)
    }
    return "pending"
  }

  dispose(): void {
    if (this.disposed) return
    this.disposed = true
    this.renderer.domElement.removeEventListener("webglcontextlost", this.invalidate)
    this.renderer.domElement.removeEventListener("webglcontextrestored", this.invalidate)
    if (this.entry?.query) (this.renderer.getContext() as WebGL2RenderingContext).deleteQuery(this.entry.query)
    this.entry = undefined
    this.geometry.dispose()
    this.material.dispose()
    this.target.dispose()
  }
}
