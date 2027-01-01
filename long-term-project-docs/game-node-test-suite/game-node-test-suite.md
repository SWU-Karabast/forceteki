# Game Node Test Suite

Status: **in progress.** Phases 0–2.5 and the account-auth guards are merged to `main` and CI-gated (PRs #2934, #2961,
#2950, #3021, #3117, #3129, #3152 and #3169). The remaining work is split by topic area (core server logic, game timers, stats and so on),
each taken through the same five steps, from planning to an independent review. The core area, which gates the lobby /
queue / connection refactor, is finished: the four checklist rows it held for security fixes were covered on 2026-12-09,
so a coverage run is all that stands before the refactor can start. Game timers, protocol surface, and best-of-three and
rematch are done, and undo in live games apart from its held rows.

This document is the plan: the current state, the decisions in force, the roadmap, and the reference material for working
on the suite. The working record (what each phase built, what the reviews found, how each merge by other contributors was
evaluated, the account-auth PR's stage-by-stage record, and the resolved findings) is in
[game-node-test-suite-history.md](game-node-test-suite-history.md). Read the [Handoff](#handoff-2026-11-05) first, then
the [Roadmap](#roadmap).

## Handoff (2026-11-05)

**Map of this document.** *Handoff* (state, merges, decisions, roadmap, working agreements, running the suite, what the
harness depends on, hazards) · *Why this exists* · *Design goals* · *Approach* · *Refactor readiness* (core's definition of done) · *Topic areas* (each area's plan) · *Test infrastructure backlog* · *Refactor-fragility
register* · *CI structure* · *Open findings*.

### State

The connection layer (`GameServer`, `Lobby`, `QueueHandler`) has a working integration harness and a CI-gated suite. A spec
starts a real `GameServer` in-process on a virtual clock, drives it through the same HTTP calls and socket handshake as
`forceteki-client` (`TestClient`), and asserts on what the client receives and on what the fakes for the outside world
(stats-site HTTP, DynamoDB) were called with. Measured on 2026-11-13 on `ammayberry1/gameserver-timer-tests`, with the game-timer area done and `main` @ `6f8005d96`
merged in (Node 26.13):

- **945 non-game specs** (`jasmine-nongame.json`): 0 failures, 0 pending; about 3.0 s serial, and clean in three runs under
  `--parallel=4 --random=true`.
- 9,429 game specs, so **10,374 in total**. The two configs partition the suite exactly (counted by loading each config with
  every spec filtered out, so no spec body runs and the card suites are not executed). For reference, the figures were
  677 / 9,012 / 9,689 on 2026-11-01 and 404 / 8,971 / 9,375 before #3021: widening the non-game globs moved 28 specs
  (`DiscordDispatcher`, `usernameBlockMigration`, `DynamoDBInterfaceSchemas`) out of the game group, #3111 added most of
  the non-game growth since, and card work has grown the game group.
- CI gates: `npx eslint --quiet`, `npm run validate-cards`, `npm run validate-specs`, `npm run test-parallel` and
  `npm run test-parallel-undo`.

*Covered:* the connection layer the refactor will move, branch by branch (see [Refactor readiness](#refactor-readiness)):
where a socket is routed, lobbies and their life, the queue and matchmaking, reconnects and grace windows in a lobby and in
a game, spectators, and shutdown; the action timer during a game (see [Game timers](#2-game-timers---done)); what
happens between a lobby's games (see [Best-of-three and rematch](#9-best-of-three-and-rematch---done)); the
anonymous-versus-logged-in rules (chat, reports, best-of-three and spectator gating);
the command allowlist; stats-site token flows at handler level; saving and renaming a deck, and adding a cosmetic (specs from other work, still to be
brought into line with the suite: see those areas); and authentication and authorisation for logged-in accounts
(credential verification, account creation and login, account resolution and the server's profile cache, roles, service
secrets, and a manifest that forces every HTTP route to declare who may call it). *Not covered:* the game-mode
stats payloads, spectator flows beyond the connection, most deck routes, and most moderation and account routes beyond who may call them. The
[Roadmap](#roadmap) says where to begin.

### Core merges

The work landed on `main` as eight squash merges, so the branch commits named in the history document no longer exist as
separate commits.

| PR | Commit | Merged | What it landed |
|---|---|---|---|
| #2934 | `63853b15be4d5c9f05328e28c03fcb76f946ba29` | 2026-10-02 | **Part 1.** Phase 0 (headless `GameServer`, `ServerTestHarness`, decklist fixtures) and Phase 1 (`IScheduler` / `RealScheduler`, `IGameNodeConfig`, `shutdownAsync()`, the two timer-leak fixes), with the pre-PR scheduler review fixes. The first 37 specs, and this document. |
| #2961 | `9a8730d12fc0e531e094081cdef651f21b80420f` | 2026-10-06 | **CI follow-up to part 1.** Deterministic lobby names (random text could trip the real profanity filter), application logging silenced during specs, and `RealScheduler` specs moved onto Jasmine's controlled timers instead of wall-clock waits. |
| #2950 | `b90d3958b92ea56b5b6f6744f5e552cff07212d0` | 2026-10-09 | **Part 2.** Phase 2 (the `IRawGameSocket` seam, `FakeIoSocket`, `TestClient`, `serverIntegration()`, `LobbyConnectionManagement`, `SocketIoDriftGuard`; the dead ack callback removed) and Phase 2.5 (`IHttpClient` / `FakeHttpClient` and the stats-handler specs), with the round-2 review fixes. |
| #3021 | `8ffb6130f0b126e681bfa40b08ff271ecb93c462` | 2026-10-17 | **Part 3.** The account-auth guards and suite guardrails: the fake DynamoDB and the scheduler seam on the DB-backed caches, harness options (`database`, `env`, `recordRoutes`), the auth specs and route-auth manifest, the spec-partition guard (`validate-specs`), helper hygiene, the `test/server/gamenode/` regrouping, the `as any` lint rule, "Writing a server spec" in `CLAUDE.md`, and the independent-review fixes. 58 files. |
| #3117 | `c6c71e058f6434956ef76960180f2ffb720a5004` | 2026-11-05 | **Part 4.** The follow-up to #3111: the harness database on by default, account time on the virtual clock (an optional clock on `UserFactory`), `harness.databaseTaskCount`, a de-duplication spec whose requests really overlap, socket identity read from `lobbystate`, open finding #10, the legacy-moderation specs removed, and this document and `CLAUDE.md` brought up to date. 25 files. |
| #3129 | `0746a81cbde9f9bb0c8e04d732436c31ca8ba454` | 2026-11-06 | **Part 5.** The core area's steps a to c: the scenario builders (`openLobbyAsync`, `createLobbyWithGuestAsync`, `startLiveGameAsync`, typed `TestClient` commands, chat accessors), the refactor-gate scenarios, the coupling clean-up (`hasNoPlaceAsync`), the readiness check, `FakeIoSocket`'s serialised emits, and the plan split by topic area. Core's steps d and e followed on `ammayberry1/gameserver-lobby-tests-6`. |
| #3152 | `1a48579af0342991f307816c132537460b7e239b` | 2026-11-09 | **Part 6.** The core area's steps d and e: the fixes for open findings #6, #12, #13 and #14 with their specs, the dead code the coverage runs found, and the independent review's follow-up (`QueueConnections` and `TestScheduler` as their own files). The game-timer area followed on `ammayberry1/gameserver-timer-tests`. |
| #3169 | `74249c6e5ff8caeb25965166fa89c871ea300c45` | 2026-11-17 | **Part 7.** The game-timer area, steps a to e: the game driver on `TestClient`, `playThroughSetupAsync`, `advanceToDeadlineAsync`, the `timers/` specs, the timer fixes (open findings #16 to #20 and two security items), and three topic areas added to the plan. |

**Also on `main`, from other contributors.** Before #3021: #2994 (disable reporting), #3001 (matchmaking preference and
`SchedulerTaskScope`), #3011 (username moderation) and #3014 (command allowlists, anonymous-identity hardening, chat and report
rules), evaluated under [Merged since Phase 2.5](game-node-test-suite-history.md#merged-since-phase-25--evaluation-of-2026-10-15).
Between #3021 and #3117: #2655 (dev test accounts and an in-memory user store), #3031 (matchmaking logging) and #3038 (the Node
pin), evaluated under [Merged since the account-auth PR](game-node-test-suite-history.md#merged-since-the-account-auth-pr--evaluation-of-2026-11-01);
then #3110 (action-window menu commands checked against the buttons offered) and #3111 (account resolution, `create-user` and
the profile cache), evaluated under [Account resolution and the profile cache](game-node-test-suite-history.md#account-resolution-and-the-profile-cache--evaluation-of-2026-11-05).

### Decisions taken

| Topic | Decision | Where |
|---|---|---|
| Transport | Hybrid: an in-process fake transport that runs the *real* `io.use` middleware and `onConnectionAsync`, guarded by a few real `socket.io-client` specs that catch drift | *Approach*; history, Phase 2 |
| Production seams | Injected collaborators with production defaults (`IScheduler`, `IGameNodeConfig`, `IHttpClient`, an optional scheduler on the DB-backed caches, an optional clock on `UserFactory`). No test-only API on production classes: test construction lives in the `TestGameServer` subclass over `protected` members | *Design goals* 4 |
| Inspection surface | Specs assert what a client receives. Reading the server's own state (`testLobbies`, `lobbyCount`, `getUserLobbyId`, `pendingTaskCount`) is kept for what no client can see - resources the server holds, such as a closed lobby or a cancelled timer - and for set-ups whose ids never reach a client (`start-test-game`). Whether the server forgot a user is checked with `TestClient.hasNoPlaceAsync` | *Design goals* 2 |
| Lobby ids | `create-lobby` keeps not returning one (a deliberate anti-automation measure); the harness browses `available-lobbies` or joins by `connectionLink`, as the FE does | *Approach* |
| Command dispatch | Explicit allowlists (landed in #3014 by another contributor), in `server/gamenode/SocketCommands.ts` since the protocol-surface area's step b; the residual guards are in that area | *Topic areas* |
| Game-mode configurations | Wanted as Tier 1 (for example, Open is lobby-only and cannot be queued). Validated against the server's own tables since the protocol-surface area's step d (and #3210 for the queue); who owns the legal matrix was that area's decision 1 | *Topic areas*, protocol surface; Open finding #3 |
| Dead ack callback | Removed from production, with the drift spec that watched it, rather than characterised | history, Phase 2 |
| Stats sites | An `IHttpClient` seam and handler-level specs now; game-result payloads are the stats area | history, Phase 2.5 |
| Test-only interfaces | Migrate to production only once Phase 3 starts. `IMatchConfiguration` was replaced by the production `IQueueFormatKey` in #3021; `ITestUserPayload` is still test-only | history |
| Moving socket handling out of `GameServer` | **Not yet.** Only the auth slice (`IRawGameSocket`, `SocketData`, `ISocketAuthResult`, `authenticateSocketAsync`, `runSocketAuthMiddlewareAsync`; about 90 lines) is isolated. `onConnectionAsync` (about 180 lines when assessed), `handleSocketConnectionAsync` and the disconnect paths are entangled with `lobbies`, `userLobbyMap`, `queue` and the matchmaking-penalty map, so a real extraction is the lobby / queue / connection refactor this suite exists to make safe. It starts when *Refactor readiness* is met | *Refactor readiness* |
| Refactor start | When every row of the *Refactor readiness* checklist is covered, or waived there with a reason, and a coverage run of the non-game group finds no unlisted gap in those paths | *Refactor readiness* |
| Topic areas | Since 2026-11-06 the remaining work is split by topic area, each taken through five steps: plan, set up, fill out the suite, resolve what it found, and finalise with an independent review. Areas follow their dependencies; game timers come straight after core | *Roadmap* |
| Fixing what the specs find | A production issue an area's specs find is fixed in that area's step d, as its own commit with the spec that was waiting on it, unless the owner says otherwise; never inside a test change. Security fixes go by severity (decided 2026-12-08, replacing "never in step d"; thresholds changed 2026-12-13): each is its own neutrally worded commit unless the owner rolls them into one, and one may ship inside an area's PR, which does not say that it carries one (since 2026-12-14). One below High (Low or Medium) is included without asking; one of High or Critical is proposed to the owner, who decides. Before each PR, the local security documents are scanned for open items it could carry, and the owner is told in the session which were included and which were left out | *Roadmap*, *Working agreements*, `CLAUDE.md` |
| Dead and unreachable code | Removed in the step d of the area it belongs to. A checklist row the API cannot reach is waived and goes on that area's list. An unreachable check that rejects or repairs a state other code maintains is kept as a safety net (core's step d, 2026-11-06); only code with no such purpose is removed. The inactivity kick is a dead feature to remove (decided 2026-11-06, game-timer area) | *Topic areas* |
| Plan and record | This document holds only what is current. The record of finished work is the history document, which gains a section for each merge evaluated and each area step finished, and is otherwise not edited | the history document |
| CI | No path-based filtering. A game / non-game job split is wanted eventually (undo mode is meaningless for the non-game group) but is not urgent; `validate-specs` keeps the two groups honest | *CI structure* |
| Account-auth PR shape | One PR, a vertical slice of the auth suite, the scheduler seam included. Findings were to be characterised rather than fixed; the next two rows replaced that | history, the account-auth PR |
| Specs never assert wrong behaviour | A spec that exposes wrong behaviour is not written: leave a `TODO` (and a pending spec when the intended behaviour is clear) and record the finding | `CLAUDE.md`, *Open findings* |
| Nothing exploitable is written down | Report it privately to the maintainers; describe it nowhere in this repository (specs, comments, `CLAUDE.md`, this document or its history). Gaps in the *Open findings* numbering are deliberate | `CLAUDE.md` |
| Spec layout | Area folders under `test/server/gamenode/` (`auth/authentication`, `auth/authorization`, `lobby`, `protocol`, `matchmaking`, `timers`, `moderation`, `featureFlags`, `account`, `harness`), grouped by subject rather than mirroring `server/`; no automated check against a spec landing directly under `gamenode/` | history, the account-auth PR |
| Harness database | **On by default** (since 2026-11-05). `{ database: false }` is the local-dev configuration, used only by specs whose subject it is: the no-database block of `ServerTestHarness`, `Development preferences without DynamoDB` and the local-dev describe of `GameServerTestGameSetups` | *Hazards*, I-12 |
| Account time | On the virtual clock. `TestGameServer` hands the server a `UserFactory` whose profile cache and own time reads use `TestScheduler.now()`; production's defaults read `Date.now()`. JWT expiry stays on the wall clock | history, the 2026-11-05 evaluation |
| Profile cache staleness | Recorded as #3111's design: a profile written outside this process (another node, an admin edit, a migration) is seen within the 4 h lifetime; identity links are held until evicted, so re-pointing one needs a restart; every writer in this process discards the cached copy (only the login timestamp is left stale, and nothing reads it from the cache) | history, the 2026-11-05 evaluation |
| Quick-lobby countdown | Imported from production (`Lobby.QuickLobbyCountdownMs`), not copied; the 20 s grace, 60 s stale-lobby and 20 s matchmaking-penalty values stay literal in specs so that changing one fails a test, and so do the action timer's limits (`ActionTimerLimits`, since 2026-11-09) | I-7 |

### Roadmap

The remaining work is split by topic area, and each area goes through the same five steps:

- **a. Plan.** Investigate the area and write its plan under *Topic areas*: what it covers, what it depends on, and its
  definition of done (for core, the *Refactor readiness* checklist). Start by reading the maintainers' local security
  documents (the untracked `long-term-project-docs/*.local.md` files; a clone without them should ask the owner) for the
  findings and audit notes that touch the area, so its plan accounts for them. Tracked files refer to those only by `V-`
  number.
- **b. Set up.** The behaviour-neutral production seams the area needs to be testable, the test infrastructure for it, and a
  minimal set of "hello world" specs that prove the set-up works.
- **c. Fill out the suite**, as close to complete as the area allows, ending with a coverage run over the area's code.
- **d. Resolve what it found.** Discuss each production issue the specs found with the owner and, unless told otherwise, fix
  it as its own commit together with the spec that was waiting on it; remove the area's dead code; run the coverage check
  again. Each security item found is called out to the owner, who acknowledges having seen it and planned for it; whether
  its fix ships in this area's PR is decided by severity (see *Working agreements*).
- **e. Finalise.** A separate agent (Claude Opus 5.5 at extra-high effort) reviews the area's plan and changes: the definition
  of done, the suite's rules (assert on the wire, never assert wrong behaviour, nothing exploitable in the repository), the
  fragility register, and whether the area's test files are laid out intuitively or could be consolidated. Then the history
  document records the area. Before the PR is opened, the local security documents are scanned for open items it could
  carry (see *Working agreements*).

The areas, in order. An area starts once the areas it depends on have finished step c; an area whose next step waits on a
product decision can run alongside the others. Areas 4, 5 and 13 were added on 2026-11-09, after a sweep of the server
code for anything the plan did not cover; the areas after protocol surface were renumbered.

| # | Area | Depends on | Status |
|---|---|---|---|
| 1 | **Core server logic:** connections, lobbies, the queue and matchmaking, spectators, and the harness itself | - | ✅ done (2026-11-06); the held rows covered 2026-12-09 |
| 2 | **Game timers:** the action timer, its warnings and timeouts, and what a player's activity does to it | core | ✅ done (2026-11-09) |
| 3 | **Protocol surface:** the socket events and command allowlists, what a client is told when it sends something wrong, and the match configuration it sends | core | ✅ done (2026-11-30); the held rows covered by 2026-12-11 |
| 4 | **Undo in live games:** the undo policy each lobby runs, its limits, the confirmation flow over the wire, and undo past the end of a game | core; game timers | ✅ done (2026-12-08), apart from the held rows |
| 5 | **The database layer:** the real `DynamoDBService` against the fake every other spec uses, and the data migrations | core | step a |
| 6 | **Decks:** deck routes, deck-link resolution, and deck checks in lobbies and at game start | core; the database layer | step a |
| 7 | **Stats:** game results reported to Karabast, SWUStats and SWUBase | core; decks (the fake's deck tables) | step a |
| 8 | **Reports and moderation** | core | step a |
| 9 | **Best-of-three and rematch** | core; game timers | ✅ done (2026-12-13) |
| 10 | **Accounts and settings** | core | step a; much is covered by the account-auth work |
| 11 | **Cosmetics** | core | step a |
| 12 | **Resilience:** error handling and reporting, retransmission, serialization failures | reports and moderation | step a |
| 13 | **Operations:** startup and configuration, metrics, the profiler, and the log format | core | step a |

Suite work that no single area owns (I-12, the CI split, the formal parallel-safety review) is listed under *Suite
infrastructure* and goes with the first area that needs it.

Open findings that still need a production fix or a decision are #10, #31 and #32, each of which belongs to an area,
and #22, which belongs to the captured states.
Anything exploitable is tracked privately with the maintainers, not here.

### Working agreements

- **Production changes are behaviour-neutral seams.** Read every production hunk and show that each default reproduces the old
  behaviour (break it, watch a spec fail, restore it). No test-only API on production classes.
- **Write specs the way `CLAUDE.md` says** ("Writing a server spec": which harness, the sanctioned seams, no `as any` into the
  server). A spec that exposes wrong behaviour does not assert it: leave a `TODO` where it belongs and record the finding.
- **Server-only work does not need the card suites.** `npm run test-nongame` is the loop; CI runs everything.
- **The owner reviews, stages and commits.** An assistant working on this does not run `git commit`.
- **Security fixes can ride in this project's PRs** (decided 2026-12-08; by severity as below since 2026-12-13). Before
  every PR of this project (an area's, or a follow-up's), scan the local security documents for open items whose fix
  fits it: in its area, or in code it already changes. One below High (Low or Medium) is included without asking, and the
  owner is told in the session which ones were; one of High or Critical is proposed to the owner, who decides. Each fix
  is its own neutrally worded commit, with its spec, unless the owner chooses to roll them into one
  (as for the undo area, 2026-12-08). Nothing public says that a PR carries one (decided 2026-12-14): not its title,
  description, comments or commit messages, nor this plan or the history, which describe the change as the ordinary
  behaviour it is. The local documents record which PR fixed what. A fix that does not ride in such a PR ships in a
  neutral PR of its own, merged and deployed the same day.

### Running and verifying

```bash
npm run test-nongame               # fast build, then the non-game group, serial: the everyday loop
npm run test-fast build/test/server/gamenode/lobby/LobbyReports.spec.js    # one spec file: a build/ path ending in .spec.js
npm run jasmine-parallel-nongame   # CI's flags (4 workers, random order) over the existing build
npm run validate-specs; npm run validate-cards; npx eslint --quiet
npx tsc -p ./test/tsconfig.json --noEmit
```

- **Stale build output.** `build/` is never cleaned, so a `.spec.js` left behind by another branch still runs and fails. On
  2026-11-01, right after a branch switch, three compiled specs from an unmerged branch produced 19 failures. If a failing
  spec has no `.ts` source, delete its compiled file (or `build/`) and rebuild.
- **After pulling `main`.** If `tsc` fails in a file nobody touched, `node_modules` may be behind `package.json` (`npm ci`
  reinstalls from the lockfile); if the jasmine run stops on a card data hash mismatch, build again (the build regenerates the card data).
- **Counting specs without running them.** Load a config through Jasmine's API with `specFilter: () => false` and read
  `totalSpecsDefined` from the `jasmineStarted` event; nothing executes, so the card suites cost seconds.

### What the harness depends on in production

The refactor has to keep these working or re-wire `TestGameServer` / `TestClient` to their replacements. The behaviour specs
should not need to change.

| Production member | Used by | For |
|---|---|---|
| `GameServer`'s `protected` constructor, with `IGameServerOptions` (`listen`, `scheduler`, `config`, `httpClient`) and its optional `userFactory`; `lobbies`, `httpServer`, `config` and `httpClient`; `getUserLobbyId()` and `shutdownAsync()` | `TestGameServer` | building the server headless on injected collaborators, the inspection surface, teardown |
| `UserFactory`'s constructor (`cache`, `now`) and `UserProfileCache`'s `now` option; `defaultProfileTtlMs` | `TestGameServer`, `AccountResolution` | account time on the virtual clock; the profile lifetime imported, not copied |
| `GameServer.getUserFactory()` (`createUserFromTokenAsync` is spied) | `CredentialVerification` | seeing concurrent `create-user` requests arrive; listed in the fragility register |
| `authenticateSocketAsync()`, `handleSocketConnectionAsync()`, `isSuccessfulSocketAuth()`, `IRawGameSocket`, `SocketData` | `TestClient`, `FakeIoSocket` | the fake transport running the real auth middleware and connection handler |
| `getDynamoDbServiceAsync()` (spied before the server is built); `createAsync(…, scheduler)` on `ServerRoleUsersCache`, `ServerSettingsCache`, `CosmeticsService` and `ModActionService` | `TestDatabase` | the fake DynamoDB and the real DB-backed services on the virtual clock |
| Express `application.get/post/put/delete/patch` | `RouteRecorder` | the route census behind the route-auth manifest; `assertComplete()` fails if a route is registered any other way |
| `Lobby.QuickLobbyCountdownMs`, `GameServer.ServerCacheRefreshMinutes` | the harness, `TestDatabase`, specs | production values imported, not copied |
| `Lobby.prototype` (`addLobbyUserAsync`, `startTestGameAsync` and `cleanLobby` are spied) and `Lobby`'s private `discordDispatcher` (overwritten in `LobbyReports`, the one `eslint-disable`) | specs | listed in the fragility register |
| `SocketCommands.ts` (`LobbyCommand`, `GameCommand`, `LobbySettingKeys`, `commandRejectedEvent`, `ICommandRejection`) and `DecklistSection` (`DeckInterfaces.ts`) | `TestClient`, `StateCapture` (`GameCommand`), the protocol specs | the client's commands and the rejection event by name, as the server defines them |
| `server/logger`'s `warn` and `error` (spied) | `watchServerLog` (`ServerLog.ts`) | which level a refusal is logged at; listed in the fragility register |
| `GameServer.startScriptedGameAsync()` (`protected`, which `start-test-game` uses too), `IScriptedGameOptions` (`Lobby.ts`), and `getUserFactory().createAnonymousUserFromQuery()`; through `Lobby.startTestGameAsync`, the engine harness's `GameStateBuilder` and `GameFlowWrapper` with their `liveGameOptions` | `TestGameServer`, `ServerTestHarness.startScriptedGameAsync` | a game on a board a spec writes, seated with the harness's anonymous clients as the server would make their users, and a best-of-three set's game when asked: its first (the set's bookkeeping in `recordSetPlayersAtFirstGame` and `buildBo3SetForfeitHandler`, which both start paths call), or a later one (`earlierSetGames`, a list of `ScriptedSetGameResult`, through `recordScriptedEarlierSetGames`). Only the harness passes any of the options (`start-test-game` takes the defaults); they are kept as an accepted seam, since each makes a scripted game behave as a live one does; listed in the fragility register |

### Hazards to know about

- **Stale build output** (above).
- **The no-database server shares one in-memory account store per worker** (since #2655; I-12). Only a spec that asks for
  `{ database: false }` gets that server; accounts and preferences it creates there are visible to later such specs in the
  same worker.
- **The default harness is not production-like:** `ENVIRONMENT=development` and four extra routes (it has had a database by
  default since 2026-11-05). Add `env: { ENVIRONMENT: 'production' }` for a production-like server.
- **Logged-in clients need the database.** `createClient({ authenticated: true })` seeds an account in `harness.db` (with
  `profile` for extra fields), and `createAccountClient(account)` signs in to one already seeded; both throw under
  `{ database: false }`.
- **Production code that reaches past `IRawGameSocket`** (the raw socket.io socket behind the `Socket` wrapper) is not
  modelled by `FakeIoSocket`, so the call throws under the fake. A spec that fails that way has found production code using
  the raw socket directly; open finding #12 (since fixed) was one.
- **The server caches profiles** (since #3111). Once any request or socket has resolved a user, a write to that profile
  straight into `harness.db` is not seen until the cached copy expires (4 h of virtual time). Seed what the server owns
  (mutes, preferences, usernames) before the client's first signed-in request; to change it mid-spec, go through the route
  that changes it, since every writer in the server discards the cached copy.
- **The command limit applies in specs too** (since 2026-12-09). `Lobby.CommandLimit` takes up to 100 commands from each
  participant within 10 s, and the virtual clock stands still unless a spec moves it, so past 100 commands with no
  advance in between, the rest are refused (`rateLimited`, told only for the first). No spec comes near it today; one that
  plays a long game through its commands should advance the clock as it goes.

## Why this exists

`GameServer`, `Lobby` and `QueueHandler` own everything between a user clicking "play" and a game
running: the HTTP API, socket.io lifecycle, lobby membership, matchmaking, disconnect handling, and
the stats reporting that follows a game. The socket management in particular is convoluted and
sparsely documented, and it is the part we most want to restructure.

When this project started we could not safely restructure it, because **there was no test coverage of
any of it**: the card suite (~8,700 specs at the time) constructs a `Game` directly with a stub
router and never touches `Lobby` or `GameServer`. That is no longer true — the connection layer now
has its own 945-spec suite — but coverage is uneven (deep on matchmaking, chat, identity and authentication;
absent on stats, spectating, timers and decks), which the plan below tracks.

This project builds the test suite first, so the refactor that follows has a safety net. The suite is
the deliverable — broad behavioural coverage of connection scenarios, not deep coverage of the
current internals, most of which we expect to gut.

## Design goals

1. **Cover the connection lifecycle end to end.** A scenario starts with an HTTP call and hands off
   to a socket. That handoff is the highest-risk, least-understood part of the system, so the harness
   has to exercise both halves together rather than either in isolation.

2. **Assert on the wire, not on internals.** Tests drive the system through its two real entry
   points and assert on what a client *receives* (`lobbystate`, `gamestate`, `connection_error`,
   `matchmakingFailed`, `inactiveDisconnect`, `statsSubmitNotification`) and on what external service
   fakes *were called with*. Anything asserting on the shape of `userLobbyMap` is a test we would
   have to rewrite during the refactor. A narrow, explicitly-internal inspection surface covers the
   few cases that genuinely need it.

3. **Low boilerplate per scenario.** Individual cases should be a few lines. Shared setup, fixtures
   and client simulation belong in the harness.

4. **No test-only code in production classes.** Test-specific construction lives in a subclass under
   `test/helpers/server/`. Production seams are ordinary injected collaborators with production
   defaults.

5. **Mock the outside world, keep the inside real.** Auth, DynamoDB, the stats sites and the client
   are faked. The rules engine, deck validation and the real socket middleware are not.

6. **Control time rather than avoiding it.** Timeout behaviour is a first-class scenario, so the
   suite drives a virtual clock. Nothing is disabled to make tests runnable.

7. **Fast and parallel-safe.** The suite runs under `--parallel=4` alongside the card tests.

## Approach

**Hybrid transport.** An in-process fake transport that still runs the *real* `io.use` auth
middleware and the *real* `onConnectionAsync` handler, guarded by a handful of real `socket.io-client`
smoke tests to catch drift. Full fidelity is too slow and forces real-clock waits; a full fake would
skip the handshake parsing and auth that several target scenarios depend on.

**Clients mirror the real frontend.** The FE client contract was mapped from `forceteki-client`
first. Test clients use the same flows a browser would: browse `/api/available-lobbies` and
`POST /api/join-lobby` for public lobbies, and connect with `query.lobby` from `connectionLink` for
private ones. Notably, `create-lobby` deliberately does **not** return the lobby id — that is an
anti-automation measure — so the harness discovers lobbies the way a user does.

## Refactor readiness

The suite exists so that the lobby / queue / connection refactor can be done safely, so it needs a point at which coverage
is enough. The refactor moves `GameServer.onConnectionAsync` and the handshake around it, the disconnect paths, the
user-to-lobby bookkeeping (`userLobbyMap`, `canUserJoinNewLobby`, the matchmaking-penalty map, `requeueUser`) and the lobby
lifecycle the server drives. **The refactor can start when every row below is covered, or is waived here with a reason,
and a coverage run finds no unlisted gap in those paths.**

**How to measure.** A one-off run, not a CI gate: build once with `npm run test-nongame`, then
`npx c8 --reporter=text npm run jasmine-nongame` (`c8` is not a dependency; `npx` fetches it). Source maps are on in both
tsconfigs, so the report should be against the `.ts` files. Read the uncovered lines of `server/gamenode/GameServer.ts` and
`Lobby.ts` that fall in the paths below: each is either a row here or a row to add. Line coverage is the floor, not the
target. A line that runs without any spec asserting what the client then sees is still a gap.

**Coverage runs.** The first, at the end of core's step c (2026-11-06), found the gaps rows B7 to B9, C22, D7 and D8 were
added for, and sorted every other uncovered line: outside the refactor's paths, defensive catch blocks and logging (waived
as a class), or unreachable (core's step d). The history document records it in full.

**The current run: after core's step d (2026-11-06,** `main` @ `7fe6c797a` with step d applied**).** `GameServer.ts` 2,646 of 3,510
statement lines covered (it lost the removed dead code), `Lobby.ts` 1,909 of 2,703 (the rematch spec for C22 runs the rematch
path), `QueueHandler.ts` 508 of 520. The only uncovered lines left in the methods step d changed are the defensive checks it
kept and the cooldown-entry pruning, which no client can see. C22 is covered; C1, C11, L2 and C21 were still held, so the
result stood: not yet met.

**Since 2026-12-09** C1, C11, L2 and C21 are covered, with the fixes for V-2, V-3 and V-4, and C23 and C24 were added and
covered with them, so every row is covered or waived. The coverage run is to be repeated over the paths those fixes
changed before the gate is declared met.

*Status as of 2026-12-09: from the specs that cover each row, checked against the coverage runs above (rows C1, C11, C21,
C23, C24 and L2 against the specs alone, until that run).* Besides **covered**, a row is **waived**, with the reason given, or **held**: it waits on a production
change being decided with the maintainers, and closes when that change lands with its spec (the `V-` reference is to
their private tracking). A row waived as unreachable also goes on its area's dead-code list for step d.

**Socket connection (`onConnectionAsync`), in branch order.**

| # | Branch | What the client sees | Status |
|---|---|---|---|
| C1 | `query.lobby` missing, not JSON, or not the `{ lobbyId }` the client sends (`parseRequestedLobby`) | `connection_error: 'Connection error, please try again'`, then disconnect | covered (`SocketConnectionRouting`; V-2's fix, 2026-12-09) |
| C2 | an anonymous socket presents a logged-in user's id | `connection_error`, then disconnect | covered (`AnonymousIdentity`) |
| C3 | a logged-in socket finds an anonymous registration on its id | the impostor is evicted | covered (`AnonymousIdentity`) |
| C4 | spectator, anonymous, while `allowAnonymousSpectators` is false | disconnect | covered (`SpectatorConnections`). On the wire it cannot be told apart from C5: with the gate on, no anonymous user can register to spectate |
| C5 | spectator who is not registered as one | disconnect | covered (`SpectatorConnections`) |
| C6 | spectator whose lobby is gone or has no game running | mapping removed, disconnect | covered for a lobby that has gone (`SpectatorConnections`). "No game running" cannot happen once a lobby has had a game: `hasStartedGame()` (formerly `hasOngoingGame()`) stays true between the games of a rematch (open finding #15, kept so by the best-of-three area's decision 1) |
| C7 | spectator in a lobby that does not allow spectators | mapping removed, disconnect | covered (`SpectatorConnections`) |
| C8 | spectator admitted, including a second tab | the spectator's game state | covered (`SpectatorConnections`), including updates as the game goes on and the spectator's place in the players' lobby state |
| C9 | mapped user whose role is not Player | disconnect | covered (`SocketConnectionRouting`: a registered spectator connecting as a player) |
| C10 | mapped user whose lobby is gone | `connection_error: 'Lobby does not exist'` | covered (`SocketConnectionRouting`) |
| C11 | mapped user whose lobby filled meanwhile (the `join-lobby` race) | `connection_error: 'Lobby is full'`, then disconnect | covered (`SocketConnectionRouting`; the disconnect since V-2's fix, 2026-12-09) |
| C12 | mapped user, `addLobbyUserAsync` throws | `connection_error: 'Error connecting to lobby'` | covered (`SocketConnectionRouting`) |
| C13 | mapped user joins, reconnects or opens a second tab | `lobbystate`; the old socket is disconnected | covered in a lobby (`LobbyConnectionManagement`) and in a game (`InGameConnections`). A mapped user is taken back to their lobby even when the socket carries another lobby's link (`SocketConnectionRouting`) |
| C14 | mapped user in a quick lobby, after a refresh | the requeue listener is registered again | covered (`QueueConnections`, the post-game requeue specs that refresh first) |
| C15 | link to a lobby that does not exist, is full or is in game | silent disconnect | covered (`SocketConnectionRouting`) |
| C16 | link while `canUserJoinNewLobby` refuses | disconnect | covered (`QuickLobbyCountdown`: a player under the matchmaking penalty). Because of C13, only a user the server has no lobby for reaches this branch |
| C17 | link to a public best-of-three lobby, anonymously | `connection_error` | covered (`SocketConnectionRouting`; the `join-lobby` call site in `GameServerAnonymousRestrictions`) |
| C18 | link admitted | `lobbystate`, mapping set | covered (`LobbyConnectionManagement`, the private lobby) |
| C19 | queued player connects, replacing any older socket | matchmaking runs | covered (`QueueConnections`) |
| C20 | none of the above | `connection_error: 'Connection error, please try again'` | covered (`GameServerMatchmaking`, `QueueConnections`, `SocketIoDriftGuard`) |
| C21 | an event the `Socket` wrapper (`server/socket.js`) handles itself rather than passing to the lobby | none: since V-4's fix (2026-12-09) the wrapper handles no event of its own, and who a socket belongs to is settled by the handshake | covered (`SocketConnectionRouting`) |
| C22 | spectator admitted between the games of a rematch | `lobbystate` | covered (`SpectatorConnections`; fixed in core's step d, finding #12). Whether a spectator should be admitted then at all is open finding #15 |
| C23 | mapped user not yet seated, whose lobby has had a game since `join-lobby` gave them the seat | `connection_error: 'Lobby is not open to join'`, mapping removed, disconnect | covered (`SocketConnectionRouting`; V-36's fix, 2026-12-09) |
| C24 | an error the branches above do not catch themselves (setting up a link's seat, for one) | `connection_error: 'Connection error, please try again'`, then disconnect | covered (`SocketConnectionRouting`; V-2's fix, 2026-12-09). The error is still logged at error level |

The branch for a socket with no user is left out: the auth middleware never lets one through; core's step d kept it as a defensive check. A non-JSON `query.user`
fails earlier, in that middleware, with `Authentication error` (covered, `SocketConnectionRouting`).

**Disconnects (`onSocketDisconnected`, `handleIntentionalDisconnect`).**

| # | Branch | Status |
|---|---|---|
| D1 | manual disconnect: queue entry and mapping removed, the lobby cleaned up if empty | covered (`LobbyConnectionManagement`; the clean-up in `LobbyLifecycle`; the queue entry in `QueueConnections`) |
| D2 | abrupt drop in a lobby: removed after the 20 s grace | covered (`LobbyConnectionManagement`; the last player's, with the clean-up, in `LobbyLifecycle`) |
| D3 | abrupt drop, then a reconnect inside the grace window: the seat is kept | covered (`LobbyConnectionManagement` in a lobby; `QueueConnections` for the queue) |
| D4 | abrupt drop in a live game: state re-sent on reconnect; grace expiry ends the game with `PlayerLeft` | covered (`InGameConnections`) |
| D5 | queued player drops: removed after the 3 s grace unless reconnected | covered (`QueueConnections`) |
| D6 | matched player drops during the countdown: `matchmakingFailed`, the opponent requeued, the 20 s penalty recorded | covered (`QueueConnections`, `QuickLobbyCountdown`), including a player who reconnected once during the countdown before dropping (since V-3's fix, 2026-12-09) |
| D7 | a spectator leaves: removed, and the players' lobby state updated | covered (`SpectatorConnections`) |
| D8 | a spectator drops: kept inside the 20 s grace window, removed after it | covered (`SpectatorConnections`, at the boundary) |

**Bookkeeping (`canUserJoinNewLobby`, used by `create-lobby`, `join-lobby`, `enter-queue` and links; `requeueUser`).**

| # | Branch | Status |
|---|---|---|
| B1 | anonymous claims on a logged-in user's id evicted or refused | covered (`AnonymousIdentity`) |
| B2 | the matchmaking penalty: refused under 20 s, cleared after | covered (`QuickLobbyCountdown`: `enter-queue` at the boundary; `create-lobby`, `join-lobby` and a link inside it) |
| B3 | still a Player in another lobby and active within 60 s: refused, unless the match is complete or the user has dropped from a lobby nobody else is in | covered (`GameServerLobbyApi` for `create-lobby`, `LobbyLifecycle` for `join-lobby` and `enter-queue`, `SpectatorConnections` for `spectate-game`; the dropped-and-alone exception in `LobbyLifecycle`, the completed match in `CompletedMatchSession`). A link does not reach this check for a mapped user (C13) |
| B4 | stale (60 s or more, or never active): evicted from the old lobby, which is cleaned up if empty, and taken out of the queue | covered (`LobbyLifecycle`, both cases and the boundary). The never-active case used to return early, skipping the eviction and the queue check (open finding #14, fixed in core's step e) |
| B5 | already queued: removed from the queue | covered (`LobbyLifecycle`) |
| B6 | `requeueUser`: refused in maintenance mode or without a deck; otherwise leaves the old lobby and queues | covered for maintenance mode (`QuickLobbyCountdown`) and the success path (`QueueConnections`). The refusal without a deck is waived: every queued and matched player has a deck, so it cannot be reached through the API (kept as a defensive check in core's step d) |
| B7 | down for a lobby that no longer exists: the entry is dropped and the call goes ahead | covered (`LobbyLifecycle`) |
| B8 | `join-lobby` for a lobby whose two seats are taken: `400 Lobby is full` | covered (`GameServerLobbyApi`) |
| B9 | `change-deck` for a lobby that has closed: `404 Lobby not found` | covered (`LobbyLifecycle`) |

**Lobby lifecycle the server drives.**

| # | Behaviour | Status |
|---|---|---|
| L1 | ownership: the creator owns the lobby, it passes to the remaining user, and the fallback in `addLobbyUserAsync` | covered for the creator and the hand-over (`LobbyLifecycle`). The fallback is waived: the server only drops an owner's lobby entry together with their seat, and dropping the seat hands ownership over, so no API sequence reaches it (kept as a defensive check in core's step d) |
| L2 | the quick-lobby countdown: the text sequence, a start only when both players are connected, and, when a player is still not connected three ticks after it ends, their removal with the 20 s penalty and a requeue, told why, for the player who is | covered (`QuickLobbyCountdown`; the removal branch since V-3's fix, 2026-12-09) |
| L3 | the `Lobby timed out` path after 5 users have left and 5 minutes have passed | covered (`LobbyLifecycle`) |
| L4 | the inactivity kick (`inactiveDisconnect`, then a forced disconnect that the disconnect handler skips) and `resetActionTimer` | waived: nothing reaches the kick any more, and it is a dead feature to remove (the game-timer area's step d). `resetActionTimer` does not reach the action timer either, by design (open finding #11, decided 2026-11-08); the game-timer area's row T12 covers it |
| L5 | shutdown with a grace timer pending, and with a live game's action timers, counted from a baseline | covered (`GameServerScheduling`) |
| L6 | the stale-game sweep: every 30 minutes, a lobby whose game (running or ended) has had no player activity for 2 hours is removed and its players told | covered (`LobbyLifecycle`: removal, an ended game left open, under 2 hours, activity resetting the clock, a lobby without a game left alone) |

## Topic areas

Each area's plan and status, in roadmap order. An item notes the production behaviour verified when it was planned (mostly
on 2026-10-15), so a spec author knows what to look for, and any infrastructure it needs.

### 1. Core server logic — ✅ done

Connections, lobbies, the queue and matchmaking, spectators, and the test harness itself.

- **a to c: ✅ done (2026-11-06)**, as roadmap steps 1 to 3 before the plan was split by area: the scenario builders, the
  refactor-gate scenarios and the readiness check, which the history document records. The definition of done is
  [Refactor readiness](#refactor-readiness). For a new spec, `harness.openLobbyAsync`, `createLobbyWithGuestAsync`,
  `startLiveGameAsync` and `startQuickGameAsync` build the set-ups; `TestClient` has one method per command the real client
  sends, `concedeAsync` ends a game, and `lobbyChat`, `gameChat`, `lobbyChatFrom` and `gameChatFrom` read the chat.
- **d: ✅ done (2026-11-06)**; the history document records it.
  - *Fixed*, each with the spec that was waiting on it: open finding #12 (a spectator admitted between rematch games is now
    sent the lobby state; checklist row C22 is covered), #6 (the three scheduled callbacks no longer catch their own errors,
    so the scheduler's guard logs them and the harness sees them; the hourly cleanup now prunes expired SWUBase tokens too),
    and #13, found during the step (a spectator was listed under their id rather than their username).
  - *Dead code removed:* the commented-out anonymous-join block in `onConnectionAsync`, `setupQueueSocketAsync`'s `requeue`
    registration (the listener `addLobbyUserAsync` registers was always there first), and the `Socket` wrapper's unused
    `joinChannel` and `leaveChannel`.
  - *Kept on purpose:* the unreachable branches that reject or repair a state other code maintains. These are the ownership
    fallback in `Lobby.addLobbyUserAsync` (row L1), the refusals without a deck in `requeueUser` and `Lobby`'s requeue paths
    (B6), `onConnectionAsync`'s branch for a socket with no user, `authenticateSocketAsync`'s refusal of a user that is
    neither anonymous nor logged in, `GameServer.createLobby`'s throws for a missing user, `setupQueueSocketAsync`'s return
    for a matched player with no socket, `Lobby.createLobbyUser`'s branch for a user already in the lobby, the role checks in
    `Lobby.addSpectator` and `addLobbyUserAsync`, `Lobby.setUserDisconnected`'s returns for a replaced socket,
    `Lobby.addSpectator`'s clearing of listeners a fresh socket never has, and `Lobby.handleMatchmakingDisconnect`'s early
    returns. Removing them would gain nothing and drop a safety net.
  - *Held for security fixes,* which are not part of this step: rows C1, C11, L2 and C21. Their specs went in with those
    fixes on 2026-12-09.
  - *The coverage run*, repeated: under *Refactor readiness*.
- **c, still open:** smaller items outside the refactor's gate.
  - **HTTP smoke coverage — no dependencies.** `GET /api/health`, `/api/ongoing-games`, `/api/all-leaders`,
    `/api/get-unimplemented` and `/api/test-game-setups` need no database. Only the route manifest requests them (to check
    who is let in); no spec asserts what they return. `/api/ongoing-games` is the substantive one (private games must be
    hidden).
  - **Spectator flows** beyond the connection: the state a spectator joining mid-game receives, and retransmission. Start
    from `harness.startLiveGameAsync`.
  - **Maintenance mode on `spectate-game`**, which is **not** gated (a product question: should it be?). `create-lobby`,
    `join-lobby`, `enter-queue`, `start-test-game` and `requeueUser` are covered (`RoleAuthorization`,
    `GameServerTestGameSetups`, `QuickLobbyCountdown`).
  - **Discovery filtering.** The remaining `lobbiesWithOpenSeat` filters (quick lobbies, in-game lobbies). The listing of a
    lobby whose owner has not connected is covered (`GameServerLobbyApi`) since open finding #1 was fixed on 2026-12-09.
  - **Lobby settings.** `updateSetting`'s `allowSpectators` (the owner only, private lobbies only, announced in the chat)
    and its effect on `spectate-game`. The `requestUndo` setting is the undo area's.
  - **Lobby name validation.** Profanity and length rejections in `create-lobby`. No spec currently asserts that a name is
    *rejected*; the one profanity-related spec only checks that harness-generated names are accepted.
- **e: ✅ done (2026-11-06).** The independent review and the follow-up it led to are recorded in the history document: open
  findings #14 (fixed) and #15 (for the best-of-three and rematch area), more dead code removed, the null-token guard in
  the token cleanup, specs for the parts of #6 and D1 that were not pinned, the moves that made `QueueConnections` and
  `TestScheduler` their own files, and fixes to this document, the spec headers and the harness's documentation.
- **What remains:** the coverage run that confirms *Refactor readiness*, now that the held rows (C1, C11, L2, C21) are
  covered (2026-12-09); the smaller step c items above; and, when the refactor starts, the specs the fragility register
  lists.

### 2. Game timers — ✅ done

The action timer during a game: the turn and main countdowns, the warning and danger thresholds, the timeout that ends a
game (a draw when both players are nearly out), the pauses, and what the client is sent; and what a player's activity
does to the timer. Depends only on core.

**What the code does** (read on 2026-11-08, with two throwaway probes, since deleted; updated for step d's changes):

- *Which games have timers.* Each player gets a `ByoyomiTimer` (`server/game/core/actionTimer/`) when the lobby's
  `useActionTimers` holds: a quick-match or public-lobby game, on a node with `actionTimersEnabled` on (off in development
  unless `USE_LOCAL_ACTION_TIMER` is set). Otherwise a `NoopActionTimer`, which reports no turn time, the full 120 s of
  main time and no running timer. Scripted test games (`start-test-game`) never have timers: `GameStateBuilder` builds them
  with a `NoopScheduler` and no timer option.
- *The two countdowns.* A `ByoyomiTimer` is two `GameActionTimer`s on the lobby's scheduler: a 20 s turn timer, and a
  120 s main timer, which runs only once the turn time is spent and is topped up by 10 s at the end of each round, never
  past 120 s (`Game.roundEnded` calls `ByoyomiTimer.grantRoundEndMainTime`, once per round). `UiPrompt.setPrompt`
  stops the timer of each player a prompt does not wait on, and starts (or, if paused, resumes) the timer of each player
  it does wait on whose timer is not running. So the turn time starts again when a player becomes active again, while
  consecutive prompts for a player who stays active share it. `ActionWindow` stops the active player's timer as each
  action starts, so every action starts with full turn time, and the regroup phase stops both players' timers before
  its resource step, so both start it with full turn time. In the mulligan and the regroup resource step
  (`InitiativePlayerFirstPrompt`s with `initiativePlayerChoosesFirst`) the player with the initiative chooses first, so
  the other player's timer stays stopped (their prompt's `actionTimerRuns` is false) until the player with the initiative
  has confirmed their choice, and it then starts with full turn time (decided 2026-11-23 for the regroup step and
  2026-11-24 for the mulligan). The setup's resource step has no order in the rules, so it runs both players' timers at
  once, the one prompt that does. Prompts built with `resetActionTimerOnComplete` (the initiative choice, the mulligan
  and the setup resource prompt) stop it when they complete.
- *What the client is sent.* The game state is pushed when the turn time runs out and at 30 s and 10 s of main time left;
  the two thresholds also add a chat alert. The client counts down between pushes. It reads `turnTimeRemainingSeconds`,
  `mainTimeRemainingSeconds`, `timerIsRunning` and `mainTimeGrant` (`GameTimer.tsx`) and `timeRemainingStatus`
  (`TimerWarningIcon.tsx`) from each player's entry. `timeRemainingStatus` is derived: Warning or Danger only while main time is running and at or
  under the threshold.
- *Running out.* `Game.onGameTimerExpired` adds "Game ended due to … timing out" and ends the game for the opponent
  (`GameEndReason.Timeout`), or as a draw if the opponent's timer is counting down (running, or running out at that same
  moment) and they are 3 s or less from timing out, counting turn and main time (`ByoyomiTimer.isTimeoutDraw`, read
  before it stops their timer). Only in the setup's resource step are both players' timers running at once. In a best-of-three it first forfeits the set (`onBo3SetForfeit`), which is the
  best-of-three area's. A player with no main time left times out as soon as their turn time is gone, and a timer that has
  run out shows none left.
- *Pauses.* An undo request pauses the requester's timer while the opponent decides (`UndoConfirmationPrompt`), so the
  request gives no time back; the opponent can block requests after denying two. A cost-payment recovery rollback pauses
  the timer and resumes it (`Game.rollbackForCostPaymentRecovery`).
- *After the end.* `endGame` stops both timers, and `UiPrompt.startPlayerActionTimer` starts none while the game has
  ended, even if the players play on. Whether it has ended is game state, so an undo past the end lets the next prompt
  start them again. A stopped timer is off the clock even if its main time has run out. A game the lobby is done with
  is disposed of (`Lobby.replaceGame`, `Game.dispose`): its timers stop, it starts no new ones, and the lobby ignores a
  game that is no longer its own.

**The local security documents** (read 2026-11-08): V-29 and V-37 touch this area, and both were fixed in step d, by the
owner's decision. V-34's investigation could use the game driver this area builds. Nothing else in them concerns timers.

**Definition of done.** Every row below is covered, waived with a reason, or held; and a coverage run over
`server/game/core/actionTimer/` and the timer paths in `Game.ts`, `Player.ts`, `UiPrompt.ts`, `ActionWindow.ts`,
`UndoConfirmationPrompt.js` and `Lobby.ts` finds no unlisted gap. Every row is asserted on the wire: the timer fields in
each player's game state, the chat, and the winners.

| Row | Behaviour | Status |
|---|---|---|
| T1 | which games have timers: quick-match and public-lobby games with `actionTimersEnabled` on; not a private lobby, nor with the setting off (no running timer, full main time) | covered (`TimedGames`) |
| T2 | a player's turn time starts afresh when a prompt starts waiting on them, at each action, and for both players at the regroup phase's resource step (decided 2026-11-09), where the player without the initiative is not timed until the player with it has chosen (decided 2026-11-23; for the mulligan too, 2026-11-24); a player a prompt does not wait on has a stopped timer: the initiative choice (one player), the mulligan (the player with the initiative, then the other once they have chosen), the setup's resource step (both at once), an action, and a pass handing the timer over | covered (`ActionTimer`, *starting and stopping*) |
| T3 | the turn time running out starts the main time, and the game state is sent at that moment | covered (`ActionTimer`) |
| T4 | each new turn starts with full turn time; the main time keeps what is left, across actions, phases and rounds, plus the time each round's end gives back (row T16) | covered (`ActionTimer`) |
| T5 | the warnings at 30 s and 10 s of main time: the status, the chat alert and a state push; the status clears once the player is no longer spending main time | covered (`ActionTimer`, *warnings*) |
| T6 | the main time running out: the opponent wins, with the timeout alert, and both timers stop | covered (`ActionTimer`, *running out*), for a waiting opponent (including the player without the initiative in the mulligan) and for one whose timer is running |
| T7 | the draw rule (decided 2026-11-08): when a player's main time runs out, the game is a draw if the opponent's timer is running and the opponent is 3 s or less from running out too, counting turn and main time; otherwise the opponent wins: a waiting opponent however little time they have, and a running one more than 3 s from timing out, counting their turn time | covered (`ActionTimer`, *running out*): a waiting opponent with 2 s of main time, and a running one either side of the 3 s margin, through the setup's resource step. `ByoyomiTimer`'s unit spec (*the timeout draw rule*) has the same cases, and that the margin counts turn time, since without cards both timers always start together |
| T8 | both players running out at the same moment is a draw, and a timer that has run out shows no main time left | covered (`ActionTimer`, *running out*; `ByoyomiTimer` for the rule and the reading at the same instant) |
| T9 | an undo request pauses the requester's timer while the opponent's runs; if the opponent denies it the requester resumes where they were, and if they allow it no time comes back (the main time spent stays spent) | covered (`ActionTimerPauses`) |
| T10 | a cost-payment recovery rollback pauses and resumes the timer, so the undo it offers gives the player back none of the turn time they had used | covered (`ActionTimerPauses`, *the undo offered when a cost can no longer be paid*, on a timed scripted game with `CostPaymentRecovery`'s board; added in the follow-up below) |
| T11 | the end of a game (won, conceded, a player leaving, or a draw on time) stops both timers; a game that has ended sends no timer updates and times no one out, even if the players play on; a game ended by a concession, a player leaving or a player running out of time (including a draw on time) cannot be undone, even by an undo request allowed after the end (decided 2026-11-23); only after a base-damage end can an undo take the game back before its end, and then the timers pick back up (decided 2026-11-09) | covered: running out (`ActionTimer`); a concession, playing on, an undo request allowed after the requesting player has left or after the deciding player ran out of time, an undo requested after a player ran out of time, and the timers picking back up after an undo past a base-damage win, on a timed scripted game (`TimedGames`, *the end of a game*; the engine side, the game reopening, is in `UndoConfirmation`) |
| T12 | a player's messages do not change their timer (by design, decided 2026-11-08): chat, a click the prompt does not take, an option toggle, the client's automatic messages, a reconnect, and `resetActionTimer` while the client still sends it | covered (`ActionTimerPauses`, *a player's messages*, with a click on the opponent's base; the reconnect in `TimedGames`) |
| T13 | a reconnect does not reset the timer; a spectator is sent the same timer fields, as they stand when the spectator joins | covered (`TimedGames`) |
| T14 | shutdown cancels a live game's timers | covered (`GameServerScheduling`, row L5) |
| T15 | timers of a game the lobby is done with | fixed in step d (V-29), with no spec, by the owner's decision (2026-11-09) |
| T16 | the end of every round gives each player 10 s of main time back, never past the full 2 min, sent as `mainTimeGrant` (`{ round, seconds }`, where `seconds` is how far the main time shown went up) for the client to animate (decided 2026-11-17); an undo back before the end of a round keeps the time given, and playing through that end again gives no more; a game that has ended gives none, even if the players play on | covered (`RoundEndMainTime`; `ByoyomiTimer` for the cap, the seconds reported part way through a second, once per round, and a grant to a main time that is counting down; `SimpleActionTimer` for adding time to a running, paused or stopped timer) |

**Steps.**

- **a: ✅ done (2026-11-08).** The owner decided the open half of #11 (a player's messages do not affect the timer, so the
  check and `resetActionTimer` go) and the draw rule for #16 (row T7).
- **b: ✅ done (2026-11-09).** No production seam was needed: `startLiveGameAsync` (a public lobby by default) and
  `startQuickGameAsync` give timed games under `{ config: { actionTimersEnabled: true } }`. The test side:
  - a game driver on `TestClient`: `prompt` (the player's own prompt), `hand`, `clickButtonAsync(text)` (which names the
    buttons a prompt does have when the one asked for is missing or disabled), and `timerOf(player)` (a player's timer
    fields as the client reads them), so that specs do not dig through raw game state;
  - `harness.playThroughSetupAsync(player1, player2)`: plays a started game through setup to its first action (the flip's
    winner takes the initiative, both keep their hands, each resources the first two cards in hand) and returns the
    active and the waiting player. Passing into the regroup phase is `clickButtonAsync('Pass')` from each;
  - I-7's boundary helper, `TestScheduler.advanceToDeadlineAsync(ms, { justBefore, atDeadline })`;
  - `test/helpers/server/ActionTimerLimits.ts`: the 20 s turn time, the 120 s main time and the 30 s and 10 s warnings,
    written out rather than imported from `ByoyomiTimer`, so that changing one fails a spec (as the grace windows are;
    see *Decisions taken*);
  - the new `test/server/gamenode/timers/` area (with its bullet in `CLAUDE.md`). `ActionTimer` has its first two specs
    (rows T2 and T3, in part); `ActionTimerPauses` (T9, T10, T12) and `TimedGames` (T1, T11, T13) come with step c. The
    builder's and the driver's own specs are in `ServerTestHarness` (*playing a game*), and the clock helper's in
    `TestScheduler`;
  - a fragility-register row for the driver.

  Considered, not planned: a seam that lets a scripted test game run on the lobby's scheduler with real timers. It would
  cover T10 and help V-34; add it in step c only if a row needs it. It was added in the follow-up below.
- **c: ✅ done (2026-11-09).** 19 specs (835 → 854): `ActionTimer` filled out, and `ActionTimerPauses` and `TimedGames`
  added. Rows T7 (in part), T8 and T11 (in part) wait on open findings #16 and #18, each with a `TODO` where its specs
  belong. Each spec was checked against a deliberate break of the behaviour it pins (the state push when the turn time runs
  out, the pause on an undo request, the guard on a game that has ended). The step found open finding #18.
  *The coverage run* (2026-11-09, the same `c8` run as core's, over `server/game/core/actionTimer/` and the timer paths in
  `Game.ts`, `Player.ts`, `UiPrompt.ts`, `ActionWindow.ts`, `UndoConfirmationPrompt.js` and `Lobby.ts`) finds no
  unlisted gap. Every timer path in `UiPrompt` and `ActionWindow` runs. What does not:
  - *dead code* for step d: `Game.restartAllActionTimers` and the `restartIfRunning` methods; `timeRemainingSeconds` on
    `ByoyomiTimer` and `NoopActionTimer`, which nothing reads; and, with #11, `Player.checkPlayerTimeoutConditions`,
    `SimpleActionTimer`'s stop when `shouldFireHandler` refuses, and `Lobby.userTimeoutDisconnect`;
  - *waiting on a fix:* the draw in `onGameTimerExpired` and `endGame` (#16, rows T7 and T8);
  - *waived:* the pause in `rollbackForCostPaymentRecovery` (row T10); defensive returns (`SimpleActionTimer.pause` when
    not running and `resume` when not paused or already out, `ByoyomiTimer.start` pausing a main timer still running,
    `Player.onMainTimerWarning` given no alert, `NoopActionTimer`'s `pause` and `resume`);
  - *the best-of-three area's:* the set forfeit (`onBo3SetForfeit`) and what only the ready timer uses
    (`SimpleActionTimer.timeRemainingStatus` and its base `shouldFireHandler`).
- **d: ✅ done (2026-11-09)**; the history document records it. Each fix is its own commit, with the specs that were
  waiting on it, each run against the code before the change (and failing):
  - *Fixed:* #16 (the draw rule as decided, row T7; a timer that has run out shows none left, T8), #18 (no timer while the
    game has ended; the timers pick back up after an undo past the end, T11), and #17 with the server's part of #11 (the
    inactivity kick and the activity check are gone, with the tracking only the check used).
  - *Security fixes,* by the owner's decision: V-29 and V-37, each its own neutrally worded commit.
  - *Dead code removed:* `Game.restartAllActionTimers` and the `restartIfRunning` methods; `timeRemainingSeconds` on
    `IActionTimer`, `ByoyomiTimer` and `NoopActionTimer`; `totalTimeRemainingSeconds` (replaced by what the draw rule
    reads); and `SimpleActionTimer`'s `shouldFireHandler` hook, which only the activity check overrode.
  - *Still open:* #11's client part. forceteki-client stops sending `resetActionTimer` (the bug-report and player-report
    dialogs in `CurrentGameTab.tsx`) and drops its `inactiveDisconnect` handler, in one change (made on forceteki-client
    branch `ammayberry1/timer-cleanup`, 2026-11-09; it does not depend on the server's changes); once that has shipped,
    `Lobby.onGameMessage`'s no-op branch for `resetActionTimer` goes (until then, removing it would log an unknown-command
    warning for each one an older client sends).
  - *The coverage run*, repeated (2026-11-09): no unlisted gap. All of `GameActionTimer` and every timer path in
    `UiPrompt` run. What does not: V-29's guards in `Lobby` (no spec, by decision); defensive returns (as before, plus the
    guard in `sendTimerUpdatedGameStateToPlayers`, which no timer reaches any more, and `NoopActionTimer`'s
    `isCountingDown` and `msUntilTimeout`, which nothing reads for a timer that never runs out); the cost-payment pause
    (T10, waived); and the best-of-three area's paths. Added by the independent review: the guards in `Game` for a
    disposed game (V-29's too); fallbacks no case reaches (the `?? 0` in `msUntilTimeout` and `resumeMainTimer`,
    `timeRemainingMs`'s `null`, and the `?? MainTimeLimitSeconds` in `ByoyomiTimer.timeRemainingStatus`); `resume()`'s
    route into the timeout, which nothing reaches; and `UndoConfirmationPrompt`'s "Deny and Block Requests" branch, which
    is not a timer path. The warning handler's own state push is redundant (the alert pushes the state as well), which
    is why removing it fails no spec.
  - 854 → 861 non-game specs.
- **e: ✅ done (2026-11-09).** The independent review and the follow-up it led to are recorded in the history document:
  open findings #19 (fixed: a stopped timer whose main time had run out still counted as on the clock) and #20 (fixed, by
  the owner's decision: both players start the regroup phase's resource step with full turn time), #21 recorded for the
  best-of-three area, a game the lobby is done with starting no timers, a unit spec for the draw rule's turn time (with
  a behaviour-neutral seam), specs for what the review found unpinned, the layout of `TimedGames` and
  `ActionTimerPauses`, and fixes to this document and the history. 861 → 868 non-game specs.
- **Follow-up: the timed scripted game (2026-12-02).** Ahead of the undo area, which needs boards a game from its setup
  cannot reach. `harness.startScriptedGameAsync(setup, { undoMode, actionTimers })` starts a game on a board in the
  `setupTestAsync` schema, built as `start-test-game` builds one (`GameServer.startScriptedGameAsync`, split out of that
  route), played by two anonymous clients; with `actionTimers` its timers run on the lobby's scheduler and push the state
  as a live game's do. `TestClient.cardNamed` finds a card in hand or in play to click. Rows T10 and T11's last part are
  covered with it, each spec checked against a deliberate break (no pause around the recovery's rollback; the timer guard
  reading `finishedAt`, which an undo does not clear, instead of `isEnded`), so the pause in
  `rollbackForCostPaymentRecovery`, which the coverage runs above list as waived, now runs. 1308 → 1311 non-game specs.
- **What remains:** nothing of this area. The client part of #11 shipped (forceteki-client #881), and the server's no-op
  branch for `resetActionTimer` went in the protocol-surface area's step d (2026-11-30).
- **Not this area's:** the best-of-three ready and transition timers, and the set forfeit on a timeout (the best-of-three
  area).

### 3. Protocol surface — ✅ done

What a client may send the server over its socket, and what happens when it sends something wrong: the socket events,
the three command allowlists and how each channel treats a command it does not know or arguments it cannot use; and the
match configuration a client sends to `create-lobby` and `enter-queue`. Depends only on core. (The HTTP routes' own
behaviour stays with the areas that own them; the route manifest already covers who may call each. The contract with
forceteki-client is covered by separate work: see decision 3.)

**What the code does** (read on 2026-11-19, with a throwaway probe of the match configuration, since deleted):

- *Socket events.* `Lobby` registers `lobby` and `game` for a player and `lobby` alone for a spectator; `GameServer` registers
  `requeue` (quick lobbies) and `manualDisconnect`. The `Socket` wrapper (`server/socket.js`) also handled one event itself,
  until V-4's fix (2026-12-09; core's row C21). socket.io drops any other event.
- *The allowlists* (`Lobby`, `private static`, until step b moved them to `server/gamenode/SocketCommands.ts`): 14 lobby
  commands, 8 game commands, and `retransmitGameMessages` for a spectator. Since #3194 (merged 2026-11-24) a spectator's
  command is answered by its own method (`retransmitGameMessagesToSpectator`, which shows the log through
  `SpectatorView`), so the spectator list maps each command to its method. `onGameMessage` also took `resetActionTimer` before its allowlist check, as a no-op the client no longer sends (removed in step d)
  (forceteki-client #881).
- *A command the channel does not know:* a lobby command throws, so it is logged at error level; a game command is logged as
  a warning; a spectator's is ignored silently. The client is told nothing in each case.
- *Arguments a command cannot use:* commands check theirs with `Contract` (`rematch`'s mode, `updateSetting`'s name and
  type, …), so a bad argument throws, is logged at error level, and changes nothing; the client is told nothing, and a
  lobby command that throws sends no lobby state either. A game command whose engine method does nothing with arguments
  it cannot use still runs `game.continue()` and sends the game state. The engine's own checks on a prompt's arguments
  are not this area's.
- *Since step d (2026-11-30):* the sender of an unknown command, of arguments a command cannot use, or of a game command
  while the lobby has no game is sent the `commandRejected` event (decision 2), and the refusal is logged as a warning,
  on all three channels. A command refuses what a client sent by throwing `CommandRejectedError`
  (`rejectCommandUnless`); every other error is the server's own and is still logged as an error. `create-lobby` checks
  its fields and its own table of lobbies (`server/gamenode/MatchConfigurations.ts`, beside the queue's).
- *The client* (forceteki-client `main` @ `04142faa`, audited 2026-11-19) sends exactly the 14 lobby commands; it names six
  game commands (`cardClicked`, `chat`, `concede`, `menuButton`, `rollbackToSnapshot`, `toggleOptionSetting`) and sends the
  others (`perCardMenuButton`, `statefulPromptResults`) because the server's prompt data names them; and it emits the events
  `lobby`, `game`, `requeue` and `manualDisconnect`. For sign-in it relies on the HTTP sequence the account-auth work
  covers (`get-user`, a 401 with `ACCOUNT_NOT_FOUND`, `EMAIL_NOT_VERIFIED` or `SIGN_IN_AGAIN`, then `create-user` and
  `get-user` again) and the handshake fields (`auth.token`, whose claims include `emailVerified`; `query.user` only when
  anonymous). #3111 with forceteki-client #875, and #3168 with forceteki-client #892, changed both sides by hand, and nothing
  would have flagged a half-made change.
- *Captured states* (#3072) already pin the game messages a client sends for the prompts they cover (each control chain's
  `send`), but took the list of game commands from their own copy (`RecordedCommands` in `test/stateCaptures/StateCapture.ts`),
  a third copy of the allowlist beside `Lobby`'s and the client's, until step b derived it from the server's (P2).
- *Match configuration* (the probe; open finding #3, since resolved). `format` and `cardPool` are checked against their enums on both routes
  (400), and so is the matchmaking preference. `gamesToWinMode` is not: an unknown value gets a 500 from `create-lobby`, and
  a 200 from `enter-queue`, whose socket then connects and waits in a queue nobody else can join. Nothing checks that the
  fields fit together: Premier or Eternal with the unlimited card pool gets a 400 `invalidDeckData` (a `Contract` failure in
  deck validation, logged at error level); Open with the current pool, Open or Limited in the queue, and FauxSuns (which the
  client offers only in development) are accepted. The only statement of what is legal is the client's
  (`LobbyFormatConfigs` and `QueueFormatConfigs` in forceteki-client's `src/app/_constants/constants.ts`).
  - *Since #3210 (merged 2026-11-24; re-read and probed in step c, 2026-11-30):* `enter-queue` checks the three fields
    together against the server's own table of queues (`queueFormatConfigs` in `QueueHandler`, kept apart from the
    client's `QueueFormatConfigs`, as decision 1 has it), so any other combination, an unknown or missing
    `gamesToWinMode` included, gets a 400. (A Faux Suns lobby needed the `fauxSunsAccess` feature flag until the format went live for everyone.)
    `create-lobby` is unchanged: a missing or unknown `gamesToWinMode`, and a missing `lobbyName` or one that is not a
    string, each get a 500.

**The local security documents** (read 2026-11-19, again 2026-11-30) touch this area: V-4, V-7, V-8, V-9, V-10, V-11, V-12,
V-24, V-28, V-36, V-39, V-40 (found in step c) and V-41 (found in step e). The specs do not run a command where one of them
applies, so those rows stay held until its fix ships. V-40 and V-7 were fixed in the undo area's step e, by the owner's
decision, V-4, V-8, V-9, V-12, V-28, V-36 and V-41 on 2026-12-09, and V-10 on 2026-12-11, with their specs. Tracked
files cite them by number only.

**Definition of done.** Every row below is covered, waived with a reason, or held, and a coverage run over `Lobby`'s three
dispatchers, `server/socket.js` and the `create-lobby` and `enter-queue` handlers finds no unlisted gap. Every row is
asserted on the wire (what the sender and the others in the lobby receive), apart from P1 and P2, which check the code.

| Row | Behaviour | Status |
|---|---|---|
| P1 | every allowlisted name is a method of `Lobby` or `Game`, so a rename cannot silently disable a command | ✅ covered (step b) |
| P2 | one list of game commands: the captured states derive theirs from `GameCommand` (less chat) instead of keeping a copy | ✅ done (step b) |
| P3 | each lobby command reaches its method and takes effect, in a state in which the client sends it | ✅ covered: in `protocol/SocketCommands`, or the spec its table names for that command; `reportScreenResolution` waived (it only writes a log line, which no client sees). The parts held for V-8 and V-9 are covered since their fixes (2026-12-09): the refusals in `protocol/CommandRejections` (P7), and `startGameAsync` accepting a quick rematch in `protocol/SocketCommands`. The part held for V-10 is covered since its fix (2026-12-11): a deck over the copy limit is refused when it is chosen (`lobby/GameServerLobbyApi`, and the deck validator's copy-limit specs), so `updateDeck` cannot take one past it |
| P4 | each game command reaches the game and takes effect, in a state in which it is offered (since #3110 an action-window menu command is accepted only while its button is offered) | ✅ covered (step c; `toggleOptionSetting` since the undo area's step e). `cardClicked`, `concede` and `toggleOptionSetting` in `protocol/SocketCommands`; `chat`, `menuButton` and `rollbackToSnapshot` in the specs its table names; `perCardMenuButton` and `statefulPromptResults` by the engine's card specs, whose harness makes the same `Game` call `Lobby` makes with the client's arguments |
| P5 | a spectator's `retransmitGameMessages` is answered, and every other lobby or game command from a spectator changes nothing | ✅ covered: the answer in `protocol/SocketCommands`, the rest in `protocol/CommandRejections`, which sends each lobby command as a player's client would, so that one let through would take effect |
| P6 | a command a channel does not know changes nothing, on all three channels: the sender gets the rejection event (decision 2), nobody else is sent anything, and it is logged as a warning | ✅ covered (`protocol/CommandRejections`), including a command that is not a string. A spectator has no `game` channel, so socket.io drops a spectator's game command before any server code runs |
| P7 | a command with arguments it cannot use, or sent by a player who may not send it, changes nothing: the sender gets the rejection event, and it is logged as a warning | ✅ covered (`protocol/CommandRejections`), with these exceptions (decided 2026-11-30): chat and typing from a player who may not chat are dropped with a warning and no event, as the client already disables chat for them (`ChatPermissions`); a refused report is answered with its own `bugReportResult` or `playerReportResult` (`LobbyReports`); the best-of-three commands' state checks are still `Contract` failures, for that area. `requestRematch`, `rematch` and `startGameAsync` sent while a game is being played, or by a player who may not send them then, are covered since the fixes for V-8, V-9 and V-41 (2026-12-09). An undo the game refuses is the undo area's (U15, in `undo/`), as is a setting changed during a game (U19: the undo setting in `undo/`, the spectators setting here). Since the undo area's step e, `rollbackToSnapshot`'s settings that the game cannot use (its U21) and `toggleOptionSetting`'s arguments are rows here, checked before the game reads them (`GameCommandArguments.ts`); an undo naming another player, or to an action or a bookmark, is in `undo/` |
| P8 | the socket events: `requeue` and `manualDisconnect` (core's specs), an event the server does not register | ✅ covered (core), apart from an event the server does not register: waived, since socket.io drops it before any server code runs (the server has no catch-all listener), so a spec could only show that the fake socket does the same |
| P9 | the client contract: a change on one side that the other relies on fails CI | not this area's: covered by separate work on the captured states (decision 3) |
| P10 | each field `create-lobby` and `enter-queue` take is checked: `format`, `cardPool`, `gamesToWinMode`, the preference and the lobby name, with a 400 naming the field | ✅ covered (`protocol/MatchConfiguration`; the preference in `GameServerMatchmaking`). `enter-queue`'s `gamesToWinMode` is checked by its table of queues, whose 400 names no one field |
| P11 | the legal combinations, as the server's own table has them (decision 1): one spec per legal and illegal combination on each route | ✅ covered (`protocol/MatchConfiguration`, against decision 1's tables written out in the spec: every queue and lobby they list, and every other combination of format, card pool and best-of mode refused by each route), Faux Suns lobbies included |
| P12 | `resetActionTimer` is gone: the game channel treats it as any unknown command | ✅ done (step d; `protocol/CommandRejections`) |
| P13 | the wrapper's own event | ✅ covered (2026-12-09, V-4's fix: the wrapper handles no event of its own; `SocketConnectionRouting`, core's row C21) |
| P14 | the most characters a chat message may have (1,000, `maxChatMessageLength`), in the lobby and in a game, and the most commands a participant may send (100 within 10 s, `Lobby.CommandLimit`; past it the sender is told once, until a command of theirs is taken again) | ✅ covered (2026-12-09, the fixes for V-12 and V-28; `protocol/CommandRejections`) |
| P15 | a game command, or a request for the game log, sent while the lobby has no game changes nothing, and the sender gets the rejection event (`noGame`, decided 2026-11-30) | ✅ covered (`protocol/CommandRejections`). `reportScreenResolution` with no game is the exception: it answers a request made at a game's start, so it is dropped silently (decided 2026-11-30) |

**Decisions for the owner** (step a):

1. **Who owns the legal matrix — decided (2026-11-19): independent copies, for now.** The server keeps its own table of the
   legal combinations of format, card pool and games to win (`validateMatchConfiguration`) and refuses anything else with a
   400; the client keeps its own tables. Nothing shares or generates one from the other yet. Unless the owner says
   otherwise, the server's table starts as the client's does today: FauxSuns only on a development server, Open in lobbies
   only. *Since #3210 (2026-11-24):* the queue has such a table (`queueFormatConfigs` in `QueueHandler`), and Faux Suns
   lobbies are gated by the `fauxSunsAccess` feature flag rather than by the environment, so step d adds the lobby's table
   only, leaving Faux Suns to the flag. *Step d (2026-11-30):* both tables are in `server/gamenode/MatchConfigurations.ts`.
   The lobby's is the client's `LobbyFormatConfigs`, with Faux Suns listed (the flag decides who may use it) and, by the
   owner's decision of the same day, the next set's pool allowed for Premier and Eternal as their queues allow it, so that
   a preview season needs only the client's change. *Limited with the next set's pool, decided 2026-12-01:* listed in both
   tables all year, like Premier's and Eternal's, so that a preview season needs only the client's change (the client
   offered it until forceteki-client #912, and earlier for the Limited queue). Outside a preview, Limited's next-set pool
   has no set, so the table lets it through and deck validation refuses every deck with `invalidDeckData`; the owner
   accepted that, as the client offers the pool only during a preview. The other options were to list it only while a
   Limited set is in preview, or to change the server each preview season.
2. **What a client is told when it sends something the server cannot use — decided (2026-11-19): an error event to the
   sender**, even though the client shows nothing for it yet. A new event (its name settled in step b, such as
   `commandRejected`) carrying the command and a fixed reason code (an unknown command, or arguments it cannot use), never
   an internal error message. Logged as a warning on all three channels. No client change is needed first:
   socket.io-client (4.8) drops an event no listener is registered for, the client has no catch-all listener, and the name
   avoids `connection_error`, which the client does handle. *Settled in step d (2026-11-30):* the event is
   `commandRejected`, carrying `{ command, reason }` (`ICommandRejection` in `SocketCommands.ts`), with the command cut to
   64 characters and one of four reasons: `unknownCommand`, `invalidArguments`, `notAllowed` (the sender may not send it,
   or not now) and `noGame` (P15, by the owner's decision of the same day). An error of the server's own sends nothing and
   is still logged as an error.
3. **How the client contract stays current — decided (2026-11-19): not this area's.** The author of the captured states
   (#3072, forceteki-client #872) will extend them to cover it, as separate work. The captures already pin the game states
   the server sends and the game messages a client sends for the prompts they cover. A note sent to that author on
   2026-11-19 lists what they do not cover yet:
   - the lobby commands and the client's other events;
   - the server's events other than `gamestate`;
   - the HTTP exchanges, sign-in first;
   - the handshake fields;
   - a check on the server side, so that a server PR which breaks the client fails before a client run uses it.

   This area keeps no record of its own. P2 removed the captures' copy of the game commands.

**Steps.**

- **a: ✅ done (2026-11-19).** The owner took all three decisions.
- **b: ✅ done (2026-11-19).**
  - Production (behaviour-neutral): the command lists moved out of `Lobby` into `server/gamenode/SocketCommands.ts`. They
    are the enums `LobbyCommand` and `GameCommand`, rather than the read-only sets this step first planned (the repository
    prefers enums for a fixed set of strings), and the set `spectatorCommands`. `Lobby`'s three dispatchers check them.
  - The captured states derive `RecordedCommands` from `GameCommand` (P2), and `TestClient`'s typed commands name the
    enums.
  - The new `test/server/gamenode/protocol/` area (with its bullet in `CLAUDE.md`). `SocketCommandAllowlist` moved there
    as `SocketCommands`, which has:
    - P1's check;
    - a table with an entry for every command: its spec there, the spec elsewhere that covers it, or a pending spec for
      step c. A command added to the enums without an entry fails to compile;
    - "hello world" specs for one command per channel: `setReadyStatus`, `concede`, and a spectator's
      `retransmitGameMessages`;
    - the two specs of an unknown command that `SocketCommandAllowlist` had.

    That makes 9 specs and 11 pending, where the old file had 4 specs.
  - A fragility-register row for P1's check.

  Dropped: the client-contract record (P9), by decision 3.
- **c: ✅ done (2026-11-30),** after `main` @ `5626c6d93` was merged in (the history document records the merge).
  - *Production (behaviour-neutral):* `LobbySettingKeys` is exported from `Lobby`, so that `TestClient.updateSettingAsync`
    takes it rather than a string.
  - *`protocol/SocketCommands`* (9 → 17 specs, 1 pending): every command's entry is now a spec, a pointer to one, held, or
    waived. New: `rematch`, `requestRematch`, `updateDeck`, `updateSetting` and `cardClicked` taking effect; a spectator's
    every other command (and a server-internal name) changing nothing (P5, and P6's spectator channel); game commands and a
    request for the game log with no game (P15); and P1's check of the spectator handler names.
  - *`protocol/CommandArguments`* (10 specs, new; `CommandRejections` since step e): P7's first half, for each lobby
    command that checks its arguments.
  - *`protocol/MatchConfiguration`* (13 specs, new): P10's fields, and each of the nine queues matching two players (P11).
  - The new specs were checked against a deliberate break where one was meaningful: with the spectator dispatcher letting
    other commands through, the spectator spec fails (both players and the spectator are sent events).
  - *Found:* V-40 (in the local security document; rows P4 and P7 are held for it), and the lobby-name half
    of open finding #3. Main's merge brought open finding #22 (a flaky capture), which is not this area's.
  - *The coverage run* (2026-11-30, the same `c8` run as core's, over `Lobby`'s three dispatchers and its command methods,
    `SocketCommands.ts`, `server/socket.js` and the `create-lobby` and `enter-queue` handlers) finds no unlisted gap.
    `SocketCommands.ts`, `updateDeck`, `updateSetting`, `typingState`, `muteChat` and the retransmit methods are fully
    covered. What does not run:
    - *another area's check:* `create-lobby`'s profanity check on the lobby name (the accounts and settings area's, with
      the profanity filter); #3's 500s are a `Contract` failure and an exception, not uncovered lines of their own;
    - *dead code* for step d: `enter-queue`'s answer when `enterQueue` fails, since it always returns true;
    - *other areas':* `requestRematch` and `rematch` for best-of-three sets, a quick lobby's rematch and the conversion
      to best of three (the best-of-three and rematch area); a deck that cannot be resolved on either route (decks);
    - *held:* the wrapper's own event in `server/socket.js` (P13, V-4; removed with V-4's fix on 2026-12-09);
    - *waived:* defensive returns and catches (an event from a socket with no user, a spectator command that throws, a
      ready status from a user not in the lobby, the unknown-mode `Contract.fail`s after an enum check, `enter-queue`'s
      catch), logging (the slow-command logs, the socket error logs), and `reportScreenResolution`'s two early returns,
      which only decide what is logged.
- **d: ✅ done (2026-11-30)**; the history document records it. The owner committed it as one commit, "Prod fixes"
  (`9e26be59d`), rather than one per fix. The fixes:
  - *#3, the lobby half:* `create-lobby` refuses a missing or unknown best-of mode and a lobby name that is not a string
    with a 400, and checks the server's own table of lobbies, so Premier with the unlimited pool gets that 400 rather than
    `invalidDeckData` (P10, P11);
  - *the rejection event and warning-level logging* on all three channels, including P15's commands (P6, P7, P15);
  - *`resetActionTimer` removed* (P12, the last of #11), with `TestClient.resetActionTimerAsync`;
  - *dead code:* `enter-queue`'s answer when `enterQueue` fails.

  Each spec was run against a deliberate break of its fix and failed (no event sent, refusals logged as errors, the
  lobby checks removed). The coverage run, repeated, finds no unlisted gap; the only new uncovered lines are `Lobby`'s
  check that a game command names a method of `Game`, unreachable while P1 holds, and the refusal of a best-of-three
  rematch other than a new set, which is the best-of-three area's; `create-lobby`'s catch is waived as defensive, as
  `enter-queue`'s was. V-40 is not part of this step (the owner's call, like every security fix).
- **e: ✅ done (2026-11-30).** The independent review and the follow-up it led to are recorded in the history document.
  In short:
  - *Fixed:* a command that is not a string is now refused rather than logged as a server error; `updateDeck` uses
    `Deck`'s own check (`Deck.hasCopyIn`) and refuses a player with no deck.
  - *Specs:* P11 now checks both routes against decision 1's tables written out in the spec, with every other combination
    refused; `concedeBo3` is sent after a set's first game, where the client sends it. The refusals are now in one file,
    `protocol/CommandRejections` (it replaced `CommandArguments`), and `LobbySettingKeys` moved to `SocketCommands.ts`.
  - *Exceptions decided* for P7 and P15, and *the security text trimmed* to bare numbers.
  - *Checked, not a problem:* the review read the client as showing spectators a chat box. In a browser, a spectator saw
    none in a public or a private game, because a spectator is sent no lobby state during a game.
  - *Raised:* V-41, held privately.
  - *Follow-up:* Limited with the next set's pool (decision 1), done 2026-12-01 on its own branch.
- **What remains:** nothing held. P4's held command was covered in the undo area's step e; P13 and P14, and the parts of
  P3 and P7 held for V-8, V-9 and V-41, on 2026-12-09 with those fixes; P3's part held for V-10 on 2026-12-11.
- **Not this area's:** what each HTTP route does (its own area), the prompts' own argument checks and undo (area 4).

### 4. Undo in live games — ✅ done

How undo works through the server: the policy each lobby runs, what each player is shown of the undo they can make, the
request and its answer over the wire, the limits, and undo past the end of a game. The engine's rules for which rollbacks
need the opponent's approval (randomness, revealed information, the opponent's choices) are `test/scenarios/undo`'s, on
the engine harness; this area checks a representative of each through the server, not the rules themselves. Depends on
core and game timers (the timers' undo rows T9 to T11 stay there).

**What the code does** (read on 2026-12-02):

- *The policy.* `UndoMode` (`SnapshotManager`) is `Request` in public and quick lobbies and `Free` in private ones, set
  when the lobby is made; the owner's `requestUndo` setting (`Lobby.updateSetting`, a boolean, announced in the lobby
  chat, shown to the players as `settings.requestUndo` in the lobby state) switches it. The game takes the lobby's mode
  when it is built (`buildGameSettings`), so a change applies to the next game. Since step e the setting is accepted only
  in a private lobby with no game (decisions 1 and 2). `Game.setUndoConfirmationRequired`, which could change a running
  game, is called only by the engine's test harness, on a game it has just built (step a read it as never called; step d
  corrected that). Test games (`start-test-game`) run free undo, or request mode when their setup sets
  `enableConfirmationToUndo`, and the lobby reports the same mode (until step e the setup put the game in request mode
  while its lobby reported free undo). The server harness's scripted games take the mode as an option instead, and refuse
  a setup that sets it.
- *Free mode.* Every rollback happens at once, as often as the player likes (`UnlimitedUndoLimit`).
- *Request mode.* `Game.rollbackToSnapshot` asks for approval when the engine says the rollback needs it, when the player
  has used their one free undo of the game (`PerGameUndoLimit(1)`, per player), when the open prompt has shown the
  opponent a choice, or when the opponent has resolved an ability in this timepoint outside the player's own action.
  Otherwise the rollback happens at once and uses up the free undo. (Since step e an undo to the start of a phase always
  asks, and while a request is open neither player's undo is accepted.)
- *The request.* The chat says "{0} has requested to undo", and `UndoConfirmationPrompt` asks the opponent "Your opponent
  would like to undo …" with Allow and Deny, and, once that opponent has denied two requests, Deny and Block Requests.
  Allowing rolls back ("{0} has rolled back to …"); denying says so in the chat; blocking stops all further requests from
  that player for the rest of the game. While the prompt is open, the requester's timer is paused (the game-timer area's
  T9).
- *What each player is shown* (`Player.buildAvailableSnapshotsState`, in their game state as `availableSnapshots`): their
  quick undo's state (`QuickUndoAvailableState`: none to undo, free, request, blocked, or waiting on a request), and the
  number of action and phase snapshots. (Since step e, also `phaseSnapshotsAvailable`: the same state for an undo to the
  start of each phase, worked out by the rules `rollbackToSnapshot` applies; a client enables an undo button only on
  free or request. Open finding #24.) The client's undo button (`ChatDrawer`) sends `rollbackToSnapshot` with
  `{ type: 'quick' }`; its "Advanced Undo" (`CurrentGameTab`, private lobbies only) sends `{ type: 'phase', phaseName }`
  for the start of the action or regroup phase. The game state's `undoEnabled` says whether undo is on at all.
- *Bookkeeping that survives a rollback:* the free undo used, the opponent's denials and the block are plain fields, not
  game state, so an undo neither gives back a free undo nor lifts a block.
- *The end of a game.* A game ended by its rules (a base defeated) can be undone past its end: the rollback reports it and
  `Lobby.handleUndoGameEnd` reverts the win history the players are shown (best of one: the last winner; best of three:
  the game's result, the set's end, and the transition timer). A game ended by a concession, a player leaving or a
  timeout cannot be undone (#3197, `isUndoBlockedByGameEnd`): the players are shown no undo, and a request still open
  then cannot be allowed. Stats after such an undo are the stats area's; open finding #21 is the best-of-three area's.
- *A refused undo* (nothing to undo, blocked, the game over) returns false inside the engine: the sender is told nothing,
  and the game state is sent again as after any game command. (Since step d the sender gets the rejection event and
  nothing is sent again; see U15. Since step e `Game.rollbackToSnapshot` returns an `UndoOutcome`, so a rollback that
  fails is told apart from a refusal and still sends the players what the game restored, and `Lobby` refuses settings
  the game cannot use, that name another player, or that name an action or a bookmark, before the game reads them; see
  U12 and U21.)
- *Specs before this area* (2026-12-02): the engine's rules in `test/scenarios/undo` (confirmation, limits, snapshot
  types, cost-payment recovery). Through the server only the timer specs undid anything (`ActionTimerPauses`,
  `TimedGames`, `RoundEndMainTime`, with the quick undo at the first action, and since the game-timer follow-up two on a
  scripted game: the cost-payment recovery's undo, and an undo past a base-damage win).

**The local security documents** (read 2026-12-02) touch this area: V-7, V-34, V-37 (fixed in the game-timer area) and
V-42 (found in step a), V-44 and V-45 (found in step c), and V-46 and V-48 (found in step e's two reviews). By the
owner's decision, V-7, V-42, V-44, V-45, V-46 and V-48 are fixed in this area (step e), as is the protocol area's V-40;
V-34 is still open. Tracked files cite them by number only.

**Definition of done.** Every row below is covered, waived with a reason, or held, and a coverage run over the undo paths
in `Game.ts`, `Player.ts`, `UndoConfirmationPrompt.js`, `UndoLimit.ts` and `Lobby.ts` (`updateSetting`'s undo setting,
`handleUndoGameEnd`) finds no unlisted gap. Every row is asserted on the wire.

| Row | Behaviour | Status |
|---|---|---|
| U1 | each kind of lobby starts with its policy (request in public and quick lobbies, free in private ones), shown to the players as `settings.requestUndo`, and a rematch keeps it | covered (`UndoPolicy`, *the policy each kind of lobby starts with*; a rematch keeping it in *the owner's setting*, for a private lobby set to request mode, and in `UndoRequests`' *comes back in each new game*, for a public lobby) |
| U2 | the owner's `requestUndo` setting sets the policy of the lobby's next game, in a private lobby with no game (decisions 1 and 2), as the players are shown it and the lobby chat announces it | covered (`UndoPolicy`, *the owner's setting*: on, and off again, in a private lobby, and carried over to a rematch) |
| U3 | free mode: each quick undo rolls back at once, as often as the player likes, with the chat line | covered (`UndoPolicy`, *free undo*) |
| U4 | request mode: a player's first undo that needs no approval rolls back at once; after it, each needs the opponent's approval; each player has their own; a new game gives each a new one | covered (`UndoRequests`, *a player's free undo*; the request once it is used in *the request*) |
| U5 | request mode: an undo the engine says needs approval is a request even when it would be the player's first, one representative through the server (the engine's rules are `test/scenarios/undo`'s) | covered (`UndoRequests`, *the request*: the first undo at a live game's first action, which reaches back into the setup) |
| U6 | the request: the chat line, the opponent's prompt and its buttons, and what each player is shown meanwhile (`waitingForConfirmation`) | covered (`UndoRequests`, *the request*) |
| U7 | allowing rolls the game back, as both players see it, with the chat line; denying changes nothing but the chat line | covered (`UndoRequests`, *the request*) |
| U8 | after two denials the opponent is offered Deny and Block Requests, and not after one; once blocked, the requester is shown `undoRequestsBlocked` and their requests are refused, for the rest of the game, an undo included | covered (`UndoRequests`, *blocking requests*; the request after one denial since step e's second review) |
| U9 | one request at a time: a request while one is open is refused (`notAllowed`), changing nothing, and the opponent is asked once | covered (`UndoRequests`, *the request*), step e |
| U10 | what each player is shown of the undo they can make (`availableSnapshots`), through each `QuickUndoAvailableState`, and `undoEnabled` | covered (each state in request mode in `UndoRequests`, *what each player is shown of their undo*, for the quick undo and, since step e, for an undo to the start of a phase; the counts, and both kinds free, in `UndoPolicy`, *free undo*; none after a concession in `UndoPastTheEnd`; `undoEnabled` is true in every game, since no lobby runs with undo off) |
| U11 | free mode: the start of the action or regroup phase ("Advanced Undo") rolls back at once | covered (`UndoPolicy`, *free undo*, with the round each chat line names: open finding #23, fixed in step d) |
| U12 | request mode: an undo to the start of a phase ("Advanced Undo", which the client offers in a private lobby) asks the opponent, even as the player's first undo, and rolls back once allowed; an undo to an earlier action or a bookmark, which no client sends, is refused (`notAllowed`) in any mode, changing nothing and leaving the free undo unused | covered (`UndoRequests`: the phase in *the request*, the others in *an undo the server refuses in any state*), step e. The game refuses a bookmark too (there is none to go back to), so the server's own refusal of it is defence in depth that no spec can single out. The game-timer area's `RoundEndMainTime`, which goes back two rounds with a phase undo, now has the opponent allow it |
| U13 | undo past the end of a game ended by its rules: the game goes on, and the win history the players are shown reverts (best of one and best of three) | covered for best of one (`UndoPastTheEnd`; the timers picking back up are T11's, in `TimedGames`); best of three is covered by the best-of-three area's row S17, on scripted set games |
| U14 | after a concession, a player leaving or a timeout: no undo is shown, a request is refused, and one already open cannot be allowed | covered for a concession, all three (`UndoPastTheEnd`, *after a concession*); for a timeout and a player leaving, that a request already open cannot be allowed (`TimedGames`). The other two halves are waived for those endings: they rest on the same check (`isUndoBlockedByGameEnd`), whose clause for each ending is caught by that spec |
| U15 | a refused undo (nothing to undo, requests blocked, a request already open, the game over) changes nothing for anyone, and the sender gets the rejection event, `notAllowed` (decision 3); an undo with nothing to undo neither asks the opponent nor uses the free undo | covered (`UndoRequests`: nothing to undo in *a player's free undo*, requests blocked in *blocking requests*, a request already open in *the request* (U9 and U20); `UndoPastTheEnd`: the game over, in *after a concession*), with step d's fix; since step e each checks what both players are sent |
| U16 | the timers during an undo request and after an undo | covered (the game-timer area's T9 to T11) |
| U17 | held for a security item | held (V-34) |
| U18 | the undo setting is refused with `notAllowed` in a public lobby and to either player of a quick match, whose games keep request mode (decision 1) | covered (`UndoPolicy`, *the owner's setting*), step e |
| U19 | `updateSetting` is refused with `notAllowed` while the lobby has a game, even one that has ended (it can be undone past its end, in the mode it started with), and accepted again once a rematch or the set's next game has replaced it, so the lobby state never reports a setting the game does not have (decision 2; the client offers the settings only in a private lobby before its game) | covered, with step d's fix and step e's: the undo setting in `UndoPolicy` (*the owner's setting*), the spectators setting in `protocol/CommandRejections` |
| U20 | while a request is open, the opponent's own undo is refused (`notAllowed`), changing nothing, and the request stays open to be answered | covered (`UndoRequests`, *the request*), step e |
| U21 | an undo whose settings the game cannot use (not an object, an unknown snapshot type or phase, no player named, a phase offset that is not a whole number, is ahead of the present or reaches past the history the game keeps) is refused with `invalidArguments`, and one naming another player with `notAllowed`, changing nothing | covered (step e): the first in `protocol/CommandRejections` (P7's table), the second in `UndoRequests` (*an undo the server refuses in any state*) |

**Decisions for the owner** (step a):

1. **Whether the owner of a public custom lobby may turn undo confirmation off — decided (2026-12-02): yes; re-decided
   (2026-12-08): no.** The first decision rested on the client offering the setting in any custom lobby. It does not: its
   Game Settings block (`DeckSelectionCard`) is shown only in a private lobby, and has been since forceteki-client #596
   (2025-12-17). The owner then chose to refuse both settings outside a private lobby, with `notAllowed`, so a public
   lobby and a quick match keep the policy they were made with (U18, step e).
2. **Whether `updateSetting` is refused while a game is running — decided (2026-12-02): refused**, with `notAllowed`,
   until the game is over. A change then would not reach the running game, only the next one, while the lobby state
   reported it at once. The client offers the settings only in the pre-game lobby (its in-game tab says so), so it
   loses nothing. *Applied in step d to both settings* (confirmed by the owner, 2026-12-07): the client changes either
   only in a private lobby's pre-game screen (`DeckSelectionCard`, on the `SetUp` screen, while neither player is
   ready), and in a game shows the spectators setting read-only. The lobby area's `SpectatorConnections` spec, which
   turned spectators off during a game, now does it between a rematch's games. *Narrowed in step e* (the owner's
   decision, 2026-12-08): refused while the lobby has a game at all, so not after a game has ended either. A game ended
   by its rules can be undone past its end and played on, in the mode it started with; a rematch or the set's next game
   replaces it with none. `Game.setUndoConfirmationRequired` stays: step c's coverage run, over the non-game specs only,
   took it for unused, but the engine's test harness calls it (`enableConfirmationToUndo`).
3. **Whether a refused undo gets the rejection event — decided (2026-12-02): yes**, `notAllowed` (the protocol-surface
   area's decision 2): nothing to undo, requests blocked, a request already open, or the game over. The client's button
   is disabled in each, so such a command is a race or a modified client. *The exception, found in step e:* a private
   lobby's "Advanced Undo" buttons, which `CurrentGameTab` disables only on a snapshot count of 0, stay enabled after a
   concession, a timeout or a player leaving (the server then sends no counts), and, in a private lobby set to request
   mode, while a request is open and once the player's requests are blocked (the counts are sent as usual). A click gets
   the rejection event, which the client does not listen for, so the player sees nothing happen. *The owner's decision
   (2026-12-08):* a state per phase. The server sends `availableSnapshots.phaseSnapshotsAvailable`, with the quick
   undo's states, and the client enables a button only on free or request (open finding #24; the client's half is a
   forceteki-client PR).

**Steps.**

- **a: ✅ done (2026-12-02).** The owner took the three decisions. The step found V-42, held privately, which the owner
  acknowledged.
- **b: ✅ done (2026-12-02).**
  - *A scripted game over the wire:* `harness.startScriptedGameAsync(setup, { undoMode, actionTimers })` builds a lobby's
    game from a board in the `setupTestAsync` schema, as `start-test-game` does from a file, played by two new anonymous
    clients over real sockets. It was written in this step and merged first, with action timers added, as the game-timer
    area's follow-up (#3232, which the history records): `GameServer.startScriptedGameAsync` (`protected`), which
    `start-test-game` now calls, and `IScriptedGameOptions` (`Lobby.ts`). With it, a test game's lobby reports the undo
    mode its game runs (it used to report request mode while the game ran free undo), unless the setup sets
    `enableConfirmationToUndo`, which step e found and fixed.
  - *Production (behaviour-neutral), this area's own:*
    - `IAvailableSnapshotsState` (`SnapshotInterfaces.ts`) types what a player is shown of their undo.
    - `UndoRequestAnswer` (`Constants.ts`) names the undo prompt's three buttons, which `UndoConfirmationPrompt` now uses.
  - *The driver:* `TestClient.phaseUndoAsync(phaseName)` ("Advanced Undo"), `answerUndoRequestAsync(answer)`, and the
    `availableUndo` reader.
  - *Specs:* the new `undo/` area (with its bullet in `CLAUDE.md`): `UndoRequests` (a free first undo; a request that the
    opponent allows) and `UndoPolicy` (the policy a public and a private lobby start with); the scripted game's own spec
    in `ServerTestHarness` checks the free undo it runs by default.
  - The undo specs added to the scripted game's fragility-register row.
- **c: ✅ done (2026-12-07).** Merged with `main` first (#3232, the timed scripted game, replaced this branch's early
  copy of it).
  - *Specs:* `UndoPolicy` (U1 to U3, U11), `UndoRequests` (U4 to U8, U10) and the new `UndoPastTheEnd` (U13 for best of
    one, and U14's concession): 23 undo specs. `TODO`s mark U15 and U19 (step d) and open finding #23.
  - *Harness:* `startLobbyGameAsync(lobby)` (split out of `startLiveGameAsync`, for a spec that changes a lobby setting
    before its game), `playThroughSetupAsync`'s third argument (the player to give the initiative to, for a spec that
    needs the same player first in two games), and `TestClient.unitsInPlayOf`, each with its spec in `ServerTestHarness`.
  - *Deliberate breaks:* fourteen, each failing at least one spec: every lobby in free mode; a rematch resetting the
    policy; the owner's setting ignored; free mode asking for approval; the free undo never used up; no waiting state
    while a request is open; no denial line; Deny and Block only after three denials; a blocked player still asking; the
    current action counted in the history; the win history not reverted; and each of the three guards on a game ended
    by a concession (the undo shown, a request made, an open request allowed). The free undo coming back in a new game
    has no break of its own: the limit belongs to the game, and each game is new.
  - *Found:* open finding #23 (the round the chat names after an undo to the start of the regroup phase); V-44 and V-45,
    held privately (rows U20 and U9), which the owner is asked to acknowledge; and that an undo with nothing to undo,
    once the free undo is spent, still asks the opponent (row U15, step d's fix). U13's best-of-three half went to the
    best-of-three area.
  - *The coverage run* (2026-12-07, the same `c8` run as core's, 1416 non-game specs) over the undo paths in `Game.ts`,
    `Player.ts`, `UndoConfirmationPrompt.js`, `UndoLimit.ts` and `Lobby.ts` finds no unlisted gap. Every line of
    `UndoConfirmationPrompt`, `updateSetting` and `confirmationRequiredForRollback` runs. What does not:
    - *dead code* for step d: `Game.setUndoConfirmationRequired` (decision 2), and `UndoLimit`'s `reset` and
      `isPerGameLimit`, which nothing calls;
    - *held:* the manual and action snapshot types, and the request message for a phase undo ("to the start of …"),
      which only a rollback other than the quick undo in request mode reaches (U12, V-7);
    - *step d's:* a rollback that finds nothing to undo (U15);
    - *the engine's:* the quick undo's "current action" wording (an undo from within the player's own action, before
      it completes), and `takeManualSnapshot` (the engine harness's bookmarks);
    - *unreachable through the server:* undo off (no lobby runs with it), so `availableSnapshots` is never `null`;
    - *the best-of-three area's:* `handleUndoGameEnd`'s best-of-three branch;
    - *defensive:* the unknown snapshot type and games-to-win mode, the rollback's `catch`, and its logging outside
      tests. (Step e: any client reaches the unknown snapshot type, which the server now refuses before the game sees
      it, U21.)
  - 1394 → 1416 non-game specs (the count after the merge with `main`).
- **d: ✅ done (2026-12-07)**; the history document records it. The fixes went in one commit with step c's specs, since
  they share files; each fix's specs were run against the code before its change (and failed):
  - *U15 (decision 3):* `Game.rollbackToSnapshot` refuses an undo with nothing to undo before deciding whether to ask
    (the new `ICanRollBackResult.snapshot`, the snapshot the rollback would go back to, is `null`), so the opponent is
    not asked to allow it and the free undo is not touched. Step c had it asking once the free undo was spent; it asked
    from the first undo, since a missing snapshot counted as needing approval. `Lobby.onGameMessage` sends the sender
    the rejection event, `notAllowed`, when the game refuses an undo (it returns `false`), and no game state after it.
    Three specs: without the event, all three fail; without the early refusal, the nothing-to-undo one.
  - *U19 (decision 2):* `updateSetting` refuses both settings while the lobby's game has not ended. Two specs, one per
    setting; `SpectatorConnections`, which turned spectators off during a game, now does it between a rematch's games
    (decision 2's note).
  - *Open finding #23:* the chat line for an undo to the start of a phase names the round of the snapshot it goes back
    to. `UndoPolicy`'s regroup-phase spec asserts it; it read "(round 2)" before.
  - *Dead code removed:* `UndoLimit`'s `reset` and `isPerGameLimit`. `Game.setUndoConfirmationRequired` and
    `SnapshotManager`'s counterpart stay, as the engine's test harness calls them (decision 2's note); a comment on the
    method now says so.
  - *Security fixes* are the owner's, in their own PRs.
  - *The coverage run, repeated* (2026-12-07, 1418 non-game specs, now also over `onGameMessage` and
    `getRollbackInformation`), finds no unlisted gap. The refusals it added all run. Changes from step c's list:
    - `setUndoConfirmationRequired` moves from *dead code* to *the engine harness's*;
    - step c's *a rollback that finds nothing to undo* is now refused before the rollback, so what is left of it (a
      rollback that fails although its snapshot was found) is *defensive*;
    - *unreachable:* `UnlimitedUndoLimit.hasReachedLimit`, which nothing asks, since a game outside request mode never
      checks its limit (step c missed it);
    - *not sent by the client:* a phase undo with no snapshot of that phase (`CurrentGameTab` disables the button);
    - *held (V-7),* with the snapshot types already listed: one branch of the internal rollback.
  - The engine's undo scenarios (`test/scenarios/undo`, 207 specs) pass. 1416 → 1419 non-game specs.
- **e: ✅ done (2026-12-08).** The independent review and the follow-up it led to are recorded in the history document.
  In short:
  - *Fixed:*
    - since step d, a rollback that failed was handled as a refusal, so the players were sent neither what the game
      restored nor its error alert; `Game.rollbackToSnapshot` now returns an `UndoOutcome`, and a failure is sent as
      before step d;
    - a scripted game's setup could put the game in request mode while its lobby reported free undo;
    - in request mode an undo to the start of a phase ("Advanced Undo") now always asks the opponent, and an undo to an
      earlier action or a bookmark, which no client sends, is refused (U12);
    - one undo request at a time: while one is open, neither player's undo is accepted until it is answered (U9, U20).
  - *Re-decided by the owner:* decision 1 (the settings in private lobbies only, U18) and decision 2 (refused while the
    lobby has a game at all, U19).
  - *Added:* the arguments of `rollbackToSnapshot` (U21) and `toggleOptionSetting` (P4, P7) are checked before the game
    reads them (`GameCommandArguments.ts`).
  - *Security items fixed in this area*, by the owner's decision, rather than in PRs of their own: V-42, V-46 and V-48
    (raised by the two reviews), and V-7, V-44, V-45 and the protocol area's V-40 (from the scan of the local security
    documents before the PR, decided 2026-12-08).
  - *Specs:* a rematch that switched to free undo, and a refusal that sent state, each passed every spec; both are now
    caught. The setting's specs follow the new decisions, with a quick match before its game (the new
    `harness.matchQuickLobbyAsync`). U21's rows join P7's table, with two for `toggleOptionSetting`, whose P4 spec is
    no longer held. `RoundEndMainTime`'s undo across several rounds, a phase undo in a public game, is now allowed by
    the opponent.
  - *Coverage list:* the unknown snapshot type is no longer *defensive* (U21), and the new `UndoOutcome.Failed` path is
    (a restore that throws, which nothing can make happen through the server). What steps c and d listed as *held
    (V-7)* is no longer held: the phase undo's request message runs, and the action and bookmark types are refused
    before the game sees them (U12), so only the engine reaches the game's branches for them.
  - *Decision 3's exception:* "Advanced Undo" after a game ended by a concession, a timeout or a player leaving, and in
    request mode while a request is open or once the player's requests are blocked (open finding #24).
  - *A second review* (2026-12-08), of the branch with the first review's follow-up, found no regression. What it led to:
    - *Specs:* the Deny and Block threshold from below (U8), a phase offset ahead of the present (U21);
    - *test games* honour a setup's `enableConfirmationToUndo` again, as the lobby's mode (the owner's decision), and the
      server harness refuses a setup that sets it;
    - *the production log* of a successful rollback no longer carries the boards before and after it, or the client's
      settings beyond their type (the owner's decision);
    - *shared steps:* `test/helpers/server/UndoSteps.ts`, `TestClient.playFromHandAsync` and `gameChatLines` replace
      copies in each spec file; the free-mode counts spec moved to `UndoPolicy`, and the refusals no state allows have a
      describe of their own;
    - *documents:* U14's claim narrowed (with a waiver), the fragility register, open finding #24, and the policy for
      security fixes in this project's PRs (the owner may roll them into one commit);
    - *open finding #24's contract* (the owner's choice): the server sends what an undo to the start of each phase
      would do (`phaseSnapshotsAvailable`), from the same rule `rollbackToSnapshot` now shares with it (U10).
- **What remains:** the held row (U17), and open finding #24's client half.
- **Not this area's:** the engine's rules for which rollbacks need approval (`test/scenarios/undo`), the timers (game
  timers), stats after an undo (stats), undo past the end of a best-of-three game (U13's other half) and open finding #21
  (best of three).

### 5. The database layer — step a

Server specs run over `FakeDynamoDbService`, which re-implements each `DynamoDBService` method rather than wrapping it.
#3134 made a start on the real side: `DynamoDBService.spec.ts` checks how the service builds the items it writes, and how
it reads decks, against a document client that records each command it is sent. The rest is this area's: the other reads,
queries and paging, conditional writes beyond those, and whether the fake still matches the real service.

- **Bringing `DynamoDBService.spec.ts` into line.** It was written before this area was planned, as a unit spec of the
  real service alone. The contract suite should take it over: its expectations run against the fake as well, so the two
  cannot drift; and its assertions on the exact commands sent (update expressions, placeholder names) are a coupling the
  fragility register lists until step a decides which of them are the contract.

- **A contract suite:** one set of specs per service method, run against both the fake and the real `DynamoDBService`, as
  the socket.io drift guard does for the transport. Step a decides how the real one runs: on #3134's recording document
  client, extended to answer from in-memory tables (no network), or against DynamoDB Local in CI.
- **Migrations:** the scripts in `scripts/migration` rewrite production data, and only `usernameBlockMigration` has a
  spec. Each gets one over the same set-up: what it changes, what it leaves alone, and that running it again changes
  nothing.
- The decks area builds on it (the deck tables it adds to the fake should match the real service); stats, accounts and
  settings, cosmetics, and reports and moderation, all database-backed, gain from it too.
- The local security documents touch this area (V-19, V-23, both fixed); step a starts from them.

### 6. Decks — step a

- **The rest of the fake's deck tables** for `DeckService`. #3134 added the ones saving and renaming a deck use
  (`saveDeckAsync`, `getDeckByLinkAsync`, `updateDeckNameAsync`); the other deck routes' signed-in paths still answer 500
  in the suite. The stats area needs them too.
- **I-3, the deck-fetcher seam** (see the backlog), which unblocks deck-link resolution.
- **Bringing #3134's deck specs into line.** `SaveDeck` and `RenameDeck` (in `account/`) cover saving a deck (what is
  stored, a name cut to 200 characters, a second save of the same link, malformed decks) and renaming one, through
  `TestClient.saveDeckAsync` and `renameDeckAsync`. They were written before this area was planned. To fit the suite:
  - a header on each file saying what it covers (and, once this area has a definition of done, which rows);
  - one shared saved-deck fixture, like `CosmeticFixtures`, instead of the three copies of `sampleDeck` (the third is in
    `DynamoDBService.spec.ts`);
  - a note on the save spec that posts a raw body, as `RenameDeck` has, that no real client sends it;
  - the spy on the fake's `saveDeckAsync` in the fragility register (listed now);
  - the layout decision: keep them in `account/`, as `CLAUDE.md` says for a user's decks, or give this area a directory.
  Renaming another user's deck is not covered.
- **Deck management.** *Left,* beyond saving and renaming: reading, deleting and favouriting decks, deck-link resolution across the supported sources, and validation failures surfaced to the client. Needs I-1 and I-3.
- **Deck gates.** `change-deck` legality and the start-time deck-size check. (The identity gate on `change-deck`
  is covered by `AnonymousIdentity`; `TestClient.changeDeckAsync` already exists.) Since the best-of-three area's step d,
  `updateDeck` is refused from a ready player and in a matched lobby before its first game, and a player readies only
  with a deck that can start a game. `change-deck` is refused from a ready player too (since the review of that area's
  PR), so a player with a deck reaches the start-time check only with one that can start a game. In a matched lobby before
  its first game `change-deck` still takes a new deck, which must be fully legal; whether it should follow `updateDeck`
  there is for this area's step a. `SpectatorIdentity`'s *names a
  player whose deck is too small to start* reaches that check with a guest who has no deck: its `updateDeck` is refused
  (`the sender has no deck`), so the deck it means to shrink is never there.
- The deck checks found by core's coverage run: `change-deck` refusing a deck that cannot be resolved or applied, and the
  deck resolution in `create-lobby` and `enter-queue`.

### 7. Stats — step a

**Stats** — a game is ended with `TestClient.concedeAsync`:

- External: SWUStats / SWUBase game-result payloads through `FakeHttpClient` (handler-level token flows
  are covered); `LoggedInOnly` / `SavedDecksOnly` skips. `DeckService` is DB-backed, so it also needs I-1.
- Internal: `statsSubmitNotification` payloads, including the repeated-send path
  (`Lobby.sendStatsMessageToUser`).
- SWUBase card metrics: the per-card play and attack statistics sent with each result (`GameStatisticsTracker`,
  `SwuBaseHandler.buildCardMetricsForPlayer`).

The fake's remaining deck tables come first (the decks area adds them).

### 8. Reports and moderation — step a

- **I-2, the Discord dispatcher seam** (see the backlog), which unblocks the report scenarios and retires the suite's last
  `as any`.
- **Moderation.** *Done:* submitting and cancelling mod actions at service level
  (`ModActionSubmissionHandler`, `UsernameModerationFlow`, schema and migration specs); mute enforcement in
  chat for mod-action mutes (`ChatPermissions`, now over the fake DB and the real
  `ModActionService`); who may call each `/api/mod/*`, cosmetics and server-settings route, and what each role
  satisfies (`RouteAuthManifest`, `RoleAuthorization`). *Left:* what those routes *do* for a caller who is let in
  (`submit-action`, `cancel-action`, `find-user` beyond a lookup), moderation state reaching the client
  (`/api/get-user`; only the time left on a mod-action mute is covered, in `GameServerUserApi`), and the three "seen" acknowledgement routes. Needs only the fake DB, which exists now.
- **Reports** *(new)*. *Done:* the logged-in-only rule (`LobbyReports`). *Left:* the "disable reporting"
  moderator action from #2994 (**no tests at all**); the existing success spec runs without a mod service, so it never
  evaluates the restriction (see *Merged since Phase 2.5* in the history document); Discord delivery failure → `success: false`; and the
  `reportedBugs` counter and in-game alert after a successful bug report. Needs I-1 and I-2.

### 9. Best-of-three and rematch — ✅ done

What happens between a lobby's games. A best-of-three set, from its first game to its result: the score, the confirmation
to go on, the sideboarding window and its ready timer, the timed move to the next game, a concession, the set forfeited
on a timeout, and a player leaving. A rematch in each mode: who asks, who accepts, what the lobby becomes, and who chooses
the initiative next. Depends on core and game timers. The timers within a game are the game-timer area's, apart from the
forfeit of the set.

**What the code does** (read on 2026-12-13; `Lobby.ts` unless named):

- *The win history.* Best of one keeps the last winner (`lastWinnerId`), and `deckChangedSinceLastGame`, which only picks
  the next first player. Best of three keeps `currentGameNumber`, `winnerIdsInOrder`, `setEndResult` and `playerNames`
  (recorded as game 1 starts). Each player's lobby state carries `winHistory`; for a set that is the game number,
  `winsPerPlayer` (every player of the set, at 0 or more) and `setEndResult`, sent as `wonTwoGames` whenever a player has
  two wins, whatever is stored. Alongside it come `hasConfirmedNextGame` and `sideboardTimeoutStatus` (the ready timer's
  warning state). `recordGameResult` keeps each game's result: a draw when the game has two winners, and in a set a game
  with no winner is a `Contract` failure. The stored `setEndResult` (`concede`, `onePlayerLobbyTimeout`,
  `bothPlayersLobbyTimeout` or `wonTwoGames`) is written by a concession, by the ready timer, and by `isBo3SetComplete`,
  which records two wins only when something calls it: `isMatchComplete` (which lets a player leave for another lobby or
  the queue, core's row B3), and `handleGameEnd`, in a timed set only. Since step d a set's result, once stored, is
  final; the game that gives a player their second win stores `wonTwoGames` as it ends, timed or not
  (`recordBo3SetWonOnTwoWins`, in place of `isBo3SetComplete`), and `isMatchComplete` only reads; and
  `bothPlayersLobbyTimeout` is gone, with the ready timer's branch that wrote it. Since the PR's review the stored result
  is what the players are sent, with nothing worked out from the score.
- *Between the games of a set.* The client's end-of-game screen (`EndGameOptions`) offers "Ready for Next Game"
  (`proceedToNextBo3Game`) and "Concede Bo3 Set" (`concedeBo3`) while the set is undecided, and a new set once it is over.
  One player's confirmation adds a game chat line and a lobby alert. Once both have confirmed, `transitionToNextBo3Game`
  moves to the next game ("Both players confirmed. Proceeding to game N."): the game is replaced with none, both players
  are unready, and the client shows the lobby. `proceedToNextBo3Game`'s checks are `Contract` assertions, which the server
  logs as errors without a rejection event (the protocol area's P7 exception). It checks that the game has ended, but not
  that the set is undecided. In a timed set (a public or quick lobby with action timers), a game that does not decide the
  set starts a 30-second transition timer ("The game will be ended and moved to the next lobby in 30 seconds."), which
  then moves on by itself ("Time expired. …"). Nothing caps the game number (draws). Since step d
  `proceedToNextBo3Game`'s checks are refusals (`notAllowed`, S15), which also refuse it once the set has a result
  (decision 2), and one player's confirmation sends the game state, so the other player sees the chat line (#30).
  Since step e a player who has already confirmed is refused.
- *The sideboarding window.* From a set's second game, `updateDeck` moves cards between the deck and the sideboard
  (refused before then), and `change-deck` is refused. The lobby starts the
  next game by itself once both players are ready (`setReadyStatus`); the owner's start is for best of one and a set's
  first game. In a timed set the ready timer starts at the first ready ("Timer started because a player has readied. …"),
  running for 120 seconds less the time since the lobby loaded, and at least 30. It warns at 20 seconds (`Warning`) and
  10 (`Danger`), stops when neither player is ready ("Timer stopped. …"), and at zero ends the set:
  `onePlayerLobbyTimeout` naming the player who is not ready, or `bothPlayersLobbyTimeout`. Its branch for both players
  ready is reached only when the automatic start did not start a game. Every game of a set goes through the game-start
  deck-size gate (`startNewGameAsync`; the decks area's). Since step d a player's ready status is taken only while the
  lobby has no game and the set has not ended, and for a deck a game can start with; `updateDeck` is refused from a
  ready player, and in a matched lobby until its first game; and every game's start clears both players' ready statuses. The timer
  therefore runs out only with one player ready, and its branches for both and for neither are gone (S13). Since the PR's
  review, running out in any other state is logged and recovered from: the game starts if both players are ready, and
  otherwise the timer stops, for the next ready to start again.
- *A concession.* `concedeBo3` concedes the running game if it has not ended and stores `concede` if the set has no
  result yet. It then says so in the game chat ("{0} concedes the best-of-three set") or the lobby chat ("{0} has conceded
  the set."). In best of one it is a `Contract` failure. The client offers it in a set's end-of-game screen, and in the
  lobby from the second game while not both players are ready. Since step d it is refused (`notAllowed`) in best of one,
  before the set's first game and once the set has ended (decision 4, S15), and a concession during a game is stored
  before that game ends, so the game's end finds the set over (no transition timer, no move to the next game). Since
  step e a concession after a game has ended is final too: that game can no longer be undone past its end (decision 10).
  Since the PR's review, giving up the set in a game that gives the opponent their second win, however it is given up,
  stores `wonTwoGames`, which is what the players were already sent.
- *A timeout.* A player whose time runs out in a game of a timed set forfeits the set first
  (`Game.onGameTimerExpired` → `onBo3SetForfeit` → `forfeitBo3Set`), then loses the game by timeout. Until the PR's
  review the forfeit conceded the game first, so the timeout came to a game that had already ended.
- *Leaving.* Once a set has started (its first game running, or a later game number) and while it has no result,
  `removeUser` concedes the set for the player leaving; a running game then ends with `PlayerLeft` (since the PR's
  review; it was conceded first, as on a timeout).
  Before the first game a player leaves a set freely.
- *The first player.* A set's first game and a new set are a coin flip ("You won the flip. …"); later games go to the
  loser of the latest game that was not a draw ("You lost the previous game. …"), and to a coin flip when every earlier
  game was a draw. In best of one the loser of the last game chooses, unless a deck has changed since that game, which
  makes it a coin flip. After a drawn best-of-one game it goes to the first player in the lobby's list (open finding #28).
  Since step d (#25, #28, `determineInitiativeChooser`): a set's later games go to the loser of the previous game, or
  after a draw to the player who chose for it ("The previous game was a draw. …"), which the engine now records
  (`Game.initiativeChooser`); a best-of-one rematch after a draw is a coin flip; and a deck chosen before the lobby's
  first game no longer counts as a change, since each game's start clears the flag.
- *A rematch.* `requestRematch(mode)` is refused while a game is in progress. After best of one it takes `regular`,
  `reset` (the client's "Quick Rematch", offered in custom lobbies only) or `bo1ConvertToBo3`; after best of three only
  `newBo3`. It takes them whenever no game is in progress: mid-set, and before the lobby's first game. A second request
  while one is open is ignored, without a rejection. Each mode has its alert. `rematch` (the other player accepting, since
  2026-12-09) replaces the game with none, turns a quick lobby into a public one and unreadies both players. Then `regular` and
  `reset` keep the win history; `bo1ConvertToBo3` starts a set with the best-of-one game as its first (so the lobby is at
  game 2 when that game had a winner); `newBo3` starts a new set and restores the sideboards. A `reset` request is
  accepted instead by the other player's `startGameAsync`, which starts the game at once and leaves the lobby as it was:
  a quick lobby stays quick. The conversion to best of three does not check that the players may play a public set
  (decision 9). Since step d a request is refused (`notAllowed`) before the lobby's first game and while one is open
  (decision 6), for a quick rematch after a quick match (decision 7), for a new set until the set has ended (decision
  5), and for the conversion outside a private lobby when both players are anonymous, unless the server allows anonymous
  sets (decision 9); an undo past the end of the game it followed withdraws it; and the conversion records the set's
  players and when its lobby opened (#29). Since step e either player leaving withdraws it (decision 11), and after best
  of one it needs a game to follow, so it is also refused between a rematch's acceptance and the game it starts
  (decision 12).
- *`hasOngoingGame()`* is `game !== undefined`, so a lobby between games counts as having one (open finding #15). Since
  step d it is `hasStartedGame()`, set as the lobby's first game starts and never cleared (decision 1).
- *Undo past the end of a set's game* (`handleUndoGameEnd`) removes the game's result, the stored set result, the
  transition timer and the confirmations. `Game.finishedAt` is not restored (open finding #21). Since step d it is
  cleared, and the lobby reads whether its game has ended from `isEnded` alone. Since step e the undo is refused once a
  player has conceded the set after the game (`Game.blockUndoPastEnd`, decision 10).
- *Specs before this area* (2026-12-13):
  - that both best-of-three commands are allowlisted and take effect, and a quick rematch through `startGameAsync`
    (`protocol/SocketCommands`);
  - the refusals of `requestRematch`, `rematch` and `startGameAsync` during a game or from a player who may not send them
    (`protocol/CommandRejections`);
  - spectators between the games of a rematch or a set (`lobby/SpectatorConnections`, `SpectatorIdentity`);
  - a player held between the games of an undecided set, and let go after a concession (`lobby/CompletedMatchSession`);
  - anonymous players and public sets (`auth/authorization/GameServerAnonymousRestrictions`);
  - the undo policy across a rematch (`undo/UndoPolicy`);
  - a link refused between games (`lobby/GameServerLobbyApi`).

**The local security documents** were read on 2026-12-13, and the plan accounts for them.

**Definition of done.** Every row below is covered, waived with a reason, or held. A coverage run over the paths above
finds no unlisted gap: in `Lobby.ts` the win history, the set's commands and timers, `removeUser`'s set branch,
`determineFirstPlayer` (`determineInitiativeChooser` since step d), `requestRematch`, `rematch` and
`handleUndoGameEnd`'s best-of-three branch; in `Game.ts` the forfeit of the set; and `SimpleActionTimer`'s status. Every
row is asserted on the wire.

| Row | Behaviour | Status |
|---|---|---|
| S1 | a set's first game: started by the owner once both players are ready, the initiative by a coin flip, and the win history each player is sent (game 1, every player at 0 wins, no result) | covered (`SetProgress`) |
| S2 | a game that does not decide the set: the score each player is sent, and no set result | covered (`SetProgress`; a drawn game in S7) |
| S3 | going on: one player's confirmation (the game chat line, sent to the other player, the lobby alert, `hasConfirmedNextGame` for that player only), then both (the alert, the next game number, both players unready, no game) | covered (`SetProgress`; the game chat line since step d, open finding #30); that the command takes effect: `protocol/SocketCommands` |
| S4 | the sideboarding window: `updateDeck` refused in a set's first game and accepted from its second; `change-deck` refused from the second; the next game starts by itself once both players are ready, without the owner, both ready statuses spent on it, with the initiative chosen by the loser of the previous game, or after a drawn game by the player who chose for it | covered: `updateDeck` refused before the second game (`protocol/CommandRejections`), the deck commands from the second (`Sideboarding`), the start and the initiative (`SetProgress`, the drawn game in a timed set; open finding #28, step d) |
| S5 | a set decided by two wins: `wonTwoGames` to both players, in a timed set and an untimed one, and stored as the set's result | covered (`SetProgress`, both; the stored result since step d, open finding #27: a player who leaves after the win is not announced as conceding) |
| S6 | a decided set does not go on: `proceedToNextBo3Game` is refused once the set has a result | covered (`protocol/CommandRejections`, a set won and one conceded), step d (open finding #26, decision 2) |
| S7 | games past the third, after draws: the set goes on until a player has two wins, a drawn game counting for nobody (decision 3) | covered (`SetProgress`, in a timed set, where a game can be drawn by both timers running out) |
| S8 | conceding the set during a game (the game conceded, the game chat line, `concede` naming the player, or `wonTwoGames` when that game is the opponent's second win) and between games (the lobby chat line) | covered (`SetForfeits`; the second win since the PR's review) |
| S9 | a set's result is final: what follows it (a player leaving after a win, the ready timer after a concession) leaves it as it is, and the timers stop as the set ends | covered (`SetProgress`, `SetTimers`), step d; a set conceded after a game stays conceded, with that game no longer undone past its end (`undo/UndoPastTheEnd`), step e (decision 10) |
| S10 | leaving a set: before its first game (no concession), during a game (the set conceded, or won when that game is the other player's second win, and the game ended with `PlayerLeft` for the other player, not conceded), between games (the set conceded); a drop past the 20-second grace window as leaving | covered (`SetForfeits`, the exact chat lines since the PR's review) |
| S11 | the transition timer (timed sets): started by a game that does not decide the set, with its alert; at 30 seconds, to the millisecond, the move to the next game ("Time expired"); none after the deciding game, or a game in which the set is conceded; stopped by a concession after the game; nothing more once both players have confirmed first | covered (`SetTimers`; the concessions since step d) |
| S12 | the ready timer (timed sets): started by the first ready, for 120 seconds less the time since the lobby loaded and at least 30, with its alert; `sideboardTimeoutStatus` from no alert to `Warning` at 20 seconds and `Danger` at 10, with their alerts; stopped with its alert when neither player is ready, and started again by the next ready; none in an untimed set | covered (`SetTimers`; after a conversion from best of one since step d, open finding #29) |
| S13 | the ready timer running out: with one player ready, `onePlayerLobbyTimeout` naming the other, with its alert. It runs only while one player is ready, so it cannot run out with both or neither | covered (`SetTimers`); the branches for both and for neither removed in step d as unreachable, with `bothPlayersLobbyTimeout`; a recovery stands in for them, which no spec can reach |
| S14 | time running out in a game of a timed set forfeits the set: conceded by that player, or won when that game is the opponent's second win, the game lost by timeout and not conceded | covered (`SetForfeits`, the exact chat lines since the PR's review; the scripted set game's own spec in `ServerTestHarness`, step b) |
| S15 | the commands' state checks, refused with `notAllowed` and changing nothing: `concedeBo3` in best of one, before the set's first game (decision 4) and once the set has ended; `proceedToNextBo3Game` in best of one, before the set's first game, while its game is being played, and from a player who has already confirmed | covered (`protocol/CommandRejections`), step d (P7's exception closed); the repeated confirmation, step e |
| S16 | the deck commands: `updateDeck` refused from a player who is ready, and in a matched lobby before its first game; `change-deck` refused from a player who is ready | covered (`protocol/CommandRejections`, step d; `change-deck` in `lobby/GameServerLobbyApi`, since the PR's review) |
| S17 | undo past the end of a set's game (U13's other half): the game goes on, its result and the set's end revert, the transition timer stops and the confirmations are cleared; going on is refused while it goes on, and conceding the set concedes it (open finding #21); refused once a player has conceded the set after the game, as is allowing a request for it that was open then (decision 10) | covered (`undo/UndoPastTheEnd`, on scripted set games; the deciding game since step d, as a scripted set game given the earlier games' results, and #21's fix; the refusals since step e) |
| S18 | the ready status: `setReadyStatus` refused while the lobby has a game, once the set has ended, and with a deck that cannot start a game | covered (`protocol/CommandRejections`), step d |
| R1 | a rematch after best of one (`regular`): the request's alert, its acceptance by the other player, both players unready, the last winner kept, and its loser choosing the initiative; a request withdrawn by an undo past the end of the game, or by either player leaving (decision 11) | covered (`Rematch`, the leaving since step e; the loser's choice in R2; the undo's withdrawal in `undo/UndoPastTheEnd`, step d) |
| R2 | the first player after a rematch: a coin flip when a deck has changed since the last game, or after a draw (decision 3), otherwise the loser, a deck chosen before the lobby's first game not counting as a change | covered (`Rematch`; the first rematch after a deck chosen in the lobby, open finding #25, and after a draw, #28, since step d) |
| R3 | a quick rematch (`reset`), accepted by the other player's start, which starts the game at once; refused (`notAllowed`) after a quick match (decision 7) | covered (`protocol/SocketCommands`; the refusal in `protocol/CommandRejections`, step d) |
| R4 | the conversion to best of three: the best-of-one game counted as the set's first, so the lobby is at game 2 with sideboarding open and decks fixed, both players in the score each is sent, and that game's loser chooses the initiative | covered (`Rematch`; the score since step d, open finding #29) |
| R5 | a new set after a set (`newBo3`): game 1, the score cleared, the sideboards restored, both players unready, a coin flip | covered (`Rematch`; a player who had readied before the set was conceded, since step e) |
| R6 | a quick lobby becomes a public one on a rematch (`gameType`) | covered (`Rematch`) |
| R7 | the rematch requests refused: during a game, by the player who asked, or with none to accept (covered: `protocol/CommandRejections`); after best of three, any mode but a new set; a new set before the set has ended (decision 5); a request before the lobby's first game, and a second while one is open (decision 6); after best of one, a request between a rematch's acceptance and the game it starts (decision 12) | covered (`protocol/CommandRejections`; decisions 5 and 6 since step d, decision 12 since step e) |
| R8 | what "a game" means between games (open finding #15; decision 1 keeps the meaning): the lobby is not open to join, a link is refused, a spectator may watch | covered: off the open-seat list and `join-lobby` refused (`GameServerLobbyApi`), the link refused (`SocketConnectionRouting`), a spectator admitted (`SpectatorConnections`; core's C22); renamed `hasStartedGame` in step d |
| R9 | the conversion to best of three in a public lobby or after a quick match, while the server does not allow anonymous best of three: refused (`notAllowed`) when both players are anonymous; accepted when either is signed in, whichever asks, in a private lobby, and on a server that allows anonymous sets (decision 9) | covered (`protocol/CommandRejections`, `Rematch`), step d; the client's button follows the rule on forceteki-client's `ammayberry1/bo3-button-fix` |

**Decisions for the owner** (step a):

The owner took all nine on 2026-12-13: decision 3 from the official rules, decision 9 with a rule of their own, and
the others as recommended. Step d carried them out, decision 8's seam extended to a set's later games for S17's
deciding game; decision 9's client half is a forceteki-client change.

1. **Open finding #15, what `hasOngoingGame()` means — decided: the meaning is kept, and the method renamed.** It means
   "a game has started in this lobby", so a lobby between games counts as having one. That lobby is off the open-seat
   list, a link to it is refused, and a spectator is admitted. A matched player's dropped connection is handled as a
   lobby drop, not matchmaking's. The stale-game clean-up and the count of games being played both see the lobby.
   Changing it to "a game is being played" would change each of those uses, so each would need its own check. The method
   becomes `hasStartedGame` (step d), and #15 closes with the specs that pin it (C6, C22, C23, R8).
2. **A decided set does not go on (open finding #26) — decided: refused.** `proceedToNextBo3Game` is refused
   (`notAllowed`) once the set has a result; the client offers no next game then (S6, step d).
3. **Games past the third — decided: as now, by the official rule.** After a draw, nobody may have two wins after three
   games, and the set goes on to a fourth game and more. The options were (a) as now, until a player has two wins, or
   (b) end the set after three games. The owner asked for the official rule, which is (a): "players will play games
   until a player has won two games. Drawn games do not count toward this goal" (*Star Wars: Unlimited Comprehensive
   Event Guide*, §5.2.2, last updated 2025-09-03). Only a tournament round's time limit ends a match sooner (§5.2.6),
   and the server has no round clock. The same guide's start-of-game procedure (§5.2.5, step 6) says who chooses the
   initiative after a drawn game, which the server does not follow (open finding #28). The owner's call for the case
   the rules do not cover, a best-of-one rematch after a draw: a coin flip.
4. **`concedeBo3` before a set's first game — decided: refused** (`notAllowed`), with the command's other state checks
   (S15, step d). The client offers the concession from the second game on, and in the end-of-game screen of a set's game.
5. **A new set before the set has ended — decided: refused** until the set has a result (R7, step d). The client offers
   one only once the set is over; the server took it at any point with no game running, so two players who both agreed
   could clear the score mid-set (probed).
6. **A rematch request before the lobby's first game, and a second request while one is open — decided: both refused**
   with `notAllowed`, P7's rule (R7, step d). The client offers a rematch only after a game. The server took any
   best-of-one mode before the first game, so a lobby could become a set before playing, and ignored a second request
   while one was open, without telling the sender.
7. **A quick rematch in a quick lobby — decided: refused** (R3, step d). The client offers it only in custom lobbies. In
   a quick lobby the server accepted it, and the lobby stayed a quick one, where every other rematch makes it a public
   one.
8. **The seam for undo past the end of a set's game (S17) — decided: a best-of-three option for scripted games.** A
   scripted game is always best of one, and a set's bookkeeping happens in the lobby's game-start path, which a scripted
   game skips. So the set's bookkeeping moves where both start paths run it, a behaviour-neutral production change
   (step b), and `start-test-game` can take the option too. The alternative, a live set played to a base-damage win,
   needs no seam but many moves per spec.
9. **Anonymous players converting to best of three — decided: refused only when both players are anonymous.** The
   conversion did not check whether the players may play a public set. A probe (2026-12-13) found it accepted in every
   case: in a public lobby and after a quick match, with both players anonymous, one of them, or neither, whichever
   asked; each time the lobby became a public set at game 2, and two anonymous players could then play it. The owner's
   rule: in a public lobby or after a quick match, while the server does not allow anonymous best of three, the
   conversion is refused (`notAllowed`) when both players are anonymous. A signed-in player converting against an
   anonymous opponent is intended, and stays accepted. This differs from joining a public set, which an anonymous player
   may not do even with a signed-in owner (`GameServerAnonymousRestrictions`). The client's "Convert to Best of 3"
   button (`EndGameOptions`) should be disabled in the same case, in a forceteki-client PR (R9, step d).

Three more followed from step e's review, taken the same day:

10. **Undo after a set has been conceded — decided: the concession is final.** A set can be conceded after one of its
    games has ended by its rules, and such a game could still be undone past its end. The undo cleared the set's result,
    so the set went on although the chat had announced its end. Once the set is conceded that undo is refused
    (`notAllowed`), and so is allowing a request for it made earlier (S9, S17).
11. **A rematch request when a player leaves — decided: withdrawn,** whichever of the two leaves. It stayed open, so the
    player left behind could accept a rematch with an opponent who had gone, and the lobby was reset, or made a set, with
    one player in it (R1).
12. **A rematch request after best of one with no game to follow — decided: refused** (`notAllowed`), which widens
    decision 6: between a rematch's acceptance and the game it starts, as before the lobby's first game. A new set can
    still be asked for with no game, since a set can end in the lobby between its games (R7).

**Steps.**

- **a: ✅ done (2026-12-13).** Read the code, the client's end-of-game and lobby screens (`EndGameOptions`,
  `LobbyReadyButtons`, `Deck`, `DeckSelectionCard`) and the local security documents, and checked what the reading
  suggested with throwaway probe specs (since deleted). Wrote the plan (rows S1 to S17 and R1 to R9). The owner took the
  nine decisions, decision 3 from the official rules, which also gave open finding #28. Found open findings #25 to #28.
- **b: ✅ done (2026-12-13).**
  - *Production (behaviour-neutral), decision 8:* `IScriptedGameOptions.gamesToWinMode` (`Lobby.ts`), which
    `GameServer.startScriptedGameAsync` gives the lobby it builds (best of one unless asked). Two parts of a set's
    bookkeeping moved out of the live start path into methods both start paths call: recording the set's players at its
    first game (`recordSetPlayersAtFirstGame`) and the handler that has a player who runs out of time forfeit the set
    (`buildBo3SetForfeitHandler`), which the engine harness's `GameFlowWrapper` now passes to a timed scripted game. A
    scripted set's later games start through the live path, from the decks the board gave the players.
    `Bo3SetEndedReason` is exported for specs. `start-test-game` does not take the option: no spec needs it, and its
    setup files would need a field for it.
  - *The reader:* `TestClient.setHistory`, a set's win history as the lobby state gives it (it throws when the lobby is
    not playing a set).
  - *Specs:* the new `bestOfThree/` and `rematch/` areas (with their bullets in `CLAUDE.md`): `SetProgress` (the score
    after a set's first game, part of S2) and `Rematch` (a best-of-one rematch asked for and accepted, part of R1). The
    scripted game's own specs in `ServerTestHarness` check the option: a set's first game whose result counts towards
    the set, and a timed one that a player forfeits by running out of time. Each fails with its half of the seam taken
    out. Four specs in all; the non-game group passes (1,699 specs).
  - The best-of-three option added to the scripted game's fragility-register row.
- **c: ✅ done (2026-12-13).**
  - *Specs:* the `bestOfThree/` area's `SetProgress` (S1 to S5, S7), `Sideboarding` (S4's deck commands), `SetForfeits`
    (S8, S10, S14) and `SetTimers` (S11 to S13), and `rematch/Rematch` (R1, R2, R4 to R6, with a new set asked for once a
    set has ended between games); in other areas' files, `undo/UndoPastTheEnd` (S17), `protocol/CommandRejections` (R7,
    every mode but a new set after best of three), and `lobby/SocketConnectionRouting` and `GameServerLobbyApi` (R8: the
    link, and the lobby list). 35 specs. `TODO`s mark open findings #21, #25 and #27 to #30.
  - *Harness:* `BestOfThreeSteps` (a private or a public set with its first game started, both players going on, the
    next game started by both readying, a timed set's game drawn, and the win history a set's players are sent);
    `DecklistFixtures.validDecklistWithSideboard`, since the test decklist is the minimum size with no sideboard, so a
    player who moves a card out of their deck must move one in before the next game can start; and
    `TestClient.lobbyChatLines`, which replaced three copies of a local helper and four inline mappings.
  - *Deliberate breaks:* 43, each made in the compiled server and run against the area's spec files; 41 fail at least
    one spec, the one aimed at among them. The two that do not: the move to the next game clearing the transition
    timer, which the timer's own check that its game is still there backs up (either keeps a confirmed move from
    happening twice; with both broken, a spec fails); and an undo past the end clearing the set's stored result, which
    S17's spec cannot reach (see that row).
  - *Found:* open findings #29 (a set converted from best of one skips a set's start-up bookkeeping; its timer half
    checked with a probe, since deleted) and #30 (one player's confirmation does not reach the other).
  - *The coverage run* (2026-12-13, `c8` over the non-game group, 1,734 specs) over the area's paths finds no unlisted
    gap. Every line of the win history and the form each player is sent, the deck commands' set checks,
    `recordSetPlayersAtFirstGame`, `buildBo3SetForfeitHandler`, `Game.onGameTimerExpired`'s forfeit and
    `SimpleActionTimer`'s status runs. What does not:
    - *step d's:* the ready timer running out with neither player ready (S13), and with both ready, which is reached
      only when the automatic start did not start the game (step d decides whether that is dead code);
    - *held:* one branch of `removeUser`'s set concession (S9);
    - *defensive:* the `Contract.fail`s for an unknown mode in `requestRematch`, `rematch`, `recordGameResult`,
      `determineFirstPlayer`, `handleGameEnd` and `handleUndoGameEnd`; a game recorded with no winner; `setReadyStatus`
      from a user not in the lobby; `determineFirstPlayer` with the other player gone; and `onBo3TransitionTimerExpired`'s
      four checks, since the timer is cleared wherever its game goes;
    - *not this area's:* `handleGameEnd`'s return for a game that is no longer the lobby's, and `SimpleActionTimer`'s
      pause and resume guards, which the ready timer never uses (both the game-timer area's); and `Lobby.changeDeck`, a
      socket handler no command list names since the REST route took its place (dead code, for the decks area).
  - 1,699 → 1,734 non-game specs.
- **d: ✅ done (2026-12-13).** Each fix was made with the spec that was waiting on it (its `TODO` replaced), or new
  specs, and checked against a deliberate break in the compiled server (below):
  - *Decision 1, #15:* `hasOngoingGame()` is `hasStartedGame()`, a flag set as the lobby's first game starts, in place of
    reading the game field; `GameServer`'s seven uses follow. Behaviour-neutral, so the break putting the old read back
    fails no spec (the flag never set fails 88).
  - *S15, decisions 2 and 4, #26:* `proceedToNextBo3Game` and `concedeBo3` refuse with `notAllowed` where they made
    `Contract` assertions: in best of one, before the set's first game, `proceedToNextBo3Game` while the game goes on,
    and both once the set has a result (`isBo3SetDecided`). A game that decides the set starts no transition timer.
  - *#27:* the game that gives a player a second win stores `wonTwoGames` as it ends, timed or not
    (`recordBo3SetWonOnTwoWins`); `isMatchComplete` no longer writes.
  - *S9:* a set's result, once stored, is final; storing it stops the ready timer and the transition timer
    (`recordBo3SetEnd`), and both timers' handlers do nothing once the set has a result. A set concession during a game
    is stored before the game is conceded, so the game's end finds the set over: no transition timer, no "moved to the
    next lobby" alert, and the stored result names the concession (each player is still sent `wonTwoGames` when the
    conceded game is a second win, worked out from the score).
  - *S18:* `setReadyStatus` is refused while the lobby has a game and once the set has ended, and every
    game's start clears both ready flags.
  - *S16, S18:* `updateDeck` is refused from a ready player and in a matched lobby before its first game,
    and `setReadyStatus(true)` with a deck that has a start-blocking error (`validateLobbyDeck`, `blocksGameStart`, shared
    with the start-time check). A ready status with no deck yet is still taken: the start tells that player, and
    `CommandRejections`' refusals before any game rely on toggling it.
  - *Decisions 5 to 7, R3, R7:* `requestRematch` refuses (`notAllowed`) a request before the lobby's first game, a second
    while one is open, a quick rematch after a quick match, and a new set until the set has ended. An undo past the end
    of the game a request followed withdraws it (`handleUndoGameEnd`), so a request cannot outlive its game.
  - *Decision 9, R9:* the conversion is refused outside a private lobby when neither player is signed in, unless the
    server allows anonymous sets (`mayBecomeBestOfThree`). The client's button is a forceteki-client change.
    It is also refused for a format whose lobbies are best of one only (`isBestOfThreeFormat`): Faux Suns, since it went
    live as 1v1 Twin Suns.
  - *#29:* the conversion records the set's players and when its lobby opened.
  - *#25:* each game's start clears `deckChangedSinceLastGame`; choosing the next first player no longer does.
  - *#28, decision 3:* `GameConfiguration.initiativeChooser` (a player and an `InitiativeChoiceReason`) replaces
    `preselectedFirstPlayerId`; the setup records who chose (`Game.initiativeChooser`, game state) and tells a player who
    chooses after a draw so ("The previous game was a draw. …"). The lobby keeps each game's chooser as the game ends,
    and `determineInitiativeChooser` (was `determineFirstPlayer`) applies the rule to the previous game only. The
    engine's specs that start in setup (183) pass, and the captured states are unchanged.
  - *#30:* the first confirmation to go on sends the game state.
  - *#21:* a rollback past the end clears `Game.finishedAt`, and the lobby reads whether its game has ended from
    `isEnded` alone.
  - *Decision 8's seam, S17:* `IScriptedGameOptions.earlierSetGames` (`ScriptedSetGameResult`) makes a scripted set game
    a later one, the earlier results in its score, refusing results that decide the set. The harness's own specs check
    a later game's score and the refusal; `UndoPastTheEnd` takes back a set's deciding game, which step c could not.
  - *Dead code removed:* the ready timer's branches for both players ready and for neither (S13), unreachable now that
    the timer runs only while one player is ready, with `bothPlayersLobbyTimeout`, which only the second wrote (the
    client still handles it; a forceteki-client clean-up can drop it). Its handler asserts that one player is ready.
  - *Deliberate breaks:* 45, each made in the compiled server and run against 32 spec files (503 specs: the area's, and
    the protocol, harness and lobby directories); 40 fail at least one spec, the one aimed at among them. The five that
    do not: the rename above; `concedeBo3`'s best-of-one check, which the next check (the set has not started) backs up;
    and three that each back another up, checked as pairs: the write guard that keeps a stored result and the ready
    timer's stop at the set's end, the transition timer's clearing at the set's end and its handler's check, and the
    ready timer's handler check and its stop. Each pair broken together fails a spec.
  - *Found:* open findings #31 (a quick lobby's game that fails to start) and #32 (stats, found
    reading the setup); and, for the decks area (its section), `change-deck` takes a new deck where `updateDeck` is
    now refused.
  - *The coverage run, repeated* (2026-12-13, `c8` over the non-game group, 1,770 specs), finds no unlisted gap. Changes
    from step c's list:
    - *step d's* branches of the ready timer are gone, and *held*'s branch of `removeUser` runs;
    - *defensive,* added: the ready timer's check that the set has not ended; `manageBo3LobbyReadyTimer`'s fallback for
      a lobby with no opening time, which every way to a set's later game now records; `determineInitiativeChooser`
      after a draw with no chooser recorded (a scripted game begun past its setup); the `Contract.fail`s for an
      unknown scripted result and an unknown initiative reason (`SetupPhase`);
    - *not this area's,* added: the start-time deck check's refusal of a deck that blocks the start, which only
      `change-deck` reaches now (decks), and `startNewGameAsync`'s handling of a quick lobby's game that throws as it
      starts, with `matchmakingFailed` (core, #31).
  - 1,734 → 1,770 non-game specs. ESLint, `validate-specs` and `capture-states --check` pass. The full game group was
    not run (the engine change is in the setup's initiative choice and a rollback past the end).
- **e: ✅ done (2026-12-13).** The independent review and the follow-up it led to are recorded in the history document.
  In short:
  - *Decided by the owner and fixed, each with its specs:* decisions 10 to 12. `Game.blockUndoPastEnd` keeps a game that
    has ended from being undone past its end; `removeUser` withdraws the rematch request; `requestRematch` asks for a
    game after best of one.
  - *Also fixed:* `proceedToNextBo3Game` refuses a player who has already confirmed (S15).
  - *Client half of S18:* between a set's games the ready button stayed enabled while sideboarding had left a deck the
    server refuses, so a click did nothing. It is now disabled, with the message the lobby before game 1 shows, on
    forceteki-client's `ammayberry1/bo3-button-fix`, with decision 9's half.
  - *Shared steps:* `test/helpers/server/GameEndSteps.ts` holds the game won on base damage that five spec files each
    built; `BestOfThreeSteps` gained the set results and chat lines its specs compare with, and `TestClient`
    `readyStatuses` and `copiesInDeck`.
  - *Dead code removed:* the ready statuses cleared as a set moves to its next game, which every game's start has done
    since step d, and the second reading of two wins in `isBo3SetDecided`, whose result is stored.
  - *What no spec can see,* all backed up by other checks or not sent to a client: the rollback clearing
    `Game.finishedAt` (#21), since the lobby reads `isEnded` alone; an undo past the end stopping the transition timer,
    which the timer's own check that its game has ended backs up; and, in R1's and S3's specs, where the ready statuses
    were cleared, since the game's start does it first (R5's spec covers `rematch`'s own).
  - 1,770 → 1,776 non-game specs. Each change in behaviour was checked against a deliberate break (eight in all, every one caught).
- **The PR's review (2026-12-31).** Four comments, all taken; the history document has the detail:
  - a timeout, and leaving, end the game for their own reason and no longer concede it first (S10, S14);
  - the players are sent the set's stored result, and giving up the set in a game that is the opponent's second win
    stores the win (S8, S10, S14);
  - the ready timer recovers, where it asserted, should it run out with no one player to time out (S13). *Defensive,* for
    the coverage list; checked by making the two states happen in the compiled server;
  - `change-deck` is refused from a ready player (S16).
  - 1,776 → 1,781 non-game specs. Six deliberate breaks, every one caught.
- **What remains:** nothing on the server. The client's halves of decision 9 and S18 are on forceteki-client's
  `ammayberry1/bo3-button-fix`, to be merged with this area's PR or after it.
- **Not this area's:**
  - the timers within a game (game timers), apart from the forfeit of the set;
  - the stats each game of a set reports (stats);
  - the deck checks at game start (decks), though every game of a set goes through them;
  - the queue and the quick-lobby countdown (core);
  - anonymous players creating, joining or queueing for a public set (`GameServerAnonymousRestrictions`); the
    conversion's rule (decision 9, R9) is this area's;
  - spectators between games (core).

### 10. Accounts and settings — step a

- **User account management.** *Done:* username-change eligibility, rate limiting, forced rename, the
  block-username-changes flow, `UsernameRules` (service level). *Left:* `change-username` and
  `get-change-username-info` routes, the profanity check on the route (`GameServer`), and
  `mustRequestUsernameChange` over HTTP. Needs I-1.
- **The profanity filter** (`server/utils/profanityFilter/`: the term lists and the matcher) as a unit, beyond the
  username and lobby-name routes that call it (`userOrLobbyNameContainsProfanity`).
- **Linked stat-site accounts** *(new)*. SWUStats / SWUBase link and unlink: six routes. *Done:* who may call the
  two link routes (the shared secret and, since #3111, the session the FE server forwards) and that a right key refreshes the token
  with the site and stores it on the account (`ServiceCredentials`, over `FakeHttpClient` and the fake DB); the anonymous
  refusal of every route (`RouteAuthManifest`). *Left:* `unlink-*` and the `swustatsLink` / `swubaseLink` status routes for
  a signed-in caller, `swustats/decks`, and failure responses from the site. Handler-level coverage exists (Phase 2.5).
- **User settings and preferences.** *Done:* `PUT /api/user/preferences` (it acts on the authenticated caller, and a supplied
  target is ignored, since #2655), anonymous rejection and persistence, through the fake DB and, for development without
  DynamoDB, the in-memory store (`GameServerUserApi`, `DevelopmentUsers`); `muteChat` as it affects chat, which since #3112
  no longer applies in a private lobby (`ChatPermissions`, in line with the suite). *Left:* the other per-account game
  options (card image locale, timer visibility), welcome / undo / timer popup acknowledgement, and `muteChat` in a private
  lobby's game (`ChatPermissions` covers the game case in a quick match only).
- **Legacy profile moderation** is dead code for this area's step d. The database no longer holds any, and the code that still
  reads it (`processModerationAsync`, the expiry check in `resolveUserFromIdentityAsync`, and `setModerationSeenAsync` with
  its `set-moderation-seen` route, which then also leaves the route manifest) has had no specs since #3117.
- Open finding #10 (a lost account-creation race leaves a profile behind) belongs here.

### 11. Cosmetics — step a

- **Cosmetics.** Entitlement checks and moderator/admin-gated management endpoints: five routes. `POST /api/cosmetics` has
  specs from #3134 (`CosmeticCreation`: only a new cosmetic, of a cosmetic's own fields, with an image the upload route
  stored); the other four have none. Needs I-1.
- **Bringing `CosmeticCreation` into line.** It was written before this area was planned. To fit the suite:
  - it sits in `auth/authorization/`, but is about what a cosmetic must be rather than who may add one
    (`RoleAuthorization` covers that), so it moves to this area's directory;
  - it posts through raw `requestAsync`, where the suite gives each request the real client sends a typed `TestClient`
    method (here, the cosmetics admin page's);
  - its fault injection on the fake (`getCosmeticsAsync` rejecting) goes in the fragility register (listed now).

### 12. Resilience — step a

- **Reconnect and resilience.** Message retransmission gaps (`retransmitGameMessages`, allowlisted but
  untested), serialization failure handling, and error reporting to Discord. Needs I-2.
- Fault-injection specs for the defensive catch blocks that matter; core's coverage run waived them as a class.

### 13. Operations — step a

Startup, configuration and observability: what fails quietly in production when it breaks.

- **Startup and configuration:** `server/env.ts` (the environment's checks and defaults) and `GameNodeConfig` (the
  per-environment switches, such as `actionTimersEnabled`), and the card-data hash check at startup. None has specs beyond
  what the harness sets up.
- **Metrics:** the periodic metrics `GameServer` logs as CloudWatch EMF lines when `metricsLoggingEnabled` is on
  (`GameServerMetrics`: event-loop delay, and game, player and spectator counts). The scheduler drives them, so the
  virtual clock can.
- **The profiler:** `POST /api/run-profile` (`server/utils/profiler.ts`), gated by `PROFILE_CAPTURE_SECRET`. Only the route
  manifest's entry covers it. The local security documents touch it (V-26).
- **The log format:** the structured logging (`server/logger.ts`, `LoggingConstants`) that alerts and dashboards read.
- Lower priority: the seeding scripts and `syncS3.ts`.

### Suite infrastructure

Work no single area owns, which goes with the first area that needs it.

- Decide whether to split the CI jobs. Not urgent: the non-game group is 7% of specs and ~2 s.
- Formal parallel-safety review. Informally sound (7 clean runs on `main`, 5 more with the account-auth PR, 3 more on `main` @
  `445792e61`, 3 more with #3117's database default; each harness binds its own ephemeral port with `exclusive: true`; card data is built once per worker). The
  module-level state I-1 was expected to add is now there — the `getDynamoDbServiceAsync` spy (`routeDatabaseThrough`), the
  Express route recorder and `process.env` overrides — and is torn down per spec: jasmine removes the spies, `overrideEnv`
  restores the environment on harness shutdown, and the harness fails if scheduled tasks outlive it. **The exception** is the
  development `InMemoryUserStore` that #2655 keeps in a module-level variable (`UserStore.ts`): nothing resets it, so the
  no-database server (only `database: false` specs, since the default flip) shares it across specs in a worker (I-12).
- I-12; see the backlog.

## Test infrastructure backlog

Found by reading every spec added since Phase 2.5 for the workarounds their authors had to build. Each item
cites the evidence, the production change it needs (the project goal is to keep these minimal and never
add test-only code to production classes — design goal 4), and what it unblocks. Sizes: XS ≈ an hour, S ≈ a
day, M ≈ a few days.

| # | Item | Production change | Size | Unblocks | Status |
|---|---|---|---|---|---|
| I-1 | DB-backed services seam | scheduler into `TimedCache` and its 4 users | M | 32 untested routes, maintenance mode, mute enforcement, reports, account/settings, cosmetics, decks | ✅ slice done (decks not yet) |
| I-2 | Discord dispatcher seam | one `IGameServerOptions` field | S | report scenarios, server-error reporting | open |
| I-3 | Deck-fetcher HTTP seam | fetchers take `IHttpClient` + `IScheduler` | S | `resolve-deck-link`, `swudbLink` flows, deck management | open |
| I-4 | Scenario builders | none | S | removes the hand-written lobby and game setups; the live-game and game-ending setups the later areas need | ✅ done (2026-11-06) |
| I-5 | Typed inspection surface | `lobbies` `private` → `protected` | XS | retires 2 `as any` touches | ✅ done |
| I-6 | Typed client commands and chat accessors | none | S | Phase 3 positive coverage; retires `JSON.stringify` searches | ✅ done (2026-11-06) |
| I-7 | Time helpers | none | XS | readability of ~40 boundary assertions | the helper is done (2026-11-09, game timers' step b); converting the existing assertions is open |
| I-8 | Shared test config | none | XS | stops config drift between helpers and specs | ✅ done |
| I-9 | Helper hygiene | none | XS | dead code; one inconsistent spec | ✅ done |
| I-10 | Contributor guide | none | S | stops the reinvention seen below | ✅ done (`CLAUDE.md`) |
| I-11 | Fast loop script | `package.json` only | XS | server spec iteration without the card build | ✅ done (`test-nongame`) |
| I-12 | Per-harness user store for the no-database server | none (a test-side spy) | XS | order-independent specs for development without DynamoDB | open, narrowed to the `database: false` specs |

The write-ups of the finished items (I-1, I-4, I-5, I-6 and I-8 to I-11) and the backlog's original suggested order are in the history
document. The write-ups below are the open items.

**I-2 — Discord dispatcher seam.** *Evidence:* `LobbyReports.spec.ts` pulls the `Lobby` out of
`GameServer`'s private `lobbies` map and overwrites its private `discordDispatcher`. `DiscordDispatcher` already
`implements IDiscordDispatcher` but is constructed inline in `GameServer`, and it posts through a module-level
`httpPostFormData`, so `FakeHttpClient` cannot see it either. *Shape:* `IGameServerOptions.discordDispatcher`
(default `new DiscordDispatcher()`), threaded the way `httpClient` was, plus a recording `FakeDiscordDispatcher`.

**I-3 — Deck-fetcher HTTP seam.** `SwuDbDeckFetcher` and `MeleeDeckFetcher` still call the global `fetch` and use
a raw `setTimeout` to abort. Route both through `IHttpClient` and `IScheduler`, as Phase 2.5 anticipated. It is now
the largest remaining raw network path.

**I-7 — Time helpers.** 40 assertions use the "advance to T−1, assert not yet, advance 1, assert now" idiom
(`GameServerMatchmaking` 24, `QueueHandler` 16), and the same literals recur. Two optional improvements: a
boundary helper on `TestScheduler`, worth it mainly because Bo3 timers, action timers and grace windows will all
need the idiom; and named test-side constants for behaviour that is *not* matchmaking policy — the 20 s disconnect
grace, the 60 s stale-lobby rule, the 20 s matchmaking-disconnect penalty. Keep these in the tests rather than
importing them from production: if someone changes 20 s to 30 s, that is a behaviour change and the test *should*
fail. (Matchmaking's own literals are the behaviour spec and should stay literal.) The 6 s quick-lobby countdown is
the exception and is imported (`Lobby.QuickLobbyCountdownMs`): it is pacing rather than policy, and the maintainers
decided it is not worth gating changes on. *Status (2026-11-09):* the boundary helper exists
(`TestScheduler.advanceToDeadlineAsync`, added in the game-timer area's step b, which uses it first), and so do the action
timer's named constants (`ActionTimerLimits`). The existing 40 assertions have not been converted.

**I-12 — Isolate the no-database account store (new, from #2655).** *Evidence:* `server/utils/user/UserStore.ts` holds the
development `InMemoryUserStore` in a module-level variable that nothing resets, and every `UserFactory` asks
`getUserStoreAsync()` for it, so all harnesses built without `database` in one jasmine worker share one account store. It is
not a problem today, but any spec that signs in, saves preferences or renames an account leaves that behind for the next spec
in the worker, and with the parallel runner and random order the next spec is arbitrary. This was established by reading the
code, not by a failing spec. *Shape:* spy `getUserStoreAsync` in `TestGameServer.startAsync` when no database is given,
resolving to a fresh `InMemoryUserStore` per harness, the way `routeDatabaseThrough` does for `getDynamoDbServiceAsync` and
`DevelopmentUsers.spec.ts` already does for its own store. No production change. The alternative, flipping the harness
default to "database on" (see the trial under *As built* in the history document), removes the problem for every spec that does not opt out; the two
are complementary. *(The default flipped on 2026-11-05, so only the three `database: false` describes still share the
store.)*

**Considered, deferred.** A shared log-capture helper (one use — `RealScheduler.spec.ts` — so no pattern yet);
per-route wrappers on `TestClient` (add on demand rather than speculatively); making the quick-lobby countdown and
disconnect grace configurable through `IGameNodeConfig` (worth doing only if the refactor wants them configurable).

## Refactor-fragility register

Existing tests that are coupled to internals the refactor is expected to change. They are legitimate today; this
list exists so none is mistaken for a stable contract when the refactor starts.

| Test | Coupling | Retired by |
|---|---|---|
| `GameServerMatchmaking`: `spyOn(Lobby.prototype, 'addLobbyUserAsync')` (×2) | Pauses lobby setup mid-flight to prove shutdown waits for in-flight matchmaking; depends on `Lobby`'s prototype and call order | rewrite against whatever replaces `Lobby` setup |
| `LobbyReports`: one `as any` | Overwrites `Lobby`'s private `discordDispatcher`; carries an explicit `eslint-disable-next-line` pointing here | I-2 |
| `RoleAuthorization`: the role refresh window | Asserts that a change in the database takes effect at the next refresh of the role lists; the interval is `GameServer.ServerCacheRefreshMinutes`, so changing it needs no spec change | change deliberately, if the refresh mechanism or invalidation changes |
| `GameServerMatchmaking`: `recordExpiringMatchmakingEntry` seeding | Uses a public production method as a test hook | acceptable; replace if the cooldown store moves |
| `GameServerScheduling`: `harness.server.swuStatsTokenMapping` and `swuBaseTokenMapping` | Reads public mutable fields | acceptable; the hourly cleanup is the behaviour |
| `GameServerTestGameSetups`: `spyOn(Lobby.prototype, 'startTestGameAsync')` and `'cleanLobby'` | Forces a set-up failure and asserts the half-built lobby is discarded; depends on `Lobby`'s prototype and on `start-test-game` building the lobby before registering it | rewrite against whatever replaces `Lobby` set-up |
| `DevelopmentUsers`: `spyOn(UserStoreModule, 'getUserStoreAsync')` and direct `InMemoryUserStore` use | Couples to the user-store module layout and to `UserFactory` looking its store up once, at construction | moves with the user-store module |
| `AccountResolution`: read counts on `getUserIdByOAuthAsync` and `getUserProfileAsync` | Asserts how often the database is read, which is the profile cache's design (one read of each across requests and sockets; one reload after a save) | change with the cache design; what each request sees is asserted separately |
| `CredentialVerification`: the lost-race stub on `saveOAuthLinkAsync` | Simulates another process winning by writing the link inside the stub; depends on the OAuth link being the conditional write and coming last | rewrite if account creation's write order or its conflict signal changes |
| `CredentialVerification`: *makes a single account when asked more than once at the same time* | Holds `saveUserProfileAsync` and spies `getUserFactory().createUserFromTokenAsync` to see the requests arrive; depends on the profile being written before the link and on creation going through that method | rewrite against whatever owns account creation |
| `SocketConnectionRouting`: `spyOn(Lobby.prototype, 'addLobbyUserAsync').and.rejectWith(...)` (×2) | Forces a seat set-up failure (checklist rows C12 and C24); depends on `onConnectionAsync` seating a mapped user, and one who came by a link, through that method | rewrite against whatever replaces `Lobby` set-up |
| `LobbyLifecycle`, `GameServerTestGameSetups`, `GameServerMatchmaking`, `GameServerLobbyApi` (the owner who does not connect): reads of `testLobbies`, `lobbyCount`, `testLobbyFor` and `getUserLobbyId` | Check that the server let a closed lobby go, or find the lobbies `start-test-game` made, through the server's own lobby map (see the *Inspection surface* decision) | re-wire `TestGameServer`'s accessors to whatever holds lobbies after the refactor |
| `GameServerScheduling`: `spyOn(harness.server.swuStatsHandler, 'isTokenValid').and.throwError(...)` | Forces the hourly token cleanup to fail, to show the scheduler reports it; depends on the cleanup calling the handler's `isTokenValid` | rewrite if the token cleanup moves |
| `QueueHandler` (unit spec) | Drives `QueueHandler`'s own methods (`addPlayer`, `findPlayer`, `getNextMatchPair`, `getNextMatchAvailableAt`) directly, and spies the raw socket's `emit` to make a heartbeat fail | rewrite against whatever replaces the queue; the server-level behaviour is in `GameServerMatchmaking` and `QueueConnections` |
| `GameServerMatchmaking` (*absolute retry scheduling*) and `GameServerScheduling` (the grace-timer shutdown check): exact `pendingTaskCount` deltas | Asserts how many timers the server keeps (one retry task, one announcement task, one grace timer), not only that shutdown leaves none | change with the timer design; the shutdown checks count from a baseline |
| `GameServerUserApi`, `ChatPermissions`: `harness.server.modActionService.onActionSubmitted(...)` | Applies a mod-action mute through the service rather than the `/api/mod/submit-action` route | use the route once the reports and moderation area covers it |
| `TestClient.hasNoPlaceAsync` (used across the core specs) | Recognises "the server has this user down for nothing" by the catch-all `connection_error` text (checklist row C20) | update the helper if that message or branch changes |
| `SpectatorConnections` (C22, and since the undo area's step d *disconnects … once the lobby stops allowing spectators*) and the C6 note: `Lobby.hasStartedGame()` staying true between games | The rematch spectator specs reach `spectate-game` only because a lobby between games counts as having a game (open finding #15, whose meaning the best-of-three area's decision 1 kept); the second turns spectators off between a rematch's games (decision 2 of the undo area), so it needs a spectator admitted there | rewrite if what a lobby between games admits changes |
| `ServerTestHarness.playThroughSetupAsync` and `TestClient.clickButtonAsync` (the timer specs, and `protocol/SocketCommands`'s `cardClicked` spec) | Plays setup by its prompts' types and button texts (`initiative`, 'Yourself', 'Keep', 'Confirm Resources', `actionWindow`), and resources the first two cards in hand; the specs click 'Pass', 'Skip Resourcing', 'Allow' and 'Deny' by their text too | update the builder if setup changes; it throws, naming the prompt it found, rather than failing a spec obscurely |
| `ActionTimerPauses`, `TimedGames`, and the undo area's `UndoPolicy` (*the policy each kind of lobby starts with*) and `UndoRequests` (*is made even for a player's first undo*): the undo at the first action | The timer specs raise the request, and the undo specs tell request mode from free undo, with the client's quick undo (`TestClient.quickUndoAsync`) at the first action, which needs the opponent's approval because it would undo the setup; depends on the snapshot rules for when a quick undo needs approval, and on where it lands: the setup's resource step, which waits on both players (the undo specs expect both timers there, or the requester back on the main time it had) | make the request another way if those rules change; the spec checks the opponent was asked before anything else |
| `ActionTimer` (*running out*): how the draw cases are built | The margin and same-moment cases rely on the setup's resource step running both players' timers at once, the one prompt that does since the mulligan has the player with the initiative choose first (2026-11-24) | rebuild the cases if that changes (`ByoyomiTimer`'s unit spec keeps the rule covered); each spec checks it reached the resource step with both timers running |
| `BestOfThreeSteps.drawGameAsync` (`SetProgress`'s set that goes past a third game) | Draws a timed set's game as the `ActionTimer` draw cases do: the player choosing the initiative takes it, both keep their hands ('Yourself', 'Keep'), and both run out of time together in the setup's resource step, the one prompt that runs both players' timers at once | rebuild it if setup or that rule changes; it throws, naming the winners it found, rather than failing a spec obscurely |
| `SetProgress` and `Rematch`: the initiative prompt's titles | Tell who chooses the initiative, and why, by the prompt's title ('You lost the previous game. …', 'The previous game was a draw. …', 'You won the flip. …'), which is all a client is told of it | update with the titles |
| `ServerTestHarness.startScriptedGameAsync` (`ActionTimerPauses`' cost-payment spec, `TimedGames`' undo past a base-damage win, the undo specs, the best-of-three specs on a set's game, and its own specs in `ServerTestHarness`) | Builds the game as `start-test-game` does, on a board in the schema `setupTestAsync` takes, through the engine harness (`GameStateBuilder`, `GameFlowWrapper`) rather than a lobby's own start; with `actionTimers`, `Lobby.startTestGameAsync` sets up the timers and the state push itself, mirroring the live-game configuration, and whatever the option says rather than the lobby's rule for which games are timed. With `gamesToWinMode` best of three, the game is a set's first, or with `earlierSetGames` the set's game after those results (`recordScriptedEarlierSetGames`, which refuses results that decide the set): `startTestGameAsync` records the set's players and, with timers, gives the game the set's forfeit handler, through the methods the live start calls (`recordSetPlayersAtFirstGame`, `buildBo3SetForfeitHandler`); the set's later games start through the live path. Some specs rely on card interactions (`CostPaymentRecovery`'s board, which makes The Marauder's cost unpayable, and the recovery prompt's title and 'Undo' button; a Wampa's 4 power against Kestro City's 30 HP, built once in `GameEndSteps`, which throws if the attack does not win the game; `SocketCommands`' `toggleOptionSetting` spec, Vanquish against a lone Wampa with the scripted game's `autoSingleTarget` off by default); `UndoPolicy`'s *shows each player how many actions and phases they can go back to* asserts the engine's exact snapshot counts at a scripted board's first action | keep the live-game configuration and `startTestGameAsync`'s in step if either changes (the scripted game's own spec checks the timer starts and pushes); put any new set bookkeeping at a set's first game where both start paths run it, and keep a later game's history in step with the live one's (the scripted game's own specs check the set's score, a later game's, and its forfeit); rewrite against whatever replaces `start-test-game`'s set-up; rebuild a board if its cards change (each spec checks the board reached the situation before acting on it) |
| `ByoyomiTimer` (unit spec) | Builds the timer directly on a `TestScheduler`, through the narrow `IActionTimerPlayer` / `IActionTimerGame` types, to pin what no game without cards reaches | keep it while those types stay narrow; a card-driven wire spec could replace it |
| `SaveDeck`: `spyOn(harness.db, 'saveDeckAsync').and.callThrough()` | Checks what the server hands the database through the fake's method name | the decks area's alignment; keep it if the contract suite names that method |
| `CosmeticCreation`: `spyOn(harness.db, 'getCosmeticsAsync').and.rejectWith(...)` | Forces the cosmetics list's re-read to fail after a save; depends on the route re-reading through that method | the cosmetics area's alignment |
| `SocketCommands` (protocol): *the command lists name only methods of Lobby / Game* | Reads `Lobby.prototype` and `Game.prototype` (row P1), because `Lobby` runs a command by calling the method of the same name | rewrite against whatever dispatches commands after the refactor; a table of handlers would make the check unnecessary |
| `protocol/CommandRejections`: `watchServerLog` | Spies `logger.warn` and `logger.error` to show that a refused command is logged as a warning and never as an error, and matches the warning's wording (`refused command '<command>' (<reason>)`); depends on the server logging through those two methods of `server/logger` | the operations area's step a, which may give the harness a log capture instead |
| `protocol/CommandRejections`: the refresh before any game; `Sideboarding`'s *refuses another deck …* | After a refused lobby command or deck, the other player changes their ready status, so that everyone is sent the lobby state again and the spec reads the server's state. Since the best-of-three area's step d a ready status is taken only while the lobby has no game and its set has not ended, and to ready only with no deck yet or one a game can start with, so the trick works only in set-ups where the other player meets that (`beforeAnyGame` lists them), and in a set only while the sender is not ready, or the next game starts | another change of the other player's own, if ready changes are restricted further |
| `DecklistFixtures.validDecklistWithSideboard` (`Rematch`'s new set) | Takes the first legal card the generated deck lacks from the card data for its sideboard, as `validDecklist` builds its deck from it, so the card changes as the card data does | nothing, unless a spec names the card; it throws when no legal card is left over, rather than failing a spec obscurely |
| The undo area's refusal specs (`UndoRequests`, `UndoPastTheEnd`, `UndoPolicy`) and U21's and `toggleOptionSetting`'s rows in `protocol/CommandRejections`: event counts | Show that a refused undo, setting or option changes nothing by counting the events each client is sent (the sender exactly one more, the rejection; the other player none); depends on nothing else being pushed at that moment, which holds because those games are untimed and nothing is waiting on the clock | count only the game and lobby states if the server starts pushing something else unprompted |
| `DynamoDBService.spec.ts`: the exact commands sent | Asserts update expressions and placeholder names (`#field0`, `:value0`) as well as keys and items | the database layer's step a, which decides what is the contract |
| `TestGameServer`, `TestClient` and `FakeIoSocket`: `GameServer`'s `protected` constructor, `lobbies`, `httpServer`, `authenticateSocketAsync` and `handleSocketConnectionAsync` | The harness itself is the main consumer of these members (see *What the harness depends on in production* in the Handoff) | re-wire the three helpers to whatever replaces them; the behaviour specs should not change |

*Retired by the account-auth PR:* `ChatPermissions`'s legacy-mute and chat-disabled fixtures no longer seed their state
through the client (they seed accounts in the fake DB), and the `as any` touches in `GameServerUserApi`, `GameServerTestGameSetups`
and `ChatPermissions` are gone; the ESLint rule keeps them from coming back. *Retired on 2026-11-05:* `GameServerMatchmaking`'s
mid-shutdown `pendingTaskCount` assertion counts from `harness.databaseTaskCount` instead of 0, so it holds with a database.

## CI structure

The suite is partitioned by a single property: **does the spec drive a `Game` through the
`integration()` harness?** That is what determines whether the undo suite is meaningful for it.

| Group | Config | Contents | Specs (2026-11-13) |
|---|---|---|---|
| Game | `jasmine-game.json` | cards, core, actions, gameSystems, scenarios | 9,429 |
| Non-game | `jasmine-nongame.json` | `server/{utils,gamenode,services,scripts}/**` | 945 |
| Everything | `jasmine.json` (what CI runs) | | 10,374 |

The two configs partition the suite exactly: 9,429 + 945 = 10,374, no spec lost or double-run. (Counted
by loading each config's specs through Jasmine's API with every spec filtered out, so no spec body executed and
the card suite was not run.)

**The boundary was not clean, and now is guarded.** The non-game config used to be a pair of directory globs, and #3011
added two non-game specs in new directories (`test/server/scripts/usernameBlockMigration.spec.ts` and
`test/server/services/DynamoDBInterfaceSchemas.spec.ts`), which fell into the *game* group and were re-run under the undo
job; `server/core/DiscordDispatcher.spec.ts` sat there too, for a class only `GameServer` and `Lobby` import. The account-auth
PR fixed both halves:

1. The non-game globs are `server/{utils,gamenode,services,scripts}/**`, mirrored as exclusions in `jasmine-game.json`,
   and `DiscordDispatcher` moved to `server/gamenode/` together with its spec (now `test/server/gamenode/lobby/`), so both
   stay under their `gamenode` directories. The two undo scripts now run `jasmine-game.json`.
2. `scripts/validateSpecs.ts` (`npm run validate-specs`, a step in the `validate-cards` CI job) fails the build if the two
   groups do not partition `jasmine.json` exactly, if a spec using the game `integration()` harness sits in a non-game
   directory, if a game-group spec that does *not* use it is not on the exemption list (today nine files: the seven
   `scenarios/undo/*` specs, which have their own harness, plus `GameObjectBaseInitialization` and `EventWindow`), or
   if an exemption no longer applies. It reads the source `.ts` tree, so it needs no build.

CI otherwise runs as before: `test` runs `test-parallel` against `jasmine.json` (everything, once), and `test-undo` runs
`test-parallel-undo`, now against `jasmine-game.json`, so the non-game specs no longer run a second time under the undo
harness, where they proved nothing. Splitting the jobs further is still **not urgent** (the non-game group is 7% of specs
and ~2 s). The intended split, when it becomes worthwhile: `test-parallel-game` and `test-parallel-nongame` as separate
jobs (both scripts already exist in `package.json`; no job uses them yet). Since #3038 CI takes its Node version from
`.tool-versions`.

**Path-based filtering was considered and rejected.** GitHub Actions supports it, but workflow-level
`paths` never reports its checks, which would block a repo using merge queues; and job-level gating
needs a `dorny/paths-filter` step whose filter list would have to enumerate engine paths, because
the coupling runs both ways. `DecklistFixtures` scans the live card catalogue and validates through
the real `DeckValidator`, so a card-data or legality change can break the server suite; and the Phase 1
work itself reached into `Game.ts` and `SimpleActionTimer.ts`. A hand-maintained path
list guarding that relationship would rot silently. Splitting by *what a spec needs* is stable;
splitting by *what changed* is not.

## Open findings

Behaviours found while building the suite that are still open. Open items are **not fixed**; where a spec would belong, a
`TODO` marks it. Numbers are never reused or renumbered, so gaps in the numbering are expected. Statuses were last
re-verified against `main` on 2026-11-01 (by re-reading the code paths); #10 was added on 2026-11-05, #11 and #12 on 2026-11-06, and #13 to #15 on 2026-11-06 (#13 and #14 were fixed the same day); #16 and #17 on 2026-11-08, and #18 to #21 on 2026-11-09 (#19
and #20 were fixed the same day); #22 on 2026-11-30; #23 on 2026-12-07; #24 on 2026-12-08; #25 to #30 on 2026-12-13
(fixed the same day, with #15 and #21, in the best-of-three and rematch area's step d); #31 and #32 on 2026-12-13. #3 was
re-verified on 2026-11-30.

10. **A lost account-creation race leaves the losing request's profile behind — open, new (2026-11-05).** When two
    processes create an account for one identity at the same moment, the one whose conditional OAuth-link write fails
    switches to the winner's account and deletes its own username link, but the profile it wrote stays in the profile
    table, although the code's comment says it drops what it wrote (the DB service has no profile delete today). Nothing
    links to the leftover profile, so it is not found by username, email or sign-in; the cost is one stray record per lost
    race. Within one process the race cannot happen, since #3111 shares concurrent creations. A `TODO` in
    `CredentialVerification`'s race spec says what to add once the profile is deleted.

22. **The `setup-initiative-first` control capture depends on a coin flip — open, new (2026-11-30).** Its spec
    (`test/stateCaptures/controls/SetupInitiativeFirst.capture.ts`, from #3214) sets the game's random seed only after
    `setupTestAsync` has already flipped for the initiative, and `selectInitiativePlayer` clicks for whichever player won.
    When player2 wins, player2 was the player the initiative prompt waited on, so the mulligan prompt is not new to them and
    their first step reads `playerIsNewlyActive: false` where the committed capture (regenerated by #3221) has `true`. So
    `npm run capture-states -- --check`, a CI gate, fails about half the time on `main` as well (4 of 8 runs on
    `main` @ `5626c6d93`, 3 of 8 on this branch). The fix is to pin the flip, by seeding the game before the setup or
    choosing the flip's winner, then regenerate. For the captured states' owner, not a topic area here.

24. **"Advanced Undo" stays enabled when the server will refuse it — open, new (2026-12-08).** `CurrentGameTab` disables
    its two buttons only when the phase's snapshot count is 0. After a concession, a timeout or a player leaving the
    server sends no counts, and in a private lobby set to request mode it sends them as usual while a request is open and
    once the player's requests are blocked; in each case a click is refused (`notAllowed`) and the player sees nothing
    happen. The owner asked for a clear contract for when the client disables those buttons (2026-12-08), and chose a
    state per phase: since the undo area's step e the server sends `availableSnapshots.phaseSnapshotsAvailable` (`action`
    and `regroup`, each a `QuickUndoAvailableState` worked out by the rules `rollbackToSnapshot` applies), and a client
    enables an undo button only on free or request. Open until the client's half (a forceteki-client PR) ships. Decision
    3 of the undo area records the exception. Found by the undo area's second independent review.

31. **When a quick lobby's game fails to start, its players are sent a blank error and not put back in the queue — open,
    new (2026-12-13).** `Lobby.matchmakingFailed` removes the lobby before it sends each player `matchmakingFailed`, which
    the client answers by queueing again (`GameServer.requeueUser`). `removeLobby` sends each player `connection_error`
    with no message and then empties the lobby's player list (`cleanLobby`), so the loop that follows sends nobody
    anything. Both players are left with the lobby gone, out of the queue, and shown an empty error. Found by the
    best-of-three and rematch area's step a. For the core area (matchmaking).

32. **Every game reports to SWUStats that neither player went first — open, new (2026-12-13).** The SWUStats report sets
    each player's `firstPlayer` from `Game.initialFirstPlayer` (`SwuStatsHandler`), and nothing sets it: the setup's
    initiative choice sets only `initiativePlayer`. So every player is reported with `firstPlayer: 0`. Found while
    reading `SetupPhase.chooseFirstPlayer` in the best-of-three and rematch area's step d. For the stats area.

**Resolved** (the full entries are in the history document): #4, `this[command]` dispatch, resolved by #3014; #5, timers
nothing could cancel, resolved by #3001 (its regression lock is checklist row L5); #8, an account whose profile was missing
could never sign in, fixed by #3111; #9, a first sign-in with no email claim half-created the account, fixed by #3111
(whether an account with no email should be accepted is still a product decision); #6, three scheduled callbacks that
swallowed their own errors, #12, a spectator admitted between rematch games never sent the lobby, and #13, a spectator
listed under their id, all fixed in core's step d (2026-11-06); #14, a player who joined a lobby but never connected kept
their place in it when they entered the queue, fixed in core's step e (2026-11-06); and #16, a timeout's draw did not
follow the intended rule, #17, every timed game logged two errors as it started, and #18, a game that had ended started
its timers again, all fixed in the game-timer area's step d (2026-11-09); #19, a stopped timer whose main time had run
out still counted as on the clock, and #20, the last player to pass started the regroup phase's resource step without
fresh turn time, fixed in the game-timer area's step e (2026-11-09); #3, game-mode configuration barely validated, fixed
by #3210 for the queue and in the protocol-surface area's step d for lobbies, and #11, the inactivity kick and
`resetActionTimer`, whose last part (the server's no-op) went in the same step (2026-11-30); #23, the chat named the
wrong round after an undo to the start of the regroup phase, fixed in the undo area's step d (2026-12-07); and, all fixed
in the best-of-three and rematch area's step d (2026-12-13), #15, what `hasOngoingGame()` meant (kept, and renamed
`hasStartedGame`), #21, a game an undo took past its end still read as finished, #25, the first rematch after a deck was
chosen in the lobby went to a coin flip, #26, a decided set could go on, #27, an untimed set's win was not stored, #28,
the initiative choice after a drawn game, #29, a set converted from best of one skipped two parts of a set's
bookkeeping, and #30, one player's confirmation to go on did not reach the other.

*Also noticed, not findings:* three responses spell the success field `succeess` (`toggle-welcome-message`, and
`change-username`'s two success paths; the FE never reads it, so correcting it is free); and the deck routes
other than saving and renaming answer 500 on their signed-in path in the suite, because the fake lacks their methods yet. A player under the matchmaking
penalty is refused with 403 `User is already in a lobby`, which only describes the stale-lobby refusal it shares a check with.

