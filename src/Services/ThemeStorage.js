import { Theme } from "../Models/Theme.js";

export class ThemeStorage {
  constructor(key = "pokemon-theme-locked") {
    this.key = key;
  }

  load() {
    try {
      return new Theme({ locked: localStorage.getItem(this.key) === "true" });
    } catch {
      return new Theme();
    }
  }

  save(theme) {
    try {
      localStorage.setItem(this.key, String(theme.locked));
    } catch {
      // Opslaan is een extraatje: het thema werkt ook zonder localStorage.
    }
  }
}
