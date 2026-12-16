#!/usr/bin/env python3
"""Packs "Old tractor - Ferguson TE20" (Fredrik Johansen, Sketchfab, CC BY 4.0) into one GLB, in metres.

The "petit gris": the Ferguson TE20 (1946-1956) and its French-built successor were the tractor of French farms in the fifties and
sixties, which is what it stands for at Valensole in 1965. Nobody says which make Maurice Masse's was: the model is a plausible one, not a
fact of the case.

The file is in units of about 7.9 cm: it is scaled by SCALE so that its wheelbase (22.50 units between the hubs) is the TE20's 1.77 m
(69.7 in, tractor-specs.net, manytractors.com). That makes its front tyres 0.67 m across, as a 4.00-19 is, and its rear ones 1.13 m. It is
turned a quarter round so that its front (towards -x in the file, where the grille and the headlights are) is towards -z (the catalogue's
heading 0, see DecorSystem), and moved so that its box is centred on x = z = 0 with the wheels on y = 0.

What is dropped, none of which is seen at a few metres: the tangents (the renderer perturbs the normal without them), the headlights'
emissive texture (black), and texture detail (4096 and 2048 pixels down to TEXTURE_SIZE, in JPEG but for the dashboard's, whose alpha is
used). Indices are 16-bit where they fit. Then the triangles are thinned by GlbSimplifier.ts (206 000 to about 91 000), within
SIMPLIFY_ERROR of each part's size: the vertices that remain are the file's own.

Run from the repository root (needs the standard library, ImageMagick's `magick` and the repository's node_modules):
    python3 scripts/extract-ferguson-te20.py ~/Downloads/old_tractor_-_ferguson_te20 public/models/kird3rf-ferguson-te20/tractor.glb
"""
import importlib.util
import json
import pathlib
import struct
import subprocess
import sys
import tempfile

WHEELBASE_M = 1.77
WHEELBASE_UNITS = 22.50
SCALE = WHEELBASE_M / WHEELBASE_UNITS
SIMPLIFY_RATIO = 0.3
SIMPLIFY_ERROR = 0.01
TEXTURE_SIZE = {"Engine1": 1024, "Frame1": 1024, "Wheels1": 1024, "Front1": 512, "Dash1": 512, "Glass4": 128}

# The helpers that read and place a glTF are the van's (see extract-peugeot-expert.py).
_spec = importlib.util.spec_from_file_location("van", pathlib.Path(__file__).with_name("extract-peugeot-expert.py"))
van = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(van)

SIZES = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}
BYTES = {5121: 1, 5123: 2, 5125: 4, 5126: 4}


def compact(gltf, source_binary):
    """A new buffer holding only what the primitives still use, tightly packed."""
    binary = bytearray()
    views, accessors, remap = [], [], {}

    def take(index, as_index=False):
        if index in remap:
            return remap[index]
        accessor = dict(gltf["accessors"][index])
        view = gltf["bufferViews"][accessor["bufferView"]]
        width = SIZES[accessor["type"]] * BYTES[accessor["componentType"]]
        stride = view.get("byteStride", width)
        start = view.get("byteOffset", 0) + accessor.get("byteOffset", 0)
        rows = [source_binary[start + k * stride:start + k * stride + width] for k in range(accessor["count"])]
        data = b"".join(rows)
        if as_index and accessor["componentType"] == 5125:
            values = struct.unpack(f"<{accessor['count']}I", data)
            if max(values) < 65536:
                data = struct.pack(f"<{len(values)}H", *values)
                accessor["componentType"] = 5123
        while len(binary) % 4:
            binary.append(0)
        views.append({"buffer": 0, "byteOffset": len(binary), "byteLength": len(data)})
        if as_index:
            views[-1]["target"] = 34963
        binary.extend(data)
        accessor["bufferView"] = len(views) - 1
        accessor.pop("byteOffset", None)
        accessors.append(accessor)
        remap[index] = len(accessors) - 1
        return remap[index]

    for mesh in gltf["meshes"]:
        for primitive in mesh["primitives"]:
            primitive["attributes"] = {name: take(index) for name, index in primitive["attributes"].items() if name != "TANGENT"}
            primitive["indices"] = take(primitive["indices"], as_index=True)
    gltf["accessors"], gltf["bufferViews"] = accessors, views
    return binary


