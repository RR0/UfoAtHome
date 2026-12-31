import { describe, expect, it, vi } from "vitest"
import { BoxGeometry, Group, Mesh, MeshBasicMaterial, Skeleton, SkinnedMesh, Texture, Vector3 } from "three"
import { BodySystem, BodyModelError, type BodyModelFailure } from "../../src/render3d/BodySystem.js"
import { GlassMaterial } from "../../src/render3d/GlassMaterial.js"
import type { BodyState } from "../../src/engine/interpretation/BodyPlacement.js"
import type { Veil } from "../../src/render3d/Veil.js"

/** An ellipsoid 10 m across, 400 m from the eye, giving out `luminanceCdM2` of its own. */
const glowing = (luminanceCdM2: number): BodyState => ({
  id: "ball", model: { id: "sphere" }, explains: [], eastM: 0, northM: 400, upM: 20,
  sizeM: { widthM: 10, lengthM: 10, heightM: 10 }, attitude: { headingDeg: 0, pitchDeg: 0, rollDeg: 0 },
  appearance: { color: "#88ffaa", albedo: 0.5, finish: "matt", luminanceCdM2, transparency: 0, haloScale: 1 }, throwsFlame: false
})

describe("opaque body preparation", () => {
  it("keeps the original glass and restores the faded material even when drawing fails", () => {
    const system = new BodySystem(async () => undefined as never, () => undefined, () => 1)
    const shell = new MeshBasicMaterial({ transparent: true, opacity: 0.4, depthWrite: false })
    const glass = new MeshBasicMaterial({ transparent: true, opacity: 0.3 })
    shell.userData.bodyOpacity = { transparent: false, depthWrite: true }
    glass.userData.bodyOpacity = { transparent: true, depthWrite: true }
    const mesh = new Mesh(new BoxGeometry(), [shell, glass])
    system.group.add(mesh)
    const version = shell.version
    expect(() => system.prepareOpaque(parts => {
      expect(parts.children).toHaveLength(1)
      const proxy = parts.children[0] as Mesh
      expect(proxy.geometry).toBe(mesh.geometry)
      expect(proxy.material).toBe(shell)
      expect(shell.transparent).toBe(false)
      expect(shell.depthWrite).toBe(true)
      expect(glass.transparent).toBe(true)
      throw Error("interrupted")
    })).toThrow("interrupted")
    expect(mesh.parent).toBe(system.group)
    expect(shell).toMatchObject({ transparent: true, depthWrite: false, opacity: 0.4 })
    expect(shell.version).toBeGreaterThan(version)
  })
})

