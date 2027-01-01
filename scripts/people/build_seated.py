"""
Builds people who sit: men on a garden chair, and the occupants of a car, without a seat of their own (`CAR`), as one GLB each (public/models/makehuman-people/<id>.glb), from MPFB and the MakeHuman system assets (CC0),
like the other people of build_people.py, whose helpers it uses, and posed as the captain of build_pilot.py is.

They are the four Texas Tech professors of the Lubbock case (see scripts/data/cases/lubbock/build_lubbock.ts), sitting in a back yard over tea on
an August evening of 1951: nothing of their faces or builds is known, so none of this is anyone's likeness. ASSUMED: their ages, builds, hair, and
clothes, a shirt and plain trousers of the time (the stock `male_casualsuit01` repainted, see README.md beside this file), and the chair, a plain
wooden garden chair made here of boxes.

Run, with Blender 4.2 or later (not inside a sandbox: Blender needs the GPU even in background mode):

    MH_ASSETS=/path/to/makehuman_system_assets_cc0 BLENDER_USER_RESOURCES=/path/to/scratch/res \\
    blender -b --python scripts/people/build_seated.py -- <output dir> [<id> ...]

The GLB is in metres, seated, facing +Z (headingOffsetDeg 180 in the catalogue, like the other people), the chair's feet on y = 0, seated at
rest, with the bones of MakeHuman's own rig that a look turns (KEPT_BONES) and MakeHuman's own weights; the chair is apart, and does not turn. It prints its size and where the eyes are, above the feet, to set a seated observer's eye height.
"""
import json
import math
import os
import sys

import addon_utils
import bmesh
import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_people as people  # noqa: E402  (its main() only runs as a script)
import build_pilot as pilot  # noqa: E402

_thing_of = people.thing_of
people.thing_of = lambda obj: "clothes" if "shirt" in obj.name.lower() else _thing_of(obj)

# The hips and the knees at a right angle, the back upright against the backrest, the head level: someone sitting talking.
HIP_DEG, KNEE_DEG, LEAN_BACK_DEG = 90, 88, 6
# The bones a look turns, from the seat up (see src/render3d/FigureGaze.ts). Every other bone's weights go to the nearest of these above it: the
# legs to the hips, the arms to the top of the back, the jaw and the eyes to the head. The root is named `hips`, by which the engine knows a figure
# that sits.
KEPT_BONES = ["root", "spine05", "spine04", "spine03", "spine02", "spine01", "neck01", "neck02", "neck03", "head"]
# For those who lean forward in a car, whose hands stay where they are: each joint of the arms, what holds it, and the name the engine knows it by.
ARMS = [joint for side in ("L", "R") for joint in (
    ("upperarm01." + side, "spine01", "arm_" + side), ("lowerarm01." + side, "upperarm01." + side, "forearm_" + side),
    ("wrist." + side, "lowerarm01." + side, "hand_" + side))]
WOOD = (0.36, 0.25, 0.16)

SEATED = [
    dict(id="seated-man-1951-a", name="Man in his sixties seated on a garden chair, white shirt, grey trousers", gender=1.0, age=0.8, weight=0.55,
         muscle=0.4, heightM=1.76, skin="old_caucasian_male", clothes=["male_shirt1951a"], shoes="shoes03", hair="short02",
         eyebrows="eyebrow001", eyelashes=None, greyHair=True),
    dict(id="seated-man-1951-b", name="Man in his forties seated on a garden chair, pale blue shirt, khaki trousers", gender=1.0, age=0.62, weight=0.6,
         muscle=0.5, heightM=1.80, skin="middleage_caucasian_male", clothes=["male_shirt1951b"], shoes="shoes03", hair="short02",
         eyebrows="eyebrow001", eyelashes=None),
    dict(id="seated-man-1951-c", name="Man in his fifties seated on a garden chair, tan shirt, dark trousers", gender=1.0, age=0.7, weight=0.7,
         muscle=0.45, heightM=1.74, skin="middleage_caucasian_male", clothes=["male_shirt1951c"], shoes="shoes03", hair="short01",
         eyebrows="eyebrow002", eyelashes=None),
    dict(id="seated-man-1951-d", name="Man in his fifties seated on a garden chair, white shirt, brown trousers", gender=1.0, age=0.72, weight=0.45,
         muscle=0.4, heightM=1.78, skin="middleage_caucasian_male", clothes=["male_shirt1951d"], shoes="shoes03", hair="short02",
         eyebrows="eyebrow001", eyelashes=None, greyHair=True),
]

