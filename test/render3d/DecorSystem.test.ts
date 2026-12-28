import { LightRigs } from "../../src/engine/model/LightRig.js"
import { Indicators } from "../../src/engine/model/Indicators.js"
import { describe, expect, it } from "vitest"
import { Box3, CustomBlending, OneFactor, SrcAlphaFactor, ZeroFactor, BoxGeometry, Color, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial, Skeleton, SkinnedMesh, Vector3, type Object3D } from "three"
import { DecorSystem } from "../../src/render3d/DecorSystem.js"
import type { DecorObject } from "../../src/engine/model/Decor.js"

/** The primitive's own parts, one level down: the stated size scales them inside a body group the
 * outer group keeps (see DecorSystem.BODY_NAME), so "what was built" is this, not parts(group). */
function parts(group: Object3D) {
  return DecorSystem.bodyOf(group).children
}

function building(overrides: Partial<DecorObject> = {}): DecorObject {
  return { id: "decor-1", kind: "building", eastM: 0, northM: 15, floors: 2, ...overrides }
}

function vehicle(overrides: Partial<DecorObject> = {}): DecorObject {
  return { id: "decor-2", kind: "vehicle", eastM: 8, northM: 15, ...overrides }
}

it("frees the bone texture of a cloned person even when its model is shared", () => {
  const mesh = new SkinnedMesh()
  mesh.bind(new Skeleton([]))
  mesh.skeleton.computeBoneTexture()
  mesh.userData.sharedModel = true
  DecorSystem.dispose(mesh)
  expect(mesh.skeleton.boneTexture).toBeNull()
})

describe("DecorSystem.build window rendering", () => {
  it("adds no window mesh at all for a side with no windows entry", () => {
    const group = DecorSystem.build(building(), false)
    // Just the body box, no window panes, no occupant (no observerSide) — no entries on any side
    // adds nothing.
    expect(parts(group)).toHaveLength(1)
  })

  it("reads the per-side opacity an older recording states for a building without error, and draws none of it: its windows are its facade's", () => {
    const group = DecorSystem.build(building({ windows: { front: 0, behind: 60 } }), false)
    expect(parts(group)).toHaveLength(1)
  })

  it("stands a witness inside at a window of the facade, the same building as seen from the street, with a room behind it", () => {
    const outside = DecorSystem.build(building(), false)
    const inside = DecorSystem.build(building({ observerSide: "front", occupiedFloor: 1 }), false)
    const wall = (group: Group) => parts(group)[0] as Mesh
    expect(wall(inside).geometry).not.toBeInstanceOf(BoxGeometry)
    // The window they stand at is cut out of its tile: the wall round its glass is four pieces in place of one.
    expect(wall(inside).geometry.getAttribute("position").count).toBe(wall(outside).geometry.getAttribute("position").count + 3 * 6)
    // The room: its floor, its ceiling, its back and its two sides, the wall round the window in four pieces, the glass and the witness.
    expect(parts(inside)).toHaveLength(2)
    expect(parts(inside)[1].children).toHaveLength(5 + 4 + 1 + 1)
  })

  it("mirrors in the window's glass the floor, the ceiling and the walls of the room before it, and nothing when the window is open", () => {
    const room = (window: object) => parts(DecorSystem.build(building({ observerSide: "front", facade: { windows: [{ face: "front", floor: 0, bay: 1, ...window }] } }), false))[1]
    expect(room({}).children.filter(part => part.userData.reflected)).toHaveLength(5)
    expect(room({}).userData.glazed).toBe(true)
    expect(room({ open: true }).userData.glazed).toBe(false)
  })

  it("lights a room by its lamps as an integrating sphere: their flux over its walls' area, times what the walls give back from one to the other", () => {
    const size = { widthM: 3, heightM: 3, depthM: 4 }
    DecorSystem.setRoomLightFromLamps([800, 800, 800], size, 1)
    // One 800 lumen bulb in a room of 66 m² of walls that give back some 0.57 of it: 12 lux straight, 28 with what the walls give back, walls of
    // 5 cd/m². A dim room; several lamps make an evening's 100 lux.
    expect(DecorSystem.roomWallLuminance).toBeGreaterThan(4)
    expect(DecorSystem.roomWallLuminance).toBeLessThan(6.5)
    DecorSystem.setRoomLightFromLamps([0, 0, 0], size, 1)
    expect(DecorSystem.roomWallLuminance).toBe(0)
  })

  it("gives the street the light of a room its lamps light, through its glass and its curtain, none through closed shutters", () => {
    const window = (cover: [number, number, number]) => ({ x: 0, y: 0, z: 0, outward: [0, 1] as [number, number], areaM2: 1.7, rank: 0, light: [1, 0, 0] as [number, number, number], cover, witness: true })
    const bare = DecorSystem.roomWindowCandela(window([0, 0, 0]), 50)
    expect(bare).toBeCloseTo(50 * DecorSystem.GLASS_THROUGH * 1.7, 5)
    expect(DecorSystem.roomWindowCandela(window([2, 0, 0]), 50)).toBeLessThan(bare / 5)
    expect(DecorSystem.roomWindowCandela(window([0, 1, 0]), 50)).toBe(0)
  })

  it("stands the witness where the recording says in the room of their window, the eye with them, and never in a wall", () => {
    const at = (observerStand?: object) => DecorSystem.occupantView(building({ sizeM: { widthM: 12, lengthM: 10, heightM: 9 }, observerSide: "front", occupiedFloor: 1, headingDeg: 0, ...(observerStand ? { observerStand } : {}) } as Partial<DecorObject>))
    const middle = at()
    // The front looks north (-z): a step back from its glass is toward +z, to the right of whoever faces it is +x.
    expect(at({ backM: 2.2 }).z - middle.z).toBeCloseTo(1, 5)
    expect(at({ acrossM: 1, backM: 1.2 }).x - middle.x).toBeCloseTo(1, 5)
    expect(at({ acrossM: 100 }).x - middle.x).toBeLessThan(2)
    expect(at({ backM: -5 }).z - middle.z).toBeCloseTo(0.25 - 1.2, 5)
  })

  it("takes a step in the room where the witness looks: ahead to the window, turned right to its right", () => {
    const home = building({ sizeM: { widthM: 12, lengthM: 10, heightM: 9 }, observerSide: "front", occupiedFloor: 1 })
    expect(DecorSystem.stepInRoom(home, 0, 0.5)).toEqual({ acrossM: 0, backM: 0.7 })
    const right = DecorSystem.stepInRoom(home, 90, 0.5)!
    expect(right.acrossM).toBeCloseTo(0.5, 5)
    expect(right.backM).toBeCloseTo(1.2, 5)
    expect(DecorSystem.stepInRoom(building(), 0, 0.5)).toBeUndefined()
  })

  it("colours a lamp's light through its cloth or glass, the colour it states", () => {
    expect(DecorSystem.filtered([1, 0.8, 0.6], undefined)).toEqual([1, 0.8, 0.6])
    const red = DecorSystem.filtered([1, 0.8, 0.6], "#ff0000")
    expect(red[0]).toBeCloseTo(1, 5)
    expect(red[1]).toBe(0)
    const group = DecorSystem.build({ id: "l", kind: "lamp", eastM: 0, northM: 3, color: "#ff0000", lamp: { shade: true } }, true)
    DecorSystem.setLit(group, "lamp", true, 1, { shade: true }, "#ff0000")
    let glow = new Color()
    group.traverse(part => { if (part instanceof Mesh) glow = (part.material as MeshLambertMaterial).emissive })
    expect(glow.r).toBeGreaterThan(0)
    expect(glow.g).toBe(0)
  })

  it("draws a lamp as a lampshade glowing with its bulb, or as the bare bulb, lit at its flux and dark when off", () => {
    const glow = (object: Partial<DecorObject>, lit: boolean) => {
      const group = DecorSystem.build({ id: "l", kind: "lamp", eastM: 0, northM: 3, ...object }, lit)
      DecorSystem.setLit(group, "lamp", lit, 1, object.lamp)
      let colour = 0
      group.traverse(part => { if (part instanceof Mesh) colour = Math.max(colour, (part.material as MeshLambertMaterial).emissive.g) })
      return colour
    }
    expect(glow({ lamp: { shade: true } }, false)).toBe(0)
    // Off, still a thing: a glass bulb, a cloth shade, lit by what is around them as an unlit streetlight's globe is.
    const off = parts(DecorSystem.build({ id: "l", kind: "lamp", eastM: 0, northM: 3 }, false))[0] as Mesh
    expect(off.material).toBeInstanceOf(MeshLambertMaterial)
    expect((off.material as MeshLambertMaterial).color.g).toBeGreaterThan(0.5)
    const shaded = glow({ lamp: { shade: true } }, true)
    const bare = glow({}, true)
    expect(shaded).toBeGreaterThan(0)
    // The same flux over a bulb's small disc is far brighter than over a lampshade.
    expect(bare).toBeGreaterThan(shaded)
    expect(glow({ lamp: { shade: true, lumens: 1600 } }, true)).toBeGreaterThan(shaded)
  })

  it("shows in the witness's window what the recording states of it: a shutter, a curtain, no glass when it is open", () => {
    const room = (window: object) => parts(DecorSystem.build(building({ observerSide: "front", facade: { windows: [{ face: "front", floor: 0, bay: 1, ...window }] } }), false))[1]
    expect(room({}).children).toHaveLength(11)
    expect(room({ open: true }).children).toHaveLength(10)
    expect(room({ shutters: "closed", curtains: "sheer" }).children).toHaveLength(13)
  })

  it("writes what a recording states of each window of the facade into the attributes its shader reads, and nothing for the others", () => {
    const wall = parts(DecorSystem.build(building({ facade: { windows: [{ face: "front", floor: 1, bay: 2, lit: true, shutters: "closed", curtains: "opaque", light: { level: "bright", tint: "cold" } }] } }), false))[0] as Mesh
    const light = wall.geometry.getAttribute("windowLight")
    const cover = wall.geometry.getAttribute("windowCover")
    const stated: number[][] = []
    for (let corner = 0; corner < light.count; corner += 6) {
      if (light.getX(corner) !== 0 || cover.getX(corner) !== -1) stated.push([light.getX(corner), light.getY(corner), light.getZ(corner), cover.getX(corner), cover.getY(corner), cover.getZ(corner)])
    }
    expect(stated).toEqual([[1, 2, 2, 2, 1, 0]])
  })
})

