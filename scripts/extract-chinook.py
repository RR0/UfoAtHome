#!/usr/bin/env python3
"""Packs "CH-47-Chinook" (Artjomka81, Sketchfab, CC BY 4.0) into one GLB, in metres.

A heavy helicopter with two rotors in tandem, for the ones Betty Cash and Vickie Landrum counted round the phenomenon of Huffman, Texas, in 1980.

The file stands askew and in no unit: it is turned so that the line of its two rotor heads runs along z, its front towards -z (the catalogue's
heading 0, see DecorSystem), and scaled so that they are 11.9 m apart, as a CH-47's are. It is moved so that its box is centred on x = z = 0 with
its wheels on y = 0.

What changes: its blades, which a still picture freezes, give way to the faint disc an eye sees of three blades at 225 turns a minute, 18.3 m
across; its hub's lamp is dropped; its picture is reduced and its map of shine dropped; then its triangles are thinned by GlbSimplifier.ts, since
two dozen are drawn at once.

Run from the repository root (needs the standard library, ImageMagick's `magick` and the repository's node_modules):
    python3 scripts/extract-chinook.py ~/Downloads/ch-47-chinook public/models/artjomka81-ch47-chinook/helicopter.glb
"""
import importlib.util
import json
import math
import pathlib
import struct
import subprocess
import sys

_spec = importlib.util.spec_from_file_location("regal", pathlib.Path(__file__).with_name("extract-buick-regal.py"))
regal = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(regal)
tractor, van = regal.tractor, regal.van

HEADS_APART_M = 11.9
ROTOR_RADIUS_M = 9.15
# Three blades 0.76 m wide cover a tenth of the disc they sweep.
DISC_ALPHA = 0.1
AROUND = 40
SIMPLIFY_RATIO, SIMPLIFY_ERROR = 0.4, 0.01


def named(gltf, start):
    return next(index for index, node in enumerate(gltf["nodes"]) if node.get("name", "").startswith(start))


def disc(gltf, binary, middle, radius=ROTOR_RADIUS_M, axis=1):
    """A flat disc of the rotor's reach about `middle`, across the axis it turns about (y, or x for a tail rotor), seen from both sides."""
    turns = [2 * math.pi * k / AROUND for k in range(AROUND)]
    offsets = [(math.cos(a) * radius, 0, math.sin(a) * radius) if axis == 1 else (0, math.cos(a) * radius, math.sin(a) * radius) for a in turns]
    points = [list(middle)] + [[value + offset[k] for k, value in enumerate(middle)] for offset in offsets]
    indices = [i for k in range(AROUND) for i in (0, 1 + (k + 1) % AROUND, 1 + k)]
    while len(binary) % 4:
        binary.append(0)
    flat = lambda rows: struct.pack(f"<{3 * len(rows)}f", *[value for row in rows for value in row])
    position = van.append(gltf, binary, flat(points), {"componentType": 5126, "count": len(points), "type": "VEC3",
                          "min": [min(p[a] for p in points) for a in range(3)], "max": [max(p[a] for p in points) for a in range(3)]})
    normal = van.append(gltf, binary, flat([[1 if k == axis else 0 for k in range(3)]] * len(points)), {"componentType": 5126, "count": len(points), "type": "VEC3"})
    index = van.append(gltf, binary, struct.pack(f"<{len(indices)}H", *indices), {"componentType": 5123, "count": len(indices), "type": "SCALAR"})
    while len(binary) % 4:
        binary.append(0)
    gltf["meshes"].append({"name": "rotor", "primitives": [{"attributes": {"POSITION": position, "NORMAL": normal}, "indices": index, "material": len(gltf["materials"]) - 1}]})
    gltf["nodes"].append({"name": "rotor", "mesh": len(gltf["meshes"]) - 1})
    return len(gltf["nodes"]) - 1


