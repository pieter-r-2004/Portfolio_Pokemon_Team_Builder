import assert from "node:assert/strict";
import test from "node:test";
import { Pokemon } from "../src/Models/Pokemon.js";
import { Team } from "../src/Models/Team.js";
import { TeamStorage } from "../src/Services/TeamStorage.js";

const KEY = "pokemonTeamBuilder.team.v1";

class MemoryStorage {
  data = new Map();
  failRead = false;
  failWrite = false;

  getItem(key) {
    if (this.failRead) throw new Error("blocked");
    return this.data.get(key) ?? null;
  }

  setItem(key, value) {
    if (this.failWrite) throw new Error("quota");
    this.data.set(key, value);
  }
}

const member = (id, overrides = {}) => ({
  id,
  name: `pokemon-${id}`,
  sprite: "https://example.test/a.png",
  sprites: { shiny: null, female: null, shinyFemale: null },
  types: ["grass"],
  abilities: ["overgrow"],
  stats: { hp: 45, attack: 49, defense: null, speed: 45 },
  isShiny: false,
  isFemale: false,
  varieties: [],
  ...overrides,
});

const stored = (members, schemaVersion = 1) => JSON.stringify({ schemaVersion, members });

function setup(raw) {
  const memory = new MemoryStorage();
  if (raw !== undefined) memory.data.set(KEY, raw);
  return { memory, storage: new TeamStorage(KEY, memory) };
}

test("uses the documented storage key by default", () => {
  assert.equal(new TeamStorage().key, "pokemonTeamBuilder.team.v1");
});

test("saves an object with schemaVersion and members", () => {
  const { memory, storage } = setup();
  storage.save(new Team([Pokemon.fromJSON(member(1)), Pokemon.fromJSON(member(25))]));

  const data = JSON.parse(memory.data.get(KEY));
  assert.equal(data.schemaVersion, 2);
  assert.deepEqual(data.members.map((m) => m.id), [1, 25]);
});

test("an empty storage gives an empty team without warning", () => {
  const { storage } = setup();
  const { team, warning } = storage.load();

  assert.deepEqual(team.members, []);
  assert.equal(warning, null);
});

test("a saved team loads back as Pokemon objects", () => {
  const { storage } = setup();
  storage.save(new Team([Pokemon.fromJSON(member(1))]));
  const { team, warning } = storage.load();

  assert.equal(warning, null);
  assert.ok(team.members[0] instanceof Pokemon);
  assert.equal(team.members[0].name, "pokemon-1");
  assert.equal(team.members[0].stats.defense, null);
});

const invalidCases = {
  "damaged JSON": ["{niet-json", /beschadigd/],
  "not an object": ["[]", /geen object/],
  "unknown schema version": [stored([], 3), /versie/],
  "missing schema version": [JSON.stringify({ members: [] }), /versie/],
  "members is not an array": [JSON.stringify({ schemaVersion: 1, members: {} }), /members/],
  "more than six members": [stored([1, 2, 3, 4, 5, 6, 7].map((id) => member(id))), /meer dan 6/],
  "duplicate member IDs": [stored([member(25, { memberId: 1 }), member(25, { memberId: 1 })], 2), /dubbel/],
  "missing member ID": [stored([member(25)], 2), /teamlid-ID/],
  "invalid member ID": [stored([member(25, { memberId: -1 })], 2), /teamlid-ID/],
  "id zero": [stored([member(0)]), /positief/],
  "negative id": [stored([member(-4)]), /positief/],
  "fractional id": [stored([member(1.5)]), /positief/],
  "string id": [stored([member("25")]), /positief/],
  "missing name": [stored([member(1, { name: "" })]), /naam/],
  "types not an array": [stored([member(1, { types: "grass" })]), /types/],
  "abilities with a number": [stored([member(1, { abilities: [3] })]), /abilities/],
  "stats missing": [stored([member(1, { stats: null })]), /stats/],
  "stat is text": [stored([member(1, { stats: { hp: "45" } })]), /stat hp/],
  "sprite is a number": [stored([member(1, { sprite: 4 })]), /sprite/],
  "isShiny is text": [stored([member(1, { isShiny: "ja" })]), /isShiny/],
  "member is a number": [stored([5]), /geen object/],
};

