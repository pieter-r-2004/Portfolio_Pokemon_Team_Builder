import assert from "node:assert/strict";
import test from "node:test";
import { Pokemon } from "../src/Models/Pokemon.js";
import { Team } from "../src/Models/Team.js";
import { TeamController } from "../src/Controllers/TeamController.js";

class TeamViewStub {
  team = null;
  message = "";
  renders = 0;
  render(team) { this.team = team; this.renders++; }
  renderTeams(options, activeId) { this.options = options; this.activeId = activeId; }
  onSelectTeam(handler) { this.teamHandler = handler; }
  onSelectMember(handler) { this.selectHandler = handler; }
  onRemoveMember(handler) { this.removeHandler = handler; }
  showMessage(message) { this.message = message; }
}
class CompareViewStub {
  renders = 0;
  render(options, selection, result) {
    this.options = options;
    this.selection = { ...selection };
    this.result = result;
    this.renders++;
  }
  onSelectTeams(handler) { this.selectHandler = handler; }
}
class StorageStub {
  saved = null;
  failSave = false;
  writes = 0;
  constructor(team = new Team(), warning = null) { this.loaded = { team, warning }; }
  load() { return this.loaded; }
  save(team) {
    if (this.failSave) throw new Error("quota");
    this.writes++;
    this.saved = team;
  }
}
const pokemon = (id, stats = { hp: 10, attack: 20, defense: 30, speed: 40 }) =>
  new Pokemon({ id, name: `pokemon-${id}`, sprite: null, types: [], abilities: [], stats });
function setup(a = new Team(), b = new Team(), warnings = {}) {
  const storages = { "team-a": new StorageStub(a, warnings.a), "team-b": new StorageStub(b, warnings.b) };
  const view = new TeamViewStub();
  const compare = new CompareViewStub();
  const controller = new TeamController(storages, view, compare);
  controller.init();
  return { storages, view, compare, controller };
}
const selectBoth = (fixture) => fixture.compare.selectHandler("team-a", "team-b");

test("loads both teams without saving and initially edits Team A", () => {
  const a = new Team([pokemon(25)]);
  const b = new Team([pokemon(1), pokemon(4)]);
  const { controller, storages, view, compare } = setup(a, b);
  assert.equal(controller.activeTeamId, "team-a");
  assert.equal(controller.activeTeam, a);
  assert.equal(controller.teams.get("team-b"), b);
  assert.equal(view.team.name, "Team A");
  assert.equal(storages["team-a"].writes + storages["team-b"].writes, 0);
  assert.deepEqual(compare.options, [
    { id: "team-a", name: "Team A", count: 1 }, { id: "team-b", name: "Team B", count: 2 },
  ]);
  assert.equal(compare.result.status, "missing");
});

test("load warnings identify both affected teams", () => {
  const { view } = setup(new Team(), new Team(), { a: "beschadigd", b: "niet gelezen" });
  assert.match(view.message, /Team A: beschadigd/);
  assert.match(view.message, /Team B: niet gelezen/);
});

test("switching the active team updates the view and detail subscribers without saving", () => {
  const { controller, view, storages } = setup(new Team([pokemon(25)]), new Team([pokemon(1)]));
  const changes = [];
  controller.onActiveTeamChange((team) => changes.push(team.name));
  view.teamHandler("team-b");
  assert.equal(controller.activeTeamId, "team-b");
  assert.equal(view.team, controller.teams.get("team-b"));
  assert.deepEqual(changes, ["Team B"]);
  assert.equal(controller.setActiveTeam("invalid"), false);
  assert.equal(controller.activeTeamId, "team-b");
  assert.equal(storages["team-a"].writes + storages["team-b"].writes, 0);
});