describe("DecorSystem.build vehicle door-window rendering", () => {
  it("adds no window mesh at all for a vehicle with no windows entry", () => {
    const group = DecorSystem.build(vehicle(), false)
    // body (1) + cabin (1) + 4 wheels + 2 headlights = 8, no window panes at all.
    expect(parts(group)).toHaveLength(8)
  })

  it("adds exactly one pane for a single door corner, at its own front/behind Z offset — not the old single side-spanning pane", () => {
    const group = DecorSystem.build(vehicle({ windows: { "front-left": 50 } }), false)
    expect(parts(group)).toHaveLength(9) // base 8 + 1 door pane
    const pane = parts(group)[8]
    expect(pane.position.z).toBeLessThan(0) // front door sits toward -Z
  })

  it("adds two independently-positioned panes when both the front-door and rear-door windows on the same side are present", () => {
    const group = DecorSystem.build(vehicle({ windows: { "front-left": 50, "behind-left": 30 } }), false)
    expect(parts(group)).toHaveLength(10) // base 8 + 2 door panes
    const zPositions = [parts(group)[8].position.z, parts(group)[9].position.z].sort((a, b) => a - b)
    expect(zPositions[0]).toBeLessThan(0) // front door, toward -Z
    expect(zPositions[1]).toBeGreaterThan(0) // rear door, toward +Z
  })

  it("frames a wall with TWO window gaps (front-door + rear-door) as caps + 3 strips (before/between-pillar/after), not the single-gap 4-panel decomposition a building's own wall uses", () => {
    const group = DecorSystem.build(
      vehicle({ observerSide: "front-left", windows: { "front-left": 50, "behind-left": 30 } }),
      false
    )
    // base (8) + occupant (1) + 2 door panes (front-left, behind-left) + the cabin, the witness's room (1), which holds:
    //   front wall (no window) plain (1) + behind wall (no window) plain (1) +
    //   left wall (2 gaps) framed = 2 caps + 3 strips (5) + right wall (no window) plain (1) +
    //   floor + ceiling (2) = 10
    expect(parts(group)).toHaveLength(8 + 1 + 2 + 1)
    expect(DecorSystem.bodyOf(group).getObjectByName(DecorSystem.ROOM_NAME)!.children).toHaveLength(10)
  })
})

describe("DecorSystem.occupantView", () => {
  it("looks through the window observerFacing names, not the one at the seat, and turns with the heading it is given", () => {
    const driver = vehicle({ observerSide: "front-left", observerFacing: "front", headingDeg: 0 })
    expect(DecorSystem.occupantView(driver).headingDeg).toBeCloseTo(0)
    expect(DecorSystem.occupantView(vehicle({ observerSide: "front-left", headingDeg: 0 })).headingDeg).toBeCloseTo(-90)
    expect(DecorSystem.occupantView(driver, 200).headingDeg).toBeCloseTo(200)
  })

  it("throws when observerSide is unset", () => {
    expect(() => DecorSystem.occupantView(building())).toThrow()
  })

  it("places the camera at a standing eye height (1.6m) above the occupied floor's own ground level, facing outward through the given side combined with the building's own heading", () => {
    const view = DecorSystem.occupantView(building({ observerSide: "left", headingDeg: 40, occupiedFloor: 1 }))
    expect(view.eyeY).toBe(3 + 1.6) // occupiedFloor 1 * BUILDING_FLOOR_HEIGHT (3) + EYE_HEIGHT_M (1.6)
    expect(view.headingDeg).toBe(40 - 90) // heading - SIDE_YAW_DEG.left(90)
  })

  it("puts the eye of a witness in a building at the window they stand at: their face, their floor, their bay counted from the left seen from outside", () => {
    const view = DecorSystem.occupantView(building({ sizeM: { widthM: 12, lengthM: 10, heightM: 12 }, observerSide: "front", occupiedFloor: 2, observerBay: 1, headingDeg: 0 }))
    // Four bays of three metres along a front that runs from +x to -x seen from outside: the first is at x = 6 - 1.5.
    expect(view.x).toBeCloseTo(4.5)
    expect(view.z).toBeCloseTo(-5 + 1.2)
    expect(view.eyeY).toBeCloseTo(6 + 1.6)
    // No bay stated: the middle one.
    expect(DecorSystem.occupantView(building({ sizeM: { widthM: 12, lengthM: 10, heightM: 12 }, observerSide: "behind" })).x).toBeCloseTo(-1.5)
  })

  it("places the camera at a fixed eye height matching the cabin's own vertical center (not a standing eye height, and not the visible figure's own base) regardless of occupiedFloor (meaningless for a vehicle)", () => {
    const view = DecorSystem.occupantView(vehicle({ observerSide: "right", headingDeg: 90 }))
    expect(view.eyeY).toBe(1.7) // VEHICLE_CABIN_Y, i.e. VEHICLE_EYE_Y — NOT VEHICLE_OBSERVER_Y (0.75, the figure's own base)
    expect(view.headingDeg).toBe(90 - -90) // heading - SIDE_YAW_DEG.right(-90)
  })

  it("seats a front-left/behind-left occupant at the same left-side yaw as plain 'left', but at their own door's Z offset — a real car's own front and rear seats sit at different points along the cabin, not both dead-center", () => {
    const front = DecorSystem.occupantView(vehicle({ observerSide: "front-left", headingDeg: 0 }))
    const rear = DecorSystem.occupantView(vehicle({ observerSide: "behind-left", headingDeg: 0 }))
    expect(front.headingDeg).toBe(rear.headingDeg) // same side, same yaw looking out
    expect(front.z).toBeLessThan(0)
    expect(rear.z).toBeGreaterThan(0)
    expect(front.x).toBe(rear.x) // same inset from the left door
  })
})