for (const [name, [raw, pattern]] of Object.entries(invalidCases)) {
  test(`rejects ${name} with a warning and keeps the stored data`, () => {
    const { memory, storage } = setup(raw);
    const { team, warning } = storage.load();

    assert.deepEqual(team.members, []);
    assert.match(warning, pattern);
    assert.match(warning, /blijft bewaard/);
    assert.equal(memory.data.get(KEY), raw, "stored data must stay untouched");
  });
}

test("a team of exactly six valid members is accepted", () => {
  const { storage } = setup(stored([1, 2, 3, 4, 5, 6].map((id) => member(id))));
  const { team, warning } = storage.load();

  assert.equal(warning, null);
  assert.equal(team.members.length, 6);
});

test("reports a read failure as a warning", () => {
  const { memory, storage } = setup();
  memory.failRead = true;
  const { team, warning } = storage.load();

  assert.deepEqual(team.members, []);
  assert.match(warning, /niet worden gelezen/);
});

test("a write failure is thrown to the caller", () => {
  const { memory, storage } = setup();
  memory.failWrite = true;

  assert.throws(() => storage.save(new Team([Pokemon.fromJSON(member(1))])), /quota/);
});

test("legacy teams get member IDs without rewriting stored data", () => {
  const raw = stored([member(25), member(1)]);
  const { memory, storage } = setup(raw);
  const { team, warning } = storage.load();

  assert.equal(warning, null);
  assert.deepEqual(team.members.map((p) => p.id), [25, 1]);
  assert.equal(new Set(team.members.map((p) => p.memberId)).size, 2);
  assert.ok(team.members.every((p) => Number.isSafeInteger(p.memberId) && p.memberId > 0));
  assert.equal(memory.data.get(KEY), raw);
});

test("six identical members retain their own IDs and variants after saving and reloading", () => {
  const { storage } = setup();
  const team = new Team();
  for (let i = 0; i < 6; i++) team.add(Pokemon.fromJSON(member(25, { isShiny: i === 2 })));
  storage.save(team);
  const loaded = storage.load();

  assert.equal(loaded.warning, null);
  assert.deepEqual(loaded.team.members.map((p) => p.id), [25, 25, 25, 25, 25, 25]);
  assert.deepEqual(loaded.team.members.map((p) => p.memberId), team.members.map((p) => p.memberId));
  assert.deepEqual(loaded.team.members.map((p) => p.isShiny), [false, false, true, false, false, false]);
  const candidate = loaded.team.withoutMember(loaded.team.members[2].memberId);
  storage.save(candidate);
  assert.equal(storage.load().team.members.length, 5);
});

test("separate storage keys load v1/v2 teams without rewriting and persist edits independently", () => {
  const memory = new MemoryStorage();
  const keyB = "pokemonTeamBuilder.teamB.v1";
  const rawA = stored([member(25)]);
  const rawB = stored([member(25, { memberId: 1, isShiny: true })], 2);
  memory.data.set(KEY, rawA);
  memory.data.set(keyB, rawB);
  const a = new TeamStorage(KEY, memory);
  const b = new TeamStorage(keyB, memory);
  const teamA = a.load().team;
  const teamB = b.load().team;
  assert.equal(teamA.get(1).isShiny, false);
  assert.equal(teamB.get(1).isShiny, true);
  assert.equal(memory.data.get(KEY), rawA);
  assert.equal(memory.data.get(keyB), rawB);
  a.save(teamA.withMember(Pokemon.fromJSON(member(1))));
  assert.equal(memory.data.get(keyB), rawB);
  assert.equal(a.load().team.members.length, 2);
  b.save(teamB.withoutMember(1));
  assert.equal(a.load().team.members.length, 2);
  assert.equal(b.load().team.members.length, 0);
  assert.equal(JSON.parse(memory.data.get(KEY)).schemaVersion, 2);
});

test("invalid Team B data stays untouched when Team A is loaded and saved", () => {
  const memory = new MemoryStorage();
  const keyB = "pokemonTeamBuilder.teamB.v1";
  memory.data.set(keyB, "{invalid");
  const a = new TeamStorage(KEY, memory);
  const b = new TeamStorage(keyB, memory);
  assert.match(b.load().warning, /beschadigd/);
  a.save(a.load().team.withMember(Pokemon.fromJSON(member(25))));
  assert.equal(memory.data.get(keyB), "{invalid");
});
