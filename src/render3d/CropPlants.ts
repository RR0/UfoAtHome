import { BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, MeshLambertMaterial, Uint32BufferAttribute, type MeshStandardMaterial, type Object3D, type Texture, type Vector3 } from "three"

/** The grid a piece of a field stands on (see buildCrop), and how high its plants are before the size the recording states stretches it. */
export interface CropGrid {
  alongZ: number
  spacingZM: number
  alongX: number
  spacingXM: number
  heightM: number
}

/**
 * A piece of a planted field drawn with a model of one plant, in the place of the built-in domes: one mesh for all of them, as theirs is.
 *
 * The model is of ONE plant, one unit high, its first vertex over its foot (see scripts/build-crop-plants.mjs, which makes such a plant out of a
 * detailed model: pictures of it on a few cards). No two neighbours are alike: each is turned its own way, and some are a little smaller.
 */
export class CropPlants {
  /** The smallest plant of a field, as a share of the height stated, which is the tallest's. */
  private static readonly SMALLEST = 0.8
  /** One material a picture, shared by every piece of the field: the picture is the model's, which outlives the scene's decor. */
  private static readonly materials = new WeakMap<Texture, MeshLambertMaterial>()

  /**
   * `stretch` is what the piece is scaled by to be of the size stated (see DecorSystem.scaleFor): it spreads the rows, and is taken back out of the
   * plants, which keep their own proportions at the height stated.
   */
  static build(model: Object3D, grid: CropGrid, stretch: Vector3, seed: string): Mesh | undefined {
    let plant: Mesh | undefined
    model.traverse(part => { if (!plant && part instanceof Mesh) plant = part })
    const map = (plant?.material as MeshStandardMaterial | undefined)?.map
    const index = plant?.geometry.getIndex()
    if (!plant || !map || !index) return undefined
    const [position, normal, uv] = ["position", "normal", "uv"].map(name => plant!.geometry.getAttribute(name))
    const vertices = position.count
    const copies = grid.alongX * grid.alongZ
    const [positions, normals] = [new Float32Array(vertices * copies * 3), new Float32Array(vertices * copies * 3)]
    const uvs = new Float32Array(vertices * copies * 2)
    const indices = new Uint32Array(index.count * copies)
    const draw = CropPlants.draws(seed)
    const tall = grid.heightM * stretch.y
    let copy = 0
    for (let row = 0; row < grid.alongX; row++) {
      for (let step = 0; step < grid.alongZ; step++, copy++) {
        const [cos, sin] = CropPlants.turn(draw() * Math.PI * 2)
        const size = tall * (CropPlants.SMALLEST + (1 - CropPlants.SMALLEST) * draw())
        const x = (row - (grid.alongX - 1) / 2) * grid.spacingXM
        const z = (step - (grid.alongZ - 1) / 2) * grid.spacingZM
        for (let i = 0; i < vertices; i++) {
          const at = (copy * vertices + i) * 3
          const [px, pz, nx, nz] = [position.getX(i), position.getZ(i), normal.getX(i), normal.getZ(i)]
          positions[at] = x + (px * cos + pz * sin) * size / stretch.x
          positions[at + 1] = position.getY(i) * size / stretch.y
          positions[at + 2] = z + (pz * cos - px * sin) * size / stretch.z
          // A normal is divided by the stretch on its way to the scene: multiplied by it here.
          normals[at] = (nx * cos + nz * sin) * stretch.x
          normals[at + 1] = normal.getY(i) * stretch.y
          normals[at + 2] = (nz * cos - nx * sin) * stretch.z
          uvs[at / 3 * 2] = uv.getX(i)
          uvs[at / 3 * 2 + 1] = uv.getY(i)
        }
        for (let i = 0; i < index.count; i++) indices[copy * index.count + i] = index.getX(i) + copy * vertices
      }
    }
    const field = new BufferGeometry()
    field.setAttribute("position", new Float32BufferAttribute(positions, 3))
    field.setAttribute("normal", new Float32BufferAttribute(normals, 3))
    field.setAttribute("uv", new Float32BufferAttribute(uvs, 2))
    field.setIndex(new Uint32BufferAttribute(indices, 1))
    const mesh = new Mesh(field, CropPlants.material(map))
    mesh.castShadow = true
    mesh.receiveShadow = true
    // Its geometry is its own to free, its material every piece's (see DecorSystem.dispose).
    mesh.userData.sharedMaterial = true
    mesh.userData.cropBasePositions = positions.slice()
    mesh.userData.cropVerticesPerClump = vertices
    return mesh
  }

  private static material(map: Texture): MeshLambertMaterial {
    const cached = CropPlants.materials.get(map)
    if (cached) return cached
    const material = new MeshLambertMaterial({ name: "crop plants", map, alphaTest: 0.4, side: DoubleSide })
    material.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader
        // Seen from behind too: a material of two sides turns the normal over there, and half the cards of a plant would be lit from under the ground.
        .replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal *= faceDirection;\nnonPerturbedNormal = normal;")
        // A smaller picture averages the plant with the emptiness round it, and a far plant would lose its spikes, then itself, to the cut.
        .replace("#include <alphatest_fragment>", `vec2 plantTexel = vMapUv * vec2(textureSize(map, 0));
          float plantLevel = 0.5 * log2(max(dot(dFdx(plantTexel), dFdx(plantTexel)), dot(dFdy(plantTexel), dFdy(plantTexel))));
          diffuseColor.a *= 1.0 + 0.07 * clamp(plantLevel, 0.0, 5.0);
          #include <alphatest_fragment>`)
    }
    material.customProgramCacheKey = () => "rr0-crop-plants"
    CropPlants.materials.set(map, material)
    // Each patch owns its geometry. All patches retire this one material with the model's map.
    const release = () => {
      map.removeEventListener("dispose", release)
      CropPlants.materials.delete(map)
      material.dispose()
    }
    map.addEventListener("dispose", release)
    return material
  }

  private static turn(angle: number): [number, number] {
    return [Math.cos(angle), Math.sin(angle)]
  }

  /** Numbers from 0 to 1, the same ones for a same seed: the field is the same from one reading to the next. */
  private static draws(seed: string): () => number {
    let state = 2166136261
    for (let i = 0; i < seed.length; i++) state = Math.imul(state ^ seed.charCodeAt(i), 16777619)
    return () => {
      state = state + 0x9e3779b9 | 0
      let mixed = Math.imul(state ^ state >>> 16, 0x21f0aaad)
      mixed = Math.imul(mixed ^ mixed >>> 15, 0x735a2d97)
      return ((mixed ^ mixed >>> 15) >>> 0) / 4294967296
    }
  }
}
