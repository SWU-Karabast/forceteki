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
| 4 | **Who builds Blast's damage to each opponent's base?** Found in review. With 3 or 4 players nobody may pass while a counter is available (12.6.1.A), so all three counters are taken every round, Blast included. Blast must "deal 1 damage to each opponent's base" (12.5.2.A), but `ClaimCounterSystem` damages only `player.opponent.base`, which under MODEL-3 fails loudly with more than one opponent. So until it is built, every 3- or 4-player `twinSuns` game crashes when Blast is taken, and no multiplayer spec can finish a round. | MODEL-2 | (1) **Recommended (Chaqa):** MODEL's second PR builds it on `player.opponents`, one damage event per opponent's base so prevention effects and triggers see each separately. It is small, the rule is clear, and the second PR is where 3-player action phases start working; it widens MODEL's scope a third time. (2) It stays with the Twin Suns format project, and the plan's dependency table records that no multiplayer spec can cross an action phase until it lands, putting that project on Phase 1's critical path. (3) Revisit MODEL-2 so that multiplayer specs use a format without counters. | |
| 5 | **When does the game check that its player count suits its format?** Found in review. Lobbies pass the format when they create a game, but the integration harness creates every game in a `beforeEach` with two players and no format, so it is Premier (`IntegrationHelper.js:73`, `GameFlowWrapper.js:25-45`); `setupTestAsync` then sets the format on the game afterwards (`GameStateBuilder.js:114`), and the dev test-game route uses the same builder. `Game.format` is a plain, changeable field. A check at creation would see Premier in every test, so it would refuse any 3- or 4-player `twinSuns` game, and a later change of format would skip it. Faux Suns never met this: its count is always 2, and its rules read the format only during play. | MODEL-2 | (1) **Recommended (Chaqa):** check at creation, and have the harness pass the format (and its players) in when it creates the game, as lobbies do: the harness creates the game in `setupTestAsync`, once the spec's options are known, rather than in `beforeEach`, and `Game.format` becomes read-only. The cleanest end state, but it reworks HARNESS's helpers in or before MODEL's first PR, which changes the plan's order (MODEL's first PR, then HARNESS's) or MODEL's scope. (2) Check when the game starts (`initialiseAsync`), by which time tests and lobbies have both set the format, and lock the format from then on, as Faux Suns' rules effectively rely on today. MODEL's first PR touches no test helper. Either way, HARNESS has to teach the harness to seat 3 or 4 players, since its `beforeEach` always seats 2. | |
| 6 | **How much can MODEL's second PR prove on its own, and how do MODEL and VOCAB wait on each other?** Found in review; to raise with the team. The second PR is meant to make a 3-player action phase run, with specs to show it. But each time a player gets the turn, the engine works out what every card could do, and part of that work is in code other workstreams own, which still reads `.opponent`: which units can attack what, and which cards can be played on which targets, goes through VOCAB's code (`BaseCardSelector`, `AbilityResolver`, `TargetResolver`); and sending the game state to the players reads `.opponent` for every active ongoing effect that comes from a card, in VISIBILITY's code (`OngoingEffectEngine`). So after the second PR, a 3-player turn only works on a "bare" board: no ready units that could attack, no cards in hand that need a target, leaders without targeted actions, and no ongoing effects from cards. Two of the second PR's planned checks ("a card menu works for a third player", "a third player's discard pile is offered") can't pass until VOCAB's changes land. VOCAB's own specs, in turn, need the second PR to get through an action phase. The plan's dependency table records neither direction. (Separately, HARNESS's first PR can only take a 3-player game as far as setup: the first action window fails until the second PR.) | MODEL, VOCAB, VISIBILITY, HARNESS | (1) **Recommended:** the second PR's specs use bare boards only; the card-menu and discard-pile checks are written now but stay pending under VOCAB and VISIBILITY; the plan's dependency table records that MODEL's second PR and VOCAB each need the other for some specs; HARNESS's handoff says its first PR's 3-player specs stop at setup. (2) Widen the second PR to fix those VOCAB and VISIBILITY reads too: more scope for MODEL, and it would get ahead of VOCAB's design of how those reads should work. (3) Reorder, so VOCAB's engine changes land before MODEL's second PR: VOCAB's own specs would then have no working action phase to run on until MODEL's second PR. | |
| 7 | **Is each player's list of opponents worked out once, or on every read?** Found in review. Today `.opponent` is stored once at the start of the game, so reading it is instant. As first written, MODEL works it out on every read: look at every seat, keep the players on other teams (and, later, not eliminated), build a list, and check there is exactly one. That is cheap once, but `.opponent` is read in about 370 places, some inside tight loops: looking for enemy cards reads it once per card on every target check (`BaseCardSelector`), and it runs on every state sent to every player (`OngoingEffectEngine`). That could slow the engine and the test suite noticeably. | MODEL-3, MODEL-4 | (1) **Recommended (Chaqa):** work it out once. Seats and teams never change during a game, so each player's opponents (and teammates) are built when the game is created and then simply read. Once elimination exists, the list is filtered only when someone has actually been eliminated. Nothing that undo can change is stored this way, so undo can't go out of step. Time the full test suite before and after. MODEL-4's "never stored" then reads "worked out once from the fixed seats and teams, never stored separately where it could drift". (2) Work it out on every read, time the suite, and optimise only if it is measurably slower: simpler, but a slowdown might be found late. | |
| 8 | **Does the first PR need specs for its new behaviour?** Found in review. The plan lets MODEL's first PR rely on the 1v1 suites alone, because the test tools can't build bigger games yet. Those suites prove 1v1 hasn't changed, but in a 2-player game the new parts are invisible: turn order from each seat with 3 or 4 players, seat neighbours, opponents and teammates, `.opponent` failing loudly with more than one opponent, the checks that refuse duplicate player ids and the wrong number of players, and the `twinSuns` deck rules. | MODEL | (1) **Recommended:** make two kinds of spec required, neither needing HARNESS. Deck specs: add `twinSuns` to the deck-validator specs that cover `fauxSuns` today (`TwinSunsValidator.spec.ts`, `TestDecklistBuilder.spec.ts`); deck checks look at one deck at a time, so the number of players doesn't matter. A model spec: create games with 3 and 4 players directly, without the 2-player test tools, and check seats, opponents, turn order from every seat, neighbours, `.opponent` failing, and the two checks. It needs a small way to create a game outside `GameFlowWrapper` (which always seats two) and an exemption in `scripts/validateSpecs.ts`, as `EventWindow.spec.ts` has; how it passes the format depends on question 5. (2) Keep them optional, as the plan allows, and test the new behaviour once HARNESS can build bigger games: less work now, but a mistake in turn order or neighbours could go unnoticed until then. | |
| 9 | **How is turn order stored?** Raised by Chaqa in review. Turn order, neighbours ("the player to their left/right") and each player's opponents all come from the order players sit in. The question is what the engine stores and what it works out from that. | MODEL-1, MODEL-3 | (1) **Fixed seats and a flag** (as first written): the seat list never changes, each player has a tracked `eliminated` flag, and the next player, neighbours, opponents, turn order and the players still in the game are all worked out from those two. One source of truth; each "next player" step skips eliminated seats. (2) **A circle of `nextPlayer` links** (Chaqa): each player stores the next player in turn order; when a player is eliminated, the player before them points past them. Passing the turn is one step, eliminated players leave turn order on their own, and walking the circle from any player gives the players still in the game, clockwise from there. The links change during the game, so they must be tracked state for undo; `eliminated` should then mean "no longer in the circle" rather than be a second, separate flag that could disagree; "the player to their right" needs a `previousPlayer` link too, or a walk round the circle; and under Always Two's shared turns "next" may mean the next team. | |
| 10 | **Should the Twin Suns and multiplayer specs run in a separate test command?** Raised by Chaqa in review. Today the specs are split into groups, each with its own configuration and commands: the game group (`jasmine-game.json`: engine and card specs, run by `npm test`, `npm run test-parallel` and the undo run `npm run test-undo`), the non-game group (`jasmine-nongame.json`: server specs, with its own fast command `npm run test-nongame`), and the captures (`jasmine-capture.json`, not run by `npm test`). `npm run validate-specs` checks that each spec sits in the right group, and CI runs each group's commands. Without a decision, the new 3- and 4-player specs (MODEL's, HARNESS's smoke suite, and the Twin Suns format's) would simply join the game group, as today's `fauxSuns` specs do. | MODEL, HARNESS; CI | (1) **Keep them in the game group**, perhaps in their own folder so they can be run alone by passing that folder's path. Every existing command and CI run covers them with no new setup, including the undo run; but anyone running the whole suite also runs them, and while many are pending (questions 4 and 6) they add pending specs to every run. (2) **A separate group and command**, for example `jasmine-multiplayer.json` and `npm run test-multiplayer`, left out of the game group. They can be run quickly on their own, and kept apart from the 1v1 suites while the multiplayer work is unfinished; but CI needs new steps for the group (including its undo run, since `test-undo` reads only the game group's configuration), `validate-specs` must learn the new group, and a 1v1 change that breaks multiplayer is caught only if that command is run too. Who sets it up is HARNESS, with the smoke suite. | |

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
  (MODEL-1 to MODEL-4). It can start once the review confirms MODEL-2 and answers open questions 1, 2, 3, 5, 7, 8 and 9,
  since each changes what it contains. It lands before tests can build such games, so the 1v1 suites show that 1v1
  hasn't changed; whether it also needs specs of its own for the new behaviour is open question 8.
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
- `.opponent` appears on 68 non-comment lines of engine code (67 at the plan's baseline): 67 reads, plus the line in
  `Player.initialiseAsync` that sets it, which the first PR removes. It appears on 302 lines in card code. In the test
  helpers it appears on 3 lines: 2 read the engine's `Player.opponent`, and 1 reads the test wrapper's own `opponent`
  shortcut (`PlayerInteractionWrapper.ts`), which HARNESS handles.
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

The win check also assumes two players without reading `.opponent`: if two bases are defeated at once it records
those two players as drawing, and it ignores any larger number. With 3 players that would silently crown the losers,
so the first PR guards it (Implementation, step 7).

That is 12 `.opponent` reads plus conceding's `getOtherPlayer`. The plan counted 11 reads at kickoff (game flow 6, undo
5); Blast's read was listed under the Twin Suns format but not counted. The first PR converts all 12.

### Formats

- `Game` receives its format in `GameConfiguration.format`
  ([GameInterfaces.ts](../../../server/game/core/GameInterfaces.ts)), defaulting to Premier. Only lobbies pass it
  there: the integration harness creates every game as Premier in a `beforeEach` and sets the public `format` field
  afterwards (`GameStateBuilder.js:114`). See [open question 5](#open-questions-for-the-reviewers).
- `SwuGameFormat` ([Constants.ts](../../../server/game/core/Constants.ts)) is shared by the engine and the server. The
  server checks a requested format against it when creating a lobby or entering a queue, then against the match
  configuration tables (`MatchConfigurations.ts`); `MatchConfiguration.spec.ts` walks every value of the enum.
- The deck-side table `formatRules` in [SwuSetData.ts](../../../server/utils/deck/SwuSetData.ts) holds an
  `IFormatRules` per format, with `leaderCount`. The deck validator and the dev test-deck builder read it; the engine
  doesn't.
- In the engine, `fauxSuns` is checked by `format === SwuGameFormat.FauxSuns` in `Game`, `Player`, `ActionWindow`,
  `ActionPhase` and `ClaimPlanCounterPutOnBottomSystem`. Its counter rules already count players: Pass stays disabled
  until `min(3, number of players)` counters are claimed.
- Outside the engine, four more places check for `fauxSuns`. Each needs something different for `twinSuns`:

  | Where | What it does with `fauxSuns` | What `twinSuns` needs there |
  |---|---|---|
  | The server's lobby creation (`GameServer.ts`) | Only players with the Faux Suns feature flag may create a Faux Suns lobby. | Nothing yet. `twinSuns` can't reach lobbies at all; offering it behind a flag is the server project's job. |
  | The match configuration table (`MatchConfigurations.ts`) | Lists Faux Suns as a format that lobbies and queues may offer. | Nothing. Leaving `twinSuns` out of this table is what keeps it out of production. |
  | The deck code (`DeckValidator.ts`, `SwuSetData.ts`) | Allows every set with the Unlimited card pool, and lists Faux Suns among the formats the Twin Suns set (TS26) is legal in. | The same treatment, in the first PR's step 1. |
  | A test helper (`GameFlowWrapper.js`) | When a spec ends the action phase, Faux Suns players claim counters instead of passing. | The same for `twinSuns`. HARNESS's helper; see the Implementation section for who changes it. |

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
| 12.5.3, 12.5.4, 12.6.1.A | Twin Suns: a player who takes a counter "is considered to have 'passed' for their action and must 'pass' for any subsequent actions they would take that round", though they still resolve abilities triggered on their cards (12.5.3); one counter per player per round (12.5.4); players "may only pass if there are no counters available to take" (12.6.1.A). Checked in the official PDF. | MODEL-5: with 3–4 players, taking a counter puts a player out for the phase, and the phase ends when everyone is out. |
| R7 | "The player to their right" is the player before them in turn order. | The seat neighbour counter-clockwise. Two cards say it: Reveal Intentions and Impropriety Among Thieves. |
| R8 | In Always Two teammates sit side by side; seats within a team aren't defined. | The seat order can't assume each player is alone; the order within a team is the Always Two project's. |

Play goes clockwise, so the next player sits to a player's left and "the player to their right" (R7) is the one who
plays just before them, the seat neighbour counter-clockwise: at a table seated A, B, C, D, A's left is B and A's right
is D. Only elimination (MODEL-1) skips a seat.

Nothing MODEL needs is left open by the rules.

## Decisions

MODEL-2 blocks the first PR. MODEL-1, MODEL-3 and MODEL-4 shape it. MODEL-5 is for the second PR. MODEL-6 is new: the
plan didn't ask it, but the first PR has to answer it.

| ID | Question | Options | Recommendation | Decided (who, when) |
|---|---|---|---|---|
| MODEL-2 | **What switch allows a game with more than two players, and where does the player count live?** Blocks the first PR. | **(a) A stub format.** A new `SwuGameFormat` value for 3–4 players, with no capabilities, which the Twin Suns format project fills in later. **(b) A setting on the game.** A field on `GameConfiguration`, say `maxPlayers` (2 unless given, at most 4), that allows more players in any format. In both, the player count itself is just how many players the game was given, the length of the seat order; nothing stores it separately. | First recommended (b). Chaqa chose a format value instead, and then which one. See [MODEL-2 in detail](#model-2-in-detail). | **A new format value, `twinSuns`, with Faux Suns' rules (two leaders, the counters) from the start.** `alwaysTwo` follows later, from the Always Two project. Chaqa, 2026-12-14; to be confirmed in the review with moyerr and Veld, because it moves the format-capability work into MODEL's first PR. `twinSuns` allows 3 or 4 players (11.1.1, 12.1.1, 12.6.1.C); 2-player games stay `fauxSuns`. Chaqa, 2026-12-14. Where a format's game rules live is [open question 1](#open-questions-for-the-reviewers). |
| MODEL-1 | **Once elimination exists, do eliminated players stay in `getPlayers()`, and are they left out of `opponents` and turn order?** The game-flow project builds elimination; this settles what the API will mean. | (a) They stay in `getPlayers()`; `opponents`, turn order and seat neighbours skip them. (b) They leave `getPlayers()` too. (c) They stay everywhere, and each caller filters. | **(a)**, as the plan recommends. `getPlayers()` is the seat order, and the engine's own callers (prompts, snapshots, timers, the state sent to clients, the lobby) need every player only for what every player sees (the game state sent to each player, including an eliminated one who stays to watch). 11.3.2 says abilities can't affect an eliminated player, so they aren't anyone's opponent and don't take turns. One thing to hand on: 21 card files call `game.getPlayers()`, in two different ways. About 13 mean "each player": the effect does something to every player (each player discards, draws, creates a Credit token), for example Smoke and Cinders, Every Day More Lies, Rodian Bondsman and Raze to Ruin. Under 11.3.2 these should skip an eliminated player, so VOCAB-1 should give "each player" its own helper, and CARDS moves them to it. The other 8 or so only go through every player to collect cards from the whole board, such as every unit in an arena or every base: Bombing Run, Outmaneuver, Blood Sport, Guerilla Insurgency, Treacherous Minefield, Luke Skywalker (See You Around, Kid), Relief Frigate and Vermillion (Qi'ra's Auction House). An eliminated player's cards have left the game (11.3.1), so skipping them makes no difference to these. **Note for VOCAB (Chaqa):** consider keeping "get all players" and "get all units of all players" as separate functions, so a card that wants the board's units says so rather than walking the players; `Game.getArenaUnits()` already does the second for units in the arenas. Nothing is built for elimination now: `opponents` and turn order are each worked out in one place, so the game-flow project changes one function each. **Handed to the game-flow project (found in review; Chaqa, 2026-12-14):** the engine's own uses of the full list that really mean "players still in the game", to switch once elimination exists: the prompt that waits for every player (`AllPlayerPrompt`, used by mulligans and resources), which would otherwise wait forever on an eliminated player; regroup's draw, resources and readying (`RegroupPhase`); the counter count (`Game.hasUnclaimedClaimableCounter`), which would otherwise count a player who can't take a counter, so the phase could never end; "each player" effects (`OngoingPlayerEffect`), per-player trigger checks (`TriggeredAbility`) and random choices among players (`RandomSelectionSystem`). `.opponent` counts only players still in the game, so once a 3-player game is down to two it works again (each has one opponent), and it fails loudly only while more than one opponent remains. The exact list is settled in later phases. | **(a), with an `eliminated` flag on each player.** Eliminated players stay in `getPlayers()`; `opponents`, turn order and seat neighbours skip them; and effects that resolve over "each player" (such as discarding a card from each player) filter on the flag, through VOCAB's "each player" helper. The flag changes during a game, so it is tracked state, for undo. Official basis, checked in the CR v9.0 PDF: an eliminated player "cannot be affected by abilities" (11.3.2), takes no more actions (11.3.1), and "opponents" is "each other player in the game" (11.4.2), where 12.6.2 speaks of eliminating a player "from the game". Neighbours skipping an eliminated player is deduced, not stated. Chaqa, 2026-12-14. Who adds the flag is [open question 2](#open-questions-for-the-reviewers). |
| MODEL-3 | **How is `.opponent` retired?** | (a) A deprecated getter that asserts there is exactly one opponent; an explicit single-opponent call in the held projects' areas; the getter deleted when CARDS finishes. (b) Delete `.opponent` now and rewrite all ~370 reads. (c) A getter that quietly returns the first opponent. | **(a)**, as the plan recommends. (b) collides with the LKI codemod over the same card files, and (c) breaks "fail loudly". The details: `get opponent()` returns `getSingleOpponent()`, which fails with a `Contract` error naming the player and the number of opponents. It is marked `@deprecated`, so editors strike it through; it isn't linted until CARDS' rule. The 12 reads in held areas, and `Game.concede`, call `getSingleOpponent()` directly, with a comment naming the held project, so the tracker can count them apart from the reads this project still owes. `getOtherPlayer` matches by name; its one remaining caller is IG-11 (CARDS'), so it becomes a deprecated wrapper over `getSingleOpponent()`, compared by identity, and CARDS deletes it. The name follows Faux Suns' `getSingleLeader()`; VOCAB may rename it when its "exactly one player" helper (VOCAB-4) is designed, which is a one-line change. | **(a).** A deprecated `.opponent` getter that asserts exactly one opponent; `getSingleOpponent()`, with a comment naming the held project, at the 12 held-area reads and in `Game.concede`; `getOtherPlayer` a deprecated identity-based wrapper until CARDS removes IG-11's call; the getter deleted at M3. The name may change with VOCAB-4. Chaqa, 2026-12-14. |
| MODEL-4 | **How are teams modelled?** | (a) A team id on each player, fixed when the game is created, with everything else derived from it. (b) Team objects, each a tracked game object holding its players. (c) No teams until Always Two. | **(a)**, as the plan recommends. Each player gets `teamId`, a number fixed at creation; outside Always Two each player is a team of their own, numbered by seat. `opponents` (players on other teams) and `teammates` (others on the same team, none until Always Two) are worked out from it whenever they are read, never stored. Teams never change during a game, so nothing needs tracking for undo, and the Always Two project only changes how teams are assigned (a team on each player in `GameConfiguration`), not what they mean. (b) adds tracked state for something that never changes; (c) leaves no room for Always Two, which the plan requires. MODEL provides only `teamId`, `opponents` and `teammates`; relationship helpers such as "is an opponent of" are VOCAB's. | **(a).** A team id on each player, fixed when the game is created, one player per team outside Always Two; `opponents` and `teammates` derived from it, never stored. Checked in the official Doubles overview PDF: "Players form into teams of 2", and "Teammates are not opponents"; the CR v9.0 has no team rules, and nothing says teams change during a game. Shared turns and the shared initiative ("both players have the initiative") are the Always Two project's to solve; a team id makes them possible, since turn order can step by team. Chaqa, 2026-12-14. |
| MODEL-5 | **How does the engine know the action phase is over?** Second PR. | (a) Two paths: 2-player games keep today's logic (the phase ends after two passes in a row, a claim counting as a pass, as 1.15.5.C needs); games with 3–4 players use "out": taking a counter puts a player out for the phase, each time the turn would reach them after that they are skipped (their automatic pass), and the phase ends when everyone is out. (b) A general rule for any number of players: each player carries a tracked "passed since the last action" flag, cleared whenever anyone acts, and the phase ends when everyone has passed since the last action or is out. | **(a).** Only `twinSuns` has 3–4 players, and there every player ends up out: with 3 players the third claim ends the phase; with 4, once three counters are taken the last player acts until they pass (12.6.1.C). The review showed the first draft's premise wrong: it said players never pass consecutively, but the engine records each claim as a pass (`ActionWindow.claimCounter` calls `pass`), so a second claim in a row reaches the two-player branch that reads `.opponent`. (b) suits a future format where passing doesn't put a player out; none is planned, and it would change 1v1. | **(a).** 2-player games unchanged; with 3–4 players, taking a counter puts a player out (each later turn is their automatic pass), and the phase ends when everyone is out. Chaqa's framing: taking a counter isn't really a pass; it makes the player pass permanently whenever the turn comes back. The rules still treat the counter-taking action itself as a pass (12.5.3, 1.15.5.B), which matters only to card text that asks whether a player passed: handed to VOCAB and CARDS. Chaqa, 2026-12-14. |
| MODEL-6 | **Does the state sent to clients change?** New. Seat order and teams are new facts a client could want. | (a) No change in this project; the client and server projects decide what to send. (b) Add each player's seat and team to `getState` now. | **(a).** `getState` is laid out to support any number of players (they are keyed by id, in seat order), but work is still needed before it can build the state for 3 or 4: it asks for a player's single opponent when listing ongoing effects (VISIBILITY's) and, in request-undo mode, when showing whether an undo needs approval (the undo project's). See question 6. Sending seats and teams would change every capture, and there is no client to use them yet. No capture changes in either of MODEL's PRs. | For the reviewers: [open question 3](#open-questions-for-the-reviewers). Chaqa, 2026-12-14. |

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
- The constructor asserts `2 <= players.length <= maxPlayers`, and `maxPlayers <= 4` (11.1.1: multiplayer formats are for "more
  than two players, usually three or four"; Always Two has 4). With no setting, the message is today's "Game must have exactly 2 players".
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
- **Blast's damage to each opponent's base** (12.5.2.A). The plan leaves it with the Twin Suns format project. Until it
  is built, Blast's read goes through `getSingleOpponent()`, so in a game with 3 or more players it fails loudly instead
  of hitting one player; and since every 3- or 4-player round takes Blast, no round can finish. Who builds it is
  [open question 4](#open-questions-for-the-reviewers).
- **HARNESS:** multiplayer specs use `twinSuns`, so the harness needs the second leader and the counter-claiming helper
  to work with more players. Both exist for `fauxSuns`, but the main test helper, `GameFlowWrapper.js`, assumes two
  players in several places, which the review found:
  - It is built with exactly two players, `player1` and `player2`, and there is no way to give it a third or fourth.
  - `noMoreActions()`, which specs use to end the action phase quickly, looks for the player who can act among
    `player1` and `player2` only, so with 4 players it would never find players 3 or 4. In Faux Suns mode it claims
    the counters, so with more players it also reaches Blast (open question 4).
  - `allPlayersInInitiativeOrder()` puts the initiative player first with a sort that only works for two players; with
    3 or 4, the order after the first player would be wrong.
  - Its `'fauxSuns'` check is a plain string comparison. It becomes the shared "this format uses the counters" check,
    so that `twinSuns` gets the same handling.

  The file is HARNESS's, so these are HARNESS's to change, in its first PR. The one exception: if open question 5 is
  answered (1), with the harness creating the game with its format and players, that part of the rework may come in
  or before MODEL's first PR, as question 5 says.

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
- Against: one table would mix two kinds of rules. Deck rules (deck size, copy limits, bans) are read only by the deck
  validator, when a player submits a deck; game rules (player counts, the counters) are read only by the engine, while a
  game is played. The engine would be reading a table that was built for the deck validator, and anyone changing one
  kind of rule would be editing the same entry as the other.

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
files with a `fauxSuns` check, and the deck code in `server/utils/deck/` (`SwuSetData.ts` and `DeckValidator.ts`).

1. **The `twinSuns` format** (MODEL-2). The new value, its deck rules, the shared counter check in place of the
   `fauxSuns` checks, each format's allowed player counts, and the constructor's checks; the `TODO TWIN SUNS` goes.
   `twinSuns` follows exactly the same deck construction and validation rules as `fauxSuns` (Chaqa), so every place
   the deck code treats `fauxSuns` specially treats `twinSuns` the same way. The review found three that are more than
   a table entry:
   - **Which sets a deck may use** (`DeckValidator.getLegalSets`). With the Unlimited card pool, Faux Suns has a special
     case that allows every set. `twinSuns` needs the same case: without it, a `twinSuns` deck with the Unlimited pool
     reaches a deliberate failure further down the function ("Card pool 'unlimited' is not supported"), so validation
     would crash rather than reject the deck.
   - **The Twin Suns set (TS26)** keeps its own list of the formats it is legal in (`SwuSetData.ts`), today Eternal and
     Faux Suns. `twinSuns` is added, or a `twinSuns` deck couldn't use any TS26 card.
   - **A new run-time link from the engine to the deck code.** Today the engine borrows only type definitions from
     `server/utils/deck/` and never reads its data while a game runs. Under either answer to open question 1, the engine
     reads each format's allowed player counts when a game is set up, so this is the first time it depends on the deck
     code at run time. That is not a problem, but it is new, and the reviewers should know.
2. **Seat order.** A `readonly` array of players, in the order `details.players` gives them. `getPlayers()` returns a
   copy of the seat array, not the array itself. Today `getPlayers()` builds a new array on every call, so a caller
   that sorts the result (as `getPlayersInInitiativeOrder` does) changes nothing else. Once the seats are kept in one
   stored array, handing that array out would let such a caller reorder the seats for the rest of the game, so it hands
   out a copy. `playersById` stays, for lookups by id. Seats never change during a game, so nothing needs
   tracking for undo.
3. **Teams** (MODEL-4). `Player.teamId`; `Player.opponents` and `Player.teammates`, worked out from the seat order and
   the team ids. Both lists are in clockwise order starting with the player to the player's left (the next seat), so
   at a table seated A, B, C, D, A's opponents are B, C, D and C's are D, A, B. Anything that walks the list ("each
   opponent", "in player order") or shows it (CHOICE's buttons) then goes clockwise from that player, as R9 and 11.2.3
   need, without sorting it again. Found in review; decided: Chaqa, 2026-12-14.
4. **Turn order.** `Game.getTurnOrder(startingPlayer)`: every player in seat order, starting with `startingPlayer`.
   `getPlayersInInitiativeOrder()` becomes `getTurnOrder(initiativePlayer)`, which gives the same two-player order as
   today. With more players, mulligans, resources and regroup then run clockwise; the game-flow project confirms or
   changes that. Before anyone has the initiative, today's function quietly returns the players in seat order;
   MODEL keeps that unchanged. Its three callers (mulligans, resources, regroup) all run after the initiative is chosen.
   How the first initiative player is picked with more players (at random, as today, or perhaps by the lobby host) and
   what turn order means before then are left to the game-flow and server projects (Chaqa, 2026-12-14). `getTurnOrder(controller)` is also the building block for R9's "in player order", which CHOICE and
   TRIGGER use rather than writing their own.
5. **Seat neighbours** (R7). The player to a player's right (the previous seat) and to their left (the next seat). Two
   cards use "the player to their right"; CARDS moves them over.
6. **Retiring `.opponent`** (MODEL-3). The field becomes the deprecated asserting getter; `Player.initialiseAsync` stops
   setting it; the 12 held-area reads and `Game.concede` call `getSingleOpponent()`; `getOtherPlayer` becomes the
   deprecated identity-based wrapper.
7. **A guard on the win check.** `Game.checkWinCondition` fails loudly in a game with more than two players, with a
   comment that the game-flow project replaces it with the multiplayer rule (12.7). Found in review: with 3 players,
   two bases defeated at once would record the two losers as sharing the win, and three would do nothing, and neither
   reads `.opponent`, so MODEL-3's getter can't catch it. Decided: Chaqa, 2026-12-14.
8. **The tracker.** The burn-down table's numbers are measured by hand, with the `git grep` commands listed under it.
   This PR adds one for the held calls, and fills in the measurements at its commit:

   ```bash
   git grep -n 'getSingleOpponent(' -- 'server/game/*.ts' 'server/game/*.js' | wc -l
   ```

   Three of the results are not held calls: the method's own definition, the deprecated `.opponent` getter that calls
   it, and the deprecated `getOtherPlayer` wrapper. Subtract them. Which project each held call belongs to is in
   "Current behavior" above (game flow, undo, the Twin Suns format); the calls carry no special comment, since a code
   search finds them all when each project comes to replace them.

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

1. **Passing** (MODEL-5). Two-player games keep `prevActionPhasePlayerPassed` and today's logic unchanged. With 3–4
   players, taking a counter puts the player out for the phase; `ActionWindow.pass()` and `Game.rotateActivePlayer()`
   hand the turn to the next player in turn order who isn't out, and the phase ends when everyone is out. A claim no
   longer reaches the two-player branch that reads `.opponent`.
2. **The action window** offers every opponent's discard pile, and clears every other player's highlights.
3. **Card-selection prompts** clear every other player's highlights.
4. **Menu prompts.** `Card.isHiddenForPlayer` treats every player who isn't the card's controller as it treats the
   opponent today. VISIBILITY-1 may refine this later.
5. **Coordinate with LKI phase 2**, which adds a flush at the end of the action phase in `ActionPhase`.

## Verification

**First PR:** the 1v1 suites, as above, which show that 1v1 hasn't changed. The model and deck specs, if open question 8
makes them required, are the only specs with more players.

**Second PR,** in `twinSuns`, each with 3 players, and with 4 where the count matters:

- turns go clockwise from the player with the initiative, skipping players who are out for the phase;
- claiming any counter (the initiative, Plan or Blast) puts a player out for the rest of the phase;
- Pass stays disabled until `min(3, number of players)` counters are claimed; with 3 players the phase ends at the third
  claim, and with 4 the last player's pass ends it. Every 3- or 4-player round takes Blast, so these can only pass once
  Blast damages each opponent's base; who builds that is open question 4;
- the action window offers a third player's discard pile;
- a menu prompt involving a card works for a third player.

The last two can't pass until VOCAB's changes land, because working out what a card can do still reads `.opponent` in
VOCAB's code (open question 6). Until then they are written but stay pending under VOCAB's name, and the other specs
use "bare" boards: no ready units that could attack, no cards in hand that need a target, and no ongoing effects from
cards.

The new 3- and 4-player specs also pass under `npm run test-undo`, which runs each spec, rewinds the game to its start
with the undo system, and runs it again. That checks that the new state (who is out for the phase, and how turn order
is stored) rewinds correctly; the 1v1 specs never exercise it.

These go in HARNESS's smoke suite, with any gap left pending under its owner's name.

## Plan and tracker updates after the review

The review found plan and tracker text that MODEL's decisions contradict. The plain facts are already corrected (12
held-area reads rather than 11, and MODEL-5 in the tracker's register). The rest waits for the open questions'
answers, and is applied together in the PR that records them, so the plan changes once.

| Change | Where | Waits on |
|---|---|---|
| "There is no `eliminated` flag" becomes the flag MODEL-1 chose, and who adds it | Plan, MODEL section ("Retiring `.opponent`" and the following bullets) | Questions 2 and 9 |
| "This project does no format work" goes; the Twin Suns format project no longer adds the player count, the format capabilities or the deck rules, and Blast moves or stays | Plan, MODEL section; the Twin Suns format project's section | Questions 1 and 4 |
| R7's wording and the glossary's turn order and neighbours: neighbours by seat; players who took a counter are "out", not "passed" | Plan, the rules notes and the glossary | MODEL-3 and MODEL-5 (decided); question 9 |
| Opponents and teammates are listed clockwise from the player's left; `getTurnOrder(controller)` is R9's building block | Plan, CHOICE and TRIGGER sections; the glossary | None (decided) |
| HARNESS specs use `twinSuns`, not `fauxSuns`; how the harness creates a game with its format and 3–4 players; its first PR's 3-player specs stop at setup | Plan, HARNESS section | Questions 5 and 6 |
| Appendix A's MODEL row gains `server/utils/deck/SwuSetData.ts`, `DeckValidator.ts`, `gameSystems/ClaimPlanCounterPutOnBottomSystem.ts`, `core/Constants.ts` (`SwuGameFormat`) and `core/GameInterfaces.ts`, plus `ClaimCounterSystem.ts` and test helpers if MODEL takes them; the hot-files table no longer lists `Constants.ts` as VOCAB's alone | Plan, Appendix A and the hot-files table | Questions 1, 4 and 5 |
| The dependency table: MODEL's first PR coordinates with the server and Twin Suns format projects; MODEL's second PR and VOCAB each need the other for some specs; Blast before any spec that finishes a round | Plan, dependency table | Questions 4 and 6 |
| The game-flow project's handover: the uses of the full player list that mean "players still in the game", and the win-check guard | Plan, held-projects section and the game-flow project's section | None (decided) |
| The 21 card files that call `getPlayers()` for "each player", and VOCAB's "each player" helper | Plan, VOCAB section and VOCAB-1 | None (decided) |
| Whether the first PR's model and deck specs are required | Plan, MODEL section | Question 8 |
| Where the multiplayer specs run, and any new test command and CI steps | Plan, HARNESS section; `CLAUDE.md`'s command list, if a command is added | Question 10 |
| MODEL-4's "never stored" wording | Tracker, MODEL-4 row; this document | Question 7 |
| Each register row's "for the reviewers" note becomes the answer; the MODEL row's "Waiting on" moves to implementation | Tracker | All questions |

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
- **2026-12-14, review.** Two review agents read the first draft (commit `5f80b9292`): an adversarial one, which checked
  every count, code claim and rule citation and tried to break each decision, and one looking for gaps. The counts and
  citations held. Chaqa went through each finding:
  - **New open questions:** 4 (who builds Blast's damage to each opponent's base, without which no 3- or 4-player
    round can finish; recommended MODEL's second PR), 5 (when the game checks its player count, since the test harness
    sets the format after creating the game; recommended at creation, with the harness passing it in), 6 (how much the
    second PR can prove before VOCAB's and VISIBILITY's changes, and how MODEL and VOCAB wait on each other), 7
    (working out each player's opponents once rather than on every read; recommended once), 8 (whether the first PR
    needs specs of its own) and 9 (how turn order is stored: fixed seats and a flag, or a circle of `nextPlayer` links,
    Chaqa's idea).
  - **Decided:** MODEL-5 restated (the first draft's premise that players never pass consecutively was wrong: the
    engine records each counter claim as a pass); a guard making the win check fail loudly with more than two players;
    opponents and teammates listed clockwise from the player's left; and the uses of the full player list that mean
    "players still in the game" handed to the game-flow project.
  - **Corrected:** the plan's and tracker's held-area count (12, not 11), and MODEL-5 added to the tracker's register;
    the remaining plan and tracker changes are listed in "Plan and tracker updates after the review". Fifteen smaller
    fixes to this document, among them MODEL-6's wording on the game state, the R7 paragraph, the first PR's deck
    changes (`twinSuns` follows Faux Suns' deck rules exactly), the places outside the engine that check `fauxSuns`,
    HARNESS's two-player helpers, the split of the 21 card files that call `getPlayers()` (with Chaqa's note to keep
    "all players" and "all units of all players" apart), and undo testing for the second PR.
  - **Not changed:** labelling R7, R8 and the eliminated-player points as deduced (Chaqa: they follow from how the game
    is played at the table, including the publisher's example games), and comment tags on the held calls (a code
    search finds them when each project replaces them).