describe("DecorSystem stated size", () => {
  it("measures a primitive's own natural size off its geometry rather than a table beside it", () => {
    const car = DecorSystem.naturalSize("vehicle")
    // Measured, not declared — which is the point: the widest part of buildVehicle's own primitive
    // is not its 1.8 m body but its WHEELS, seated at x=+-0.95 and 0.3 m thick along X once tipped
    // onto their side, so they stand 0.2 m proud of the body on each flank.
    expect(car.widthM).toBeCloseTo(2.2, 3)
    // Likewise the length: the 4.2 m body plus the headlight spheres bulging 0.15 past its nose.
    expect(car.lengthM).toBeCloseTo(4.35, 3)
    expect(car.heightM).toBeCloseTo(2.0, 3) // cabin centre 1.7 + half its 0.6 height
  })

  it("grows a building's natural height by one storey per floor", () => {
    const two = DecorSystem.naturalSize("building", 2)
    const three = DecorSystem.naturalSize("building", 3)
    expect(three.heightM - two.heightM).toBeCloseTo(3, 5)
  })

  it("draws an object at the size the recording measured, not the primitive's own", () => {
    // Zamora's Pontiac is 5.4 m long, not the 4.2 every vehicle used to be.
    const group = DecorSystem.build(vehicle({ sizeM: { widthM: 2.0, lengthM: 5.4, heightM: 1.5 } }), false)
    const box = new Box3().setFromObject(group)
    expect(box.max.x - box.min.x).toBeCloseTo(2.0, 3)
    expect(box.max.z - box.min.z).toBeCloseTo(5.4, 3)
    expect(box.max.y - box.min.y).toBeCloseTo(1.5, 3)
  })

  it("leaves an object that states no size exactly where it always was", () => {
    const stated = new Box3().setFromObject(DecorSystem.build(building({ sizeM: DecorSystem.naturalSize("building", 2) }), false))
    const silent = new Box3().setFromObject(DecorSystem.build(building(), false))
    expect(stated.min.toArray()).toEqual(silent.min.toArray().map(v => expect.closeTo(v, 6)))
    expect(stated.max.toArray()).toEqual(silent.max.toArray().map(v => expect.closeTo(v, 6)))
  })

  it("keeps the built-in shape's own proportion on an axis nobody measured", () => {
    // Pacing out the length of a shed and not its width states ONE number. The other two axes are
    // not "the same as the length" and not zero: they are unmeasured, and the shape keeps what it
    // always drew there.
    const natural = DecorSystem.naturalSize("vehicle")
    const box = new Box3().setFromObject(DecorSystem.build(vehicle({ sizeM: { lengthM: 5.44 } }), false))
    expect(box.max.z - box.min.z).toBeCloseTo(5.44, 3)
    expect(box.max.x - box.min.x).toBeCloseTo(natural.widthM, 3)
    expect(box.max.y - box.min.y).toBeCloseTo(natural.heightM, 3)
  })

  it("keeps a stated-size object standing ON the ground rather than floating over it", () => {
    const box = new Box3().setFromObject(DecorSystem.build(building({ sizeM: { widthM: 3, lengthM: 4, heightM: 2.4 } }), false))
    expect(box.min.y).toBeCloseTo(0, 6)
  })

  it("draws a building lower than a storey as tall as it was measured, not raised to a storey", () => {
    // Trans-en-Provence's stone cabin: 2.4 m, and the craft leaving over it from behind it.
    const box = new Box3().setFromObject(DecorSystem.build(building({ sizeM: { widthM: 5, lengthM: 3.2, heightM: 2.4 } }), false))
    expect(box.max.y - box.min.y).toBeCloseTo(2.4, 6)
  })

  it("moves the seat with the body, so a observer inside a longer car still looks out of it", () => {
    const natural = DecorSystem.naturalSize("vehicle")
    const plain = DecorSystem.occupantView(vehicle({ observerSide: "front-left" }))
    const longer = DecorSystem.occupantView(
      vehicle({ observerSide: "front-left", sizeM: { ...natural, lengthM: natural.lengthM * 2 } })
    )
    expect(longer.z).toBeCloseTo(plain.z * 2, 6)
    expect(longer.x).toBeCloseTo(plain.x, 6)
  })

  it("keeps a declared lamp its own real size and at its own real offset, whatever the body is stretched to", () => {
    const light = { id: "beacon", offsetM: { x: 0, y: 3, z: -2 }, color: "#ff0000", pattern: { kind: "steady" } as const }
    const group = DecorSystem.build(
      vehicle({ lights: [light], sizeM: { widthM: 6, lengthM: 12, heightM: 4 } }),
      false
    )
    // DecorLight.offsetM is already in meters on the real object; scaling it with the body would
    // walk a wingtip strobe off the wingtip.
    const lamp = group.children.find(child => (child.userData as { lightId?: string }).lightId === "beacon")
    expect(lamp?.position.toArray()).toEqual([0, 3, 2])
    expect(lamp?.scale.toArray()).toEqual([1, 1, 1])
  })
})

describe("DecorSystem lamps of a ready-made rig", () => {
  const aircraft = (extra: Partial<DecorObject>): DecorObject => ({ id: "a", kind: "aircraft", eastM: 0, northM: 0, lights: LightRigs.byId("airliner")!.create(), ...extra })
  const lamp = (group: Object3D, id: string) => group.children.find(child => (child.userData as { lightId?: string }).lightId === id)!

  it("follow a stated size: a wingtip light stays on the wingtip of an aircraft twice as wide", () => {
    const group = DecorSystem.build(aircraft({ sizeM: { widthM: 68, lengthM: 72, heightM: 24 } }), false)
    expect(lamp(group, "nav-port").position.x).toBeCloseTo(-34, 6)
    expect(lamp(group, "nav-tail").position.z).toBeCloseTo(36, 6)
    expect(lamp(group, "beacon-top").position.y).toBeCloseTo(4, 6)
  })

  it("put a front lamp at the front, where the heading points (−z), and a tail lamp behind", () => {
    const car = DecorSystem.build({ id: "c", kind: "vehicle", eastM: 0, northM: 0, lights: LightRigs.byId("car-headlights")!.create() }, false)
    expect(lamp(car, "head-left").position.z).toBeLessThan(0)
    expect(lamp(car, "tail-left").position.z).toBeGreaterThan(0)
    expect(lamp(DecorSystem.build(aircraft({}), false), "nav-tail").position.z).toBeGreaterThan(0)
  })

  it("keep the rig's own places when no size is stated", () => {
    expect(lamp(DecorSystem.build(aircraft({}), false), "nav-port").position.x).toBe(-17)
  })

  it("follow the size a model is fitted to", () => {
    const object = aircraft({ sizeM: { lengthM: 8 } })
    const group = DecorSystem.build(object, false)
    const mesh = new Mesh(new BoxGeometry(2, 1, 4))
    const scene = new Group()
    scene.add(mesh)
    DecorSystem.applyModel(group, object, scene)
    // The model is 4 wide once fitted to 8 long: the rig, written for 34 metres of wing, is carried to it.
    expect(lamp(group, "nav-port").position.x).toBeCloseTo(-17 * 4 / 34, 6)
    expect(lamp(group, "nav-tail").position.z).toBeCloseTo(18 * 8 / 36, 6)
  })

  it("leave lamps nobody's rig made where their author put them", () => {
    const own = { id: "mine", offsetM: { x: 5, y: 0, z: 0 }, color: "#ffffff", pattern: { kind: "steady" } as const }
    const group = DecorSystem.build(aircraft({ lights: [own], sizeM: { widthM: 68 } }), false)
    expect(lamp(group, "mine").position.x).toBe(5)
  })
})

