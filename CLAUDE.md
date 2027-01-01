# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this repo is

Forceteki is the **server-side** implementation of the Star Wars Unlimited rules engine plus the node server (lobbies, matchmaking, decks, accounts) that hosts games. The web client lives in a separate repo (forceteki-client). The architecture is inherited from Ringteki/Throneteki (L5R), so some terminology and patterns come from there.

Node 22.x. TypeScript, CommonJS, compiled with `tsc` into `build/` and run from there — nothing runs from source.

## Commands

```bash
npm install
npm run generate-cards     # card-data/ -> test/json/ (gitignored); every build runs it when test/json/ is stale
npm run check-card-data    # checks card-data/ without writing anything (CI gate)
npm run fetch-cards        # downloads FFG's card data into card-data/official/ (the only thing that contacts FFG), replacing mocks FFG has published
npm run check-mock-changes -- --base origin/main   # the note a PR removing mocks needs in its description (CI checks it)
npm run build              # tsc -> build/server
npm run dev                # builds (server + tests) and starts the game node on port 9500
npm run lint               # eslint --quiet   (lint-fix / lint-verbose also available)
npm run validate-cards     # structural checks on card impls + their test files (CI gate)
npm run validate-specs     # every spec sits in the jasmine group (game / non-game) its harness belongs to (CI gate)
npm test                   # full build + whole jasmine suite
npm run test-fast          # skips the full rebuild path; still recompiles server+test via test/tsconfig.json
npm run test-nongame       # fast build + only the connection-layer / services / utils specs, serial (seconds)
npm run test-parallel      # 4 workers; on failure it may only name the suite — re-run with `npm test` for details
npm run test-undo          # runs every test twice with a snapshot rollback in between (see Undo below)
```

**The card data is generated from files in the repository.** Every build (`npm test`, `test-fast`, `build`, `dev`) regenerates `test/json/` from `card-data/` when its inputs (`card-data/`, `scripts/cardData/`, the set list) have changed since it was written, uncommitted changes included, so editing a mock, switching branches or pulling needs nothing more, and nothing is downloaded. Running jasmine alone against an old build can still stop with `Card data hash mismatch`: build again.

### Running a single test

Jasmine's positional file argument is resolved **relative to cwd against the compiled output**, so it must be a `build/test/...` path ending in `.spec.js`, not the `test/...` source path:

```bash
npm run test-fast build/test/server/cards/01_SOR/bases/Tarkintown.spec.js
```

