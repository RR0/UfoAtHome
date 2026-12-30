#!/usr/bin/env python3
"""Packs "1965 Pontiac GTO" (Ddiaz Design, Sketchfab, CC BY-NC-SA 4.0) into one GLB, in metres.

A full-size American car of the sixties, inside and out: the seats, the dashboard, the headliner, the pillars and the glass around a driver's
eye. Deputy Marshal Lonnie Zamora drove a 1964 Pontiac at Socorro.

The file is in units of about a hundredth of a metre: it is scaled by SCALE so that its length is the GTO's 5.24 m (206.4 in), which makes it
1.90 m wide and 1.39 m high, as the car is (73.1 in, 54.8 in). It is turned half round so that its front is towards -z (the catalogue's
heading 0, see DecorSystem), and moved so that its box is centred on x = z = 0 with the wheels on y = 0.

What the file draws and does not say is said: its windows ("windows") are clear glass (KHR_materials_transmission, which the renderer draws as
GlassMaterial), not a black film a quarter opaque. Its two doors, drawn in one piece with the body, are cut out along the shut lines of its panels
(see DOORS) and hung on their hinges, so that they open (see ModelCabin.doors). No vertex is moved.

Run from the repository root (needs the standard library):
    python3 scripts/extract-pontiac-gto.py ~/Downloads/1965_pontiac_gto public/models/ddiaz-pontiac-gto-1965/car.glb
"""
import importlib.util
import json
import pathlib
import struct
import sys

LENGTH_M = 5.243
GLASS = "windows"

# What of the car is a door, in the file's own units, for the left one (its x is positive, its front towards +z); the right one is its mirror
# image. Per material, boxes (low corner, high corner): the panels between the two shut lines (z = -0.50 and 0.79), from the sill to the belt
# line; a hardtop's window has no frame, and goes with its door.
DOORS = {
    "CarPaint": [((0.55, 0.115, -0.497), (1.2, 0.745, 0.787))],
    "Internal": [((0.62, 0.115, -0.497), (1.2, 0.745, 0.787))],
    "chrome": [((0.62, 0.115, -0.497), (1.2, 0.775, 0.787)), ((0.8, 0.775, 0.1), (1.2, 1.0, 0.45))],
    "chassis": [((0.62, 0.115, -0.497), (1.2, 0.745, 0.787))],
    "Badges": [((0.8, 0.115, -0.497), (1.2, 0.745, 0.787))],
    "mirror": [((0.7, 0.5, 0.1), (1.2, 1.2, 0.45))],
    "windows": [((0.6, 0.6, -0.46), (1.2, 1.2, 0.75))],
}
HINGE = (0.86, 0.4, 0.76)
DOOR_NAMES = {1: "Door_left", -1: "Door_right"}

# The helpers that read, place and write a glTF are the van's (see extract-peugeot-expert.py).
_spec = importlib.util.spec_from_file_location("van", pathlib.Path(__file__).with_name("extract-peugeot-expert.py"))
van = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(van)
_spec = importlib.util.spec_from_file_location("tractor", pathlib.Path(__file__).with_name("extract-ferguson-te20.py"))
tractor = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(tractor)


def glaze(gltf):
    for material in gltf["materials"]:
        if material["name"] == GLASS:
            extensions = material.setdefault("extensions", {})
            extensions["KHR_materials_transmission"] = {"transmissionFactor": 1.0}
            extensions["KHR_materials_ior"] = {"ior": 1.5}
            material.setdefault("pbrMetallicRoughness", {})["baseColorFactor"] = [1.0, 1.0, 1.0, 1.0]
            material.pop("alphaMode", None)
    gltf["extensionsUsed"] = sorted(set(gltf.get("extensionsUsed", [])) | {"KHR_materials_transmission", "KHR_materials_ior"})


def halves(polygon, axis, limit, keep_above):
    """A polygon cut by a plane across `axis`: the part on the side kept and the other, each a list of corners (every attribute blended)."""
    kept, left = [], []
    for k, a in enumerate(polygon):
        b = polygon[(k + 1) % len(polygon)]
        da, db = [(p[axis] - limit) * (1 if keep_above else -1) for p in (a, b)]
        (kept if da >= 0 else left).append(a)
        if da * db < 0:
            f = da / (da - db)
            middle = tuple(x + (y - x) * f for x, y in zip(a, b))
            kept.append(middle)
            left.append(middle)
    return kept, left