def main(source, output):
    source, output = pathlib.Path(source), pathlib.Path(output)
    gltf = json.loads((source / "scene.gltf").read_bytes().decode("utf8", "replace"))
    head = lambda name: [row[3] for row in van.world_of(gltf, named(gltf, name))[:3]]
    front, rear = head("Rotor_Blaetter_vorne"), head("Rotor_Blaetter_hinten")
    across, along = rear[0] - front[0], rear[2] - front[2]
    s, turn = HEADS_APART_M / math.hypot(across, along), math.atan2(across, along)
    c, d = s * math.cos(turn), s * math.sin(turn)
    # Turned about y so that front to rear is +z.
    placed = [[c, 0, -d, 0], [0, s, 0, 0], [d, 0, c, 0], [0, 0, 0, 1]]
    for name in ("Rotor_Blaetter_vorne", "Rotor_Blaetter_hinten", "Lamp"):
        regal.without(gltf, gltf["nodes"][named(gltf, name)]["name"])
    root = {"name": "helicopter", "matrix": [placed[r][k] for k in range(4) for r in range(4)], "children": gltf["scenes"][gltf.get("scene", 0)]["nodes"]}
    gltf["nodes"].append(root)
    top = len(gltf["nodes"]) - 1
    gltf["scenes"], gltf["scene"] = [{"nodes": [top]}], 0
    low, high = van.bounds(gltf)
    shift = [-(low[0] + high[0]) / 2, -low[1], 0]
    heads = [[value + shift[a] for a, value in enumerate(van.apply(placed, point))] for point in (front, rear)]
    # Its length is that of its rotors, whose middle is the middle of the box.
    shift[2] = -(heads[0][2] + heads[1][2]) / 2
    for point in heads:
        point[2] += shift[2]
        point[0] = 0
    for axis in range(3):
        root["matrix"][12 + axis] = shift[axis]

    binary = tractor.compact(gltf, (source / gltf["buffers"][0]["uri"]).read_bytes())
    for material in gltf["materials"]:
        surface = material["pbrMetallicRoughness"]
        surface.pop("metallicRoughnessTexture", None)
        surface["metallicFactor"] = 0.0
        if "baseColorTexture" in surface:
            surface["baseColorFactor"] = [0.2, 0.2, 0.2, 1.0]
            surface["roughnessFactor"] = 0.8
        if material.get("alphaMode") == "BLEND":
            material.pop("alphaMode")
            surface["baseColorFactor"][3] = 1.0
    gltf["images"], gltf["textures"] = gltf["images"][:1], [{"source": 0}]
    regal.embed(gltf, binary, source, 256, [])
    gltf["materials"].append({"name": "rotor", "alphaMode": "BLEND", "doubleSided": True, "pbrMetallicRoughness": {"baseColorFactor": [0.01, 0.01, 0.01, DISC_ALPHA], "metallicFactor": 0, "roughnessFactor": 0.9}})
    discs = [disc(gltf, binary, point) for point in heads]
    gltf["scenes"][0]["nodes"] += discs
    gltf["buffers"] = [{"byteLength": len(binary)}]
    gltf["asset"]["extras"] = {"author": "Artjomka81 (https://sketchfab.com/Artjomka81)", "license": "CC-BY-4.0", "title": "CH-47-Chinook",
                               "source": "https://sketchfab.com/3d-models/ch-47-chinook-a2816e4437f64892af66cac9ba194f48",
                               "changes": "turned, scaled to the real size, blades replaced by the disc they sweep, texture reduced, triangles thinned"}
    regal.pack(gltf, binary, output)
    subprocess.run(["node", "--import", "tsx", "scripts/GlbSimplifier.ts", str(output), str(output), str(SIMPLIFY_RATIO), str(SIMPLIFY_ERROR)], check=True)
    low, high = van.bounds(gltf)
    print(f"{output}: {output.stat().st_size / 1e6:.2f} MB, " + " × ".join(f"{high[k] - low[k]:.2f}" for k in range(3)) + " m (x, y, z)", heads)


if __name__ == "__main__":
    main(*sys.argv[1:3])
