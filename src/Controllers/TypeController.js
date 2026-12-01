import { TypeBrowser } from "../Models/TypeBrowser.js";

export class TypeController {
  constructor(api, typeView, pokemonController, browser = new TypeBrowser()) {
    this.api = api;
    this.typeView = typeView;
    this.pokemonController = pokemonController;
    this.browser = browser;
    this.requestId = 0;
    this.retry = null;
  }

  async init() {
    this.typeView.onSelectType((type) => this.selectType(type));
    this.typeView.onSelectPokemon((name) => this.pokemonController.search(name));
    this.typeView.onPrevious(() => this.changePage(() => this.browser.previous()));
    this.typeView.onNext(() => this.changePage(() => this.browser.next()));
    this.typeView.onRetry(() => this.retry?.());
    await this.loadTypes();
  }

  async loadTypes() {
    this.retry = () => this.loadTypes();
    this.typeView.showMessage("Types laden...");

    try {
      const data = await this.api.type.list({ limit: 100 });
      const nonPokemonTypes = ["shadow", "unknown", "stellar"];
      const names = data.results
        .map((type) => type.name)
        .filter((name) => !nonPokemonTypes.includes(name));
      this.typeView.renderTypes(names);
      this.typeView.clear();
    } catch {
      this.typeView.showMessage("Types laden is niet gelukt.", { retry: true });
    }
  }

  async selectType(type) {
    const requestId = ++this.requestId;
    this.browser.clear();

    if (!type) {
      this.typeView.clear();
      return;
    }

    this.retry = () => this.selectType(type);
    this.typeView.showMessage(`Pokémon van type ${type} laden...`);

    try {
      const data = await this.api.type.get(type);
      // Een nieuwere keuze heeft dit antwoord ingehaald.
      if (requestId !== this.requestId) return;

      this.browser.setType(type, data.pokemon.map((entry) => entry.pokemon.name));
      this.renderPage();
    } catch {
      if (requestId !== this.requestId) return;
      this.typeView.showMessage("Pokémon laden is niet gelukt.", { retry: true });
    }
  }

  changePage(change) {
    change();
    this.renderPage();
  }

  renderPage() {
    if (this.browser.names.length === 0) {
      this.typeView.showMessage("Geen Pokémon gevonden voor dit type.");
      return;
    }
    this.typeView.renderPage(this.browser);
  }
}