describe("BodySystem veil", () => {
  it("keeps a distant light's apparent point and glare out of reflection and ambient probes", () => {
    const system = new BodySystem(async () => undefined as never, () => undefined, () => 1e-5)
    system.set([{ ...glowing(2e6), northM: 20000 }], {
      originX: 0, originZ: 0, originGroundY: 0, eye: new Vector3(0, 1.6, 0), pixelRad: 0.002
    })
    const excluded = system.screenOnly
    expect(system.pointSources.length).toBeGreaterThan(0)
    for (const point of system.pointSources) expect(excluded).toContain(point)
    expect(excluded.map(object => object.name)).toContain("body-veil:ball")
    expect(excluded.map(object => object.name)).not.toContain("body:ball")
  })

  const veilAfter = (luminanceCdM2: number): Veil | undefined => {
    const system = new BodySystem(async () => undefined as never, () => undefined, () => 1e-5)
    system.set([glowing(luminanceCdM2)], { originX: 0, originZ: 0, originGroundY: 0, eye: new Vector3(0, 1.6, 0) })
    return (system as unknown as { glares: Map<string, Veil> }).glares.get("ball")
  }
  const radiusOf = (veil: Veil) => Math.atan(veil.mesh.material.uniforms.uTanRadius.value as number) * 180 / Math.PI

  it("is thrown by a body that glows, and grows with how bright it is, however bright", () => {
    const dim = veilAfter(2e4)!
    const bright = veilAfter(2e5)!
    const brighter = veilAfter(2e6)!
    for (const veil of [dim, bright, brighter]) expect(veil.mesh.visible).toBe(true)
    // k·E/θ² falls to the faintest worth drawing at a radius that goes as the root of the luminance: a hundred times as bright, ten times as wide.
    expect(radiusOf(bright) / radiusOf(dim)).toBeGreaterThan(2.5)
    expect(radiusOf(brighter) / radiusOf(bright)).toBeGreaterThan(2.5)
    expect(radiusOf(brighter)).toBeLessThanOrEqual(30)
  })

  it("is not thrown by a body that does not glow", () => {
    const none = veilAfter(0)
    expect(none === undefined || none.mesh.visible === false).toBe(true)
  })

  /** The same body with a hill across the line of sight to the north, between 150 and 250 m from the eye, 300 m high. */
  const withHill = (northM: number): Veil | undefined => {
    const system = new BodySystem(async () => undefined as never, () => undefined, () => 1e-5)
    const state = { ...glowing(2e6), northM }
    // Scene z is south: the body stands at z = -northM.
    system.set([state], { originX: 0, originZ: 0, originGroundY: 0, eye: new Vector3(0, 1.6, 0), groundYAt: (_x, z) => -z > 150 && -z < 250 ? 300 : 0 })
    return (system as unknown as { glares: Map<string, Veil> }).glares.get("ball")
  }

  it("is hidden when the relief rises between the eye and the body, and shown over the relief when the body is in front of it", () => {
    const behind = withHill(400)
    expect(behind === undefined || behind.mesh.visible === false).toBe(true)
    const inFront = withHill(100)!
    expect(inFront.mesh.visible).toBe(true)
  })

  it("is drawn over the relief, the decor and the clouds, as it is in the eye", () => {
    expect(veilAfter(2e6)!.mesh.renderOrder).toBeGreaterThan(6)
  })

  describe("follows the shape", () => {
    const radius = (change: Partial<BodyState>): number => {
      const system = new BodySystem(async () => undefined as never, () => undefined, () => 1e-5)
      system.set([{ ...glowing(2e6), ...change }], { originX: 0, originZ: 0, originGroundY: 0, eye: new Vector3(0, 21.6, 0) })
      return radiusOf((system as unknown as { glares: Map<string, Veil> }).glares.get("ball")!)
    }

    it("when its length changes, which the eye sees end-on or not", () => {
      // 400 m to the north, the body's length lies along the line of sight: its width and height are what shows.
      const short = radius({ sizeM: { widthM: 10, lengthM: 10, heightM: 10 } })
      const long = radius({ sizeM: { widthM: 10, lengthM: 200, heightM: 10 } })
      expect(long).toBeCloseTo(short, 1)
      // Turned across the line of sight, the same body shows its length.
      const across = radius({ sizeM: { widthM: 10, lengthM: 200, heightM: 10 }, attitude: { headingDeg: 90, pitchDeg: 0, rollDeg: 0 } })
      expect(across).toBeGreaterThan(short * 2)
    })

    it("when its width or height changes", () => {
      expect(radius({ sizeM: { widthM: 40, lengthM: 10, heightM: 10 } })).toBeGreaterThan(radius({ sizeM: { widthM: 10, lengthM: 10, heightM: 10 } }) * 1.5)
      expect(radius({ sizeM: { widthM: 10, lengthM: 10, heightM: 40 } })).toBeGreaterThan(radius({ sizeM: { widthM: 10, lengthM: 10, heightM: 10 } }) * 1.5)
    })
  })

  it("is hidden behind a building of the decor, and shown beside it", () => {
    const wall = (eastM: number) => {
      const mesh = new Mesh(new BoxGeometry(60, 80, 4), new MeshBasicMaterial())
      mesh.position.set(eastM, 20, -200)
      const group = new Group()
      group.add(mesh)
      group.updateMatrixWorld(true)
      return group
    }
    const veil = (eastM: number): Veil | undefined => {
      const system = new BodySystem(async () => undefined as never, () => undefined, () => 1e-5)
      system.set([glowing(2e6)], { originX: 0, originZ: 0, originGroundY: 0, eye: new Vector3(0, 1.6, 0), occluders: [wall(eastM)] })
      return (system as unknown as { glares: Map<string, Veil> }).glares.get("ball")
    }
    const behind = veil(0)
    expect(behind === undefined || behind.mesh.visible === false).toBe(true)
    expect(veil(500)!.mesh.visible).toBe(true)
  })

  it("is seen through glass, as through the windscreen of the van the eye is in", () => {
    const pane = new Mesh(new BoxGeometry(4, 4, 0.01), new GlassMaterial(1.5))
    pane.position.set(0, 1.6, -1)
    const van = new Group()
    van.add(pane)
    van.updateMatrixWorld(true)
    const system = new BodySystem(async () => undefined as never, () => undefined, () => 1e-5)
    system.set([glowing(2e6)], { originX: 0, originZ: 0, originGroundY: 0, eye: new Vector3(0, 1.6, 0), occluders: [van] })
    expect((system as unknown as { glares: Map<string, Veil> }).glares.get("ball")!.mesh.visible).toBe(true)
  })

  it("is not hidden by a lamp of the decor, drawn as wide as its glare", () => {
    const lamp = new Mesh(new BoxGeometry(60, 80, 4), new MeshBasicMaterial())
    lamp.position.set(0, 20, -200)
    lamp.userData = { emissive: true, lightId: "lamp" }
    const tower = new Group()
    tower.add(lamp)
    tower.updateMatrixWorld(true)
    const system = new BodySystem(async () => undefined as never, () => undefined, () => 1e-5)
    system.set([glowing(2e6)], { originX: 0, originZ: 0, originGroundY: 0, eye: new Vector3(0, 1.6, 0), occluders: [tower] })
    expect((system as unknown as { glares: Map<string, Veil> }).glares.get("ball")!.mesh.visible).toBe(true)
  })

  describe("maskedShare", () => {
    const wallAt = (eastM: number) => {
      const mesh = new Mesh(new BoxGeometry(60, 80, 4), new MeshBasicMaterial())
      mesh.position.set(eastM, 20, -200)
      const group = new Group()
      group.add(mesh)
      group.updateMatrixWorld(true)
      return group
    }
    const shown = () => {
      const system = new BodySystem(async () => undefined as never, () => undefined, () => 1e-5)
      system.set([glowing(2e6)], { originX: 0, originZ: 0, originGroundY: 0, eye: new Vector3(0, 1.6, 0) })
      return system
    }

    it("tells how much of a body a building hides: all of it in front, none beside, nothing for a body not on show", () => {
      const system = shown()
      expect(system.maskedShare("ball", wallAt(0))).toBe(1)
      expect(system.maskedShare("ball", wallAt(500))).toBe(0)
      expect(system.maskedShare("nobody", wallAt(0))).toBeUndefined()
    })
  })
})

