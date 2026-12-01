const STAT_LABELS = { hp: "HP", attack: "Attack", defense: "Defense", speed: "Speed" };
const EXPLANATIONS = {
  missing: "Kies twee teams om hun totale statistieken te vergelijken.",
  same: "Kies twee verschillende teams. Je kunt hetzelfde team niet met zichzelf vergelijken.",
  empty: "Elk geselecteerd team heeft minstens één Pokémon nodig om te vergelijken.",
};

export class CompareView {
  constructor() {
    this.compare = document.getElementById("compare");
    const controls = document.createElement("div");
    controls.className = "compare-controls";
    this.first = this.createSelect("compare-first", "Eerste team", controls);
    this.second = this.createSelect("compare-second", "Tweede team", controls);
    this.result = document.createElement("div");
    this.result.className = "compare-result";
    this.result.setAttribute("aria-live", "polite");
    this.compare.replaceChildren(controls, this.result);
  }

  createSelect(id, text, controls) {
    const label = document.createElement("label");
    label.htmlFor = id;
    label.textContent = text;
    const select = document.createElement("select");
    select.id = id;
    const field = document.createElement("div");
    field.append(label, select);
    controls.append(field);
    return select;
  }

  onSelectTeams(handler) {
    const changed = () => handler(this.first.value, this.second.value);
    this.first.addEventListener("change", changed);
    this.second.addEventListener("change", changed);
  }

  render(teams, selection, comparison) {
    for (const [select, selected] of [[this.first, selection.first], [this.second, selection.second]]) {
      const placeholder = document.createElement("option");
      placeholder.value = "";
      placeholder.textContent = "Kies een team";
      const options = teams.map(({ id, name, count }) => {
        const option = document.createElement("option");
        option.value = id;
        option.textContent = `${name} (${count} ${count === 1 ? "lid" : "leden"})`;
        return option;
      });
      select.replaceChildren(placeholder, ...options);
      select.value = selected;
    }
    if (comparison.status !== "ready") {
      const explanation = document.createElement("p");
      explanation.textContent = EXPLANATIONS[comparison.status];
      this.result.replaceChildren(explanation);
      return;
    }
    this.renderTable(comparison);
  }

  renderTable({ first, second, rows }) {
    const table = document.createElement("table");
    const caption = document.createElement("caption");
    caption.textContent = "Teams vergelijken: som van de statistieken van alle leden";
    const head = document.createElement("thead");
    const heading = document.createElement("tr");
    for (const text of ["Statistiek", ...[first, second].map((team) =>
      `${team.name} (${team.count} ${team.count === 1 ? "lid" : "leden"})`), "Hoger totaal"]) {
      const th = document.createElement("th");
      th.scope = "col";
      th.textContent = text;
      heading.append(th);
    }
    head.append(heading);
    const body = document.createElement("tbody");
    for (const row of rows) {
      const tr = document.createElement("tr");
      tr.dataset.stat = row.stat;
      const label = document.createElement("th");
      label.scope = "row";
      label.textContent = STAT_LABELS[row.stat];
      tr.append(label);
      for (const [team, total] of [[first, row.firstTotal], [second, row.secondTotal]]) {
        const cell = document.createElement("td");
        cell.textContent = total ?? "Onbekend";
        if (row.winnerId === team.id) cell.className = "winner";
        tr.append(cell);
      }
      const outcome = document.createElement("td");
      if (row.result === "equal") outcome.textContent = "Gelijk";
      else if (row.result === "unknown") outcome.textContent = "Geen winnaar: een totaal is onbekend.";
      else outcome.textContent = `${row.winnerId === first.id ? first.name : second.name} heeft een hoger totaal.`;
      tr.append(outcome);
      body.append(tr);
    }
    table.append(caption, head, body);
    this.result.replaceChildren(table);
  }
}
