// Where a still frame's graphics time goes: each recording loaded, played a moment and paused, then
// drawn repeatedly at a pinned pixel ratio with one part of the scene switched off at a time. The
// card's time per drawing (EXT_disjoint_timer_query_webgl2) is reported for the full scene and for
// each part removed, so the difference is what that part costs.
//
//   node scripts/perf/gpu-breakdown.mjs observer-valensole observer-socorro
//
// Same requirements as page-scroll.mjs (headed Chrome outside the sandbox, PLAYWRIGHT_MODULE).
// ORIGIN (default localhost:5182), W × H the stage in CSS pixels (1100 × 620), DPR the pinned
// ratio (2), DRAWS the drawings timed per configuration (40), AT the instant drawn in seconds (3),
// LIST=1 only lists the scene's parts, SHOT=1 also saves the frame as <demo>-<TAG>.png,
// ONLY=<part> (a name as LIST=1 prints it, without its count) also times that part alone. CLOUD_SCALE=<share> draws the clouds' pictures
// at another share of the drawing's pixels than CloudPicture's own. LIB the module that
// defines <rr0-scene> (default the built /lib/rr0-scene.mjs; /src/component/SceneElement.ts times the dev
// server's sources, without a build: ORIGIN=http://localhost:3000, its defines then read from /@vite/env). VIEWING=<deg> looks at an eye's
// recording through a window onto its sky, the screen seen under that angle (see Viewing, ViewingPreferences), a curved one with CURVED=1.
import { createRequire } from "node:module"
import { mkdir, writeFile } from "node:fs/promises"

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright")
const origin = process.env.ORIGIN || "http://localhost:5182"
const outDir = process.env.OUT_DIR || "perf-out"
const width = Number(process.env.W || 1100), height = Number(process.env.H || 620)
const ratio = Number(process.env.RATIO || process.env.DPR || 2)
const dpr = Number(process.env.DPR || 2), draws = Number(process.env.DRAWS || 40)
const demos = process.argv.slice(2).length ? process.argv.slice(2) : ["observer-valensole"]

