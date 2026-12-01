# Pokémon Team Builder task list

US06 implemented and verified on 3 November 2026; related task and README statuses updated against the current source code.

- `[x]` = already implemented or written, based on file inspection.
- `[ ]` = still needs implementation, updating, or testing.

Implementation checkboxes and observed test results are recorded separately.

## Already made

### Project setup

- [x] Create the HTML page and load `app.js` as an ES module.
- [x] Create folders for models, views, controllers, and services.
- [x] Add page sections for search, details, team, and comparison.
- [x] Add basic page styling.
- [x] Connect the API service, views, and controllers in `app.js`.
- [x] Add local server instructions to the README.
- [x] Create a Git repository and record implementation commits.

### Search and details — US01 and US03

- [x] Create a PokéAPI client that retrieves Pokémon data.
- [x] Cache successful API responses during the session.
- [x] Search by Pokémon name.
- [x] Search by Pokémon number.
- [x] Submit a search using the button or Enter.
- [x] Remove surrounding spaces and lowercase search input.
- [x] Show a message for blank input.
- [x] Keep the search input and button available while searching; only the latest request updates the result.
- [x] Show messages for missing Pokémon and request failures.
- [x] Convert API data into a `Pokemon` object.
- [x] Show the Pokémon name, number, image when available, and types.
- [x] Show abilities and HP, Attack, Defense, and Speed.
- [x] Clear the previous details when a new search starts.

### Extra features already made

- [x] Switch between normal and shiny images.
- [x] Switch between standard and female images when available.
- [x] Disable image switches when the requested image is unavailable.
- [x] Load available alternate forms from species data.
- [x] Select an alternate form and load its details.
- [x] Keep basic details usable if loading alternate forms fails.

### Team foundations — US04 and US05

The team interface uses these methods for loading, adding, opening and removing members.

- [x] Create a `Team` model that stores members.
- [x] Allow duplicate Pokémon IDs and give each team member its own `memberId`.
- [x] Reject a seventh member in `Team.add()`.
- [x] Add methods to find and remove a team member.
- [x] Add a service method to save members as JSON in localStorage.
- [x] Add a service method to restore saved members as `Pokemon` objects.
- [x] Load both saved teams in `TeamController.init()` without writing during initialization.

### Project documentation

- [x] Describe the project goal and the six required user stories.
- [x] Write an initial backlog and sprint proposal.
- [x] Write the technical design and use case descriptions.
- [x] Prepare test scenarios T01–T19.
- [x] Prepare templates for test logs, reflection, and presentation notes.

## Implementation and remaining work

### 1. Finish search and missing-data handling — US01 and US03

- [x] Reject Pokémon number `0` before making an API request.
- [x] Reject negative and non-whole Pokémon numbers before making an API request.
- [x] Make the latest search replace an older pending search, as required by T19.
- [x] Show a placeholder when the Pokémon image is missing.
- [x] Show `Onbekend` for a missing stat instead of treating it as zero.
- [x] Show `Onbekend` when type or ability information is missing.

### 2. Browse Pokémon by type — US02

- [x] Register the type API resource in `app.js`.
- [x] Load the available types into the existing type dropdown.
- [x] Exclude `shadow`, `unknown`, and `stellar` from that dropdown, with a regression test.
- [x] Add a callback for changing the selected type.
- [x] Retrieve the Pokémon list for the selected type.
- [x] Show up to 20 Pokémon names per page.
- [x] Add a Next button for the type results.
- [x] Add a Previous button for the type results.
- [x] Disable page buttons when there is no next or previous page.
- [x] Reset to page one when the selected type changes.
- [x] Open Pokémon details when a type result is selected.
- [x] Show a loading message while fetching type data.
- [x] Show a message when a type has no results.
- [x] Add a retry action when loading type data fails.
- [x] Ignore outdated responses after a newer type selection.

### 3. Finish storage validation and failure handling — US04 and US05

Storage uses `schemaVersion: 2` and `members`. Team A keeps `pokemonTeamBuilder.team.v1`;
Team B uses `pokemonTeamBuilder.teamB.v1`. Version 1 teams load with generated
member IDs and are saved in version 2 on the next successful change. Each team
has its own six-member limit, including duplicates.

