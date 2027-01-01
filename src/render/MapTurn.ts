/**
 * A map turned so that an azimuth other than north is up.
 *
 * About its own middle, which a turn leaves where it is: what the map shows (see ObserverMapView) is stated as if north were up, and this
 * is the one place where the two meet. In fractions of the map's width and height, from its left and top edges.
 */
export class MapTurn {
  static readonly NORTH_UP = new MapTurn(0)

  private readonly cos: number
  private readonly sin: number

  /**
   * @param upDeg The azimuth that is up, degrees clockwise from north.
   * @param aspect The map's width over its height: what is turned is the ground, not the fractions.
   */
  constructor(readonly upDeg: number, readonly aspect = 1) {
    this.cos = Math.cos(upDeg * Math.PI / 180)
    this.sin = Math.sin(upDeg * Math.PI / 180)
  }

  /** What is drawn at `x`, `y` when north is up, once the map is turned. */
  shown(x: number, y: number): { x: number, y: number } {
    const turned = this.shownBy(x - 0.5, y - 0.5)
    return { x: turned.x + 0.5, y: turned.y + 0.5 }
  }

  /** Where what is shown at `x`, `y` is when north is up. */
  stated(x: number, y: number): { x: number, y: number } {
    const turned = this.statedBy(x - 0.5, y - 0.5)
    return { x: turned.x + 0.5, y: turned.y + 0.5 }
  }

  /** The same of a move rather than a place. */
  shownBy(dx: number, dy: number): { x: number, y: number } {
    return { x: dx * this.cos + dy * this.sin / this.aspect, y: dy * this.cos - dx * this.aspect * this.sin }
  }

  statedBy(dx: number, dy: number): { x: number, y: number } {
    return { x: dx * this.cos - dy * this.sin / this.aspect, y: dy * this.cos + dx * this.aspect * this.sin }
  }
}