describe("DecorSystem.usesModel", () => {
  const model = { id: "some-model" }

  it("uses the model an object names", () => {
    expect(DecorSystem.usesModel(vehicle({ model }))).toBe(true)
  })

  it("does not, while the observer is inside the object", () => {
    // A downloaded model is a hull. From inside one, with front-facing materials, you see straight
    // through it and the object simply is not there — where what the recording placed the observer
    // to look at is the room the built-in shape builds around them, window openings and all.
    expect(DecorSystem.usesModel(vehicle({ model, observerSide: "front-left" }))).toBe(false)
    expect(DecorSystem.usesModel(building({ model, observerSide: "front" }))).toBe(false)
  })

  it("still does for a kind nobody can be inside of, whatever observerSide says", () => {
    const tree: DecorObject = { id: "t", kind: "tree", eastM: 0, northM: 0, model, observerSide: "front" }
    expect(DecorSystem.usesModel(tree)).toBe(true)
  })
})

describe("DecorSystem.applyModel", () => {
  /** A stand-in for a loaded glTF scene: a 2 x 1 x 4 box whose base sits at y=0, offset away from
   * the origin the way an exported model usually is. */
  function loadedModel(): Object3D {
    const mesh = new Mesh(new BoxGeometry(2, 1, 4))
    mesh.position.set(10, 0.5, -20)
    const scene = new Group()
    scene.add(mesh)
    return scene
  }

  it("scales the model uniformly to the stated LENGTH, keeping its own proportions", () => {
    const object = vehicle({ sizeM: { widthM: 3, lengthM: 8, heightM: 9 } })
    const group = DecorSystem.build(object, false)
    DecorSystem.applyModel(group, object, loadedModel())
    const box = new Box3().setFromObject(group)
    expect(box.max.z - box.min.z).toBeCloseTo(8, 5)
    // Uniform: the model is 2 wide and 1 tall for 4 of length, so doubling its length doubles
    // those too — it does NOT stretch to the stated 3 wide and 9 tall. A model whose proportions
    // disagree with the measurement is the wrong model, not something to squash into shape.
    expect(box.max.x - box.min.x).toBeCloseTo(4, 5)
    expect(box.max.y - box.min.y).toBeCloseTo(2, 5)
  })

  it("stands the model on the ground and centres it on its own axis, wherever the file put it", () => {
    const object = vehicle({ sizeM: { widthM: 2, lengthM: 4, heightM: 1 } })
    const group = DecorSystem.build(object, false)
    DecorSystem.applyModel(group, object, loadedModel())
    const box = new Box3().setFromObject(group)
    expect(box.min.y).toBeCloseTo(0, 5)
    expect((box.min.x + box.max.x) / 2).toBeCloseTo(0, 5)
    expect((box.min.z + box.max.z) / 2).toBeCloseTo(0, 5)
  })

  it("centres an aircraft vertically instead, because its height is its altitude and not the ground", () => {
    const object: DecorObject = { id: "a", kind: "aircraft", eastM: 0, northM: 0, sizeM: { widthM: 30, lengthM: 40, heightM: 8 } }
    const group = DecorSystem.build(object, false)
    DecorSystem.applyModel(group, object, loadedModel())
    const box = new Box3().setFromObject(group)
    expect((box.min.y + box.max.y) / 2).toBeCloseTo(0, 5)
  })

  it("fits to whichever axis the recording measured, not always the length", () => {
    // A observer who gave only the height of a lamp post measured the thing about it that matters.
    const object: DecorObject = { id: "l", kind: "streetlight", eastM: 0, northM: 0, sizeM: { heightM: 4.5 } }
    const group = DecorSystem.build(object, false)
    DecorSystem.applyModel(group, object, loadedModel())
    const box = new Box3().setFromObject(group)
    expect(box.max.y - box.min.y).toBeCloseTo(4.5, 5)
    expect(box.max.z - box.min.z).toBeCloseTo(4.5 * 4, 5) // the model's own 1:4 height:length kept
  })

  it("falls back to what the catalogue says the real thing measures, since a model file is in whatever unit its author worked in", () => {
    // Kenney's kits export a car as 2.9 UNITS long, not 2.9 metres. With nothing to fit to, an
    // unmeasured object would come out at an arbitrary scale that looks like a claim and is not one.
    const object = vehicle()
    const group = DecorSystem.build(object, false)
    DecorSystem.applyModel(group, object, loadedModel(), { depictedSizeM: { lengthM: 4.6 } })
    const box = new Box3().setFromObject(group)
    expect(box.max.z - box.min.z).toBeCloseTo(4.6, 5)
  })

  it("lets the recording's own measurement outrank the catalogue's", () => {
    const object = vehicle({ sizeM: { lengthM: 5.44 } })
    const group = DecorSystem.build(object, false)
    DecorSystem.applyModel(group, object, loadedModel(), { depictedSizeM: { lengthM: 4.6 } })
    const box = new Box3().setFromObject(group)
    expect(box.max.z - box.min.z).toBeCloseTo(5.44, 5)
  })

  it("turns the model by its own heading correction, on top of nothing else the object already carries", () => {
    const object = vehicle({ headingDeg: 90, sizeM: { widthM: 2, lengthM: 4, heightM: 1 } })
    const group = DecorSystem.build(object, false)
    DecorSystem.applyModel(group, object, loadedModel(), { headingOffsetDeg: 90 })
    // The object's own 90deg is on the outer group and the model's correction inside it, so a model
    // exported nose-right ends up facing the same way the primitive did — the two rotations must
    // never be added into one number a reader can only see half of.
    expect(group.rotation.y).toBeCloseTo((-90 * Math.PI) / 180, 6)
    const body = DecorSystem.bodyOf(group)
    expect((body.children[0] as Object3D).rotation.y).toBeCloseTo((-90 * Math.PI) / 180, 6)
  })

  it("replaces the built-in shape rather than hiding it behind the model", () => {
    const object = vehicle()
    const group = DecorSystem.build(object, false)
    const primitive = DecorSystem.bodyOf(group)
    DecorSystem.applyModel(group, object, loadedModel())
    expect(primitive.parent).toBeNull()
    expect(DecorSystem.bodyOf(group)).not.toBe(primitive)
  })

  it("makes the loaded model cast and receive shadows, which a glTF never says on its own", () => {
    // three.js defaults both to false and a file has no way to say otherwise, so a model was the
    // one thing in the scene throwing no shadow — a car in a low sun with nothing on the ground
    // beside it, which is exactly how a pasted-on object looks.
    const object = vehicle()
    const group = DecorSystem.build(object, false)
    DecorSystem.applyModel(group, object, loadedModel())
    const meshes: Mesh[] = []
    DecorSystem.bodyOf(group).traverse(child => {
      if (child instanceof Mesh) meshes.push(child)
    })
    expect(meshes.length).toBeGreaterThan(0)
    expect(meshes.every(mesh => mesh.castShadow && mesh.receiveShadow)).toBe(true)
  })

  it("leaves the object's lamps alone — they belong to the object, not to whatever draws its body", () => {
    const light = { id: "beacon", offsetM: { x: 0, y: 3, z: -2 }, color: "#ff0000", pattern: { kind: "steady" } as const }
    const object = vehicle({ lights: [light] })
    const group = DecorSystem.build(object, false)
    DecorSystem.applyModel(group, object, loadedModel())
    const lamp = group.children.find(child => (child.userData as { lightId?: string }).lightId === "beacon")
    expect(lamp?.position.toArray()).toEqual([0, 3, 2])
  })
})

describe("crop terrain anchoring", () => {
  it("places each plant on a slope and restores its original height when the terrain changes", () => {
    const group = DecorSystem.build({ id: "field", kind: "crop", eastM: 0, northM: 0, headingDeg: 37 }, false)
    group.position.set(20, 3, -40)
    const mesh = parts(group)[0] as Mesh
    const base = mesh.userData.cropBasePositions as Float32Array
    const count = mesh.userData.cropVerticesPerClump as number
    const position = mesh.geometry.getAttribute("position")
    const slope = (x: number, z: number) => 0.03 * x - 0.02 * z
    DecorSystem.fitCropToGround(group, slope)
    for (let first = 0; first < position.count; first += count) {
      const point = mesh.localToWorld(new Vector3(position.getX(first), position.getY(first), position.getZ(first)))
      expect(point.y - base[first * 3 + 1] * mesh.parent!.scale.y).toBeCloseTo(slope(point.x, point.z), 5)
    }
    DecorSystem.fitCropToGround(group, () => 3)
    for (let i = 0; i < position.count; i++) expect(position.getY(i)).toBeCloseTo(base[i * 3 + 1], 5)
  })
})

