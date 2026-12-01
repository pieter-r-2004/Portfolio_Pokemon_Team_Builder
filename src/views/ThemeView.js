export class ThemeView {
  constructor() {
    this.root = document.documentElement;
    this.lockButton = document.getElementById("theme-lock");
  }

  onToggleLock(handler) {
    this.lockButton.addEventListener("click", handler);
  }

  render([colorA, colorB]) {
    this.root.style.setProperty("--theme-a", colorA);
    this.root.style.setProperty("--theme-b", colorB);
  }

  renderLock(isLocked) {
    this.lockButton.textContent = isLocked ? "Thema: vast" : "Thema: auto";
    this.lockButton.setAttribute("aria-pressed", String(isLocked));
  }
}
