/**
 * Makes the plants a cultivated field is drawn with (see CropPlants) out of detailed models no field could hold: the lavender tuft is 478,000 triangles.
 *
 * Each model is photographed from three sides and from above, without its background, and the four pictures are put on a few cards that cross: 17 triangles
 * a vine and 18 a lavender tuft, fewer than the dome they replace.
 *
 * The models are not in the repository (Sketchfab asks for an account): unzip each, then, outside the sandbox since Chrome needs its own sockets,
 *   PLAYWRIGHT_MODULE=/path/to/node_modules/playwright node scripts/build-crop-plants.mjs lavender <glTF directory>
 *   PLAYWRIGHT_MODULE=/path/to/node_modules/playwright node scripts/build-crop-plants.mjs vine <glTF directory>
 */
import { createRequire } from "node:module"
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const OUT = { lavender: "chocolatemoth-lavender/tuft.glb", vine: "igauravrajput-vine/bush.glb" }

/** Runs in the page: `kind` is the plant, `bytes` of the GLB come back in base 64. */
async function bake(kind) {
  const T = await import("three")
  const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js")
  const { GLTFExporter } = await import("three/addons/exporters/GLTFExporter.js")
  const source = (await new GLTFLoader().loadAsync("/model/scene.gltf")).scene
  source.updateMatrixWorld(true)
  source.traverse(part => {
    if (part.isMesh) part.material = new T.MeshLambertMaterial({ map: part.material.map, color: part.material.color, side: T.DoubleSide })
  })
  const plant = new T.Group()
  if (kind === "lavender") {
    // The model's violet is a pure one, which no field is: brought to the greyer violet of flowering spikes, and its green to that of the stems.
    // The spikes that hang under the tuft would be under the ground.
    let baseY = Infinity
    const greens = []
    source.traverse(part => {
      if (!part.isMesh) return
      const { r, g, b } = part.material.color
      const flower = b > g
      part.material.color.setRGB(...(flower ? [0.23, 0.155, 0.4] : [0.17, 0.22, 0.11]))
      if (!flower) greens.push(part)
    })
    baseY = Math.min(...greens.slice(-1).map(part => new T.Box3().setFromObject(part, true).min.y))
    source.traverse(part => {
      if (!part.isMesh) return
      const at = part.geometry.getAttribute("position"), index = part.geometry.getIndex(), v = new T.Vector3(), kept = []
      for (let i = 0; i < index.count; i += 3) {
        const low = [0, 1, 2].some(k => v.fromBufferAttribute(at, index.getX(i + k)).applyMatrix4(part.matrixWorld).y < baseY)
        if (!low) kept.push(index.getX(i), index.getX(i + 1), index.getX(i + 2))
      }
      part.geometry.setIndex(kept)
    })
    plant.add(source)
  } else {
    // The model is a bunch of hanging shoots: a dozen of them round a stock make the bush pruned low, without wires, of the vines of the South.
    const box = new T.Box3().setFromObject(source), centre = box.getCenter(new T.Vector3())
    source.position.set(-centre.x, -box.max.y, -centre.z)
    // In July they rise and arch out from the head of the stock, the outer ones falling back towards the ground. [turn, lean from upright, from what height, size]
    const shoots = [
      ...[0.35, 0.75, 0.5, 0.85, 0.4, 0.7].map((lean, i) => [i * Math.PI / 3, Math.PI - lean, 0.3, 0.66]),
      ...[1.15, 0.95, 1.2, 1, 1.1].map((lean, i) => [0.4 + i * Math.PI * 0.4, lean, 0.72, 0.5]), [0, Math.PI, 0.35, 0.6]
    ]
    for (const [turn, lean, y, size] of shoots) {
      const shoot = new T.Group(), tilt = new T.Group()
      tilt.add(source.clone())
      tilt.scale.setScalar(size)
      tilt.rotation.z = lean
      shoot.add(tilt)
      shoot.position.y = y
      shoot.rotation.y = turn
      plant.add(shoot)
    }
    const stock = new T.Mesh(new T.CylinderGeometry(0.075, 0.05, 0.36, 9), new T.MeshLambertMaterial({ color: new T.Color().setRGB(0.1, 0.075, 0.055) }))
    stock.position.y = 0.18
    plant.add(stock)
  }
  plant.updateMatrixWorld(true)
  const box = new T.Box3()
  plant.traverse(part => {
    if (!part.isMesh) return
    const at = part.geometry.getAttribute("position"), index = part.geometry.getIndex(), v = new T.Vector3()
    for (let i = 0; i < index.count; i++) box.expandByPoint(v.fromBufferAttribute(at, index.getX(i)).applyMatrix4(part.matrixWorld))
  })
  const floor = kind === "vine" ? 0 : box.min.y
  const centre = box.getCenter(new T.Vector3())
  const reach = Math.max(box.max.x - centre.x, box.max.z - centre.z) * 1.02
  const height = box.max.y - floor

  const SIDE = 512, SAMPLES = 4
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: true })
  renderer.setSize(SIDE * SAMPLES, SIDE * SAMPLES)
  renderer.setClearColor(0, 0)
  const scene = new T.Scene()
  // The sky's own light, and hardly any side: the scene the plant stands in brings the Sun.
  scene.add(new T.HemisphereLight(0xffffff, 0x55504a, 2.6), plant)
  const sun = new T.DirectionalLight(0xffffff, 0.7)
  sun.position.set(0.2, 1, 0.1)
  scene.add(sun)
  const atlas = new OffscreenCanvas(SIDE * 2, SIDE * 2)
  const paper = atlas.getContext("2d", { willReadFrequently: true })
  const views = [0, Math.PI / 3, 2 * Math.PI / 3]
  const camera = new T.OrthographicCamera(-reach, reach, height / 2, -height / 2, 0.001, reach * 8)
  views.forEach((turn, i) => {
    camera.position.set(centre.x + Math.sin(turn) * reach * 4, floor + height / 2, centre.z + Math.cos(turn) * reach * 4)
    camera.lookAt(centre.x, floor + height / 2, centre.z)
    renderer.render(scene, camera)
    paper.drawImage(renderer.domElement, (i % 2) * SIDE, Math.floor(i / 2) * SIDE, SIDE, SIDE)
  })
  const above = new T.OrthographicCamera(-reach, reach, reach, -reach, 0.001, height * 4)
  above.up.set(0, 0, -1)
  above.position.set(centre.x, floor + height * 2, centre.z)
  above.lookAt(centre.x, floor, centre.z)
  renderer.render(scene, above)
  paper.drawImage(renderer.domElement, SIDE, SIDE, SIDE, SIDE)
  // The empty pixels take the colour of the nearest plant: left black, they would darken every edge as the picture is made smaller with distance.
  const image = paper.getImageData(0, 0, SIDE * 2, SIDE * 2), data = image.data, W = SIDE * 2
  let filled = Uint8Array.from({ length: W * W }, (_, i) => data[i * 4 + 3] > 100 ? 1 : 0)
  for (let pass = 0; pass < 48; pass++) {
    const next = filled.slice()
    for (let y = 1; y < W - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x
      if (filled[i]) continue
      let [r, g, b, n] = [0, 0, 0, 0]
      for (const j of [i - 1, i + 1, i - W, i + W]) if (filled[j]) { r += data[j * 4]; g += data[j * 4 + 1]; b += data[j * 4 + 2]; n++ }
      if (n) { data[i * 4] = r / n; data[i * 4 + 1] = g / n; data[i * 4 + 2] = b / n; next[i] = 1 }
    }
    filled = next
  }

  // Metres are the scene's business (a field says how high its plants stand): here the plant is one unit high, in its own proportions.
  const wide = kind === "lavender" ? 0.55 / 0.35 / 2 : reach / height
  const positions = [], normals = [], uvs = [], indices = []
  const vertex = (x, y, z, u, v) => {
    positions.push(x, y, z)
    // Lit as the round bush it stands for, not as the cards it is.
    const n = new T.Vector3(x / wide * 0.7, 0.35 + y * 0.65, z / wide * 0.7).normalize()
    normals.push(n.x, n.y, n.z)
    uvs.push(u, v)
    return positions.length / 3 - 1
  }
  // A card stands across the plant at `turn`, its top leaning `lean` outwards from a foot `out` of the middle. The first vertex of a plant is over its
  // foot (see DecorSystem.fitCropToGround): the middle of the bottom of its first card.
  const card3 = (view, turn, out, lean, size) => {
    const u = (view % 2) / 2, v = Math.floor(view / 2) / 2, e = 1 / W
    const [ax, az, ox, oz] = [Math.cos(turn), -Math.sin(turn), Math.sin(turn), Math.cos(turn)]
    const at = (side, up) => vertex(ax * side * wide * size + ox * (out + lean * up) * wide, up * size, az * side * wide * size + oz * (out + lean * up) * wide,
      u + (0.5 + side * (0.5 - 2 * e)) / 2, v + (1 - up) / 2 * (1 - 4 * e) + e)
    const [foot, a, b, c, d] = [at(0, 0), at(-1, 0), at(1, 0), at(-1, 1), at(1, 1)]
    indices.push(foot, c, a, foot, d, c, foot, b, d)
  }
  views.forEach((turn, i) => card3(i, turn, 0, 0, 1))
  if (kind === "lavender") {
    // Three smaller tufts lean out between them, or from a standing eye the bush was the bare cross of its cards.
    views.forEach((turn, i) => card3(i, turn * 2 + 0.4, 0.12, 0.45, 0.82))
  } else {
    const middle = vertex(0, 0.88, 0, 0.75, 0.75)
    const ring = Array.from({ length: 8 }, (_, i) => {
      const a = i * Math.PI / 4, x = Math.sin(a), z = Math.cos(a)
      return vertex(x * wide * 0.92, 0.5, z * wide * 0.92, 0.75 + x * 0.23, 0.75 + z * 0.23)
    })
    ring.forEach((one, i) => indices.push(middle, one, ring[(i + 1) % 8]))
  }
  paper.putImageData(image, 0, 0)
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = W
  canvas.getContext("2d").putImageData(image, 0, 0)
  const map = new T.CanvasTexture(canvas)
  map.flipY = false
  map.colorSpace = T.SRGBColorSpace
  map.userData.mimeType = "image/webp"
  const geometry = new T.BufferGeometry()
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute("normal", new T.Float32BufferAttribute(normals, 3))
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  const card = new T.Mesh(geometry, new T.MeshStandardMaterial({ name: "plant", map, alphaTest: 0.4, side: T.DoubleSide, roughness: 1, metalness: 0 }))
  card.name = "plant"
  const glb = new Uint8Array(await new GLTFExporter().parseAsync(card, { binary: true }))
  let text = ""
  for (let i = 0; i < glb.length; i += 32768) text += String.fromCharCode(...glb.subarray(i, i + 32768))
  return { glb: btoa(text), atlas: canvas.toDataURL("image/png"), widthPerHeight: wide * 2 }
}

