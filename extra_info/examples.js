import { PokeAPI } from "../src/Services/pokeapi.js";

// Run this file in your terminal with Node.js 22 or newer:
// node examples.js
// You need an internet connection because the examples read from PokéAPI.
// `await` waits for the API response before we print or use its data.

async function runExamples() {
  // Initialize once. This discovers the endpoints, such as pokemon and type.
  const api = await new PokeAPI().init();

  console.log("\n1. Available API endpoints");
  console.log(api.endpoints());

  // GET one Pokémon by name. The result is an object with its full details.
  console.log("\n2. Get a Pokémon by name");
  const pikachu = await api.pokemon.get("pikachu");
  console.log(pikachu);

  // Pick useful fields from the response instead of printing the whole object.
  console.log("Pikachu's name:", pikachu.name);
  console.log("Pikachu's ID:", pikachu.id);
  console.log("Pikachu's types:", pikachu.types.map(entry => entry.type.name));
  console.table(pikachu.stats.map(entry => ({
    stat: entry.stat.name,
    value: entry.base_stat
  })));

  // IDs also work: Pokémon #1 is Bulbasaur.
  console.log("\n3. Get a Pokémon by ID");
  const bulbasaur = await api.pokemon.get(1);
  console.log({ id: bulbasaur.id, name: bulbasaur.name });

  // list() returns a page object, not an array of full Pokémon details.
  // Its `results` array contains references: { name, url }.
  // `limit` sets the page size; `offset` sets how many entries to skip.
  console.log("\n4. List the first five Pokémon");
  const firstPage = await api.pokemon.list({ limit: 5, offset: 0 });
  console.log("Total Pokémon available:", firstPage.count);
  console.table(firstPage.results);
  console.log("Names only:", firstPage.results.map(pokemon => pokemon.name));

  console.log("\n5. Get the next page");
  const secondPage = await api.pokemon.list({ limit: 5, offset: 5 });
  console.table(secondPage.results);

  // A reference's URL points to its full details. Fetch just this small page.
  // The second argument limits how many requests run at the same time.
  console.log("\n6. Fetch details for several Pokémon");
  const pokemonDetails = await api.fetchMany(
    firstPage.results.map(pokemon => pokemon.url),
    2
  );
  console.table(pokemonDetails.map(pokemon => ({
    id: pokemon.id,
    name: pokemon.name,
    types: pokemon.types.map(entry => entry.type.name).join(", ")
  })));

  // Other endpoints use the same get() and list() methods.
  console.log("\n7. Get a type and an ability");
  const electric = await api.type.get("electric");
  console.log("Electric type is strong against:",
    electric.damage_relations.double_damage_to.map(type => type.name)
  );
  const staticAbility = await api.ability.get("static");
  console.log("Ability:", staticAbility.name);
  console.log("Pokémon with this ability:",
    staticAbility.pokemon.map(entry => entry.pokemon.name)
  );

  // API names with hyphens become camelCase properties on this client.
  // api.pokemonSpecies and api.resource("pokemon-species") access the same resource.
  console.log("\n8. Follow related data using its URL");
  const species = await api.request(pikachu.species.url);
  console.log("Species:", species.name);
  console.log("Legendary:", species.is_legendary);
  const sameSpecies = await api.resource("pokemon-species").get("pikachu");
  console.log("Species accessed by endpoint name:", sameSpecies.name);

  // allRefs() follows every page, but only retrieves names and URLs.
  // all() also downloads every entry's full details, so it makes many more requests.
  console.log("\n9. Get every Pokémon name and count resources");
  const references = await api.pokemon.allRefs({ pageSize: 200 });
  const names = references.map(pokemon => pokemon.name);
  console.log("Number of Pokémon references:", names.length);
  console.log("First ten names:", names.slice(0, 10));
  console.log("Number of abilities:", await api.ability.count());

  // Optional: uncomment to download full details from a smaller endpoint.
  // const generations = await api.generation.all({ concurrency: 2 });
  // console.table(generations.map(generation => ({
  //   id: generation.id,
  //   name: generation.name
  // })));

  console.log("\n10. Find where a Pokémon can be encountered");
  const encounters = await api.pokemonEncounters("pikachu");
  console.log("Encounter locations:",
    encounters.map(encounter => encounter.location_area.name)
  );

  // Requests are cached by default. Asking for the same URL again reuses its data.
  // api.clearCache() empties that cache so future requests fetch fresh data.
  // Use new PokeAPI({ cache: false }) if you want to disable caching.

  // Handle a failed request with try/catch so it does not stop the script.
  console.log("\n11. Handle a Pokémon that does not exist");
  try {
    const missingPokemon = await api.pokemon.get("this-pokemon-does-not-exist");
    console.log(missingPokemon);
  } catch (error) {
    console.error("Expected error for an invalid name:", error.message);
  }
}

// This catches unexpected failures, such as losing your internet connection.
runExamples().catch(error => {
  console.error("Could not run the API examples:", error.message);
  process.exitCode = 1;
});
