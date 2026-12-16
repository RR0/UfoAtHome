# Ferguson TE20 tractor

`tractor.glb` is made from "Old tractor - Ferguson TE20" (https://sketchfab.com/3d-models/old-tractor-ferguson-te20-604cb70b362846ba8a3e835bff65ae7b)
by Fredrik Johansen (https://sketchfab.com/kird3rf), licensed under Creative Commons Attribution 4.0 International (CC BY 4.0): see
https://creativecommons.org/licenses/by/4.0/. `tractor.glb` is under the same licence.

Changes (`scripts/extract-ferguson-te20.py`, then `scripts/GlbSimplifier.ts`): scaled so that its wheelbase is the TE20's 1.77 m, turned
so that its front is towards -z, centred on its box with the wheels on y = 0; its tangents and the headlights' black emissive texture
dropped, its textures reduced to 1024 px at most, its triangles thinned from 206,000 to about 91,000 (meshoptimizer).