# In a low car: the back leaning on the seat's, the knees a little higher than the hips, the feet ahead. ASSUMED, from the room between the seat and
# the floor of a sedan of the 1980s.
CAR = dict(hip=104, knee=56, lean=20)
# The steering wheel a driver holds, from their eyes, in metres: `down` and `ahead` to its middle, its radius to the middle of the rim, how thick the rim
# is, how far its top leans ahead, and how high on it the hands are, over its middle: ten past ten. Measured in the model of the car they sit in, here
# hasslehaas-buick-regal-1981, whose seat puts the eyes 1.14 m over the ground (see its `cabin.eyes` in public/models/index.json).
REGAL_WHEEL = dict(down=0.383, ahead=0.437, radius=0.189, thick=0.026, tilt=19.6, hands=25)
# On his heels, on the floor of the car, his hands on his thighs.
HEELS = dict(hip=90, knee=165, lean=0)
WOMAN = dict(gender=0.0, age=0.6, weight=0.5, muscle=0.4, heightM=1.65, skin="middleage_caucasian_female", clothes=["female_countrysuit01"],
             shoes="shoes02", hair="ponytail01", eyebrows="eyebrow004", eyelashes="eyelashes01")
# Two women who are told apart at a glance: one in her fifties, slim, short dark hair, a jacket; one near sixty, shorter and stouter, short grey hair.
# Their ages are those of the two women of the Cash-Landrum case (51 and 57), their hair and builds what photographs of 1981 show of them; the
# clothes are ASSUMED, and the faces nobody's. They also stand and walk (see build_walkers.py).
WOMAN_50S = dict(gender=0.0, age=0.7, weight=0.45, muscle=0.4, heightM=1.68, skin="middleage_caucasian_female", clothes=["male_casualsuit05"],
                 shoes="shoes02", hair="short02", eyebrows="eyebrow004", eyelashes="eyelashes01")
WOMAN_60S = dict(gender=0.0, age=0.76, weight=0.75, muscle=0.35, heightM=1.58, skin="old_caucasian_female", clothes=["male_casualsuit01"],
                 shoes="shoes02", hair="short01", eyebrows="eyebrow004", eyelashes=None, greyHair=True, grey=dict(floor=0.55, shade=0.85))
SEATED += [
    dict(WOMAN_50S, id="seated-woman-50s-driving", name="Woman in her fifties driving", posture=dict(CAR, lean=12, wheel=REGAL_WHEEL), arms=True, file="seated-woman-50s-at-wheel-arms"),
    dict(WOMAN_60S, id="seated-woman-60s-car", name="Grey-haired woman seated in a car", posture=CAR, arms=True, file="seated-woman-60s-car-arms"),
    dict(WOMAN, id="seated-woman-car", name="Woman seated in a car", posture=CAR),
    dict(WOMAN, id="seated-woman-driving", name="Woman driving", posture=dict(CAR, wheel=True)),
    # 1.22 m is a boy of 7's middle height; MPFB's age macro is 0.1875 at 11 years and 0 at 1.
    dict(id="seated-boy-heels", name="Boy of 7 on his heels", gender=1.0, age=0.1125, weight=0.45, muscle=0.35, heightM=1.22,
         skin="young_caucasian_male", clothes=["male_kidsuit01"], shoes="shoes03", hair="short02", eyebrows="eyebrow001", eyelashes=None, posture=HEELS),
]


