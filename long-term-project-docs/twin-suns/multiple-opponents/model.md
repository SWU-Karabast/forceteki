# Multiple opponents: the player model, seat order, and games with more players (MODEL)

Stage: b · Owner: Chaqa · Started: 2026-12-14 · [Tracker](multiple-opponents-progress.md#workstreams) · [Plan](multiple-opponents-plan.md#phase-1-foundation-critical-path)

This document is MODEL's design. As the plan's [How a workstream runs](multiple-opponents-plan.md#how-a-workstream-runs)
says for Phase 1, it is reviewed with ThatSecondMouse (moyerr) and Veld before any implementation starts. That review
happens on #3277.

## Open questions for the reviewers

A running list of what Chaqa has left for the review to settle. The table is the summary; each question's background
and options follow it. Add to it as questions come up, and record each answer (who, when) in the table and in the
decision it belongs to.

| # | Question | Belongs to | Recommended | Answer (who, when) |
|---|---|---|---|---|
| [1](#1-where-are-a-formats-game-rules-written-down) | Where are a format's game rules written down? | MODEL-2 | No recommendation | |
| [2](#2-who-adds-the-eliminated-flag) | Who adds the `eliminated` flag? | MODEL-1 | No recommendation | |
| [3](#3-does-the-state-sent-to-clients-carry-each-players-seat-and-team) | Does the state sent to clients carry each player's seat and team? | MODEL-6 | (1) No change in this project | |
| [4](#4-who-builds-blasts-damage-to-each-opponents-base) | Who builds Blast's damage to each opponent's base? | MODEL-2 | (1) MODEL's second PR | |
| [5](#5-when-does-the-game-check-that-its-player-count-suits-its-format) | When does the game check that its player count suits its format? | MODEL-2 | (1) At creation | |
| [6](#6-how-much-can-models-second-pr-prove-on-its-own) | How much can MODEL's second PR prove on its own? | MODEL, VOCAB, CHOICE, VISIBILITY, HARNESS | (1) Bare boards | |
| [7](#7-is-each-players-list-of-opponents-worked-out-once-or-on-every-read) | Is each player's list of opponents worked out once, or on every read? | MODEL-3, MODEL-4 | (1) Once | |
| [8](#8-does-the-first-pr-need-specs-for-its-new-behaviour) | Does the first PR need specs for its new behaviour? | MODEL | (1) Yes | |
| [9](#9-how-is-turn-order-stored) | How is turn order stored? | MODEL-1; first PR, steps 3 to 5 | No recommendation | |
| [10](#10-should-the-multiplayer-specs-run-in-a-separate-test-command) | Should the multiplayer specs run in a separate test command? | MODEL, HARNESS; CI | No recommendation | |

### 1. Where are a format's game rules written down?

*Belongs to MODEL-2.*

The engine needs two new facts about each format: which player counts it allows, and whether it uses the Twin Suns
counters. The options, explained in full under
[For the reviewers: where a format's game rules live](#for-the-reviewers-where-a-formats-game-rules-live):

1. Add them to today's `IFormatRules`, beside the deck rules.
2. A format entry holding the game rules, with the deck rules nested inside it as `IDeckRules`.
3. A separate game-rules table kept with the engine code, with the deck rules staying where they are.

Under any option:

- the engine reads them through one function that fails loudly for a format with no entry;
- the counter fact could be a list of the counters the format uses (`ClaimCounterType[]`, empty for most formats)
  rather than a yes or no, in case a format uses only some of them (Always Two uses the initiative but not Plan or
  Blast).

### 2. Who adds the `eliminated` flag?

*Belongs to MODEL-1.*

MODEL-1 settled that opponents, turn order, seat neighbours and "each player" effects skip eliminated players, through
this flag. The plan currently says MODEL adds no flag.

1. **MODEL's first PR adds it,** always false until the game-flow project sets it.
   - Opponents, turn order and neighbours filter on it from the start.
   - VOCAB can build its "each player" helper on the same filter straight away, reusing it rather than writing a
     second copy.
   - A spec can switch it on to check the filtering.
   - But nothing can eliminate a player yet.
2. **The game-flow project adds it,** together with elimination. MODEL stays smaller, but the filtering and VOCAB's
   helper either wait for it or are written with nothing to filter on.

Under either option, `eliminated` is a new field, not today's `Player.left`. That field is sent to clients in each
player's state but is never set to true anywhere, and an eliminated player is still at the table, watching.

### 3. Does the state sent to clients carry each player's seat and team?

*Belongs to MODEL-6, which recommends option 1.*

MODEL adds both facts. Today each player's summary has neither, though `players` is filled in seat order.

1. **No change in this project.** The client and server projects choose what to send when they build the UI for 3–4
   players. No capture changes in MODEL's PRs.
2. **Add each player's seat and team to their summary now.**
   - It is safe for the client. Checked against forceteki-client's `main` at `83e00084` (2026-12-12): the client
     validates no state schema, reads only named fields from each player, and its tests compare specific values from
     the captures, so extra fields would go unused rather than break anything.
   - The cost is on the server side: every capture file changes (regenerated, and agreed with the client as the
     working agreements ask), and the fields' shape becomes part of the contract before the client has chosen what it
     needs.

### 4. Who builds Blast's damage to each opponent's base?

*Belongs to MODEL-2. Found in review.*

- With 3 or 4 players nobody may pass while a counter is available (12.6.1.A), so all three counters are taken every
  round, Blast included.
- Blast must "deal 1 damage to each opponent's base" (12.5.2.A), but `ClaimCounterSystem` damages only
  `player.opponent.base`, which under MODEL-3 fails loudly with more than one opponent.
- So until it is built, every 3- or 4-player `twinSuns` game crashes when Blast is taken, and no multiplayer spec can
  finish a round.
- That damage can defeat a base, so Blast can eliminate a player. That brings in the elimination heal (12.6.2) and the
  end of the game when the phase ends (12.7.1), both the game-flow project's.

The options:

1. **Recommended (Chaqa): MODEL's second PR builds it,** on `player.opponents`, with one damage event per opponent's
   base so that prevention effects and triggers see each separately. It is small, the rule is clear, and the second PR
   is where 3-player action phases start working. It widens MODEL's scope a third time.
2. **It stays with the Twin Suns format project.** The plan's dependency table then records that no multiplayer spec
   can get through an action phase until it lands, which puts that project on Phase 1's critical path.
3. **Revisit MODEL-2,** so that multiplayer specs use a format without counters. That would also undo MODEL-5: without
   counters nobody is ever "out", so passing would need the general rule MODEL-5 turned down, its option (b).

### 5. When does the game check that its player count suits its format?

*Belongs to MODEL-2. Found in review.*

- Lobbies pass the format when they create a game.
- The integration harness doesn't. It creates every game in a `beforeEach` with two players and no format, so the game
  is Premier (`IntegrationHelper.js:73`, `GameFlowWrapper.js:25-45`); `setupTestAsync` then sets the format afterwards
  (`GameStateBuilder.js:114`).
- `Game.format` is a plain field that anything can change. A check at creation would see Premier in every test, so it
  would refuse every 3- or 4-player `twinSuns` game, and a later change of format would skip the check.
- The dev test-game route (`GameServer.startScriptedGameAsync`) uses the same builder. It always seats exactly two dev
  users, but its setup file can name any format, `twinSuns` included. The count check should refuse such a file with a
  clear message rather than start a 2-player `twinSuns` game; under option 1 the route passes the format in at creation
  too.
- Faux Suns never met this problem: its count is always 2, and its rules read the format only during play.

The options:

1. **Recommended (Chaqa): check at creation, with the harness passing the format (and its players) in when it creates
   the game,** as lobbies do. The harness creates the game in `setupTestAsync`, once the spec's options are known,
   rather than in `beforeEach`, and `Game.format` becomes read-only. This is the cleanest end state, but it reworks
   HARNESS's helpers in or before MODEL's first PR, which changes either the plan's order (MODEL's first PR, then
   HARNESS's) or MODEL's scope.
2. **Check when the game starts (`initialiseAsync`),** by which time tests and lobbies have both set the format, and
   lock the format from then on, as Faux Suns' rules effectively rely on today. MODEL's first PR then touches no test
   helper.

Either way, HARNESS has to teach the harness to seat 3 or 4 players, since its `beforeEach` always seats 2.

### 6. How much can MODEL's second PR prove on its own?

*Belongs to MODEL, VOCAB, CHOICE, VISIBILITY and HARNESS. Found in review; to raise with the team. This also covers how
MODEL and VOCAB wait on each other.*

The second PR is meant to make a 3-player action phase run, with specs to show it. But each time a player gets the
turn, the engine works out what every card could do, and part of that work is in other workstreams' code that still
reads `.opponent`:

- **VOCAB's:** which units can attack what, and which cards can be played on which targets (`BaseCardSelector`,
  `AbilityResolver`, `TargetResolver`).
- **CHOICE's:** an effect aimed at a player with no target given (discard, draw, look at a hand, and so on) defaults to
  `context.player.opponent` (`PlayerTargetSystem.defaultTargets`).
- **VISIBILITY's:** sending the game state to the players reads `.opponent` for every active ongoing effect that comes
  from a card (`OngoingEffectEngine`).

So after the second PR, a 3-player turn only works on a **"bare" board**: no ready units that could attack, no cards in
hand or abilities on leaders or bases that target a card or a player, and no ongoing effects from cards. Leaders and
bases without such abilities, cards in hand that can't be played, and resources are fine.

The waiting runs both ways:

- Two of the second PR's planned checks ("a card menu works for a third player" and "a third player's discard pile is
  offered") can't pass until VOCAB's changes land.
- VOCAB's own specs, in turn, need the second PR to get through an action phase.
- The plan's dependency table records neither direction.
- Separately, HARNESS's first PR can take a 3-player game only as far as setup: the first action window fails until
  the second PR.

The options:

1. **Recommended: bare boards.**
   - The second PR's specs use bare boards only.
   - The card-menu and discard-pile checks are written now but stay pending under VOCAB (and CHOICE or VISIBILITY,
     where a check needs them).
   - The plan's dependency table records that MODEL's second PR and VOCAB each need the other for some specs.
   - HARNESS's handoff says its first PR's 3-player specs stop at setup.
2. **Widen the second PR** to fix those VOCAB, CHOICE and VISIBILITY reads too. More scope for MODEL, and it would get
   ahead of VOCAB's design of how those reads should work.
3. **Reorder,** so that VOCAB's engine changes land before MODEL's second PR. VOCAB's own specs would then have no
   working action phase to run on until MODEL's second PR.

### 7. Is each player's list of opponents worked out once, or on every read?

*Belongs to MODEL-3 and MODEL-4. Found in review.*

Today `.opponent` is stored once at the start of the game, so reading it is instant. As first written, MODEL works the
list out on every read: look at every seat, keep the players on other teams (and, later, not eliminated), build a list,
and check there is exactly one. That is cheap once, but `.opponent` is read in about 370 places, some inside tight
loops: looking for enemy cards reads it once per card on every target check (`BaseCardSelector`), and it runs on every
state sent to every player (`OngoingEffectEngine`). That could slow the engine and the test suite noticeably.

1. **Recommended (Chaqa): work it out once.**
   - Seats and teams never change during a game, so each player's opponents (and teammates) are built when the game is
     created and then simply read.
   - Once elimination exists, the list is filtered only when someone has actually been eliminated.
   - What is stored is the full list, which never changes. The filter on `eliminated` runs when the list is read, so
     undo, which can change `eliminated`, can't leave a stored list out of step. If a filtered copy were ever kept to
     save time, it would have to be rebuilt after every undo (in `afterSetAllState`, which runs once everything is
     restored).
   - Time the full test suite before and after.
   - MODEL-4's "never stored" then reads "worked out once from the fixed seats and teams, never stored separately where
     it could drift".
2. **Work it out on every read,** time the suite, and optimise only if it is measurably slower. Simpler, but a
   slowdown might be found late.

### 8. Does the first PR need specs for its new behaviour?

*Belongs to MODEL. Found in review.*

The plan lets MODEL's first PR rely on the 1v1 suites alone, because the test tools can't build bigger games yet. Those
suites prove 1v1 hasn't changed, but in a 2-player game the new parts are invisible: turn order from each seat with 3
or 4 players, seat neighbours, opponents and teammates, `.opponent` failing loudly with more than one opponent, the
checks that refuse duplicate player ids and the wrong number of players, and the `twinSuns` deck rules.

1. **Recommended: make two kinds of spec required,** neither needing HARNESS.
   - **Deck specs:** add `twinSuns` to the specs that cover `fauxSuns` today (`TwinSunsValidator.spec.ts`,
     `TestDecklistBuilder.spec.ts`). Deck checks look at one deck at a time, so the number of players doesn't matter.
   - **A model spec:** create games with 3 and 4 players directly, without the 2-player test tools, and check seats,
     opponents, turn order from every seat, neighbours, `.opponent` failing, and the two checks. What it needs is
     described under the first PR's Specs, in the
     [Implementation](#first-pr-seat-order-teams-opponents-and-allowing-more-players) section.
2. **Keep them optional,** as the plan allows, and test the new behaviour once HARNESS can build bigger games. Less
   work now, but a mistake in turn order or neighbours could go unnoticed until then.

### 9. How is turn order stored?

*Belongs to MODEL-1 and the first PR's steps 3 to 5. Raised by Chaqa in review.*

Turn order, neighbours ("the player to their left/right") and each player's opponents all come from the order players
sit in. The question is what the engine stores, and what it works out from that.

1. **Fixed seats and a flag** (as first written).
   - The seat list never changes, and each player has a tracked `eliminated` flag. The next player, neighbours,
     opponents, turn order and the players still in the game are all worked out from those two.
   - One source of truth: each "next player" step skips eliminated seats.
   - Only the flag is tracked, as a `@statePrimitive` on `Player`, so undo restores it like any other field.
   - This is what the plan describes: its working agreement says opponents and turn order are "worked out from a fixed
     seat order and from each player's tracked state", and its glossary defines seat order and turn order that way.
2. **A circle of `nextPlayer` links** (Chaqa).
   - Each player stores the next player in turn order. When a player is eliminated, the player before them points past
     them.
   - Passing the turn is one step, eliminated players leave turn order on their own, and walking the circle from any
     player gives the players still in the game, clockwise from there.
   - The links change during the game, so they must be tracked state for undo: `@stateRef` fields on `Player`, which
     can only be set once every player exists, after the constructor has built them all.
   - `eliminated` should then be worked out from the circle ("no longer in it") rather than be a second, separate flag
     that could disagree.
   - "The player to their right" needs a `previousPlayer` link too, or a walk round the circle.
   - Under Always Two's shared turns, "next" may mean the next team.
   - It departs from the plan's working agreement and glossary quoted under option 1, which would change with it.

### 10. Should the multiplayer specs run in a separate test command?

*Belongs to MODEL, HARNESS and CI. Raised by Chaqa in review. This covers the Twin Suns specs and every other spec with
more than two players.*

Today four jasmine configurations decide which specs a command runs:

| Configuration | Which specs | Run by (`npm run …`, except `npm test`) |
|---|---|---|
| `jasmine.json` | Every spec in the build, game and non-game alike | `npm test`, `test-fast`, `test-parallel` (in CI) |
| `jasmine-game.json` | Every spec except the server ones | The undo runs (`test-undo`, and `test-parallel-undo` in CI), and `test-parallel-game` |
| `jasmine-nongame.json` | Only the server specs | `test-nongame` |
| `jasmine-capture.json` | Only the capture specs, which no other configuration includes | `capture-states` |

`npm run validate-specs` checks that each spec's harness matches the game or non-game group it sits in. Without a
decision, the new 3- and 4-player specs (MODEL's, HARNESS's smoke suite, and the Twin Suns format's) would be picked
up like today's `fauxSuns` specs: by `jasmine.json`, so by every full run, and by `jasmine-game.json`, so by the undo
runs.

1. **Keep them where they fall today,** perhaps in their own folder so they can be run alone by passing that folder's
   path. Every existing command and CI run covers them with no new setup, the undo runs included. But anyone running
   the whole suite also runs them, and while many are pending (questions 4 and 6) they add pending specs to every run.
2. **A separate configuration and command,** for example `jasmine-multiplayer.json` and `npm run test-multiplayer`.
   - Their folder must then be excluded from both `jasmine.json` and `jasmine-game.json`, or the full and undo runs
     would still pick them up.
   - They can be run quickly on their own, and kept apart from the 1v1 suites while the multiplayer work is
     unfinished.
   - But CI needs new steps for them (a normal run and an undo run), `validate-specs` must learn the new group, and a
     1v1 change that breaks multiplayer is caught only if that command is run too.
   - HARNESS would set it up, with the smoke suite.

### Scope changes for the review to agree to

Both come from MODEL-2, and both widen MODEL's scope beyond the plan:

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

CR v9.0 (10/9/26), checked in the official PDF, and the rulings in [rulings.md](../test-research/rulings.md). Rows are
in rule order.

| Rule | What it says | What MODEL does with it |
|---|---|---|
| 1.4.5 | When no one is taking an action (in regroup, for example), the player with the initiative is the active player. | Regroup's turn order starts from the initiative player (first PR, step 4). |
| 5.2.1.C, through 11.2.1 | A random player chooses which player starts with the initiative, themselves included. | MODEL-9. |
| 11.1.1, 12.1.1, 12.6.1.C | Multiplayer formats are for more than two players, "usually three or four"; Twin Suns is one of them; 12.6.1.C describes three- and four-player games. No maximum is set. | `twinSuns` allows 3 or 4 players (MODEL-2). |
| 11.2.1 | Mulligans go clockwise, starting with the active player. | Turn order gives this, for the game-flow project to use. |
| 11.2.3 | Turns go clockwise from the player with the initiative. | Turn order is the seat order, starting from a given player. |
| 11.2.4, 1.15.5.B, 1.15.6.D | The action phase ends when every player has passed consecutively; taking the initiative counts as a pass. | MODEL-5, second PR. |
| 11.3.1 | An eliminated player takes no more actions; every card they own is removed from play (not defeated or discarded, so nothing triggers). | MODEL-1: their cards no longer count anywhere on the board. |
| 11.3.2 | An eliminated player can't be affected by abilities. | MODEL-1. |
| 11.3.4 | An eliminated player's initiative counter returns to the centre, for a different player to take. | Handed to the game-flow project under MODEL-1: the counter check asks which counters are available, not how many were claimed. |
| 11.4.2 | "Opponent" is any one of the other players; "opponents" is each other player. In Always Two, only the other team (the official Doubles overview: "Teammates are not opponents"). | `opponents` is every player on another team. |
| 11.4.3 | Where an effect on several players can't resolve at once, its controller chooses the order. | Clockwise opponents are only the default order (first PR, step 3); the choice is CHOICE's. |
| 12.5.3, 12.5.4, 12.6.1.A | Twin Suns: a player who takes a counter is "considered to have 'passed'" and must pass for the rest of the round, though they still resolve abilities triggered on their cards; one counter per player per round; players "may only pass if there are no counters available to take". | MODEL-5: in `twinSuns`, taking a counter puts a player out for the phase, and the phase ends when everyone is out. |
| 12.7.1, 12.7.3 | Once one player is eliminated, the game ends when the current phase ends; the most base HP wins, and ties share the win. | Bounds MODEL-1's "down to two players" period; MODEL-8's guard stands in until the game-flow project builds it. |
| R7 | "The player to their right" is the player before them in turn order; at the table, the seat neighbour counter-clockwise. | The seat neighbour counter-clockwise. Two cards say it: Reveal Intentions and Impropriety Among Thieves. |
| R8 | In Always Two teammates sit side by side; seats within a team aren't defined. | The seat order can't assume each player is alone; the order within a team is the Always Two project's. |

Play goes clockwise, so the next player sits to a player's left and "the player to their right" (R7) is the one who
plays just before them, the seat neighbour counter-clockwise: at a table seated A, B, C, D, A's left is B and A's right
is D. Only elimination (MODEL-1) skips a seat.

For Twin Suns, nothing MODEL needs is left open by the rules. Seating within an Always Two team (R8) is the Always Two
project's.

## Decisions

MODEL-2 blocks the first PR, and MODEL-1, MODEL-3 and MODEL-4 shape it. MODEL-5 is for the second PR. MODEL-1 to
MODEL-4 come from the plan; MODEL-5 to MODEL-9 are new, raised while writing this document or in its reviews. The table
is the summary; each decision's options and reasoning follow it.

| ID | Question | Decided (Chaqa, 2026-12-14) | Affects |
|---|---|---|---|
| [MODEL-1](#model-1-eliminated-players) | Do eliminated players stay in `getPlayers()`, and leave `opponents` and turn order? | They stay; `opponents`, turn order and neighbours skip them, through an `eliminated` flag | First PR; game flow; VOCAB |
| [MODEL-2](#model-2-the-switch-for-more-players) | What allows a game with more than two players? | A new format value, `twinSuns`, with Faux Suns' rules and 3 or 4 players. To be confirmed in the review | First PR; Twin Suns format; server |
| [MODEL-3](#model-3-retiring-opponent) | How is `.opponent` retired? | A deprecated getter that fails loudly; `getSingleOpponent()` at the held reads | First PR; held projects; CARDS |
| [MODEL-4](#model-4-teams) | How are teams modelled? | A team id on each player, fixed at creation | First PR; Always Two |
| [MODEL-5](#model-5-the-end-of-the-action-phase) | How does the engine know the action phase is over? | Two paths, chosen by format; in `twinSuns` a player is "out" after taking a counter | Second PR; Twin Suns format; Always Two |
| [MODEL-6](#model-6-the-state-sent-to-clients) | Does the state sent to clients change? | Left to the reviewers (open question 3); recommended no change | Client; captures |
| [MODEL-7](#model-7-the-order-of-opponents-and-teammates) | In what order are opponents and teammates listed? | Clockwise, starting with the player to their left | CHOICE; TRIGGER |
| [MODEL-8](#model-8-the-win-check-with-more-players) | What does the win check do with more than two players? | A guard that fails loudly when a base is defeated | Game flow; Always Two |
| [MODEL-9](#model-9-the-first-initiative-player) | How is the first initiative player chosen? | By the rules: a random player picks any player | Game flow; server |

### MODEL-1: eliminated players

**The question.** Once elimination exists, do eliminated players stay in `getPlayers()`, and are they left out of
`opponents` and turn order? The game-flow project builds elimination; this settles what the API will mean.

**The options.**

- (a) They stay in `getPlayers()`; `opponents`, turn order and seat neighbours skip them.
- (b) They leave `getPlayers()` too.
- (c) They stay everywhere, and each caller filters.

**Decided: (a), with an `eliminated` flag on each player** (Chaqa, 2026-12-14; the plan's recommendation).

- Eliminated players stay in `getPlayers()`. `opponents`, turn order and seat neighbours skip them, and effects that
  resolve over "each player" (such as discarding a card from each player) filter on the flag, through VOCAB's "each
  player" helper.
- The flag changes during a game, so it is tracked state, for undo. Who adds it is
  [open question 2](#2-who-adds-the-eliminated-flag).
- The official basis, checked in the CR v9.0 PDF: an eliminated player "cannot be affected by abilities" (11.3.2),
  takes no more actions (11.3.1), and "opponents" is "each other player in the game" (11.4.2), where 12.6.2 speaks of
  eliminating a player "from the game". Neighbours skipping an eliminated player is deduced, not stated.

**Why.**

- `getPlayers()` is the seat order. The engine's own callers (prompts, snapshots, timers, the state sent to clients,
  the lobby) need every player only for what every player sees, including an eliminated player who stays to watch.
- 11.3.2 says abilities can't affect an eliminated player, so they aren't anyone's opponent and don't take turns.
- Nothing is built for elimination now. `opponents` and turn order are each worked out in one place, so the game-flow
  project changes one function each.
- `.opponent` counts only players still in the game. Once a 3-player game is down to two it works again (each player
  has one opponent); it fails loudly only while more than one opponent remains.

**Card files that call `game.getPlayers()`, handed to VOCAB and CARDS.** 21 card files call it, in two different ways:

- **About 13 mean "each player":** the effect does something to every player (each player discards, draws, creates a
  Credit token). For example Smoke and Cinders, Every Day More Lies, Rodian Bondsman and Raze to Ruin. Under 11.3.2
  these should skip an eliminated player, so VOCAB-1 should give "each player" its own helper, and CARDS moves them to
  it.
- **The other 8 or so only collect cards from the whole board,** such as every unit in an arena or every base: Bombing
  Run, Outmaneuver, Blood Sport, Treacherous Minefield, Luke Skywalker (See You Around, Kid), Relief Frigate and
  Vermillion (Qi'ra's Auction House). An eliminated player's cards are removed from play (11.3.1), so skipping them
  makes no difference to these.
- **Guerilla Insurgency does both:** each player discards two cards, and it then collects every ground unit to damage.
- **Note for VOCAB (Chaqa):** consider keeping "get all players" and "get all units of all players" as separate
  functions, so that a card that wants the board's units says so rather than walking the players. `Game.getArenaUnits()`
  already does the second for units in the arenas. Building on it also keeps the LKI tooling working: its lint rule
  (`lki-read-candidates-now`) and its codemod recognise the zone queries a card filters by name, `getArenaUnits` among
  them, so a new "units of all players" function would have to be added to both, or its filters would go unchecked.

**Handed to the game-flow project** (found in review; Chaqa, 2026-12-14). The engine's own uses of the full player list
that really mean "players still in the game", to switch once elimination exists. The exact list is settled in later
phases.

- The prompt that waits for every player (`AllPlayerPrompt`, used by mulligans and resources), which would otherwise
  wait forever on an eliminated player.
- Regroup's draw, resources and readying (`RegroupPhase`).
- The counter check (`Game.hasUnclaimedClaimableCounter`), which would otherwise count a player who can't take a
  counter, so the phase could never end. It must also ask whether a counter is *available*, not how many have been
  claimed: an eliminated player's initiative goes back to the centre and "can then be taken by a different player"
  (11.3.4), and players "may only pass if there are no counters available to take" (12.6.1.A). For example, with 4
  players, if A, B and C take the three counters and D then eliminates A, who held the initiative, D must take it
  before passing, which a count of claims would miss.
- "Each player" effects (`OngoingPlayerEffect`), per-player trigger checks (`TriggeredAbility`) and random choices
  among players (`RandomSelectionSystem`).

**Two elimination rules that bound this** (found in the second review).

- **Twin Suns:** once a player is eliminated, the game ends when the current phase ends, and the player with the most
  HP left on their base wins, ties sharing the victory (12.7.1, 12.7.3). So the "down to two players" period lasts only
  for the rest of that phase, not a carried-on 1v1 game. Turn order skipping eliminated players matters only then, and
  regroup's draw and readying only if someone is eliminated during regroup.
- **Always Two:** a base at 0 HP doesn't eliminate anyone. That player stays in the game until both of their team's
  bases are at 0, keeps their cards in play, keeps acting, and their base can still be healed (the Doubles overview,
  "Simultaneous Victory"). So base damage never sets `eliminated` in Always Two, and its win check works per team.
  MODEL leaves room for that, and the Always Two project builds it.

### MODEL-2: the switch for more players

**The question.** What allows a game with more than two players, and where does the player count live? It blocks the
first PR.

**The options.**

- **(a) A stub format:** a new `SwuGameFormat` value for 3–4 players, with no capabilities, which the Twin Suns format
  project fills in later.
- **(b) A setting on the game:** a field on `GameConfiguration`, say `maxPlayers` (2 unless given, at most 4), that
  allows more players in any format.

In both, the player count itself is just how many players the game was given, the length of the seat order; nothing
stores it separately.

**Decided: a new format value, `twinSuns`, with Faux Suns' rules (two leaders, the counters) from the start** (Chaqa,
2026-12-14).

- `alwaysTwo` follows later, from the Always Two project.
- `twinSuns` allows 3 or 4 players (11.1.1, 12.1.1, 12.6.1.C); 2-player games stay `fauxSuns`.
- To be confirmed in the review with moyerr and Veld, because it moves the format-capability work into MODEL's first
  PR.
- Where a format's game rules live is [open question 1](#1-where-are-a-formats-game-rules-written-down).

**Why.** This document first recommended (b). Chaqa chose a format value instead, and then which one; the reasoning is
under [MODEL-2 in detail](#model-2-in-detail).

### MODEL-3: retiring `.opponent`

**The question.** How is `.opponent` retired?

**The options.**

- (a) A deprecated getter that asserts there is exactly one opponent; an explicit single-opponent call in the held
  projects' areas; the getter deleted when CARDS finishes.
- (b) Delete `.opponent` now and rewrite all ~370 reads.
- (c) A getter that quietly returns the first opponent.

**Decided: (a)** (Chaqa, 2026-12-14; the plan's recommendation).

- `get opponent()` returns `getSingleOpponent()`, which fails with a `Contract` error naming the player and the number
  of opponents. The getter is deleted at M3.
- The 12 reads in held areas, and `Game.concede`, call `getSingleOpponent()` directly, each with a comment naming the
  held project, so the tracker can count them apart from the reads this project still owes.
- `getOtherPlayer` matches players by name. Its one remaining caller is IG-11 (CARDS'), so it becomes a deprecated
  wrapper over `getSingleOpponent()`, compared by identity, and CARDS deletes it.
- The name follows Faux Suns' `getSingleLeader()`. VOCAB may rename it when its "exactly one player" helper (VOCAB-4)
  is designed, which is a one-line change.
- The getter is marked `@deprecated`, so editors strike it through, but it isn't linted until CARDS' rule. The
  project's lint runs without type information, so `@deprecated` can't be enforced by lint today, and turning that on
  would flag all ~370 reads at once.

**Why.** (b) collides with the LKI codemod over the same card files, and (c) breaks "fail loudly".

### MODEL-4: teams

**The question.** How are teams modelled?

**The options.**

- (a) A team id on each player, fixed when the game is created, with everything else derived from it.
- (b) Team objects, each a tracked game object holding its players.
- (c) No teams until Always Two.

**Decided: (a)** (Chaqa, 2026-12-14; the plan's recommendation).

- Each player gets `teamId`, a number fixed at creation. Outside Always Two each player is a team of their own,
  numbered by seat.
- `opponents` (players on other teams) and `teammates` (others on the same team, none until Always Two) are derived
  from it, never stored. Open question 7 may change this to "worked out once".
- MODEL provides only `teamId`, `opponents` and `teammates`. Relationship helpers such as "is an opponent of" are
  VOCAB's.
- Checked in the official Doubles overview PDF: "Players form into teams of 2", and "Teammates are not opponents". The
  CR v9.0 has no team rules, and nothing says teams change during a game.
- Shared turns and the shared initiative ("both players have the initiative") are the Always Two project's to solve.
  A team id makes them possible, since turn order can step by team.

**Why.** Teams never change during a game, so nothing needs tracking for undo, and the Always Two project only changes
how teams are assigned (a team on each player in `GameConfiguration`), not what they mean. (b) adds tracked state for
something that never changes; (c) leaves no room for Always Two, which the plan requires.

### MODEL-5: the end of the action phase

**The question.** How does the engine know the action phase is over? This is for the second PR.

**The options.**

- **(a) Two paths.** 2-player games keep today's logic: the phase ends after two passes in a row, a claim counting as a
  pass, as 1.15.5.C needs. Games with 3–4 players use "out": taking a counter puts a player out for the phase, each
  time the turn would reach them after that they are skipped (their automatic pass), and the phase ends when everyone
  is out.
- **(b) A general rule for any number of players.** Each player carries a tracked "passed since the last action" flag,
  cleared whenever anyone acts, and the phase ends when everyone has passed since the last action or is out.

**Decided: (a), with the path chosen by format** (Chaqa, 2026-12-14).

- 1v1 formats (Premier and the others, and `fauxSuns`, which is always 2 players) keep today's logic unchanged.
- `twinSuns` uses "out": taking a counter puts a player out, and each later turn is their automatic pass. Once no
  counter is left, the last player keeps acting until they pass (12.6.1.C), and that pass puts them out too. The phase
  ends when everyone is out.
- The path depends on the format, not on how many players are left: a `twinSuns` game that drops to 2 players after an
  elimination still plays by 12.6.1.A, and Always Two (4 players, no Plan or Blast, no passing, and one teammate taking
  the initiative puts the whole team out) needs its own path, for the Always Two project to build (Chaqa, found in the
  second review).
- Chaqa's framing: taking a counter isn't really a pass; it makes the player pass permanently whenever the turn comes
  back. The rules still treat the counter-taking action itself as a pass (12.5.3, 1.15.5.B), which matters only to
  card text that asks whether a player passed. That is handed to VOCAB and CARDS.

**Why.** Only `twinSuns` has 3–4 players, and there every player ends up out: with 3 players the third claim ends the
phase; with 4, once three counters are taken the last player acts until they pass (12.6.1.C). The first review showed
the first draft's premise was wrong: it said players never pass consecutively, but the engine records each claim as a
pass (`ActionWindow.claimCounter` calls `pass`), so a second claim in a row reaches the two-player branch that reads
`.opponent`. (b) suits a future format where passing doesn't put a player out; none is planned, and it would change
1v1.

### MODEL-6: the state sent to clients

**The question.** Does the state sent to clients change? Seat order and teams are new facts a client could want. This
decision is new: the plan didn't ask it, but the first PR has to answer it.

**The options.**

- (a) No change in this project; the client and server projects decide what to send.
- (b) Add each player's seat and team to `getState` now.

**Recommended: (a). Left to the reviewers** as [open question 3](#3-does-the-state-sent-to-clients-carry-each-players-seat-and-team)
(Chaqa, 2026-12-14).

**Why.**

- `getState` is laid out to support any number of players (they are keyed by id, in seat order), but work is still
  needed before it can build the state for 3 or 4. It asks for a player's single opponent when listing ongoing effects
  (VISIBILITY's) and, in request-undo mode, when showing whether an undo needs approval (the undo project's). See open
  question 6.
- Sending seats and teams would change every capture, and there is no client to use them yet. With (a), neither of
  MODEL's PRs changes the captures.

### MODEL-7: the order of opponents and teammates

**The question.** In what order are a player's opponents and teammates listed? Found in review.

**The options.**

- (a) Clockwise, starting with the player to their left.
- (b) Plain seat order, the same for every player.
- (c) Left undefined, for CHOICE to decide.

**Decided: (a)** (Chaqa, 2026-12-14).

- At a table seated A, B, C, D, A's opponents are B, C, D and C's are D, A, B.
- `getTurnOrder(controller)` is the building block for R9's "in player order".
- It constrains CHOICE and TRIGGER.

**Why.** Anything that walks the list ("each opponent", "in player order") or shows it (CHOICE's buttons) then goes
clockwise from that player without sorting it again.

### MODEL-8: the win check with more players

**The question.** What does the win check do with more than two players, until the game-flow project replaces it? Found
in review.

**The options.**

- (a) A guard that fails loudly when a base is defeated in a game with more than two players.
- (b) Leave the code as it is, with a pending smoke spec for the game-flow project.

**Decided: (a)** (Chaqa, 2026-12-14). It is built in the first PR's step 7.

- Cards that end the game are covered: Final Showdown fails loudly, and Confidence in Victory works.
- It constrains the game-flow project, which replaces the guard (11.3, 12.7), and the Always Two project (a per-team win
  check).

**Why.** Today two bases defeated at once would be recorded as a shared win, and three would be ignored. Neither reads
`.opponent`, so MODEL-3 can't catch it. The win check runs after every change, so the guard must act only when a base
is defeated.

### MODEL-9: the first initiative player

**The question.** How is the first initiative player chosen with more players? Found in review.

**The options.**

- (a) By the rules: a random player picks any player (5.2.1.C, through 11.2.1).
- (b) The lobby host picks.

**Decided: (a), the rules** (Chaqa, 2026-12-14).

- The setup prompt becomes a choice of player (the game-flow project's).
- A lobby-host choice may be offered later as a lobby option, recorded as a deliberate house rule rather than the
  default (the server project's).
- Mulligans run clockwise from the initiative player (11.2.1).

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
  claim buttons, `ActionPhase`'s counter reset, and `ClaimPlanCounterPutOnBottomSystem`. Two things to keep in mind there:
  the reset happens when the action phase ends (`ActionPhase.tearDownActionPhase`), while 12.5.5 puts it at the start of
  the regroup phase, with no known difference today, which the Twin Suns format project should confirm; and text that
  names the Plan counter trips the `no-raw-token-text` lint rule, because Plan is also a trait, so it is worded as the
  existing Faux Suns code words it. The plan held this for the Twin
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
    3 or 4, the order after the first player would be wrong. It becomes a call to the engine's `getTurnOrder`
    (MODEL's first PR, step 4), so the tests and the engine use the same order.
  - Its `'fauxSuns'` check is a plain string comparison. It becomes the shared "this format uses the counters" check,
    so that `twinSuns` gets the same handling.
  - The setup option a spec uses to pick its format is typed `SwuGameFormat | string` (`IntegrationHelper.d.ts`), so a
    misspelt format such as `'twinsuns'` compiles and quietly runs as some other format. It should accept only the
    `SwuGameFormat` values.

  The file is HARNESS's, so these are HARNESS's to change, in its first PR. The one exception: if open question 5 is
  answered (1), with the harness creating the game with its format and players, that part of the rework may come in
  or before MODEL's first PR, as question 5 says.

#### For the reviewers: where a format's game rules live

The engine needs two new facts about each format: the player counts it allows, and whether it uses the Twin Suns
counters. Chaqa leaves the choice between three shapes to the review.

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

**Option 3: game rules kept with the engine.** A second, small table in the engine's code (`server/game/core/`), keyed
by format, holds only the game rules. Today's `formatRules` keeps the deck rules and stays in `SwuSetData.ts`
unchanged.

```ts
// server/game/core/: the engine's own table
interface IFormatGameRules {
    playerCounts: number[];        // twinSuns: [3, 4]; every other format: [2]
    usesTwinSunsCounters: boolean; // twinSuns and fauxSuns
}
```

- For: the engine never reads the deck code while a game runs, so the new run-time link described in the first PR's
  step 1 doesn't arise. The deck code already reads from the engine's code (it uses `SwuGameFormat` from
  `Constants.ts`), so the two stay linked in one direction only. The deck code is not touched beyond `twinSuns`' own
  entries.
- Against: two tables per format. A new format (`alwaysTwo` later) needs an entry in each, and nothing forces the two
  to list the same formats, though the function below catches a missing game-rules entry the first time a game in that
  format is created.

**Whichever option is chosen:**

- **One way for the engine to read it.** The engine reads the game rules only through one function, for example
  `getFormatGameRules(format)`, which fails loudly (`Contract.assertMapHasKey`) when the format has no entry, rather than
  reading the table directly in several places. Today the deck code reads its table with a plain `.get(format)` and
  copes with a missing entry each time; the engine shouldn't, because a format without game rules is a mistake, not a
  case to handle.
- Under options 1 and 2 the table stays where it is, in `SwuSetData.ts`, and the engine reads it from there. It is plain
  data, so the engine depending on it is harmless; moving the whole table into the engine's core would bring in ban
  lists the engine never uses (option 3 avoids that by moving only the game rules).
- It changes deck code next to the server project's area, so the review agrees to it along with the counter check.

## Implementation

### First PR: seat order, teams, opponents, and allowing more players

Mostly in `core/Game.ts`, `core/Player.ts` and `core/Constants.ts`, plus the held-area call sites listed above, the
files with a `fauxSuns` check, and the deck code in `server/utils/deck/` (`SwuSetData.ts` and `DeckValidator.ts`).

1. **The `twinSuns` format** (MODEL-2).
   - The new value, its deck rules, the shared counter check in place of the `fauxSuns` checks, each format's allowed
     player counts, and the constructor's checks. The `TODO TWIN SUNS` goes.
   - `twinSuns` follows exactly the same deck construction and validation rules as `fauxSuns` (Chaqa), so every place
     the deck code treats `fauxSuns` specially treats `twinSuns` the same way. The review found three that are more
     than a table entry, below.
   - **Which sets a deck may use** (`DeckValidator.getLegalSets`). With the Unlimited card pool, Faux Suns has a
     special case that allows every set. `twinSuns` needs the same case: without it, a `twinSuns` deck with the
     Unlimited pool reaches a deliberate failure further down the function ("Card pool 'unlimited' is not supported"),
     so validation would crash rather than reject the deck. The check asks what the format does, not what it is
     called: rather than "the format is Faux Suns or Twin Suns", it asks the format's rules whether every set is legal
     with the Unlimited pool, the way the deck code already asks "does this format use two leaders?"
     (`rules?.leaderCount === 2`) instead of listing formats. Then Always Two only has to say yes in its own entry,
     with no list of format names to extend.
   - **The Twin Suns set (TS26)** keeps its own list of the formats it is legal in (`SwuSetData.ts`), today Eternal and
     Faux Suns. `twinSuns` is added, or a `twinSuns` deck couldn't use any TS26 card.
   - **A new run-time link from the engine to the deck code.** Today the engine borrows only type definitions from
     `server/utils/deck/` and never reads its data while a game runs. Under options 1 and 2 of open question 1, the
     engine reads each format's allowed player counts from the deck code when a game is set up, so this is the first
     time it depends on the deck code at run time. That is not a problem, but it is new, and the reviewers should
     know. Option 3 avoids it by keeping the game rules with the engine.
2. **Seat order.**
   - An array of players, in the order `details.players` gives them, typed `readonly Player[]` so that no code can
     sort or change it in place. The same goes for each player's `opponents` and `teammates` lists.
   - `getPlayers()` returns a copy of the seat array, not the array itself. Today `getPlayers()` builds a new array on
     every call, so a caller that sorts the result (as `getPlayersInInitiativeOrder` does) changes nothing else. Once
     the seats are kept in one stored array, handing that array out would let such a caller reorder the seats for the
     rest of the game.
   - `playersById` stays, for lookups by id. It becomes `private readonly`: private because nothing outside `Game` uses
     it, so no other code can add or swap a player, and readonly because the table itself is never replaced.
   - Seats never change during a game, so nothing needs tracking for undo.
3. **Teams** (MODEL-4, MODEL-7).
   - `Player.teamId`; `Player.opponents` and `Player.teammates`, worked out from the seat order and the team ids.
   - Both lists are in clockwise order starting with the player to the player's left (the next seat): at a table
     seated A, B, C, D, A's opponents are B, C, D and C's are D, A, B. Anything that walks the list ("each opponent",
     "in player order") or shows it (CHOICE's buttons) then goes clockwise from that player without sorting it again.
   - Clockwise is the default order, not a rule every effect must follow: where an effect on several players can't
     resolve at once, its controller chooses the order (11.4.3), which is CHOICE's to build.
4. **Turn order.**
   - `Game.getTurnOrder(startingPlayer)`: every player in seat order, starting with `startingPlayer`. It fails loudly
     if its argument is missing or isn't one of the game's players, rather than returning an empty or wrong order.
   - `getPlayersInInitiativeOrder()` becomes `getTurnOrder(initiativePlayer)`, which gives the same two-player order as
     today. With more players, mulligans and the regroup resource step then run clockwise from the player with the
     initiative, which is what the rules say: setup is "the same as setting up a two-player game" and mulligans go
     clockwise starting with that player (11.2.1), and in regroup each player resources a card "starting with the
     active player" (5.5.1.C). The game-flow project applies these to more players; the rules leave nothing to choose.
   - Before anyone has the initiative, today's function quietly returns the players in seat order. MODEL keeps that
     unchanged, since its three callers (mulligans, resources, regroup) all run after the initiative is chosen.
   - `getTurnOrder(controller)` is also the building block for R9's "in player order", which CHOICE and TRIGGER use
     rather than writing their own.
   - **Choosing the first player** (MODEL-9). By the rules, a random player decides which player starts with the
     initiative, and may pick any player, themselves included (5.2.1.C, through 11.2.1). Today's setup prompt offers
     only "Yourself" or "Opponent", so with more players it becomes a choice of player: the game-flow project's.
     Letting the lobby host choose instead may be offered later as a lobby option, recorded as a deliberate house rule
     rather than the default (the server project's).
5. **Seat neighbours** (R7). The player to a player's right (the previous seat) and to their left (the next seat). Two
   cards use "the player to their right"; CARDS moves them over.

   **One calculation for steps 3 to 5.** Opponents and teammates, turn order and seat neighbours all come from one
   private helper that lists the seats starting from a given player. Opponents are that list minus the player and
   their teammates; the left neighbour is its second entry and the right neighbour its last. With one calculation, the
   three can't disagree about who sits where. The test helper's `allPlayersInInitiativeOrder()` calls `getTurnOrder`
   too, rather than sorting the players its own way (see the HARNESS note above).
6. **Retiring `.opponent`** (MODEL-3).
   - The field becomes the deprecated asserting getter, and `Player.initialiseAsync` stops setting it.
   - The 12 held-area reads and `Game.concede` call `getSingleOpponent()`, each with a one-line comment naming the
     project that will replace it, in a fixed form so the tracker can count them:

     ```ts
     // Held for game flow: the winner of a 1v1 game; replaced when the multiplayer win rules are built.
     ```

     The three project names are `game flow`, `undo` and `the Twin Suns format`.
   - `getOtherPlayer` becomes the deprecated identity-based wrapper.
7. **A guard on the win check** (MODEL-8).
   - The win check runs after every change to the game, as the rules require (the game ends "immediately" when a base
     is defeated). With more than two players, the guard fails loudly whenever a base is defeated; otherwise nothing
     changes.
   - Today, two bases defeated at once would be recorded as a shared win, and three would be ignored.
   - Cards that end the game are covered too. Final Showdown's "you lose the game" already fails loudly with more
     players (it asks for the single opponent), and Confidence in Victory's "you win the game" names one winner, which
     works with any number.
   - With more players, losing should eliminate that player rather than end the game (11.3, 12.7); that is the
     game-flow project's. In Always Two the win check works per team, since one base at 0 doesn't eliminate anyone;
     that is the Always Two project's.
8. **The tracker.** The burn-down table's numbers are measured by hand, with the `git grep` commands listed under it.
   This PR adds one for the held calls, and fills in the measurements at its commit:

   ```bash
   git grep -n '// Held for ' -- 'server/game/*.ts' 'server/game/*.js' | wc -l
   ```

   - It counts comment lines, so each held read carries its own comment, even where several sit in one function (the
     three in `Game.onGameTimerExpired`). The count is then 13 at this commit: the 12 reads plus `Game.concede`.
   - It counts only the held calls, whatever else comes to use `getSingleOpponent()` (VOCAB-4 may make it a general
     "exactly one player" helper).
   - Searching for `// Held for game flow`, `// Held for undo` or `// Held for the Twin Suns format` instead gives each
     project's share. Each project removes its comments as it replaces the calls.

**Specs.** The plan makes this PR the exception: it lands before HARNESS can set up games with more players, so the full
1v1 normal and undo suites, the lint and validation checks, and `npm run capture-states -- --check` show it changes
nothing (unless the reviewers choose to send seats and teams, open question 3, in which case the captures are
regenerated in this PR and agreed with the client). Whether it also needs specs of its own is open question 8, which
recommends making these required:

- **Deck specs:** `twinSuns` added to the deck-validator and test-deck-builder specs that cover `fauxSuns` today.
- **A model spec**, creating games directly with 3 and 4 players in `twinSuns`: seat order, `opponents` and
  `teammates`, turn order from each seat, neighbours, `.opponent` failing loudly, and the checks that refuse duplicate
  player ids and a wrong player count (a Premier game with three players, a `twinSuns` game with two or five).
  - It creates a `Game` without `GameFlowWrapper`, which always seats two. The constructor's own check,
    `validateGameConfiguration` (`GameInterfaces.ts`), requires an id, an owner, the players, a card data getter, a
    way to push updates and a scheduler; the spec also needs a stand-in for the lobby (`router`), a `NoopScheduler`,
    and each player's user record built with `Settings.getUserWithDefaultsSet`, as `GameFlowWrapper` does. HARNESS will
    need the same thing for 3 and 4 players, so this is best written once as a shared test helper ("a test game
    configuration for N players"), agreed with HARNESS, rather than written here and again there.
  - When the count check runs depends on open question 5: at creation (option 1), the constructor alone is enough; at
    the start of the game (option 2), the refused-count cases must also call `initialiseAsync`. If the check is its
    first step, they fail before any deck is read, so no decks are needed; the rest of the model is set up at
    creation either way.
  - Since it doesn't use the integration harness, `scripts/validateSpecs.ts` needs an exemption for it, as
    `EventWindow.spec.ts` has.

Which spec backs which step, under that recommendation: step 1, the deck specs; steps 2 to 6, the model spec; step 7,
the win-check guard, a pending smoke-suite spec, since a base can only be defeated in a game that has started; step 8
needs none.

### Second PR: enough of the action phase for those games to run

After HARNESS's first PR and V-39. In `core/Game.ts`, `core/gameSteps/ActionWindow.ts`,
`core/gameSteps/phases/ActionPhase.ts`, `core/gameSteps/prompts/SelectCardPrompt.ts`,
`core/gameSteps/prompts/DistributeAmongTargetsPrompt.ts` and `core/card/Card.ts`.

1. **Passing** (MODEL-5). The path is chosen by format, not by how many players are left.
   - 1v1 formats, `fauxSuns` included, keep `prevActionPhasePlayerPassed` and today's logic unchanged.
   - In `twinSuns`, taking a counter puts the player out for the phase, and so does a pass once no counter is left
     (the last player in a 4-player game, 12.6.1.C). `ActionWindow.pass()` and `Game.rotateActivePlayer()` hand the
     turn to the next player in turn order who isn't out, and the phase ends when everyone is out.
   - "Out for the phase" is the flag each player already has, `passedActionPhase`, which taking a counter already sets
     (`ClaimCounterSystem`). No second flag is added, so the two can't disagree, and nothing new goes into the game's
     tracked state.
   - Always Two will need a path of its own (the Always Two project).
   - A claim no longer reaches the two-player branch. That branch keeps today's behaviour, but its four `.opponent`
     reads (`ActionWindow.pass`, twice, and `Game.rotateActivePlayer`, twice) become `getSingleOpponent()`. They are
     MODEL's own, not a held project's, so they carry no `// Held for` comment, and the plan's M2 target (no engine code
     reads `.opponent` apart from the getter) depends on them. A 2-player game has exactly one opponent, so nothing
     changes; if the branch were ever reached with more players, it would fail loudly.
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
VOCAB's code, and an effect aimed at a player still defaults to the single opponent in CHOICE's (open question 6).
Until then they are written but stay pending under VOCAB's name (and CHOICE's or VISIBILITY's, where a check needs
theirs too), and the other specs use "bare" boards, as question 6 defines them: no ready units that could attack, no
cards in hand or abilities on leaders or bases that target a card or a player, and no ongoing effects from cards.

The new 3- and 4-player specs also pass under `npm run test-undo`, which runs each spec, rewinds the game to its start
with the undo system, and runs it again. That checks that the state the new path relies on rewinds correctly: each
player's `passedActionPhase` flag across a phase with 3 or 4 players, and, if open question 9 chooses the circle of
links, the links themselves. The 1v1 specs never exercise either with more than two players.

These go in HARNESS's smoke suite, with any gap left pending under its owner's name. The cards whose own specs exercise
seat order and neighbours are tagged `seats` in the Twin Suns test research ([README](../test-research/README.md)); those
specs are CARDS', but they are where real cards first rely on this model.

## Plan and tracker updates after the review

The reviews found plan and tracker text that MODEL's decisions contradict.

**Already corrected (plain facts):** 12 held-area reads rather than 11; MODEL-5 to MODEL-9 in the tracker's register;
the tracker's MODEL-1 row on the 21 card files; and the LKI status in the plan and the tracker (step 3.1 and the
codemod's tooling merged, D-38 decided).

**Still to apply.** The rest is applied together in the PR that records the open questions' answers, so the plan changes
only once. Each item says what changes, and where.

Decided already, so these only wait for that PR:

- **Opponent order** (MODEL-7). Opponents and teammates are listed clockwise from the player's left, and
  `getTurnOrder(controller)` is R9's building block. *Plan: the CHOICE and TRIGGER sections, and the glossary.*
- **The game-flow handover** (MODEL-1, MODEL-8). The uses of the full player list that mean "players still in the
  game", and the win-check guard. *Plan: the held-projects section and the game-flow project's section.*
- **The card files that call `getPlayers()`** (MODEL-1). Of the 21, the about 13 that mean "each player" (Guerilla
  Insurgency in both groups), VOCAB's "each player" helper, and the note to keep "all players" and "all units of all
  players" apart. *Plan: the VOCAB section and VOCAB-1.*
- **The MODEL section's lists.** The decision list gains MODEL-5 to MODEL-9; the header's code list gains the deck code,
  `Constants.ts`, `GameInterfaces.ts`, the files with a `fauxSuns` check, the two prompts and `Card.ts`. *Plan: the
  MODEL section.*
- **"Fail loudly"** (MODEL-1). Every `.opponent` read fails loudly while more than one opponent is still in the game,
  rather than "in a game with 3 or more players": once a 3-player game is down to two, for the rest of that phase, each
  player has one opponent. *Plan: the working agreements and M1. Tracker: M1.*
- **Passing** (MODEL-5). Two paths rather than one general rule, with the 2-player path using `getSingleOpponent()`.
  *Plan: the MODEL section ("Passing") and the Twin Suns format project's needs ("MODEL's generic passing").*

Waiting on open questions:

- **The `eliminated` flag** (questions 2 and 9). "There is no `eliminated` flag" becomes the flag MODEL-1 chose, and
  who adds it. *Plan: the MODEL section ("Retiring `.opponent`" and the bullets after it).*
- **Format work** (questions 1 and 4). "This project does no format work" goes. The Twin Suns format project no longer
  adds the player count, the format capabilities or the deck rules, and Blast moves or stays. *Plan: the MODEL section
  and the Twin Suns format project's section.*
- **The scope list** (questions 1 and 4). MODEL now adds the format value and the shared counter check, which the list
  gives to the Twin Suns format project. *Plan: Scope ("The Twin Suns format itself").*
- **The Twin Suns format project** (questions 4 and 6). It no longer adds the player count or the format capabilities,
  and its 3- and 4-player specs for the counter rules may start with MODEL's second PR. *Plan: the Twin Suns format
  project's section.*
- **Rules notes and the glossary** (MODEL-1 and MODEL-5, decided; question 9). R7's wording, and the glossary's turn
  order and neighbours: neighbours by seat, and players who took a counter are "out", not "passed". *Plan: the rules
  notes and the glossary; under question 9's option 2, also the working agreement "Derive relationships, track what
  changes".*
- **HARNESS** (questions 5 and 6). HARNESS specs use `twinSuns`, not `fauxSuns`; how the harness creates a game with
  its format and 3–4 players; its first PR's 3-player specs stop at setup. *Plan: the HARNESS section.*
- **File ownership** (questions 1, 4 and 5). Appendix A's MODEL row gains `server/utils/deck/SwuSetData.ts`,
  `DeckValidator.ts`, `gameSystems/ClaimPlanCounterPutOnBottomSystem.ts`, `core/Constants.ts` (`SwuGameFormat`) and
  `core/GameInterfaces.ts`, plus `ClaimCounterSystem.ts` and test helpers if MODEL takes them; the hot-files table no
  longer lists `Constants.ts` as VOCAB's alone. *Plan: Appendix A and the hot-files table.*
- **Dependencies** (questions 4 and 6). MODEL's first PR coordinates with the server and Twin Suns format projects;
  MODEL's second PR and VOCAB each need the other for some specs; Blast comes before any spec that finishes a round.
  *Plan: the dependency table.*
- **First-PR specs** (question 8). Whether the first PR's model and deck specs are required. *Plan: "How a workstream
  runs", stage c (the exception for MODEL's first PR), and the MODEL section.*
- **Where multiplayer specs run** (question 10). Any new test command and CI steps. *Plan: the HARNESS section;
  `CLAUDE.md`'s command list, if a command is added.*
- **Storing derived lists** (question 7). MODEL-4's "never stored" wording, and the working agreement "Derive
  relationships, track what changes", which would say a list worked out from what never changes may be kept rather than
  rebuilt on every read. *Plan: MODEL-4 ("never stored separately") and the working agreements. Tracker: the MODEL-4
  row. This document.*
- **The register** (all questions). Each register row's "for the reviewers" note becomes the answer, and the MODEL
  row's "Waiting on" moves to implementation. *Tracker.*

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
- **2026-12-14, review.** Two review agents read the first draft (commit `5f80b9292`): an adversarial one, which
  checked every count, code claim and rule citation, and one looking for gaps. The counts and citations held. What
  changed direction: MODEL-5 was restated, because the first draft assumed players never pass consecutively, but the
  engine records each counter claim as a pass. Open questions 4 to 9 were added for the reviewers. Not changed:
  labelling R7, R8 and the eliminated-player points as deduced (Chaqa: they follow from how the game is played at the
  table, including the publisher's example games).
- **2026-12-14, second review.** Three review agents checked the document against the plan and tracker, the official
  rules, and the repository's code practices; the document moved to stage b. What changed direction: MODEL-7 to MODEL-9
  were decided (opponent order, the win-check guard, choosing the first initiative player); MODEL-5's path is now chosen
  by format, so Always Two can have its own; and the held-call comments, dropped after the first review in favour of a
  plain code search, came back, because the search would also count other uses of `getSingleOpponent()`. Not changed:
  RULES-1's "counted from the controller" (Chaqa: leave it as is).
- **2026-12-14, design review opened.** The document went up for the design review with ThatSecondMouse (moyerr) and
  Veld as #3277.
