#!/usr/bin/env python3
"""Packs "A320 interior" (mamont nikita, Sketchfab, CC BY 4.0) into one GLB, in metres.

What a recording made from a passenger's window seat needs is the cabin around the eye: the seats, the sidewall and its windows, the
overhead bins and the ceiling, and the wing outside. This model has them.

It was drawn in inches (a SketchUp file): its windows are 20.7 in apart where an A320's frames are 21 in (533 mm), its span is 34.6 m where
an A320's is 34.1 m. It is scaled by SCALE (an inch), not fitted to a length: its fuselage, 42.9 m long, has an A321's length more than an
A320's (37.6 m), and its economy seats are 1.05 m apart, a generous pitch. That is the model's, and it is said rather than squashed.
It is turned a quarter round so that its front is towards -z (the catalogue's heading 0, see DecorSystem), and moved so that its box is
centred on x = z = 0 with its lowest point on y = 0.

What the file draws and does not say is said: its windows (GLASS) are clear glass (KHR_materials_transmission, which the renderer draws as
GlassMaterial), not a grey film half opaque. What a renderer does not draw is left out: the edges SketchUp exported as lines, and the
second set of texture coordinates no material reads. No vertex is moved.

Run from the repository root (needs the standard library):
    python3 scripts/extract-a320-interior.py ~/Downloads/a320_interior public/models/mamontnikita-a320-interior/cabin.glb
"""
import importlib.util
import json
import pathlib
import struct
import sys

SCALE = 0.0254
GLASS = "Translucent_Glass_Gray"
LINES = 1

# The helpers that read, place and write a glTF are the van's (see extract-peugeot-expert.py).
_spec = importlib.util.spec_from_file_location("van", pathlib.Path(__file__).with_name("extract-peugeot-expert.py"))
van = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(van)


def glaze(gltf):
    for material in gltf["materials"]:
        if material["name"] == GLASS:
            extensions = material.setdefault("extensions", {})
            extensions["KHR_materials_transmission"] = {"transmissionFactor": 1.0}
            extensions["KHR_materials_ior"] = {"ior": 1.5}
            material.setdefault("pbrMetallicRoughness", {})["baseColorFactor"] = [1.0, 1.0, 1.0, 1.0]
            material.pop("alphaMode", None)
    gltf["extensionsUsed"] = sorted(set(gltf.get("extensionsUsed", [])) | {"KHR_materials_transmission", "KHR_materials_ior"})


def textured(gltf, primitive):
    material = gltf["materials"][primitive["material"]] if "material" in primitive else {}
    return "baseColorTexture" in material.get("pbrMetallicRoughness", {})


def prune(gltf):
    """Drops the lines, and the texture coordinates nothing reads."""
    for mesh in gltf["meshes"]:
        mesh["primitives"] = [primitive for primitive in mesh["primitives"] if primitive.get("mode", 4) != LINES]
        for primitive in mesh["primitives"]:
            primitive["attributes"].pop("TEXCOORD_1", None)
            if not textured(gltf, primitive):
                primitive["attributes"].pop("TEXCOORD_0", None)
    kept = [index for index, mesh in enumerate(gltf["meshes"]) if mesh["primitives"]]
    renumbered = {old: new for new, old in enumerate(kept)}
    gltf["meshes"] = [gltf["meshes"][index] for index in kept]
    for node in gltf["nodes"]:
        if "mesh" in node:
            if node["mesh"] in renumbered:
                node["mesh"] = renumbered[node["mesh"]]
            else:
                del node["mesh"]