await mkdir(outDir, { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, headless: process.env.HEADLESS === "1", args: ["--window-size=1300,900"] })
const results = []
try {
  for (const demo of demos) {
    const page = await browser.newPage({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: dpr })
    const errors = []
    page.on("pageerror", error => errors.push(error.message))
    await page.route("**/perf-harness*", route => route.fulfill({ contentType: "text/html", body: `
      <body style="margin:0;background:#888"><rr0-scene id="s" style="display:block;width:${width}px;height:${height}px"></rr0-scene>
      <script type="module">
        ${(process.env.LIB || "").includes("/src/") ? 'await import("/@vite/env");' : ""}
        const lib = await import("${process.env.LIB || "/lib/rr0-scene.mjs"}"); lib.registerScene?.();
        await customElements.whenDefined("rr0-scene");
        const scene = document.getElementById("s"); window.scene = scene;
        scene.setAttribute("max-pixel-ratio", "${ratio}"); scene.sceneRenderer.holdPixelRatio(${ratio});
        await scene.loadFromSrc("/demo-data/${demo}.json");
        ${process.env.SIMULATION_ONLY === "1" ? 'scene.sceneRenderer.setReferencesShown(false);' : ''}
        window.ready = true;
      </script>` }))
    if (process.env.VIEWING) {
      await page.addInitScript(({ deg, curved }) => {
        localStorage.setItem("rr0-viewing-window", "true")
        localStorage.setItem("rr0-viewing-screen-deg", deg)
        if (curved) localStorage.setItem("rr0-viewing-curved", "true")
      }, { deg: process.env.VIEWING, curved: process.env.CURVED === "1" })
    }
    await page.goto(`${origin}/perf-harness`)
    page.on("console", message => { if (message.type() === "error") errors.push(message.text()) })
    await page.waitForFunction(() => window.ready, undefined, { timeout: Number(process.env.LOAD_TIMEOUT_MS || 60000) })
      .catch(error => { throw new Error(`${error.message}\n${errors.slice(0, 5).join("\n")}`) })
    await page.waitForTimeout(4000)
    const measured = await page.evaluate(async ({ draws, list, at, only, cloudScale, decorParts, partFilter }) => {
      const scene = window.scene, r = scene.sceneRenderer, three = r.renderer
      scene.ufoElement.play()
      await new Promise(res => setTimeout(res, 2500))
      scene.ufoElement.pause()
      // One instant for every run, so two revisions are timed, and pictured, on the same frame.
      scene.ufoElement.currentTime = at * 1000
      await new Promise(res => setTimeout(res, 1500))
      // A paused player can still have autonomous sky/reflection redraws.
      // Direct renderOnce below remains available; suspend only those background
      // submissions so they cannot enter the diagnostic timer's command batch.
      const settledBy = performance.now() + 90000
      while (!r.sceneSettled() || r.railwayPreparing) {
        if (performance.now() > settledBy) throw Error("Scene did not settle")
        await new Promise(resolve => setTimeout(resolve, 20))
      }
      r.suspend()
      const gl = three.getContext()
      const ext = gl.getExtension("EXT_disjoint_timer_query_webgl2")
      if (!ext) return { error: "no GPU timer" }
      const frame = () => new Promise(res => requestAnimationFrame(res))
      // A still frame drawn again must march its clouds each time, as a played one does: their pictures are forgotten before each drawing
      // (see CloudPicture.forget), or the clouds would be timed as free.
      const draw = () => {
        r.scene.traverse(o => {
          const picture = o.userData.cloudPicture
          if (!picture) return
          // CLOUD_SCALE: the pixels of the clouds' pictures, as a share of the drawing's on each side, to time another than the default.
          if (cloudScale) picture.constructor.scale = cloudScale
          picture.forget()
        })
        r.renderOnce()
      }
      const timeDraws = async (count = draws, warmups = 8) => {
        for (let i = 0; i < warmups; i++) { draw(); await frame() }
        const ms = []
        for (let i = 0; i < count; i++) {
          const q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q)
          draw()
          gl.endQuery(ext.TIME_ELAPSED_EXT); gl.flush()
          const deadline = performance.now() + 15000
          try {
            while (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) {
              if (gl.isContextLost() || performance.now() > deadline) throw Error("GPU timer did not complete")
              await frame()
            }
            if (gl.getParameter(ext.GPU_DISJOINT_EXT)) throw Error("Disjoint GPU timer")
            ms.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6)
          } finally { gl.deleteQuery(q) }
        }
        ms.sort((a, b) => a - b)
        return Math.round(ms[Math.floor(ms.length / 2)] * 100) / 100
      }
      // Minified class names say nothing: a part is named by three's own type, its name if it has
      // one, and for a mesh its material's — which in this scene is usually a ShaderMaterial whose
      // uniforms are what tell it apart.
      const materialOf = o => { const m = Array.isArray(o.material) ? o.material[0] : o.material; return m ? (m.type === "ShaderMaterial" ? "Shader[" + Object.keys(m.uniforms).slice(0, 2).join(",") + "]" : m.type) : "" }
      const label = o => o.name || (o.isMesh || o.isPoints ? `${o.type}:${materialOf(o)}` : o.isGroup && o.children.length > 3 ? `Group(${o.children.length})` : o.type)
      const parts = new Map()
      // The sky's group holds the dome, the stars, the clouds and the bodies: each is a part of its own.
      const roots = r.scene.children.flatMap(child => child === r.celestialGroup ? child.children.map(c => Object.assign(c, { __sky: true })) : [child])
      const kindsById = new Map(r.decorObjects.map(object => [object.id, object.kind]))
      const kindsByGroup = new Map([...r.decorGroups].map(([id, group]) => [group, kindsById.get(id)]))
      for (const child of roots) {
        const decorKind = decorParts && kindsByGroup.get(child)
        const key = decorKind ? "decor/" + decorKind : (child.__sky ? "sky/" : "") + label(child)
        if (!parts.has(key)) parts.set(key, [])
        parts.get(key).push(child)
      }
      const canvas = three.domElement
      // Every pass of one image (shadow map, scene, composition), not just the last one drawn.
      three.info.autoReset = false
      three.info.reset()
      r.renderOnce()
      three.info.autoReset = true
      const treeAudit = {}, triangleAudit = [], auditedGeometry = new Set()
      for (const object of r.decorObjects) if (object.kind === "tree") r.decorGroups.get(object.id)?.traverse(part => {
        if (!part.isMesh) return
        const material = Array.isArray(part.material) ? part.material[0] : part.material
        if (!auditedGeometry.has(part.geometry.id)) {
          auditedGeometry.add(part.geometry.id)
          const geometry=part.geometry, position=geometry.attributes.position, seen=new Set()
          const count=geometry.index?.count??position.count
          let duplicates=0
          for(let i=0;i<count;i+=3){
            const points=[]
            for(let j=0;j<3;j++){const v=geometry.index?geometry.index.getX(i+j):i+j;points.push([position.getX(v),position.getY(v),position.getZ(v)].join(','))}
            const signature=points.sort().join('|');if(seen.has(signature))duplicates++;else seen.add(signature)
          }
          const vertices = new Set(), attributes = Object.keys(geometry.attributes).sort()
          let repeatedIndices=0,coincidentCorners=0
          for(let v=0;v<position.count;v++){
            const signature=attributes.flatMap(name=>Array.from({length:geometry.attributes[name].itemSize},(_,c)=>{
              const value=geometry.attributes[name].getComponent(v,c);return Object.is(value,-0)?'-0':String(value)
            })).join('|');vertices.add(signature)
          }
          for(let i=0;i<count;i+=3){
            const ids=[0,1,2].map(j=>geometry.index?geometry.index.getX(i+j):i+j)
            if(new Set(ids).size<3)repeatedIndices++
            const points=ids.map(v=>[position.getX(v),position.getY(v),position.getZ(v)].join(','))
            if(new Set(points).size<3)coincidentCorners++
          }
          triangleAudit.push({vertices:position.count,identicalAttributeVertices:position.count-vertices.size,repeatedIndices,coincidentCorners,geometry:geometry.id,triangles:count/3,duplicates,side:material.side,normalMap:!!material.normalMap,bumpMap:!!material.bumpMap,alphaTest:material.alphaTest})
        }
        const key = JSON.stringify({shared:!!part.userData.sharedModel,type:material.type,transparent:material.transparent,depthWrite:material.depthWrite,stencilWrite:material.stencilWrite,alphaTest:material.alphaTest,map:!!material.map,alphaMap:!!material.alphaMap,customDepth:!!part.customDepthMaterial,compileHook:material.onBeforeCompile!==Object.getPrototypeOf(material).onBeforeCompile,frustumCulled:part.frustumCulled,children:part.children.length,negative:part.matrixWorld.determinant()<=0,renderHook:part.onBeforeRender!==Object.getPrototypeOf(part).onBeforeRender,shadowHook:part.onBeforeShadow!==Object.getPrototypeOf(part).onBeforeShadow})
        const row = treeAudit[key] ??= {meshes:0,triangles:0,geometries:new Set(),materials:new Set()}
        row.geometries.add(part.geometry.id);row.materials.add(material.uuid)
        row.meshes++;row.triangles+=(part.geometry.index?.count??part.geometry.attributes.position?.count??0)/3
      })
      for (const row of Object.values(treeAudit)) { row.geometries=row.geometries.size;row.materials=row.materials.size }
      const info = { treeAudit, triangleAudit, atSeconds: at, actualTimeMs: scene.ufoElement.currentTime, referencesShown: r.areReferencesShown, triangles: three.info.render.triangles, calls: three.info.render.calls, canvas: [canvas.width, canvas.height], pixelRatio: three.getPixelRatio(), fov: r.camera.fov,
        projection: r.projectionKind, cloudRendering: r.cloudRendering,
        parts: [...parts].map(([k, v]) => `${k}×${v.length}`),
        membership: [...parts].map(([label, objects]) => {
          const kinds = {}, other = [], meshes = { count: 0, triangles: 0, casters: 0 }
          for (const object of objects) {
            const id = [...r.decorGroups].find(([,group]) => group === object)?.[0]
            const kind = r.decorObjects.find(o => o.id === id)?.kind
            if (kind) kinds[kind] = (kinds[kind] || 0) + 1
            else other.push({ type: object.type, name: object.name, children: object.children.length })
            object.traverse(o => { if (o.isMesh) { meshes.count++; meshes.triangles += (o.geometry.index?.count ?? o.geometry.attributes.position?.count ?? 0)/3; if(o.castShadow) meshes.casters++ } })
          }
          return { label, objects: objects.length, kinds, other, meshes }
        }) }
      if (list) return info
      const rows = { full: await timeDraws() }
      const paired = {}
      for (const [key, objects] of parts) {
        if (partFilter && !partFilter.includes(key)) continue
        const before = objects.map(o => o.visible), samples = []
        const set = full => objects.forEach((o, i) => { o.visible = full ? before[i] : false })
        let hiddenRespected = true
        try {
          for (const full of [false, true]) { set(full); await timeDraws(2, 8) }
          for (let round = 0; round < draws; round++) {
            const sample = {}
            for (const full of round % 2 ? [false, true] : [true, false]) {
              set(full);sample[full ? "full" : "removed"] = await timeDraws(1, 0)
              if (!full && objects.some(o => o.visible)) hiddenRespected = false
            }
            samples.push(sample)
          }
        } finally { set(true) }
        const median = values => values.sort((a,b) => a-b)[Math.floor(values.length/2)]
        paired[key] = { samples, hiddenRespected, full: median(samples.map(s=>s.full)), removed: median(samples.map(s=>s.removed)), medianDifference: median(samples.map(s=>s.full-s.removed)) }
        rows[`-${key}`] = paired[key].removed
      }
      // ONLY=<part> also times that part drawn alone (with the lights): a part too cheap to show against the
      // noise of the whole frame is then timed against an empty one.
      if (only) {
        const lights = o => o.isLight || o.type === "Object3D"
        const before = roots.map(o => o.visible)
        roots.forEach(o => { o.visible = lights(o) })
        rows.empty = await timeDraws()
        for (const o of parts.get(only) ?? []) o.visible = true
        r.renderOnce()
        rows[`only ${only}`] = await timeDraws()
        roots.forEach((o, i) => { o.visible = before[i] })
      }
      const shadows = three.shadowMap.autoUpdate
      three.shadowMap.autoUpdate = false
      rows["-shadow map update"] = await timeDraws()
      three.shadowMap.autoUpdate = shadows
      rows.fullAgain = await timeDraws()
      return { ...info, gpuMs: rows, paired }
    }, { draws, list: process.env.LIST === "1", at: Number(process.env.AT || 3), only: process.env.ONLY, cloudScale: Number(process.env.CLOUD_SCALE || 0), decorParts: process.env.DECOR_PARTS === "1", partFilter: process.env.PARTS?.split(",") })
    if (process.env.SHOT === "1") {
      await page.evaluate(() => window.scene.sceneRenderer.renderOnce())
      await page.locator("#s").screenshot({ path: `${outDir}/${demo}-${process.env.TAG || "now"}.png` })
    }
    results.push({ demo, ...measured, errors: errors.slice(0, 3) })
    console.log(JSON.stringify(results.at(-1), null, 1))
    await page.close()
  }
} finally {
  await browser.close()
}
await writeFile(`${outDir}/gpu-breakdown-${process.env.TAG || "now"}.json`, JSON.stringify(results, null, 2))
