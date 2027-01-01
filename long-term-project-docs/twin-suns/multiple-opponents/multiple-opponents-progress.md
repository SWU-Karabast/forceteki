# Multiple opponents: progress

This file tracks the status of the work in [multiple-opponents-plan.md](multiple-opponents-plan.md). The plan defines the
workstreams, decisions and milestones listed here. Each workstream's detail lives in its own document; this file holds
only status.

**Keeping it current:**

- Update your workstream's row, and any decision you settle, in the same PR that changes them.
- Add each merged PR to [Merged PRs](#merged-prs).
- Measure the [burn-down](#burn-down) again at each milestone, or whenever a PR moves one of its numbers.
- Each row has one owner. If two rows conflict in a merge, keep both changes.

**Last updated:** 2026-12-14. MODEL is in stage b: its design document, [model.md](model.md), has been through two
internal reviews and awaits the design review (#3277) with ThatSecondMouse (moyerr) and Veld, who settle its open questions. The plan is drafted, has been revised after an independent review, and has been aligned
with the Twin Suns test research (#3222), leaving room for Always Two. On 2026-12-09 it took in #3222's confirmed
rulings and its tentative answers to the plan's open questions. RULES started on 2026-12-10: the rules reference is on
CR v9.0 (#3270), the plan has been checked against it, and all seven of its questions were ruled on 2026-12-11. RULES is done:
#3271 merged on 2026-12-12, and its post-merge review was settled in the Phase 0 follow-up (#3272). Phase 1 is cleared to
start, with each of its workstream documents reviewed before implementation (see M0); Chaqa owns MODEL.

## Milestones

| Milestone | What it means | State |
|---|---|---|
| M0 Kickoff | The scope and plan are agreed, owners are named, and the rules have been checked against the current CR. | ⬜ The rules are checked (RULES ✅) and MODEL has an owner. Phase 1 is cleared to start (Veld, 2026-12-12, in the project's Discord), on condition that each Phase 1 workstream's document is reviewed with ThatSecondMouse (moyerr) before implementation. Still open: the plan as a whole agreed, and owners for HARNESS and VOCAB. |
| M1 Foundation | MODEL, VOCAB and HARNESS are done. Games with 3–4 players can be set up in tests and their players can take turns. The vocabulary is merged. Every `.opponent` read fails loudly in such a game. Each shape the getter can't catch has an assert or a pending smoke spec. | ⬜ |
| M2 Engine | CHOICE, VISIBILITY, TRIGGER and DERIVED are done. The smoke suite passes in this project's areas, and the engine reads `.opponent` only in the asserting getter. | ⬜ |
| M3 Cards: project done | CARDS is done, and `.opponent` is gone from the codebase, including the test helpers. Every card that behaves differently with more players has a spec with 3 or more players. | ⬜ |

## Workstreams

**Stages:** ⬜ not started · **a** investigating · **b** deciding · **c** implementing · **d** closing · ✅ done.

"Waiting on" starts as what stage c needs, copied from the plan's
[dependency table](multiple-opponents-plan.md#dependencies-and-parallel-work). Once work starts, replace it with whatever
is actually blocking.

| ID | Workstream | Phase | Stage | Owner | Doc | Waiting on | Updated |
|---|---|---|---|---|---|---|---|
| RULES | The rules baseline | 0 | ✅ | Chaqa | [rules.md](rules.md) | — (#3270 and #3271 merged; #3271's post-merge review settled in #3272) | 2026-12-12 |
| MODEL | The player model, seat order, games with more players | 1 | b | Chaqa | [model.md](model.md) | First PR: the design review (#3277), including its [open questions](model.md#open-questions-for-the-reviewers), with ThatSecondMouse (moyerr) and Veld. Second PR: HARNESS's first PR, held (V-39) | 2026-12-14 |
| VOCAB | The vocabulary for how players relate | 1 | ⬜ | — | — | MODEL's first PR, HARNESS's first PR | 2026-11-25 |
| HARNESS | Tests with more players, smoke suite, audit | 1 | ⬜ | — | — | MODEL's first PR | 2026-11-25 |
| CHOICE | Choosing a player; effects aimed at players | 2 | ⬜ | — | — | VOCAB's API, HARNESS, MODEL's second PR | 2026-11-25 |
| VISIBILITY | Hidden information | 2 | ⬜ | — | — | MODEL's second PR, HARNESS, VOCAB's API | 2026-11-25 |
| TRIGGER | Trigger order; abilities opponents can trigger | 2 | ⬜ | — | — | VOCAB's API, HARNESS, MODEL's second PR | 2026-12-12 |
| DERIVED | Players taken from events: Bounty, attacks, control | 2 | ⬜ | — | — | VOCAB's API, CHOICE's step, TRIGGER-2 | 2026-12-12 |
| CARDS | Card implementations | 3 | ⬜ | — | — | VOCAB, CHOICE, DERIVED, TRIGGER-2, HARNESS, LKI step 3.2 | 2026-12-09 |

## Cross-cutting decisions

These are the decisions that constrain other workstreams or the held projects. Each is argued in its workstream's
document; this table holds only its state. MODEL's rows are proposals until its design review (#3277) agrees to them.

| ID | Question | Constrains | State |
|---|---|---|---|
| MODEL-1 | Once elimination exists, do eliminated players stay in `getPlayers()`, and are they left out of `opponents` and turn order? | Card semantics; the game-flow project; VOCAB ("each player") | Proposed by Chaqa, 2026-12-14 (CR v9.0 11.3.1, 11.3.2, 11.4.2): they stay in `getPlayers()`; `opponents`, turn order and seat neighbours skip them, through a tracked `eliminated` flag on each player. "Each player" effects filter on the flag through a VOCAB helper. Of the 21 card files that call `getPlayers()`, the about 13 that mean "each player" move to it; the others only collect cards from the whole board (Guerilla Insurgency does both). For the reviewers: whether MODEL's first PR adds the flag, or the game-flow project ([model.md's open questions](model.md#open-questions-for-the-reviewers)). |
| MODEL-2 | What switch allows a game with more players (a stub format entry, or a game setting), and where does the player count live? | MODEL's first PR; HARNESS; the Twin Suns format project | Proposed by Chaqa, 2026-12-14: a new format value, `twinSuns`, playing by Faux Suns' rules (two leaders, the counters) from the start; `alwaysTwo` later, from the Always Two project. This moves the shared counter check, held for the Twin Suns format project, into MODEL's first PR. `twinSuns` allows 3 or 4 players (CR v9.0 11.1.1, 12.1.1, 12.6.1.C); 2-player games stay `fauxSuns`. For the reviewers: whether a format's game rules (player counts, the counters) go in today's `IFormatRules`, or in a format entry that contains the deck rules; and who builds Blast's damage to each opponent's base, without which no 3–4 player round can finish (recommended: MODEL's second PR). See [model.md](model.md#model-2-the-switch-for-more-players). |
| MODEL-3 | How is `.opponent` retired? | CARDS; the held projects, which inherit the explicit calls | Proposed by Chaqa, 2026-12-14: a deprecated getter that asserts exactly one opponent; `getSingleOpponent()` at the 12 held-area reads and in conceding; `getOtherPlayer` compared by identity and deprecated until CARDS removes its last caller (IG-11); the getter deleted at M3. VOCAB-4 may rename `getSingleOpponent()`. See [model.md](model.md#decisions). |
| MODEL-4 | How are teams modelled? | VOCAB, VISIBILITY, CARDS; the Always Two project | Proposed by Chaqa, 2026-12-14 (the official Doubles overview: teams of 2, "Teammates are not opponents"): a team id on each player, fixed when the game is created, with one player per team outside Always Two. Opponents, teammates and friendliness are derived from it. Shared turns and the shared initiative are the Always Two project's. |
| MODEL-5 | How does the engine know the action phase is over, with more than two players? | MODEL's second PR; the Twin Suns format project; VOCAB and CARDS (card text that asks whether a player passed) | Proposed by Chaqa, 2026-12-14, for the second PR: chosen by format: 1v1 formats (`fauxSuns` included) keep today's logic unchanged; in `twinSuns`, taking a counter puts the player out for the phase (each later turn is their automatic pass), a pass once no counter is left puts the last player out (12.6.1.C), and the phase ends when everyone is out. Always Two needs its own path. The rules still treat taking a counter as a pass (CR v9.0 12.5.3, 1.15.5.B), which matters only to card text that asks about passing. See [model.md](model.md#decisions). |
| MODEL-6 | Does the state sent to clients change (seats, teams)? | The client project; the captures | For the reviewers ([model.md's open questions](model.md#open-questions-for-the-reviewers)): no change in this project, or each player's seat and team added now. Either is safe for the client: on its latest `main`, extra fields go unused. |
| MODEL-7 | In what order are a player's opponents and teammates listed? | CHOICE, TRIGGER | Proposed by Chaqa, 2026-12-14: clockwise, starting with the player to their left; `getTurnOrder(controller)` is the building block for R9's "in player order". See [model.md](model.md#decisions). |
| MODEL-8 | What does the win check do with more than two players until the game-flow project replaces it? | The game-flow project; the Always Two project | Proposed by Chaqa, 2026-12-14: a guard that fails loudly when a base is defeated in a game with more than two players. Replaced by the multiplayer win rules (11.3, 12.7); Always Two's win check is per team. |
| MODEL-9 | How is the first initiative player chosen with more players? | The game-flow project; the server project | Proposed by Chaqa, 2026-12-14: by the rules, a random player picks any player (CR v9.0 5.2.1.C, 11.2.1). A lobby-host choice may come later as a lobby option, recorded as a house rule. |
| VOCAB-1 | What is the vocabulary? It covers the four cases (filter, exactly one player, each opponent in turn, the player themself, with own and friendly named apart), the meanings of "an opponent" in #3222's rulings, and the types. | CHOICE, TRIGGER, DERIVED, CARDS; the Always Two project | Open |
| VOCAB-2 | Where is a chosen opponent carried? | CARDS; LKI step 3.2 | Open. Recommended: in `context`. |
| VOCAB-3 | Where do the helpers for card code live? | CARDS; the LKI views | Open. Recommended: on `Player` and `Game`. |
| VOCAB-4 | What does a resolution that needs exactly one player do when it has more than one candidate, until CHOICE lands? | CHOICE, TRIGGER, DERIVED, CARDS | Open. Recommended: a `Contract` failure. |
| HARNESS-1 | What are the setup schema and the context names for players 3 and 4? | The server project (dev test games, the bug-report export) | Open |
| HARNESS-3 | Do prompts that only games with 3 or more players can reach get captures now? | The client project; `CLAUDE.md`'s captured-states section | Open. Recommended: yes. |
| CHOICE-1 | How is a player picked? | The client project | Open. Recommended: within today's prompt shapes, with one button per player, each with its own `arg`. |
| CHOICE-4 | Does the implicit default target survive? | CARDS' call sites that rely on it; this file's burn-down target | Open |
| VISIBILITY-1 | Is hidden information hidden from everyone but the controller, or does each player know different things, including what the log names? | The client project | Open |
| TRIGGER-2 | When an opponent can trigger an ability, which opponent does it belong to? | DERIVED, CARDS | Open |
| DERIVED-1 | Can one attack target units of different opponents, and if so, what does "the defending player" mean when there are two? | The client project; CARDS | Rule decided (R60, RULES-4, 2026-12-11): yes, and each defender's controller is a defending player. Open: how `Attack` holds them. Sentinel (R63) and Condemn (R64) ruled 2026-12-12; still to be ruled here: a defender changing control mid-attack (11.4.5 per defender, and the attacking player's teammate in Always Two). |
| RULES-1 to RULES-7 | The questions v9.0 leaves open: where "in player order" starts, trigger and delayed-effect order with 3 or more players, attacks on two opponents' units, control, "your opponent" on older cards, and who makes open-information choices first. See [rules.md](rules.md#decisions). | CHOICE, TRIGGER, DERIVED, CARDS | All ruled 2026-12-11 (R9, R58–R62; RULES-1 deferred for Always Two). RULES-7's scope ruled 2026-12-12: the rule in every game, implemented for 3 or more players only; 1v1 is a separate follow-up. |
| CARDS-4 | Does the sweep sort the lines that use `RelativePlayer.Self` into own and friendly now, or leave that to the Always Two project? | The Always Two project | Open. Recommended: leave it, because it can't be tested until teams exist. The "enemy" checks are rewritten now. |

## External gates and coordination

A **gate** blocks the work named. A **coordination point** doesn't block, but the two pieces of work change the same code.

| Item | Kind | Affects | State (2026-12-11) | Where to check |
|---|---|---|---|---|
| CR v9.0 checked against the plan | Gate | The decisions in TRIGGER and DERIVED; the v9.0 rules #3222 cites (11.4.2, 11.4.3, 7.1.4.A); Appendix C for the held projects | Done. The rules reference is on v9.0 (#3270, merged 2026-12-11); the check is in `rules.md` | RULES; #3270 |
| #3222's unconfirmed answers: where R9's "in player order" starts; its open questions 8 (trigger order), 9 (an attack on units of different opponents) and 10 ("your opponent") | Gate | CHOICE and TRIGGER (R9); TRIGGER-1 (question 8); DERIVED-1 (question 9); CARDS (question 10) | Done. Ruled as RULES-1, 2, 4 and 6 on 2026-12-11 (R9, R58, R60, R62; "in player order" deferred for Always Two). v9.0 made the rest of R9 official. #3222 confirmed R40 and R41 on 2026-12-09 | RULES; #3222's `rulings.md` and `open-questions.md` |
| #3222, the Twin Suns test research | Coordination | RULES (rulings), VOCAB and CHOICE (the meanings of "an opponent"), HARNESS-2 (engine notes), CARDS (per-set lists) | Merged. Its files are in `twin-suns/test-research/`, linked from the plan | #3222 |
| V-39 | Gate | MODEL's second PR | Held by the maintainers | Maintainers only |
| LKI step 3.2, the codemod, merged | Gate | CARDS' stage c | In progress. The codemod and its tooling merged in #3234 (2026-12-07); the sweep follows, two card sets per PR | The LKI decisions document |
| LKI D-38: how a selector receives its candidate | Coordination | VOCAB and CHOICE (`BaseCardSelector`, `CardTargetResolver`, `matchTarget`, cost adjusters) | Decided 2026-12-03: option (b). The candidate stays a `Card`, and a selector callback reads it with `cardStates.getCurrentProperties(card)`, which the codemod writes and the lint rule `lki-read-candidates-now` requires; no callback signature changes | The same document |
| LKI's refactor of `controllerMeetsRequirements` | Coordination | VOCAB, TRIGGER, DERIVED | Planned (engine refactor); phase 4 removes `event.lastKnownInformation` | The same document |
| LKI step 3.4, the authoring guidance | Coordination | CARDS' guidance, which is a second pass after it | Merged with the codemod in #3234 (the migration guide, and the `CLAUDE.md` section on reading a card) | The same document; `long-term-project-docs/lki-migration-guide.md` |
| LKI phase 2, event plumbing | Coordination | MODEL (the flush in `ActionPhase`), DERIVED | Not started; it runs after LKI phase 3 | The same document |
| LKI phase 4, migrating cards | Coordination | CARDS (the same card files; D-28's lint rules) | Not started | The same document |

The LKI decisions document is at [../../lki-redesign-decisions-and-insights.md](../../lki-redesign-decisions-and-insights.md).
Step 3.1 (#3187, merged 2026-12-01) and the codemod's tooling (#3234, merged 2026-12-07) are on `main`, with decisions
D-36 to D-39.

## Burn-down

These metrics show how much of the code still assumes a single opponent. Each number should reach its target by the
milestone named.

| Metric | Target | 2026-11-25 (`4f5ac59b9`) |
|---|---|---|
| `.opponent` in engine code (outside `cards/`) | 0, apart from the getter (M2) | 67 lines in 35 files. 12 are in held projects' areas (game flow 6, undo 5, the Twin Suns format 1); MODEL turns those into explicit single-opponent calls. |
| Explicit single-opponent calls left for held projects | Counted, not reduced: the held projects remove them | Not introduced yet. At kickoff, 12 reads plus conceding's `getOtherPlayer` call are to be converted. |
| `RelativePlayer.Opponent` in engine code | Every remaining line is in VOCAB's terms (M2) | 35 lines |
| Calls to `asConcretePlayer` / `asRelativePlayer` (the `RelativePlayer` round trips) | Each reviewed under VOCAB (M2) | Engine: 4 and 8. Cards: 1 and 13. |
| Calls to `getOtherPlayer()` | 0 (M3) | 3: MODEL 1, game flow 1 (becomes an explicit call), CARDS 1 |
| `.opponent` in card code | 0 (M3) | 300 lines in 232 files |
| `.opponent` in the test helpers | 0 (M3) | 3 lines |
| `RelativePlayer.Opponent` in card code | Rewritten in VOCAB's terms (M3) | 333 lines in 287 files. By property name (an approximation of what each use means): filter 225, actor 93, affected player 11, computed 4. |
| Player-targeting systems that default to the opponent | Resolved as CHOICE-4 decides | 10 systems. 37 calls in card code pass no `target`; roughly 18 of them rely on the default (a heuristic count). |
| Twin Suns TODO markers | All but Blast's are this project's. Blast's two belong to the Twin Suns format project | 11: 5 in the engine (2 of them Blast's), 6 in cards |
| Smoke suite, passing / pending | This project's specs all pass (M2). Specs in held projects' areas stay pending under the project's name | Not built yet (HARNESS) |

Until HARNESS's audit script replaces them, the commands below measure these numbers. Run them from the repo root in Git
Bash.

- In git's default pathspec, `*` matches across `/`. So `server/game/*.ts` covers every TypeScript file under
  `server/game/`, the top-level ones included (377 files with the `.js`).
- The commands that print `file:line` leave out comment lines. To count files instead of lines, replace `wc -l` with
  `cut -d: -f1 | sort -u | wc -l`.
- The role-split commands use `-h`, which drops the prefix, so they can't skip comments or count files.
- The TODO count includes comments, since TODOs are comments.
- The count of calls that rely on a default target came from a one-off scan, which the audit script will automate.
- MODEL adds a command for the explicit single-opponent call once the call has a name.

```bash
NC='^[^:]+:[0-9]+:\s*(//|\*|/\*)'
ENGINE=(-- 'server/game/*.ts' 'server/game/*.js' ':!server/game/cards/*')
CARDS=(-- 'server/game/cards/*.ts')
git grep -nE '\.opponent\b' "${ENGINE[@]}" | grep -vE "$NC" | wc -l                    # engine .opponent
git grep -nE 'RelativePlayer\.Opponent' "${ENGINE[@]}" | grep -vE "$NC" | wc -l        # engine RelativePlayer.Opponent
git grep -nE 'asConcretePlayer\(' "${ENGINE[@]}" | grep -vE "$NC|export const" | wc -l  # engine round trips: asConcretePlayer
git grep -nE 'asRelativePlayer\(' "${ENGINE[@]}" | grep -vE "$NC|export const" | wc -l  # engine round trips: asRelativePlayer
git grep -nE 'as(Concrete|Relative)Player\(' "${CARDS[@]}" | wc -l                      # card round trips (both)
git grep -nE 'getOtherPlayer\(' -- 'server/*.ts' | grep -vE "$NC|public getOtherPlayer" | wc -l   # getOtherPlayer calls
git grep -nE '\.opponent\b' "${CARDS[@]}" | grep -vE "$NC" | wc -l                     # card .opponent
git grep -nE '\.opponent\b' -- 'test/helpers/*' | grep -vE "$NC" | wc -l               # test helpers .opponent
git grep -nE 'RelativePlayer\.Opponent' "${CARDS[@]}" | grep -vE "$NC" | wc -l         # card RelativePlayer.Opponent
git grep -hoE '\b(controller|targetController)\??: *RelativePlayer\.Opponent' "${CARDS[@]}" | wc -l                                       # filter
git grep -hoE '(promptedPlayer|choosingPlayer|playerChoosingOptional|canBeTriggeredBy)\??: *RelativePlayer\.Opponent' "${CARDS[@]}" | wc -l  # actor
git grep -hoE '\b(targetPlayer|player|onlyFromPlayer|createdBy)\??: *RelativePlayer\.Opponent' "${CARDS[@]}" | wc -l                      # affected player
git grep -niE 'TSTODO|TODO.*twin ?suns' -- 'server/*.ts' | wc -l                        # TODO markers
```

**Log**, newest first:

| Date | Commit | Engine `.opponent` | Card `.opponent` | Card `RelativePlayer.Opponent` | Systems defaulting to the opponent | Smoke suite | Note |
|---|---|---|---|---|---|---|---|
| 2026-11-25 | `4f5ac59b9` | 67 lines, 35 files | 300 lines, 232 files | 333 lines, 287 files | 10 | — | Baseline. Measured again with the corrected pathspec, which covers 4 more top-level files; the numbers are unchanged. |

## Merged PRs

Newest first.

| Date | PR | Workstream | What it delivered |
|---|---|---|---|
| 2026-12-14 | #3272 | RULES | #3271's post-merge review settled; RULES-7's scope, R63 and R64; RULES closed. |
| 2026-12-12 | #3271 | RULES | The rules baseline: the plan checked against CR v9.0 in `rules.md`, the seven RULES rulings (R9, R58–R62), and an independent review. |
| 2026-12-11 | #3270 | RULES | The rules reference updated from CR v7.0 to v9.0, with the official Doubles overview. |