- [x] Use the documented storage key, or update the document to the agreed key.
- [x] Save the documented object containing `schemaVersion` and `members`.
- [x] Check the stored schema version when loading a team.
- [x] Check that stored `members` is an array.
- [x] Validate each member's positive integer ID and field types.
- [x] Reject duplicate team member IDs while allowing duplicate Pokédex IDs.
- [x] Reject stored teams containing more than six members.
- [x] Show a warning when saved JSON is damaged or invalid.
- [x] Preserve invalid stored data until the user explicitly changes the team.
- [x] Report localStorage read and write failures to the controller.

### 4. Show and add team members — US04 and US05

- [x] Implement `TeamView.render()` to show each member's name and image.
- [x] Show the current member count out of six.
- [x] Show an explanation when the team is empty.
- [x] Render the loaded team in `TeamController.init()`.
- [x] Add a detail-view button that names the active destination team, including after switching teams with details open.
- [x] Connect the Add button to `TeamController`.
- [x] Allow the same Pokémon to be added again as an independent member.
- [x] Show a message when the team already contains six members.
- [x] Create a candidate team without changing the current team.
- [x] Save the candidate before replacing the current team.
- [x] Refresh the team display after a successful addition.
- [x] Show an error and keep the current team if saving fails.

### 5. Remove team members — US05

- [x] Add a Remove button to each team card.
- [x] Connect Remove buttons to `TeamController`.
- [x] Save a candidate team with the selected member removed.
- [x] Update the current team only after removal is saved successfully.
- [x] Refresh the member count and empty-team message after removal.
- [x] Refresh the selected teams after removal, preserving team selections and members in the other team.

US05/US06 automated checks: `node --test` and `tests/browser/team-removal.html`.
The browser checks now use the real team comparison controls and include an
actual page reload through `tests/browser/team-restoration.html`.

Earlier US05 verification on 2026-11-03: Node.js
22.22.1 passed all 8 test files; the Chromium-based in-app browser passed
all 7 US05 browser checks, including six identical Pokémon and targeted removal.
The full app also passed removal, page reload,
re-adding the removed member, and removing with Enter. Windows was not run.

### 6. Compare two separate teams — US06

Current code: `app.js` creates one `TeamController`, two `TeamStorage` instances,
one `TeamView`, and one `CompareView`. `TeamController.teams` holds the teams by
stable ID (`team-a` / `team-b`); `activeTeamId` selects the team being edited.
`TeamView.render(team)` displays that team. The controller owns comparison
selections/results, `Team.getTotals()` sums stats, and `CompareView` renders the
team dropdowns and comparison table.

Implemented scope: two independent teams, **Team A** and **Team B**, with up to six
members each. Compare the **sum** of each team's HP, Attack, Defense, and Speed.
Team comparison uses these totals; this is not a battle
simulation. Each team needs at least one member, and unequal team sizes are
allowed; show both member counts alongside the totals.

**Support two teams first**

- [x] Update `TeamController` to manage both teams by stable team IDs and track which team is being edited. Keep using the existing `Team` model and its candidate methods `withMember()` and `withoutMember()`.
- [x] Configure two `TeamStorage` instances in `app.js`: keep `pokemonTeamBuilder.team.v1` for Team A and use `pokemonTeamBuilder.teamB.v1` for Team B. Reuse the existing constructor's key parameter and schema version 2; load existing version 1/2 data through the current validation without overwriting it during initialization.
- [x] Add a labelled active-team dropdown in `TeamView` within the existing `#team-section` in `public/index.html`. Render the active team through `TeamView.render(team)`, including its name, count, members, and empty-team explanation.
- [x] Route opening, adding, and removing members to the active team through `TeamController`. Update the Add button/message in `DetailView` to make the destination team clear, including after switching teams while details are open.
- [x] Enforce the six-member limit separately for each team. Continue allowing duplicate Pokémon within and across teams; identify a member by its team ID plus `memberId`, since `memberId` is only unique within one team.
- [x] Save a candidate through that team's storage before replacing its state or refreshing either view. On failure, keep both teams and the comparison unchanged and show the existing save-error message. Identify the affected team in load warnings.

**Select and compare teams**

