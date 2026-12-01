import assert from "node:assert/strict";
import test from "node:test";
import { Pokemon } from "../src/Models/Pokemon.js";
import { Team } from "../src/Models/Team.js";

const pokemon = (id) =>
  new Pokemon({ id, name: `pokemon-${id}`, sprite: null, types: [], abilities: [], stats: {} });

test("withMember returns a candidate and leaves the current team unchanged", () => {
  const team = new Team([pokemon(1)]);
  const candidate = team.withMember(pokemon(25));

  assert.deepEqual(team.members.map((p) => p.id), [1]);
  assert.deepEqual(candidate.members.map((p) => p.id), [1, 25]);
});

test("six identical Pokemon get independent member IDs and a seventh is refused", () => {
  const team = new Team();
  const shown = pokemon(25);
  for (let i = 0; i < 6; i++) team.add(shown);

  assert.equal(team.members.length, 6);
  assert.deepEqual(team.members.map((p) => p.id), [25, 25, 25, 25, 25, 25]);
  assert.equal(new Set(team.members.map((p) => p.memberId)).size, 6);
  assert.equal(new Set(team.members).size, 6);
  assert.equal(shown.memberId, null);
  assert.throws(() => team.withMember(shown), /vol/);
});

test("removing a duplicate targets only its member ID and preserves the candidate source", () => {
  const team = new Team([pokemon(25), pokemon(25), pokemon(25)]);
  team.members[1].isShiny = true;
  const chosen = team.members[1].memberId;
  assert.equal(team.get(chosen).isShiny, true);
  const candidate = team.withoutMember(chosen);

  assert.equal(team.members.length, 3);
  assert.deepEqual(candidate.members.map((p) => p.id), [25, 25]);
  assert.deepEqual(candidate.members.map((p) => p.isShiny), [false, false]);
  assert.equal(candidate.get(chosen), undefined);
  assert.deepEqual(candidate.members.map((p) => p.memberId), [team.members[0].memberId, team.members[2].memberId]);
});

test("withoutMember returns a candidate without mutating the original team", () => {
  const team = new Team([pokemon(1), pokemon(25)]);
  const candidate = team.withoutMember(team.members[1].memberId);

  assert.notEqual(candidate, team);
  assert.deepEqual(candidate.members.map((p) => p.id), [1]);
  assert.deepEqual(team.members.map((p) => p.id), [1, 25]);
});

test("clone is independent of the original Pokemon", () => {
  const original = new Pokemon({
    id: 25, name: "pikachu", sprite: "a.png", sprites: { shiny: "b.png" },
    types: ["electric"], abilities: ["static"], stats: { hp: 35 },
  });
  const copy = original.clone();

  assert.ok(copy instanceof Pokemon);
  assert.deepEqual(copy, original);
  original.isShiny = true;
  original.types.push("flying");
  assert.equal(copy.isShiny, false);
  assert.deepEqual(copy.types, ["electric"]);
});

test("candidate teams preserve their display name", () => {
  const team = new Team([], "Team B");
  const added = team.withMember(pokemon(25));
  assert.equal(added.name, "Team B");
  assert.equal(added.withoutMember(added.members[0].memberId).name, "Team B");
});

test("totals count duplicates and preserve known zero values", () => {
  const member = pokemon(25);
  member.stats = { hp: 0, attack: 5, defense: 10, speed: 20 };
  const team = new Team();
  team.add(member);
  team.add(member);
  assert.deepEqual(team.getTotals(), { hp: 0, attack: 10, defense: 20, speed: 40 });
});

for (const missing of [null, undefined, NaN, Infinity, "10"]) {
  test(`any member with a missing/invalid stat (${String(missing)}) makes only that total unknown`, () => {
    const first = pokemon(25);
    first.stats = { hp: 10, attack: 5, defense: 2, speed: 0 };
    const second = pokemon(25);
    second.stats = { hp: missing, attack: 5, defense: 3, speed: 0 };
    const team = new Team([first, second]);
    assert.deepEqual(team.getTotals(), { hp: null, attack: 10, defense: 5, speed: 0 });
  });
}
