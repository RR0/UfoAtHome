"""
Builds people who stand and walk (public/models/makehuman-people/<id>.glb), from MPFB and the MakeHuman system assets (CC0), like the other people
of build_people.py: standing at rest, their arms down, with the joints of MakeHuman's own rig that a step and a look turn, and its own weights. No
movement is in the file: the scene turns the joints by how far the person has gone (see src/render3d/FigureWalk.ts), so that a foot on the ground
stays where it is at any pace.

    MH_ASSETS=/path/to/makehuman_system_assets_cc0 BLENDER_USER_RESOURCES=/path/to/scratch/res \\
    blender -b --python scripts/people/build_walkers.py -- <output dir> [<id> ...]

The GLB is in metres, the soles on y = 0, facing +Z (headingOffsetDeg 180 in the catalogue, like the other people).
"""
import json
import os
import sys

import addon_utils
import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_people as people  # noqa: E402  (its main() only runs as a script)
import build_seated as seated  # noqa: E402

# Each joint kept: its name in MakeHuman's rig, what holds it, and the name the engine knows it by. Every other bone's weights go to the nearest
# of these above it: the shoulder blades to the back, the hands to the forearms, the toes to the feet.
JOINTS = [
    ("root", None, "pelvis"),
    *[(name, above, name) for above, name in zip(["root", "spine05", "spine04", "spine03", "spine02", "spine01", "neck01", "neck02", "neck03"],
                                                 ["spine05", "spine04", "spine03", "spine02", "spine01", "neck01", "neck02", "neck03", "head"])],
    *[joint for side in ("L", "R") for joint in (
        ("upperleg01." + side, "root", "thigh_" + side), ("lowerleg01." + side, "upperleg01." + side, "shin_" + side),
        ("foot." + side, "lowerleg01." + side, "foot_" + side),
        ("upperarm01." + side, "spine01", "arm_" + side), ("lowerarm01." + side, "upperarm01." + side, "forearm_" + side))],
]
KEPT = [name for name, _, _ in JOINTS]

WALKERS = [
    dict(seated.WOMAN_50S, id="walking-woman-50s", name="Woman in her fifties, jacket and trousers"),
    dict(seated.WOMAN_60S, id="walking-woman-60s", name="Grey-haired woman, shirt and trousers"),
    # Everyone build_people.py describes standing, but the one it gives its own skeleton and movement. A model changed is a file of another
    # name (see BEING_PV_0818), hence the prefix.
    *[dict(spec, id="walking-" + spec["id"]) for spec in people.PEOPLE if not spec.get("postures") and not spec.get("head")],
]


def keep_joints(rig):
    """Drops the other bones, and stands the kept ones upright, as build_seated.keep_bones does: a joint is then turned by plain angles."""
    seated.only(rig)
    bpy.ops.object.mode_set(mode="EDIT")
    bones = rig.data.edit_bones
    for bone in bones:
        bone.use_connect = False
    for bone in [b for b in bones if b.name not in KEPT]:
        bones.remove(bone)
    for name, above, _ in JOINTS:
        bone = bones[name]
        bone.parent = bones[above] if above else None
        bone.tail = bone.head + Vector((0, 0, 0.05))
        bone.roll = 0
        bone.use_deform = True
    for name, _, known in JOINTS:
        bones[name].name = known
    bpy.ops.object.mode_set(mode="OBJECT")


def build(spec, data, out_dir):
    people.clear_scene()
    basemesh, rig = people.create_person(spec, data)
    family = [basemesh] + [o for o in set(basemesh.children_recursive) | set(rig.children_recursive) if o is not basemesh]
    people.drop_arms(rig)
    people.straighten_forearms(rig)
    people.make_opaque()
    if spec.get("greyHair"):
        seated.grey_hair(**spec.get("grey", {}))
    people.shrink_textures()
    meshes = [o for o in family if o.type == "MESH" and not o.hide_viewport]
    for obj in [o for o in family if o.type == "MESH" and o.hide_viewport]:
        bpy.data.objects.remove(obj, do_unlink=True)
    seated.seat_at_rest(meshes, rig)
    carrier = {bone.name: seated.carrier_of(bone, KEPT) for bone in rig.data.bones}
    for obj in meshes:
        seated.merge_weights(obj, carrier, KEPT)
    heights = [(o.matrix_world @ v.co).z for o in meshes for v in o.data.vertices]
    scale = spec["heightM"] / (max(heights) - min(heights))
    to_metres = Matrix.Scale(scale, 4) @ Matrix.Translation((0, 0, -min(heights)))
    worlds = {o: o.matrix_world.copy() for o in meshes + [rig]}
    for obj, world in worlds.items():
        obj.parent = None
        obj.data.transform(to_metres @ world)
        obj.matrix_world = Matrix()
    keep_joints(rig)
    known = {name: to for name, _, to in JOINTS}
    for obj in meshes:
        obj.modifiers.new("Armature", "ARMATURE").object = rig
        obj.parent = rig
        for group in obj.vertex_groups:
            group.name = known.get(group.name, group.name)
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action="DESELECT")
    for obj in meshes + [rig]:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = rig
    path = os.path.join(out_dir, spec["id"] + ".glb")
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_apply=False, export_yup=True,
                              export_image_format="JPEG", export_jpeg_quality=85, export_skins=True, export_def_bones=False, export_animations=False)
    joints = {bone.name: [round(v, 3) for v in bone.head_local] for bone in rig.data.bones}
    return {"file": os.path.basename(path), "bytes": os.path.getsize(path), "joints": joints}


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
    for spec in WALKERS:
        if wanted and spec["id"] not in wanted:
            continue
        print("RESULT", spec["id"], json.dumps(build(spec, data, out_dir)))


if __name__ == "__main__":
    main()