def turned_to(pose_bone, was, wanted):
    """Turns a pose bone about its head so that the frame `was`, a pair of directions, comes to `wanted`: the first exactly, the second as near as can be."""
    def frame(first, second):
        first = first.normalized()
        second = (second - first * second.dot(first)).normalized()
        return Matrix((first, second, first.cross(second))).transposed()
    head = pose_bone.head.copy()
    rotation = (frame(*wanted) @ frame(*was).transposed()).to_4x4()
    pose_bone.matrix = Matrix.Translation(head) @ rotation @ Matrix.Translation(-head) @ pose_bone.matrix
    bpy.context.view_layer.update()


def hold_wheel(rig, side, sign, wheel, scale):
    """The hand of `side` round the rim of the wheel: the palm on its outer edge, the fingers closed ahead of it, the thumb along it on the driver's
    side. The character faces -Y, and `scale` is the metres of a unit of the rig."""
    bones = rig.pose.bones
    eyes = (bones["eye.L"].head + bones["eye.R"].head) / 2
    tilt, at = math.radians(wheel["tilt"]), math.radians(wheel["hands"])
    up = Vector((0, -math.sin(tilt), math.cos(tilt)))
    to_driver = Vector((0, math.cos(tilt), math.sin(tilt)))
    outward = Vector((sign * math.cos(at), 0, 0)) + up * math.sin(at)
    along = Vector((-sign * math.sin(at), 0, 0)) + up * math.cos(at)
    rim = eyes + (Vector((0, -wheel["ahead"], -wheel["down"])) + outward * wheel["radius"]) / scale
    fingers = (along * 0.45 - to_driver * 0.85 - outward * 0.2).normalized()
    wrist_at = rim + (outward * (wheel["thick"] / 2 - 0.01) - fingers * 0.122) / scale
    # The shoulder comes forward with the arm held out.
    pilot.world_rotate(bones["clavicle." + side], "Z", -sign * 12)
    print("FROM EYE", [round(v * scale, 3) for v in bones["upperarm01." + side].head - eyes], "WRIST", [round(v * scale, 3) for v in wrist_at - eyes])
    print("REACH", side, [round(v, 3) for v in pilot.reach(rig, side, wrist_at, Vector((sign * 1.0, 0.5, -0.9)))])

    def hand():
        wrist = bones["wrist." + side].head
        return bones["finger3-1." + side].head - wrist, bones["finger2-1." + side].head - bones["finger5-1." + side].head

    # Most of the turn of the palm is made by the forearm, which twists, and not by the wrist, which does not.
    fore = bones["lowerarm02." + side]
    axis = (bones["wrist." + side].head - fore.head).normalized()
    flat = [(v - axis * v.dot(axis)).normalized() for v in (hand()[1], along)]
    twist = math.degrees(math.atan2(axis.dot(flat[0].cross(flat[1])), flat[0].dot(flat[1])))
    print("TWIST", side, round(twist))
    pilot.world_rotate(fore, axis, twist * 0.6)
    turned_to(bones["wrist." + side], hand(), (fingers, along))
    # Closed about the rim: towards the middle of the wheel.
    closing = fingers.cross(-outward).normalized()
    for finger in "2345":
        for joint, degrees in (("1", 52), ("2", 68), ("3", 42)):
            pilot.world_rotate(bones["finger%s-%s.%s" % (finger, joint, side)], closing, degrees)
    thumb = along * 0.85 - outward * 0.35 + to_driver * 0.1
    for joint in ("2", "3"):
        bone = bones["finger1-%s.%s" % (joint, side)]
        pilot.aim(rig, bone, bone.head + thumb)


