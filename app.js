import { PokeAPI } from "./src/Services/pokeapi.js";
import { TeamStorage } from "./src/Services/TeamStorage.js";
import { ThemeStorage } from "./src/Services/ThemeStorage.js";
import { SearchView } from "./src/views/SearchView.js";
import { DetailView } from "./src/views/DetailView.js";
import { TeamView } from "./src/views/TeamView.js";
import { CompareView } from "./src/views/CompareView.js";
import { ThemeView } from "./src/views/ThemeView.js";
import { TypeView } from "./src/views/TypeView.js";
import { TeamController } from "./src/Controllers/TeamController.js";
import { PokemonController } from "./src/Controllers/PokemonController.js";
import { ThemeController } from "./src/Controllers/ThemeController.js";
import { TypeController } from "./src/Controllers/TypeController.js";

const api = new PokeAPI();
// Dit endpoint is bekend, dus het formulier hoeft niet op API-initialisatie te wachten.
api.register("pokemon", `${api.baseUrl}pokemon/`);
api.register("type", `${api.baseUrl}type/`);
const storages = {
  "team-a": new TeamStorage("pokemonTeamBuilder.team.v1"),
  "team-b": new TeamStorage("pokemonTeamBuilder.teamB.v1"),
};

const teamController = new TeamController(storages, new TeamView(), new CompareView());
const themeController = new ThemeController(new ThemeStorage(), new ThemeView());
const pokemonController = new PokemonController(
  api,
  new SearchView(),
  new DetailView(),
  teamController,
  themeController
);
const typeController = new TypeController(api, new TypeView(), pokemonController);

teamController.onOpenMember((pokemon) => pokemonController.showPokemon(pokemon));
teamController.init();
themeController.init();
pokemonController.init();
typeController.init();
