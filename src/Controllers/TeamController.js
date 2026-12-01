import { Team } from "../Models/Team.js";

export class TeamController {
  constructor(storages, teamView, compareView) {
    this.storages = storages;
    this.teamView = teamView;
    this.compareView = compareView;
    this.teams = new Map();
    this.activeTeamId = "team-a";
    this.comparisonSelection = { first: "", second: "" };
    this.openMember = null;
    this.activeTeamChanged = null;
  }

  get activeTeam() {
    return this.teams.get(this.activeTeamId);
  }

  onOpenMember(handler) {
    this.openMember = handler;
  }

  onActiveTeamChange(handler) {
    this.activeTeamChanged = handler;
  }

  init() {
    const warnings = [];
    for (const [id, name] of [["team-a", "Team A"], ["team-b", "Team B"]]) {
      const { team, warning } = this.storages[id].load();
      team.name = name;
      this.teams.set(id, team);
      if (warning) warnings.push(`${name}: ${warning}`);
    }
    this.teamView.onSelectTeam((id) => this.setActiveTeam(id));
    this.teamView.onSelectMember((teamId, memberId) => this.selectMember(teamId, memberId));
    this.teamView.onRemoveMember((teamId, memberId) => this.removeMember(teamId, memberId));
    this.compareView.onSelectTeams((first, second) => this.selectComparisonTeams(first, second));
    this.refresh();
    if (warnings.length) this.teamView.showMessage(warnings.join("\n"));
  }

  getTeamOptions() {
    return [...this.teams].map(([id, team]) => ({ id, name: team.name, count: team.members.length }));
  }

  setActiveTeam(id) {
    if (!this.teams.has(id)) return false;
    this.activeTeamId = id;
    this.teamView.renderTeams(this.getTeamOptions(), id);
    this.teamView.render(this.activeTeam);
    this.activeTeamChanged?.(this.activeTeam);
    return true;
  }

  selectMember(teamId, memberId) {
    if (teamId !== this.activeTeamId) return;
    const member = this.activeTeam.get(memberId);
    // Details krijgen een kopie: varianten wisselen verandert geen opgeslagen teamlid.
    if (member) this.openMember?.(member.clone());
  }

  /** Sla eerst op; bij een fout blijven beide teams en beide weergaven intact. */
  saveCandidate(teamId, candidate) {
    try {
      this.storages[teamId].save(candidate);
    } catch {
      this.teamView.showMessage("Opslaan is niet gelukt. Je team is niet gewijzigd.");
      return false;
    }
    this.teams.set(teamId, candidate);
    this.refresh();
    return true;
  }

  removeMember(teamId, memberId) {
    if (teamId !== this.activeTeamId) return false;
    const team = this.teams.get(teamId);
    const member = team.get(memberId);
    if (!member) return false;
    if (!this.saveCandidate(teamId, team.withoutMember(memberId))) return false;
    this.teamView.showMessage(`${member.name} is verwijderd uit ${team.name}.`);
    return true;
  }

  addPokemon(pokemon) {
    const teamId = this.activeTeamId;
    const team = this.activeTeam;
    let candidate;
    try {
      candidate = team.withMember(pokemon);
    } catch (error) {
      this.teamView.showMessage(`${team.name}: ${error.message}`);
      return false;
    }
    if (!this.saveCandidate(teamId, candidate)) return false;
    this.teamView.showMessage(`${pokemon.name} is toegevoegd aan ${team.name}.`);
    return true;
  }

  refresh() {
    this.teamView.renderTeams(this.getTeamOptions(), this.activeTeamId);
    this.teamView.render(this.activeTeam);
    this.refreshComparison();
  }

  selectComparisonTeams(first, second) {
    this.comparisonSelection = {
      first: this.teams.has(first) ? first : "",
      second: this.teams.has(second) ? second : "",
    };
    this.refreshComparison();
  }

  getComparison() {
    const { first: firstId, second: secondId } = this.comparisonSelection;
    if (!firstId || !secondId) return { status: "missing" };
    if (firstId === secondId) return { status: "same" };
    const firstTeam = this.teams.get(firstId);
    const secondTeam = this.teams.get(secondId);
    if (!firstTeam.members.length || !secondTeam.members.length) return { status: "empty" };

    const first = { id: firstId, name: firstTeam.name, count: firstTeam.members.length };
    const second = { id: secondId, name: secondTeam.name, count: secondTeam.members.length };
    const firstTotals = firstTeam.getTotals();
    const secondTotals = secondTeam.getTotals();
    const rows = Team.STATS.map((stat) => {
      const firstTotal = firstTotals[stat];
      const secondTotal = secondTotals[stat];
      let result = "unknown";
      let winnerId = null;
      if (firstTotal !== null && secondTotal !== null) {
        result = firstTotal === secondTotal ? "equal" : "winner";
        if (result === "winner") winnerId = firstTotal > secondTotal ? firstId : secondId;
      }
      return { stat, firstTotal, secondTotal, winnerId, result };
    });
    return { status: "ready", first, second, rows };
  }

  refreshComparison() {
    this.compareView.render(this.getTeamOptions(), this.comparisonSelection, this.getComparison());
  }
}