def sit(rig, posture, scale=1.0):
    """Seated: the character faces -Y in Blender, so the thighs swing forward by a turn about X of -HIP_DEG and the shins come back down by
    KNEE_DEG; the forearms rest on the thighs, the hands near the knees."""
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode="POSE")
    lean = posture.get("lean", LEAN_BACK_DEG)
    for side in ("L", "R"):
        pilot.world_rotate(rig.pose.bones["upperleg01." + side], "X", -posture.get("hip", HIP_DEG))
        pilot.world_rotate(rig.pose.bones["lowerleg01." + side], "X", posture.get("knee", KNEE_DEG))
        if posture is HEELS:
            # The toes point back, the top of the foot on the floor.
            pilot.world_rotate(rig.pose.bones["foot." + side], "X", 60)
    pilot.world_rotate(rig.pose.bones["spine05"], "X", -lean)
    pilot.world_rotate(rig.pose.bones["neck01"], "X", lean)
    for side, sign in (("L", 1), ("R", -1)):
        knee = rig.pose.bones["lowerleg01." + side].head.copy()
        hip = rig.pose.bones["upperleg01." + side].head.copy()
        # the wrist two thirds of the way from the hip to the knee, on top of the thigh, a little outside it
        wrist_at = hip + (knee - hip) * 0.62 + Vector((sign * 0.03, 0, 0.11))
        if posture.get("wheel"):
            # On the rim of the steering wheel, a little under its middle, above the knees.
            wrist_at = Vector((sign * 0.17, knee.y - 0.05, knee.z + 0.22))
        if isinstance(posture.get("wheel"), dict):
            hold_wheel(rig, side, sign, posture["wheel"], scale)
        else:
            pilot.reach(rig, side, wrist_at, Vector((sign * 1.0, 0.6, -0.3)))
    bpy.ops.object.mode_set(mode="OBJECT")


def chair(seat_z, front_y, back_y, half_x, collection):
    """A plain wooden garden chair under him: a seat at `seat_z`, four legs, a backrest behind his back."""
    bm = bmesh.new()
    depth = front_y - back_y
    pilot.box_geometry(bm, (0, (front_y + back_y) / 2, seat_z - 0.02), (2 * half_x, depth, 0.04))
    for x in (-half_x + 0.025, half_x - 0.025):
        for y in (front_y - 0.025, back_y + 0.025):
            pilot.box_geometry(bm, (x, y, (seat_z - 0.04) / 2), (0.04, 0.04, seat_z - 0.04))
        # the back legs go up into the backrest's posts, leaning back
        pilot.segment_geometry(bm, (x, back_y + 0.025, seat_z), (x, back_y + 0.12, seat_z + 0.48), (0.04, 0.04))
    for k in range(3):
        z = seat_z + 0.2 + 0.12 * k
        y = back_y + 0.025 + 0.095 * (z - seat_z) / 0.48
        pilot.box_geometry(bm, (0, y + 0.01, z), (2 * half_x, 0.02, 0.07))
    mesh = bpy.data.meshes.new("chair")
    bm.to_mesh(mesh)
    bm.free()
    return pilot.new_object("chair", mesh, pilot.solid_material("chair", WOOD, 0.8), collection)


def grey_hair(floor=0.35, shade=0.55):
    """Greyed hair and eyebrows: `floor` is how light the darkest strand is, `shade` how light the lightest."""
    for image in bpy.data.images:
        name = image.name.lower()
        if any(word in name for word in ("short0", "afro", "hair", "eyebrow")) and "normal" not in name:
            pixels = list(image.pixels)
            for i in range(0, len(pixels), 4):
                luminance = floor + (1 - floor) * (0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2])
                pixels[i], pixels[i + 1], pixels[i + 2] = (shade * luminance, 0.96 * shade * luminance, 0.94 * shade * luminance)
            image.pixels = pixels


