#!/usr/bin/env python3
"""Packs "House Farm Wooden - 28MB" (Mehdi Shahsavan, Sketchfab, CC BY 4.0) into one GLB.

A one-storey wooden farmhouse with a gabled roof and a porch, 5.9 m wide, 10.7 m long and 5.0 m high: the kind of house a farm of the
American West had, as the Trents' at McMinnville was. Its file is in centimetres under a root scaled to metres: its size is the model's own,
and it is not scaled again.

It is moved so that its box is centred on x = z = 0 with its lowest point on y = 0. Its textures are put in the file as they are. No vertex
is moved.

Run from the repository root (needs the standard library):
    python3 -I scripts/extract-farmhouse-wooden.py ~/Downloads/house_farm_wooden_-_28mb public/models/mehdishahsavan-house-farm-wooden/house.glb
"""
import importlib.util
import json
import pathlib
import struct
import sys

# The helpers that read, place and write a glTF are the van's (see extract-peugeot-expert.py).
_spec = importlib.util.spec_from_file_location("van", pathlib.Path(__file__).with_name("extract-peugeot-expert.py"))
van = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(van)


def main(source, output):
    source, output = pathlib.Path(source), pathlib.Path(output)
    gltf = json.loads((source / "scene.gltf").read_text())
    binary = bytearray((source / gltf["buffers"][0]["uri"]).read_bytes())
    while len(binary) % 4:
        binary.append(0)
    low, high = van.bounds(gltf)
    placed = [[1, 0, 0, -(low[0] + high[0]) / 2], [0, 1, 0, -low[1]], [0, 0, 1, -(low[2] + high[2]) / 2], [0, 0, 0, 1]]
    for index, image in enumerate(gltf["images"]):
        data = (source / image["uri"]).read_bytes()
        gltf["bufferViews"].append({"buffer": 0, "byteOffset": len(binary), "byteLength": len(data)})
        binary += data
        while len(binary) % 4:
            binary.append(0)
        gltf["images"][index] = {"bufferView": len(gltf["bufferViews"]) - 1, "mimeType": "image/png" if image["uri"].endswith(".png") else "image/jpeg"}
    root = {"name": "house", "matrix": [placed[r][c] for c in range(4) for r in range(4)],
            "children": gltf["scenes"][gltf.get("scene", 0)]["nodes"]}
    gltf["nodes"].append(root)
    gltf["scenes"] = [{"nodes": [len(gltf["nodes"]) - 1]}]
    gltf["scene"] = 0
    gltf["buffers"] = [{"byteLength": len(binary)}]
    gltf["asset"]["extras"] = {"author": "Mehdi Shahsavan (https://sketchfab.com/ahmagh2e)", "license": "CC-BY-4.0",
                               "source": "https://sketchfab.com/3d-models/house-farm-wooden-28mb-c80626c8f11641efaf117249b92d64cf",
                               "title": "House Farm Wooden - 28MB", "changes": "centred, set on the ground, textures embedded"}
    text = json.dumps(gltf, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    output.parent.mkdir(parents=True, exist_ok=True)
    with output.open("wb") as out:
        out.write(struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(text) + 8 + len(binary)))
        out.write(struct.pack("<II", len(text), 0x4E4F534A) + text)
        out.write(struct.pack("<II", len(binary), 0x004E4942) + bytes(binary))
    size = [high[k] - low[k] for k in range(3)]
    print(f"{output}: {output.stat().st_size / 1e6:.1f} MB, {size[0]:.3f} wide, {size[1]:.3f} high, {size[2]:.3f} long")


if __name__ == "__main__":
    main(*sys.argv[1:3])
