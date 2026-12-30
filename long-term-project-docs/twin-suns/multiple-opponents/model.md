# Multiple opponents: the player model, seat order, and games with more players (MODEL)

Stage: b · Owner: Chaqa · Started: 2026-12-14 · [Tracker](multiple-opponents-progress.md#workstreams) ·
[Plan](multiple-opponents-plan.md#phase-1-foundation-critical-path)

This document is MODEL's design. As the plan's [How a workstream runs](multiple-opponents-plan.md#how-a-workstream-runs)
says for Phase 1, it is reviewed with ThatSecondMouse (moyerr) and Veld before any implementation starts. That review
happens on #3277.

## Open questions for the reviewers

A running list of what Chaqa has left for the review to settle. The table is the summary; each question's background
and options follow it. Add to it as questions come up, and record each answer (who, when) in the table and in the
decision it belongs to. A question is settled once ThatSecondMouse (moyerr) and Veld have answered too.

| # | Question | Belongs to | Recommended | Answer (who, when) |
|---|---|---|---|---|
| [1](#1-where-are-a-formats-game-rules-written-down) | Where are a format's game rules written down? | Twin Suns format project (was MODEL-2) | Handed over, with a lean towards (2): one entry per format, with the deck rules nested inside | AMMayberry1: fine with (1) or (2), slightly prefers (2) (2026-12-30) |
| [2](#2-who-adds-the-eliminated-flag) | Who adds the `eliminated` flag? | MODEL-1 | (2) The game-flow project | AMMayberry1: splitting `getPlayers()` (MODEL-1) removes the downside of (2) (2026-12-30) |
| [3](#3-does-the-state-sent-to-clients-carry-each-players-seat-and-team) | Does the state sent to clients carry each player's seat and team? | MODEL-6 | (1) No change in this project | AMMayberry1: agrees with (1) (2026-12-30) |
| [4](#4-who-builds-blasts-damage-to-each-opponents-base) | Who builds Blast's damage to each opponent's base? | Twin Suns format project (was MODEL-2) | (3) MODEL-2 revisited, so the Twin Suns format project builds it | AMMayberry1: suggested (3) (2026-12-30) |
| [5](#5-when-does-the-game-check-that-its-player-count-suits-its-format) | When does the game check that its player count suits its format? | MODEL-2 | No longer a question: the limit is known at creation, so the check runs there | AMMayberry1: preferred (2) for the first PR, before MODEL-2 changed (2026-12-30) |
| [6](#6-how-much-can-models-second-pr-prove-on-its-own) | How much can MODEL's second PR prove on its own? | MODEL, VOCAB, CHOICE, VISIBILITY, HARNESS | (1) Bare boards | AMMayberry1: agrees with (1) (2026-12-30) |
| [7](#7-is-each-players-list-of-opponents-worked-out-once-or-on-every-read) | Is each player's list of opponents worked out once, or on every read? | MODEL-3, MODEL-4 | (1) Once | AMMayberry1: agrees with (1) (2026-12-30) |
| [8](#8-does-the-first-pr-need-specs-for-its-new-behaviour) | Does the first PR need specs for its new behaviour? | MODEL | (1) Yes | AMMayberry1: agrees with (1) (2026-12-30); the lobby spec has since replaced the deck specs |
| [9](#9-how-is-turn-order-stored) | How is turn order stored? | MODEL-1; first PR, steps 3 to 5 | (1) Fixed seats and a flag | AMMayberry1: agrees with (1) (2026-12-30) |
| [10](#10-should-the-multiplayer-specs-run-in-a-separate-test-command) | Should the multiplayer specs run in a separate test command? | MODEL, HARNESS; CI | (1) In every full run, plus a shortcut command | AMMayberry1: agrees with (1), and suggested the shortcut (2026-12-30) |

### 1. Where are a format's game rules written down?

*Handed to the Twin Suns format project on 2026-12-30, when MODEL-2 changed. It belonged to MODEL-2.*

MODEL no longer adds a format, so it no longer needs this. The question comes back when that project adds `twinSuns`,
because the engine will then need two new facts about each format: which player counts it allows, and whether it uses
the Twin Suns counters. Today `formatRules` in [SwuSetData.ts](../../../server/utils/deck/SwuSetData.ts) holds one
`IFormatRules` per format, and every field in it is about decks.

1. **Add them to today's `IFormatRules`,** beside the deck rules. The smallest change, but one table would mix rules for
   building a deck with rules for playing a game.
2. **Leaning towards this one (Chaqa, and slightly AMMayberry1, who is also fine with option 1; 2026-12-30):** a format
   entry holding the game rules, with the deck rules nested inside it. A format is still added in one place, and it is
   clear at a glance which rules are which. It means small edits in the deck validator, the test-deck builder and three
   test files (`DeckValidatorTestUtils.ts`, `CommonDeckRuleTests.ts`, `OpenValidator.spec.ts`).

   ```ts
   interface IFormatRules {
       playerCounts: number[];        // twinSuns: [3, 4]; every other format: [2]
       usesTwinSunsCounters: boolean; // twinSuns and fauxSuns
       deckRules: IDeckRules;         // minDeckSize, maxCardCopies, bannedCards, rotationBlockCount, leaderCount
   }
   ```

3. **A separate game-rules table kept with the engine code,** with the deck rules staying where they are. The engine
   never reads the deck code while a game runs, but a new format needs an entry in two tables.

Under any option:

- **The build checks that every format has an entry** (suggested by AMMayberry1). The table is typed
  `Record<SwuGameFormat, …>` rather than today's `Map`, so a format without an entry fails the build, instead of the
  first game in that format failing.
- **The engine reads it through one function,** which fails loudly for a format with no entry. That check is still
  needed with a `Record`, because a misspelt format in a test's setup is plain text that the compiler can't check.
- **The counter fact could be a list** of the counters the format uses (`ClaimCounterType[]`, empty for most formats)
  rather than a yes or no, because Always Two uses the initiative but not Plan or Blast.

### 2. Who adds the `eliminated` flag?

*Belongs to MODEL-1.*

MODEL-1 proposes that opponents, turn order, seat neighbours and "each player" effects skip eliminated players, through
this flag. The plan currently says MODEL adds no flag.

1. **MODEL's first PR adds it,** always false until the game-flow project sets it.
   - Opponents, turn order and neighbours filter on it from the start.
   - VOCAB can build its "each player" helper on the same filter straight away, reusing it rather than writing a
     second copy.
   - A spec can switch it on to check the filtering.
   - But nothing can eliminate a player yet.
2. **Recommended (Chaqa, 2026-12-30): the game-flow project adds it,** together with elimination. MODEL stays smaller.
   Opponents, turn order, neighbours and VOCAB's helper don't have to wait for the flag: they are built on
   `getPlayersInGame()` (MODEL-1), which returns everyone until the flag exists. The game-flow project then changes that
   one function. But no spec can check the filtering until then.

Why option 2: nothing would use the flag before elimination is built. A 1v1 game doesn't need it to end, because the
engine works out the loser from the bases' damage and records the winner. A game with more players fails loudly when a
base is defeated until the game-flow project replaces that guard (MODEL-8), so nothing would ever set it.

Under either option, `eliminated` is a new field, not today's `Player.left`. That field is sent to clients in each
player's state but is never set to true anywhere, and an eliminated player is still at the table, watching.

### 3. Does the state sent to clients carry each player's seat and team?

*Belongs to MODEL-6, which recommends option 1.*

MODEL adds both facts. Today each player's summary has neither, though `players` is filled in seat order.

1. **No change in this project.** The client and server projects choose what to send when they build the UI for 3–4
   players. Neither of MODEL's PRs changes the captures, and no client exists yet to use the new fields.
2. **Add each player's seat and team to their summary now.**
   - It is safe for the client. Checked against forceteki-client's `main` at `83e00084` (2026-12-12): the client
     validates no state schema, reads only named fields from each player, and its tests compare specific values from
     the captures, so extra fields would go unused rather than break anything.
   - The cost is on the server side: every capture file changes (regenerated, and agreed with the client as the
     working agreements ask), and the fields' shape becomes part of the contract before the client has chosen what it
     needs.

### 4. Who builds Blast's damage to each opponent's base?

*Answered by the change proposed to MODEL-2 on 2026-12-30: the Twin Suns format project builds it. Found in review.*

Blast must "deal 1 damage to each opponent's base" (12.5.2.A), but `ClaimCounterSystem` damages only
`player.opponent.base`. In a Twin Suns game with 3 or 4 players nobody may pass while a counter is available (12.6.1.A),
so Blast is taken every round, and until its damage is built no such round can finish. The options were (1) MODEL's
second PR builds it, (2) MODEL's specs wait for the Twin Suns format project, or (3) MODEL-2 is revisited, so that this
project's specs use a format without counters and nothing here needs Blast. (3) is now proposed.

For the Twin Suns format project:

- One damage event per opponent's base (from `player.opponents`) lets prevention effects and triggers see each
  separately.
- The damage can defeat a base, which brings in the elimination heal (12.6.2) and the end of the game when the phase
  ends (12.7.1), both the game-flow project's.
- Until it is built, Blast's read goes through `getSingleOpponent()`, so it fails loudly with 3 or more players instead
  of hitting one of them.

### 5. When does the game check that its player count suits its format?

*No longer a question since MODEL-2 changed on 2026-12-30. Found in review.*

`maxPlayers` is given when the game is created and doesn't depend on the format, so the constructor checks it. The
options were (1) check at creation or (2) check when the game starts. They mattered while the count depended on the
format, because the integration harness creates every game as Premier and sets the format afterwards
(`IntegrationHelper.js:73`, `GameStateBuilder.js:114`).

**For the Twin Suns format project:** the question returns when a format decides its own player count. A lobby knows the
format when it creates a game, so it can pass the matching limit. The harness would have to pass the format in at
creation too, and `Game.format` should then be locked, so that a later change of format can't skip the check.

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
checks that refuse duplicate player ids and too many players.

1. **Recommended: make two specs required,** neither needing to wait for HARNESS.
   - **A lobby spec:** check that games created by a lobby never raise the player limit, so that games with more players
     can't reach production by accident (MODEL-2).
   - **A model spec:** create a `Game` with 3 or 4 players and check each of the new parts above. It sets up no board,
     deals no cards and plays no turns. What it checks, and how it creates its games, is under the first PR's Specs, in
     the [Implementation](#first-pr-seat-order-teams-opponents-and-allowing-more-players) section.
2. **Keep them optional,** as the plan allows, and test the new behaviour once HARNESS can build bigger games. Less
   work now, but a mistake in turn order or neighbours could go unnoticed until then.

### 9. How is turn order stored?

*Belongs to MODEL-1 and the first PR's steps 3 to 5. Raised by Chaqa in review.*

Turn order, neighbours ("the player to their left/right") and each player's opponents all come from the order players
sit in. The question is what the engine stores, and what it works out from that.

1. **Recommended (Chaqa and AMMayberry1, 2026-12-30): fixed seats and a flag.**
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

Why option 1: only one value per player changes during the game, so undo has only that value to restore, and "is this
player out?" can be asked directly rather than worked out from how the players are linked. The circle's main advantage,
that finding the next player is one simple step, is kept by writing the walk past eliminated seats once, in a shared
function that everything else calls.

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

1. **Recommended (suggested by AMMayberry1, agreed by Chaqa, 2026-12-30): keep them in every full run, and add a
   shortcut command that runs only them.** This is how the server specs already work, with `npm run test-nongame`.
   - The multiplayer specs get a folder of their own, which stays in `jasmine.json` and `jasmine-game.json`. CI's full
     and undo runs therefore cover them with no new steps, and a 1v1 change that breaks multiplayer is caught.
   - A new `jasmine-multiplayer.json` and `npm run test-multiplayer` run just that folder, for local work.
   - `validate-specs` needs no new group, because these are still game specs.
   - The shortcut covers only that folder. A card's spec has to sit in the folder that mirrors the card's own
     (`npm run validate-cards` checks this), so its 3- and 4-player cases run in the full suite but not through the
     shortcut.
   - The cost is that anyone running the whole suite also sees the multiplayer specs that are still pending
     (question 6).
   - HARNESS would set it up, with the smoke suite.
2. **Keep them out of the full runs,** so that only their own configuration and command run them.
   - Their folder must then be excluded from both `jasmine.json` and `jasmine-game.json`, or the full and undo runs
     would still pick them up.
   - They can be run quickly on their own, and kept apart from the 1v1 suites while the multiplayer work is
     unfinished.
   - But CI needs new steps for them (a normal run and an undo run), `validate-specs` must learn the new group, and a
     1v1 change that breaks multiplayer is caught only if that command is run too.
   - HARNESS would set it up, with the smoke suite.

## Scope

MODEL gives the engine a model of the players at the table: who sits where, who is on which team, who a player's
opponents are, and whose turn comes next. It also lets a game be created with more than two players, in tests only.

It is done in two PRs:

- **First PR:** seat order, teams, opponents, turn order, retiring `.opponent`, and allowing games with more players
  (MODEL-1 to MODEL-4). It can start once the review agrees to those four and answers open questions 2, 3, 7, 8 and 9,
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
- **The Twin Suns format and server projects:** the `twinSuns` format itself, with its deck rules and counters, Blast's
  damage to each opponent, and lobbies that seat 3–4 players. Nothing in MODEL makes a game with more players reachable
  from a lobby.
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

The win check also assumes two players, without reading `.opponent`. MODEL-8 covers it.

That is 12 `.opponent` reads plus conceding's `getOtherPlayer`. The plan counted 11 reads at kickoff (game flow 6, undo
5); Blast's read was listed under the Twin Suns format but not counted. The first PR converts all 12.

### Formats

- `Game` receives its format in `GameConfiguration.format`
  ([GameInterfaces.ts](../../../server/game/core/GameInterfaces.ts)), defaulting to Premier. Only lobbies pass it
  there: the integration harness creates every game as Premier in a `beforeEach` and sets the public `format` field
  afterwards (`GameStateBuilder.js:114`).
- `SwuGameFormat` ([Constants.ts](../../../server/game/core/Constants.ts)) is shared by the engine and the server. The
  server checks a requested format against it when creating a lobby or entering a queue, then against the match
  configuration tables (`MatchConfigurations.ts`); `MatchConfiguration.spec.ts` walks every value of the enum.
- The deck-side table `formatRules` in [SwuSetData.ts](../../../server/utils/deck/SwuSetData.ts) holds an
  `IFormatRules` per format, with `leaderCount`. The deck validator and the dev test-deck builder read it; the engine
  doesn't.
- In the engine, `fauxSuns` is checked by `format === SwuGameFormat.FauxSuns` in `Game`, `Player`, `ActionWindow`,
  `ActionPhase` and `ClaimPlanCounterPutOnBottomSystem`. Its counter rules already count players: Pass stays disabled
  until `min(3, number of players)` counters are claimed.
- Outside the engine, four more places check for `fauxSuns`. MODEL changes none of them. They are listed for the Twin
  Suns format project, because each needs something different once `twinSuns` exists:

  | Where | What it does with `fauxSuns` | What `twinSuns` needs there |
  |---|---|---|
  | The server's lobby creation (`GameServer.ts`) | Only players with the Faux Suns feature flag may create a Faux Suns lobby. | Nothing yet. `twinSuns` can't reach lobbies at all; offering it behind a flag is the server project's job. |
  | The match configuration table (`MatchConfigurations.ts`) | Lists Faux Suns as a format that lobbies and queues may offer. | Nothing. Leaving `twinSuns` out of this table is what keeps it out of production. |
  | The deck code (`DeckValidator.ts`, `SwuSetData.ts`) | Allows every set with the Unlimited card pool, and lists Faux Suns among the formats the Twin Suns set (TS26) is legal in. | The same treatment. |
  | A test helper (`GameFlowWrapper.js`) | When a spec ends the action phase, Faux Suns players claim counters instead of passing. | The same for `twinSuns`. |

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
| 11.1.1, 12.1.1, 12.6.1.C | Multiplayer formats are for more than two players, "usually three or four"; Twin Suns is one of them; 12.6.1.C describes three- and four-player games. No maximum is set. | `maxPlayers` can be at most 4 (MODEL-2). |
| 11.2.1 | Mulligans go clockwise, starting with the active player. | Turn order gives this, for the game-flow project to use. |
| 11.2.3 | Turns go clockwise from the player with the initiative. | Turn order is the seat order, starting from a given player. |
| 11.2.4, 1.15.5.B, 1.15.6.D | The action phase ends when every player has passed consecutively; taking the initiative counts as a pass. | MODEL-5, second PR. |
| 11.3.1 | An eliminated player takes no more actions; every card they own is removed from play (not defeated or discarded, so nothing triggers). | MODEL-1: their cards no longer count anywhere on the board. |
| 11.3.2 | An eliminated player can't be affected by abilities. | MODEL-1. |
| 11.3.4 | An eliminated player's initiative counter returns to the centre, for a different player to take. | Handed to the game-flow project under MODEL-1: the counter check asks which counters are available, not how many were claimed. |
| 11.4.2 | "Opponent" is any one of the other players; "opponents" is each other player. In Always Two, only the other team (the official Doubles overview: "Teammates are not opponents"). | `opponents` is every player on another team. |
| 11.4.3 | Where an effect on several players can't resolve at once, its controller chooses the order. | Clockwise opponents are only the default order (MODEL-7); the choice is CHOICE's. |
| 12.5.3, 12.5.4, 12.6.1.A | Twin Suns: a player who takes a counter is "considered to have 'passed'" and must pass for the rest of the round, though they still resolve abilities triggered on their cards; one counter per player per round; players "may only pass if there are no counters available to take". | MODEL-5: taking a counter puts a player out for the phase, as taking the initiative does in 1v1. 12.6.1.A limits who may pass, not when the phase ends. |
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

These are proposals until the design review (#3277) agrees to them. The "Agreed" column records who agreed and when, as
the open questions' table does. A reviewer who suggested a change is named in that decision's section, and is added to
the column once they have agreed to the text as it now stands.

| ID | Question | Proposed (Chaqa, 2026-12-14 unless dated) | Affects | Agreed (who, when) |
|---|---|---|---|---|
| [MODEL-1](#model-1-eliminated-players) | Do eliminated players stay in `getPlayers()`, and leave `opponents` and turn order? | They stay on the full list; `opponents`, turn order and neighbours skip them, through an `eliminated` flag. `getPlayers()` is split in two, one function for each meaning (2026-12-30) | First PR; game flow; VOCAB | |
| [MODEL-2](#model-2-the-switch-for-more-players) | What allows a game with more than two players? | A `maxPlayers` setting on the game, used only by tests, that works with any format (2026-12-30) | First PR; HARNESS; Twin Suns format | |
| [MODEL-3](#model-3-retiring-opponent) | How is `.opponent` retired? | A deprecated getter that fails loudly; `getSingleOpponent()` at the held reads | First PR; held projects; CARDS | |
| [MODEL-4](#model-4-teams) | How are teams modelled? | A small `PlayerTeam` class, fixed at creation; each player belongs to one team (2026-12-30) | First PR; Always Two | |
| [MODEL-5](#model-5-the-end-of-the-action-phase) | How does the engine know the action phase is over? | One rule for every format: the phase ends when every player still in the game has passed since the last action, or is "out" after taking a counter (2026-12-30) | Second PR; Twin Suns format; Always Two | |
| [MODEL-6](#model-6-the-state-sent-to-clients) | Does the state sent to clients change? | Left to the reviewers (open question 3); recommended no change | Client; captures | See open question 3 |
| [MODEL-7](#model-7-the-order-of-opponents-and-teammates) | In what order are opponents and teammates listed? | Clockwise, starting with the player to their left | CHOICE; TRIGGER | |
| [MODEL-8](#model-8-the-win-check-with-more-players) | What does the win check do with more than two players? | A guard that fails loudly when a base is defeated | Game flow; Always Two | |
| [MODEL-9](#model-9-the-first-initiative-player) | How is the first initiative player chosen? | Not decided here: handed to the game-flow project, with a suggestion to follow the rules (a random player picks any player) | Game flow; server | Not needed: a handover note |

### MODEL-1: eliminated players

**The question.** Once elimination exists, do eliminated players stay in `getPlayers()`, and are they left out of
`opponents` and turn order? The game-flow project builds elimination; this settles what the API will mean.

**The options.**

- (a) They stay in `getPlayers()`; `opponents`, turn order and seat neighbours skip them.
- (b) They leave `getPlayers()` too.
- (c) They stay everywhere, and each caller filters.

**Proposed: (a), with an `eliminated` flag on each player** (Chaqa, 2026-12-14; the plan's recommendation).

- Eliminated players stay on the full list of players. `opponents`, turn order and seat neighbours skip them, and so do
  effects that resolve over "each player" (such as discarding a card from each player), through VOCAB's "each player"
  helper.
- **`getPlayers()` is split into two functions, so that the name says which list the caller gets** (suggested by
  AMMayberry1, agreed by Chaqa, 2026-12-30). The name `getPlayers()` doesn't say whether eliminated players are
  included, so it would be easy to use it for "each player" and affect someone who is already out.
  - `getAllPlayers()` returns everyone at the table, eliminated or not. It is for what every player sees, such as the
    state sent to clients.
  - `getPlayersInGame()` returns only the players who are still in the game. `opponents`, turn order, neighbours and
    VOCAB's "each player" helper are all built on it. Until the `eliminated` flag exists it returns everyone.
  - `getPlayers()` stays for now, marked deprecated, and does the same as `getAllPlayers()`. Its callers (27 in 21 card
    files, and 56 in the rest of the server) move over gradually, each choosing the list it means, because many of those
    files are being changed by other work, the LKI codemod's sweep of the card files included.
  - **Naming, still to think about (Chaqa): these two names are working names.** Before MODEL's first PR adds them,
    choose names that make it crystal clear what each function returns, to someone who has never read this document.
    - "All players" doesn't say that eliminated players are included.
    - "In game" could be read as "connected to the game", rather than "not eliminated".
    - "Active" is ruled out, because "active player" already has a meaning in the rules.
    - Names that state the difference outright are worth considering, such as `getPlayersIncludingEliminated()` and
      `getNonEliminatedPlayers()`. Whatever the names, each function gets a comment saying who is on its list.
- The flag changes during a game, so it is tracked state, for undo. Who adds it is
  [open question 2](#2-who-adds-the-eliminated-flag).
- The official basis, checked in the CR v9.0 PDF: an eliminated player "cannot be affected by abilities" (11.3.2),
  takes no more actions (11.3.1), and "opponents" is "each other player in the game" (11.4.2), where 12.6.2 speaks of
  eliminating a player "from the game". Neighbours skipping an eliminated player is deduced, not stated.

**Why.**

- The full list of players is the seat order. The engine's own callers (prompts, snapshots, timers, the state sent to
  clients, the lobby) need every player only for what every player sees, including an eliminated player who stays to
  watch.
- 11.3.2 says abilities can't affect an eliminated player, so they aren't anyone's opponent and don't take turns.
- Nothing is built for elimination now. `opponents`, turn order and neighbours all read `getPlayersInGame()`, so that is
  the one function to change once players can be eliminated.
- `.opponent` counts only players still in the game. Once a 3-player game is down to two it works again (each player
  has one opponent); it fails loudly only while more than one opponent remains.

**Card files that call `game.getPlayers()`, handed to VOCAB and CARDS.** 21 card files call it, in two different ways:

- **About 13 mean "each player":** the effect does something to every player (each player discards, draws, creates a
  Credit token). For example Smoke and Cinders, Every Day More Lies, Rodian Bondsman and Raze to Ruin. Under 11.3.2
  these should skip an eliminated player, so VOCAB-1 should give "each player" its own helper, built on
  `getPlayersInGame()`, and CARDS moves them to it.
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
that really mean "players still in the game", to switch to `getPlayersInGame()` once elimination exists. The exact list
is settled in later phases.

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
- **Not on this list: the end of the action phase** (MODEL-5). The second PR builds that check on `getPlayersInGame()`
  from the start, so there is nothing to switch.
- **A player eliminated during their own turn.** The turn should pass to the next player clockwise from their seat, but
  `getTurnOrder` lists only players still in the game, so the eliminated player is no longer there to count from. The
  game-flow project decides how the next player is found then.

**A case for the game-flow project to handle when it adds the flag:** players can choose to keep playing after a game
has ended (`Game.endGame` allows for this). If the losing player of a 1v1 game were marked `eliminated`, the winner
would have no opponents left, and the next read of `.opponent` would fail loudly. So either a 1v1 loss doesn't set the
flag, or playing on after the end has to account for it.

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

**The question.** What allows a game with more than two players, and where does the player count live? A test has to be
able to ask for a game with 3 or 4 players, while every lobby still gets exactly 2. It blocks the first PR.

**The options.**

- **(a) An empty format:** a new `SwuGameFormat` value for 3–4 players with no rules of its own, which the Twin Suns
  format project fills in later.
- **(b) A setting on the game:** a field on `GameConfiguration`, `maxPlayers`, that allows more players in any format.
- **(c) The real `twinSuns` format from the start,** with 3 or 4 players and Faux Suns' rules: two leaders, and the
  Blast, Plan and initiative counters.

**Proposed: (b)** (suggested by AMMayberry1, agreed by Chaqa, 2026-12-30). This document first recommended (b); Chaqa
chose (c) on 2026-12-14.

- `GameConfiguration.maxPlayers?: number` is 2 unless given, and at most 4 (11.1.1: multiplayer games are "usually three
  or four"; Always Two has 4). It is documented as being for tests until a format sets it.
- The constructor checks that the game has at least 2 players and at most `maxPlayers`. With no setting, the message is
  today's "Game must have exactly 2 players". It also checks that the player ids are unique, which nothing checks today.
- The player count itself is just how many players the game was given, the length of the seat order; nothing stores it
  separately.
- **Kept out of production.** `Lobby` never sets it, so real games keep the check they have today, and a lobby spec
  makes sure of that (open question 8).
- **Specs with 3 or 4 players run under Premier rules** unless they are about something else. The rules allow it: 11.1.2
  gives four Premier decks as an example of a multiplayer game.

**Why.**

- **The reason for (c) no longer holds.** It was chosen so that specs written now wouldn't change when the counters
  arrived. Specs under Premier rules don't change either: they test section 11's general multiplayer rules, such as turn
  order and passing, which stay true in Twin Suns.
- **The cost of (b) is gone.** A format without counters needs a general passing rule, which MODEL-5 now has.
- **It keeps MODEL within the plan's scope.** The deck rules, the shared counter check and Blast stay with the Twin Suns
  format project, and no spec here has to wait for Blast before a round can finish.
- **It tests more.** Under Premier rules players may pass freely, so specs can check that a later action cancels earlier
  passes, which can't happen in Twin Suns.
- **It grows into the final shape without being undone.** When `twinSuns` exists, its entry says how many players it
  allows, and the lobby passes that to the game as this setting.

Against it: production doesn't use the setting until then, and Twin Suns' own rules aren't tested with 3 or 4 players
until its format project. (a) has the same gap, and would also need an entry in every table that lists formats.

**Handed to the Twin Suns format project.** What the review found while `twinSuns` was part of MODEL:

- **What the format is.** Official Twin Suns, for 3 or 4 players (12.1.1, 12.6.1.C). `fauxSuns` is not an official
  format: it is a 1v1 version built as a stepping stone, and borrows Twin Suns' rules.
- **Deck rules.** `twinSuns` follows exactly the same deck construction and validation rules as `fauxSuns` (Chaqa): 80
  cards, one copy of each, two leaders (12.2). Two places need more than a table entry:
  - *Which sets a deck may use* (`DeckValidator.getLegalSets`). Faux Suns has a special case that allows every set with
    the Unlimited card pool. Without the same case, validating a `twinSuns` deck with that pool would crash. The check
    should ask what the format does rather than list format names, so that a later format only has to say yes in its own
    entry.
  - *The Twin Suns set (TS26)* lists the formats it is legal in (`SwuSetData.ts`), and `twinSuns` has to be added.
- **One shared check that a format uses the counters,** in place of `format === SwuGameFormat.FauxSuns` in `Game`,
  `Player`, `ActionWindow`, `ActionPhase` and `ClaimPlanCounterPutOnBottomSystem`. The counters are reset when the
  action phase ends, while 12.5.5 puts that at the start of the regroup phase; no difference is known today, but it
  should be confirmed.
- **Where the format's game rules live** (open question 1), **Blast** (question 4), and **checking the player count
  against the format** (question 5).

**For HARNESS.** The main test helper, `GameFlowWrapper.js`, assumes two players in several places, which the review
found:

- It is built with exactly two players, `player1` and `player2`, and there is no way to give it a third or fourth.
  MODEL's first PR changes this one, for its model spec (open question 8), and has it set `maxPlayers` to match. The
  rest are HARNESS's to change, in its first PR.
- `noMoreActions()`, which specs use to end the action phase quickly, looks for the player who can act among `player1`
  and `player2` only, so it would never find players 3 or 4.
- `allPlayersInInitiativeOrder()` puts the initiative player first with a sort that only works for two players; with 3
  or 4, the order after the first player would be wrong. It becomes a call to the engine's `getTurnOrder` (MODEL's first
  PR, step 4), so the tests and the engine use the same order.
- The setup option a spec uses to pick its format is typed `SwuGameFormat | string` (`IntegrationHelper.d.ts`), so a
  misspelt format compiles and quietly runs as some other format. It should accept only the `SwuGameFormat` values.
- The harness creates every game in a `beforeEach` with 2 players, so for more players it has to create the game once
  the spec's options are known.

### MODEL-3: retiring `.opponent`

**The question.** How is `.opponent` retired?

**The options.**

- (a) A deprecated getter that asserts there is exactly one opponent; an explicit single-opponent call in the held
  projects' areas; the getter deleted when CARDS finishes.
- (b) Delete `.opponent` now and rewrite all ~370 reads.
- (c) A getter that quietly returns the first opponent.

**Proposed: (a)** (Chaqa, 2026-12-14; the plan's recommendation).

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
- (b) A small team class, `PlayerTeam`, that holds its players, with each player pointing to their team. Also fixed when
  the game is created.
- (c) No teams until Always Two.

**Proposed: (b)** (suggested by AMMayberry1, agreed by Chaqa, 2026-12-30). Chaqa first chose (a), the plan's
recommendation, on 2026-12-14.

- Each player gets `Player.team`, a `PlayerTeam` fixed at creation. Outside Always Two each player is a team of their
  own.
- `PlayerTeam` starts very small: it holds its list of players and nothing else. Helpers such as a `getUnits()` for all
  of a team's units are added when something needs them.
- **It is a plain class, not a tracked game object,** because undo only has to restore what changes during a game, and
  teams never change. So nothing that changes during a game may be stored on it, or undo would not restore it. If Always
  Two needs that, the class has to become tracked then.
- If a helper such as `getUnits()` is added and card code calls it, the LKI lint rule (`lki-read-candidates-now`) and
  codemod must be taught its name, as MODEL-1's note for VOCAB says of any new function that returns units.
- `opponents` (players on other teams) and `teammates` (others on the same team, none until Always Two) are derived
  from it, never stored. Open question 7 may change this to "worked out once".
- MODEL provides only `team`, `opponents` and `teammates`. Relationship helpers such as "is an opponent of" are
  VOCAB's.
- Checked in the official Doubles overview PDF: "Players form into teams of 2", and "Teammates are not opponents". The
  CR v9.0 has no team rules, and nothing says teams change during a game.
- Shared turns and the shared initiative ("both players have the initiative") are the Always Two project's to solve.
  Having teams in the model makes them possible, since turn order can step by team.

**Why.** Teams never change during a game, so nothing needs tracking for undo, and the Always Two project only changes
how teams are assigned (a team on each player in `GameConfiguration`), not what they mean. (b) gives code about teams an
obvious home, which Always Two will need for its shared turns and its win check per team. It was first turned down on
the belief that a team object would have to be tracked state, which is not so. (a) would also work, and is simpler, but
team logic would end up spread over the code that compares ids. (c) leaves no room for Always Two, which the plan
requires.

### MODEL-5: the end of the action phase

**The question.** How does the engine know the action phase is over? This is for the second PR.

**The options.**

- **(a) Two paths.** 2-player games keep today's logic: the phase ends after two passes in a row, a claim counting as a
  pass, as 1.15.5.C needs. Games with 3–4 players use "out": taking a counter puts a player out for the phase, each
  time the turn would reach them after that they are skipped (their automatic pass), and the phase ends when everyone
  is out.
- **(b) A general rule for any number of players.** Each player carries a tracked "passed since the last action" flag,
  cleared whenever anyone acts, and the phase ends when everyone has passed since the last action or is out.

**Proposed: (b)** (suggested by AMMayberry1, agreed by Chaqa, 2026-12-30). Chaqa first chose (a), with the path chosen
by format, on 2026-12-14. The plan's MODEL section already described one general rule, so this goes back to it.

- **The rule, for every format and player count:** the action phase ends when every player still in the game has either
  passed since anyone last took an action, or is "out" because they took a counter.
- **"Out" is not new with Twin Suns.** A 1v1 player who takes the initiative is already considered to have passed, and
  passes automatically for the rest of the phase (1.15.5.B), exactly as a player who takes a Twin Suns counter does
  (12.5.3).
- **Taking a counter is still kept apart from passing** (Chaqa's framing): it isn't really a pass; it makes the player
  pass permanently whenever the turn comes back. So the two are separate facts about a player: a pass is cancelled when
  someone acts, and being out lasts for the phase. The rules still treat the counter-taking action itself as a pass
  (12.5.3, 1.15.5.B), which matters only to card text that asks whether a player passed. That is handed to VOCAB and
  CARDS.
- **What differs by format is not when the phase ends,** but two smaller questions:
  - *Who may pass?* In Premier, anyone. In Twin Suns (and `fauxSuns`), nobody while a counter is available (12.6.1.A),
    however many players are left. In Always Two, nobody.
  - *Who does taking a counter put out?* The player who took it. In Always Two, taking the initiative puts out both
    teammates, which is the Always Two project's to build.

How the rule plays out:

| Game | What happens |
|---|---|
| 1v1, both pass | A passes, then B passes: the phase ends. The same as today. |
| 1v1, A passes and B takes the initiative | B is out and A has passed: the phase ends at once (1.15.5.C). The same as today. |
| 1v1, A takes the initiative first | A is out. B keeps acting until B passes, which ends the phase. The same as today. |
| Twin Suns, 3 players | Each player takes a counter. The third puts everyone out, so the phase ends (12.6.1.C). |
| Twin Suns, 4 players | Three players take the counters. The fourth keeps acting until they pass, which ends the phase (12.6.1.C). |
| 4 players with Premier decks (11.1.2) | A and B pass, then C attacks. That cancels both passes, so A and B get another turn. |

**Why.** The rules have one rule, not two: 1.15.6.D (two players) and 11.2.4 (more than two) both end the phase once
every player has passed consecutively. Two sets of logic would have to be maintained side by side, and (a) can't handle
the last row of the table, a game the rules describe. The cost is that it changes code that live 1v1 games use, so it is
done in two steps, with 1v1 moved first and proved unchanged (the second PR's step 1).

### MODEL-6: the state sent to clients

**The question.** Does the state sent to clients change? Seat order and teams are new facts a client could want. This
decision is new: the plan didn't ask it, but the first PR has to answer it.

**The options.**

- (a) No change in this project; the client and server projects decide what to send.
- (b) Add each player's seat and team to `getState` now.

**Recommended: (a). Left to the reviewers** as [open question
3](#3-does-the-state-sent-to-clients-carry-each-players-seat-and-team) (Chaqa, 2026-12-14).

**Why.** The question's section compares the two. Either way, `getState` needs more work before it can build the state
for 3 or 4 players. It is laid out for any number (players are keyed by id, in seat order), but it asks for a player's
single opponent when listing ongoing effects (VISIBILITY's, see open question 6) and, in request-undo mode, when showing
whether an undo needs approval (the undo project's).

### MODEL-7: the order of opponents and teammates

**The question.** In what order do `Player.opponents` and `Player.teammates`, the two lists each player has, name the
other players? Found in review.

**The options.**

- (a) Clockwise, starting with the player to their left.
- (b) Plain seat order, the same for every player.
- (c) Left undefined, for CHOICE to decide.

**Proposed: (a)** (Chaqa, 2026-12-14).

- At a table seated A, B, C, D, A's opponents are B, C, D and C's are D, A, B.
- This is the default order, not a rule every effect must follow: where an effect on several players can't resolve at
  once, its controller chooses the order (11.4.3), which is CHOICE's to build.
- `getTurnOrder(controller)` is the building block for R9's "in player order". CHOICE and TRIGGER use it rather than
  writing their own.

This decides only those two lists. The model offers several others, shown here together so that they aren't confused.
The examples have A, B, C and D seated clockwise, each a team of their own:

| What code asks for | What it gives | Example | Built in the first PR's |
|---|---|---|---|
| `player.opponents` | The players on other teams who are still in the game, clockwise from that player's left | For C: D, A, B | Step 3 |
| `player.teammates` | The rest of that player's team, in the same order | Nobody, until Always Two | Step 3 |
| `game.getAllPlayers()` (working name) | Everyone, in seat order, the same whoever asks | A, B, C, D | Step 2 |
| `game.getPlayersInGame()` (working name) | The same, without eliminated players | A, C, D if B is out | Step 2 |
| `game.getTurnOrder(player)` | The players still in the game, clockwise, starting with the given player | Starting with C: C, D, A, B | Step 4 |
| `player.playerToLeft` (working name) | The next player clockwise who is still in the game | For C: D | Step 5 |
| `player.playerToRight` (working name) | The previous player who is still in the game | For C: B | Step 5 |

**Why.** Anything that walks the list ("each opponent", "in player order") or shows it (CHOICE's buttons) then goes
clockwise from that player without sorting it again.

### MODEL-8: the win check with more players

**The question.** What does the win check do with more than two players, until the game-flow project replaces it? Found
in review.

**The options.**

- (a) A guard that fails loudly when a base is defeated in a game with more than two players.
- (b) Leave the code as it is, with a pending smoke spec for the game-flow project.

**Proposed: (a)** (Chaqa, 2026-12-14). It is built in the first PR's step 7.

- The win check runs after every change to the game, as the rules require (the game ends "immediately" when a base is
  defeated). So the guard acts only when a base is defeated; otherwise nothing changes.
- Cards that end the game are covered. Final Showdown's "you lose the game" already fails loudly with more players (it
  asks for the single opponent), and Confidence in Victory's "you win the game" names one winner, which works with any
  number.
- **It constrains the game-flow project,** which replaces the guard: with more players, losing should eliminate that
  player rather than end the game (11.3, 12.7).
- **It constrains the Always Two project,** whose win check works per team, since one base at 0 doesn't eliminate
  anyone.

**Why.** Today two bases defeated at once are recorded as a shared win, and three would be ignored. With 3 players that
would silently crown the losers. Neither case reads `.opponent`, so MODEL-3 can't catch it.

### MODEL-9: the first initiative player

**The question.** How is the first initiative player chosen with more players? Found in review.

**The options.**

- (a) By the rules: a random player picks any player (5.2.1.C, through 11.2.1).
- (b) The lobby host picks.

**Not decided in MODEL: a handover note for the game-flow project,** which builds setup, and for the server project,
which would build any lobby option (suggested by AMMayberry1, agreed by Chaqa, 2026-12-30). What MODEL passes on:

- **Suggested: (a), the rules** (Chaqa, 2026-12-14). A random player decides which player starts with the initiative,
  and may pick any player, themselves included. Today's setup prompt offers only "Yourself" or "Opponent", so it becomes
  a choice of player.
- A lobby-host choice may be offered later as a lobby option, recorded as a deliberate house rule rather than the
  default.
- Mulligans run clockwise from the initiative player (11.2.1).
- **Whose choice may a player wait to see?** In the mulligan and the regroup resource step, the player with the
  initiative chooses first. Since #3214, the other player can choose straight away, or wait and see what the first
  player chose (`InitiativePlayerFirstPrompt`, which `MulliganPrompt` and `ResourcePrompt` extend). With 4 players in
  the order A, B, C, D, and A holding the initiative, the game-flow project has to choose what D can wait for:
  - *Everyone before them in turn order:* D can wait to see what A, B and C chose. This looks closest to the rules,
    which have mulligans decided clockwise, one player after another (11.2.1).
  - *Only the initiative player:* D sees A's choice, but not B's or C's. Today's check, "anyone who isn't the initiative
    player", would do this if it were left as it is.
- **What counts as having seen a choice, for undo?** `hasShownChoiceToOpponent` asks whether the initiative player's
  confirmed choice has been shown to an opponent who is still choosing, and reads the single `.opponent`. With more
  players, someone has to say whether one opponent having seen it is enough, or all of them must have. That is for the
  undo project, and it follows from the answer above.

## Implementation

### First PR: seat order, teams, opponents, and allowing more players

Mostly in `core/Game.ts`, `core/Player.ts` and `core/GameInterfaces.ts`, plus the held-area call sites listed above.

1. **The setting for more players** (MODEL-2). `GameConfiguration.maxPlayers`, and the constructor's checks: at least 2
   players, at most `maxPlayers`, and no two with the same id. The `TODO TWIN SUNS` goes.
2. **Seat order.**
   - An array of players, in the order `details.players` gives them, typed `readonly Player[]` so that no code can
     sort or change it in place. The same goes for each player's `opponents` and `teammates` lists.
   - `getAllPlayers()` and `getPlayersInGame()` are added (working names, see MODEL-1), both in seat order.
     `getPlayers()` becomes a deprecated wrapper that calls `getAllPlayers()`. The code this PR writes or changes uses
     the new functions; the other callers move over later.
   - All three return a copy of the seat array, not the array itself. Today `getPlayers()` builds a new array on every
     call, so a caller that sorts the result (as `getPlayersInInitiativeOrder` does) changes nothing else. Once
     the seats are kept in one stored array, handing that array out would let such a caller reorder the seats for the
     rest of the game.
   - `playersById` stays, for lookups by id. It becomes `private readonly`: private because nothing outside `Game` uses
     it, so no other code can add or swap a player, and readonly because the table itself is never replaced.
   - Seats never change during a game, so nothing needs tracking for undo.
3. **Teams** (MODEL-4, MODEL-7).
   - The `PlayerTeam` class and `Player.team`; `Player.opponents` and `Player.teammates`, worked out from the seat order
     and the teams.
   - Both lists are in MODEL-7's order: clockwise, starting with the player to that player's left.
4. **Turn order.**
   - `Game.getTurnOrder(startingPlayer)`: every player still in the game, in seat order, starting with `startingPlayer`.
     It fails loudly if its argument is missing or isn't one of the game's players, rather than returning an empty or
     wrong order.
   - `getPlayersInInitiativeOrder()` becomes `getTurnOrder(initiativePlayer)`, which gives the same two-player order as
     today. With more players, mulligans and the regroup resource step then run clockwise from the player with the
     initiative, which is what the rules say: setup is "the same as setting up a two-player game" and mulligans go
     clockwise starting with that player (11.2.1), and in regroup each player resources a card "starting with the
     active player" (5.5.1.C). The game-flow project applies these to more players. The rules settle the order, but not
     whose choices a player may wait to see before making their own; that is in MODEL-9's handover notes.
   - **Asking before anyone has the initiative fails loudly** (suggested by AMMayberry1, agreed by Chaqa, 2026-12-30).
     Today's function quietly returns the players in seat order instead, which would only hide code that asks too early.
     No game changes: its three callers (mulligans, resources, regroup) all run after the initiative is chosen, which is
     the first step of setup.
5. **Seat neighbours** (R7). `Player.playerToRight` (the previous seat) and `Player.playerToLeft` (the next seat),
   working names taken from the cards' own wording. Two cards use "the player to their right"; CARDS moves them over.

   **One calculation for steps 3 to 5.** Opponents and teammates, turn order and seat neighbours all come from one
   private helper that lists the seats starting from a given player, keeping only the players in `getPlayersInGame()`.
   Opponents are that list minus the player and their teammates; the left neighbour is its second entry and the right
   neighbour its last. With one calculation, the three can't disagree about who sits where. The test helper's
   `allPlayersInInitiativeOrder()` calls `getTurnOrder` too, rather than sorting the players its own way (see the
   HARNESS note above).
6. **Retiring `.opponent`** (MODEL-3).
   - The field becomes the deprecated asserting getter, and `Player.initialiseAsync` stops setting it.
   - The 12 held-area reads and `Game.concede` call `getSingleOpponent()`, each with a one-line comment naming the
     project that will replace it, in a fixed form so the tracker can count them:

     ```ts
     // Held for game flow: the winner of a 1v1 game; replaced when the multiplayer win rules are built.
     ```

     The three project names are `game flow`, `undo` and `the Twin Suns format`.
   - `getOtherPlayer` becomes the deprecated identity-based wrapper.
7. **A guard on the win check** (MODEL-8), which fails loudly when a base is defeated in a game with more than two
   players.
8. **The tracker.** The burn-down table's numbers are measured by hand, with the `git grep` commands listed under it.
   This PR adds one for the held calls, and fills in the measurements at its commit:

   ```bash
   git grep -n '// Held for ' -- 'server/game/*.ts' 'server/game/*.js' | wc -l
   ```

   - It also adds one for the calls to the deprecated `getPlayers()` that are still to move (MODEL-1), with a target of
     0 by M3:

     ```bash
     git grep -nE '\.getPlayers\(\)' -- 'server/*.ts' | wc -l
     ```

   - The first command counts comment lines, so each held read carries its own comment, even where several sit in one
     function (the three in `Game.onGameTimerExpired`). The count is then 13 at this commit: the 12 reads plus
     `Game.concede`.
   - It counts only the held calls, whatever else comes to use `getSingleOpponent()` (VOCAB-4 may make it a general
     "exactly one player" helper).
   - Searching for `// Held for game flow`, `// Held for undo` or `// Held for the Twin Suns format` instead gives each
     project's share. Each project removes its comments as it replaces the calls.

**Specs.** The plan makes this PR the exception: it lands before HARNESS can set up games with more players, so the full
1v1 normal and undo suites, the lint and validation checks, and `npm run capture-states -- --check` show it changes
nothing (unless the reviewers choose to send seats and teams, open question 3, in which case the captures are
regenerated in this PR and agreed with the client). Whether it also needs specs of its own is open question 8, which
recommends making these required:

- **A lobby spec:** games created by a lobby never raise the player limit.
- **A model spec**, creating games with 3 and 4 players: seat order, `opponents` and `teammates`, turn
  order from each seat, neighbours, `.opponent` failing loudly, and the checks that refuse duplicate player ids and a
  wrong player count (three players without the setting, one player, five players, or a limit above 4).
  - It only creates each `Game` and reads its players. There is no board, no deck and no turn played.
  - It creates the games with `GameFlowWrapper`, as `Game.spec.ts` already does for its specs that need no board. The
    wrapper supplies everything else a `Game` needs to be created, so the spec repeats none of it.
  - For that, this PR changes `GameFlowWrapper`'s constructor to take a list of players instead of exactly two, and
    updates the places that call it (`IntegrationHelper.js`, `GameStateBuilder.js` and `Game.spec.ts`). HARNESS needs
    the same change for its own specs, so it is agreed with HARNESS. The wrapper's other two-player assumptions, such
    as `noMoreActions()`, only matter once a game is being played, and stay HARNESS's to change.
  - Since it doesn't use the integration harness, `scripts/validateSpecs.ts` needs an exemption for it, as
    `EventWindow.spec.ts` has.

Which spec backs which step, under that recommendation: step 1, the lobby spec and the model spec; steps 2 to 6, the
model spec; step 7, the win-check guard, a pending smoke-suite spec, since a base can only be defeated in a game that
has started; step 8 needs none.

### Second PR: enough of the action phase for those games to run

After HARNESS's first PR and V-39. In `core/Game.ts`, `core/gameSteps/ActionWindow.ts`,
`core/gameSteps/phases/ActionPhase.ts`, `core/gameSteps/prompts/SelectCardPrompt.ts`,
`core/gameSteps/prompts/DistributeAmongTargetsPrompt.ts` and `core/card/Card.ts`.

1. **Passing** (MODEL-5). One rule for every format, done in two steps, each its own commit.
   - **First, 1v1 moves onto the general rule.** Nothing should change for players, and the full 1v1 normal and undo
     suites prove it before anything is built on top.
     - Each player gets a tracked flag for "has passed since anyone last acted" (`passedSinceLastAction`, a working
       name). A pass sets it, and any action clears it for every player. It replaces `Game.prevActionPhasePlayerPassed`,
       which can remember only whether the one previous player passed.
     - "Out for the phase" is the flag each player already has, `passedActionPhase`, which taking a counter already sets
       (`ClaimCounterSystem`). A plain pass no longer sets it.
     - The phase ends when every player in `getPlayersInGame()` has one flag or the other (suggested by AMMayberry1,
       agreed by Chaqa, 2026-12-30). That list is everyone until players can be eliminated, so nothing changes today.
       Once they can be, the check skips them with no further change. A check over all players would wait forever for
       someone eliminated partway through the phase, who can take no more actions (11.3.1). Until the phase ends,
       `Game.rotateActivePlayer()` hands the turn to the next player in turn order who isn't out. If that is the same
       player, they simply keep acting, as the last player does today.
     - The four `.opponent` reads in `ActionWindow.pass` and `Game.rotateActivePlayer` go away altogether. The plan's M2
       target (no engine code reads `.opponent` apart from the getter) depends on that.
   - **Then games with 3 or 4 players run on the same rule.** Who may pass is asked of the format, through the check
     that already exists (`Game.hasUnclaimedClaimableCounter`). Under Premier rules, which these specs use, anyone may
     pass.
   - Always Two puts both teammates out when one takes the initiative; the Always Two project adds that.
2. **The action window** offers every opponent's discard pile, and clears every other player's highlights.
3. **Card-selection prompts** clear every other player's highlights.
4. **Menu prompts.** `Card.isHiddenForPlayer` treats every player who isn't the card's controller as it treats the
   opponent today. VISIBILITY-1 may refine this later.
5. **Coordinate with LKI phase 2**, which adds a flush at the end of the action phase in `ActionPhase`.

## Verification

**First PR:** the 1v1 suites, as above, which show that 1v1 hasn't changed. The model spec, if open question 8 makes
it required, is the only spec with more players.

**Second PR.** The full 1v1 normal and undo suites pass once 1v1 is on the general passing rule, before anything else
changes. Then new specs under Premier rules, each with 3 players, and with 4 where the count matters:

- turns go clockwise from the player with the initiative, skipping players who are out for the phase;
- taking the initiative puts a player out for the rest of the phase, while the others keep acting;
- the phase ends once every player has passed since the last action or is out, and not after just two passes in a row;
- a pass is cancelled when a later player acts, so the earlier players get another turn;
- the action window offers a third player's discard pile;
- a menu prompt involving a card works for a third player.

The last two can't pass until VOCAB's changes land, for the reasons in
[open question 6](#6-how-much-can-models-second-pr-prove-on-its-own). Until then they are written but stay pending under
VOCAB's name (and CHOICE's or VISIBILITY's, where a check needs theirs too). The other specs use "bare" boards, as that
question defines them.

The new 3- and 4-player specs also pass under `npm run test-undo`, which runs each spec, rewinds the game to its start
with the undo system, and runs it again. That checks that the state the new path relies on rewinds correctly: each
player's two passing flags across a phase with 3 or 4 players, and, if open question 9 chooses the circle of
links, the links themselves. The 1v1 specs never exercise either with more than two players.

These go in HARNESS's smoke suite, with any gap left pending under its owner's name. The cards whose own specs exercise
seat order and neighbours are tagged `seats` in the Twin Suns test research ([README](../test-research/README.md));
those specs are CARDS', but they are where real cards first rely on this model.

## Plan and tracker updates after the review

The reviews found plan and tracker text that MODEL's decisions contradict.

**Already corrected (plain facts):** 12 held-area reads rather than 11; MODEL-5 to MODEL-9 in the tracker's register;
the tracker's MODEL-1 row on the 21 card files; and the LKI status in the plan and the tracker (step 3.1 and the
codemod's tooling merged, D-38 decided).

**Still to apply.** The rest is applied together in the PR that records the open questions' answers, so the plan changes
only once. Each item says what changes, and where.

Following from MODEL-1 to MODEL-9, so these only wait for the review to agree to them:

- **Opponent order** (MODEL-7). Opponents and teammates are listed clockwise from the player's left, and
  `getTurnOrder(controller)` is R9's building block. *Plan: the CHOICE and TRIGGER sections, and the glossary.*
- **The game-flow handover** (MODEL-1, MODEL-8, MODEL-9). The uses of the full player list that mean "players still in
  the game", the win-check guard, how the first initiative player is chosen, whose choice a player may wait to see in
  the mulligan and resource prompts, and what that means for undo. *Plan: the held-projects section, and the sections of
  the game-flow and undo projects. Tracker: the MODEL-9 row, which becomes a handover note rather than a decision.*
- **Splitting `getPlayers()`** (MODEL-1). One function for everyone and one for the players still in the game, under the
  names finally chosen, with `getPlayers()` deprecated until its callers have moved. *Plan: MODEL-1, the MODEL section
  and the glossary. Tracker: the MODEL-1 row and the burn-down.*
- **The card files that call `getPlayers()`** (MODEL-1). Of the 21, the about 13 that mean "each player" (Guerilla
  Insurgency in both groups), VOCAB's "each player" helper, and the note to keep "all players" and "all units of all
  players" apart. *Plan: the VOCAB section and VOCAB-1.*
- **The switch for more players** (MODEL-2). The plan leaves the choice open; it is the setting on the game,
  `maxPlayers`. "This project does no format work" stands. *Plan: MODEL-2 in the MODEL section. Tracker: the MODEL-2
  row, which describes the `twinSuns` format.*
- **The MODEL section's lists.** The decision list gains MODEL-5 to MODEL-9; the header's code list gains
  `GameInterfaces.ts`, the two prompts and `Card.ts`. *Plan: the MODEL section.*
- **The Twin Suns format project** (MODEL-2). What MODEL hands over: where a format's game rules live, the deck-code
  findings, and checking the player count against the format. *Plan: the Twin Suns format project's section.*
- **"Fail loudly"** (MODEL-1). Every `.opponent` read fails loudly while more than one opponent is still in the game,
  rather than "in a game with 3 or more players": once a 3-player game is down to two, for the rest of that phase, each
  player has one opponent. *Plan: the working agreements and M1. Tracker: M1.*
- **The team class** (MODEL-4). "Each player has a team id" becomes "each player belongs to a `PlayerTeam`". *Plan:
  MODEL-4 in the MODEL section. Tracker: the MODEL-4 row.*
- **Passing** (MODEL-5). The plan's general rule stays. Added to it: 1v1 moves onto the rule first, the new per-player
  flag that replaces `prevActionPhasePlayerPassed`, and the two questions a format answers (who may pass, and who taking
  a counter puts out). *Plan: the MODEL section ("Passing"). Tracker: the MODEL-5 row, which describes two paths.*

Waiting on open questions:

- **The `eliminated` flag** (questions 2 and 9). "There is no `eliminated` flag" becomes the flag MODEL-1 chose, and
  who adds it. *Plan: the MODEL section ("Retiring `.opponent`" and the bullets after it).*
- **Rules notes and the glossary** (MODEL-1 and MODEL-5; question 9). R7's wording, and the glossary's turn
  order and neighbours: neighbours by seat, and players who took a counter are "out", not "passed". *Plan: the rules
  notes and the glossary; under question 9's option 2, also the working agreement "Derive relationships, track what
  changes".*
- **HARNESS** (question 6). Its specs with more players run under Premier rules, and the harness sets `maxPlayers`; its
  first PR's 3-player specs stop at setup. *Plan: the HARNESS section.*
- **File ownership** (question 8). Appendix A's MODEL row gains `core/GameInterfaces.ts`, and `GameFlowWrapper.js`'s
  constructor. *Plan: Appendix A and the hot-files table.*
- **Dependencies** (question 6). MODEL's second PR and VOCAB each need the other for some specs. *Plan: the dependency
  table.*
- **First-PR specs** (question 8). Whether the first PR's model and lobby specs are required. *Plan: "How a workstream
  runs", stage c (the exception for MODEL's first PR), and the MODEL section.*
- **Where multiplayer specs run** (question 10). The specs' own folder and the shortcut command. *Plan: the HARNESS
  section; `CLAUDE.md`'s command list, if a command is added.*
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
- **2026-12-30, AMMayberry1's review.** The first review on #3277, which checked the counts, code references and rule
  citations and found them right. What changed direction: one passing rule for every format instead of two paths
  (MODEL-5); a `maxPlayers` setting instead of the `twinSuns` format, whose deck rules, counter check and Blast go back
  to the Twin Suns format project (MODEL-2); a `PlayerTeam` class instead of a team id (MODEL-4); `getPlayers()` split
  in two (MODEL-1); and MODEL-9 handed to the game-flow project. The decisions are now labelled as proposals until the
  review agrees to them. Not changed: the plan, and the content of the tracker's rows, which wait for the rest of the
  review (see "Plan and tracker updates after the review").
