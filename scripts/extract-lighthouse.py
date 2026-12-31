#!/usr/bin/env python3
"""Packs "Lighthouse" (dylanheyes, Sketchfab, CC BY 4.0) into one GLB, 30 m high, given the outline and the bands of the lighthouse of Orfordness.

The model is of no lighthouse in particular: a narrow shaft, red at its foot, under a wide gallery. That of Orfordness (Suffolk, 1792, taken down in
2020) was a white cone with two red bands, a narrow gallery and a white lantern. The outline (HEIGHTS, WIDTHS) and the bands (BANDS) are measured on
photographs taken from the shingle beside it (Wikimedia Commons, "Orford Ness Lighthouse, Suffolk" and "Orfordness lighthouse, Suffolk, England"), as
shares of its height: each vertex is moved to the height and the distance from the axis that they give. The error is of a few percent of its height.

Its door, too flat for the cone, and its pictures are dropped for a strip of paint read by height, its lens no longer gives light by itself (the lamp of the decor object does), and the
triangles are thinned by GlbSimplifier.ts: it is made to be seen from kilometres away.

Run from the repository root (needs the standard library and the repository's node_modules):
    python3 scripts/extract-lighthouse.py ~/Downloads/lighthouse public/models/dylanheyes-lighthouse/orfordness.glb
"""
import importlib.util
import json
import math
import pathlib
import struct
import subprocess
import sys
import zlib

HEIGHT_M = 30
# The model's height -> the real one's, shares of the whole: foot, under the gallery, its floor, its rail, under the roof, top.
HEIGHTS = [(0, 0), (0.67, 0.74), (0.73, 0.775), (0.78, 0.815), (0.93, 0.935), (1, 1)]
# How many times farther from the axis a vertex goes, by the model's height.
WIDTHS = [(0, 1.05), (0.05, 1.34), (0.3, 1.6), (0.435, 1.5), (0.6, 1.32), (0.665, 1.29), (0.68, 0.71), (0.78, 0.74), (0.8, 0.92), (1, 0.92)]
# The red bands, shares of the height.
BANDS = [(0.314, 0.481), (0.663, 0.77)]
WHITE, RED = (226, 224, 216), (158, 32, 34)
STRIP = 512
SIMPLIFY_RATIO, SIMPLIFY_ERROR = 0.05, 0.02
# Which meshes make which part.
PARTS = {
    "tower": ["Lighthouse_Red_0", "Lighthouse_White_0", "Lighthouse_Slate_0"],
    "openings": ["Lighthouse_OutsideWindows_0"],
    "lens": ["Lamp_Slate_0", "Lamp_LampGlass_0"],
    "glass": ["Lighthouse_Window_0"],
}

# The helpers that read and place a glTF are the van's (see extract-peugeot-expert.py).
_spec = importlib.util.spec_from_file_location("van", pathlib.Path(__file__).with_name("extract-peugeot-expert.py"))
van = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(van)


def between(table, x):
    """The value of a piecewise linear table at x."""
    for (x0, y0), (x1, y1) in zip(table, table[1:]):
        if x <= x1:
            return y0 + (y1 - y0) * max(0, x - x0) / (x1 - x0)
    return table[-1][1]


def strip():
    """The paint, one pixel wide, its top the top of the tower, as a PNG."""
    rows = b""
    for row in range(STRIP):
        height = 1 - (row + 0.5) / STRIP
        rows += b"\0" + bytes(RED if any(low <= height <= high for low, high in BANDS) else WHITE)

    def chunk(kind, data):
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", 1, STRIP, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(rows)) + chunk(b"IEND", b"")


