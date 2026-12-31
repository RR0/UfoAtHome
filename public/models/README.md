# The 3D models UFO@home hosts

A decor object can be drawn as a real 3D model instead of the built-in shape — a patrol car rather
than a box, an airframe rather than a cylinder with a fin. A recording names the model it wants by
`id` (see `DecorModelRef` in `src/engine/model/Decor.ts`), and this directory is what those ids mean.

## Why they are hosted here rather than linked

Because of what a survey of the alternatives actually found. The catalogues that are readable
cross-origin hold test objects and props: Khronos's own sample assets are there to exercise glTF
features (a toy car, a milk truck carrying Cesium's trademark), and Poly Haven's 521 models are
tools, bottles and food, with no vehicle and no building among them. The CC0 kits that do contain a
car, an airframe, a shed or a lamp post exist mainly on third-party mirrors whose permanence and
stated licence vary from repository to repository.

A reconstruction that is meant to be checked years from now cannot rest on that. So the rule is the
one this project already applies to every other kind of data it did not produce: when a source is
not guaranteed to last, take a copy, keep the credit with it, and serve it from somewhere that will.

## Layout

`index.json` is the catalogue. Each entry:

```json
{
  "id": "pontiac-catalina-1964",
  "kind": "vehicle",
  "name": "Pontiac Catalina, 1964",
  "file": "pontiac-catalina-1964.glb",
  "headingOffsetDeg": 0,
  "sizeM": { "widthM": 2.02, "lengthM": 5.41, "heightM": 1.42 },
  "credit": {
    "title": "…",
    "author": "…",
    "license": "CC0 1.0",
    "sourceUrl": "https://…"
  }
}
```

- `file` is relative to `index.json`, so the whole directory can be copied to another host — or
  served by a dev server — without rewriting a single address in it.
- `kind` is the `DecorKind` the model can stand for; it is what the editor's picker filters on.
- `headingOffsetDeg` turns the model so its nose faces −Z, this scene's heading-0 direction. It
  belongs to the file, not to any recording.
- `sizeM` is what the real object depicted actually measures. It is offered as a decor object's own
  size when the model is picked and nothing else states one — never imposed over a recording's own
  measurement.
- `credit` is not optional. A model whose credit is missing is not drawn (see
  `SceneRenderer.loadDecorModel`): an unattributed model is not a licence, it is a hope.

## Adding one

1. Check the licence permits redistribution, and that the model carries no third-party trademark
   you would then be redistributing too. (This is exactly why Khronos's milk truck is not here: CC
   BY 4.0 for the mesh, but a Cesium logo painted on the side under a separate trademark grant.)
2. Keep it small. These are scenery at tens or hundreds of meters, where a 4K texture set buys
   nothing and costs everything — Khronos's CC0 lantern is a fine lamp post and 9.5 MB, which is
   why it is not here either.
3. Check whether the file is self-contained. A `.glb` may still reference its texture by relative
   URI rather than embedding it — Kenney's kits do, with a `Textures/colormap.png` shared by every
   model in the kit. Those files go beside the model, at the path the glTF names, and the model is
   kept byte-for-byte as its author published it rather than rewritten to embed them.
4. Drop the `.glb` in this directory, add its entry to `index.json`, and record where it came from
   in the `credit`. Keep the author's own licence file beside it (see
   `kenney-city-kit-roads/License.txt`) — a licence quoted in a JSON field is a summary, the file is the
   grant.

## What is in here today

One or more models for every decor kind, realistic where one has been found:

| Kind | Entries | Source |
| --- | --- | --- |
| vehicle | Peugeot Expert van 2012, Pontiac GTO 1965 (realistic, with their cabins), VAZ-2107, Buick Regal Limited 1981 (with its cabin) | tonielpro520 (CC BY 4.0), Ddiaz Design (CC BY-NC-SA 4.0), Arkady Gribachev (CC BY 4.0), hasslehaas (CC BY 4.0) |
| building | wooden farmhouse with a porch (realistic) | Mehdi Shahsavan (CC BY 4.0) |
| building | lighthouse, given the outline and bands of Orfordness | dylanheyes (CC BY 4.0) |
| building | brick farmhouse of Capel Green, built from its plan and a photograph; its windows are lit one by one (`facade.windows`) | UFO@home (CC0), plan © OpenStreetMap contributors (ODbL) |
| tree | realistic broadleaf trees, pines and a juniper (see "The trees" below) | Jungle Jim, Jagobo, Nicholas-3D (CC BY 4.0) |
| shrub | rosemary willow shrubs, two in leaf and two leafless (see "The trees" below) | PlantCatalog (CC BY 4.0) |
| crop | lavender in flower, vines pruned as low bushes (see "The plants of a field" below) | MeanElephant9598, emm (CC BY 4.0) |
| streetlight | curved-arm street lamp | Kenney, City Kit Roads 2.0 (CC0) |
| aircraft | narrow-body airliner | Poly by Google (CC BY 3.0) |
| observer, entity | five realistic people in plain country clothes, drawn by default (an observer or an entity that names no model is one of them, picked by its id: never a built-in shape) | MakeHuman system assets (CC0), built by `scripts/people/build_people.py` |
| entity | the Valensole man (2 July 1965) and being (18 August 1965), one per procès-verbal | MakeHuman system assets (CC0), built by `scripts/people/build_people.py` |
| aircraft | the Socorro craft, a stand-in after Lonnie Zamora's account, with either insignia | UFO@home (CC0), built by `scripts/build-socorro-craft.ts` |
| aircraft | the Cash-Landrum craft, a stand-in after Betty Cash's and Vickie Landrum's accounts | UFO@home (CC0), built by `scripts/build-cash-landrum-craft.ts` |
| aircraft | CH-47 Chinook, its blades drawn as the disc they sweep | Artjomka81 (CC BY 4.0), taken by `scripts/extract-chinook.py` |
| aircraft | Bell UH-1 "Huey", its blades drawn as the discs they sweep | Duane's Mind (CC BY 4.0), taken by `scripts/extract-huey.py` |

Every one of them is a placeholder and the picker says so: right KIND, no particular model, make or
year. What they buy is a silhouette that reads as what it is at forty metres in evening light, where
a rectangular prism reads as a building — which was the complaint that started this.

Each is kept in its own directory, because a kit's models reference a texture SHARED across the
kit (`Textures/colormap.png`), and two kits' colormaps are different files under the same name.

The Socorro craft was MADE rather than taken, as the Cash-Landrum one was: nothing published follows
the account rather than a later illustration of it, so it is built by a script from the Blue Book
file (its size, its height on its legs, the four imprints its feet stand in, its insignia, where its
flame comes out, which is a node named `exhaust`), and says in that script which of its details are
assumed. It comes in two, one per insignia: the figure Zamora signed, and the inverted V with three
bars Ray Stanford holds was the real one. Any better model replaces either by taking its id.

## Parts that move

A model says what of it moves, as glTF animations: a named movement of named nodes, over its own
seconds. A recording plays them by name from a body's track (`motions` in a keyframe, see the
format page): 0 is a movement's start, 1 its end, past 1 for one that repeats, blended between the
keyframes that state it. The Valensole craft carries two, built by its script: `pivot-retract`
(the central tube drawn up into the hull) and `legs-turn` (one turn of the six legs about the
upright axis, which is assumed). A model from elsewhere that has animations is played the same
way, by the names its file gives them. `scripts/GltfWriter.ts` writes them for a model built here
(`addGroup` for nodes that move together, `addAnimation` for the keyframed movement).

## Which way a model faces