describe("a building and an overhead line on a slope", () => {
  /** A hillside rising 10% to the east. */
  const eastSlope = (x: number) => 0.1 * x

  it("stands a building on the LOWEST ground under it, in the slope and not in the air over it", () => {
    const house = building({ eastM: 0, northM: 0, sizeM: { widthM: 30, lengthM: 10, heightM: 7 } })
    // Thirty metres wide across a slope of 10%: three metres from one side to the other, and the base on the low one.
    expect(DecorSystem.groundUnderFootprint(house, 0, 0, 0, eastSlope)).toBeCloseTo(-1.5, 1)
  })

  it("stands a bridge on the ground under its SPAN, not on the banks the road climbs to reach it", () => {
    // The road it crosses lies in a cutting: ground at 0 under the span (the middle twenty metres), and the banks, at 7 m, either side of it. The deck
    // is `heightM` over what is under it, and the ends of the bridge come down to the same level: on the highest ground it went 6.5 m over the hills.
    const cutting = (_x: number, z: number) => Math.abs(z) <= 10 ? 0 : 7
    const bridge = { id: "pont", kind: "bridge", eastM: 0, northM: 0, headingDeg: 0, sizeM: { widthM: 9, lengthM: 240, heightM: 6.5 }, bridge: { spanM: 20 } } as DecorObject
    expect(DecorSystem.groundUnderFootprint(bridge, 0, 0, 0, cutting)).toBe(0)
    // Without a span stated the whole length is the span, and it stands on the lowest ground under it: the valley it crosses.
    const whole = { ...bridge, bridge: undefined } as DecorObject
    expect(DecorSystem.groundUnderFootprint(whole, 0, 0, 0, cutting)).toBe(0)
  })

  const span = (overrides: Partial<DecorObject> = {}): DecorObject =>
    ({ id: "decor-2", kind: "wire", eastM: 0, northM: 0, headingDeg: 0, sizeM: { lengthM: 100, heightM: 8 }, wire: { poles: "both", poleHeightM: 10, strands: [{ heightM: 8 }] }, ...overrides })

  it("reads the ground under both ends of a span, and how much higher the end its heading points to is", () => {
    // Rising to the north (-z): heading north, the far end is the high one.
    const ends = DecorSystem.wireGround(span(), 0, 0, 0, (_x, z) => -0.1 * z)
    expect(ends.startY).toBeCloseTo(-5, 3)
    expect(ends.dropM).toBeCloseTo(10, 3)
    // Heading south, the same hill falls away from the start.
    expect(DecorSystem.wireGround(span(), 0, 0, 180, (_x, z) => -0.1 * z).dropM).toBeCloseTo(-10, 3)
  })

  it("shears the span so that each pole stands on its own ground and the conductors run from one top to the other, and again without adding up", () => {
    const group = DecorSystem.build(span(), false)
    const tops = () => {
      const box = new Box3().setFromObject(group)
      return box.max.y
    }
    const highestAt = (z: number) => {
      let best = -Infinity
      group.traverse(child => {
        const mesh = child as Mesh
        if (!mesh.isMesh) return
        const position = mesh.geometry.getAttribute("position")
        for (let i = 0; i < position.count; i++) if (Math.abs(position.getZ(i) - z) < 0.5) best = Math.max(best, position.getY(i))
      })
      return best
    }
    expect(tops()).toBeCloseTo(10, 3)
    DecorSystem.shearWire(group, 100, 10)
    // The pole at the end the heading points to (-z) is lifted by the drop, the one at the start is not.
    // (a pole is 26 cm across: its far side is a hair further along the span than its axis)
    expect(highestAt(-50)).toBeCloseTo(20, 1)
    expect(highestAt(50)).toBeCloseTo(10, 1)
    DecorSystem.shearWire(group, 100, 4)
    expect(highestAt(-50)).toBeCloseTo(14, 1)
    expect(highestAt(50)).toBeCloseTo(10, 1)
  })
})

describe("decor terrain anchoring", () => {
  it("finds an uphill ridge inside a moving vehicle footprint, between its centre and corners", () => {
    const car = vehicle({ eastM: 0, northM: 0, headingDeg: 0, sizeM: { widthM: 2.02, lengthM: 5.44, heightM: 1.42 } })
    const ground = (x: number, z: number) => Math.max(0, 1 - Math.hypot(x - 0.3, z - 1.2) * 3)
    expect(ground(0, 0)).toBe(0)
    expect(DecorSystem.groundUnderFootprint(car, 0, 0, 0, ground)).toBeGreaterThan(0.5)
  })

  it("rotates the sampled footprint with the object's current heading", () => {
    const car = vehicle({ eastM: 0, northM: 0, sizeM: { widthM: 2, lengthM: 6, heightM: 1.5 } })
    const eastRidge = (x: number) => Math.max(0, 2 - Math.abs(x - 2.5) * 4)
    expect(DecorSystem.groundUnderFootprint(car, 0, 0, 0, eastRidge)).toBe(0)
    expect(DecorSystem.groundUnderFootprint(car, 0, 0, 90, eastRidge)).toBeGreaterThan(0.9)
    // In the air, the ground under the centre and nothing more: a flying object has no wheel to
    // keep out of a ridge, and the sweep is what a long exposure could not afford forty times a frame.
    let reads = 0
    const counted = (px: number) => { reads++; return eastRidge(px) }
    expect(DecorSystem.groundUnderFootprint(car, 0, 0, 90, counted, 300)).toBe(0)
    expect(reads).toBe(1)
  })

  it("leans a vehicle with the slope, its four wheels on the ground whichever way it faces", () => {
    const car = vehicle({ sizeM: { widthM: 1.8, lengthM: 4.2, heightM: 1.5 } })
    const slope = (x: number, z: number) => 3 + 0.12 * x - 0.2 * z
    for (const headingDeg of [0, 57, 270]) {
      const stance = DecorSystem.vehicleStance(car, 5, -7, headingDeg, slope)
      const group = new Group()
      group.position.set(5, stance.y, -7)
      group.rotation.set(stance.pitchRad, -headingDeg * Math.PI / 180, stance.rollRad, "YXZ")
      group.updateMatrixWorld()
      for (const [x, z] of [[-0.7, -1.3], [0.7, -1.3], [-0.7, 1.3], [0.7, 1.3]]) {
        const wheel = new Vector3(x, 0, z).applyMatrix4(group.matrixWorld)
        expect(wheel.y - slope(wheel.x, wheel.z)).toBeCloseTo(0, 6)
      }
    }
  })

  it("measures a vehicle as it is drawn, whichever way it is turned", () => {
    const group = DecorSystem.build(vehicle({ sizeM: { widthM: 1.8, lengthM: 4.2, heightM: 1.5 } }), false)
    group.position.set(8, 2, -3)
    group.rotation.set(0.1, 0.7, 0.05, "YXZ")
    const { x, y, z } = DecorSystem.drawnSize(group)
    expect([x, y, z]).toEqual([1.8, 1.5, 4.2].map(value => expect.closeTo(value, 1)))
  })

  it("stands a vehicle level on level ground, and clear of a ridge under its middle", () => {
    const car = vehicle({ sizeM: { widthM: 1.8, lengthM: 4.2, heightM: 1.5 } })
    const level = DecorSystem.vehicleStance(car, 0, 0, 30, () => 2)
    expect([level.y, level.pitchRad, level.rollRad]).toEqual([2, 0, 0].map(value => expect.closeTo(value, 9)))
    const ridge = (_x: number, z: number) => Math.max(0, 0.3 - Math.abs(z) * 0.3)
    const over = DecorSystem.vehicleStance(car, 0, 0, 0, ridge)
    expect(over.pitchRad).toBeCloseTo(0, 6)
    expect(over.y).toBeCloseTo(0.3, 6)
  })
})

