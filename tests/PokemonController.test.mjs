import assert from "node:assert/strict";
import test from "node:test";
import { Pokemon } from "../src/Models/Pokemon.js";
import { PokemonController } from "../src/Controllers/PokemonController.js";
import { PokeAPI } from "../src/Services/pokeapi.js";

class SearchViewStub {
  message = "";
  pokemon = null;
  isLoading = false;

  showMessage(message) {
    this.message = message;
  }

  setLoading(isLoading) {
    this.isLoading = isLoading;
  }

  render(pokemon) {
    this.pokemon = pokemon;
    this.message = "";
  }
}

class DetailViewStub {
  pokemon = null;

  clear() {
    this.pokemon = null;
  }

  render(pokemon) {
    this.pokemon = pokemon;
  }
}

class ThemeControllerStub {
  showPokemon(pokemon) {
    this.pokemon = pokemon;
  }
}

for (const query of ["0", "  0  ", "-1", " -25 ", "1.5", "0.5", ".5", "1e-1"]) {
  test(`search rejects ${JSON.stringify(query)} without an API request`, async (t) => {
    const fetchMock = t.mock.method(globalThis, "fetch", async () => {
      return new Response(null, { status: 404 });
    });
    const api = new PokeAPI();
    api.register("pokemon", `${api.baseUrl}pokemon/`);
    const view = new SearchViewStub();
    const controller = new PokemonController(api, view, new DetailViewStub(), null, new ThemeControllerStub());

    await controller.search(query);

    assert.equal(fetchMock.mock.callCount(), 0);
    assert.match(view.message, /nummer.*[1-9]/i);
    assert.equal(controller.pokemon, null);
    assert.equal(controller.isSearching, false);
    assert.equal(view.isLoading, false);
  });
}

class PendingResponse {
  constructor() {
    this.promise = new Promise((resolve) => {
      this.resolve = resolve;
    });
  }
}

class SearchFixture {
  constructor() {
    this.api = new PokeAPI();
    this.api.register("pokemon", `${this.api.baseUrl}pokemon/`);
    this.view = new SearchViewStub();
    this.details = new DetailViewStub();
    this.controller = new PokemonController(this.api, this.view, this.details, null, new ThemeControllerStub());
  }

  static response(id, name) {
    return Response.json({
      id,
      name,
      sprites: { front_default: null },
      types: [],
      abilities: [],
      stats: [],
      species: { url: `https://pokeapi.co/api/v2/pokemon-species/${id}/` },
    });
  }

  static species() {
    return Response.json({ varieties: [] });
  }
}

for (const name of ["mr-mime", "porygon-z", "deoxys-attack"]) {
  test(`hyphenated Pokémon name ${name} remains searchable`, async (t) => {
    t.mock.method(globalThis, "fetch", async (url) => url.includes("pokemon-species/")
      ? SearchFixture.species()
      : SearchFixture.response(386, name));
    const fixture = new SearchFixture();

    await fixture.controller.search(name);

    assert.equal(fixture.view.pokemon?.name, name);
    assert.equal(fixture.view.message, "");
  });
}

test("the latest search remains visible when an older Pokémon response arrives", async (t) => {
  const oldResponse = new PendingResponse();
  t.mock.method(globalThis, "fetch", async (url) => {
    if (url.endsWith("pokemon/pikachu/")) return oldResponse.promise;
    if (url.includes("pokemon-species/")) return SearchFixture.species();
    return SearchFixture.response(6, "charizard");
  });
  const fixture = new SearchFixture();

  const oldSearch = fixture.controller.search("pikachu");
  await fixture.controller.search("charizard");
  oldResponse.resolve(SearchFixture.response(25, "pikachu"));
  await oldSearch;

  assert.equal(fixture.view.pokemon?.name, "charizard");
  assert.equal(fixture.details.pokemon, fixture.view.pokemon);
  assert.equal(fixture.controller.pokemon, fixture.view.pokemon);
});

test("an older species response cannot change the latest Pokémon", async (t) => {
  const oldSpecies = new PendingResponse();
  const speciesStarted = new PendingResponse();
  t.mock.method(globalThis, "fetch", async (url) => {
    if (url.endsWith("pokemon-species/25/")) {
      speciesStarted.resolve();
      return oldSpecies.promise;
    }
    if (url.includes("pokemon-species/")) return SearchFixture.species();
    return url.endsWith("pokemon/pikachu/")
      ? SearchFixture.response(25, "pikachu")
      : SearchFixture.response(6, "charizard");
  });
  const fixture = new SearchFixture();

  const oldSearch = fixture.controller.search("pikachu");
  await speciesStarted.promise;
  await fixture.controller.search("charizard");
  oldSpecies.resolve(Response.json({
    varieties: [{ is_default: true, pokemon: { name: "pikachu" } }],
  }));
  await oldSearch;

  assert.equal(fixture.view.pokemon?.name, "charizard");
  assert.deepEqual(fixture.view.pokemon.varieties, []);
});

test("an older error cannot replace a successful newer search", async (t) => {
  const oldResponse = new PendingResponse();
  t.mock.method(globalThis, "fetch", async (url) => {
    if (url.endsWith("pokemon/pikachu/")) return oldResponse.promise;
    if (url.includes("pokemon-species/")) return SearchFixture.species();
    return SearchFixture.response(6, "charizard");
  });
  const fixture = new SearchFixture();

  const oldSearch = fixture.controller.search("pikachu");
  await fixture.controller.search("charizard");
  oldResponse.resolve(new Response(null, { status: 404 }));
  await oldSearch;

  assert.equal(fixture.view.pokemon?.name, "charizard");
  assert.equal(fixture.view.message, "");
});

