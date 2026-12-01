export class DetailView {
  constructor() {
    this.detail = document.getElementById("detail");
    this.teamName = "Team A";
  }

  setTeamName(name) {
    this.teamName = name;
    const button = this.detail.querySelector('[data-action="add-to-team"]');
    if (button) button.textContent = `Toevoegen aan ${name}`;
  }

  clear() {
    this.detail.replaceChildren();
  }

  onSelectVariety(handler) {
    this.detail.addEventListener("change", (event) => {
      if (event.target.id === "pokemon-variety") handler(event.target.value);
    });
  }

  onAddToTeam(handler) {
    this.detail.addEventListener("click", (event) => {
      if (event.target.dataset.action === "add-to-team") handler();
    });
  }

  renderVarieties(pokemon, card) {
    const heading = document.createElement("h4");
    heading.textContent = "Andere vormen";
    card.append(heading);

    if (pokemon.varieties === null || pokemon.varieties.length <= 1) {
      const message = document.createElement("p");
      message.textContent = pokemon.varieties === null
        ? "Andere vormen konden niet worden geladen. Probeer opnieuw te zoeken."
        : "Geen andere vormen beschikbaar.";
      card.append(message);
      return;
    }

    const label = document.createElement("label");
    label.htmlFor = "pokemon-variety";
    label.textContent = "Vorm: ";
    const select = document.createElement("select");
    select.id = "pokemon-variety";
    for (const variety of pokemon.varieties) {
      const option = document.createElement("option");
      option.value = variety.name;
      option.textContent = variety.name.replaceAll("-", " ") + (variety.isDefault ? " (standaard)" : "");
      select.append(option);
    }
    select.value = pokemon.name;
    card.append(label, select);
  }

  render(pokemon) {
    const card = document.createElement("article");
    const title = document.createElement("h3");
    title.textContent = `#${pokemon.id} ${pokemon.name}`;
    card.append(title);

    const info = {
      Type: pokemon.types.join(", ") || "Onbekend",
      Vaardigheden: pokemon.abilities.join(", ") || "Onbekend",
      Variant: `${pokemon.isShiny ? "shiny" : "normaal"}${pokemon.isFemale ? ", vrouwelijk" : ""}`,
    };
    for (const [label, value] of Object.entries(info)) {
      const line = document.createElement("p");
      line.textContent = `${label}: ${value}`;
      card.append(line);
    }

    const stats = {
      HP: pokemon.stats.hp,
      Aanval: pokemon.stats.attack,
      Verdediging: pokemon.stats.defense,
      Snelheid: pokemon.stats.speed,
    };
    const list = document.createElement("dl");
    for (const [label, value] of Object.entries(stats)) {
      const name = document.createElement("dt");
      const number = document.createElement("dd");
      name.textContent = label;
      number.textContent = value ?? "Onbekend";
      list.append(name, number);
    }
    card.append(list);

    const addButton = document.createElement("button");
    addButton.type = "button";
    addButton.dataset.action = "add-to-team";
    addButton.textContent = `Toevoegen aan ${this.teamName}`;
    card.append(addButton);

    this.renderVarieties(pokemon, card);
    this.detail.replaceChildren(card);
  }
}