describe("DecorSystem declared lamps seen against a sky", () => {
  const beacon = { id: "beacon", offsetM: { x: 0, y: 2, z: 0 }, color: "#ff2200", intensity: 1.5, pattern: { kind: "steady" as const } }
  const lamp = (group: Group) => group.children.find(child => (child.userData as { lightId?: string }).lightId === "beacon") as Mesh
  const aircraft = (): Group => DecorSystem.build({ id: "plane", kind: "aircraft", eastM: 0, northM: 0, lights: [beacon] }, false)

  it("adds its light to what is behind it instead of replacing it: a lamp is no black dot against a bright sky", () => {
    const material = lamp(aircraft()).material as MeshBasicMaterial
    expect(material.blending).toBe(CustomBlending)
    expect([material.blendSrc, material.blendDst]).toEqual([SrcAlphaFactor, OneFactor])
    expect(material.transparent).toBe(true)
    expect(material.depthWrite).toBe(false)
  })

  it("marks the pixels it covers as a lamp's, by leaving no alpha there, for the finish to keep its colour", () => {
    const material = lamp(aircraft()).material as MeshBasicMaterial
    expect([material.blendSrcAlpha, material.blendDstAlpha]).toEqual([ZeroFactor, ZeroFactor])
  })

  it("is out of the fog, whose airlight it would otherwise add a second time, and the further the brighter", () => {
    expect((lamp(aircraft()).material as MeshBasicMaterial).fog).toBe(false)
  })

  it("loses the light the air between takes from it, per channel: the blues first", () => {
    const near = aircraft()
    const far = aircraft()
    DecorSystem.setLights(near, [beacon], 0, 5000, 0, 1)
    DecorSystem.setLights(far, [beacon], 0, 5000, 0, 1, undefined, [0.8, 0.4, 0.1])
    const a = (lamp(near).material as MeshBasicMaterial).color
    const b = (lamp(far).material as MeshBasicMaterial).color
    expect(b.r / a.r).toBeCloseTo(0.8, 6)
    expect(b.g / a.g).toBeCloseTo(0.4, 6)
    expect(b.b === 0 || a.b === 0 || Math.abs(b.b / a.b - 0.1) < 1e-6).toBe(true)
  })

  it("is not drawn at all while it is dark in its cycle, so that nothing is left in its place", () => {
    const group = DecorSystem.build({ id: "plane", kind: "aircraft", eastM: 0, northM: 0, lights: [{ ...beacon, pattern: { kind: "flash" as const, perMinute: 60, dutyCycle: 0.1 } }] }, false)
    DecorSystem.setLights(group, [{ ...beacon, pattern: { kind: "flash" as const, perMinute: 60, dutyCycle: 0.1 } }], 500, 5000)
    expect(lamp(group).visible).toBe(false)
    DecorSystem.setLights(group, [{ ...beacon, pattern: { kind: "flash" as const, perMinute: 60, dutyCycle: 0.1 } }], 50, 5000)
    expect(lamp(group).visible).toBe(true)
  })

  it("draws a lamp as it is switched at the instant: out, then lit twice as bright", () => {
    const switched = { ...beacon, keyframes: [{ t: 1000, intensity: 0 }, { t: 2000, intensity: (beacon.intensity ?? 1) * 2 }] }
    const group = DecorSystem.build({ id: "plane", kind: "aircraft", eastM: 0, northM: 0, lights: [switched] }, false)
    DecorSystem.setLights(group, [switched], 500, 5000)
    const before = (lamp(group).material as MeshBasicMaterial).color.r
    DecorSystem.setLights(group, [switched], 1500, 5000)
    expect(lamp(group).visible).toBe(false)
    DecorSystem.setLights(group, [switched], 2500, 5000)
    expect(lamp(group).visible).toBe(true)
    expect((lamp(group).material as MeshBasicMaterial).color.r / before).toBeCloseTo(2, 3)
  })
})

describe("DecorSystem.fitTerrace", () => {
  const terrace: DecorObject = { id: "decor-3", kind: "terrace", eastM: 0, northM: 20, sizeM: { widthM: 44, lengthM: 8, heightM: 1 } }

  it("lays a flat level at the stated height above the relief under its centre, a wall carried down into the ground below it", () => {
    const group = DecorSystem.build(terrace, false)
    expect(parts(group)).toHaveLength(2)
    // A slope falling 0.5 m per metre across the depth: 12 m at the back, 8 m at the front, 10 m under the centre.
    const ground = (_x: number, z: number) => 10 + z * 0.5
    const level = DecorSystem.fitTerrace(group, terrace, ground)
    expect(level).toBeCloseTo(11, 5)
    const box = new Box3().setFromObject(group)
    expect(box.max.x - box.min.x).toBeCloseTo(44, 0)
    expect(box.max.z - box.min.z).toBeCloseTo(8, 0)
    // The back wall stands to the level or to the ground sunk into, whichever is higher: 12 - 0.8 here.
    expect(box.max.y).toBeCloseTo(11.2, 1)
    // 0.8 m below the lowest ground under the wall, whose foot is at 8 m.
    expect(box.min.y).toBeCloseTo(7.2, 1)
  })

  it("has a top that receives shadows and throws none, so that it cannot shadow itself in bands", () => {
    const [wall, top] = parts(DecorSystem.build(terrace, false))

    expect(wall.castShadow).toBe(true)
    expect(top.castShadow).toBe(false)
    expect(top.receiveShadow).toBe(true)
  })
})

describe("DecorSystem.applyModelParameters: a setting a model publishes reaches its materials", () => {
  const costume = { costumeColor: { materials: ["^Human\\.(fe)?male_[a-z]*(suit|coverall)"] } }
  const being = () => {
    const skin = new MeshStandardMaterial({ name: "Human.body", color: new Color("#d8a888") })
    const suit = new MeshStandardMaterial({ name: "Human.male_coverall01", color: new Color("#ffffff") })
    const shoes = new MeshStandardMaterial({ name: "Human.shoes03", color: new Color("#222222") })
    const model = new Group()
    const parts = [skin, suit, shoes].map(material => new Mesh(new BoxGeometry(), material))
    model.add(...parts)
    return { model, skin, suit, shoes, parts }
  }

  it("paints the materials the model binds the setting to, and only those, on copies of them", () => {
    const { model, skin, suit, shoes, parts } = being()
    DecorSystem.applyModelParameters(model, { costumeColor: "#00aa44" }, costume)
    expect((parts[1].material as MeshStandardMaterial).color.getHexString()).toBe("00aa44")
    // The loaded file's own material is shared by every copy of the model: it keeps its colour.
    expect(suit.color.getHexString()).toBe("ffffff")
    expect(parts[1].material).not.toBe(suit)
    expect(parts[0].material).toBe(skin)
    expect(parts[2].material).toBe(shoes)
  })

  it("filters what a glowing part gives out through the colour, keeping how strong it was: a flame's light through red paper", () => {
    const paper = new MeshStandardMaterial({ name: "paper-0", color: new Color("#ffffff"), emissive: new Color(1, 0.5, 0.25) })
    const model = new Group()
    const part = new Mesh(new BoxGeometry(), paper)
    model.add(part)
    DecorSystem.applyModelParameters(model, { paperColor: "#ff0000" }, { paperColor: { materials: ["^paper"] } })
    const glow = (part.material as MeshStandardMaterial).emissive
    expect(glow.r).toBeCloseTo(1, 5)
    expect(glow.g).toBeCloseTo(0, 5)
    expect(paper.emissive.g).toBeCloseTo(0.5, 5)
  })

  it("does nothing when the object states no value for it, or the model binds none", () => {
    const { model, suit, parts } = being()
    DecorSystem.applyModelParameters(model, undefined, costume)
    DecorSystem.applyModelParameters(model, { costumeColor: "#00aa44" }, undefined)
    DecorSystem.applyModelParameters(model, { somethingElse: "#00aa44" }, costume)
    expect(parts[1].material).toBe(suit)
  })

  it("frees the copies it made with the object, and only those", () => {
    const { model, suit, skin, parts } = being()
    let freed = 0
    suit.dispose = () => { freed += 100 }
    skin.dispose = () => { freed += 1000 }
    DecorSystem.applyModelParameters(model, { costumeColor: "#00aa44" }, costume)
    const copy = parts[1].material as MeshStandardMaterial
    copy.dispose = () => { freed += 1 }
    for (const part of parts) part.userData.sharedModel = true
    DecorSystem.dispose(model)
    expect(freed).toBe(1)
  })
})

