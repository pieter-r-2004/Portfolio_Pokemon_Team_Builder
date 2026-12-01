import test from "node:test";
import assert from "node:assert/strict";
import { Theme, TYPE_COLORS, DEFAULT_COLORS } from "../src/Models/Theme.js";

test("geeft standaardkleuren zonder Pokémon", () => {
  assert.deepEqual(new Theme().colors, DEFAULT_COLORS);
});

test("twee types geven twee kleuren", () => {
  const theme = new Theme();
  theme.setTypes(["grass", "poison"]);
  assert.deepEqual(theme.colors, [TYPE_COLORS.grass, TYPE_COLORS.poison]);
});

test("één type vult beide kleuren", () => {
  const theme = new Theme();
  theme.setTypes(["fire"]);
  assert.deepEqual(theme.colors, [TYPE_COLORS.fire, TYPE_COLORS.fire]);
});

test("onbekend type valt terug op standaard", () => {
  const theme = new Theme();
  theme.setTypes(["stellar"]);
  assert.deepEqual(theme.colors, DEFAULT_COLORS);
});

test("vergrendeld thema blijft standaard en ontgrendelen herstelt het type", () => {
  const theme = new Theme({ locked: true });
  theme.setTypes(["water"]);
  assert.deepEqual(theme.colors, DEFAULT_COLORS);
  theme.toggleLock();
  assert.deepEqual(theme.colors, [TYPE_COLORS.water, TYPE_COLORS.water]);
});
