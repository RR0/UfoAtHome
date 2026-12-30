#!/usr/bin/env python3
"""Packs "1981 Buick Regal Limited | Two-Tone Coupe" (hasslehaas, Sketchfab, CC BY 4.0) into one GLB, in metres.

The closest published model to Betty Cash's 1980 Oldsmobile Cutlass Supreme (Huffman, Texas, 1980): the same body platform of General Motors,
two doors, the same half vinyl roof, the same tan inside.

The file is in metres. It is turned half round so that its front is towards -z (the catalogue's heading 0, see DecorSystem) and moved so that its
box is centred on z = 0. No vertex is moved.

What changes: its windows ("car_glass") are clear glass (KHR_materials_transmission, which the renderer draws as GlassMaterial); the portable CD
player of its front seat, which no car had in 1980, is dropped; its number plate (Illinois) is blank; its two paints keep their names,
"Espresso" and "Champagne", which the catalogue's `paintColor` sets together.

Run from the repository root (needs the standard library and ImageMagick's `magick`):
    python3 scripts/extract-buick-regal.py ~/Downloads/1981_buick_regal_limited__two-tone_coupe public/models/hasslehaas-buick-regal-1981/car.glb
"""
import importlib.util
import json
import pathlib
import struct
import sys

# The helpers are the van's and the tractor's (see extract-peugeot-expert.py, extract-ferguson-te20.py).
_spec = importlib.util.spec_from_file_location("tractor", pathlib.Path(__file__).with_name("extract-ferguson-te20.py"))
tractor = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(tractor)
van = tractor.van

GLASS = "car_glass"
PLATE = "Illinois"
DROPPED = "CD_player_2"
TEXTURE_SIZE = 512


def without(gltf, name):
    """The scene without the node `name` and what it holds: their meshes go, so that nothing of them is packed."""
    gone = [index for index, node in enumerate(gltf["nodes"]) if node.get("name") == name]
    for node in gltf["nodes"]:
        node["children"] = [child for child in node.get("children", []) if child not in gone]
    for index in gone:
        for child in gltf["nodes"][index]["children"]:
            gone.append(child)
    for index in gone:
        gltf["nodes"][index] = {"name": "none"}
    used = sorted({node["mesh"] for node in gltf["nodes"] if "mesh" in node})
    for node in gltf["nodes"]:
        if "mesh" in node:
            node["mesh"] = used.index(node["mesh"])
        if not node.get("children"):
            node.pop("children", None)
    gltf["meshes"] = [gltf["meshes"][index] for index in used]


def pack(gltf, binary, output):
    text = json.dumps(gltf, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    output.parent.mkdir(parents=True, exist_ok=True)
    with output.open("wb") as out:
        out.write(struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(text) + 8 + len(binary)))
        out.write(struct.pack("<II", len(text), 0x4E4F534A) + text)
        out.write(struct.pack("<II", len(binary), 0x004E4942) + bytes(binary))


def embed(gltf, binary, source, size, alpha):
    """Its textures, at most `size` pixels, in the buffer; those `alpha` names keep theirs."""
    for index, image in enumerate(gltf["images"]):
        data, mime = tractor.shrink(source / image["uri"], size, any(name in image["uri"] for name in alpha))
        while len(binary) % 4:
            binary.append(0)
        gltf["bufferViews"].append({"buffer": 0, "byteOffset": len(binary), "byteLength": len(data)})
        binary.extend(data)
        gltf["images"][index] = {"bufferView": len(gltf["bufferViews"]) - 1, "mimeType": mime}
    while len(binary) % 4:
        binary.append(0)


def main(source, output):
    source, output = pathlib.Path(source), pathlib.Path(output)
    gltf = json.loads((source / "scene.gltf").read_text())
    without(gltf, DROPPED)
    low, high = van.bounds(gltf)
    placed = [[-1, 0, 0, (low[0] + high[0]) / 2], [0, 1, 0, -low[1]], [0, 0, -1, (low[2] + high[2]) / 2], [0, 0, 0, 1]]
    binary = tractor.compact(gltf, (source / gltf["buffers"][0]["uri"]).read_bytes())
    for material in gltf["materials"]:
        surface = material["pbrMetallicRoughness"]
        if material["name"] == GLASS:
            material["extensions"] = {"KHR_materials_transmission": {"transmissionFactor": 1.0}, "KHR_materials_ior": {"ior": 1.5}}
            surface["baseColorFactor"] = [1.0, 1.0, 1.0, 1.0]
            material.pop("alphaMode", None)
        if material["name"] == PLATE:
            surface.pop("baseColorTexture")
            surface["baseColorFactor"] = [0.6, 0.6, 0.57, 1.0]
    gltf["extensionsUsed"] = ["KHR_materials_clearcoat", "KHR_materials_transmission", "KHR_materials_ior"]
    # The plate's picture goes with it.
    gone = next(index for index, image in enumerate(gltf["images"]) if PLATE in image["uri"])
    kept = [index for index in range(len(gltf["images"])) if index != gone]
    gltf["images"] = [gltf["images"][index] for index in kept]
    gltf["textures"] = [dict(texture, source=kept.index(texture["source"]) if texture["source"] in kept else 0) for texture in gltf["textures"]]
    embed(gltf, binary, source, TEXTURE_SIZE, ["Script"])
    gltf["nodes"].append({"name": "car", "matrix": [placed[r][c] for c in range(4) for r in range(4)], "children": gltf["scenes"][gltf.get("scene", 0)]["nodes"]})
    gltf["scenes"], gltf["scene"] = [{"nodes": [len(gltf["nodes"]) - 1]}], 0
    gltf["buffers"] = [{"byteLength": len(binary)}]
    gltf["asset"]["extras"] = {"author": "hasslehaas (https://sketchfab.com/hasslehaas)", "license": "CC-BY-4.0",
                               "source": "https://sketchfab.com/3d-models/1981-buick-regal-limited-two-tone-coupe-f0967bde991c417682d10d8a45837caa",
                               "title": "1981 Buick Regal Limited | Two-Tone Coupe", "changes": "turned, windows glazed, CD player removed, number plate blanked, textures reduced"}
    pack(gltf, binary, output)
    print(f"{output}: {output.stat().st_size / 1e6:.2f} MB, " + " × ".join(f"{high[k] - low[k]:.3f}" for k in range(3)) + " m (x, y, z)")


if __name__ == "__main__":
    main(*sys.argv[1:3])