(The README's `npm test test/server/.../X.spec.js` form is stale — all specs are `.ts` now and that glob matches nothing, silently reporting "No specs found".)

To filter by describe/it name instead, re-run jasmine alone against the existing build: `npm run jasmine -- --filter="Tarkintown"`. (A `--filter=` passed to `npm test`/`npm run test-fast` is swallowed by npm as a config flag and silently runs the whole suite; only positional paths get forwarded.)

If you hit `Importing card class with repeated id!`, delete `build/` and rebuild — stale card output.

### CI gates (`.github/workflows/pullrequest.yml`)

`npx eslint --quiet`, `npx tsc -p scripts/cardData`, `npx tsc -p card-data`, `npm run validate-cards`, `npm run validate-specs`, `npm run check-card-data`, `npm run test-parallel`, `npm run test-parallel-undo`, `npm run capture-states -- --check`. A workflow of its own (`.github/workflows/mock-changes.yml`) runs `npm run check-mock-changes` against the description of a PR that removes mocks, also when the description is edited.

## Architecture

### Layers

- `server/gamenode/` — express + socket.io entrypoint. `GameServer.ts` owns the HTTP API (`/api/*`), auth middleware, and the socket layer; `Lobby.ts` owns one lobby/game and routes player input into the engine. `QueueHandler`/`MatchmakingRules` handle matchmaking.
- `server/game/core/` — the rules engine. `Game.ts` is the root object; `GamePipeline.ts` runs a stack of nested windows/steps (`gameSteps/`, `AbilityResolver`, `ActionWindow`, phase steps, prompts). When user input is needed the pipeline unwinds to the caller and resumes on the next click.
- `server/game/cards/` — ~2000 card implementations, one class per card, grouped by set (`01_SOR`, `02_SHD`, …) then card type.
- `server/services/`, `server/utils/` — DynamoDB, deck fetching/validation, stats, cosmetics, profanity filter, moderation.

### Action & trigger flow

Action phase: `ActionWindow` alternates players → a player selects an ability → an `AbilityResolver` is queued in `GamePipeline` → costs checked → targets chosen → costs paid → `GameSystem.resolve()` executes → `GameEvent`s fire. Events are collected into an `EventWindow`; after every event in a window resolves, a `TriggeredAbilityWindow` checks each registered `when` condition and queues the matching triggered abilities. Abilities triggered while resolving another trigger are nested and resolve before earlier-queued ones.

### Card implementations

`server/game/cards/Index.ts` recursively `require`s every built card file and registers it by implementation id. Consequences:

- Every card file must `export default class <Name>` where `<Name>` matches the filename (PascalCase), and must override `getImplementationId()` returning the `id`/`internalName` from `test/json/_cardMap.json` (generated from `card-data/`).
- Directories named `common/` are skipped by the loader and hold abstract/shared base classes.
- Base class per type: `NonLeaderUnitCard`, `EventCard`, `UpgradeCard`, `BaseCard`, `LeaderUnitCard` (leaders must extend `LeaderUnitCard`, never `LeaderCard`).

Abilities are declared in `setupCardAbilities(registrar, AbilityHelper)` — both are **injected parameters**, not `this.*` methods or a module import:

```ts
public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
    registrar.addActionAbility({ title: '…', cost: AbilityHelper.costs.exhaustSelf(), targetResolver: { … } });
}
```

Leaders instead implement `setupLeaderSideAbilities` and `setupLeaderUnitSideAbilities` (both required). If both sides share an ability, build the props from a **method call**, never a shared field — the props object is mutated during setup. Cards needing "X this phase" queries declare watchers in `setupStateWatchers(registrar, AbilityHelper)` (see `server/game/stateWatchers/`). Keywords are parsed from card data automatically; only implement them when conditionally granted.

**Multi-part abilities** put each later part in a `then` or an `ifYouDo`. A `then` goes ahead even if the earlier part did nothing; an `ifYouDo` goes ahead only if the earlier part's last event resolved (or was replaced by one that did). Whenever you write one, work out what each later part does if the earlier part didn't fully resolve: it had no legal target, the player chose nothing, its effect was prevented, or only some of it happened.

- Use `ifYouDo` when the card says "if you do", and also when the later part can't work correctly unless the earlier one resolved, even if the card doesn't say so. For example, Intimidator, Citadel Overwatch creates Credit tokens "for each resource returned this way".
- Use `then` when the later part should happen regardless, and guard everything it reads from the earlier part (as `TakeCover` does, which still gives its Shield to a unit healed for 0). If the earlier part had nothing to act on, `context.target` is undefined and `context.events` is empty. The engine also evaluates a `then` and its `thenCondition` before the ability resolves, to see whether it would do anything, so an unguarded read throws as soon as the card is played or clicked.
- `ifYouDo` doesn't cover every case. It checks only the last event, so an earlier one may not have resolved; a "distribute" effect (`distributeHealingAmong`, …) has an event of its own that resolves even if no unit is chosen; and on a triggered ability it makes a target legal only if the first part would fully affect it.
- Add a test in which the earlier part does nothing.

**Reading a card** goes through the card state getter, the setup methods' third parameter (`cardStates: ICardStateGetter`; a helper that reads a card takes it as a parameter too). A characteristic comes from `cardStates.getLastKnownProperties(card).title`; where a card is (`zoneName`, `isInPlay()`, …) and every read of a selector's candidate (`cardCondition`'s card, …) from `cardStates.getCurrentProperties(card)`. The card itself stays a `Card`: compare it and hand it to systems as before. The LKI codemod is rewriting existing cards to this two sets at a time, and the lint rule `forceteki/lki-read-candidates-now` enforces the candidate reads in the swept sets. Comments marked `LKI migration, temporary:` flag what it leaves for now. Each case, before and after, is in `long-term-project-docs/lki-migration-guide.md`.

The building blocks reachable from `AbilityHelper`:

- `immediateEffects.*` → `GameSystem` subclasses in `server/game/gameSystems/` (registry: `GameSystemLibrary.ts`). Each has `canAffect()` (called repeatedly; must return true *every* time for the target to be legal) and `eventHandler()` (mutates state). This is the first place to debug an ability that triggers but does nothing.
- `ongoingEffects.*` → `server/game/ongoingEffects/OngoingEffectLibrary.ts`, used by constant abilities; application/removal as cards enter and leave play is automatic.
- `costs.*` → `server/game/costs/CostLibrary.ts`.

### State tracking, snapshots, and undo

Every engine object extends `GameObjectBase` and must carry `@registerState()` / `@registerStateBase()` — the constructor throws otherwise. Card implementation classes are the exception: the loader wraps them via `buildAutoInitializingCardClass`, and adding the decorator to one throws. Helper game objects declared next to a card (a custom ability or play action class) still need it. Mutable state lives behind accessor decorators from `core/GameObjectUtils.ts` (`@statePrimitive`, `@stateRef`, `@stateRefArray`, `@stateRefMap`, `@stateRefSet`, `@stateRefRecord`, `@stateValue`) so the snapshot system in `core/snapshot/` can copy and roll back the whole game. Plain fields are invisible to undo. `@stateRefArray(false)` accessors must be typed `IStateArray<T>` (enforced by a custom lint rule).

`npm run test-undo` exercises this: each test runs, rolls back to its starting snapshot, and runs again. Files under `test/scenarios/undo/` are skipped in that mode since they already cover it.

### Card data pipeline

The card data is committed in `card-data/`, and `npm run generate-cards` (`scripts/cardData/generateCards.ts`) turns it into the engine's `test/json/` (gitignored): one file per card, `_cardMap.json` and friends. Every build runs it when `test/json/` is stale, that is when the hash of its inputs is not the one it was generated with (`scripts/generateCardsIfStale.js`). A `git status` of the inputs saves most builds from hashing them: their hash is recorded for the commit checked out, and stands while they have no uncommitted changes.

- `card-data/official/`: FFG's card data, one file per FFG card record (`<SET>/<NNN>-<name>.ts`), and `sets.ts`. Only `npm run fetch-cards` writes it, and it is the only thing that contacts FFG. Each file carries a checksum, and generation fails for a file edited by hand (`.claude/settings.json` denies edits there too); correct a card in `card-data/patches/` instead. `fetch-cards` reports what changes in the generated card data apart from what changes only in FFG's records (a patch or the mapping covers it), and each patch the official data no longer needs. It writes nothing when FFG's response has no printing in a set the committed records have printings in, or when two records would go to one file. It leaves out a record FFG lists without a cardUID yet (a card it is still entering), and lists it. A committed record FFG no longer lists is kept and reported, unless FFG now lists all its printings under another record; `--retire <id>` drops one for good. `sets.ts` lists the sets the committed records have printings in: a set comes in with its first committed record, and retiring every record of a set FFG has dropped takes it out.
- `card-data/mocks/`: cards FFG hasn't published yet, one hand-written file per card (`mocks/<SET>/<NNN>-<name>.ts`, `defineMock`; copy an existing one), and `reprints.ts` for upcoming printings of published cards. A mock's id is its internal name followed by `-id`. A unit with Piloting gives its Piloting box as `pilotText`, which the engine reads Piloting's cost from. A card is either mocked or official: generation fails when a mock has an official card's name or one of its printings. When FFG publishes a mocked card (a record has the mock's name, or else its printing), `fetch-cards` replaces the mock. It shows each difference that affects play (name, type, arena, uniqueness, cost, power, HP, upgrade stats, aspects, traits, keyword values, a deployed side that is another character), and for each you accept FFG's value or keep the mock's as a patch, with a reason; upgrade stats, a leader's other side and a doubled aspect, which FFG never has, are offered together, and a value the card's type needs that FFG lacks can only be kept. It needs a terminal for this, and writes nothing until every difference is resolved. Then it writes the official file and the patches, deletes the mock, gives the card's implementation the official id (and the new internal name to it and its specs, listing the renames left to do), and prints the note for the PR description: each difference accepted. CI's Mock Changes workflow fails a PR whose description does not list exactly those for the mocks it removes, however they were removed; `npm run check-mock-changes -- --base origin/main` prints the note.
- `card-data/patches/`: corrections to FFG's data (upgrade stats, doubled aspects, tokens, special leaders, misspelled names, wrong fields).

`card-data/`, `scripts/cardData/` and the set list (`SwuSetId` in `server/utils/deck/SwuSetData.ts`, whose order decides which printing is a card's newest) hash into `card-data-hash.txt`, which the builds compare to decide whether to regenerate and the server checks at startup. `npm run check-card-data` (CI) checks `card-data/` without writing anything, and `npx tsc -p card-data` type-checks it. `npm run fetch-cards -- --from <file>` reads a saved response instead of downloading: each download is saved to `.cache/fetch-cards/response.json`. Aspects, traits and keywords are in alphabetical order, both in the official files (whose check fails otherwise) and in the generated data, so a change of order at FFG changes nothing.

## Testing

Specs live at `test/server/cards/<set>/<type>/<CardName>.spec.ts`, mirroring the impl path. `npm run validate-cards` enforces that mirror: every card impl needs a matching `.spec.ts` unless it is under `tokens/`, extends a class from a `common/` module, or carries a `// @no-test-required: <reason>` marker (a reason is mandatory, and a stale marker alongside an existing test is also a violation).

Tests use the custom integration harness (`test/helpers/`), not bare jasmine:

```ts
describe('Tarkintown', function() {
    integration(function(contextRef) {
        it('should deal 3 damage…', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: { base: 'tarkintown' },
                player2: { groundArena: [{ card: 'frontier-atrt', damage: 1 }, 'wampa'] },
            });
            const { context } = contextRef;

            context.player1.clickCard(context.tarkintown);
            expect(context.player1).toBeAbleToSelectExactly([context.frontierAtrt]);
        });
    });
});
```

- Cards are named by **internal name** (`'luke-skywalker#faithful-friend'`) in setup and reached as camelCase props on `context` (`context.lukeSkywalker`, `context.lukeSkywalkerFaithfulFriend`). `p1Base`/`p2Base`/`p1Leader`/`p2Leader` are always generated. Duplicate identical names generate no prop — use `player.findCardByName()` / `findCardsByName()`.
- Only one `setupTestAsync` per test case (harness throws if a `beforeEach` and the body both call it).
- Custom matchers in `test/helpers/CustomMatchers.js`: `toBeAbleToSelectExactly`, `toHaveExactPromptButtons`, `toBeInZone`, `toHaveExactUpgradeNames`, `toHaveAvailableActionWhenClickedBy`, `toBeActivePlayer`, `toHavePassAbilityButton`, etc. Prefer these over raw property assertions — several also validate game-state consistency.
- Engine-level scenarios (costs, timing windows, search, undo, …) live under `test/scenarios/`.

### Writing a server spec (the HTTP / socket connection layer)

Specs for `server/gamenode/`, `server/services/`, `server/utils/` and `server/scripts/` are the **non-game** group (`jasmine-nongame.json`); everything else is the **game** group (`jasmine-game.json`). `npm run validate-specs` fails CI if a spec's harness does not match its group, so an `integration()` spec cannot sit in a non-game directory or the reverse. `npm run test-nongame` runs the non-game group in seconds. The plan, the backlog and the list of known findings are in `long-term-project-docs/game-node-test-suite/game-node-test-suite.md`; the record of finished work is `game-node-test-suite-history.md` beside it.

Pick the harness by what the spec drives: `integration()` for the rules engine; `serverIntegration()` (`test/helpers/server/`) for the connection layer — it builds a real `GameServer` in-process on a virtual clock, and `harness.createClient()` makes the same HTTP calls and socket handshake `forceteki-client` does; plain jasmine with spies only for a pure unit (as `UserFactory.spec.ts` does).

Server specs live in `test/server/gamenode/<area>/`, grouped by what they are about rather than by the production file they cover; put a new spec in its area, never directly under `gamenode/`:

- `auth/authentication/` — who the caller is: tokens and cookies, sign-in and account creation, anonymous identity, service secrets.
- `auth/authorization/` — what a known caller may do: the route manifest, roles, anonymous-versus-logged-in limits, chat permissions.
- `lobby/` — creating and joining lobbies, where a socket is routed, spectators, the lobby lifecycle, in-game connections, reports, test game setups.
- `protocol/` — what a client may send and what it is told back: the socket events, the commands each channel accepts (`server/gamenode/SocketCommands.ts`), what becomes of a command or argument the server refuses, and which match configurations it accepts.
- `matchmaking/` — queues, matchmaking and the quick-lobby countdown.
- `undo/` — undo through the server: the policy each lobby runs, what each player is shown of the undo they can make, the request and its answer, the limits, and undo past the end of a game (the engine's rules for which rollbacks need approval are `test/scenarios/undo`'s).
- `timers/` — the action timer during a game: which games are timed, turn and main time, warnings, running out, pauses, the end of a game, reconnects and spectators.
- `bestOfThree/` — a best-of-three set from its first game to its end: the score and game number each player is sent, moving on between games, sideboarding and its timers, who chooses the initiative in each game, and how a set ends (two wins, a concession, leaving, time running out). Undo past the end of a set's game is `undo/`'s.
- `rematch/` — what follows a finished game: a rematch request in each mode and its acceptance, the conversion of a best-of-one game into a set, a new set after one, and who chooses the initiative after a rematch.
- `moderation/` — the mod tools end to end: player reports from filing to closing, mod actions issued from a ticket, the report retention cleanup.
- `featureFlags/` — who an admin turns each feature flag on for, and what each flag gates.
- `account/` — a logged-in user's own data routes (preferences now; decks, settings and cosmetics as they get specs).
- `harness/` — specs of the test tooling itself (the harness, the fake DB, the socket.io drift guard, the scheduler), not of the server.

Use the seams the harness provides rather than reaching into the server:

- **Time:** `harness.clock.advanceAsync(ms)`; to pin a deadline to the millisecond, `harness.clock.advanceToDeadlineAsync(ms, { justBefore, atDeadline })`. Never sleep in real time. Account time (the profile cache, moderation expiry, the username-change cooldown) is on the same virtual clock. JWT expiry is the exception: `jsonwebtoken` reads the *wall* clock, so to test an expired token mint one that is already expired (`AuthTokens.badSessionTokens`).
- **DynamoDB:** every harness has one by default: an empty `FakeDynamoDbService`, or pass a seeding function as `serverIntegration(defs, { database: (db) => ... })`, which runs before the server starts (roles, settings and mod actions are read at startup and then hourly). Seed and read through `harness.db`; the real role, settings, cosmetics and mod-action services run over it. Extend the fake rather than writing an inline one. `{ database: false }` is the local-dev configuration (no role can be granted, no client can be logged in, and dev accounts live in a per-worker in-memory store); use it only when that is the subject. A production-like server is `env: { ENVIRONMENT: 'production' }`.
- **Logged-in users:** a signed-in client presents only its session token, and the server finds the account from it, as the FE does. `harness.createClient({ authenticated: true, profile })` seeds a new account (with `profile` for fields such as `preferences` or `moderation`); `harness.createAccountClient(account)` signs in to one you seeded with `harness.db.seedAccount()`. The server caches a profile once any request or socket has resolved it, so seed what it owns (mutes, preferences, usernames) before the client's first signed-in request; a later write straight into `harness.db` is not seen until the cached copy expires, whereas a change made through a route is.
- **Assert on the wire:** check what a client receives. Read the server's own state (`harness.server.testLobbies`, `lobbyCount`, `getUserLobbyId`, `harness.clock.pendingTaskCount`) only for what no client can see, such as a lobby or timer the server should have let go, and say why in the spec. Whether the server has forgotten a user is `TestClient.hasNoPlaceAsync()` (it reconnects the client, so use it last).
- **Setups and commands:** `harness.openLobbyAsync`, `createLobbyWithGuestAsync`, `startLiveGameAsync` and `startQuickGameAsync` build lobbies and games (`startLobbyGameAsync(lobby)` starts the game of a lobby a spec has set up first, and `matchQuickLobbyAsync` matches two clients in a quick lobby whose countdown has not yet started its game), and throw if a step is refused. `TestClient` has one method per command the real client sends (`sendChatMessageAsync`, `setReadyStatusAsync`, `concedeAsync`, …), and `lobbyChat`, `gameChat` (`lobbyChatLines` and `gameChatLines` for their text), `lobbyChatFrom` and `gameChatFrom` read the chat. In a game, `harness.playThroughSetupAsync` plays both players to the first action (a third argument gives the initiative to that player; `initiativeChooserOf` finds who chooses it); a client's `prompt`, `hand`, `playFromHandAsync(name)`, `clickButtonAsync(text)` and `timerOf(player)` read and answer prompts as a player would (a game has action timers only with `serverIntegration(defs, { config: { actionTimersEnabled: true } })`, in a public or quick lobby). For a situation a game from its setup would take many moves to reach, `harness.startScriptedGameAsync(setup, { undoMode, actionTimers, gamesToWinMode, earlierSetGames })` starts one on a board in the `setupTestAsync` schema, as `start-test-game` does (free undo, no timers and best of one unless asked; best of three makes it a set's first game, or with `earlierSetGames`, how the set's earlier games ended, a later one), and returns its `player1` and `player2`; `cardNamed(name, owner)` finds a card in hand or in play to click, and `unitsInPlayOf(owner)` names a player's units. A client's `setHistory` reads a best-of-three set's score, game number and result from its lobby state, and `BestOfThreeSteps` (`test/helpers/server/`) starts a set, moves its players on to its next game and starts it, and draws a timed set's game. `GameEndSteps`, beside it, plays a scripted game to a win on base damage, the one end of a game that can be undone. Use the raw `sendLobbyMessageAsync` / `sendGameMessageAsync` only for a payload no real client sends. A client's `rejections` lists the commands the server refused it (the `commandRejected` event); `watchServerLog()` (`ServerLog.ts`) shows the level the server logged something at, when that is the subject.
- **Stats sites:** `harness.statsHttpClient` (`FakeHttpClient`). **Env:** `{ env: { ... } }`, restored on shutdown. **Raw requests:** `harness.requestAsync(method, path, { cookie, headers, body })`.
- **Routes:** every HTTP route has a row in `test/server/gamenode/auth/authorization/RouteAuthManifest.ts`; adding a route fails `RouteAuthManifest.spec.ts` until you say who may call it.

Do not cast to `any` to reach into `GameServer` or `Lobby` (ESLint errors on `as any` in `test/server/gamenode` and `test/helpers/server`, but it does not catch bracket access or `as unknown as`, which are the same smell, so keep them out in review) — add a seam to the server or the harness instead, and if a reach cannot be avoided yet, disable the rule on that line and say what removes the need. When a spec exposes behaviour that looks wrong, do not write a spec that asserts it (that makes the bug a requirement) and do not fix it inside a test change. If it could be exploited, do not describe it anywhere in the repository (specs, comments, the plan document): report it to the maintainers privately. A security fix is made in its own commit, worded neutrally, unless the maintainers choose to roll several into one; they decide by its severity whether it ships in a PR of its own or inside a larger test-suite PR. Nothing public says that a PR carries one: its title, description, comments and commit messages describe the change as the ordinary behaviour it is. Otherwise leave a `TODO` where the spec belongs saying what to add, and record it in the plan document's open findings; the fix comes in that topic area's step d (see the plan's roadmap), as its own commit together with the spec.

### Captured states (what the server sends)

`test/stateCaptures/` holds the engine's committed record of the game states it sends, each exactly what `game.getState(id)` returns at that moment (for a spectator, after `SpectatorView` replaces the players' names and account ids with seats, as the Lobby does), made the same on every run: generated uuids become `uuid-1`, `uuid-2`, …, each card's id is named after the card, `Card-battlefield-marine-1` with copies numbered in order (the engine's `Card_N` counts every object the game registers, so it shifts whenever setup creates one more), other game object ids become `Player-1`, `Zone-2`, …, each card's `setId` is its first printing rather than its newest (so a reprint changes nothing), and chat is left out. Clients fetch these files at a given commit to test against, rather than keeping their own copy, so treat them as the server's contract. (They are called captures to keep them apart from the engine's undo snapshots in `core/snapshot/`.) They are written by **capture specs** (`*.capture.ts`, beside the files they write), which set up a board with the `integration()` harness like a card spec. There are two kinds, kept separate:

- **Render** (`render/<name>.<participant>.json`): one board, for checking a client draws it correctly. `captureState(context.game, '<name>', ['player1', 'spectator'])` saves it for the participants named. Make boards mirrored, both players with the same cards, so one view shows every card both as the player's and as the opponent's, and put many card states on one board rather than adding boards.
- **Controls** (`controls/<name>.json`): a short chain of states for one participant, for checking a client sends the right message when clicked. `captureChain(context.game, '<name>')` returns `step(participant)`, called at each state the participant receives, and `save()`. Every message the participant sends between steps is recorded as that step's `send`, exactly as the client emits it on the `game` socket event (every command `Lobby` accepts except chat, with arguments a client leaves off dropped), so the next step is the server's reply to it. A chain needs at least two steps, and nothing may be sent after the last. Keep the board to the cards the prompts need (`resources: 0` unless they cost something).

Rules:

- `npm run capture-states -- --check` (CI) fails when the engine no longer produces exactly the committed files, or when a committed file has no capture producing it, and lists the JSON paths that changed in each file. `--update` rewrites them.
- A change to what `getState` returns, or to the messages a prompt accepts, must commit the regenerated captures in the same PR. Never edit them by hand; re-run `--update`, including to resolve a merge conflict in them.
- A board situation no capture covers gets added in the PR that introduces it: a new card state goes on an existing render board, a new kind of prompt gets a control chain.
- Capture specs are not run by `npm test` and are not part of either jasmine group; `jasmine-capture.json` runs them.

## Manual testing against the client

`npm run dev` creates a default `.env` if missing and starts the node on 9500. With `ENVIRONMENT=development` the server loads the test harness and its development-only routes:

- **Test games.** A dev user (Order66 or ThisIsTheWay, signed in through the client's dev sign-in) boots a scripted board from the client's Test tab, which calls `POST /api/start-test-game` with a file from `test/gameSetups/`, in the same setup schema as `setupTestAsync`. Those files are gitignored apart from `testGameTemplate.json`. The route needs that dev user's session, so a bare `curl` is refused.
- **Test decks.** `GET /api/test-deck?format=<format>&cardPool=<pool>` returns a legal decklist built from the local card data by `server/utils/deck/TestDecklistBuilder.ts` (which the specs' `DecklistFixtures` also use). The client's development-only **Queue With Test Deck**, **Create Game With Test Deck** and **Load Test Deck** buttons play with it straight away.

## Conventions and gotchas

- **`docs/` is deprecated and partially stale** — it still shows the old `this.addActionAbility(...)` / `AbilityHelper` import style and the old `this.setupTest` test harness. The current source is the truth; the maintained prose is the [wiki](https://github.com/SWU-Karabast/forceteki/wiki). `docs/debugging-guide.md` is still useful for pipeline/breakpoint technique.
- Custom lint rules in `eslint-rules/` apply to `server/game/**`:
  - `no-raw-token-text` — never put aspect/trait/keyword names or resource costs in raw strings in ability text; use `TextHelper` constants/helpers so the client can render icons.
  - `state-ref-array-requires-istatearray` — see State tracking above.
  - `no-event-generated-tokens` — read `resolvedEvents[...]?.generatedTokens`, not `events[...].generatedTokens`, so replaced token-creation events resolve correctly.
- Style is enforced, not advisory: 4-space indent, single quotes, `curly: all`, `eqeqeq`, explicit member accessibility on every TS member, `import type` for type-only imports, `override` required.
- **Don't duplicate logic.** As far as is reasonable, avoid repeating the same logic across files or classes; it becomes a maintenance problem when one copy is changed and the others are not. Before writing something new, look for an existing helper, base class or `GameSystem` that already does it, and when you would otherwise copy logic, pull it into a shared place (a helper, a base class, a `common/` module) instead.
- **Prefer enums for bounded string values.** When a parameter, property or option takes one of a fixed set of string values, define an `enum` for it where that makes sense (engine-wide ones live in `server/game/core/Constants.ts`). A string union type is acceptable but less preferred; avoid a bare `string`.
- `legacy_jigoku/` (ported L5R reference code) is referenced by `docs/`, tsconfig and eslint ignores but no longer exists in the repo — ignore those pointers.

## Claude tooling (`.claude/`)

This repo carries a depth layer for card-development work with Claude Code. It is committed (so it reaches everyone on a plain `git pull`, no install) and versions with the engine it describes:

- `.claude/reference/swu-rules/` — the SWU Comprehensive Rules v9.0, the official Doubles overview, and official clarifications, indexed in `INDEX.md`. Grep it by topic/card name; never read a file in full. Backing store for the `swu-rules-expert` agent.
- `.claude/reference/forceteki-dev-guide.md` — deep card/test authoring templates and the AbilityHelper/registrar surface (the fuller companion to this file).
- `.claude/reference/test-conventions/` — baseline spec-file conventions (read-only seed for `test-auditor`).
- `.claude/agents/` — `card-implementer`, `card-test-writer`, `card-librarian`, `swu-rules-expert`, `test-auditor`.
- `.claude/skills/implement-card/` — end-to-end "implement a new card" workflow that orchestrates the agents above.
- `.claude/agent-memory/` — per-agent local learnings; **gitignored** (never committed), so it never shows up in feature diffs.
