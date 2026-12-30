#!/usr/bin/env python3
"""Packs "Bell Huey helicopter" (Duane's Mind, Sketchfab, CC BY 4.0) into one GLB, in metres.

A utility helicopter with one rotor, for those of the helicopters of Huffman, Texas, in 1980, that were told to have a single one: the most common
of the United States' forces then. Which type they were, nobody said.

It is turned so that its front looks towards -z (the catalogue's heading 0, see DecorSystem), scaled so that its rotor is 13.41 m across, a UH-1B's,
and moved so that its rotor's mast is on x = z = 0 with its skids on y = 0.

What changes: its blades, which a still picture freezes, give way to the faint discs an eye sees of them (two blades at 324 turns a minute, and the
tail's); the head of its mast stays; its picture is reduced, and its paint is no metal.

Run from the repository root (needs the standard library and ImageMagick's `magick`):
    python3 scripts/extract-huey.py ~/Downloads/bell_huey_helicopter public/models/duanesmind-bell-huey/helicopter.glb
"""
import importlib.util
import json
import pathlib
import struct
import sys

_spec = importlib.util.spec_from_file_location("chinook", pathlib.Path(__file__).with_name("extract-chinook.py"))
chinook = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(chinook)
regal, tractor, van = chinook.regal, chinook.tractor, chinook.van

ROTOR_DIAMETER_M = 13.41
# Two blades 0.53 m wide cover a twentieth of the disc they sweep.
DISC_ALPHA = 0.06
"""How far from its axis the head of the mast goes, in the file's own unit (centimetres)."""
HEAD_REACH = 60


def without_blades(gltf, binary, node):
    """The rotor's mesh with only what is close round its axis."""
    primitive = gltf["meshes"][gltf["nodes"][node]["mesh"]]["primitives"][0]
    points, indices = gltf["accessors"][primitive["attributes"]["POSITION"]], gltf["accessors"][primitive["indices"]]
    start = lambda accessor: gltf["bufferViews"][accessor["bufferView"]].get("byteOffset", 0) + accessor.get("byteOffset", 0)
    stride = gltf["bufferViews"][points["bufferView"]].get("byteStride", 12)
    form = {5123: "H", 5125: "I"}[indices["componentType"]]
    order = struct.unpack_from(f"<{indices['count']}{form}", binary, start(indices))
    near = lambda v: (lambda x, _, z: x * x + z * z < HEAD_REACH ** 2)(*struct.unpack_from("<3f", binary, start(points) + v * stride))
    kept = [v for i in range(0, len(order), 3) if all(near(v) for v in order[i:i + 3]) for v in order[i:i + 3]]
    struct.pack_into(f"<{len(kept)}{form}", binary, start(indices), *kept)
    indices["count"] = len(kept)


def main(source, output):
    source, output = pathlib.Path(source), pathlib.Path(output)
    gltf = json.loads((source / "scene.gltf").read_text())
    data = bytearray((source / gltf["buffers"][0]["uri"]).read_bytes())
    gltf.pop("animations", None)
    top, back = (chinook.named(gltf, name) for name in ("Top_Rotor_lambert1", "Back_Rotor_lambert1"))
    reach = lambda node, axis: gltf["accessors"][gltf["meshes"][gltf["nodes"][node]["mesh"]]["primitives"][0]["attributes"]["POSITION"]]["max"][axis]
    world = van.world_of(gltf, top)
    unit = sum(world[r][2] ** 2 for r in range(3)) ** 0.5
    # Its blades stand askew of the axes: their reach is their tip's.
    tip = (reach(top, 0) ** 2 + reach(top, 2) ** 2) ** 0.5
    s = ROTOR_DIAMETER_M / 2 / (tip * unit)
    mast = van.apply(world, [0, reach(top, 1) * 0.75, 0])
    tail = van.apply(van.world_of(gltf, back), [reach(back, 0), 0, 0])
    tail_radius = (reach(back, 1) ** 2 + reach(back, 2) ** 2) ** 0.5 * unit * s
    without_blades(gltf, data, top)
    regal.without(gltf, gltf["nodes"][back]["name"])
    # Half a turn about y where its nose looks towards +z.
    turned = -1 if tail[2] < mast[2] else 1
    placed = [[turned * s, 0, 0, 0], [0, s, 0, 0], [0, 0, turned * s, 0], [0, 0, 0, 1]]
    root = {"name": "helicopter", "matrix": [placed[r][k] for k in range(4) for r in range(4)], "children": gltf["scenes"][gltf.get("scene", 0)]["nodes"]}
    gltf["nodes"].append(root)
    gltf["scenes"], gltf["scene"] = [{"nodes": [len(gltf["nodes"]) - 1]}], 0
    low, _ = van.bounds(gltf)
    at_mast = van.apply(placed, mast)
    shift = [-at_mast[0], -low[1], -at_mast[2]]
    for axis in range(3):
        root["matrix"][12 + axis] = shift[axis]
    heads = [[value + shift[a] for a, value in enumerate(van.apply(placed, point))] for point in (mast, tail)]

    binary = tractor.compact(gltf, bytes(data))
    for material in gltf["materials"]:
        material["pbrMetallicRoughness"]["metallicFactor"] = 0.0
    regal.embed(gltf, binary, source, 512, [])
    gltf["materials"].append({"name": "rotor", "alphaMode": "BLEND", "doubleSided": True, "pbrMetallicRoughness": {"baseColorFactor": [0.01, 0.01, 0.01, DISC_ALPHA], "metallicFactor": 0, "roughnessFactor": 0.9}})
    gltf["scenes"][0]["nodes"] += [chinook.disc(gltf, binary, heads[0], ROTOR_DIAMETER_M / 2), chinook.disc(gltf, binary, heads[1], tail_radius, 0)]
    gltf["buffers"] = [{"byteLength": len(binary)}]
    gltf["asset"]["extras"] = {"author": "Duane's Mind (https://sketchfab.com/duanesmind)", "license": "CC-BY-4.0", "title": "Bell Huey helicopter",
                               "source": "https://sketchfab.com/3d-models/bell-huey-helicopter-755d8518a06e41b19752c1b54c0da588",
                               "changes": "turned, scaled to the real size, blades replaced by the discs they sweep, texture reduced"}
    regal.pack(gltf, binary, output)
    low, high = van.bounds(gltf)
    print(f"{output}: {output.stat().st_size / 1e6:.2f} MB, " + " × ".join(f"{high[k] - low[k]:.2f}" for k in range(3)) + " m (x, y, z)", low, high, heads, tail_radius)


if __name__ == "__main__":
    main(*sys.argv[1:3])