const [kind, directory] = process.argv.slice(2)
if (!OUT[kind] || !directory) throw new Error("node scripts/build-crop-plants.mjs lavender|vine <glTF directory>")
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE ?? "playwright")
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--enable-gpu"] })
const page = await browser.newPage()
page.on("pageerror", error => console.error(String(error)))
const type = file => ({ ".js": "text/javascript", ".gltf": "application/json", ".jpeg": "image/jpeg", ".png": "image/png" })[path.extname(file)] ?? "application/octet-stream"
await page.route("http://plants.localhost/**", route => {
  const name = new URL(route.request().url()).pathname
  if (name === "/") {
    return route.fulfill({ contentType: "text/html", body: `<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>` })
  }
  const base = name.startsWith("/model/") ? path.resolve(directory) : path.join(ROOT, "node_modules/three")
  const file = path.resolve(base, "." + name.replace(/^\/(model|three)/, ""))
  if (!file.startsWith(base + path.sep)) return route.abort()
  return route.fulfill({ contentType: type(file), body: readFileSync(file) })
})
await page.goto("http://plants.localhost/")
const { glb, atlas, widthPerHeight } = await page.evaluate(bake, kind)
const out = path.join(ROOT, "public/models", OUT[kind])
mkdirSync(path.dirname(out), { recursive: true })
writeFileSync(out, Buffer.from(glb, "base64"))
if (process.env.ATLAS) writeFileSync(process.env.ATLAS, Buffer.from(atlas.split(",")[1], "base64"))
console.log(out, Math.round(glb.length * 0.75 / 1024) + " KB", "width per height", widthPerHeight.toFixed(3))
await Promise.race([browser.close(), new Promise(done => setTimeout(done, 3000))])
process.exit(0)
