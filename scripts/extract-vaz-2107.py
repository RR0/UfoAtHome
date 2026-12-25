#!/usr/bin/env python3
"""Packs "Old Car - VAZ 2107" (Arkady Gribachev, Sketchfab, CC BY 4.0) into one GLB, in metres.

The VAZ-2107 (Lada, "Zhiguli") was the most sold second-hand car of Russia in 2012 (234,957, Autostat) and the first by registrations in
the Urals district, which Chelyabinsk belongs to: it is a plausible car for a street there in February 2013, not one a video identifies.

The file is in centimetres, a little small: it is scaled by SCALE so that its wheelbase (241.2 between the hubs) is the car's 2.424 m. It is
turned half round so that its front is towards -z (the catalogue's heading 0, see DecorSystem), and moved so that its box is centred on
x = z = 0 with the wheels on y = 0.

What the file draws and does not say is said: its windows ("Windows") are clear glass (KHR_materials_transmission, which the renderer
draws as GlassMaterial), not a black film that hides the seats behind it. The tangents are dropped (the renderer perturbs the normal
without them) and the 2048-pixel textures reduced to TEXTURE_SIZE, in JPEG. No vertex is moved: it has 19,900 triangles.

Run from the repository root (needs the standard library and ImageMagick's `magick`):
    python3 scripts/extract-vaz-2107.py ~/Downloads/old_car_-_vaz_2107 public/models/prephonat-vaz-2107/car.glb
"""
import importlib.util
import json
import pathlib
import struct
import sys

WHEELBASE_M = 2.424
WHEELBASE_UNITS = 241.2
SCALE = WHEELBASE_M / WHEELBASE_UNITS
GLASS = "Windows"
TEXTURE_SIZE = {"CarBody": 1024, "Details": 1024, "Details_Transparent": 1024, "Bottom": 1024, "Interior": 512}

# The helpers that read, pack and shrink a glTF are the tractor's, and through it the van's.
_spec = importlib.util.spec_from_file_location("tractor", pathlib.Path(__file__).with_name("extract-ferguson-te20.py"))
tractor = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(tractor)


def texture_refs(material):
    pbr = material.get("pbrMetallicRoughness", {})
    refs = [material.get("normalTexture"), material.get("occlusionTexture"), pbr.get("baseColorTexture"), pbr.get("metallicRoughnessTexture")]
    return [ref for ref in refs if ref]


def glaze(gltf):
    for index, material in enumerate(gltf["materials"]):
        if material["name"] == GLASS:
            gltf["materials"][index] = {
                "name": GLASS, "doubleSided": True,
                "pbrMetallicRoughness": {"baseColorFactor": [1.0, 1.0, 1.0, 1.0], "metallicFactor": 0.0, "roughnessFactor": 0.0},
                "extensions": {"KHR_materials_transmission": {"transmissionFactor": 1.0}, "KHR_materials_ior": {"ior": 1.5}}}
    gltf["extensionsUsed"] = sorted(set(gltf.get("extensionsUsed", [])) | {"KHR_materials_transmission", "KHR_materials_ior"})


def pack_textures(gltf, source, binary):
    """Embeds, reduced, the images the materials still use; a file named twice (the lamps' colour is the details') is embedded once."""
    embedded, textures, images = {}, [], []
    for material in gltf["materials"]:
        for ref in texture_refs(material):
            texture = gltf["textures"][ref["index"]]
            path = source / gltf["images"][texture["source"]]["uri"]
            key = path.read_bytes()
            if key not in embedded:
                data, mime = tractor.shrink(path, TEXTURE_SIZE[material["name"]], False)
                while len(binary) % 4:
                    binary.append(0)
                gltf["bufferViews"].append({"buffer": 0, "byteOffset": len(binary), "byteLength": len(data)})
                binary.extend(data)
                images.append({"bufferView": len(gltf["bufferViews"]) - 1, "mimeType": mime})
                textures.append({**texture, "source": len(images) - 1})
                embedded[key] = len(textures) - 1
            ref["index"] = embedded[key]
    gltf["images"], gltf["textures"] = images, textures
    while len(binary) % 4:
        binary.append(0)


def main(source, output):
    source, output = pathlib.Path(source), pathlib.Path(output)
    gltf = json.loads((source / "scene.gltf").read_text())
    low, high = tractor.van.bounds(gltf)
    s = SCALE
    # Scaled, turned half round about y (x and z change sign) and moved: one node above the scene's roots.
    placed = [[-s, 0, 0, s * (low[0] + high[0]) / 2], [0, s, 0, -s * low[1]], [0, 0, -s, s * (low[2] + high[2]) / 2], [0, 0, 0, 1]]
    binary = tractor.compact(gltf, (source / gltf["buffers"][0]["uri"]).read_bytes())
    glaze(gltf)
    pack_textures(gltf, source, binary)
    root = {"name": "car", "matrix": [placed[r][c] for c in range(4) for r in range(4)],
            "children": gltf["scenes"][gltf.get("scene", 0)]["nodes"]}
    gltf["nodes"].append(root)
    gltf["scenes"] = [{"nodes": [len(gltf["nodes"]) - 1]}]
    gltf["scene"] = 0
    gltf["buffers"] = [{"byteLength": len(binary)}]
    gltf["asset"]["extras"] = {"author": "Arkady Gribachev (https://sketchfab.com/prephonat)", "license": "CC-BY-4.0",
                               "source": "https://sketchfab.com/3d-models/old-car-vaz-2107-91270dab9d1a47c7ba7ffaaf8c8b0beb",
                               "title": "Old Car - VAZ 2107",
                               "changes": "scaled to the real wheelbase, turned, windows glazed, tangents dropped, textures reduced"}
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
