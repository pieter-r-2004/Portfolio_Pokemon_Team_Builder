import { Pokemon } from "../../src/Models/Pokemon.js";
import { Team } from "../../src/Models/Team.js";
import { TeamStorage } from "../../src/Services/TeamStorage.js";
import { TeamController } from "../../src/Controllers/TeamController.js";
import { PokemonController } from "../../src/Controllers/PokemonController.js";
import { TeamView } from "../../src/views/TeamView.js";
import { DetailView } from "../../src/views/DetailView.js";
import { CompareView } from "../../src/views/CompareView.js";

const assert = (condition, message) => { if (!condition) throw new Error(message); };
const pokemon = (id, stats = { hp: 10, attack: 20, defense: 30, speed: 40 }) => new Pokemon({
  id, name: `pokemon-${id}`, sprite: null, types: [], abilities: [], stats,
});
const KEY_A = "pokemonTeamBuilder.team.v1";
const KEY_B = "pokemonTeamBuilder.teamB.v1";
let previousView;
function setup(a = [pokemon(25), pokemon(1)], b = [pokemon(25)], existingMemory = null) {
  clearTimeout(previousView?.messageTimer);
  document.getElementById("fixture").innerHTML = `
    <section id="team-section"><label for="active-team">Team bewerken</label>
    <select id="active-team"></select><div id="team"></div></section>
    <div id="detail"></div><div id="message" role="status"></div><div id="compare"></div>`;
  const memory = existingMemory ?? {
    data: new Map(), failSave: false,
    getItem(key) { return this.data.get(key) ?? null; },
    setItem(key, value) {
      if (this.failSave) throw new Error("Storage unavailable");
      this.data.set(key, value);
    },
  };
  const storages = { "team-a": new TeamStorage(KEY_A, memory), "team-b": new TeamStorage(KEY_B, memory) };
  if (!existingMemory) {
    storages["team-a"].save(new Team(a));
    storages["team-b"].save(new Team(b));
  }
  const view = new TeamView();
  previousView = view;
  const compareView = new CompareView();
  const controller = new TeamController(storages, view, compareView);
  controller.init();
  const opened = [];
  const detailView = new DetailView();
  const pokemonController = new PokemonController(null, {
    onSearch() {}, onToggleShiny() {}, onToggleGender() {}, render() {}, setLoading() {},
  }, detailView, controller, { showPokemon() {} });
  pokemonController.init();
  controller.onOpenMember((member) => { opened.push(member); pokemonController.showPokemon(member); });
  return { memory, storages, view, controller, opened, pokemonController };
}
function choose(id, value) {
  const select = document.getElementById(id);
  assert(Boolean(select), `Missing real control #${id}`);
  select.value = value;
  select.dispatchEvent(new Event("change", { bubbles: true }));
}
function comparison(first = "team-a", second = "team-b") {
  choose("compare-first", first);
  choose("compare-second", second);
}
const removeButton = (id) => document.querySelector(`#team li[data-id="${id}"] [data-action="remove"]`);
const table = () => document.querySelector("#compare table");
const row = (stat) => document.querySelector(`#compare tr[data-stat="${stat}"]`);
const totals = (stat) => [...row(stat).querySelectorAll("td")].slice(0, 2).map((cell) => cell.textContent).join("|");
const checks = [
  ["Real dropdowns are labelled, use team IDs/counts, and explain missing selections", () => {
    setup();
    for (const id of ["active-team", "compare-first", "compare-second"]) {
      assert(Boolean(document.querySelector(`label[for="${id}"]`)), `${id} is not labelled`);
      const select = document.getElementById(id);
      assert([...select.options].some((o) => o.value === "team-a" && /Team A.*2/.test(o.textContent)), "Team A label/value missing");
      assert([...select.options].some((o) => o.value === "team-b" && /Team B.*1/.test(o.textContent)), "Team B label/value missing");
    }
    assert(!table() && /Kies twee/.test(document.getElementById("compare").textContent), "Missing-selection explanation absent");
    choose("compare-first", "team-a");
    assert(!table(), "One selection must not show a table");
  }],
  ["Unequal teams including the same species compare sums and show both counts and winners", () => {
    setup(); comparison();
    assert(Boolean(table()), "No comparison table");
    assert(/Team A.*2 leden/.test(table().textContent) && /Team B.*1 lid/.test(table().textContent), "Missing team counts");
    assert(totals("hp") === "20|10", "HP was not summed");
    assert(totals("attack") === "40|20" && totals("defense") === "60|30" && totals("speed") === "80|40", "Wrong stat sums");
    assert(row("hp").querySelector("td.winner")?.textContent === "20", "Wrong winner styling");
    assert(/Team A.*hoger/.test(row("hp").textContent), "Missing textual winner");
  }],
  ["Selecting the same team clears a previous table and explains the invalid choice", () => {
    setup(); comparison();
    choose("compare-second", "team-a");
    assert(!table(), "Old table remains");
    assert(/verschillende teams/.test(document.getElementById("compare").textContent), "Missing same-team explanation");
    choose("compare-second", "team-b");
    assert(Boolean(table()), "Corrected selection did not restore table");
    choose("compare-first", "");
    assert(!table(), "Clearing a selection kept the old table");
  }],
  ["Switching teams while details are open updates the destination and adds to that team", () => {
    const { storages, opened } = setup();
    document.querySelector('#team li[data-id="1"] [data-action="details"] span').click();
    const title = document.querySelector("#detail h3").textContent;
    assert(/Team A/.test(document.querySelector('[data-action="add-to-team"]').textContent), "Initial destination absent");
    choose("active-team", "team-b");
    assert(document.querySelector("#detail h3").textContent === title, "Switching lost open details");
    assert(/Team B/.test(document.querySelector('[data-action="add-to-team"]').textContent), "Destination did not switch");
    document.querySelector('[data-action="add-to-team"]').click();
    assert(storages["team-b"].load().team.members.length === 2, "Addition did not target B");
    assert(storages["team-a"].load().team.members.length === 2, "Addition changed A");
    assert(/Team B/.test(document.getElementById("message").textContent), "Success message has no destination");
    assert(opened.length === 1, "Switch/add unexpectedly opened details");
  }],
  ["Removal refreshes totals/counts and preserves selected teams and the other team's member ID", () => {
    const { storages, opened } = setup(); comparison();
    removeButton(1).click();
    assert(opened.length === 0, "Remove opened details");
    assert(document.querySelector("#team p").textContent === "Team A: 1 / 6", "Count not refreshed");
    assert(storages["team-a"].load().team.get(1) === undefined, "A member survived removal");
    assert(storages["team-b"].load().team.get(1).id === 25, "B's identically numbered member changed");
    assert(document.getElementById("compare-first").value === "team-a" && document.getElementById("compare-second").value === "team-b", "Selections changed");
    assert(totals("hp") === "10|10" && /Gelijk/.test(row("hp").textContent), "Comparison not refreshed");
    assert(!table().querySelector(".winner"), "Equal totals styled as winners");
    assert(/Team A.*1/.test(document.querySelector('#compare-first option[value="team-a"]').textContent), "Option count stale");
    document.querySelector('#team [data-action="details"] span').click();
    assert(opened[0].id === 1, "Remaining details stopped opening");
  }],
  ["Removing the final member replaces the table with an explanation and re-adding restores it", () => {
    const { controller, storages } = setup([pokemon(25)]); comparison();
    removeButton(1).click();
    assert(!table() && /minstens één/.test(document.getElementById("compare").textContent), "Missing empty-team explanation");
    assert(document.getElementById("team").textContent.includes("Team A is nog leeg"), "Missing named empty-team explanation");
    assert(storages["team-a"].load().team.members.length === 0, "Empty team not saved");
    assert(document.getElementById("compare-first").value === "team-a", "Empty team's selection lost");
    assert(controller.addPokemon(pokemon(25)), "Cannot re-add");
    assert(Boolean(table()), "Comparison did not recover");
  }],
  ["Known zero/equal totals show Gelijk without styling; unknown totals suppress only their row winner", () => {
    setup([pokemon(25, { hp: 0, attack: 20, defense: null, speed: 40 })],
      [pokemon(25, { hp: 0, attack: 30, defense: 10, speed: 20 })]);
    comparison();
    assert(totals("hp") === "0|0" && /Gelijk/.test(row("hp").textContent), "Zero/tie incorrect");
    assert(!row("hp").querySelector(".winner"), "Tie has winner styling");
    assert(totals("defense") === "Onbekend|10", "Missing value added as zero");
    assert(!row("defense").querySelector(".winner") && !/hoger/.test(row("defense").textContent), "Unknown row has a winner");
    assert(/Team B.*hoger/.test(row("attack").textContent), "Known row lost its B winner");
    assert(/Team A.*hoger/.test(row("speed").textContent), "Known row lost its A winner");
    comparison("team-b", "team-a");
    assert(totals("defense") === "10|Onbekend", "Reversed unknown totals incorrect");
  }],
  ...["team-a", "team-b"].map((id) => [`Failed add/remove in ${id} preserve both teams, stored data, cards and the exact comparison DOM`, () => {
    const { memory, controller } = setup(); comparison(); choose("active-team", id);
    document.querySelector('#team [data-action="details"]').click();
    const beforeTeams = [...controller.teams.values()];
    const beforeData = JSON.stringify([...memory.data]);
    const beforeCards = document.getElementById("team").innerHTML;
    const beforeCompare = document.getElementById("compare").innerHTML;
    const beforeTable = table();
    memory.failSave = true;
    for (const button of [removeButton(1), document.querySelector('[data-action="add-to-team"]')]) {
      button.click();
      assert([...controller.teams.values()].every((team, i) => team === beforeTeams[i]), "Team state changed");
      assert(JSON.stringify([...memory.data]) === beforeData, "Stored data changed");
      assert(document.getElementById("team").innerHTML === beforeCards, "Cards/count changed");
      assert(document.getElementById("compare").innerHTML === beforeCompare && table() === beforeTable, "Comparison changed");
      assert(/Opslaan is niet gelukt/.test(document.getElementById("message").textContent), "Missing save error");
    }
  }]),
  ["Each team allows six duplicates, refuses the seventh, and opens/removes only the chosen variant", () => {
    const { controller, storages, opened } = setup([], []);
    for (const id of ["team-a", "team-b"]) {
      choose("active-team", id);
      for (let i = 0; i < 6; i++) {
        const member = pokemon(25); member.isShiny = i === 1;
        assert(controller.addPokemon(member), "Duplicate refused");
      }
      assert(!controller.addPokemon(pokemon(25)), "Seventh duplicate allowed");
      assert(document.querySelectorAll('#team [data-action="remove"]').length === 6, "Six cards missing");
    }
    comparison();
    document.querySelector('#team li[data-id="2"] [data-action="details"]').click();
    assert(opened[0].isShiny, "Wrong variant opened");
    removeButton(2).click();
    assert(storages["team-b"].load().team.members.every((m) => !m.isShiny), "Wrong variant removed");
    assert(storages["team-a"].load().team.members.length === 6, "Other team lost a member");
    assert(totals("hp") === "60|50", "Duplicate sums not refreshed");
  }],
  ["Both teams restore from localStorage after an actual browser page reload", async () => {
    const frame = document.createElement("iframe");
    frame.hidden = true;
    frame.title = "Isolated page reload check";
    frame.src = `./team-restoration.html?token=${crypto.randomUUID()}`;
    try {
      await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error("Reload check timed out")), 10000);
        frame.addEventListener("load", () => {
          const result = frame.contentDocument.getElementById("reload-result");
          if (!result?.dataset.status) return;
          clearTimeout(timeout);
          if (result.dataset.status === "passed") resolve();
          else reject(new Error(result.textContent));
        });
        document.body.append(frame);
      });
    } finally { frame.remove(); }
  }],
  ["Fresh controllers restore both stored teams and variants without writing on initialization", () => {
    const first = setup([], []);
    first.controller.addPokemon(pokemon(25));
    choose("active-team", "team-b");
    const shiny = pokemon(25); shiny.isShiny = true;
    first.controller.addPokemon(shiny); first.controller.addPokemon(pokemon(4));
    const saved = JSON.stringify([...first.memory.data]);
    const restored = setup([], [], first.memory);
    assert(JSON.stringify([...first.memory.data]) === saved, "Initialization rewrote storage");
    assert(restored.controller.activeTeam.members.length === 1, "Team A did not restore");
    choose("active-team", "team-b");
    assert(restored.controller.activeTeam.members.length === 2 && restored.controller.activeTeam.get(1).isShiny, "Team B variants did not restore");
    comparison();
    assert(totals("hp") === "10|20", "Restored comparison incorrect");
  }],
];

let passed = 0;
for (const [name, check] of checks) {
  const result = document.createElement("li");
  try { await check(); passed++; result.textContent = `PASS: ${name}`; }
  catch (error) { result.textContent = `FAIL: ${name}: ${error.message}`; }
  document.getElementById("checks").append(result);
}
clearTimeout(previousView?.messageTimer);
document.getElementById("summary").textContent = `${passed}/${checks.length} passed`;
