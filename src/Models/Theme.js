export const TYPE_COLORS = {
  normal: "#a8a878",
  fire: "#f08030",
  water: "#6890f0",
  electric: "#f8d030",
  grass: "#78c850",
  ice: "#98d8d8",
  fighting: "#c03028",
  poison: "#a040a0",
  ground: "#e0c068",
  flying: "#a890f0",
  psychic: "#f85888",
  bug: "#a8b820",
  rock: "#b8a038",
  ghost: "#705898",
  dragon: "#7038f8",
  dark: "#705848",
  steel: "#b8b8d0",
  fairy: "#ee99ac",
};

export const DEFAULT_COLORS = ["#9bbc0f", "#9bbc0f"];

export class Theme {
  constructor({ locked = false } = {}) {
    this.locked = locked;
    this.types = [];
  }

  setTypes(types) {
    this.types = types;
  }

  toggleLock() {
    this.locked = !this.locked;
  }

  /** Twee kleuren voor de achtergrond: één per type, of de standaard als het thema vastzit. */
  get colors() {
    if (this.locked) return DEFAULT_COLORS;
    const colors = this.types
      .map((type) => TYPE_COLORS[type])
      .filter(Boolean)
      .slice(0, 2);
    if (colors.length === 0) return DEFAULT_COLORS;
    // Eén type: beide helften krijgen dezelfde kleur.
    return colors.length === 1 ? [colors[0], colors[0]] : colors;
  }
}