def main(source, output):
    source, output = pathlib.Path(source), pathlib.Path(output)
    gltf = json.loads((source / "scene.gltf").read_text())
    source_binary = (source / gltf["buffers"][0]["uri"]).read_bytes()
    low, high = van.bounds(gltf)
    total = high[1] - low[1]
    placed = {}

    def walk(index, parent):
        node = gltf["nodes"][index]
        matrix = van.multiply(parent, van.matrix_of(node))
        if "mesh" in node:
            placed[node["name"]] = (matrix, gltf["meshes"][node["mesh"]]["primitives"][0])
        for child in node.get("children", []):
            walk(child, matrix)
    for root in gltf["scenes"][gltf.get("scene", 0)]["nodes"]:
        walk(root, [[float(i == j) for j in range(4)] for i in range(4)])

    binary, views, accessors, primitives = bytearray(), [], [], []

    def put(data, accessor=None):
        while len(binary) % 4:
            binary.append(0)
        views.append({"buffer": 0, "byteOffset": len(binary), "byteLength": len(data)})
        binary.extend(data)
        if accessor:
            accessors.append({"bufferView": len(views) - 1, **accessor})
            return len(accessors) - 1
        return len(views) - 1

    for material, names in enumerate(PARTS.values()):
        points, normals, uvs, indices = [], [], [], []
        for name in names:
            matrix, primitive = placed[name]
            normal_matrix = [[*row] for row in zip(*van.invert3(matrix))]
            first = len(points)
            for point in van.read(gltf, source_binary, primitive["attributes"]["POSITION"]):
                x, y, z = van.apply(matrix, point)
                share = (y - low[1]) / total
                scale, height = HEIGHT_M / total * between(WIDTHS, share), between(HEIGHTS, share)
                points.append((x * scale, height * HEIGHT_M, z * scale))
                uvs.append((0.5, 1 - height))
            for normal in van.read(gltf, source_binary, primitive["attributes"]["NORMAL"]):
                normals.append(van.unit([sum(normal_matrix[r][c] * normal[c] for c in range(3)) for r in range(3)]))
            indices += [first + i for (i,) in van.read(gltf, source_binary, primitive["indices"])]
        flat = [value for point in points for value in point]
        primitives.append({
            "attributes": {
                "POSITION": put(struct.pack(f"<{len(flat)}f", *flat), {"componentType": 5126, "count": len(points), "type": "VEC3",
                                "min": [min(p[k] for p in points) for k in range(3)], "max": [max(p[k] for p in points) for k in range(3)]}),
                "NORMAL": put(struct.pack(f"<{len(flat)}f", *(v for n in normals for v in n)), {"componentType": 5126, "count": len(points), "type": "VEC3"}),
                "TEXCOORD_0": put(struct.pack(f"<{len(uvs) * 2}f", *(v for uv in uvs for v in uv)), {"componentType": 5126, "count": len(uvs), "type": "VEC2"}),
            },
            "indices": put(struct.pack(f"<{len(indices)}I", *indices), {"componentType": 5125, "count": len(indices), "type": "SCALAR"}),
            "material": material,
        })
    image = put(strip())

    def plain(name, colour, roughness, **more):
        return {"name": name, "doubleSided": True, "pbrMetallicRoughness": {"baseColorFactor": colour, "metallicFactor": 0, "roughnessFactor": roughness}, **more}
    out = {
        "asset": {"version": "2.0", "generator": "UFO@home scripts/extract-lighthouse.py", "extras": {
            "author": "dylanheyes (https://sketchfab.com/dylanheyes)", "license": "CC-BY-4.0", "title": "Lighthouse",
            "source": "https://sketchfab.com/3d-models/lighthouse-017e775cb72349b99e08cfe93ae7ad29",
            "changes": "given the outline and the bands of the lighthouse of Orfordness, scaled to its 30 m, pictures replaced by plain paint, lens unlit, triangles thinned"}},
        "scene": 0, "scenes": [{"nodes": [0]}], "nodes": [{"name": "lighthouse", "mesh": 0}], "meshes": [{"name": "lighthouse", "primitives": primitives}],
        "materials": [
            {"name": "paint", "doubleSided": True, "pbrMetallicRoughness": {"baseColorTexture": {"index": 0}, "metallicFactor": 0, "roughnessFactor": 0.7}},
            plain("openings", [0.03, 0.03, 0.035, 1], 0.5), plain("lens", [0.75, 0.75, 0.68, 1], 0.2), plain("glass", [0.13, 0.15, 0.16, 0.35], 0.1, alphaMode="BLEND"),
        ],
        "textures": [{"source": 0, "sampler": 0}], "samplers": [{"wrapS": 33071, "wrapT": 33071}], "images": [{"bufferView": image, "mimeType": "image/png"}],
        "accessors": accessors, "bufferViews": views, "buffers": [{"byteLength": len(binary) + -len(binary) % 4}],
    }
    binary.extend(b"\0" * (-len(binary) % 4))
    text = json.dumps(out, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    output.parent.mkdir(parents=True, exist_ok=True)
    with output.open("wb") as file:
        file.write(struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(text) + 8 + len(binary)))
        file.write(struct.pack("<II", len(text), 0x4E4F534A) + text)
        file.write(struct.pack("<II", len(binary), 0x004E4942) + bytes(binary))
    subprocess.run(["node", "--import", "tsx", str(pathlib.Path(__file__).with_name("GlbSimplifier.ts")), str(output), str(output),
                    str(SIMPLIFY_RATIO), str(SIMPLIFY_ERROR)], check=True)
    widest = 2 * max(math.hypot(p, 0) for primitive in primitives for p in (accessors[primitive["attributes"]["POSITION"]]["max"][0],))
    print(f"{output}: {output.stat().st_size / 1e3:.0f} kB, {widest:.2f} m wide")


if __name__ == "__main__":
    main(*sys.argv[1:3])
