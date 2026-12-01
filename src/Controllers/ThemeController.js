export class ThemeController {
  constructor(storage, themeView) {
    this.storage = storage;
    this.themeView = themeView;
    this.theme = storage.load();
  }

  init() {
    this.themeView.onToggleLock(() => this.toggleLock());
    this.render();
  }

  showPokemon(pokemon) {
    this.theme.setTypes(pokemon.types);
    this.render();
  }

  toggleLock() {
    this.theme.toggleLock();
    this.storage.save(this.theme);
    this.render();
  }

  render() {
    this.themeView.render(this.theme.colors);
    this.themeView.renderLock(this.theme.locked);
  }
}
