export class Team {
  static MAX_SIZE = 6;
  static STATS = ["hp", "attack", "defense", "speed"];

  constructor(members = [], name = "Team") {
    this.name = name;
    // Oude opgeslagen teams hebben nog geen teamlid-ID. Bestaande IDs blijven stabiel.
    const usedIds = new Set(members.map((member) => member.memberId));
    this.members = members.map((member) => {
      if (member.memberId !== null) return member;
      const copy = member.clone();
      let memberId = 1;
      while (usedIds.has(memberId)) memberId++;
      copy.memberId = memberId;
      usedIds.add(memberId);
      return copy;
    });
  }

  /** Een ontbrekende waarde maakt alleen die teamsom onbekend; nul blijft bekend. */
  getTotals() {
    return Object.fromEntries(Team.STATS.map((stat) => {
      const values = this.members.map((member) => member.stats?.[stat]);
      const total = values.every(Number.isFinite)
        ? values.reduce((sum, value) => sum + value, 0)
        : null;
      return [stat, total];
    }));
  }

  has(id) {
    return this.members.some((p) => p.memberId === id);
  }

  isFull() {
    return this.members.length >= Team.MAX_SIZE;
  }

  /** Voegt een Pokemon toe; gooit een Error als dat niet mag. */
  add(pokemon) {
    if (this.isFull()) {
      throw new Error(`Je team zit vol (maximaal ${Team.MAX_SIZE}).`);
    }
    const member = pokemon.clone();
    let memberId = 1;
    while (this.has(memberId)) memberId++;
    member.memberId = memberId;
    this.members.push(member);
  }

  /** Geeft een nieuw team met de Pokemon erbij, zonder dit team te wijzigen. */
  withMember(pokemon) {
    const candidate = new Team([...this.members], this.name);
    candidate.add(pokemon);
    return candidate;
  }

  remove(id) {
    this.members = this.members.filter((p) => p.memberId !== id);
  }

  /** Geeft een kandidaatteam zonder het lid, zonder dit team te wijzigen. */
  withoutMember(id) {
    const candidate = new Team([...this.members], this.name);
    candidate.remove(id);
    return candidate;
  }

  get(id) {
    return this.members.find((p) => p.memberId === id);
  }
}