describe("BodySystem model lifetime", () => {
  const first: BodyState = { ...glowing(0), id: "one", model: { id: "vehicle" } }
  const second = { ...first, id: "two" }
  const frame = { originX: 0, originZ: 0, originGroundY: 0, eye: new Vector3(0, 1.6, 0) }
  const settle = () => new Promise(resolve => setTimeout(resolve, 0))

  it("keeps the file through a seek or a new copy, and releases it after the last body goes", async () => {
    const map = new Texture()
    const scene = new Mesh(new BoxGeometry(), new MeshBasicMaterial({ map }))
    const freeMap = vi.spyOn(map, "dispose")
    const freeShape = vi.spyOn(scene.geometry, "dispose")
    const load = vi.fn(async () => ({ scene, credit: {} }))
    const system = new BodySystem(load, () => undefined)
    system.set([first, second], frame)
    await settle()
    system.set([], frame, 0, undefined, [second.id])
    await settle()
    expect(freeMap).not.toHaveBeenCalled()
    system.set([first], frame)
    await settle()
    expect(load).toHaveBeenCalledOnce()
    expect(freeShape).not.toHaveBeenCalled()
    system.set([], frame)
    await settle()
    expect(freeShape).toHaveBeenCalledOnce()
    expect(freeMap).toHaveBeenCalledOnce()
  })

  it("retires an outstanding file without applying it to a new body of the same name", async () => {
    const late = new Mesh(new BoxGeometry(), new MeshBasicMaterial())
    const released = vi.spyOn(late.geometry, "dispose")
    const replacement = new Mesh(new BoxGeometry(), new MeshBasicMaterial())
    const current = vi.spyOn(replacement.geometry, "dispose")
    const arrived = vi.fn()
    const load = vi.fn().mockResolvedValueOnce({ scene: late, credit: {} }).mockResolvedValueOnce({ scene: replacement, credit: {} })
    const system = new BodySystem(load, arrived)
    system.set([first], frame)
    system.clear()
    system.set([first], frame)
    await settle()
    expect(arrived).toHaveBeenCalledOnce()
    expect(released).toHaveBeenCalledOnce()
    expect(current).not.toHaveBeenCalled()
    system.clear()
    await settle()
    expect(current).toHaveBeenCalledOnce()
  })

  it("frees the bone texture owned by a body's copy of a model", () => {
    const system = new BodySystem(async () => undefined, () => undefined)
    system.set([glowing(0)], frame)
    const mesh = new SkinnedMesh()
    mesh.bind(new Skeleton([]))
    mesh.skeleton.computeBoneTexture()
    mesh.userData.sharedGeometry = true
    system.group.getObjectByName("body:ball")!.add(mesh)
    system.clear()
    expect(mesh.skeleton.boneTexture).toBeNull()
  })
})