def repack(gltf, binary):
    """A buffer holding only what the kept primitives read, one tight view per accessor."""
    used = sorted({index for mesh in gltf["meshes"] for primitive in mesh["primitives"]
                   for index in [*primitive["attributes"].values(), *([primitive["indices"]] if "indices" in primitive else [])]})
    out, views, accessors, renumbered = bytearray(), [], [], {}
    for index in used:
        accessor = gltf["accessors"][index]
        view = gltf["bufferViews"][accessor["bufferView"]]
        width = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[accessor["type"]] * {5126: 4, 5125: 4, 5123: 2, 5121: 1}[accessor["componentType"]]
        stride = view.get("byteStride", width)
        start = view.get("byteOffset", 0) + accessor.get("byteOffset", 0)
        if stride == width:
            data = binary[start:start + width * accessor["count"]]
        else:
            data = b"".join(binary[start + i * stride:start + i * stride + width] for i in range(accessor["count"]))
        target = {"target": view["target"]} if "target" in view else {}
        views.append({"buffer": 0, "byteOffset": len(out), "byteLength": len(data), **target})
        out += data
        while len(out) % 4:
            out.append(0)
        accessors.append({key: value for key, value in accessor.items() if key not in ("bufferView", "byteOffset")} | {"bufferView": len(views) - 1})
        renumbered[index] = len(accessors) - 1
    for mesh in gltf["meshes"]:
        for primitive in mesh["primitives"]:
            primitive["attributes"] = {key: renumbered[value] for key, value in primitive["attributes"].items()}
            if "indices" in primitive:
                primitive["indices"] = renumbered[primitive["indices"]]
    gltf["bufferViews"], gltf["accessors"] = views, accessors
    return out


def main(source, output):
    source, output = pathlib.Path(source), pathlib.Path(output)
    gltf = json.loads((source / "scene.gltf").read_text())
    binary = (source / gltf["buffers"][0]["uri"]).read_bytes()
    prune(gltf)
    binary = repack(gltf, binary)
    low, high = van.bounds(gltf)
    s = SCALE
    # The scene's x is along the fuselage, its nose towards -x; its -z is the aircraft's right. Turned a quarter round about y so that the nose
    # is towards -z and the right towards +x, scaled and moved: one node above the scene's roots.
    placed = [[0, 0, -s, s * (low[2] + high[2]) / 2], [0, s, 0, -s * low[1]], [s, 0, 0, -s * (low[0] + high[0]) / 2], [0, 0, 0, 1]]
    glaze(gltf)
    for index, image in enumerate(gltf["images"]):
        data = (source / image["uri"]).read_bytes()
        gltf["bufferViews"].append({"buffer": 0, "byteOffset": len(binary), "byteLength": len(data)})
        binary += data
        while len(binary) % 4:
            binary.append(0)
        gltf["images"][index] = {"bufferView": len(gltf["bufferViews"]) - 1, "mimeType": "image/png" if image["uri"].endswith(".png") else "image/jpeg"}
    root = {"name": "a320-interior", "matrix": [placed[r][c] for c in range(4) for r in range(4)],
            "children": gltf["scenes"][gltf.get("scene", 0)]["nodes"]}
    gltf["nodes"].append(root)
    gltf["scenes"] = [{"nodes": [len(gltf["nodes"]) - 1]}]
    gltf["scene"] = 0
    gltf["buffers"] = [{"byteLength": len(binary)}]
    gltf["asset"]["extras"] = {"author": "mamont nikita (https://sketchfab.com/mamontnikita62)", "license": "CC-BY-4.0",
                               "source": "https://sketchfab.com/3d-models/a320-interior-86ce43c9256148b4a4c86040c92dd4d6",
                               "title": "A320 interior", "changes": "scaled from inches to metres, turned, windows glazed, edge lines left out"}
    text = json.dumps(gltf, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    output.parent.mkdir(parents=True, exist_ok=True)
    with output.open("wb") as out:
        out.write(struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(text) + 8 + len(binary)))
        out.write(struct.pack("<II", len(text), 0x4E4F534A) + text)
        out.write(struct.pack("<II", len(binary), 0x004E4942) + bytes(binary))
    size = [(high[k] - low[k]) * s for k in range(3)]
    print(f"{output}: {output.stat().st_size / 1e6:.1f} MB, {size[2]:.3f} wide, {size[1]:.3f} high, {size[0]:.3f} long")


if __name__ == "__main__":
    main(*sys.argv[1:3])
