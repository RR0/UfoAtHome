#!/usr/bin/env python3
"""Packs "1965 Pontiac GTO" (Ddiaz Design, Sketchfab, CC BY-NC-SA 4.0) into one GLB, in metres.

A full-size American car of the sixties, inside and out: the seats, the dashboard, the headliner, the pillars and the glass around a driver's
eye. Deputy Marshal Lonnie Zamora drove a 1964 Pontiac at Socorro.

The file is in units of about a hundredth of a metre: it is scaled by SCALE so that its length is the GTO's 5.24 m (206.4 in), which makes it
1.90 m wide and 1.39 m high, as the car is (73.1 in, 54.8 in). It is turned half round so that its front is towards -z (the catalogue's
heading 0, see DecorSystem), and moved so that its box is centred on x = z = 0 with the wheels on y = 0.

What the file draws and does not say is said: its windows ("windows") are clear glass (KHR_materials_transmission, which the renderer draws as
GlassMaterial), not a black film a quarter opaque. No vertex is moved.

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
    for index, image in enumerate(gltf["images"]):
        data = (source / image["uri"]).read_bytes()
        gltf["bufferViews"].append({"buffer": 0, "byteOffset": len(binary), "byteLength": len(data)})
        binary += data
        while len(binary) % 4:
            binary.append(0)
        gltf["images"][index] = {"bufferView": len(gltf["bufferViews"]) - 1, "mimeType": "image/png" if image["uri"].endswith(".png") else "image/jpeg"}
    root = {"name": "car", "matrix": [placed[r][c] for c in range(4) for r in range(4)],
            "children": gltf["scenes"][gltf.get("scene", 0)]["nodes"]}
    gltf["nodes"].append(root)
    gltf["scenes"] = [{"nodes": [len(gltf["nodes"]) - 1]}]
    gltf["scene"] = 0
    gltf["buffers"] = [{"byteLength": len(binary)}]
    gltf["asset"]["extras"] = {"author": "Ddiaz Design (https://sketchfab.com/ddiaz-design)", "license": "CC-BY-NC-SA-4.0",
                               "source": "https://sketchfab.com/3d-models/1965-pontiac-gto-b70ebfcb415146c7b8442ea2877af7ad",
                               "title": "1965 Pontiac GTO", "changes": "scaled to the real size, turned, windows glazed"}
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
