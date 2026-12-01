# Pokémon Team Builder

Een groepsproject in JavaScript over objectgeoriënteerd programmeren en MVC.

Open `public/index.html` via een lokale webserver vanuit de projectmap.
Op Linux/macOS:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Op Windows (PowerShell of opdrachtprompt, met Python geïnstalleerd):

```powershell
py -m http.server 8000 --bind 127.0.0.1
```

Ga naar http://localhost:8000/public/index.html en zoek op naam (bijvoorbeeld
`pikachu`) of nummer (`25`). Zoeken werkt met de knop en met Enter.

Een Pokémon-nummer moet een positief heel getal zijn. Ongeldige nummers worden
geweigerd voordat er een API-verzoek wordt gedaan. Tijdens het laden kun je
opnieuw zoeken; alleen de laatste zoekopdracht werkt het resultaat bij.

De `SearchView` bevat de DOM-code. De `PokemonController` verwerkt de zoekopdracht
en haalt gegevens op met `PokeAPI`. `Pokemon.fromApi()` maakt er een Pokémon-object
van. De view toont de naam, het nummer, de afbeelding en het type.

Bij een zoekresultaat wissel je met **Shiny** tussen normale en shiny afbeeldingen.
Met **Geslacht** wissel je tussen de standaard en vrouwelijke afbeelding.
De knoppen werken samen en zijn uitgeschakeld als de benodigde afbeelding ontbreekt.
Deze keuze wordt bijgehouden in het `Pokemon`-object; er zijn geen extra API-verzoeken nodig.

**Details** toont automatisch de gevonden Pokémon: naam, nummer, types,
vaardigheden, gekozen variant en HP, aanval, verdediging en snelheid.
De `DetailView` ontvangt hetzelfde `Pokemon`-object als de `SearchView`.
Bij een nieuwe zoekopdracht worden de oude details gewist.

Ontbrekende types, vaardigheden en statistieken worden getoond als **Onbekend**.
Een echte statistiekwaarde van nul blijft nul. Bij een ontbrekende of niet te
laden afbeelding toont de zoekweergave de lokale MissingNo-afbeelding uit
`public/images/missingno.png`. De bron staat in `public/images/README.md`.

Onder **Andere vormen** kun je beschikbare vormen kiezen, zoals Alola, Galar of Mega.
De standaardvorm staat ook in de lijst. Een keuze laadt de bijbehorende afbeelding,
types, vaardigheden en statistieken en zet shiny en geslacht terug naar de standaard.
De vormen komen uit het `varieties`-veld van
[PokéAPI Pokémon Species](https://pokeapi.co/docs/v2#pokemon-species) en worden gecachet.
Als de vormenlijst niet kan laden, blijven de gewone details zichtbaar.

Kies onder het zoekveld een **type** om Pokémon van dat type te bladeren.
De dropdown laat `shadow`, `unknown` en `stellar` weg.
De lijst toont 20 namen per pagina; met **Vorige** en **Volgende** wissel je van pagina
(een knop is uitgeschakeld als er geen vorige of volgende pagina is). Een ander type
begint weer op pagina 1. Klik op een naam om de gegevens in **Details** te openen.
Mislukt het laden van de types of van een type, dan verschijnt **Opnieuw proberen**.
Antwoorden die door een nieuwere keuze zijn ingehaald worden genegeerd.
De `TypeView` bevat de DOM-code, de `TypeController` haalt de typen op via `PokeAPI`
en het `TypeBrowser`-model houdt de pagina bij.

Kies bij **Mijn teams** welk team je wilt bewerken: **Team A** of **Team B**.
In **Details** staat de bestemming op de knop, bijvoorbeeld **Toevoegen aan Team B**.
Die knop wordt ook bijgewerkt als je van team wisselt terwijl de details openstaan.
Elk team bevat maximaal zes leden; dezelfde Pokémon mag meerdere keren binnen en
buiten hetzelfde team voorkomen. Elk exemplaar en zijn gekozen variant worden
apart bewaard. Klik op de naam of afbeelding van een lid om een kopie in Details
te openen; een variant wisselen verandert het opgeslagen lid niet.

Met **Verwijderen** haal je alleen het gekozen exemplaar uit het actieve team.
Het aantal, de uitleg bij een leeg team en de vergelijking worden bijgewerkt nadat
opslaan is gelukt. Als opslaan mislukt, blijven beide teams, de weergegeven leden
en de vergelijking staan en verschijnt de bestaande foutmelding.

Kies onder **Vergelijken** een **Eerste team** en een **Tweede team**.
De tabel vergelijkt de **som** van HP, Attack, Defense en Speed van alle leden,
met de naam en het aantal leden van beide teams. Verschillende teamgroottes zijn
toegestaan; het is geen gevechtssimulatie. Beide teams moeten minstens één lid
hebben en je kunt hetzelfde team niet twee keer kiezen. Tot die tijd verschijnt
een uitleg. Dezelfde Pokémon-soort in verschillende teams mag wel.

Het hogere bekende totaal krijgt een markering en tekst met de teamnaam.
Gelijke bekende totalen tonen **Gelijk** zonder winnaar. Ontbreekt bij een lid
een statistiek, dan is die teamsom **Onbekend** en krijgt die rij geen winnaar.
Een echte nul blijft nul. Andere volledig bekende rijen kunnen wel een winnaar
hebben. Toevoegen en verwijderen verversen de totalen en dropdownaantallen;
geldige teamselecties blijven behouden, ook wanneer een team leeg wordt.

Teamacties gebruiken de combinatie van team-ID (`team-a` of `team-b`) en
`memberId`; `id` blijft het Pokédex-nummer. Team A behoudt de bestaande
opslagsleutel `pokemonTeamBuilder.team.v1`. Team B gebruikt
`pokemonTeamBuilder.teamB.v1`. Opslagversie 2 bewaart beide Pokémon-IDs.
Oude teams uit versie 1 worden als Team A geladen en pas bij de volgende
succesvolle wijziging naar versie 2 geschreven. Initialisatie schrijft niets;
ook ongeldige opgeslagen gegevens blijven staan tot je dat team wijzigt.
Laadwaarschuwingen noemen het getroffen team.

De API-service staat in `src/Services/pokeapi.js`, zodat de hoofdletters van het
pad overeenkomen met de imports. De browsercode werkt op Windows, Linux en macOS.

Voer de tests uit met Node.js 22 of nieuwer, zonder extra packages:

```sh
node --test
```

Open met de webserver actief de
[browsercontrole voor teams en vergelijking](http://localhost:8000/tests/browser/team-removal.html).
De twaalf checks gebruiken de echte teamdropdowns en vaste testgegevens. Ze testen
onafhankelijke teams, de bestemming bij open details, totalen, gelijke/ontbrekende/
nulwaarden, mislukte opslag, verwijderen en zes dubbele Pokémon per team.
Een geïsoleerde iframecontrole laadt versie 1/2 uit tijdelijke localStorage-sleutels,
wijzigt beide teams en herlaadt de pagina om herstel te controleren. De tijdelijke
sleutels worden na de controle opgeruimd; je eigen teams blijven behouden.

De extra browsercontrole staat in `tests/browser/search-and-details.cjs`.
Met de lokale webserver actief en Playwright beschikbaar in je ontwikkelomgeving:

```sh
node tests/browser/search-and-details.cjs
```

Deze controle gebruikt vaste API-testgegevens en test zoeken en details los van
de overige controllers. De bestaande afbeeldingsbug uit de laatste pull valt
buiten deze wijziging en deze geïsoleerde browsercontrole.
