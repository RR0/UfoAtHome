/** The words of the panel of the maps a recording brings (see MapsPanel, ObserverMaps). */
export interface MapsMessages {
  sourcesTitle: string
  sourcesHint: string
  sources: string
  addSource: string
  removeSource: string
  noSource: string
  /** The name a source starts with; {n} is its number. */
  newSource: string
  name: string
  period: string
  tiles: string
  tilesHint: string
  maxZoom: string
  credit: string
  creditUrl: string
  /** The box that has the witness's map open on this source. */
  shown: string
  /** The address typed is not one of a tile. */
  badTiles: string
  /** The source did not answer when its map was to be kept. */
  unreachable: string
  imagesTitle: string
  imagesHint: string
  images: string
  addImage: string
  removeImage: string
  noImage: string
  /** Why none can be added: the recording says of no place. */
  noPlace: string
  /** What an image without a title is called; {n} is its number. */
  newImage: string
  title: string
  file: string
  lat: string
  lng: string
  width: string
  heading: string
  opacity: string
  place: string
  placeHint: string
}
