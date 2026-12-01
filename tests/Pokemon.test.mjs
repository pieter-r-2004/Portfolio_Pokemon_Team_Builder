import assert from "node:assert/strict";
import test from "node:test";
import { Pokemon } from "../src/Models/Pokemon.js";

test("missing API stats stay unknown rather than becoming zero", () => {
  const pokemon = Pokemon.fromApi({ id: 25, name: "pikachu" });

  assert.deepEqual(pokemon.stats, {
    hp: null,
    attack: null,
    defense: null,
    speed: null,
  });
});

test("genuine zero stats are preserved and incomplete entries stay unknown", () => {
  const pokemon = Pokemon.fromApi({
    id: 25,
    name: "pikachu",
    stats: [
      { stat: { name: "hp" }, base_stat: 0 },
      { stat: { name: "attack" }, base_stat: 55 },
      { stat: { name: "speed" }, base_stat: null },
      {},
      null,
    ],
  });

  assert.deepEqual(pokemon.stats, { hp: 0, attack: 55, defense: null, speed: null });
});

test("missing types and abilities become empty lists", () => {
  const pokemon = Pokemon.fromApi({ id: 25, name: "pikachu", types: null, abilities: null });

  assert.deepEqual(pokemon.types, []);
  assert.deepEqual(pokemon.abilities, []);
});

test("incomplete type and ability entries do not hide the available names", () => {
  const pokemon = Pokemon.fromApi({
    id: 25,
    name: "pikachu",
    types: [null, {}, { type: { name: "electric" } }, { type: { name: "" } }],
    abilities: [{ ability: null }, { ability: { name: "static" } }, {}],
  });

  assert.deepEqual(pokemon.types, ["electric"]);
  assert.deepEqual(pokemon.abilities, ["static"]);
});