def shrink(path, size, keep_alpha):
    """The texture at `size` pixels, as JPEG unless its alpha is kept."""
    suffix, mime = (".png", "image/png") if keep_alpha else (".jpg", "image/jpeg")
    with tempfile.TemporaryDirectory() as folder:
        out = pathlib.Path(folder) / ("t" + suffix)
        quality = [] if keep_alpha else ["-quality", "88"]
        subprocess.run(["magick", str(path), "-resize", f"{size}x{size}", *quality, "-strip", str(out)], check=True)
        return out.read_bytes(), mime


def main(source, output):
    source, output = pathlib.Path(source), pathlib.Path(output)
    gltf = json.loads((source / "scene.gltf").read_text())
    source_binary = (source / gltf["buffers"][0]["uri"]).read_bytes()
    low, high = van.bounds(gltf)
    s = SCALE
    # Scaled, turned a quarter round about y (x' = -z, z' = x, so the front, at -x in the file, is at -z) and moved: one node above the roots.
    placed = [[0, 0, -s, s * (low[2] + high[2]) / 2], [0, s, 0, -s * low[1]], [s, 0, 0, -s * (low[0] + high[0]) / 2], [0, 0, 0, 1]]
    binary = compact(gltf, source_binary)

    for material in gltf["materials"]:
        if material["name"] == "Glass4":
            material.pop("emissiveTexture", None)
            material.pop("emissiveFactor", None)
    used = {}
    for material in gltf["materials"]:
        refs = [material.get("normalTexture"), material.get("occlusionTexture"), material.get("emissiveTexture"),
                material.get("pbrMetallicRoughness", {}).get("baseColorTexture"),
                material.get("pbrMetallicRoughness", {}).get("metallicRoughnessTexture")]
        for ref in refs:
            if ref:
                image = gltf["textures"][ref["index"]]["source"]
                used.setdefault(image, material["name"])
    images = []
    for index, image in enumerate(gltf["images"]):
        if index not in used:
            images.append(None)
            continue
        owner = used[index]
        keep_alpha = owner == "Dash1" and "baseColor" in image["uri"]
        data, mime = shrink(source / image["uri"], TEXTURE_SIZE[owner], keep_alpha)
        while len(binary) % 4:
            binary.append(0)
        gltf["bufferViews"].append({"buffer": 0, "byteOffset": len(binary), "byteLength": len(data)})
        binary.extend(data)
        images.append({"bufferView": len(gltf["bufferViews"]) - 1, "mimeType": mime})
    # Drop the images no texture uses, renumbering the textures' sources.
    kept = [i for i, image in enumerate(images) if image is not None]
    gltf["images"] = [images[i] for i in kept]
    renumber = {old: new for new, old in enumerate(kept)}
    gltf["textures"] = [dict(texture, source=renumber.get(texture["source"], 0)) for texture in gltf["textures"]]
    while len(binary) % 4:
        binary.append(0)

    root = {"name": "tractor", "matrix": [placed[r][c] for c in range(4) for r in range(4)],
            "children": gltf["scenes"][gltf.get("scene", 0)]["nodes"]}
    gltf["nodes"].append(root)
    gltf["scenes"] = [{"nodes": [len(gltf["nodes"]) - 1]}]
    gltf["scene"] = 0
    gltf["buffers"] = [{"byteLength": len(binary)}]
    gltf["asset"]["extras"] = {"author": "Fredrik Johansen (https://sketchfab.com/kird3rf)", "license": "CC-BY-4.0",
                               "source": "https://sketchfab.com/3d-models/old-tractor-ferguson-te20-604cb70b362846ba8a3e835bff65ae7b",
                               "title": "Old tractor - Ferguson TE20",
                               "changes": "scaled to the real wheelbase, turned, tangents and the black emissive texture dropped, textures reduced, triangles thinned"}
    text = json.dumps(gltf, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    output.parent.mkdir(parents=True, exist_ok=True)
    with output.open("wb") as out:
        out.write(struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(text) + 8 + len(binary)))
        out.write(struct.pack("<II", len(text), 0x4E4F534A) + text)
        out.write(struct.pack("<II", len(binary), 0x004E4942) + bytes(binary))
    subprocess.run(["node", "--import", "tsx", str(pathlib.Path(__file__).with_name("GlbSimplifier.ts")), str(output), str(output),
                    str(SIMPLIFY_RATIO), str(SIMPLIFY_ERROR)], check=True)
    size = [(high[k] - low[k]) * s for k in range(3)]
    print(f"{output}: {output.stat().st_size / 1e6:.1f} MB, {size[2]:.3f} wide, {size[1]:.3f} high, {size[0]:.3f} long")


if __name__ == "__main__":
    main(*sys.argv[1:3])
