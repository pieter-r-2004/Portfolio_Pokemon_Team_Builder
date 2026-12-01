export class TypeView {
  constructor() {
    this.select = document.getElementById("type-select");
    this.container = document.getElementById("type-results");
  }

  onSelectType(handler) {
    this.select.addEventListener("change", () => handler(this.select.value));
  }

  onSelectPokemon(handler) {
    this.container.addEventListener("click", (event) => {
      const name = event.target.dataset.pokemon;
      if (name) handler(name);
    });
  }

  onPrevious(handler) {
    this.onAction("previous", handler);
  }

  onNext(handler) {
    this.onAction("next", handler);
  }

  onRetry(handler) {
    this.onAction("retry", handler);
  }

  onAction(action, handler) {
    this.container.addEventListener("click", (event) => {
      if (event.target.dataset.action === action) handler();
    });
  }

  renderTypes(names) {
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Kies een type";
    const options = names.map((name) => {
      const option = document.createElement("option");
      option.value = name;
      option.textContent = name;
      return option;
    });
    this.select.replaceChildren(placeholder, ...options);
  }

  clear() {
    this.select.value = "";
    this.container.replaceChildren();
  }

  showMessage(message, { retry = false } = {}) {
    const text = document.createElement("p");
    text.textContent = message;
    this.container.replaceChildren(text);

    if (retry) {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.action = "retry";
      button.textContent = "Opnieuw proberen";
      this.container.append(button);
    }
  }

  renderPage(browser) {
    const list = document.createElement("ul");
    for (const name of browser.items) {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.pokemon = name;
      button.textContent = name;
      item.append(button);
      list.append(item);
    }

    const previous = document.createElement("button");
    previous.type = "button";
    previous.dataset.action = "previous";
    previous.textContent = "Vorige";
    previous.disabled = !browser.hasPrevious;

    const status = document.createElement("span");
    status.textContent = `Pagina ${browser.page + 1} van ${browser.pageCount}`;

    const next = document.createElement("button");
    next.type = "button";
    next.dataset.action = "next";
    next.textContent = "Volgende";
    next.disabled = !browser.hasNext;

    const pager = document.createElement("nav");
    pager.setAttribute("aria-label", "Pagina's");
    pager.append(previous, status, next);

    this.container.replaceChildren(list, pager);
  }
}
