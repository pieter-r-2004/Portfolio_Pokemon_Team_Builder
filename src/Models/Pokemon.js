export class Pokemon {
  constructor({
    id, name, sprite, types, abilities, stats,
    sprites = {}, isShiny = false, isFemale = false, varieties = [],
    memberId = null,
  }) {
    this.id = id;
    this.memberId = memberId;
    this.name = name;
    this.sprite = sprite;
    this.types = types;
    this.abilities = abilities;
    this.stats = stats;
    this.sprites = sprites;
    this.isShiny = isShiny;
    this.isFemale = isFemale;
    this.varieties = varieties;
  }

  setVarieties(varieties) {
    this.varieties = varieties.map((variety) => ({
      name: variety.pokemon.name,
      isDefault: variety.is_default,
    }));
  }

  getSprite(shiny = this.isShiny, female = this.isFemale) {
    if (female) {
      return (shiny ? this.sprites.shinyFemale : this.sprites.female) ?? null;
    }
    return (shiny ? this.sprites.shiny : this.sprite) ?? null;
  }

  toggleShiny() {
    if (this.getSprite(!this.isShiny, this.isFemale)) {
      this.isShiny = !this.isShiny;
    }
  }

  toggleGender() {
    if (this.getSprite(this.isShiny, !this.isFemale)) {
      this.isFemale = !this.isFemale;
    }
  }

  /** Losse kopie, zodat een team niet meeverandert met de Pokemon in de zoekweergave. */
  clone() {
    return Pokemon.fromJSON(structuredClone({ ...this }));
  }

  /** Bouwt een Pokemon uit het ruwe PokéAPI-antwoord. */
  static fromApi(data) {
    const stats = Array.isArray(data.stats) ? data.stats : [];
    const stat = (name) => {
      const value = stats.find((s) => s?.stat?.name === name)?.base_stat;
      return Number.isFinite(value) ? value : null;
    };

    return new Pokemon({
      id: data.id,
      name: data.name,
      sprite:
        data.sprites?.other?.["official-artwork"]?.front_default ??
        data.sprites?.front_default ??
        null,
      sprites: {
        shiny:
          data.sprites?.other?.["official-artwork"]?.front_shiny ??
          data.sprites?.front_shiny ?? null,
        female:
          data.sprites?.other?.home?.front_female ??
          data.sprites?.front_female ?? null,
        shinyFemale:
          data.sprites?.other?.home?.front_shiny_female ??
          data.sprites?.front_shiny_female ?? null,
      },
      types: (Array.isArray(data.types) ? data.types : [])
        .map((t) => t?.type?.name)
        .filter((name) => typeof name === "string" && name.trim()),
      abilities: (Array.isArray(data.abilities) ? data.abilities : [])
        .map((a) => a?.ability?.name)
        .filter((name) => typeof name === "string" && name.trim()),
      stats: {
        hp: stat("hp"),
        attack: stat("attack"),
        defense: stat("defense"),
        speed: stat("speed"),
      },
    });
  }

  /** Bouwt een Pokemon uit een object dat uit localStorage komt. */
  static fromJSON(json) {
    return new Pokemon(json);
  }
}