test("a failed latest search is not replaced by an older success", async (t) => {
  const oldResponse = new PendingResponse();
  t.mock.method(globalThis, "fetch", async (url) => {
    if (url.endsWith("pokemon/pikachu/")) return oldResponse.promise;
    if (url.includes("pokemon-species/")) return SearchFixture.species();
    return new Response(null, { status: 404 });
  });
  const fixture = new SearchFixture();

  const oldSearch = fixture.controller.search("pikachu");
  await fixture.controller.search("does-not-exist");
  oldResponse.resolve(SearchFixture.response(25, "pikachu"));
  await oldSearch;

  assert.equal(fixture.controller.pokemon, null);
  assert.equal(fixture.view.pokemon, null);
  assert.match(fixture.view.message, /niet gevonden/i);
});

test("an older request finishing does not clear the newer loading state", async (t) => {
  const oldResponse = new PendingResponse();
  const newResponse = new PendingResponse();
  t.mock.method(globalThis, "fetch", async (url) => {
    if (url.endsWith("pokemon/pikachu/")) return oldResponse.promise;
    if (url.includes("pokemon-species/")) return SearchFixture.species();
    return newResponse.promise;
  });
  const fixture = new SearchFixture();

  const oldSearch = fixture.controller.search("pikachu");
  const newSearch = fixture.controller.search("charizard");
  oldResponse.resolve(SearchFixture.response(25, "pikachu"));
  await oldSearch;
  const wasSearching = fixture.controller.isSearching;
  const wasLoading = fixture.view.isLoading;
  newResponse.resolve(SearchFixture.response(6, "charizard"));
  await newSearch;

  assert.equal(wasSearching, true);
  assert.equal(wasLoading, true);
  assert.equal(fixture.controller.isSearching, false);
  assert.equal(fixture.view.isLoading, false);
});

for (const query of ["-1", ""]) {
  test(`a newer invalid query ${JSON.stringify(query)} supersedes an older request`, async (t) => {
    const oldResponse = new PendingResponse();
    t.mock.method(globalThis, "fetch", async (url) => {
      if (url.includes("pokemon-species/")) return SearchFixture.species();
      return oldResponse.promise;
    });
    const fixture = new SearchFixture();

    const oldSearch = fixture.controller.search("pikachu");
    await fixture.controller.search(query);
    const validationMessage = fixture.view.message;
    const stoppedLoading = !fixture.view.isLoading;
    oldResponse.resolve(SearchFixture.response(25, "pikachu"));
    await oldSearch;

    assert.equal(fixture.controller.pokemon, null);
    assert.equal(fixture.details.pokemon, null);
    assert.equal(fixture.view.pokemon, null);
    assert.equal(fixture.view.message, validationMessage);
    assert.equal(stoppedLoading, true);
  });
}

for (const query of ["25", "  PIKACHU  "]) {
  test(`search still loads ${JSON.stringify(query)}`, async (t) => {
    t.mock.method(globalThis, "fetch", async (url) => {
      if (url === "https://pokeapi.co/api/v2/pokemon-species/25/") {
        return Response.json({ varieties: [] });
      }
      assert.equal(url, `https://pokeapi.co/api/v2/pokemon/${query.trim().toLowerCase()}/`);
      return Response.json({
        id: 25,
        name: "pikachu",
        sprites: { front_default: null },
        types: [{ type: { name: "electric" } }],
        abilities: [{ ability: { name: "static" } }],
        stats: [],
        species: { url: "https://pokeapi.co/api/v2/pokemon-species/25/" },
      });
    });
    const api = new PokeAPI();
    api.register("pokemon", `${api.baseUrl}pokemon/`);
    const view = new SearchViewStub();
    const detailView = new DetailViewStub();
    const controller = new PokemonController(api, view, detailView, null, new ThemeControllerStub());

    await controller.search(query);

    assert.equal(view.pokemon?.id, 25);
    assert.equal(view.pokemon?.name, "pikachu");
    assert.equal(detailView.pokemon, view.pokemon);
    assert.equal(view.isLoading, false);
  });
}

test("showPokemon displays a loaded Pokémon without an API request", (t) => {
  const fetchMock = t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 404 }));
  const fixture = new SearchFixture();
  const pokemon = new Pokemon({
    id: 25, name: "pikachu", sprite: null, types: ["electric"], abilities: [], stats: {},
  });

  fixture.controller.showPokemon(pokemon);

  assert.equal(fetchMock.mock.callCount(), 0);
  assert.equal(fixture.view.pokemon, pokemon);
  assert.equal(fixture.details.pokemon, pokemon);
  assert.equal(fixture.controller.pokemon, pokemon);
});

test("a pending search cannot replace a Pokémon shown with showPokemon", async (t) => {
  const pending = new PendingResponse();
  t.mock.method(globalThis, "fetch", async (url) => {
    if (url.includes("pokemon-species/")) return SearchFixture.species();
    return pending.promise;
  });
  const fixture = new SearchFixture();
  const shown = new Pokemon({ id: 1, name: "bulbasaur", sprite: null, types: [], abilities: [], stats: {} });

  const search = fixture.controller.search("pikachu");
  fixture.controller.showPokemon(shown);
  pending.resolve(SearchFixture.response(25, "pikachu"));
  await search;

  assert.equal(fixture.controller.pokemon, shown);
  assert.equal(fixture.view.pokemon, shown);
  assert.equal(fixture.view.isLoading, false);
});
