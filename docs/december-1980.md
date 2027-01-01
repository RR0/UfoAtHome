# December 1980 demo terrain

## Cash–Landrum

The three observer maps share one frozen [USGS Huffman sheet](https://prd-tnm.s3.amazonaws.com/StagedProducts/Maps/HistoricalTopo/PDF/TX/24000/TX_Huffman_110888_1960_24000_geo.pdf) at 1:24,000. The 1980 revision of the 1960 sheet used 1977 aerial photographs. Esri raster 146134 is the 1980 printing. Its extent is the union of the three fitted maps. The road position in each account remains an estimate. The sheet supplies the observer map only.

## Rendlesham

The [1970s Ordnance Survey map](https://avalonlibrary.net/Rendlesham_Forest_incident_1980/Maps/Rendlesham%20resources%20-%20maps%20-%20Koi%20as%20at%202018%2012.pdf#page=49) shows the forest rides and field edge. The [Forestry Commission planting plan](https://avalonlibrary.net/Rendlesham_Forest_incident_1980/Maps/Rendlesham%20resources%20-%20maps%20-%20Koi%20as%20at%202018%2012.pdf#page=67) includes later planting. Following the interpretation by Ian Ridpath quoted on page 5 of Isaac Koi’s collection, we treat 150e as young Corsican pine planted in 1975 and 145 as mature woodland before subsequent felling. Tree heights, spacing and the 3 m dirt tracks are modelling assumptions.

The polygons and polylines in `public/demo-data/rendlesham-1980.svg` record the estimated outlines in metres east and north from British National Grid TM 360 490. The SVG transform accounts for grid convergence and the local scale of the player. The registration uses the kilometre grid, Folly House and the field boundary. Allow tens of metres of uncertainty.

The same outlines modify each 10 m woodland grid in the five imagery archives. At cell centres the dark green areas carry tall canopy. The light green plantation, ochre field and a 6 m buffer on either side of the rides exclude tall canopy. The near trees in the walk through 150e are saplings. Individual trees within 3 m of a track are omitted. Each alternate reading shares its witness’s terrain. The modern ground photographs, elevation, surrounding road survey and Sentinel-2 cover outside the reconstruction remain in use. These layers cannot determine whether a particular light was visible in December 1980.

East of Capel Green, the outline of Water Wood and the adjacent open ground follow page 49. The second Halt position is a proposed location near the meadow edge. No planting date is inferred for Water Wood.
