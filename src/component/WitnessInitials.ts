/** What a witness's mark on the map says: short enough for a mark, and telling apart the witnesses of one scene. */
export class WitnessInitials {
  private static readonly MOST = 3

  /** "Jim Penniston, security police": JP; "Le sergent Nevels, au compteur Geiger": N; "BJN, à 3,1 m": BJN; "Témoin 2": T2. */
  static of(name: string): string {
    const words = name.split(/[,:;(]/)[0].split(/[\s\u00a0-]+/).filter(word => word !== "")
    if (words.length === 1 && words[0].length <= WitnessInitials.MOST) return words[0]
    // An article that starts the name is no part of it, nor are the words of a rank or a trade.
    const named = words.filter((word, i) => /^[\p{Lu}\d]/u.test(word) && !(i === 0 && words.length > 1 && /^(le|la|les|the|el|los|las|il|lo|gli|un|une|una|an?)$/i.test(word)))
    const letters = named.map(word => /^\d+$/.test(word) ? word : word[0]).join("")
    return (letters || name.trim()[0] || "?").slice(0, WitnessInitials.MOST).toLocaleUpperCase()
  }
}
