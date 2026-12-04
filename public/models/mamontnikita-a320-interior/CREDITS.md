# Airbus A320, cabin

`cabin.glb` is made from "A320 interior" (https://sketchfab.com/3d-models/a320-interior-86ce43c9256148b4a4c86040c92dd4d6) by mamont nikita
(https://sketchfab.com/mamontnikita62), licensed under Creative Commons Attribution 4.0 International (CC BY 4.0): see
https://creativecommons.org/licenses/by/4.0/.

Changes (`scripts/extract-a320-interior.py`): scaled from inches to metres, turned so that its nose is towards -z, centred on its box with
its lowest point on y = 0; its windows declared clear glass (KHR_materials_transmission) instead of a grey film half opaque; the edges the
file also gives as lines left out, with the second set of texture coordinates no material reads. No vertex is moved.

The file is drawn in inches: its windows are 20.7 in apart where an A320's frames are 21 in, its span is 34.6 m where an A320's is 34.1 m.
Its fuselage, 42.9 m long, is an A321's length more than an A320's (37.6 m), and its economy seats are 1.05 m apart: that is the model's.

What the catalogue says of its inside (`cabin` in public/models/index.json) is read off the file, around the window seat on each side of the
last row ahead of the wing (from it, what a window shows below the horizon is the country, not the wing): the cabin as one room, from its
first window to its last, between its windows, from its floor to its ceiling; the three windows nearest the eye as flat quads (each 0.28 m
wide and 0.49 m high, its top leaning 16 degrees inwards); the eye 0.37 m from the glass, 1.21 m above the cabin floor, 0.18 m ahead of
the seat back (SUPPOSED: a seated adult's eye, 0.79 m over a cushion 0.45 m high, leaning a little towards the window).
Its albedo, 0.5, is the mean of its materials' base colours over the cabin, each as much as its surface there.