describe("BodySystem models that cannot be had", () => {
  const helicopter: BodyState = { ...glowing(0), id: "alouette", model: { id: "helijah-alouette-ii" } }
  const frame = { originX: 0, originZ: 0, originGroundY: 0, eye: new Vector3(0, 1.6, 0) }
  const settle = () => new Promise(resolve => setTimeout(resolve, 0))
  const shownMeshes = (system: BodySystem) => {
    const meshes: Mesh[] = []
    system.group.traverseVisible(object => { if (object instanceof Mesh) meshes.push(object) })
    return meshes
  }

  it("draws no stand-in shape while the model comes, nor once it has not come, and says so", async () => {
    const told: BodyModelFailure[][] = []
    const system = new BodySystem(async () => { throw new BodyModelError("offline", true) }, () => undefined, () => 1e-5)
    system.onModelFailures = failures => told.push(failures)
    system.set([helicopter], frame)
    expect(shownMeshes(system)).toHaveLength(0)
    await settle()
    system.set([helicopter], frame)
    expect(shownMeshes(system)).toHaveLength(0)
    expect(system.modelFailures).toEqual([{ bodyId: "alouette", modelId: "helijah-alouette-ii", retryable: true }])
    expect(told.at(-1)).toEqual(system.modelFailures)
  })

  it("asks again for a model that may come, and draws it when it does", async () => {
    let asked = 0
    const system = new BodySystem(async () => {
      asked++
      if (asked === 1) throw new BodyModelError("offline", true)
      const scene = new Group()
      scene.add(new Mesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial()))
      return { scene, credit: {} }
    }, () => undefined, () => 1e-5)
    system.set([helicopter], frame)
    await settle()
    system.retryModels()
    await settle()
    expect(asked).toBe(2)
    expect(system.modelFailures).toHaveLength(0)
    expect(shownMeshes(system)).toHaveLength(1)
  })

  it("does not ask again for a model the catalogue does not have", async () => {
    let asked = 0
    const system = new BodySystem(async () => { asked++; throw new BodyModelError("unknown", false) }, () => undefined, () => 1e-5)
    system.set([helicopter], frame)
    await settle()
    system.retryModels()
    await settle()
    expect(asked).toBe(1)
    expect(system.modelFailures).toEqual([{ bodyId: "alouette", modelId: "helijah-alouette-ii", retryable: false }])
  })
})
