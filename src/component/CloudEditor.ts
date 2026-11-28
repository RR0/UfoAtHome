import { Messages } from "../i18n/MessageCatalog.js"
import type { SceneElement } from "./SceneElement.js"
import type { CloudInstance, CloudLayer } from "../engine/model/CloudLayer.js"
import { cloudInstanceStands, resolveCloudLayers } from "../engine/model/CloudLayer.js"
import { editCloudLayer, editCloudLayers } from "../engine/model/CloudEditing.js"
import { cloudOffsetAt } from "../render3d/CloudMotion.js"
import { resolveObserverPoseAt, resolveWeatherAt } from "../engine/model/Sighting.js"
import { cloudDragDelta } from "../render3d/CloudManipulation.js"
import type { CloudPoint } from "../render3d/CloudManipulation.js"
import { CloudEditorTemplate } from "./cloudEditorTemplate.js"
import { CLOUD_EDITOR_MESSAGES } from "./messages/index.js"
import { CLOUD_PARAMETER_TEXTS } from "../engine/model/messages/CloudParameterTexts.js"
import type { CloudEditorMessages } from "./messages/CloudEditorMessages.js"
import type { UfoLanguage } from "./messages/index.js"
import { ElementList } from "./ElementList.js"
import { ParameterForm, ParameterTarget } from "./ParameterForm.js"
import type { PositionPlace } from "./ParameterForm.js"
import { CloudParameterSets } from "../engine/model/CloudParameterSets.js"
import type { CloudLayerContext } from "../engine/model/CloudParameterSets.js"
import { ParameterTexts, type ParameterHolder } from "../engine/interpretation/Parameters.js"

/** Weather authoring shared with the editor's recording, projection and playback clock.
 *
 * Built with no word, and put in the reader's `language` once its messages have arrived: only that language's module is ever
 * downloaded, English like any other (see CloudEditorMessages). */
