import { Pokemon } from "../Models/Pokemon.js";
import { Team } from "../Models/Team.js";

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const isStringArray = (value) => Array.isArray(value) && value.every((item) => typeof item === "string");
const isOptional = (value, check) => value === undefined || value === null || check(value);

export class TeamStorage {
  static SCHEMA_VERSION = 2;

  /** `storage` is standaard localStorage; een ander object kan worden meegegeven voor tests. */
  constructor(key = "pokemonTeamBuilder.team.v1", storage = null) {
    this.key = key;
    this.storage = storage;
  }

  // localStorage zelf kan een fout gooien (bijvoorbeeld bij geblokkeerde sitegegevens).
  getStorage() {
    return this.storage ?? localStorage;
  }

  /**
   * Leest het team. Geeft altijd `{ team, warning }` terug; `warning` is een tekst voor de
   * gebruiker als het lezen mislukt of de opgeslagen gegevens ongeldig zijn.
   * Opgeslagen gegevens worden hier nooit gewijzigd of verwijderd.
   */
  load() {
    let raw;
    try {
      raw = this.getStorage().getItem(this.key);
    } catch {
      return {
        team: new Team(),
        warning: "Je opgeslagen team kon niet worden gelezen. Opslaan in de browser is niet beschikbaar.",
      };
    }
    if (raw === null) return { team: new Team(), warning: null };

    try {
      const members = TeamStorage.parse(raw);
      return { team: new Team(members.map(Pokemon.fromJSON)), warning: null };
    } catch (error) {
      return {
        team: new Team(),
        warning: `${error.message} Het opgeslagen team blijft bewaard tot je het team wijzigt.`,
      };
    }
  }

  /** Gooit een Error als opslaan mislukt, zodat de controller het team kan laten staan. */
  save(team) {
    const data = { schemaVersion: TeamStorage.SCHEMA_VERSION, members: team.members };
    this.getStorage().setItem(this.key, JSON.stringify(data));
  }

  /** Controleert de opgeslagen JSON en geeft de ruwe leden terug; gooit een Error met uitleg. */
  static parse(raw) {
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      throw new Error("Je opgeslagen team is beschadigd (ongeldige JSON).");
    }

    const invalid = (reason) => new Error(`Je opgeslagen team is ongeldig: ${reason}.`);
    if (!isObject(data)) throw invalid("het is geen object");
    if (data.schemaVersion !== 1 && data.schemaVersion !== TeamStorage.SCHEMA_VERSION) {
      throw invalid(`onbekende versie (${JSON.stringify(data.schemaVersion)})`);
    }
    if (!Array.isArray(data.members)) throw invalid("members is geen lijst");
    if (data.members.length > Team.MAX_SIZE) {
      throw invalid(`meer dan ${Team.MAX_SIZE} leden`);
    }

    const ids = new Set();
    for (const [index, member] of data.members.entries()) {
      const problem = TeamStorage.memberProblem(member);
      if (problem) throw invalid(`lid ${index + 1}: ${problem}`);
      if (data.schemaVersion === TeamStorage.SCHEMA_VERSION) {
        if (!Number.isSafeInteger(member.memberId) || member.memberId < 1) {
          throw invalid(`lid ${index + 1}: teamlid-ID is geen positief geheel getal`);
        }
        if (ids.has(member.memberId)) throw invalid(`teamlid-ID ${member.memberId} komt dubbel voor`);
        ids.add(member.memberId);
      } else {
        // Versie 1 gebruikte het Pokédex-nummer als identiteit. Ken bij laden IDs toe.
        member.memberId = null;
      }
    }
    return data.members;
  }

  /** Geeft een omschrijving van wat er mis is met een opgeslagen lid, of null als het klopt. */
  static memberProblem(member) {
    if (!isObject(member)) return "geen object";
    if (!Number.isSafeInteger(member.id) || member.id < 1) return "id is geen positief geheel getal";
    if (typeof member.name !== "string" || !member.name.trim()) return "naam ontbreekt";
    if (!isOptional(member.sprite, (value) => typeof value === "string")) return "sprite is geen tekst";
    if (!isStringArray(member.types)) return "types is geen lijst met tekst";
    if (!isStringArray(member.abilities)) return "abilities is geen lijst met tekst";
    if (!isObject(member.stats)) return "stats ontbreekt";
    for (const stat of ["hp", "attack", "defense", "speed"]) {
      if (!isOptional(member.stats[stat], (value) => Number.isFinite(value) && value >= 0)) {
        return `stat ${stat} is geen getal`;
      }
    }
    if (member.sprites !== undefined) {
      if (!isObject(member.sprites)) return "sprites is geen object";
      if (!Object.values(member.sprites).every((url) => isOptional(url, (value) => typeof value === "string"))) {
        return "sprites bevat iets anders dan tekst";
      }
    }
    for (const flag of ["isShiny", "isFemale"]) {
      if (member[flag] !== undefined && typeof member[flag] !== "boolean") return `${flag} is geen boolean`;
    }
    if (!isOptional(member.varieties, Array.isArray)) return "varieties is geen lijst";
    return null;
  }
}