test("each team independently accepts six duplicates and rejects its seventh", () => {
  const { controller, storages, view } = setup();
  const shown = pokemon(25);
  for (const id of ["team-a", "team-b"]) {
    controller.setActiveTeam(id);
    for (let i = 0; i < 6; i++) assert.equal(controller.addPokemon(shown), true);
    assert.equal(controller.addPokemon(shown), false);
    assert.match(view.message, /vol/);
    const team = controller.teams.get(id);
    assert.equal(team.members.length, 6);
    assert.equal(new Set(team.members.map((m) => m.memberId)).size, 6);
    assert.equal(storages[id].writes, 6);
    assert.equal(storages[id].saved, team);
  }
  shown.stats.hp = 99;
  assert.equal(controller.teams.get("team-a").members[0].stats.hp, 10);
  assert.equal(controller.teams.get("team-b").members[0].stats.hp, 10);
  assert.match(view.message, /Team B/);
});

test("member events include the team ID and open independent copies of the correct variant", () => {
  const a = new Team([pokemon(25), pokemon(25)]);
  a.members[1].isShiny = true;
  const b = new Team([pokemon(1)]);
  const { controller, view, storages } = setup(a, b);
  const opened = [];
  controller.onOpenMember((member) => opened.push(member));
  view.selectHandler("team-a", 2);
  assert.equal(opened[0].isShiny, true);
  opened[0].stats.hp = 999;
  assert.equal(a.members[1].stats.hp, 10);
  view.removeHandler("team-a", 2);
  assert.deepEqual(controller.activeTeam.members.map((p) => p.isShiny), [false]);
  controller.setActiveTeam("team-b");
  view.selectHandler("team-b", 1);
  view.selectHandler("team-a", 1); // A stale event must not open the other team.
  view.selectHandler("team-b", 999);
  assert.deepEqual(opened.map((p) => p.id), [25, 1]);
  assert.equal(controller.removeMember("team-a", 1), false);
  assert.equal(controller.removeMember("unknown", 1), false);
  assert.equal(controller.removeMember("team-b", 999), false);
  assert.equal(storages["team-b"].writes, 0);
  assert.equal(controller.removeMember("team-b", 1), true);
  assert.equal(controller.teams.get("team-a").get(1).id, 25);
});

for (const action of ["add", "remove"]) {
  test(`${action} saves the candidate before replacing either team or rendering either view`, () => {
    const fixture = setup(new Team([pokemon(25), pokemon(25)]), new Team([pokemon(1)]));
    const { controller, storages, view, compare } = fixture;
    selectBoth(fixture);
    controller.setActiveTeam("team-b");
    const beforeA = controller.teams.get("team-a");
    const beforeB = controller.activeTeam;
    const rendered = view.renders;
    const comparison = compare.result;
    const compareRenders = compare.renders;
    storages["team-b"].save = (candidate) => {
      assert.notEqual(candidate, beforeB);
      assert.equal(controller.activeTeam, beforeB);
      assert.equal(controller.teams.get("team-a"), beforeA);
      assert.equal(view.renders, rendered);
      assert.equal(compare.renders, compareRenders);
      assert.equal(compare.result, comparison);
      assert.equal(beforeB.members.length, 1);
      storages["team-b"].saved = candidate;
    };
    assert.equal(action === "add" ? controller.addPokemon(pokemon(4)) : controller.removeMember("team-b", 1), true);
    assert.equal(controller.activeTeam, storages["team-b"].saved);
    assert.equal(view.team, controller.activeTeam);
    assert.equal(controller.teams.get("team-a"), beforeA);
    assert.equal(storages["team-a"].writes, 0);
    assert.deepEqual(compare.selection, { first: "team-a", second: "team-b" });
    assert.equal(compare.result.status, action === "add" ? "ready" : "empty");
    assert.match(view.message, /Team B/);
  });

  for (const teamId of ["team-a", "team-b"]) {
    test(`failed ${action} in ${teamId} preserves both teams and the comparison`, () => {
      const fixture = setup(new Team([pokemon(25)]), new Team([pokemon(1)]));
      const { controller, storages, view, compare } = fixture;
      selectBoth(fixture);
      controller.setActiveTeam(teamId);
      const before = [...controller.teams.values()];
      const comparison = compare.result;
      const selection = { ...controller.comparisonSelection };
      const rendered = view.renders;
      const compareRenders = compare.renders;
      storages[teamId].failSave = true;
      assert.equal(action === "add" ? controller.addPokemon(pokemon(4)) : controller.removeMember(teamId, 1), false);
      assert.deepEqual([...controller.teams.values()], before);
      assert.equal(controller.teams.get("team-a"), before[0]);
      assert.equal(controller.teams.get("team-b"), before[1]);
      assert.equal(view.renders, rendered);
      assert.equal(compare.renders, compareRenders);
      assert.equal(compare.result, comparison);
      assert.deepEqual(controller.comparisonSelection, selection);
      assert.equal(storages[teamId].saved, null);
      assert.match(view.message, /Opslaan is niet gelukt\. Je team is niet gewijzigd\./);
    });
  }
}

