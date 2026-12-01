import { Pokemon } from "../Models/Pokemon.js";

export class PokemonController {
  constructor(api, searchView, detailView, teamController, themeController) {
    this.api = api;
    this.searchView = searchView;
    this.detailView = detailView;
    this.teamController = teamController;
    this.themeController = themeController;
    this.isSearching = false;
    this.searchId = 0;
    this.pokemon = null;
  }

  init() {
    if (this.teamController) {
      this.detailView.setTeamName(this.teamController.activeTeam.name);
      this.teamController.onActiveTeamChange((team) => this.detailView.setTeamName(team.name));
    }
    this.searchView.onSearch((query) => this.search(query));
    this.searchView.onToggleShiny(() => this.toggleShiny());
    this.searchView.onToggleGender(() => this.toggleGender());
    this.detailView.onSelectVariety((name) => this.search(name));
    this.detailView.onAddToTeam(() => this.addToTeam());
  }

  toggleShiny() {
    if (!this.pokemon || this.isSearching) return;
    this.pokemon.toggleShiny();
    this.renderPokemon();
  }

  toggleGender() {
    if (!this.pokemon || this.isSearching) return;
    this.pokemon.toggleGender();
    this.renderPokemon();
  }

  /** Toont een Pokemon die al geladen is, bijvoorbeeld uit het team, zonder API-verzoek. */
  showPokemon(pokemon) {
    // Een lopende zoekopdracht mag deze keuze niet meer overschrijven.
    this.searchId += 1;
    this.isSearching = false;
    this.searchView.setLoading(false);
    this.pokemon = pokemon;
    this.renderPokemon();
  }

  addToTeam() {
    if (!this.pokemon || this.isSearching) return;
    this.teamController.addPokemon(this.pokemon);
  }

  renderPokemon() {
    this.searchView.render(this.pokemon);
    this.detailView.render(this.pokemon);
    this.themeController.showPokemon(this.pokemon);
  }

  async search(query) {
    const searchId = ++this.searchId;
    this.isSearching = false;
    this.searchView.setLoading(false);
    this.pokemon = null;
    this.detailView.clear();

    const nameOrId = query.trim().toLowerCase();
    if (!nameOrId) {
      this.searchView.showMessage("Vul een naam of nummer in.");
      return;
    }

    const number = Number(nameOrId);
    if (!Number.isNaN(number) && (!Number.isSafeInteger(number) || number < 1)) {
      this.searchView.showMessage("Vul een heel Pokémon-nummer vanaf 1 in.");
      return;
    }

    this.isSearching = true;
    this.searchView.setLoading(true);
    this.searchView.showMessage("Pokémon zoeken...");

    try {
      const data = await this.api.pokemon.get(nameOrId);
      if (searchId !== this.searchId) return;
      const pokemon = Pokemon.fromApi(data);

      try {
        const species = await this.api.request(data.species.url);
        pokemon.setVarieties(species.varieties);
      } catch {
        // De Pokémon blijft bruikbaar als alleen de vormenlijst niet kan laden.
        pokemon.varieties = null;
      }

      if (searchId !== this.searchId) return;
      this.pokemon = pokemon;
      this.renderPokemon();
    } catch (error) {
      if (searchId !== this.searchId) return;
      const message = error.message.startsWith("PokéAPI 404:")
        ? "Pokémon niet gevonden. Controleer de naam of het nummer."
        : "Zoeken is niet gelukt. Controleer je internetverbinding en probeer opnieuw.";
      this.searchView.showMessage(message);
    } finally {
      // Alleen de nieuwste zoekopdracht mag de laadstatus aanpassen.
      if (searchId === this.searchId) {
        this.isSearching = false;
        this.searchView.setLoading(false);
      }
    }
  }
}