export function setupCloudEditor(controls: HTMLElement, scene: SceneElement, beforeEdit: (detachWeatherSource?: boolean) => void, pointAt: (headingDeg: number, pitchDeg: number) => void, language: UfoLanguage = "en",
  /** What a cloud's place is said from (see PositionPlace); without it, only as metres from the observer. */
  positionPlace?: PositionPlace) {
  // No word before the reader's have come: an empty one stands for each meanwhile.
  let messages = Messages.none<CloudEditorMessages>()
  controls.innerHTML = CloudEditorTemplate.html()
  const input = (id: string) => controls.querySelector<HTMLElement>("#" + id) as HTMLInputElement
  // The layers, and the individual clouds of the layer picked: pickers with what is done with them (see ElementList). Their
  // actions are the editor's own, which come further down.
  const actions: { addLayer: () => void, removeLayer: () => void, addCloud: () => void, removeCloud: () => void, pointAtCloud: () => void, pickLayer: () => void, pickCloud: () => void } = {} as never
  const layerList = new ElementList({
    header: controls.querySelector<HTMLElement>("#cloud-layer-list")!, body: controls.querySelector<HTMLElement>("#cloud-layer-parameters")!,
    ids: { list: "cloud-layer", remove: "cloud-layer-delete", add: "cloud-layer-add" },
    onSelect: () => actions.pickLayer(), onAdd: () => actions.addLayer(), onRemove: () => actions.removeLayer()
  })
  const instanceList = new ElementList({
    header: controls.querySelector<HTMLElement>("#cloud-instance-list")!, body: controls.querySelector<HTMLElement>("#cloud-instance-parameters")!,
    ids: { list: "cloud-instance", remove: "cloud-instance-delete", add: "cloud-instance-add" }, optional: true,
    actions: [{ id: "cloud-instance-point", glyph: "🎯", onClick: () => actions.pointAtCloud() }],
    onSelect: () => actions.pickCloud(), onAdd: () => actions.addCloud(), onRemove: () => actions.removeCloud()
  })
  const label = () => {
    layerList.setLabels({ list: messages.layer, remove: messages.deleteLayer, add: messages.addLayer, empty: messages.emptyLayers })
    instanceList.setLabels({ list: messages.individualCloud, remove: messages.deleteCloud, add: messages.addIndividualCloud, none: messages.none,
      actions: { "cloud-instance-point": messages.pointAtCloud } })
  }
  label()
  const status = controls.querySelector<HTMLElement>("#cloud-status")!
  const scope = () => input("cloud-scope").value as "observation" | "instant"
  const currentLayer = () => { const layers = resolveCloudLayers(resolveWeatherAt(scene.ufoElement.sighting, scene.ufoElement.currentTime)); return layers.find(layer => layer.id === layerList.value) ?? layers[0] }
  // The properties of a layer and of an individual cloud are drawn by the generic form from what the kinds publish
  // (see CloudParameterSets); what is edited here is the layer at the playhead, or the cloud picked in it.
  const currentInstance = () => currentLayer()?.instances?.find(i => i.id === instanceList.value)
  const layerHost = controls.querySelector<HTMLElement>("#cloud-layer-parameters")!
  const instanceHost = controls.querySelector<HTMLElement>("#cloud-instance-parameters")!
  const layerForm = new ParameterForm(layerHost, language, "cloudLayer.")
  const instanceForm = new ParameterForm(instanceHost, language, "cloudInstance.")
  const syncInstance = () => {
    const instance = currentInstance()
    instanceHost.hidden = !instance
    if (instance) instanceForm.sync()
  }
  let lastTime = -1
  const sync = () => {
    const t = scene.ufoElement.currentTime
    const active = (controls.getRootNode() as ShadowRoot).activeElement
    if (t === lastTime && active instanceof HTMLInputElement && controls.contains(active)) return
    lastTime = t
    const layers = resolveCloudLayers(resolveWeatherAt(scene.ufoElement.sighting, scene.ufoElement.currentTime))
    layerList.setItems(layers.map((layer, index) => ({ id: layer.id, label: `${index + 1} · ${layer.type} · ${Math.round(layer.baseM)} m` })), layerList.value)
    const layer = currentLayer()
    layerHost.hidden = !layer
    if (!layer) { instanceList.setItems([], ""); syncInstance(); return }
    layerForm.sync()
    const selected = instanceList.value
    instanceList.setItems((layer.instances ?? []).map((i, index) => ({ id: i.id, label: `${messages.cloud} ${index + 1}` })), layer.instances?.some(i => i.id === selected) ? selected : "")
    syncInstance()
  }
  const edit = (change: (layer: CloudLayer) => CloudLayer, detachWeatherSource = true) => {
    if (!currentLayer()) return
    scene.ufoElement.pause()
    beforeEdit(detachWeatherSource)
    const time = scene.ufoElement.currentTime, sighting = scene.ufoElement.sighting
    editCloudLayer(sighting.weatherTrack, resolveWeatherAt(sighting, time), time, currentLayer().id, change, scope())
    scene.ufoElement.refresh()
    status.textContent = scope() === "observation" ? messages.savedAcrossObservation
      : `${(time / 1000).toFixed(1)} s · ${messages.savedAtThisTime}`
  }
  // What is written is the one property edited, applied to the layer as each weather keyframe holds it (or to the layer at the
  // playhead alone): the form gives a copy to change, and editing a layer whole would carry the playhead's values to the other keyframes.
  /** The forms, drawn once the words of their parameters have come (see CloudParameterSets). */
  const showForms = (texts: object): void => {
    layerForm.show(ParameterTexts.resolve(CloudParameterSets.LAYER, texts), new ParameterTarget(
      () => currentLayer() as unknown as ParameterHolder | undefined,
      (apply, spec) => edit(layer => {
        const draft = structuredClone(layer)
        apply(draft as unknown as ParameterHolder)
        return draft
      }, spec.key !== "iceCrystalAlignment"),
      () => ({ generalDarkness: resolveWeatherAt(scene.ufoElement.sighting, scene.ufoElement.currentTime).cloudDarkness } satisfies CloudLayerContext)
    ), () => undefined)
    instanceForm.show(ParameterTexts.resolve(CloudParameterSets.INSTANCE, texts), new ParameterTarget(
      () => currentInstance() as unknown as ParameterHolder | undefined,
      apply => {
        const id = instanceList.value
        edit(layer => ({ ...layer, instances: layer.instances?.map(i => {
          if (i.id !== id) return i
          const draft = structuredClone(i)
          apply(draft as unknown as ParameterHolder)
          return draft
        }) }))
      },
      undefined,
      positionPlace
    ), () => undefined)
  }
  // Pause before any field is edited, so a user's values cannot be committed at a moving playhead.
  controls.addEventListener("focusin", () => scene.ufoElement.pause())
  actions.pickLayer = () => { instanceList.show(""); sync() }
  actions.pickCloud = syncInstance
  const editLayers = (change: (layers: CloudLayer[]) => CloudLayer[]) => {
    scene.ufoElement.pause()
    beforeEdit()
    const sighting = scene.ufoElement.sighting, t = scene.ufoElement.currentTime
    editCloudLayers(sighting.weatherTrack, resolveWeatherAt(sighting, t), t, change, scope())
    scene.ufoElement.refresh()
    sync()
  }
  actions.addLayer = () => {
    const weather = resolveWeatherAt(scene.ufoElement.sighting, scene.ufoElement.currentTime)
    const layer: CloudLayer = { id: crypto.randomUUID(), type: "cumulus", baseM: 1500, thicknessM: 800, coverage: 0.5, sizeM: 1400, density: 1, darkness: weather.cloudDarkness }
    editLayers(layers => [...layers, layer])
    layerList.show(layer.id)
    sync()
  }
  actions.removeLayer = () => {
    const id = currentLayer()?.id
    if (id) editLayers(layers => layers.filter(layer => layer.id !== id))
  }
  const canvas = scene.ufoElement.canvasElement
  const manipulate = input("cloud-manipulate")
  let drag: { pointerId: number; id: string; ray: CloudPoint; center: CloudPoint; minBase: number; delta: CloudPoint } | undefined
  const ndc = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect()
    return { x: (event.clientX - rect.left) / rect.width * 2 - 1, y: 1 - (event.clientY - rect.top) / rect.height * 2 }
  }
  manipulate.addEventListener("change", () => {
    canvas.style.touchAction = manipulate.checked ? "none" : ""
    canvas.style.cursor = manipulate.checked ? "crosshair" : ""
  })
  canvas.addEventListener("click", event => {
    if (manipulate.checked) { event.preventDefault(); event.stopImmediatePropagation() }
  }, true)
  canvas.addEventListener("pointerdown", event => {
    if (!manipulate.checked || event.button !== 0) return
    event.preventDefault(); event.stopImmediatePropagation()
    scene.ufoElement.pause()
    const point = ndc(event), picked = scene.pickCloudAt(point.x, point.y)
    if (!picked) { status.textContent = messages.noCloudHere; return }
    layerList.show(picked.layerId)
    sync()
    instanceList.show(picked.instanceId)
    syncInstance()
    const frames = scope() === "observation" ? scene.ufoElement.sighting.weatherTrack.allKeyframes.map(frame => frame.weather) : [resolveWeatherAt(scene.ufoElement.sighting, scene.ufoElement.currentTime)]
    const bases = frames.flatMap(weather => resolveCloudLayers(weather).filter(layer => layer.id === picked.layerId)
      .flatMap(layer => (layer.instances ?? []).filter(i => i.id === picked.instanceId).map(i => i.baseM)))
    drag = { minBase: Math.min(...bases), pointerId: event.pointerId, id: picked.instanceId, center: picked.center,
      ray: scene.cloudDirectionAt(point.x, point.y), delta: { x: 0, y: 0, z: 0 } }
    canvas.setPointerCapture(event.pointerId)
    canvas.style.cursor = "grabbing"
    status.textContent = messages.cloudSelected
  }, true)
  canvas.addEventListener("pointermove", event => {
    if (!drag || event.pointerId !== drag.pointerId) return
    event.preventDefault(); event.stopImmediatePropagation()
    const point = ndc(event), delta = cloudDragDelta(drag.ray, scene.cloudDirectionAt(point.x, point.y), drag.center)
    if (!delta) return
    delta.y = Math.max(delta.y, -drag.minBase)
    // Apply only this movement's increment, preserving differences between weather keyframes.
    const previous = drag.delta, id = drag.id
    edit(layer => ({ ...layer, instances: layer.instances?.map(i => i.id !== id ? i : { ...i,
      eastM: i.eastM + delta.x - previous.x, northM: i.northM - delta.z + previous.z,
      baseM: i.baseM + delta.y - previous.y }) }))
    drag.delta = delta
    syncInstance()
  }, true)
  const finishDrag = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.pointerId) return
    drag = undefined
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId)
    canvas.style.cursor = manipulate.checked ? "crosshair" : ""
  }
  canvas.addEventListener("pointerup", finishDrag)
  canvas.addEventListener("pointercancel", finishDrag)
  canvas.addEventListener("lostpointercapture", finishDrag)

  actions.addCloud = () => {
    const layer = currentLayer()
    if (!layer) return
    const id = crypto.randomUUID()
    const sighting = scene.ufoElement.sighting, time = scene.ufoElement.currentTime
    const pose = resolveObserverPoseAt(sighting, time)
    const offset = cloudOffsetAt(time, sighting.weatherTrack, resolveWeatherAt(sighting, 0), resolveObserverPoseAt(sighting, 0), pose, layer.id)
    const ray = scene.cloudDirectionAt(0, 0)
    const height = layer.baseM + layer.thicknessM * 0.4 - (pose?.elevationM ?? 0) - 1.6
    const distance = height * ray.y > 0 ? Math.max(500, Math.min(20000, height / ray.y)) : 5000
    const instance: CloudInstance = { id, eastM: offset.x + ray.x * distance, northM: -(offset.z + ray.z * distance),
      baseM: layer.baseM, thicknessM: layer.thicknessM, widthM: 1800, depthM: 1200, rotationDeg: 0,
      density: 1, darkness: layer.darkness }
    edit(layer => ({ ...layer, instances: [...(layer.instances ?? []), instance] }))
    sync()
    instanceList.show(id)
    syncInstance()
    status.textContent += messages.cloudAdded
  }
  actions.removeCloud = () => {
    const id = instanceList.value
    if (!id) return
    edit(layer => ({ ...layer, instances: layer.instances?.filter(i => i.id !== id) }))
    sync()
  }
  actions.pointAtCloud = () => {
    const layer = currentLayer(), instance = layer?.instances?.find(i => i.id === instanceList.value)
    if (!instance) return
    scene.ufoElement.pause()
    const sighting = scene.ufoElement.sighting, time = scene.ufoElement.currentTime
    const pose = resolveObserverPoseAt(sighting, time)
    // A lenticular is where it was put, whatever the wind has carried its layer to since (see CloudForm).
    const offset = cloudInstanceStands(instance) ? { x: 0, z: 0 }
      : cloudOffsetAt(time, sighting.weatherTrack, resolveWeatherAt(sighting, 0), resolveObserverPoseAt(sighting, 0), pose, layer.id)
    const east = instance.eastM - offset.x, north = instance.northM + offset.z
    const horizontal = Math.hypot(east, north)
    // Same curved layer altitude as the volume, relative to the current observer's eye.
    const up = instance.baseM + instance.thicknessM / 2 - (pose?.elevationM ?? 0) - 1.6 - horizontal ** 2 / (2 * 6371000)
    if (horizontal === 0 && up === 0) return
    pointAt((Math.atan2(east, north) * 180 / Math.PI + 360) % 360, Math.atan2(up, horizontal) * 180 / Math.PI)
  }
  {
    void Promise.all([CLOUD_EDITOR_MESSAGES.load(language), CLOUD_PARAMETER_TEXTS.load(language)]).then(([loaded, texts]) => {
      messages = loaded
      showForms(texts)
      CloudEditorTemplate.localize(controls, messages)
      label()
      // The instance picker's own options are written from the messages, not the template.
      lastTime = -1
      sync()
    })
  }
  return {
    sync,
    stopManipulation() { drag = undefined; manipulate.checked = false; canvas.style.touchAction = ""; canvas.style.cursor = "" },
    reset() { drag = undefined; manipulate.checked = false; canvas.style.cursor = ""; canvas.style.touchAction = ""; instanceList.show(""); lastTime = -1; sync() },

  }
}