describe("DecorSystem.applyModelParameters: a switch a model publishes shows or hides its parts", () => {
  const gear = { gearUp: { nodes: ["^Wheel\\d+$"] } }
  const airliner = () => {
    const model = new Group()
    const fuselage = new Mesh(new BoxGeometry())
    fuselage.name = "Airplane1"
    const wheels = ["Wheel1", "Wheel2"].map(name => Object.assign(new Mesh(new BoxGeometry()), { name }))
    model.add(fuselage, ...wheels)
    return { model, fuselage, wheels }
  }

  it("hides the parts whose names match when the switch is on, and leaves the rest", () => {
    const { model, fuselage, wheels } = airliner()
    DecorSystem.applyModelParameters(model, { gearUp: true }, gear)
    expect(wheels.map(wheel => wheel.visible)).toEqual([false, false])
    expect(fuselage.visible).toBe(true)
  })

  it("shows them again when it is off, and does nothing when the object states no switch", () => {
    const { model, wheels } = airliner()
    wheels.forEach(wheel => { wheel.visible = false })
    DecorSystem.applyModelParameters(model, { gearUp: false }, gear)
    expect(wheels.map(wheel => wheel.visible)).toEqual([true, true])
    wheels.forEach(wheel => { wheel.visible = false })
    DecorSystem.applyModelParameters(model, {}, gear)
    expect(wheels.map(wheel => wheel.visible)).toEqual([false, false])
  })

  it("can be a switch that hides when it is off", () => {
    const { model, wheels } = airliner()
    DecorSystem.applyModelParameters(model, { gearDown: false }, { gearDown: { nodes: ["^Wheel\\d+$"], hideWhen: false } })
    expect(wheels.map(wheel => wheel.visible)).toEqual([false, false])
  })

  it("takes a colour setting only as a string and a switch only as a boolean", () => {
    const { model, wheels } = airliner()
    DecorSystem.applyModelParameters(model, { gearUp: "yes" as unknown as boolean }, gear)
    expect(wheels.map(wheel => wheel.visible)).toEqual([true, true])
  })
})


describe("DecorSystem building roofs", () => {
  const roofOf = (group: Object3D): Mesh | undefined => group.getObjectByName(DecorSystem.ROOF_NAME) as Mesh | undefined
  const sized = { widthM: 12, lengthM: 8, heightM: 11 }

  it("adds no roof to a building that states none: a box, as it was", () => {
    expect(roofOf(DecorSystem.build(building({ sizeM: sized }), false))).toBeUndefined()
  })

  it("stands a pitched roof on walls that are the stated height less its rise, up to the ridge", () => {
    const group = DecorSystem.build(building({ sizeM: sized, roof: { shape: "gable", riseM: 3, color: "#808080" } }), false)
    const roof = roofOf(group)!
    expect(roof.position.y).toBeCloseTo(8)
    const walls = new Box3().setFromObject(DecorSystem.bodyOf(group))
    expect(walls.max.y).toBeCloseTo(8)
    const whole = new Box3().setFromObject(group)
    expect(whole.max.y).toBeCloseTo(11)
  })

  it("gives the roof its own colour, read as the sRGB it is written in, and leaves the walls theirs", () => {
    const group = DecorSystem.build(building({ sizeM: sized, roof: { shape: "flat", riseM: 0, color: "#ff0000" } }), false)
    const roof = roofOf(group)!
    expect(new Color().copy((roof.material as MeshLambertMaterial).color).getHexString()).toBe("ff0000")
    const wall = DecorSystem.bodyOf(group).children[0] as Mesh
    expect((wall.material as MeshLambertMaterial).color.getHexString()).not.toBe("ff0000")
  })

  it("never lets the walls fall under one storey, whatever rise it is told", () => {
    const group = DecorSystem.build(building({ sizeM: { widthM: 6, lengthM: 6, heightM: 4 }, roof: { shape: "gable", riseM: 3.9 } }), false)
    expect(roofOf(group)!.position.y).toBeGreaterThanOrEqual(3)
  })
})

describe("DecorSystem building facades", () => {
  const sized = { widthM: 12, lengthM: 8, heightM: 11 }

  it("draws the walls at the stated size, unstretched, with the colour of the facade over a picture of windows", () => {
    const group = DecorSystem.build(building({ sizeM: sized, facade: { color: "#a65f48" }, roof: { shape: "gable", riseM: 3 } }), false)
    const body = DecorSystem.bodyOf(group)
    expect(body.scale.toArray()).toEqual([1, 1, 1])
    const walls = new Box3().setFromObject(body)
    expect(walls.max.y).toBeCloseTo(8)
    expect(walls.max.x - walls.min.x).toBeCloseTo(12)
    const wall = body.children[0] as Mesh
    expect(wall.material).toBeInstanceOf(MeshLambertMaterial)
    expect((wall.material as MeshLambertMaterial).map).not.toBeNull()
    expect((wall.material as MeshLambertMaterial).color.getHexString()).toBe(new Color("#a65f48").getHexString())
  })

  it("keeps the box for a building lower than a storey with no facade, or one that states none, and draws the others' walls whatever they state of their size or of a witness", () => {
    const walls = (object: DecorObject) => (DecorSystem.bodyOf(DecorSystem.build(object, false)).children[0] as Mesh).geometry
    expect(walls(building({ sizeM: { ...sized, heightM: 2.2 } }))).toBeInstanceOf(BoxGeometry)
    expect(walls(building({ sizeM: sized, facade: { openings: "none" } }))).toBeInstanceOf(BoxGeometry)
    // A storey high and more, it has a house's walls though it states no facade (see facadeOf).
    expect(walls(building({ sizeM: sized }))).not.toBeInstanceOf(BoxGeometry)
    expect(walls(building({ facade: { color: "#ffffff" } }))).not.toBeInstanceOf(BoxGeometry)
    expect(walls(building({ sizeM: sized, facade: { color: "#ffffff" }, observerSide: "front" }))).not.toBeInstanceOf(BoxGeometry)
  })

  it("fills in what a roof edited by hand leaves unsaid: flat without a shape, three metres of rise for a pitched one, the plaster for a wall without a colour", () => {
    const group = DecorSystem.build(building({ sizeM: sized, facade: { plain: true }, roof: { shape: "hip" } }), false)
    const roof = group.getObjectByName(DecorSystem.ROOF_NAME)!
    expect(roof.position.y).toBeCloseTo(8)
    expect(new Box3().setFromObject(group).max.y).toBeCloseTo(11)
    const flat = DecorSystem.build(building({ sizeM: sized, roof: { color: "#336699" } }), false)
    expect(flat.getObjectByName(DecorSystem.ROOF_NAME)!.position.y).toBeCloseTo(11)
  })

  it("stands a roof on a building that states no height above its last floor, not into it", () => {
    const group = DecorSystem.build(building({ floors: 2, roof: { shape: "hip" } }), false)
    const walls = new Box3().setFromObject(DecorSystem.bodyOf(group)).max.y
    expect(walls).toBeCloseTo(9)
    expect(group.getObjectByName(DecorSystem.ROOF_NAME)!.position.y).toBeCloseTo(walls)
  })

  it("lights a fifth as many windows of a place nobody is in at night as of a home", () => {
    const ranks = (facade: object): number[] => {
      const wall = DecorSystem.bodyOf(DecorSystem.build(building({ sizeM: sized, facade }), false)).children[0] as Mesh
      return Array.from(wall.geometry.getAttribute("litRank").array as Float32Array)
    }
    const home = ranks({ color: "#ffffff" })
    const closed = ranks({ color: "#ffffff", closedAtNight: true })
    expect(closed).toHaveLength(home.length)
    closed.forEach((rank, i) => expect(rank).toBeCloseTo(home[i] / DecorSystem.CLOSED_AT_NIGHT_SHARE))
    // A window is lit where its rank is under the share: at a share of 0.5, as many as a home lights at 0.1.
    const lit = (all: number[], share: number) => all.filter(rank => rank < share).length
    expect(lit(closed, 0.5)).toBe(lit(home, 0.1))
  })

  it("lights the same windows of a building wherever it stands from the witness, and others of another building", () => {
    const ranks = (extra: object): number[] => {
      const wall = DecorSystem.bodyOf(DecorSystem.build(building({ sizeM: sized, facade: { color: "#ffffff" }, ...extra }), false)).children[0] as Mesh
      return Array.from(wall.geometry.getAttribute("litRank").array as Float32Array)
    }
    // Its place is the witness's: it moves as they walk, and the building rebuilt after an edit of a window must light the same others.
    const here = ranks({ eastM: -13, northM: -19 })
    expect(ranks({ eastM: -13.4, northM: -21.7 })).toEqual(here)
    expect(ranks({ id: "another", eastM: -13, northM: -19 })).not.toEqual(here)
  })

  it("holds one share of lit windows for every facade, kept between nothing and all", () => {
    DecorSystem.setLitWindowShare(0.4)
    const first = DecorSystem.build(building({ sizeM: sized, facade: { color: "#ffffff" } }), false)
    const second = DecorSystem.build(building({ sizeM: sized, facade: { color: "#808080" } }), false)
    const material = (group: Group): MeshLambertMaterial => (DecorSystem.bodyOf(group).children[0] as Mesh).material as MeshLambertMaterial
    // The two walls are read by the same program, which is what lets one number light every window of the town.
    expect(material(first).customProgramCacheKey()).toBe(material(second).customProgramCacheKey())
    const shader = { uniforms: {} as Record<string, { value: number }>, vertexShader: "#include <begin_vertex>", fragmentShader: "#include <emissivemap_fragment>" }
    material(first).onBeforeCompile(shader as never, undefined as never)
    expect(shader.uniforms.uLitShare.value).toBe(0.4)
    DecorSystem.setLitWindowShare(7)
    expect(shader.uniforms.uLitShare.value).toBe(1)
    DecorSystem.setLitWindowShare(-1)
    expect(shader.uniforms.uLitShare.value).toBe(0)
    expect(shader.fragmentShader).toContain("step(vLitRank, uLitShare)")
    expect(shader.vertexShader).toContain("vLitRank = litRank")
  })
})

