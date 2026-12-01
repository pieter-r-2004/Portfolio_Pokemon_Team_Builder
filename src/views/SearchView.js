export class SearchView {
  static PLACEHOLDER_IMAGE = new URL("../../public/images/missingno.png", import.meta.url).href;

  constructor() {
    this.form = document.getElementById("search-form");
    this.input = document.getElementById("search-input");
    this.button = this.form.querySelector("button");
    this.results = document.getElementById("results");
  }

  onSearch(handler) {
    // Ook lege invoer moet de controller bereiken om een oude zoekopdracht te vervangen.
    this.form.noValidate = true;
    this.form.addEventListener("submit", (event) => {
      event.preventDefault();
      handler(this.input.value);
    });
  }

  onToggleShiny(handler) {
    this.results.addEventListener("click", (event) => {
      if (event.target.dataset.action === "shiny") handler();
    });
  }

  onToggleGender(handler) {
    this.results.addEventListener("click", (event) => {
      if (event.target.dataset.action === "gender") handler();
    });
  }

  setLoading(isLoading) {
    this.form.setAttribute("aria-busy", String(isLoading));
    this.button.textContent = isLoading ? "Zoek opnieuw" : "Zoek";
  }

  showMessage(message) {
    this.results.textContent = message;
  }

  createImage(pokemon) {
    const image = document.createElement("img");
    const sprite = pokemon.getSprite();
    const placeholderAlt = `Geen afbeelding beschikbaar voor ${pokemon.name}; MissingNo.`;
    image.src = sprite || SearchView.PLACEHOLDER_IMAGE;
    image.alt = sprite ? pokemon.name : placeholderAlt;
    image.width = 120;
    image.height = 120;
    image.addEventListener("error", () => {
      image.src = SearchView.PLACEHOLDER_IMAGE;
      image.alt = placeholderAlt;
    }, { once: true });
    return image;
  }

  render(pokemon) {
    const card = document.createElement("article");
    const title = document.createElement("h3");
    title.textContent = `#${pokemon.id} ${pokemon.name}`;
    card.append(title);

    card.append(this.createImage(pokemon));

    const types = document.createElement("p");
    types.textContent = `Type: ${pokemon.types.join(", ") || "Onbekend"}`;
    card.append(types);

    const shinyButton = document.createElement("button");
    shinyButton.type = "button";
    shinyButton.dataset.action = "shiny";
    shinyButton.textContent = `Shiny: ${pokemon.isShiny ? "aan" : "uit"}`;
    shinyButton.setAttribute("aria-pressed", String(pokemon.isShiny));
    shinyButton.disabled = !pokemon.getSprite(!pokemon.isShiny, pokemon.isFemale);

    let gender = "standaard";
    if (pokemon.sprites.female || pokemon.sprites.shinyFemale) {
      gender = pokemon.isFemale ? "vrouwelijk" : "mannelijk";
    }
    const genderButton = document.createElement("button");
    genderButton.type = "button";
    genderButton.dataset.action = "gender";
    genderButton.textContent = `Geslacht: ${gender}`;
    genderButton.setAttribute("aria-pressed", String(pokemon.isFemale));
    genderButton.disabled = !pokemon.getSprite(pokemon.isShiny, !pokemon.isFemale);
    card.append(shinyButton, genderButton);

    if (!pokemon.getSprite(pokemon.isShiny, true)) {
      const note = document.createElement("p");
      note.textContent = "Geen aparte vrouwelijke afbeelding beschikbaar voor deze variant.";
      card.append(note);
    }
    this.results.replaceChildren(card);
  }
}