def only(obj):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def seat_at_rest(meshes, rig):
    """Seated is made the rest pose, the one the skin is bound in: each mesh takes the pose and is bound to the rig again, set at it."""
    for obj in meshes:
        only(obj)
        if obj.data.shape_keys:
            bpy.ops.object.shape_key_remove(all=True, apply_mix=True)
        ratio = people.DECIMATION.get(people.thing_of(obj))
        if ratio:
            obj.modifiers.new("Lighter", "DECIMATE").ratio = ratio
        for modifier in [m for m in obj.modifiers if m.type != "ARMATURE"]:
            bpy.ops.object.modifier_move_to_index(modifier=modifier.name, index=0)
            bpy.ops.object.modifier_apply(modifier=modifier.name)
        for modifier in [m for m in obj.modifiers if m.type == "ARMATURE"]:
            bpy.ops.object.modifier_apply(modifier=modifier.name)
        for polygon in obj.data.polygons:
            polygon.use_smooth = True
    only(rig)
    bpy.ops.object.mode_set(mode="POSE")
    bpy.ops.pose.armature_apply(selected=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.context.view_layer.update()


def carrier_of(bone, kept=KEPT_BONES):
    while bone.name not in kept:
        bone = bone.parent
    return bone.name


def merge_weights(obj, carrier, kept=KEPT_BONES):
    """The weights of `obj` summed on the kept bones. What has none (it sat on the head as a whole) is the head's."""
    names = {group.index: group.name for group in obj.vertex_groups}
    merged = []
    for v in obj.data.vertices:
        at = {}
        for g in v.groups:
            bone = carrier.get(names[g.group])
            if bone and g.weight > 0:
                at[bone] = at.get(bone, 0) + g.weight
        total = sum(at.values())
        merged.append({bone: w / total for bone, w in at.items()} if total else {"head": 1.0})
    obj.vertex_groups.clear()
    groups = {bone: obj.vertex_groups.new(name=bone) for bone in kept}
    for v, at in zip(obj.data.vertices, merged):
        for bone, w in at.items():
            groups[bone].add([v.index], w, "REPLACE")


def keep_bones(rig, arms=()):
    """Drops the other bones, and stands the kept ones upright: at rest their direction moves nothing, and a joint whose axes are the figure's own
    is turned by plain angles."""
    only(rig)
    bpy.ops.object.mode_set(mode="EDIT")
    bones = rig.data.edit_bones
    for bone in bones:
        bone.use_connect = False
    for bone in [b for b in bones if b.name not in KEPT_BONES + [name for name, _, _ in arms]]:
        bones.remove(bone)
    for below, name in [*zip([None] + KEPT_BONES, KEPT_BONES), *[(below, name) for name, below, _ in arms]]:
        bone = bones[name]
        bone.parent = bones[below] if below else None
        bone.tail = bone.head + Vector((0, 0, 0.05))
        bone.roll = 0
        bone.use_deform = True
    bones["root"].name = "hips"
    for name, _, known in arms:
        bones[name].name = known
    bpy.ops.object.mode_set(mode="OBJECT")


def standing_height(objects):
    """How tall they are as they stand, over all of `objects`: under some clothes the skin is cut away, and is not the whole of them."""
    graph = bpy.context.evaluated_depsgraph_get()
    heights = []
    for obj in objects:
        rest = bpy.data.meshes.new_from_object(obj.evaluated_get(graph))
        heights += [(obj.matrix_world @ v.co).z for v in rest.vertices]
        bpy.data.meshes.remove(rest)
    return max(heights) - min(heights)


def build(spec, data, out_dir):
    people.clear_scene()
    basemesh, rig = people.create_person(spec, data)
    family = [basemesh] + [o for o in set(basemesh.children_recursive) | set(rig.children_recursive) if o is not basemesh]
    standing = standing_height([basemesh] if "posture" not in spec else [o for o in family if o.type == "MESH" and not o.hide_viewport])
    sit(rig, spec.get("posture", {}), spec["heightM"] / standing)
    people.make_opaque()
    if spec.get("greyHair"):
        grey_hair(**spec.get("grey", {}))
    people.shrink_textures()
    meshes = [o for o in family if o.type == "MESH" and not o.hide_viewport]
    for obj in [o for o in family if o.type == "MESH" and o.hide_viewport]:
        bpy.data.objects.remove(obj, do_unlink=True)
    seat_at_rest(meshes, rig)
    arms = ARMS if spec.get("arms") else []
    kept = KEPT_BONES + [name for name, _, _ in arms]
    carrier = {bone.name: carrier_of(bone, kept) for bone in rig.data.bones}
    for obj in meshes:
        merge_weights(obj, carrier, kept)
    # In metres, the soles at 0, every object's own transform none.
    low = min((o.matrix_world @ v.co).z for o in meshes for v in o.data.vertices)
    scale = spec["heightM"] / standing
    to_metres = Matrix.Scale(scale, 4) @ Matrix.Translation((0, 0, -low))
    worlds = {o: o.matrix_world.copy() for o in meshes + [rig]}
    for obj, world in worlds.items():
        obj.parent = None
        obj.data.transform(to_metres @ world)
        obj.matrix_world = Matrix()
    eyes_at = (rig.data.bones["eye.L"].head_local + rig.data.bones["eye.R"].head_local) / 2
    hip_y, knee_y = rig.data.bones["upperleg01.L"].head_local.y, rig.data.bones["lowerleg01.L"].head_local.y
    keep_bones(rig, arms)
    for obj in meshes:
        obj.modifiers.new("Armature", "ARMATURE").object = rig
        obj.parent = rig
        for group in obj.vertex_groups:
            group.name = {"root": "hips", **{name: known for name, _, known in arms}}.get(group.name, group.name)
    everything = list(meshes)
    if "posture" not in spec:
        # The chair: under the thighs and behind the back of his clothes, since under a suit the skin is only a head and hands.
        clothes = [v.co for o in meshes if people.thing_of(o) == "clothes" for v in o.data.vertices]
        seat_z = min(p.z for p in clothes if knee_y + 0.12 < p.y < hip_y - 0.03) + 0.005
        back_y = max(p.y for p in clothes if seat_z < p.z < seat_z + 0.5)
        front_y = max(p.y for p in clothes if p.z < seat_z - 0.12) + 0.03
        seat = chair(seat_z, front_y, back_y, 0.24, bpy.context.collection)
        everything.append(seat)
    bpy.context.view_layer.update()
    bounds = [pilot.bounds_of(obj) for obj in everything]
    low = Vector(min(b[0][i] for b in bounds) for i in range(3))
    high = Vector(max(b[1][i] for b in bounds) for i in range(3))
    bpy.ops.object.select_all(action="DESELECT")
    for obj in everything + [rig]:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = rig
    path = os.path.join(out_dir, spec.get("file", spec["id"]) + ".glb")
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_apply=False, export_yup=True,
                              export_image_format="JPEG", export_jpeg_quality=85, export_skins=True, export_def_bones=False, export_animations=False)
    return {"file": os.path.basename(path), "bytes": os.path.getsize(path),
            "sizeM": {"widthM": round(high.x - low.x, 3), "lengthM": round(high.y - low.y, 3), "heightM": round(high.z - low.z, 3)},
            "eyeAboveFeet": round(eyes_at.z, 3), "eyeFromCentreAlong_gltfZ": round(-(eyes_at.y - (low.y + high.y) / 2), 3)}


def main():
    argv = sys.argv[sys.argv.index("--") + 1:]
    out_dir, wanted = argv[0], argv[1:]
    os.makedirs(out_dir, exist_ok=True)
    for package in people.MPFB_PACKAGES:
        try:
            if addon_utils.enable(package, default_set=True, persistent=False, handle_error=None):
                break
        except Exception:
            continue
    data = people.stage_assets(os.environ["MH_ASSETS"])
    for spec in SEATED:
        if wanted and spec["id"] not in wanted:
            continue
        print("RESULT", spec["id"], json.dumps(build(spec, data, out_dir)))


if __name__ == "__main__":
    main()
