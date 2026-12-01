import { Team } from "../Models/Team.js";

const MESSAGE_DURATION = 5000;

export class TeamView {
  constructor() {
    this.team = document.getElementById("team");
    this.activeTeam = document.getElementById("active-team");
    this.message = document.getElementById("message");
    this.messageTimer = null;
  }

  onSelectTeam(handler) {
    this.activeTeam.addEventListener("change", () => handler(this.activeTeam.value));
  }

  renderTeams(teams, activeId) {
    const options = teams.map(({ id, name, count }) => {
      const option = document.createElement("option");
      option.value = id;
      option.textContent = `${name} (${count} / ${Team.MAX_SIZE})`;
      return option;
    });
    this.activeTeam.replaceChildren(...options);
    this.activeTeam.value = activeId;
    this.team.dataset.teamId = activeId;
  }

  onSelectMember(handler) {
    this.team.addEventListener("click", (event) => {
      const button = event.target.closest('[data-action="details"]');
      const item = button?.closest("li[data-id]");
      if (item) handler(item.dataset.teamId, Number(item.dataset.id));
    });
  }

  onRemoveMember(handler) {
    this.team.addEventListener("click", (event) => {
      const button = event.target.closest('[data-action="remove"]');
      const item = button?.closest("li[data-id]");
      if (item) handler(item.dataset.teamId, Number(item.dataset.id));
    });
  }

  render(team) {
    const count = document.createElement("p");
    count.textContent = `${team.name}: ${team.members.length} / ${Team.MAX_SIZE}`;

    if (team.members.length === 0) {
      const empty = document.createElement("p");
      empty.textContent = `${team.name} is nog leeg. Zoek een Pokémon en kies Toevoegen aan ${team.name}.`;
      this.team.replaceChildren(count, empty);
      return;
    }

    const list = document.createElement("ul");
    for (const member of team.members) {
      const item = document.createElement("li");
      item.dataset.id = String(member.memberId);
      item.dataset.teamId = this.team.dataset.teamId;

      // Een knop, zodat een lid ook met het toetsenbord te openen is.
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.action = "details";
      button.title = `Details van ${member.name} bekijken`;

      const sprite = member.getSprite();
      if (sprite) {
        const image = document.createElement("img");
        image.src = sprite;
        image.alt = "";
        button.append(image);
      }

      const name = document.createElement("span");
      name.textContent = `#${member.id} ${member.name}`;
      button.append(name);
      item.append(button);

      const remove = document.createElement("button");
      remove.type = "button";
      remove.dataset.action = "remove";
      remove.textContent = "Verwijderen";
      remove.setAttribute("aria-label", `Verwijder ${member.name} uit ${team.name}`);
      item.append(remove);
      list.append(item);
    }
    this.team.replaceChildren(count, list);
  }

  showMessage(text) {
    clearTimeout(this.messageTimer);
    this.message.textContent = text;
    this.messageTimer = setTimeout(() => this.message.replaceChildren(), MESSAGE_DURATION);
  }
}