describe("DecorSystem.facadeOf", () => {
  const building = (heightM: number, extra: Partial<DecorObject> = {}): DecorObject =>
    ({ id: "b", kind: "building", eastM: 0, northM: 0, sizeM: { widthM: 10, lengthM: 9, heightM }, ...extra }) as DecorObject

  it("gives a building that states no facade a house's, from a storey high", () => {
    // A row of houses of Braine-le-Comte, a block of flats: windows, where they were plain boxes.
    expect(DecorSystem.facadeOf(building(10))).toEqual({})
    // A shed, a hut, a pump's shelter: no house's windows.
    expect(DecorSystem.facadeOf(building(2.2))).toBeUndefined()
  })

  it("keeps the facade a building states, plain walls included", () => {
    expect(DecorSystem.facadeOf(building(10, { facade: { plain: true } }))).toEqual({ plain: true })
    expect(DecorSystem.facadeOf({ ...building(10), kind: "tree" } as DecorObject)).toBeUndefined()
  })
})

describe("DecorSystem facade kinds", () => {
  const building = (facade?: DecorObject["facade"]): DecorObject =>
    ({ id: "b", kind: "building", eastM: 0, northM: 0, sizeM: { widthM: 12, lengthM: 8, heightM: 11 }, ...(facade ? { facade } : {}) }) as DecorObject

  it("draws no facade for \"none\", whatever the height: the plain box", () => {
    expect(DecorSystem.facadeOf(building({ openings: "none" }))).toBeUndefined()
    expect((DecorSystem.bodyOf(DecorSystem.build(building({ openings: "none" }), false)).children[0] as Mesh).geometry).toBeInstanceOf(BoxGeometry)
  })

  it("draws a bare wall for \"plain\", and still for the flag it used to be", () => {
    expect(DecorSystem.isBare({ openings: "plain" })).toBe(true)
    expect(DecorSystem.isBare({ plain: true })).toBe(true)
    expect(DecorSystem.isBare({})).toBe(false)
  })
})

describe("DecorSystem.holdLamp", () => {
  const holder = (group: Group) => group.getObjectByName(DecorSystem.LAMP_HOLDER_NAME)
  const span = (group: Group) => {
    group.updateWorldMatrix(true, true)
    return new Box3().setFromObject(holder(group)!)
  }

  it("stands a lamp on the floor on a pole and a foot, down to the floor and no further", () => {
    const group = new Group()
    DecorSystem.holdLamp(group, false, 1.2, 1.7)
    const box = span(group)
    expect(box.min.y).toBeCloseTo(-1.2, 5)
    expect(box.max.y).toBeLessThan(0)
  })

  it("hangs a bare bulb nearer the ceiling from it by its cord", () => {
    const group = new Group()
    DecorSystem.holdLamp(group, false, 2.2, 0.6)
    const box = span(group)
    expect(box.max.y).toBeCloseTo(0.6, 5)
    expect(box.min.y).toBeGreaterThan(0)
  })

  it("stands a lampshade on the floor however near the ceiling it is", () => {
    const group = new Group()
    DecorSystem.holdLamp(group, true, 2.2, 0.6)
    expect(span(group).min.y).toBeCloseTo(-2.2, 5)
  })

  it("is made again only when where the lamp stands changes, and taken away out of any room", () => {
    const group = new Group()
    DecorSystem.holdLamp(group, false, 1.2, 1.7)
    const first = holder(group)
    DecorSystem.holdLamp(group, false, 1.2, 1.7)
    expect(holder(group)).toBe(first)
    DecorSystem.holdLamp(group, false, 1.0, 1.9)
    expect(holder(group)).not.toBe(first)
    DecorSystem.holdLamp(group, false)
    expect(holder(group)).toBeUndefined()
  })
})

describe("DecorSystem, a vehicle's tell-tales", () => {
  const arrowsOf = (steering?: "left" | "right") => {
    const car = { id: "c", kind: "vehicle", eastM: 0, northM: 0, headingDeg: 0, steering, lights: Indicators.lamps({ indicators: "hazard" }) } as DecorObject
    const arrows: number[] = []
    DecorSystem.build(car, false).traverse(child => {
      if (Indicators.isTelltale((child.userData as { lightId?: string }).lightId ?? "")) arrows.push(child.position.x)
    })
    return { arrows, eye: DecorSystem.driverEye(car) }
  }

  it("puts them before the driver, on whichever side the wheel is", () => {
    const left = arrowsOf()
    const right = arrowsOf("right")

    expect(left.arrows).toHaveLength(2)
    expect(left.eye.x).toBeLessThan(0)
    expect(right.eye.x).toBeGreaterThan(0)
    for (const x of left.arrows) expect(Math.abs(x - left.eye.x)).toBeLessThan(0.15)
    for (const x of right.arrows) expect(Math.abs(x - right.eye.x)).toBeLessThan(0.15)
  })
})

describe("a field with gaps along its rows", () => {
  const plants = (standing?: number, id = "field") => {
    const mesh = parts(DecorSystem.build({ id, kind: "crop", eastM: 0, northM: 0, headingDeg: 0, standing }, false))[0] as Mesh
    const each = mesh.userData.cropVerticesPerClump as number
    return new Set(Array.from(mesh.geometry.getIndex()!.array, vertex => Math.floor(vertex / each)))
  }

  it("draws the share of its plants that stands, the same ones at every play", () => {
    expect(plants().size).toBe(272)
    expect(plants(1).size).toBe(272)
    expect(plants(0).size).toBe(0)
    expect(plants(0.4).size / 272).toBeCloseTo(0.4, 1)
    expect(plants(0.4)).toEqual(plants(0.4))
    expect(plants(0.4, "other")).not.toEqual(plants(0.4))
  })
})