`headingOffsetDeg` turns it so its nose points −Z, this scene's heading-0 direction. Every Kenney
model here needs 180 (their kits are Unity exports, and Unity's forward is +Z). The airliner needs
180 too, established by measuring rather than by eye: the centroid of its highest vertices — which
can only be the vertical fin, and a fin is at the tail — sits at z = −899, so its nose points +Z.
That is the check worth repeating on a new model; a plane facing backwards down its own flight path
is not obvious in a still.

## Looking out from inside one

Not yet. A recording can place the observer INSIDE a building or a vehicle (`observerSide`), and what
the camera then looks at is the room the built-in shape builds around it — its walls, its window
openings sized from the data, the pillar between two door windows. A downloaded model has none of
that: it is a hull, and from inside a hull with front-facing materials you see straight through it
and the object simply is not there. So while the observer is inside an object, the built-in shape is
kept and the model is not applied (see `SceneRenderer.loadDecorModel`).

Being able to look out through a real model IS the objective — it is what makes "how much of the sky
did the windscreen pillar hide?" answerable. Getting there needs three things this does not have
yet: models with a modelled interior, their glazing made genuinely transparent rather than painted,
and the occupant's viewpoint placed from the model rather than from the primitive's own seat.

## What happens when this is unreachable

Nothing breaks. A recording naming a model no catalogue can resolve, or one whose file cannot be
fetched, draws the built-in shape at the size the recording states — which is what every recording
did before models existed. The models are detail, never the reconstruction itself.

## The trees

A tree that names no model is drawn as one of thirteen broadleaf trees, picked by the tree's id
(`TREE_MODEL_VARIANTS` in `src/engine/model/Decor.ts`): six of Jungle Jim's "Realistic Trees Collection"
(`jungle-jim-realistic-trees/`) and four (two maples, two aspens) of Jagobo's "Mountain Trees"
(`jagobo-mountain-trees/`) and three of Nicholas-3D's "Low Poly Trees Free" (`nicholas-3d-low-poly-trees/`, 450 triangles each), all CC BY 4.0. The same Mountain Trees hold two pines and a juniper, which are
in the catalogue and drawn only when a recording names them: a conifer says so by naming one
(`jagobo-tree-pine-a`, `jagobo-tree-pine-b`, `jagobo-tree-juniper`). They have six metres of bare
trunk, as inside a wood; at the edge of one, `dari-tree-pine-edge` and `dari-tree-fir-edge` have branches down to the ground: the pine and the fir of
Dari's "Coniferous Forest Assets Pack" (`dari-coniferous-forest/`, CC BY 4.0), without the bare foot of their trunks, under 2 000 triangles each. In a plantation, `maksim-batyrev-pine-scots-a` to `-d`: slender bare trunks under high crowns, of
Maksim Batyrev's "Scots Pine Trees Set" (`maksim-batyrev-scots-pines/`, CC BY 4.0), 1 600 to 2 500 triangles each. The bush of the
first collection is a `shrub` of the catalogue, drawn by nobody until a recording names it.

Four shrubs of PlantCatalog's "Realistic HD Rosemary willow" series (`plantcatalog-rosemary-willow/`, CC BY 4.0) are `shrub`s of the
catalogue too, drawn only when a recording names them: two in leaf (`…-summer-7`, about a metre wide and 0.9 m high, and `…-summer-27`)
and two leafless (`…-winter-69`, `…-winter-70`). A willow of the Alps stands in for a shrub of the same port, Socorro's greasewood:
the right size and habit, not the species. `scripts/build-plant-catalog-shrubs.ts` takes each from 35 000 to 76 000 triangles to
3 000 to 6 000, the leaves cut out. Their leaves and their wood each take a colour (`foliageColor`, `barkColor`), which multiplies the
picture's own: white keeps it, a near black chars the wood of a burnt shrub.

Each collection was one scene of a few trees (11 and 14 MB for the first two): `scripts/build-realistic-trees.ts` splits it into
one file per tree, simplified to a few thousand triangles, with 256 px bark and 512 px leaf sheets, the leaves
cut out rather than blended. A tree is fitted to its stated height, not to its footprint. Two bare trunks of the
second collection (a pine and a juniper snag) are not kept.

### The plants of a field

A `crop` is a piece of a field, 272 plants in one mesh, and its model is ONE plant (see `src/render3d/CropPlants.ts`): one unit high, its first
vertex over its foot, one picture with an alpha channel. A recording names it (`"model": {"id": "meanelephant9598-lavender-tuft"}`); without one the
plants are domes of the piece's `color`. `scripts/build-crop-plants.mjs` makes such a plant out of a detailed model by picturing it on a few cards:
a model of any weight does, provided it shows a whole plant.
