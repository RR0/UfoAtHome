# Pontiac GTO, 1965

`car.glb` is made from "1965 Pontiac GTO" (https://sketchfab.com/3d-models/1965-pontiac-gto-b70ebfcb415146c7b8442ea2877af7ad) by
Ddiaz Design (https://sketchfab.com/ddiaz-design), licensed under Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International
(CC BY-NC-SA 4.0): see https://creativecommons.org/licenses/by-nc-sa/4.0/. `car.glb` is under the same licence.

Changes (`scripts/extract-pontiac-gto.py`): scaled to the GTO's real length (5.243 m), turned so that its front is towards -z, centred on
its box with the wheels on y = 0; its windows declared clear glass (KHR_materials_transmission) instead of a black film a quarter opaque.
Its two doors are
cut out of the body along the shut lines of its panels and hung on their hinges, so that they open. No vertex is moved.

What the catalogue says of its inside (`cabin` in public/models/index.json: the box, the six windows as flat quads, the eye at each seat)
is read off the file: the windows' triangles grouped by the side they face; the driver's eye 0.38 m left of the middle, 1.15 m above the
ground, 0.05 m ahead of the centre of the box, over the front bench (SUPPOSED from the bench's and the headliner's heights).