test("comparison rejects missing, unknown, identical, and empty team selections", () => {
  const { controller, compare } = setup(new Team([pokemon(25)]));
  for (const [first, second, status] of [
    ["team-a", "", "missing"], ["invalid", "team-b", "missing"],
    ["team-a", "team-a", "same"], ["team-a", "team-b", "empty"],
  ]) {
    compare.selectHandler(first, second);
    assert.equal(compare.result.status, status);
    assert.equal(compare.result.rows, undefined);
  }
  controller.setActiveTeam("team-b");
  controller.addPokemon(pokemon(25));
  assert.equal(compare.result.status, "ready");
});

test("comparison sums every duplicate, allows unequal sizes, and refreshes labels without clearing selections", () => {
  const fixture = setup(new Team([pokemon(25), pokemon(25)]), new Team([pokemon(25)]));
  const { controller, compare, view } = fixture;
  selectBoth(fixture);
  assert.equal(compare.result.status, "ready");
  assert.equal(compare.result.first.count, 2);
  assert.equal(compare.result.second.count, 1);
  assert.deepEqual(compare.result.rows.map((r) => [r.stat, r.firstTotal, r.secondTotal, r.winnerId]), [
    ["hp", 20, 10, "team-a"], ["attack", 40, 20, "team-a"],
    ["defense", 60, 30, "team-a"], ["speed", 80, 40, "team-a"],
  ]);
  view.removeHandler("team-a", 1);
  assert.equal(controller.teams.get("team-b").get(1).id, 25);
  assert.deepEqual(compare.selection, { first: "team-a", second: "team-b" });
  assert.equal(compare.options[0].count, 1);
  assert.ok(compare.result.rows.every((r) => r.result === "equal" && r.winnerId === null));
  controller.addPokemon(pokemon(25));
  assert.equal(compare.result.rows[0].firstTotal, 20);
  controller.setActiveTeam("team-b");
  view.removeHandler("team-b", 1);
  assert.equal(compare.result.status, "empty");
  assert.deepEqual(compare.selection, { first: "team-a", second: "team-b" });
  controller.addPokemon(pokemon(25));
  assert.equal(compare.result.status, "ready");
});

test("comparison keeps zero, marks equal rows, and suppresses winners only for missing stats", () => {
  const fixture = setup(
    new Team([pokemon(25, { hp: 0, attack: 20, defense: null, speed: 40 })]),
    new Team([pokemon(25, { hp: 0, attack: 30, defense: 10, speed: 20 })]),
  );
  selectBoth(fixture);
  assert.deepEqual(fixture.compare.result.rows, [
    { stat: "hp", firstTotal: 0, secondTotal: 0, winnerId: null, result: "equal" },
    { stat: "attack", firstTotal: 20, secondTotal: 30, winnerId: "team-b", result: "winner" },
    { stat: "defense", firstTotal: null, secondTotal: 10, winnerId: null, result: "unknown" },
    { stat: "speed", firstTotal: 40, secondTotal: 20, winnerId: "team-a", result: "winner" },
  ]);
  fixture.compare.selectHandler("team-b", "team-a");
  assert.equal(fixture.compare.result.rows[1].winnerId, "team-b");
  assert.equal(fixture.compare.result.rows[2].secondTotal, null);
  fixture.compare.selectHandler("team-b", "team-b");
  assert.equal(fixture.compare.result.status, "same");
  fixture.compare.selectHandler("team-b", "team-a");
  assert.equal(fixture.compare.result.status, "ready");
});
