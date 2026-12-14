# Multiple opponents: the player model, seat order, and games with more players (MODEL)

Stage: a · Owner: Chaqa · Started: 2026-12-14 · [Tracker](multiple-opponents-progress.md#workstreams) · [Plan](multiple-opponents-plan.md#phase-1-foundation-critical-path)

This document is MODEL's design. As the plan's [How a workstream runs](multiple-opponents-plan.md#how-a-workstream-runs)
says for Phase 1, it is reviewed with ThatSecondMouse (moyerr) and Veld before any implementation starts.

## Open questions for the reviewers

A running list of what Chaqa has left for the review to settle. Each item links to its detail. Add to it as questions
come up, and record each answer (who, when) here and in the decision it belongs to.

| # | Question | Belongs to | Options | Answer (who, when) |
|---|---|---|---|---|
| 1 | **Where are a format's game rules written down?** The engine needs two new facts per format: the player counts it allows, and whether it uses the Twin Suns counters. | MODEL-2 | (1) Add them to today's `IFormatRules`, beside the deck rules. (2) A format entry holding the game rules, with the deck rules inside it as `IDeckRules`. [Detail](#for-the-reviewers-where-a-formats-game-rules-live). | |
| 2 | **Who adds the `eliminated` flag on each player?** MODEL-1 settled that opponents, turn order, seat neighbours and "each player" effects skip eliminated players through this flag. | MODEL-1 | (1) MODEL's first PR adds it, always false until the game-flow project sets it. Opponents, turn order and neighbours filter on it from the start, VOCAB can build its "each player" helper on it straight away, and a spec can switch it on to check the filtering; but nothing can eliminate a player yet. (2) The game-flow project adds it with elimination. MODEL stays smaller, but the filtering and VOCAB's helper wait for it, or are written with nothing to filter on. The plan currently says MODEL adds no flag. | |
| 3 | **Should the state sent to clients carry each player's seat and team?** MODEL adds both facts; today each player's summary has neither, though `players` is filled in seat order. | MODEL-6 | (1) No change in this project; the client and server projects choose what to send when they build the UI for 3–4 players. No capture changes in MODEL's PRs. (2) Add each player's seat and team to their summary now. Checked against forceteki-client's `main` at `83e00084` (2026-12-12): the client validates no state schema, reads only named fields from each player, and its tests compare specific values from the captures, so extra fields would go unused rather than break anything. The cost of (2) is on the server side: every capture file changes (regenerated, and agreed with the client as the working agreements ask), and the fields' shape becomes part of the contract before the client has chosen what it needs. | |

Also for the review to agree to, since both widen MODEL's scope beyond the plan (MODEL-2):

- the shared "uses the Twin Suns counters" check, which the plan held for the Twin Suns format project, moves into
  MODEL's first PR;
- MODEL's first PR changes deck code next to the server project's area (the format-rules table and `twinSuns`' deck
  rules).

## Scope

MODEL gives the engine a model of the players at the table: who sits where, who is on which team, who a player's
opponents are, and whose turn comes next. It also lets a game be created with more than two players, in tests only.

It is done in two PRs:

- **First PR:** seat order, teams, opponents, turn order, retiring `.opponent`, and allowing games with more players
  (MODEL-1 to MODEL-4). It needs only MODEL-2 decided. It lands before tests can build such games, so the 1v1 suites
  cover it.
- **Second PR,** after HARNESS's first PR and the maintainer-held item V-39: enough of the action phase and of prompts
  for those games to run in tests. Passing (MODEL-5), the action window, clearing highlights, and menu prompts that a
  third player can see.

It leaves to others:

- **VOCAB:** the words card code uses for how players relate ("is an opponent of", "friendly", "each opponent"), and the
  helpers built on MODEL's `opponents` and `teammates`. MODEL provides the facts; VOCAB names the relationships.
- **HARNESS:** setting up games with 3 or 4 players in specs, and the smoke suite.
- **The game-flow project:** setup with 3 or more players, regroup ordering, elimination, and the end of the game. MODEL
  settles only what `opponents` and turn order will mean once elimination exists (MODEL-1).
- **The Twin Suns format and server projects:** offering `twinSuns` to players, Blast's damage to each opponent, and
  lobbies that seat 3–4 players. MODEL adds the `twinSuns` value with Faux Suns' rules (MODEL-2), but nothing in MODEL
  makes a game with more players reachable from a lobby.
- **The client project:** anything the client is sent. Whether MODEL adds each player's seat and team to the state, and
  so changes the captures, is with the reviewers (MODEL-6).

## Current behavior

Measured at `a4f135f87`. Paths are under `server/game/`.

### Players and their order

- [Game.ts](../../../server/game/core/Game.ts) keeps the players in `playersById`, a plain object keyed by player id,
  filled in the constructor in the order `details.players` gives them.
- `getPlayers()` returns `Object.values(playersById)`. JavaScript orders integer-like keys numerically and other keys by
  insertion, so the order follows the ids only by accident. In practice it matches the order given:
  - production ids are UUIDs (`UserFactory`), which are never integer-like, so the order is the lobby's;
  - the test harness uses `'111'` and `'222'` ([IntegrationHelper.js](../../../test/helpers/IntegrationHelper.js)),
    which sort numerically into the same order.

  So a seat order taken from `details.players` changes nothing for any game played today, including the seeded coin flip
  in `SetupPhase.chooseFirstPlayer`, which picks from `getPlayers()`.
- Two players with the same id would silently collapse into one entry of `playersById`. Nothing checks for it.
- The constructor asserts exactly two players, under `// TODO TWIN SUNS`.
- `getPlayersInInitiativeOrder()` sorts `getPlayers()` with a comparator that ignores its second argument
  (`(a) => (a.hasInitiative() ? -1 : 1)`), so it can only order two players. Its callers are the mulligan prompt, the
  resource prompt and the regroup phase, all in the game-flow project's area.

### Opponents

- [Player.ts](../../../server/game/core/Player.ts) has `public opponent: Player`, a plain field. `initialiseAsync()`
  sets it from `game.getOtherPlayer(this)`.
- `getOtherPlayer(player)` finds the first player whose **name** differs from `player.name`. It has three callers:
  `Player.initialiseAsync`, `Game.concede`, and one card, IG-11 (`IG-11ICannotBeCaptured.ts`).
- `.opponent` is read on 68 non-comment lines of engine code (67 at the plan's baseline), 302 in card code, and 3 in the
  test helpers.
- No undo state is involved: `opponent` is not a tracked field, and is never reassigned after setup.

The reads in the held projects' areas, which the first PR turns into explicit single-opponent calls:

| Held project | Site | What it reads |
|---|---|---|
| Game flow | `Game.onGameTimerExpired` (3 reads) | the opponent's timer, a draw, the winner on a timeout |
| Game flow | `Game.checkWinCondition` | the winner when one base is defeated |
| Game flow | `SetupPhase.chooseFirstPlayer` | the "Opponent" choice for the initiative |
| Game flow | `LoseGameSystem` | the winner when a card makes a player lose |
| Game flow | `Game.concede` | `getOtherPlayer`, the winner on a concession |
| Undo | `Game` rollback (2 reads: the confirmation prompt, and the approval checks) | who approves an undo |
| Undo | `InitiativePlayerFirstPrompt` (`hasShownChoiceToOpponent`) | whether the opponent has seen a choice |
| Undo | `UndoConfirmationPrompt.js` (2 reads) | blocking further requests, and the alert |
| Twin Suns format | `ClaimCounterSystem` (Blast) | the base Blast damages |

That is 12 `.opponent` reads plus conceding's `getOtherPlayer`. The plan counted 11 reads at kickoff (game flow 6, undo
5); Blast's read was listed under the Twin Suns format but not counted. The first PR converts all 12.

### Formats

- `Game` receives its format in `GameConfiguration.format`
  ([GameInterfaces.ts](../../../server/game/core/GameInterfaces.ts)), defaulting to Premier.
- `SwuGameFormat` ([Constants.ts](../../../server/game/core/Constants.ts)) is shared by the engine and the server. The
  server checks a requested format against it when creating a lobby or entering a queue, then against the match
  configuration tables (`MatchConfigurations.ts`); `MatchConfiguration.spec.ts` walks every value of the enum.
- The deck-side table `formatRules` in [SwuSetData.ts](../../../server/utils/deck/SwuSetData.ts) holds an
  `IFormatRules` per format, with `leaderCount`. The deck validator and the dev test-deck builder read it; the engine
  doesn't.
- `fauxSuns` is checked by `format === SwuGameFormat.FauxSuns` in `Game`, `Player`, `ActionWindow`, `ActionPhase` and
  `ClaimPlanCounterPutOnBottomSystem`. Its counter rules already count players: Pass stays disabled until
  `min(3, number of players)` counters are claimed.

### The action phase (second PR)

- [ActionPhase.ts](../../../server/game/core/gameSteps/phases/ActionPhase.ts) queues one
  [ActionWindow](../../../server/game/core/gameSteps/ActionWindow.ts) per action, and records whether it was a pass in
  `Game.prevActionPhasePlayerPassed`, a single boolean in the game's tracked state (`SnapshotInterfaces.ts`).
- `ActionWindow.pass()`:
  - if the previous player passed, both players are done for the phase (`passedActionPhase` on each);
  - else if the opponent has already passed for good (a claimed counter, or the initiative), the active player is done;
  - else it records the pass.
- `Game.rotateActivePlayer()` hands the turn to `.opponent` unless they are done, and ends the phase when both are.
- The action window offers the cards in `.opponent`'s discard pile, and clears `.opponent`'s highlights; so do
  `SelectCardPrompt` and `DistributeAmongTargetsPrompt`.
- `Card.isHiddenForPlayer` (used for every card summary a menu prompt sends) handles the controller and
  `controller.opponent`, and fails a contract for anyone else, so any menu prompt involving a card fails once a third
  player exists.
- LKI's item 4 of its phase 2 will add a flush at the end of the action phase in `ActionPhase`; LKI's per-action flush
  is already in `queueNextAction`.

## Rules

CR v9.0 (10/9/26) and the rulings in [rulings.md](../test-research/rulings.md):

| Rule | What it says | What MODEL does with it |
|---|---|---|
| 11.1.1, 12.1.1, 12.6.1.C | Multiplayer formats are for more than two players, "usually three or four"; Twin Suns is a multiplayer format; 12.6.1.C describes three- and four-player games. No maximum is set. Checked in the official PDF. | `twinSuns` allows 3 or 4 players (MODEL-2). |
| 11.2.3 | Turns go clockwise from the player with the initiative. | Turn order is the seat order, starting from a given player. |
| 11.2.4, 1.15.5.B | The action phase ends when every player has passed consecutively; taking the initiative counts as a pass. | MODEL-5, second PR. |
| 11.2.1 | Mulligans go clockwise, starting with the active player. | Turn order gives this, for the game-flow project to use. |
| 11.4.2 | "Opponent" is any one of the other players; "opponents" is each other player. In Always Two, only the other team (R2, R35). | `opponents` is every player on another team. |
| 11.3.2 | An eliminated player can't be affected by abilities. | MODEL-1. |
| 12.6.1 | Twin Suns: a player must pass after taking a counter, and can't take part again that phase. | The second PR keeps the `fauxSuns` rule that a claim is a pass for the rest of the phase. |
| R7 | "The player to their right" is the player before them in turn order. | The seat neighbour counter-clockwise. Two cards say it: Reveal Intentions and Impropriety Among Thieves. |
| R8 | In Always Two teammates sit side by side; seats within a team aren't defined. | The seat order can't assume each player is alone; the order within a team is the Always Two project's. |

R7 says "in turn order", but turn order skips players who have passed, and a seat neighbour shouldn't change when someone
passes. MODEL reads R7 as the neighbour in seat order, counter-clockwise; only elimination (MODEL-1) would skip a seat.

Nothing MODEL needs is left open by the rules.

## Decisions

MODEL-2 blocks the first PR. MODEL-1, MODEL-3 and MODEL-4 shape it. MODEL-5 is for the second PR. MODEL-6 is new: the
plan didn't ask it, but the first PR has to answer it.

| ID | Question | Options | Recommendation | Decided (who, when) |
|---|---|---|---|---|
| MODEL-2 | **What switch allows a game with more than two players, and where does the player count live?** Blocks the first PR. | **(a) A stub format.** A new `SwuGameFormat` value for 3–4 players, with no capabilities, which the Twin Suns format project fills in later. **(b) A setting on the game.** A field on `GameConfiguration`, say `maxPlayers` (2 unless given, at most 4), that allows more players in any format. In both, the player count itself is just how many players the game was given, the length of the seat order; nothing stores it separately. | First recommended (b). Chaqa chose a format value instead, and then which one. See [MODEL-2 in detail](#model-2-in-detail). | **A new format value, `twinSuns`, with Faux Suns' rules (two leaders, the counters) from the start.** `alwaysTwo` follows later, from the Always Two project. Chaqa, 2026-12-14; to be confirmed in the review with moyerr and Veld, because it moves the format-capability work into MODEL's first PR. `twinSuns` allows 3 or 4 players (11.1.1, 12.1.1, 12.6.1.C); 2-player games stay `fauxSuns`. Chaqa, 2026-12-14. Where a format's game rules live is [open question 1](#open-questions-for-the-reviewers). |
| MODEL-1 | **Once elimination exists, do eliminated players stay in `getPlayers()`, and are they left out of `opponents` and turn order?** The game-flow project builds elimination; this settles what the API will mean. | (a) They stay in `getPlayers()`; `opponents`, turn order and seat neighbours skip them. (b) They leave `getPlayers()` too. (c) They stay everywhere, and each caller filters. | **(a)**, as the plan recommends. `getPlayers()` is the seat order, and the engine's own callers (prompts, snapshots, timers, the state sent to clients, the lobby) still need every player. 11.3.2 says abilities can't affect an eliminated player, so they aren't anyone's opponent and don't take turns. One thing to hand on: 21 card files call `game.getPlayers()` to mean "each player", which under 11.3.2 should skip an eliminated player. VOCAB-1 should give "each player" its own helper, and CARDS moves those calls to it. Nothing is built for elimination now: `opponents` and turn order are each worked out in one place, so the game-flow project changes one function each. | **(a), with an `eliminated` flag on each player.** Eliminated players stay in `getPlayers()`; `opponents`, turn order and seat neighbours skip them; and effects that resolve over "each player" (such as discarding a card from each player) filter on the flag, through VOCAB's "each player" helper. The flag changes during a game, so it is tracked state, for undo. Official basis, checked in the CR v9.0 PDF: an eliminated player "cannot be affected by abilities" (11.3.2), takes no more actions (11.3.1), and "opponents" is "each other player in the game" (11.4.2), where 12.6.2 speaks of eliminating a player "from the game". Neighbours skipping an eliminated player is deduced, not stated. Chaqa, 2026-12-14. Who adds the flag is [open question 2](#open-questions-for-the-reviewers). |
| MODEL-3 | **How is `.opponent` retired?** | (a) A deprecated getter that asserts there is exactly one opponent; an explicit single-opponent call in the held projects' areas; the getter deleted when CARDS finishes. (b) Delete `.opponent` now and rewrite all ~370 reads. (c) A getter that quietly returns the first opponent. | **(a)**, as the plan recommends. (b) collides with the LKI codemod over the same card files, and (c) breaks "fail loudly". The details: `get opponent()` returns `getSingleOpponent()`, which fails with a `Contract` error naming the player and the number of opponents. It is marked `@deprecated`, so editors strike it through; it isn't linted until CARDS' rule. The 12 reads in held areas, and `Game.concede`, call `getSingleOpponent()` directly, with a comment naming the held project, so the tracker can count them apart from the reads this project still owes. `getOtherPlayer` matches by name; its one remaining caller is IG-11 (CARDS'), so it becomes a deprecated wrapper over `getSingleOpponent()`, compared by identity, and CARDS deletes it. The name follows Faux Suns' `getSingleLeader()`; VOCAB may rename it when its "exactly one player" helper (VOCAB-4) is designed, which is a one-line change. | **(a).** A deprecated `.opponent` getter that asserts exactly one opponent; `getSingleOpponent()`, with a comment naming the held project, at the 12 held-area reads and in `Game.concede`; `getOtherPlayer` a deprecated identity-based wrapper until CARDS removes IG-11's call; the getter deleted at M3. The name may change with VOCAB-4. Chaqa, 2026-12-14. |
| MODEL-4 | **How are teams modelled?** | (a) A team id on each player, fixed when the game is created, with everything else derived from it. (b) Team objects, each a tracked game object holding its players. (c) No teams until Always Two. | **(a)**, as the plan recommends. Each player gets `teamId`, a number fixed at creation; outside Always Two each player is a team of their own, numbered by seat. `opponents` (players on other teams) and `teammates` (others on the same team, none until Always Two) are worked out from it whenever they are read, never stored. Teams never change during a game, so nothing needs tracking for undo, and the Always Two project only changes how teams are assigned (a team on each player in `GameConfiguration`), not what they mean. (b) adds tracked state for something that never changes; (c) leaves no room for Always Two, which the plan requires. MODEL provides only `teamId`, `opponents` and `teammates`; relationship helpers such as "is an opponent of" are VOCAB's. | **(a).** A team id on each player, fixed when the game is created, one player per team outside Always Two; `opponents` and `teammates` derived from it, never stored. Checked in the official Doubles overview PDF: "Players form into teams of 2", and "Teammates are not opponents"; the CR v9.0 has no team rules, and nothing says teams change during a game. Shared turns and the shared initiative ("both players have the initiative") are the Always Two project's to solve; a team id makes them possible, since turn order can step by team. Chaqa, 2026-12-14. |
| MODEL-5 | **How does the engine know every player has passed consecutively?** Second PR. | (a) Each player carries a tracked "passed since the last action" flag; any action that isn't a pass clears every flag; the phase ends when every player has either passed since the last action or is out for the phase (`passedActionPhase`). (b) A tracked count of consecutive passes, compared with the number of players still taking turns. (c) Keep the single boolean. | **(a)**, if a format ever needs it. It says the rule (11.2.4) directly, and it copes with players who are out for the phase: a count can't tell which players' passes it holds once the rotation skips someone. (c) would end the phase after any two passes in a row. **But MODEL-2 makes it unnecessary for now:** the only format with more than two players is `twinSuns`, where a player can't pass while a counter is available and is out for the phase once they take one (12.6.1), so players never pass consecutively. Only the last player in a 4-player game passes, and that ends the phase. Always Two has no passing at all. So the second PR may need only (d): the turn goes to the next player in turn order who isn't out, the phase ends when every player is out, and a pass that 12.6.1 doesn't explain, in a game with more than two players, fails loudly. To settle at the second PR, with the specs HARNESS makes possible. | |
| MODEL-6 | **Does the state sent to clients change?** New. Seat order and teams are new facts a client could want. | (a) No change in this project; the client and server projects decide what to send. (b) Add each player's seat and team to `getState` now. | **(a).** `getState` already keys players by id, so it works with any number of them, and the seat order is the order players already come in. Sending seats and teams would change every capture, and there is no client to use them yet. No capture changes in either of MODEL's PRs. | For the reviewers: [open question 3](#open-questions-for-the-reviewers). Chaqa, 2026-12-14. |

### MODEL-2 in detail

The question is how a test asks the engine for a game with 3 or 4 players, while every lobby still gets exactly 2.

**(a) A stub format.** A new value in `SwuGameFormat`, say `twinSuns`, with no capabilities yet.

- For: it is the final shape. A real Twin Suns format will decide its player count, so the switch would already live
  where it ends up.
- Against:
  - `SwuGameFormat` isn't the engine's alone. The server validates requests against it, the deck validator and the dev
    test-deck route look it up in `formatRules`, and the client is sent it. A new value needs an `IFormatRules` entry
    (or those lookups fail), a check that lobbies and queues refuse it, and a name players could one day see. All of
    that is the Twin Suns format and server projects' work.
  - It ties the number of players to the format. A test couldn't run a 3-player game under Premier rules, or under
    `fauxSuns`, whose counter rules already count players, without the stub copying their rules.
  - "No capabilities" would have to be defined, and then undone by the project that fills the format in.

**(b) A setting on the game.** `GameConfiguration` gains a limit, say `maxPlayers`.

- For:
  - It is engine-only. `Lobby` never sets it, so production games keep the assert they have today.
  - It works with any format. Tests can play 3–4 players under Premier rules, which is what most of this project tests,
    and under `fauxSuns`, so the Twin Suns format project can later write specs for the 12.6.1 passing rules before its
    format exists.
  - It grows into (a)'s final shape without being undone: when the Twin Suns format exists, its project adds a player
    count beside `leaderCount` in `IFormatRules`, and the lobby passes it to the game as this setting.
- Against: production never uses the setting until the format project wires it up.

**How (b) would look:**

- `GameConfiguration.maxPlayers?: number`, documented as test-only until a format sets it.
- The constructor asserts `2 <= players.length <= maxPlayers`, and `maxPlayers <= 4` (11.1.1: multiplayer formats are "usually 3–4"
  players; Always Two has 4). With no setting, the message is today's "Game must have exactly 2 players".
- It also asserts that the player ids are unique, which nothing checks today.
- A server spec checks that every lobby game is created without it, so the switch can't reach production by accident.

**The decision (Chaqa, 2026-12-14): a format value, as `fauxSuns` is.**

A note on `fauxSuns`, for reviewers: it is not an official format. It is a stripped-down 1v1 version of Twin Suns, built
as a stepping stone towards Twin Suns and as something fun to play sooner. So the counter rules below are Twin Suns'
rules, which `fauxSuns` borrows for its 1v1 version; `twinSuns` is the real format, and `fauxSuns` follows it rather
than the other way round.

Three follow-up choices shaped it:

- **Which format.** A general section 11 multiplayer format (ordinary decks, one leader, no counters, which 11.1.2
  allows) was considered, so that this project's specs would never change when Twin Suns arrived. Chaqa chose the real
  formats instead: `twinSuns` now, and `alwaysTwo` later from the Always Two project.
- **What `twinSuns` does from the start.** It could start with no rules of its own, to be filled in by the Twin Suns
  format project, but then every multiplayer spec written before then would change when the counters arrived. Chaqa
  chose Faux Suns' rules from the start: two leaders, and the Blast, Plan and initiative counters, which the engine
  already has and whose logic already counts players.
- **How many players.** 3 or 4. Checked against the official CR v9.0 PDF: multiplayer formats "are for games with more
  than two players, usually three or four" (11.1.1); "Twin Suns is a special multiplayer format" (12.1.1); and the only
  Twin Suns rule that names a count describes three- and four-player games (12.6.1.C). The CR sets no maximum, so 4 is
  a choice: allowing more could be a follow-up project, but it isn't planned. Two-player games stay `fauxSuns`.

**How it looks:**

- `SwuGameFormat.TwinSuns = 'twinSuns'`.
- **Deck rules.** `twinSuns` gets the same `formatRules` entry as `fauxSuns` (80 cards, one copy of each, two
  leaders), which is what 12.2 says, and the same card-pool and set legality (`DeckValidator`'s Unlimited pool, TS26 in
  `SwuSetData`), so the dev test-deck builder can build its decks.
- **Format capabilities.** The engine's `format === SwuGameFormat.FauxSuns` checks become one shared check that a
  format uses the Twin Suns counters, true for `fauxSuns` and `twinSuns`: `Game` (`assertFauxSuns` and
  `hasUnclaimedClaimableCounter`), `Player` (the claimed-counter checks and their two state fields), `ActionWindow`'s
  claim buttons, `ActionPhase`'s counter reset, and `ClaimPlanCounterPutOnBottomSystem`. The plan held this for the Twin
  Suns format project; it moves into MODEL's first PR, which the review should agree to.
- **Player counts.** Each format says how many players it allows; the constructor asserts the game's count is one of
  them, and that the player ids are unique. `twinSuns` allows 3 or 4; every format played today, `fauxSuns` included,
  allows exactly 2. The count itself is just how many players the game was given. Where these facts are written down
  is [for the reviewers](#for-the-reviewers-where-a-formats-game-rules-live).
- **Kept out of production.** `twinSuns` isn't in the match configuration tables, so lobbies and queues refuse it
  (`MatchConfiguration.spec.ts` already checks every format value it doesn't list). Offering it, and a feature flag like
  `fauxSunsAccess`, are the Twin Suns format and server projects' work.
- **Left with the Twin Suns format project:** Blast's damage to each opponent's base. Until then, Blast's read goes
  through `getSingleOpponent()`, so in a game with 3 or more players it fails loudly instead of hitting one player.
- **HARNESS:** multiplayer specs use `twinSuns`, so the harness needs the second leader and the counter-claiming helper
  to work with more players. Both exist for `fauxSuns` (the helper's `'fauxSuns'` check in `GameFlowWrapper` becomes
  the shared check).

#### For the reviewers: where a format's game rules live

The engine needs two new facts about each format: the player counts it allows, and whether it uses the Twin Suns
counters. Chaqa leaves the choice between two shapes to the review.

Today `formatRules` in [SwuSetData.ts](../../../server/utils/deck/SwuSetData.ts) holds one `IFormatRules` per format,
and every field in it is about decks:

| Field | What it means |
|---|---|
| `minDeckSize` | The smallest legal deck, not counting leader and base |
| `maxCardCopies` (optional) | Copies allowed of each card; left out means no limit |
| `bannedCards` | The format's ban list, keyed by card id |
| `rotationBlockCount` (optional) | How many recent rotation blocks of sets are legal |
| `leaderCount` | Leaders per deck |

The deck validator reads it through `ISetCatalog`, which tests can replace with their own copy. Some format-related
deck rules sit elsewhere: each set's legal formats (in the same file), and `DeckValidator`'s checks for Open,
`fauxSuns` with the Unlimited pool, and Limited.

**Option 1: everything in today's format rules.** Add the two facts to `IFormatRules`, beside `leaderCount`:

```ts
interface IFormatRules {
    minDeckSize: number;
    maxCardCopies?: number;
    bannedCards: Map<string, IBannedCard>;
    rotationBlockCount?: number;
    leaderCount: number;
    playerCounts: number[];        // twinSuns: [3, 4]; every other format: [2]
    usesTwinSunsCounters: boolean; // twinSuns and fauxSuns
}
```

- For: the smallest change; one entry per format; the deck code reads it as it does today.
- Against: one type holds two kinds of rules, deck rules and game rules, and the engine reads a table built for the
  deck validator (and the test catalogs that replace it must fill in game rules they don't use).

**Option 2: format rules that contain the deck rules.** Each format's entry holds its game rules, and its deck rules
as a nested part. Today's `IFormatRules` is renamed `IDeckRules`:

```ts
interface IFormatRules {
    playerCounts: number[];        // twinSuns: [3, 4]; every other format: [2]
    usesTwinSunsCounters: boolean; // twinSuns and fauxSuns
    deckRules: IDeckRules;         // minDeckSize, maxCardCopies, bannedCards, rotationBlockCount, leaderCount
}
```

- For: still one entry per format, so a new format (`alwaysTwo` later) is added in one place, while deck rules and game
  rules stay apart. The deck validator, the dev test-deck builder and the test catalogs keep working with deck rules
  only, through `.deckRules`.
- Against: a rename that touches the deck validator, the test-deck builder and three test files
  (`DeckValidatorTestUtils.ts`, `CommonDeckRuleTests.ts`, `OpenValidator.spec.ts`).

**Either way:**

- The table stays where it is, in `SwuSetData.ts`, and the engine reads it from there. It is plain data, so the engine
  depending on it is harmless; moving it into the engine's core would bring in ban lists the engine never uses.
- It changes deck code next to the server project's area, so the review agrees to it along with the counter check.

## Implementation

### First PR: seat order, teams, opponents, and allowing more players

Mostly in `core/Game.ts`, `core/Player.ts` and `core/Constants.ts`, plus the held-area call sites listed above, the
files with a `fauxSuns` check, and the deck-side tables in `server/utils/deck/`.

1. **The `twinSuns` format** (MODEL-2). The new value, its deck rules, the shared counter check in place of the
   `fauxSuns` checks, each format's allowed player counts, and the constructor's checks; the `TODO TWIN SUNS` goes.
2. **Seat order.** A `readonly` array of players, in the order `details.players` gives them. `getPlayers()` returns a
   copy in seat order, so no caller can reorder the seats (today's `getPlayersInInitiativeOrder` sorts the array
   `getPlayers()` returns). `playersById` stays, for lookups by id. Seats never change during a game, so nothing needs
   tracking for undo.
3. **Teams** (MODEL-4). `Player.teamId`; `Player.opponents` and `Player.teammates`, worked out from the seat order and
   the team ids.
4. **Turn order.** `Game.getTurnOrder(startingPlayer)`: every player in seat order, starting with `startingPlayer`.
   `getPlayersInInitiativeOrder()` becomes `getTurnOrder(initiativePlayer)`, which gives the same two-player order as
   today. With more players, mulligans, resources and regroup then run clockwise; the game-flow project confirms or
   changes that.
5. **Seat neighbours** (R7). The player to a player's right (the previous seat) and to their left (the next seat). Two
   cards use "the player to their right"; CARDS moves them over.
6. **Retiring `.opponent`** (MODEL-3). The field becomes the deprecated asserting getter; `Player.initialiseAsync` stops
   setting it; the 12 held-area reads and `Game.concede` call `getSingleOpponent()`; `getOtherPlayer` becomes the
   deprecated identity-based wrapper.
7. **The tracker.** The burn-down gets a command for `getSingleOpponent(` and the measurements at this PR's commit.

**Specs.** The plan makes this PR the exception: it lands before HARNESS can set up games with more players, so the full
1v1 normal and undo suites, the lint and validation checks, and `npm run capture-states -- --check` show it changes
nothing (unless the reviewers choose to send seats and teams, open question 3, in which case the captures are
regenerated in this PR and agreed with the client). Two optional additions, if the reviewers want them:

- a spec that creates a Premier `Game` with three players, and checks it is refused;
- in `twinSuns`, a spec of the model alone: seat order, `opponents`, turn order from each seat, neighbours, and
  `.opponent` failing loudly. It needs only the constructor, not setup, so it doesn't wait for HARNESS. Where it sits
  depends on which harness `validate-specs` accepts for it.

### Second PR: enough of the action phase for those games to run

After HARNESS's first PR and V-39. In `core/Game.ts`, `core/gameSteps/ActionWindow.ts`,
`core/gameSteps/phases/ActionPhase.ts`, `core/snapshot/SnapshotInterfaces.ts`, `core/gameSteps/prompts/SelectCardPrompt.ts`,
`core/gameSteps/prompts/DistributeAmongTargetsPrompt.ts` and `core/card/Card.ts`.

1. **Passing** (MODEL-5). `prevActionPhasePlayerPassed` is replaced by the chosen tracking; `ActionWindow.pass()` and
   `Game.rotateActivePlayer()` hand the turn to the next player in turn order who isn't out for the phase. A claimed
   counter, or the initiative, still puts a player out for the rest of the phase.
2. **The action window** offers every opponent's discard pile, and clears every other player's highlights.
3. **Card-selection prompts** clear every other player's highlights.
4. **Menu prompts.** `Card.isHiddenForPlayer` treats every player who isn't the card's controller as it treats the
   opponent today. VISIBILITY-1 may refine this later.
5. **Coordinate with LKI phase 2**, which adds a flush at the end of the action phase in `ActionPhase`.

## Verification

**First PR:** the 1v1 suites, as above. The model specs, if added, are the only specs with more players.

**Second PR,** in `twinSuns`, each with 3 players, and with 4 where the count matters:

- turns go clockwise from the player with the initiative, skipping players who are out for the phase;
- claiming any counter (the initiative, Plan or Blast) puts a player out for the rest of the phase;
- Pass stays disabled until `min(3, number of players)` counters are claimed; with 3 players the phase ends at the third
  claim, and with 4 the last player's pass ends it (Blast's damage stays pending under the Twin Suns format project);
- the action window offers a third player's discard pile;
- a menu prompt involving a card works for a third player.

These go in HARNESS's smoke suite, with any gap left pending under its owner's name.

## Log

- **2026-12-14.** Stage a started on branch `Multiplayer_Phase1_Model`. Mapped `Game`, `Player`, `ActionWindow`,
  `ActionPhase`, the format types and `Card.isHiddenForPlayer` at `a4f135f87`. Found that seat order taken from
  `details.players` matches today's `getPlayers()` order in every real game (UUID ids, and the harness's ordered
  ids); that nothing checks player ids are unique; that Blast's `.opponent` read in `ClaimCounterSystem` is a 12th
  held-area read; and that 21 card files use `game.getPlayers()` for "each player", which MODEL-1 hands to VOCAB.
  Added MODEL-5 (passing, second PR) and MODEL-6 (the state sent to clients).
- **2026-12-14, MODEL-2.** Recommended a test-only game setting. Chaqa chose a format value instead, as `fauxSuns` is:
  `twinSuns` now and `alwaysTwo` later, with `twinSuns` playing by Faux Suns' rules from the start so that no
  multiplayer spec changes when the format is finished. That moves the shared counter check into MODEL's first PR, for
  the review to confirm. It also means games with more than two players never pass consecutively (12.6.1), so MODEL-5
  may shrink to skipping players who are out. Then, after checking the official CR v9.0 PDF (11.1.1, 12.1.1,
  12.6.1.C), Chaqa set `twinSuns` to 3 or 4 players, with 2-player games staying `fauxSuns`, an unofficial 1v1
  stepping stone. More players could be a later project, but isn't planned. Where a format's game rules live is left
  to the reviewers, with two options: added to today's format rules, or a format entry that contains the deck rules.
- **2026-12-14, MODEL-1.** Checked 11.3 and 11.4.2 in the official PDF. Chaqa chose (a): eliminated players stay in
  `getPlayers()`, and `opponents`, turn order and neighbours skip them, with an `eliminated` flag on each player that
  those lists and "each player" effects filter on. Who adds the flag went to the reviewers, and a running list of
  open questions for the reviewers was started at the top of this document, holding it and the format-rules question.
- **2026-12-14, MODEL-3.** Chaqa chose (a), the plan's recommendation: the asserting, deprecated getter, explicit
  `getSingleOpponent()` calls in held areas, and deleting the getter at M3.
- **2026-12-14, MODEL-4.** Read the official Doubles overview PDF (the CR has no team rules). Chaqa chose (a): a team id
  on each player, fixed at creation, with opponents and teammates derived from it. Shared turns and the shared
  initiative stay with the Always Two project.
- **2026-12-14, MODEL-6.** Checked forceteki-client's latest `main` (`83e00084`, 2026-12-12): extra per-player fields
  in the state would go unused, not break the client or its capture-based tests. Chaqa left the choice to the
  reviewers (open question 3).
