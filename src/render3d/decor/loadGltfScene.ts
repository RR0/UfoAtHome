import { Cache, Mesh, SkinnedMesh, Texture, type BufferGeometry, type Material, type Object3D } from "three"
import { MeshRaycast } from "../MeshRaycast.js"

/**
 * Loads one glTF/GLB file into a scene graph, importing the loader itself only the first time.
 *
 * three.js's GLTFLoader is an addon, not part of the core, and it is around a hundred kilobytes.
 * Almost every recording has no model at all — the decor primitives are the default and the
 * fallback — so paying for the loader in the bundle everybody downloads would be paying for the
 * exception. The dynamic import puts it in its own chunk that is fetched the first time a recording
 * actually names a model, and never otherwise, which is what "téléchargés à la demande" means here
 * for the loader as much as for the models.
 *
 * Nothing about the result is decor-specific: what comes back is the file's own scene graph, at its
 * own scale and in its own orientation. Fitting it to what the recording measured is a separate
 * step, on purpose — see DecorSystem.fitToSize.
 */
export async function loadGltfScene(url: string): Promise<Object3D> {
  const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js")
  const loader = new GLTFLoader()
  return new Promise<Object3D>((resolve, reject) => {
    loader.load(
      url,
      // The file's movements travel with its scene, on Object3D's own `animations`: a body plays
      // them at the times its track states (see BodyKeyframe.motions).
      gltf => {
        MeshRaycast.installForModel(gltf.scene)
        resolve(Object.assign(gltf.scene, { animations: gltf.animations }))
      },
      undefined,
      // GLTFLoader reports failures as an ErrorEvent or an Error depending on where they happened
      // (network vs parse), and rejecting with a bare one of those loses the address entirely —
      // which is the single most useful thing to know when a model doesn't appear.
      error => reject(new Error(`Could not load 3D model ${url}: ${error instanceof Error ? error.message : String(error)}`))
    )
  })
}

/** Free the original file once its last copy has gone. Copies borrow its buffers and maps.
 * The environment, in contrast, is the renderer's reflection probe, shared with other models. */
export function disposeGltfScene(scene: Object3D): void {
  const geometries = new Set<BufferGeometry>()
  const materials = new Set<Material>()
  const textures = new Set<Texture>()
  scene.traverse(part => {
    if (!(part instanceof Mesh)) return
    if (part instanceof SkinnedMesh) part.skeleton.dispose()
    geometries.add(part.geometry)
    for (const material of Array.isArray(part.material) ? part.material : [part.material]) materials.add(material)
  })
  for (const geometry of geometries) geometry.dispose()
  for (const material of materials) {
    for (const [name, value] of Object.entries(material)) {
      if (value instanceof Texture && name !== "envMap" && !value.isRenderTargetTexture) textures.add(value)
    }
    material.dispose()
  }
  const images = new Set<ImageBitmap>()
  for (const texture of textures) {
    texture.dispose()
    // ImageBitmapLoader may share its decoded image across files if the host enables Three's cache.
    if (!Cache.enabled && typeof ImageBitmap !== "undefined" && texture.image instanceof ImageBitmap) images.add(texture.image)
  }
  for (const image of images) image.close()
}