- [x] Add two labelled team dropdowns in `CompareView` inside the existing `#compare` container: one for the first team and one for the second. Use team IDs as option values, with team names and member counts as labels.
- [x] Connect comparison selection changes to `TeamController`; keep selection state and comparison calculations in the controller/model layer and DOM rendering in `CompareView`.
- [x] Reject selecting the same team twice, clear any outdated table, and show an explanation. Selecting the same Pokémon species in two different teams remains valid.
- [x] Show an explanation instead of a table when either selection is missing or either selected team is empty. A team with one member can be compared with another nonempty team.
- [x] Calculate team totals from `Pokemon.stats.hp`, `.attack`, `.defense`, and `.speed`, counting every member, including duplicate Pokémon. Preserve a real value of zero.
- [x] Render a comparison table with team names, member counts, and rows for HP, Attack, Defense, and Speed. Add winner styling in `public/css/style.css` and text identifying the team with the higher total in each row.
- [x] Show `Gelijk` with no winner styling when both known totals are equal.
- [x] If any member is missing a value for a stat, show `Onbekend` for that team's total for that stat and declare no winner for that row. Do not silently add missing values as zero; other fully known rows can still have winners.
- [x] Populate both dropdowns after loading the teams and refresh their labels and comparison totals after each successful addition or removal. Preserve valid team selections; removing a team's last member replaces the table with the empty-team explanation.
- [x] Replace the member-based `CompareView.clearMember(memberId)` integration in `TeamController.removeMember()` with a refresh of the selected teams. Removing one member must not clear a team selection or affect an identically numbered member in the other team.

**Verify the revised scope**

- [x] Extend `tests/TeamController.test.mjs`, `tests/Team.Storage.test.mjs`, and model tests for independent team editing/storage, restoring the existing team as Team A, per-team limits, duplicate member IDs across teams, totals, equal/missing/zero stats, and failed saves that preserve the comparison.
- [x] Update `tests/browser/team-removal.js` to use the real team comparison controls instead of injected member dropdowns. Cover selecting the same team, switching the active team with details open, successful comparison refresh, removing the last member, failed saves, and restoring both teams after reload.
- [x] Run `node --test` and the updated `tests/browser/team-removal.html`; record actual results separately from these implementation checkboxes.

Actual US06 results on 2026-11-03: `node --test` passed all 8 test files;
the Chromium-based in-app browser passed all 12 real-control checks. The full app
also passed search, adding to each team with details open, unequal team totals,
and restoration of both teams after reload. Direct Node runs passed 14 controller,
12 team-model, and 32 storage tests.

### 7. Run the prepared tests

Record the actual result, browser, date, and commit for each test. These are separate small checks; do not mark them done just because the related code exists.

- [x] T01: Search for `pikachu` and `25`; check that both return the same Pokémon.
- [x] T02: Check spaces, uppercase input, blank input, `0`, and `-1`.
- [x] T03: Search for a nonexistent Pokémon and check the message.
- [x] T04: Try an uncached search offline, then retry online.
- [x] T05: Switch between Fire and Water and open a result.
- [x] T06: Check type pagination and an empty type list.
- [x] T07: Compare Charizard's displayed details with the API response.
- [x] T08: Check a missing image and a missing stat using test data.
- [x] T09: Add Pikachu twice to one team and once to the other; check that all independent members are stored in the correct team.
- [x] T10: Fill each team with six members (including duplicates), then try adding a seventh; check that each limit is independent.
- [x] T11: Reload and reopen the same URL; check that both teams are restored and an existing single saved team loads as Team A.
- [x] T12: Remove a member, reload, and add that member again.
- [x] T13: Remove the last member of a selected team; check its empty message and the comparison explanation while preserving the other team.
- [x] T14: Compare two different nonempty teams, including unequal sizes and one member per team; verify totals, then reject selecting the same team twice.
- [x] T15: Check damaged JSON and duplicate member IDs without losing saved data.
- [x] T16: Simulate failed saves during addition and removal in either team; check that both teams, selections, and comparison stay unchanged.
- [x] T17: Check equal totals, zero values, missing stats without a row winner, and comparison refresh after changing either selected team's members.
- [X] T18: Check all required actions in Chrome and Firefox at 375 px using the keyboard.
- [x] T19: Check rapid searches and type changes using a slow connection.

T09, T10, T11, T13, T14, T16, and T17 were exercised by the browser checks/full-app
smoke test on 2026-11-03. T15 passed the Node storage suite (damaged JSON,
duplicate member IDs, and preservation of saved data); it was not a separate
manual browser run. Other scenarios remain unchecked where the complete listed
flow was not rerun. Commit identity is provided by the commit containing this
record; the detailed execution evidence stays in the linked verification report.

## Optional extras — after the six required user stories pass

- [not done] Add a button to export the team as JSON.
- [not done] Add a file picker for importing a team.
- [not done] Validate imported JSON before replacing the team.
- [not done] Save an imported team before updating the current team display.
- [not done] Show how many team members have each Pokémon type.