def cut_doors(gltf, binary):
    """Takes the two doors out of the body's meshes, into a node each whose origin is on its hinge. Returns the nodes."""
    doors = {side: [] for side in DOOR_NAMES}
    for node_index in [index for index, node in enumerate(gltf["nodes"]) if "mesh" in node]:
        world = van.world_of(gltf, node_index)
        for primitive in gltf["meshes"][gltf["nodes"][node_index]["mesh"]]["primitives"]:
            boxes = DOORS.get(gltf["materials"][primitive["material"]]["name"])
            if not boxes:
                continue
            names = ["POSITION"] + [name for name in primitive["attributes"] if name not in ("POSITION", "TANGENT")]
            columns = [van.read(gltf, binary, primitive["attributes"][name]) for name in names]
            widths = [len(column[0]) for column in columns]
            corners = [tuple(x for column in columns for x in column[k]) for k in range(len(columns[0]))]
            indices = [i[0] for i in van.read(gltf, binary, primitive["indices"])]
            body, cut = [], {side: [] for side in DOOR_NAMES}
            for k in range(0, len(indices), 3):
                rest = [[corners[i] for i in indices[k:k + 3]]]
                for side in DOOR_NAMES:
                    for low, high in boxes:
                        x = sorted((side * low[0], side * high[0]))
                        planes = [(0, x[0], True), (0, x[1], False)] + [plane for axis in (1, 2) for plane in ((axis, low[axis], True), (axis, high[axis], False))]
                        outside = []
                        for polygon in rest:
                            beyond = []
                            for plane in planes:
                                polygon, away = halves(polygon, *plane)
                                if len(away) > 2:
                                    beyond.append(away)
                                if len(polygon) < 3:
                                    break
                            if len(polygon) > 2:
                                cut[side].append(polygon)
                                outside += beyond
                            else:
                                outside.append(polygon if not beyond else None)
                                outside[-1:] = beyond
                        rest = outside
                body += rest

            def packed(polygons, origin):
                rows = [corner for polygon in polygons for k in range(1, len(polygon) - 1) for corner in (polygon[0], polygon[k], polygon[k + 1])]
                seen, order = {}, []
                for row in rows:
                    order.append(seen.setdefault(row, len(seen)))
                attributes, at = {}, 0
                for name, width in zip(names, widths):
                    values = [row[at:at + width] for row in seen]
                    if name == "POSITION":
                        values = [tuple(value[i] - origin[i] for i in range(3)) for value in values]
                    if name == "NORMAL":
                        values = [tuple(van.unit(value)) for value in values]
                    accessor = {"componentType": 5126, "count": len(values), "type": f"VEC{width}"}
                    if name == "POSITION":
                        accessor["min"], accessor["max"] = [[pick(value[i] for value in values) for i in range(3)] for pick in (min, max)]
                    attributes[name] = van.append(gltf, binary, b"".join(struct.pack(f"<{width}f", *value) for value in values), accessor)
                    at += width
                return {"attributes": attributes, "material": primitive["material"],
                        "indices": van.append(gltf, binary, struct.pack(f"<{len(order)}I", *order), {"componentType": 5125, "count": len(order), "type": "SCALAR"})}

            if not any(cut.values()):
                continue
            for side, polygons in cut.items():
                if polygons:
                    doors[side].append((world, packed(polygons, (side * HINGE[0], HINGE[1], HINGE[2]))))
            primitive.update(packed(body, (0, 0, 0)))
    nodes = []
    for side, parts in doors.items():
        # Every mesh of the file stands in one frame: the doors hang in it.
        world = parts[0][0]
        assert all(world == other for other, _ in parts)
        gltf["meshes"].append({"name": DOOR_NAMES[side], "primitives": [primitive for _, primitive in parts]})
        s = world[0][0]
        place = van.apply(world, (side * HINGE[0], HINGE[1], HINGE[2]))
        gltf["nodes"].append({"name": DOOR_NAMES[side], "mesh": len(gltf["meshes"]) - 1, "translation": place, "scale": [s, s, s]})
        nodes.append(len(gltf["nodes"]) - 1)
    return nodes


def main(source, output):
    source, output = pathlib.Path(source), pathlib.Path(output)
    gltf = json.loads((source / "scene.gltf").read_text())
    binary = bytearray((source / gltf["buffers"][0]["uri"]).read_bytes())
    while len(binary) % 4:
        binary.append(0)
    low, high = van.bounds(gltf)
    s = LENGTH_M / (high[2] - low[2])
    # Scaled, turned half round about y (x and z change sign) and moved: one node above the scene's roots.
    placed = [[-s, 0, 0, s * (low[0] + high[0]) / 2], [0, s, 0, -s * low[1]], [0, 0, -s, s * (low[2] + high[2]) / 2], [0, 0, 0, 1]]
    glaze(gltf)
    doors = cut_doors(gltf, binary)
    binary = tractor.compact(gltf, bytes(binary))
    for index, image in enumerate(gltf["images"]):
        data = (source / image["uri"]).read_bytes()
        gltf["bufferViews"].append({"buffer": 0, "byteOffset": len(binary), "byteLength": len(data)})
        binary += data
        while len(binary) % 4:
            binary.append(0)
        gltf["images"][index] = {"bufferView": len(gltf["bufferViews"]) - 1, "mimeType": "image/png" if image["uri"].endswith(".png") else "image/jpeg"}
    root = {"name": "car", "matrix": [placed[r][c] for c in range(4) for r in range(4)],
            "children": gltf["scenes"][gltf.get("scene", 0)]["nodes"] + doors}
    gltf["nodes"].append(root)
    gltf["scenes"] = [{"nodes": [len(gltf["nodes"]) - 1]}]
    gltf["scene"] = 0
    gltf["buffers"] = [{"byteLength": len(binary)}]
    gltf["asset"]["extras"] = {"author": "Ddiaz Design (https://sketchfab.com/ddiaz-design)", "license": "CC-BY-NC-SA-4.0",
                               "source": "https://sketchfab.com/3d-models/1965-pontiac-gto-b70ebfcb415146c7b8442ea2877af7ad",
                               "title": "1965 Pontiac GTO", "changes": "scaled to the real size, turned, windows glazed, doors cut out"}
    text = json.dumps(gltf, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    output.parent.mkdir(parents=True, exist_ok=True)
    with output.open("wb") as out:
        out.write(struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(text) + 8 + len(binary)))
        out.write(struct.pack("<II", len(text), 0x4E4F534A) + text)
        out.write(struct.pack("<II", len(binary), 0x004E4942) + bytes(binary))
    size = [(high[k] - low[k]) * s for k in range(3)]
    print(f"{output}: {output.stat().st_size / 1e6:.1f} MB, {size[0]:.3f} wide, {size[1]:.3f} high, {size[2]:.3f} long")


if __name__ == "__main__":
    main(*sys.argv[1:3])
