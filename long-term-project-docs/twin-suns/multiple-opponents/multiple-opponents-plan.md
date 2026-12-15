# Multiple opponents: plan

**Status:** draft for kickoff, 2026-11-25. Revised the same day after an independent review, and its findings are applied.
Revised again on 2026-12-01 to build on the Twin Suns test research (#3222), and to leave room for Always Two. Updated
on 2026-12-09 with #3222's confirmed rulings and its tentative answers to this plan's open questions. On 2026-12-10
RULES checked its rules against CR v9.0 ([rules.md](rules.md)), and its rules tables and Appendix C now cite v9.0. On
2026-12-11 the questions v9.0 leaves open were ruled (RULES-1 to RULES-7; R9, R58–R62). On 2026-12-12 RULES closed,
after #3271's post-merge review, which also ruled two attack cases (R63, R64). The same day Phase 1 was cleared to
start (Veld, in the project's Discord), on condition that each Phase 1 workstream's document is reviewed with
ThatSecondMouse (moyerr) before implementation. The plan as a whole is still to be agreed (M0).
Nothing in it is built yet. Progress is tracked in [multiple-opponents-progress.md](multiple-opponents-progress.md), and each workstream
gets its own document in this folder when it starts.

This project moves the engine from "the opponent" to "opponents". Every place that assumes a player has exactly one
opponent should either work with several opponents or fail loudly.

The project is one part of the Twin Suns work. Twin Suns is the multiplayer format for 3–4 players, in which each player
plays against all the others. The other parts are [held for other projects](#held-for-other-projects), and a
higher-level Twin Suns plan may later sit above this one in `long-term-project-docs/twin-suns/`.

Always Two (also called Doubles), a 2v2 format played in teams, is planned for later. This project builds none of it, but
leaves room for it in the design: the player model has teams, and the vocabulary tells a player's own cards, friendly
cards and enemy cards apart.

This document splits the project into workstreams, orders them so that the engine changes which reach furthest land
first, and says how each workstream is run and tracked. It is written so that a developer can pick up a workstream
without having been part of the planning.

**Reading order:**

1. [Scope](#scope).
2. [Rules this project relies on](#rules-this-project-relies-on).
3. [Phases](#phases).
4. The [workstream](#workstreams) you are picking up.
5. That workstream's row in the [tracker](multiple-opponents-progress.md#workstreams).

## Contents

- [Scope](#scope)
- [Rules this project relies on](#rules-this-project-relies-on)
- [Working agreements](#working-agreements)
- [How a workstream runs](#how-a-workstream-runs)
- [Workstreams](#workstreams)
  - [Phase 0: kickoff](#phase-0-kickoff): RULES
  - [Phase 1: foundation (critical path)](#phase-1-foundation-critical-path): MODEL, VOCAB, HARNESS
  - [Phase 2: parallel workstreams](#phase-2-parallel-workstreams): CHOICE, VISIBILITY, TRIGGER, DERIVED
  - [Phase 3: card sweep](#phase-3-card-sweep): CARDS
- [Phases](#phases)
- [Dependencies and parallel work](#dependencies-and-parallel-work)
- [Coordination with the LKI migration](#coordination-with-the-lki-migration)
- [Held for other projects](#held-for-other-projects)
- [Risks](#risks)
- [Glossary](#glossary)
- [Appendix A: who owns which engine file](#appendix-a-who-owns-which-engine-file)
- [Appendix B: workstream document template](#appendix-b-workstream-document-template)
- [Appendix C: rules for the held projects](#appendix-c-rules-for-the-held-projects)

## Scope

**Goal.** Card abilities and the engine work with any number of opponents:

- "An opponent" can be picked from several.
- "Each opponent" and "enemy" cover all of them.
- Every rule that depends on how two players relate picks the right player.

Production stays 1v1 throughout, and every existing format plays exactly as it does today. The design also leaves room
for teams, so that Always Two can be added later without redoing this work.

**In this project:**

- Who a player's opponents are: seat order, seat neighbours, teams (one player per team until Always Two), and
  `opponents`.
- Games with more than two players that can be set up in tests, with enough of setup and the action phase for their
  players to take turns.
- One vocabulary for how players relate, and the engine code that resolves it, including card selection across every
  opponent.
- Choosing an opponent, and effects aimed at one player or at each opponent.
- Hidden information when there are several opponents.
- Triggers from several players, and abilities an opponent can trigger.
- Players taken from events: who collects a Bounty, who the defending player is, and giving control to an opponent.
- Every card implementation that assumes a single opponent.
- The test support all of this needs.

**Held for other projects.** Each is described under [Held for other projects](#held-for-other-projects), with what it
needs from this one.

- Turn structure, beyond the minimum that tests need:
  - setup with 3 or more players;
  - regroup;
  - the prompts in which the player with the initiative chooses first.
- Elimination, and the end of the game.
- The undo request flow.
- The Twin Suns format itself:
  - a format for 3–4 players, and offering it to players;
  - moving the `fauxSuns` counter code over to that format;
  - Blast's damage to each opponent's base.

  The counter and passing rules themselves are already built for `fauxSuns`.
- The client.
- The server: lobbies, matchmaking and stats.
- Always Two (2v2), which builds on this project's teams and vocabulary.

**Already in place.**

- Parts of the engine already work with more players:
  - Arenas are shared zones, filtered by controller.
  - Sentinel is checked per controller.
  - Spectator seats are numbered by index.
  - `getState` keys players by id.
  - Defeat sources record the player responsible.
- The earlier Twin Suns work, the 1v1 `fauxSuns` format, comes from #2390 and its follow-ups. It built the following.
  Treat its patterns as precedents to weigh, not as settled design; see [Working agreements](#working-agreements).
  - **Two leaders per player.**
    - `Player.getAllDeckLeaders()` and an asserting `getSingleLeader()` replaced the single `deckLeader`, and the base
      zone holds a list of leaders.
    - Leaders deploy and ready independently, and both provide aspects.
    - The state sends each player's `leaders` as a list.
    - MODEL-3 weighs it as a precedent.
  - **The counters and their rules (12.4–12.6):** Blast, Plan, and the rules for claiming counters and passing.
    - Their logic already counts players. Pass stays disabled until `min(3, number of players)` counters are claimed,
      which matches 12.6's 4-player rule.
    - The parts that assume a single opponent are Blast's damage, and how `ActionWindow` passes once a player has
      claimed.
    - The state sends who claimed each counter (#2918).
  - **The format.**
    - `Game` receives its format in the game details.
    - The deck-side `IFormatRules` table carries a `leaderCount` for each format.
    - The Twin Suns deck rules are enforced: 80 cards, one copy of each, two leaders, and the pairing rules.
    - The TS26 set is legal in `fauxSuns`, and so is the Unlimited card pool (#2922).
  - **The server.**
    - The second leader is handled in deck import, saved decks, lobby summaries and the ongoing-games list
      (#2919–#2921).
    - `fauxSuns` lobbies are behind the `fauxSunsAccess` feature flag (#3210).
    - The dev test-deck route builds two-leader decks (#3211).
    - SWUStats and SWUBase receive Premier games only. Karabast's own stats are updated for every format.
  - **Tests.**
    - `setupTestAsync` takes a `format` option and a `secondLeader` for each player, with `p1SecondLeader` and
      `p2SecondLeader` on the context.
    - A helper in `GameFlowWrapper` claims the counters to end a `fauxSuns` action phase.
    - The scenario specs are in [test/scenarios/TwinSuns/](../../../test/scenarios/TwinSuns/).
  - **Nothing for multiple opponents.** None of this work covers VOCAB, CHOICE, VISIBILITY, TRIGGER or DERIVED. The
    TS26 cards were implemented for 1v1: 14 of their 78 files read `.opponent`.

**Related work: the Twin Suns test research** (#3222, merged). It works from CR v9.0 and the official Doubles
overview, and it covers both Twin Suns and Always Two:

- judge rulings and deductions on what the rules leave open, R1–R57, and R58–R64 added by RULES (`rulings.md`). This plan cites them by ID;
- the behaviors to test once at the engine level (`engine-test-notes.md`);
- the questions still open (`open-questions.md`). Questions 8–10 were raised for this plan, and RULES has answered them (R58, R60, R62);
- per-set lists of the multiplayer tests each card needs (`card-test-needs/`, generated from `card-notes.json`). There
  are Twin Suns tests for 545 cards (701 notes), and Always Two tests for more. Each note is tagged with the area it
  tests, and its README maps the tags to this plan's workstreams.

Its files are in [`long-term-project-docs/twin-suns/test-research/`](../test-research/): [rulings.md](../test-research/rulings.md),
[engine-test-notes.md](../test-research/engine-test-notes.md), [open-questions.md](../test-research/open-questions.md)
and [card-test-needs/](../test-research/card-test-needs/).

**How much code assumes a single opponent**, measured at `4f5ac59b9`:

- `.opponent` in engine code: 67 lines in 35 files. 12 of them are in areas held for other projects (corrected from 11
  in MODEL's review: Blast's read was listed under the Twin Suns format but not counted).
- `.opponent` in card code: 300 lines in 232 files.
- `.opponent` in the test helpers: 3 lines.
- `RelativePlayer.Opponent` in card code: 333 lines in 287 files.
- Calls that convert between real players and `RelativePlayer` (`asRelativePlayer`, `asConcretePlayer`): 12 in the
  engine, 14 in cards.
- Ten systems that target a player, which fall back to the opponent when no target is given.
- Shapes that no search finds. Examples are a single "previous player passed" flag, or an attack's single defending
  player. The workstreams list the ones found so far.

The [tracker](multiple-opponents-progress.md#burn-down) measures these numbers again as work lands.

## Rules this project relies on

These come from CR **v9.0** (10/9/26), checked by RULES on 2026-12-10 ([rules.md](rules.md) has each rule and what
changed since v7.0). The repo's copy is in `.claude/reference/swu-rules/`:

- §11–12 in [09-special-rules.md](../../../.claude/reference/swu-rules/09-special-rules.md);
- 1.18 in [01-overview.md](../../../.claude/reference/swu-rules/01-overview.md);
- 6.3 in [04-combat.md](../../../.claude/reference/swu-rules/04-combat.md);
- Bounty in [05-keywords.md](../../../.claude/reference/swu-rules/05-keywords.md);
- the official Doubles overview in [10-doubles-overview.md](../../../.claude/reference/swu-rules/10-doubles-overview.md);
- the [clarifications](../../../.claude/reference/swu-rules/clarifications/), which still quote some v7.0 numbers.

Where the rules are silent, the second table below lists the rulings and deductions from the Twin Suns test research
(#3222) that this project relies on. [Appendix C](#appendix-c-rules-for-the-held-projects) keeps the rules notes for
the held projects.

**Settled by the rules:**

| Topic | Rule | What the engine must do |
|---|---|---|
| "An opponent", "opponents" | 11.4.2 | "An opponent" is any one other player, so one has to be picked; for an ability that affects only one opponent, the player who played or controls the card chooses which. "Opponents" and "each opponent" mean all the other players. In Always Two, only the other team's players are opponents (R2, R35). |
| Turn order | 11.2.1–11.2.3 | Players take turns clockwise from the first active player, and mulligans go clockwise from the active player. This project needs only the rotation. Each player has their own part of each arena; that is a layout question, so the shared arena zones stay. |
| End of the action phase | 11.2.4, 1.15.5.B | The phase ends when every player has passed consecutively. A player who takes the initiative is "considered to have passed" (1.15.5.B), so it counts as a pass. |
| Sentinel | 11.4.4 | Sentinel protects only its controller's units and base, and only from attackers in the same arena. The engine already does this. In Always Two, a Sentinel protects its whole team; that belongs to the Always Two project. |
| Attack target | 6.3.1 | A unit attacks "an enemy unit or an opponent's base", and the opponent who controls what is attacked is the defending player. A unit that attacks 2 units may attack units of different opponents; each defender's controller is then a defending player, and an effect on "the defending player" applies to each (R60). |
| Defender changes control | 8.27.3, 11.4.5 | If the defending unit goes to a player other than the attacker, the attack continues, with the new controller as the defending player. Today the engine drops a defender whenever it changes control, which is right only with two players (8.27.3). |
| Who defeated a unit | 1.18.1 | In this order: the controller of the unit whose damage defeated it; the controller of the ability that defeated it; nobody, if it happened in the regroup phase or when a lasting effect expired; the last player whose ability or effect changed its remaining HP; otherwise the active player. Bounty depends on this. |
| Bounty | 7.5.13.F–G | The opponent who defeated or captured the unit collects. A player who defeats or captures their own unit chooses an opponent to collect. Who defeated the unit follows 1.18.1, where the controller of the unit whose damage defeated it (1.18.1.A) comes before the controller of the ability that did (1.18.1.B). |
| Effects on several players | 7.1.4, 7.1.4.A, 11.4.3 | If an ability affects several players and they can be affected at the same time, they are. Otherwise the controller of the card chooses the order. Choices about hidden information are made independently and resolved at the same time; choices about open information are made in sequence and resolved at the same time. |
| Elimination | 11.3 | An eliminated player's own cards are removed from play; cards others own in their play area go to their owners' discard piles. Neither counts as defeated or discarded, so nothing triggers. Their waiting triggers are ignored. Their base can't be healed and abilities can't affect them. Lasting and delayed effects they created earlier in that round remain (11.3.3), and an initiative counter they held returns to the centre. Belongs to the game-flow project; MODEL needs "can't be affected". |

**Rulings and deductions this project relies on**, from #3222's `rulings.md` and `engine-test-notes.md`:

- **Official:** stated in the CR or the Doubles overview.
- **Judge:** a judge ruling.
- **Deduced:** a reading that follows from the official text but isn't stated.
- **To confirm:** not yet confirmed by an official source.

| ID | What it says | Status | Used by |
|---|---|---|---|
| R1, R45 | "An opponent" in a static condition or a constant ability involves no choice. It holds while any one opponent meets it. | Deduced (R1); judge (R45) | VOCAB, CARDS |
| R40 | In any ability that isn't constant (a trigger such as When Played or On Attack, an action ability, an event), the controller chooses which opponent a condition about "an opponent" is checked against. They may choose one for whom it isn't met. | Official (CR 11.4.2, the Doubles overview), except choosing one for whom it isn't met: judge | VOCAB, CHOICE, CARDS |
| R55 | "An opponent" repeated in separate sentences is a separate choice each time, and may be a different player. | Judge | VOCAB, CARDS |
| R18 | "If [condition] an opponent, [effect on] that opponent": the controller chooses an opponent for whom the condition holds, and the effect applies to that opponent. | Deduced | VOCAB, CARDS |
| R17 | A comparison or total over "enemy units" pools every opponent's units. It isn't worked out per opponent. | Deduced | VOCAB, CARDS |
| R14, R16 | A count of an opponent's nth card or action, and "their previous action", are kept per opponent. | Deduced | VOCAB, CARDS |
| R51 | Unqualified wording ("a player", "a unit", "a base") is unrestricted: any such object, whoever controls it. | Judge | VOCAB, CARDS |
| R29 | Several "enemy" cards may come from any mix of opponents, unless the card names one player. "Its controller" means each card's own controller. | Deduced | CHOICE |
| R30 | "Choose any number of players, opponents or bases" allows any subset, including none and all. An exact count ("choose 2 players") works for any number of legal players. The engine can't do either yet. | Deduced | CHOICE |
| R7 | "The player to their right" is the player before them in turn order. | Deduced | MODEL |
| R9 | An ability that affects several players resolves simultaneously if it can; otherwise the controller chooses the order each player is affected in (for an event, the player who played it). Choices about hidden information are made in secret, then resolve together. Choices about open information are made one at a time, each player seeing the earlier ones, then resolve together; the controller chooses who chooses first, unless the card states an order (every game; this project implements it for 3 or more players only). "In player order" is turn order from the player who played or controls the card, who goes first if they take part; otherwise the first opponent clockwise from them goes first. R9 doesn't set the order of triggers. | Official (CR 7.1.4, 7.1.4.A, 11.4.3); who makes open-information choices first: judge (RULES-7); seeing earlier choices: deduced; "in player order": judge (RULES-1), Always Two deferred | CHOICE, TRIGGER |
| R58 | With 3 or more players, the active player picks one player at a time to resolve all of their triggers (extending 7.6.10), and may wait to see each resolve before picking the next. Each player orders their own. | Supported by 7.6.10 ("one player at a time"); judge for 3 or more (RULES-2) | TRIGGER |
| R59 | Delayed effects that resolve at the same time (7.7.4.E) follow the same rule as R58. | Judge (RULES-3) | TRIGGER |
| R60 | A unit that attacks 2 units may attack units of different opponents. Each defender's controller is a defending player, and an effect on "the defending player" applies to each; each defender's excess Overwhelm damage goes to its controller's base. | Judge (RULES-4) | DERIVED, CARDS |
| R61 | "Their opponent" in the control rules means any other player: a player told to take control of a unit may take any eligible unit, whoever controls it now, and keeps it until it leaves play or another player takes control of it. An endpoint in the effect ("At the start of the regroup phase, its owner takes control of it") resolves as written, even after a later change of control. The engine keeps only owner and current controller; who a card was taken from, if it ever matters, comes from the take-control event or last-known information. | Judge (RULES-5); the endpoint after a later change of control: deduced | DERIVED, CARDS |
| R62 | "Your opponent" on 11 older cards reads as "an opponent", with R40's choice. All 11 are Bounty reminder text, so the Bounty rule (R41) decides who collects. | Judge (RULES-6) | CARDS |
| R63 | When one attack has defenders of different opponents (R60), the Sentinel check runs per defending player: a Sentinel limits only the targets chosen from its controller's units. In Always Two it runs per opposing team. | Deduced (7.5.11, 11.4.4), confirmed by judge; Always Two official | DERIVED |
| R64 | Condemn on Darth Maul keeps both defenders. Each defending player may disclose, in an order Maul's controller chooses, and each disclosure gives its own -6/-0. | Judge | DERIVED |
| R20, R25 | "You" in a granted ability is the controller of the card that has it. When your card lets you use another unit's ability, "you" in that ability is you. | Judge (R20); deduced (R25) | TRIGGER |
| R41 | The Bounty rule holds with more players: the opponent who defeated or captured the unit collects it, and a player who defeats or captures their own unit chooses the opponent. In Always Two, a teammate who defeats or captures it chooses which enemy collects. | Official (CR 7.5.13.F–G), except the teammate case: judge | DERIVED |
| R54 | After a card returns a unit to its owner's hand, "that player" is the owner, not the controller. | Judge | CARDS |
| R3, engine notes | A reveal is seen by every player. A look is private to the player who looks. A disclose uses only your own hand and aspects. In Always Two, teammates may look at each other's hands and resources at any time, though a card one is told to look at stays private to them. | Official for hands, resources and looks (the Doubles overview); deduced for reveals and discloses | VISIBILITY |

**Not settled.** The questions v9.0 left open were ruled as RULES-1 to RULES-7 (R9, R58–R62);
[rules.md](rules.md#decisions) has the options and each decision. Two things stay open:

- **A defender changing control mid-attack**, when an attack has defenders of different opponents. Of the three
  attack cases R60 left open, Sentinel and Condemn were ruled on #3271's review (R63, R64); this one is deferred to
  [DERIVED-1](#phase-2-parallel-workstreams), to be ruled when DERIVED reaches it.
- **The Always Two half of RULES-1** is left to the Always Two project (#3222's open question 7).

## Working agreements

- **1v1 does not change.**
  - Every PR keeps the full normal and undo suites green, and `npm run capture-states -- --check` too, as CI already
    requires.
  - A capture that changes on purpose is regenerated in the same PR, and agreed with the client.
- **Fail loudly.**
  - Code that still assumes a single opponent fails with a `Contract` error in a game with 3 or more players. It never
    quietly picks one of the players.
  - Where no search can find such an assumption, the workstream that owns it adds an assert or a pending smoke spec.
- **Right by default for card authors.**
  - "An opponent" resolves by itself in 1v1, and prompts when there are several opponents, without the card doing
    anything special.
  - A mistake shows up at the call site, or fails the type check or lint.
- **One vocabulary.** Every workstream uses VOCAB's terms and helpers. None adds its own way of resolving players.
- **Players are identified by id or by object identity, never by name.** Two players may share a display name.
- **Leave room for teams.**
  - Always Two comes later, but the model and the vocabulary already tell three things apart:
    - a player's **own** cards;
    - **friendly** cards, meaning their own and their teammates';
    - **enemy** cards, meaning their opponents'.
  - Until Always Two, own and friendly are the same set, and every other player is an opponent.
  - Code written in this project says which of the three it means, even where today's answer would be the same.
- **Derive relationships, track what changes.**
  - Opponents and turn order are worked out from a fixed seat order and from each player's tracked state.
  - Anything that changes during a game is tracked state, so undo works.
- **The rules are the spec.** A decision cites a CR section with its version, or a ruling. An open rules question is
  recorded and asked, not guessed.
- **Faux Suns precedents are held loosely.**
  - The Faux Suns work was built for 1v1, before this design existed.
  - Where this plan leans on one of its patterns, that pattern is a starting point, not a constraint. Examples are
    `getSingleLeader()` for MODEL-3, `IFormatRules.leaderCount` for MODEL-2, and the `secondLeader` setup key for
    HARNESS.
  - Re-evaluate each one as the broader design takes shape. If the design points elsewhere, follow the design. The Faux
    Suns code can change to match it.
- **Stay in scope.**
  - Work that belongs to a held project goes to that project.
  - When this project meets single-opponent code in a held project's area, it doesn't generalize it. It makes the
    assumption explicit (MODEL-3) and moves on.
- **Plan around the LKI migration.** See [Coordination with the LKI migration](#coordination-with-the-lki-migration).
- **Games with more players stay in tests.** Nothing in this project makes them reachable from a lobby. That is the
  Twin Suns format and server projects' work.
- **Security.**
  - Anything exploitable found along the way goes to the maintainers privately, as `CLAUDE.md` says. Examples are hidden
    information reaching the wrong player, or a player acting out of turn.
  - It never goes in these documents, which cite such items only by their ID.
- **The owner reviews and commits.** An assistant working on this does not run `git commit`.

## How a workstream runs

Each workstream goes through four stages, which the tracker records:

- **a. Investigate.**
  - Create the workstream's document from the [template](#appendix-b-workstream-document-template).
  - Map the current code and the rules that apply, starting from the pointers below and from
    [Appendix A](#appendix-a-who-owns-which-engine-file).
  - List the open decisions, each with its options and a recommendation.
- **b. Decide.**
  - The maintainers settle each decision, and the document records who decided and when.
  - For the Phase 1 workstreams (MODEL, HARNESS, VOCAB), the workstream document is reviewed with ThatSecondMouse
    (moyerr) and Veld before stage c starts, because their decisions are foundational for the whole effort (asked by
    Veld, 2026-12-12).
  - A decision that constrains other workstreams or projects also goes in the tracker's decision register.
- **c. Implement.**
  - Work in small PRs.
  - Each behavior gets a spec in a game with 3 or more players: switch on the smoke suite's pending spec, or add one.
  - 1v1 stays unchanged.
  - The one exception is MODEL's first PR. It lands before tests can build such games, so the 1v1 suites cover it, and
    its specs with more players arrive with HARNESS's first PR.
- **d. Close.**
  - An independent review of the decisions and the changes.
  - Then update the tracker, the metrics and the list of merged PRs.

Stage a can start for any workstream at kickoff. Only stage c waits on other workstreams. Usually it waits only on the
API it builds on, not on the whole workstream; the [dependency table](#dependencies-and-parallel-work) says which.

**Naming.**

- Workstream documents live in this folder, named after the workstream ID in lowercase: `model.md`, `vocab.md`, and so
  on.
- Decision IDs are prefixed with the workstream: `MODEL-1`, `CHOICE-3`.
- Workstream IDs stay unique across the Twin Suns projects, so a decision ID means the same thing anywhere.

## Workstreams

The three Phase 1 workstreams are the foundation and the critical path. They reach furthest into the engine. Between
them, they make every `.opponent` read fail loudly in tests, which turns most of the remaining work into failing specs.
The Phase 2 workstreams then work through those specs.

[Appendix A](#appendix-a-who-owns-which-engine-file) assigns each engine site found so far to a workstream or a held
project. That covers the files matched by the searches, plus the sites the review found by reading.

### Phase 0: kickoff

**RULES: the rules baseline.** Size S, mostly reading. Workstream doc: [rules.md](rules.md).

Status, 2026-12-12: done. The rules reference update is #3270 (merged 2026-12-11). The check against v9.0, in
[rules.md](rules.md), and the seven rulings (RULES-1 to RULES-7, 2026-12-11) are #3271 (merged 2026-12-12); this
document's tables and Appendix C follow them, and each answer is in the workstream that waits on it. RULES closed with
the Phase 0 follow-up (#3272), which settled #3271's post-merge review.

- ✅ Start from #3222's `rulings.md`, which already works from CR v9.0 and the official Doubles overview. Reconcile the
  tables in this document with it.
- ✅ Check CR v9.0 (swudb.com/rules, which needs a browser to read) against the tables in this document. Check these rules:
  - §11–12, including 11.4.2 and 11.4.3, which #3222 cites for R40 and R9;
  - the rules worded for two players:
    - §5 (setup, the phases, the end of the game);
    - 1.5.2 (control);
    - 1.17 and 4.7.4 (hidden information);
    - 1.18 (responsibility for defeats);
    - 6.3.1 (attack targets);
    - 7.1.4 (and 7.1.4.A, which #3222 cites for choices made at the same time), and 7.6.9–7.6.11;
    - 7.7.4.E (the order of delayed effects), found by the check;
    - Bounty (7.5.13).
- It is one reading for all the Twin Suns projects. Answers that belong to held projects go in
  [Appendix C](#appendix-c-rules-for-the-held-projects) until those projects start.
- ✅ Update `.claude/reference/swu-rules/` to v9.0, and add the official Doubles overview (#3270).
- ✅ Ask for rulings on the open questions (RULES-1 to RULES-7), and hand each answer to the workstream that needs it.
- ✅ Confirm the answers from #3222 that this project relies on:
  - R9: v9.0's 11.4.3 and 7.1.4.A make it official, RULES-1 ruled on "in player order" (Always Two deferred), and
    RULES-7 on who makes open-information choices first;
  - open questions 8, 9 and 10 are now ruled (R58, R60, R62).

  #3222 confirmed R40 and R41 on 2026-12-09. Both are official, apart from two judge rulings: choosing an opponent who
  doesn't meet the condition (R40), and the Always Two teammate case (R41).

### Phase 1: foundation (critical path)

**MODEL: the player model, seat order, and games with more players.** Size M, in two PRs. Code: `Game`, `Player`,
`ActionWindow`, `ActionPhase`. Workstream doc: [model.md](model.md).

**First PR:** seat order, teams, opponents, and allowing more players.

- **Seat order.**
  - The seat order is an explicit array, fixed when the game is created, in the order the players are given to `Game`.
    How a lobby assigns seats belongs to the server project.
  - Today `getPlayers()` returns players in the key order of `playersById`. That order follows the ids only by accident,
    because JavaScript orders integer-like keys numerically.
  - Seat neighbours come from the seat order. "The player to their right" is the player before them in turn order (R7).
    Always Two seats teammates side by side (R8), so the seat order can't assume that each player is alone.
- **Teams.**
  - Every player belongs to a team, fixed when the game is created. Until Always Two, each player is a team of one.
  - Opponents, teammates and friendliness are all worked out from team membership (MODEL-4).
- **Turn order.**
  - Turn order is derived from the seat order.
  - `getPlayersInInitiativeOrder` sorts with a comparator that ignores its second argument, so it can only order two
    players. It becomes the real turn order, which changes nothing for two players.
  - Its callers in setup and regroup belong to the game-flow project. With more players they then run clockwise, which
    provisionally answers Appendix C's question about the order of setup and regroup.
- **Opponents.**
  - `player.opponents` is derived from the seat array by identity: the players on other teams. Until Always Two, that
    means every other player.
  - It replaces the player's own call to `getOtherPlayer`. `getOtherPlayer` matches players by name. The game-flow
    project owns conceding, which also calls it, and CARDS owns the one card that calls it.
  - There is no `eliminated` flag. Elimination belongs to the game-flow project, and MODEL-1 settles what `opponents`
    will mean once it exists.
- **Retiring `.opponent`.**
  - `.opponent` becomes a deprecated getter that asserts there is exactly one opponent.
  - Reads in held projects' areas become an explicit single-opponent call, which also fails when there are more players.
    At kickoff that is 12 reads: setup's initiative choice, the win check, timeouts, losing the game, the undo
    request flow, and Blast.
  - What remains on `.opponent` is then this project's work.
- **Games with more than two players.**
  - Today `Game` asserts exactly two players, at "TODO TWIN SUNS". It should accept more when MODEL-2's switch allows it.
  - Such games are reachable only from tests.

**Second PR**, after HARNESS's first PR and the maintainer-held item V-39: enough of the action phase, and of prompts, for
these games to run in tests.

- **Passing.**
  - The turn passes to the next player who hasn't passed.
  - The phase ends when every player has passed consecutively. Today a single boolean records whether the previous
    player passed (`prevActionPhasePlayerPassed` on `Game`, set from `ActionPhase`, kept in snapshots). Once
    `ActionWindow` stops reading `.opponent`, that boolean would end the phase after any two passes in a row.
  - The `fauxSuns` rule that a player who claims a counter has passed for the rest of the phase (`passedActionPhase`,
    set in `ClaimCounterSystem`) has to keep working. `ActionWindow.pass` handles it today by checking
    `opponent.passedActionPhase`. With that rule kept, the counter and passing rules work with more players.
- **The action window.**
  - It offers every opponent's discard pile, not just `.opponent`'s.
  - It clears every other player's highlights, and so do the card-selection prompts.
- **Menu prompts.** Every menu prompt sends a summary of the cards it involves. Each card goes through
  `Card.isHiddenForPlayer`, which today fails for any third player. It should treat every player who isn't the card's
  controller alike.
  - CHOICE, TRIGGER and DERIVED all need this, which is why it is in Phase 1.
  - It doesn't settle VISIBILITY-1: VISIBILITY can still refine who knows what.

**Start from:**

- [Game.ts](../../../server/game/core/Game.ts): `getPlayers`, `getOtherPlayer`, `getPlayersInInitiativeOrder`,
  `rotateActivePlayer`, `prevActionPhasePlayerPassed`, and the constructor's assert on the number of players.
- [Player.ts](../../../server/game/core/Player.ts): `opponent`.
- [ActionWindow.ts](../../../server/game/core/gameSteps/ActionWindow.ts).
- [ActionPhase.ts](../../../server/game/core/gameSteps/phases/ActionPhase.ts).
- [Card.ts](../../../server/game/core/card/Card.ts): `isHiddenForPlayer`.
- [SwuSetData.ts](../../../server/utils/deck/SwuSetData.ts): `IFormatRules`.

**Decisions:**

- **MODEL-1:** Once elimination exists, do eliminated players stay in `getPlayers()`, and are they left out of `opponents`
  and turn order? This project settles what the API means; the game-flow project builds it. Recommended: they stay in
  `getPlayers()`, and `opponents` and turn order skip them.
- **MODEL-2:** What switch allows a game with more players, and where does the player count live? The options:
  - a stub format entry for 3–4 players with no capabilities (no counters, no rules of its own), which the Twin Suns
    format project later fills in;
  - a setting on the game that allows more players in any format.

  Either way, this project does no format work. Either could build on what the Faux Suns work left, although, like every
  Faux Suns precedent, that is to be re-evaluated against the broader design:
  - `Game` already receives its format;
  - the deck-side `IFormatRules` table already holds a `leaderCount` for each format, which the deck validator and the
    dev test-deck builder read. A player count would sit beside it.
- **MODEL-3:** How is `.opponent` retired? Recommended:
  - the asserting getter;
  - the explicit single-opponent call in held projects' areas;
  - deleting the getter when CARDS finishes.

  The Faux Suns work did something similar for leaders. It replaced `deckLeader` with a list and an asserting
  `getSingleLeader()`, and the remaining single-leader callers say why they're safe (the stat handlers: "only ever
  invoked for Premier-format games").

  One option is for the explicit call to follow that pattern and be named `getSingleOpponent()`. Treat that as a
  starting point, to be re-evaluated with VOCAB's design rather than adopted because Faux Suns did it.

  Faux Suns could delete `deckLeader` outright, because card code never read it. `.opponent` needs a temporary getter
  instead: 232 card files read it, and the LKI codemod is about to rewrite those files.
- **MODEL-4:** How are teams modelled? Recommended:
  - each player has a team id, fixed when the game is created, with one player per team outside Always Two;
  - opponents, teammates and friendliness are all derived from it, never stored separately.

  The Always Two project then changes only how teams are assigned, not what they mean. Seating within a team (R8, and
  #3222's open question 7) is the Always Two project's decision.

**VOCAB: the vocabulary for how players relate.** Size L: design first, then the engine changes. Code: the ability
machinery. This workstream reaches furthest of all.

- **What `RelativePlayer.Opponent` means.** In 1v1 every meaning lands on the same player. Classify each use by what it
  means, not by the name of the property it is in. There are four cases:
  - **A filter**: any or each opponent, which resolves to a set. Examples:
    - `controller` and `targetController` in most uses;
    - `onlyFromPlayer` (damage from any enemy card, for example Lurking TIE Phantom). `DamageModificationAbility`
      resolves it to `controller.opponent`, and `Interfaces.ts` carries a TSTODO to accept an array;
    - `canBeTriggeredBy`, checked once per player. TRIGGER-2 decides which of those players owns the ability.
  - **Exactly one player.** It can be the only opponent, a chosen one, or one taken from context: a target's controller,
    the defending player, the player who defeated the unit. Examples:
    - an opponent who makes a choice;
    - the player an effect is aimed at;
    - the player granted a permission ("choose an opponent… they may play it": Stolen AT-Hauler).
  - **Each opponent in turn.** The step repeats for each opponent, and filters inside it are relative to the player
    acting. Examples are Admiral Ozzel's "each opponent may ready a unit" and Guerilla Insurgency's "each player defeats
    a resource they control".
  - **The player themself** (`Self`). Its meaning doesn't change in this project. The vocabulary still names its two
    meanings, which separate in Always Two:
    - **own:** this player only. Examples are your hand, deck and discard pile, playing cards, paying costs, Exploit and
      Coordinate;
    - **friendly:** this player and their teammates. Most card text that says "friendly" means this (R24, a judge
      ruling).

    CARDS-4 decides whether the card sweep sorts the lines that use `Self` into these two meanings, or leaves that to
    the Always Two project.
- **What "an opponent" means, from #3222's rulings.** VOCAB-1 needs a term for each of these, so CARDS can say which one
  a card means:
  - **A condition about "an opponent" that is always on.** This covers static conditions and constant abilities: true
    while any one opponent meets it, with no choice (R1, R45).
  - **A condition in an effect that resolves.** The controller chooses which opponent it is checked against, and may
    choose one who doesn't meet it (R40). Each sentence gets its own choice (R55).
  - **"If … an opponent, … that opponent".** The controller chooses an opponent who meets the condition, and the effect
    applies to that opponent (R18).
  - **Pooled.** A comparison or total over "enemy units" counts every opponent's units together (R17).
  - **Per opponent.** Counts of an opponent's cards or actions, and "their previous action", are kept separately for each
    opponent (R14, R16).
  - **Unqualified wording.** "A player", "a unit" and "a base" are unrestricted (R51).
- **"Enemy" means controlled by an opponent**, which is not the same as "not mine". A check like
  `card.controller !== context.player` gives today's answer with any number of single-player teams, but the wrong answer
  once a teammate exists. The vocabulary's "is an opponent of" replaces it.
- **The tracker's split by job** (filter 225, actor 93, affected player 11) goes by property name, so it is only an
  approximation.
- **Two central helpers.** One resolves to a set. The other resolves to exactly one player, and fails when there is more
  than one candidate.
- **Engine code that resolves players goes through the helpers:**
  - the target resolvers and `AbilityResolver`;
  - `controllerMeetsRequirements` in `CardAbility` and `TriggeredAbility`, and the sub-step player in `CardAbilityStep`.
    TRIGGER-2 decides what these mean for abilities that opponents can trigger;
  - `BaseCardSelector`, both gathering candidates and filtering by controller. It gathers only `context.player`'s and
    `.opponent`'s cards, so a third player's cards are never offered, not even their base as an attack target;
  - player matching in `OngoingPlayerEffect` and `OngoingCardEffect`;
  - `PlayPermission`, and the cost library;
  - `DamageModificationAbility`'s `onlyFromPlayer`.
- **Round trips through `RelativePlayer`.** Several places turn a real player into a relation and back. Once "opponent"
  means more than one player, the answer changes without any error:
  - `OngoingAllCardsForPlayerEffect`, fed by `AllCardsForPlayerLastingEffectSystem`: an effect aimed at player 3 lands on
    whichever player `.opponent` names;
  - `hasTargetsChosenByPlayer` in `SelectCardSystem`, `ChooseNumberSystem` and `SelectChoiceSystem`, which compares
    relations, so every opponent matches;
  - `PutIntoPlaySystem`'s `controller`, typed as a `Player` or a `RelativePlayer`. This one is low priority;
  - `EnumHelpers.asConcretePlayer` and `asRelativePlayer`, which all of these use (12 calls in the engine, 14 in cards).
- **Types.** Properties typed as `RelativePlayer` in `Interfaces.ts`, `TargetInterfaces.ts` and `OngoingCardEffect.ts`,
  with their implicit defaults. An enum is required there, which forces the round trips above. This is part of VOCAB-1.
- **Helpers for card code**, on `Player` and `Game`:
  - opponents and teammates;
  - "is an opponent of", and "is friendly to";
  - enemy units and bases across all opponents;
  - comparisons for "any opponent" and for "each opponent", and pooled totals.
- **Start from:**
  - [Constants.ts](../../../server/game/core/Constants.ts) (`RelativePlayer`);
  - [EnumHelpers.ts](../../../server/game/core/utils/EnumHelpers.ts);
  - [TargetResolver.ts](../../../server/game/core/ability/abilityTargets/TargetResolver.ts) (`getChoosingPlayer`);
  - [BaseCardSelector.ts](../../../server/game/core/cardSelector/BaseCardSelector.ts) (`findPossibleCards`, `canTarget`);
  - [Interfaces.ts](../../../server/game/Interfaces.ts) and [TargetInterfaces.ts](../../../server/game/TargetInterfaces.ts).
- **Decisions:**
  - **VOCAB-1:** What is the vocabulary? It has to cover:
    - the four cases, with own and friendly named apart;
    - the meanings of "an opponent" listed above;
    - the types.

    Does it extend `RelativePlayer`, or replace it?
  - **VOCAB-2:** Where is a chosen opponent carried? Recommended: in `context` (for example `context.targets`), never as
    a new argument to selector callbacks. See the LKI section.
  - **VOCAB-3:** Where do the helpers live? Recommended: on `Player` and `Game`, not on `Card`.
  - **VOCAB-4:** Until CHOICE lands, what happens when a resolution that needs exactly one player has more than one
    candidate? Recommended: a `Contract` failure. Filters and the "each opponent in turn" case never fail this way.

**HARNESS: tests with more players, a smoke suite, an audit.** Size M. Code: `test/helpers/`, `test/stateCaptures/`.

- **First PR: games with more players, through setup.**
  - `setupTestAsync` accepts `player3` and `player4`, with `p3Base`, `p3Leader` and so on. The specs that use `player2`
    (`git grep -lE 'player2' -- 'test/**/*.spec.ts'` finds 2,172 files) stay untouched.
  - Card props must stay usable when four boards hold the same cards.
  - Every spec, including those that start in the action phase, plays the real setup phase. The harness chooses the
    initiative there by clicking "Yourself" or "Opponent", and the "Opponent" path is held for the game-flow project.
  - So HARNESS adds a test-only path through setup. It sets the game's existing `preselectedFirstPlayerId` to the player
    meant to start with the initiative, and always clicks "Yourself". The mulligan and resource prompts already wait on
    every player. The game-flow project later replaces this path with the real multiplayer setup.
- **What the Faux Suns work already provides:**
  - **The `format` option.** Specs set it to `'fauxSuns'`.
  - **The `secondLeader` key for each player.** It shows the pattern for new setup keys: `GameStateBuilder` and
    `DeckBuilder` read it, and the context gets `p1SecondLeader` and `p2SecondLeader`.
  - **The counter-claiming helper.** `GameFlowWrapper`'s helper claims the counters to end a `fauxSuns` action phase.
    - It picks the active player from `[player1, player2]`, so it needs extending to more players.
    - Its comment says the second player claims both remaining counters. The code, like 12.5, gives each player one
      counter per round, so in 1v1 the phase ends at the second claim. The "Pass becomes enabled once all three tokens
      are claimed" spec in `TwinSuns.spec.ts` has a similar stale comment.
- **Helpers that hard-code two players:**
  - `IntegrationHelper`'s player list, and its check for unresolved prompts, which looks only at `player1` and `player2`;
  - `GameFlowWrapper`'s player pairs and its one-argument sort comparators;
  - `Util.formatBothPlayerPrompts`;
  - `DeckBuilder`'s `opponentAttachedUpgrades` and `unitsCapturedByOpponent`;
  - `PlayerInteractionWrapper`'s `opponent` lookups and `get opponent()`;
  - `GameStateBuilder`.

  The 3 `.opponent` reads among them must be gone before M3 deletes the getter.
- **The dev schema.** The setup schema is shared with the dev test-game setups and the bug-report export. Those two
  accept more players in the server project.
- **Undo mode.** `npm run test-undo` replays every spec, so specs with more players exercise snapshots and rollback, and
  those must work. Each rollback also calls the bug-report export. It returns an error object, not an exception, for
  more than two players, so it is harmless here. The undo request flow belongs to the undo project.
- **Captures.** Capture participants are fixed to `player1`, `player2` and a spectator (`test/stateCaptures/StateCapture.ts`),
  and `CLAUDE.md`'s captured-states section assumes two players. Changing either depends on HARNESS-3.
- **Smoke suite.**
  - A multiplayer smoke suite goes under `test/scenarios/`, with one pending spec per known gap, so progress can be
    counted.
  - A pending spec in a held project's area carries that project's name, and stays pending.
  - Scenarios must not reduce a base to 0 HP, because the win check is held.
  - The Twin Suns section of #3222's `engine-test-notes.md` is the starting list for HARNESS-2. It covers:
    - attack targeting per opponent;
    - "an opponent" chosen and kept through the ability;
    - "each opponent" covering every opponent;
    - Sentinel per controller;
    - indirect damage;
    - choosing any number of players;
    - choices made in turn.

    Its elimination items belong to the game-flow project.
- **Audit script.** A script that prints the tracker's burn-down metrics, including the `RelativePlayer` round trips and
  the test helpers' reads.
- **Start from:**
  - [IntegrationHelper.js](../../../test/helpers/IntegrationHelper.js) and
    [IntegrationHelper.d.ts](../../../test/helpers/IntegrationHelper.d.ts);
  - [GameStateBuilder.js](../../../test/helpers/GameStateBuilder.js);
  - [GameFlowWrapper.js](../../../test/helpers/GameFlowWrapper.js) (`skipSetupPhase`, `selectInitiativePlayer`).
- **Decisions:**
  - **HARNESS-1:** What are the setup schema and the context names for players 3 and 4? The schema should leave room for
    a team on each player, for Always Two.
  - **HARNESS-2:** Which smoke scenarios make up M2's exit list?
  - **HARNESS-3:** `CLAUDE.md` asks for a control-chain capture in the PR that introduces a new kind of prompt. Does that
    apply now to prompts that only games with 3 or more players can reach? Recommended: yes, so that the contract is on
    record. Capture specs must then be able to name players 3 and 4, and `CLAUDE.md`'s section changes with them.

### Phase 2: parallel workstreams

Any of these can be in stage a from kickoff. Their stage c needs Phase 1's APIs; see the
[dependency table](#dependencies-and-parallel-work).

**CHOICE: choosing a player, and effects aimed at players.** Size L. It is on the critical path, because DERIVED and CARDS
need it.

- **`PlayerTargetResolver` for more players.**
  - Choices are named by player, not "You" and "Opponent".
  - Each player's button carries its own `arg`. Today a multiple-player choice maps a click back by its button text,
    which two players with the same name would break.
  - The resolver gets a real legality check: today `hasLegalTarget` always returns true.
- **A "choose an opponent" step.**
  - It chooses automatically when only one opponent is legal, which is always so in 1v1.
  - Later steps and dependent targets can refer to the opponent it picked.
  - Each sentence that says "an opponent" makes its own choice (R55). The controller may choose an opponent who doesn't
    meet the card's condition (R40).
  - Its timing relative to costs is decided here. The engine already holds back a target that an opponent chooses until
    the costs are paid.
- **"Each opponent" across several players**, for effects aimed at players.
- **Choosing several players** (R30).
  - "Choose any number of players, opponents or bases" allows any subset, including none and all. "Choose 2 players"
    works for any number of legal players.
  - The engine can't do this yet: `PlayerTargetResolver`'s multiple-player mode only ever offers two buttons.
- **Several enemy cards from different opponents** (R29). A choice of several "enemy" cards may mix opponents, unless the
  card names one player.
- **The systems that act on one player:** discarding, milling, looking at a hand, exhausting or taking resources,
  revealing, disclosing, indirect damage, distributing among targets, giving a token, and choosing a modal effect.
  - `DiscardCardsFromHandSystem` builds its card filter from a relation, so the chooser could pick from another
    opponent's hand.
  - `IndirectDamageToPlayerSystem` reads only the first target, `target[0]`. #3222's engine notes say how indirect
    damage works with more players:
    - "a player" can be yourself or any opponent;
    - the player who receives the damage splits it among their own base and units;
    - "to each opponent" deals it to each opponent separately;
    - the damage counts as dealt by the ability's controller.
- **The implicit default.**
  - Nine `PlayerTargetSystem` subclasses, and `IndirectDamageToPlayerSystem`, target the opponent when no target is
    given. They are listed in Appendix A.
  - In card code, 37 calls to them pass no `target`. About half of those sit inside a player target resolver, which
    supplies one, so roughly 18 really rely on the default. That is a heuristic count.
- **`isOpponentEffect`** in card-selection prompts, which compares the choosing player with `.opponent`.
- **Start from:**
  - [PlayerTargetResolver.ts](../../../server/game/core/ability/abilityTargets/PlayerTargetResolver.ts);
  - [PlayerTargetSystem.ts](../../../server/game/core/gameSystem/PlayerTargetSystem.ts) (`defaultTargets`);
  - [CardTargetResolver.ts](../../../server/game/core/ability/abilityTargets/CardTargetResolver.ts).
- **Decisions:**
  - **CHOICE-1:** How is a player picked? Recommended: within today's prompt shapes, with a button per player, each with
    its own `arg`. Today's client then works unchanged, and 1v1 prompts stay identical. A richer UI is the client
    project's.
  - **CHOICE-2:** When is the choice made, relative to costs and to other targets?
  - **CHOICE-3:** What makes an opponent a legal choice, and when is the choice automatic? R40 says an opponent who
    doesn't meet the card's condition can still be chosen.
  - **CHOICE-4:** Does the implicit default survive?

**VISIBILITY: hidden information.** Size M. It builds on MODEL's second PR, which already makes menu prompts stop failing
for a third player.

- **The model has only two sides.** Zones are hidden "from the opponent", and cards track `hiddenForController` and
  `hiddenForOpponent`. This workstream decides the model with more players (VISIBILITY-1).
- **The ongoing-effect summaries** decide what each player sees through `.opponent`.
- **`Player.isTopCardShown`** uses `RelativePlayer.Opponent` values. No card uses its opponent branch today, so it may be
  deleted rather than generalized.
- **What `getState` shows a third player.**
- **The game log.** Every player sees the log, and some lines name cards from hidden zones. For example, `LookAtSystem`'s
  messages name the cards a player saw in a hand. With 3 or more players, a third player would read them.
- **Start from:**
  - [Card.ts](../../../server/game/core/card/Card.ts) (`getSummary`);
  - [OngoingEffectEngine.ts](../../../server/game/core/ongoingEffect/OngoingEffectEngine.ts)
    (`summarizeOngoingEffectsForState`);
  - [LookAtSystem.ts](../../../server/game/gameSystems/LookAtSystem.ts).
- **What #3222 adds.**
  - A reveal is seen by every player, but a look is private to the player who looks (R3 and the engine notes). That
    points VISIBILITY-1 towards each player knowing different things.
  - In Always Two, teammates may look at each other's hands and resources at any time (R3, from the Doubles overview),
    though a card one of them is told to look at stays private to them. The model should therefore be able to show a
    player's hand and resources to their team, even though only the Always Two project uses that.
- **Decision:**
  - **VISIBILITY-1:** Is hidden information hidden from everyone but the controller, or does each player know different
    things (for example, after looking at another player's hand)? That includes what the log may name, and to whom.

**TRIGGER: the order of triggers, and abilities opponents can trigger.** Size M.

- **Trigger order.**
  - `TriggerWindowBase.promptForResolvePlayerOrder` asks "You / Opponent" and orders exactly two players. When triggers
    from two players resolve together, it reads `activePlayer.opponent`, which fails in any game with 3 or more
    players. That is why it is in this project.
  - The ordering rules for one player's triggers and for nested triggers (7.6.9, 7.6.11) stay as they are.
- **Abilities opponents can trigger.** This workstream owns the mechanism, and DERIVED uses it for Bounty.
  - `TriggeredAbility` builds one context per player and keeps those that pass `controllerMeetsRequirements`. Under "any
    opponent", every opponent would get a context.
  - `PlayerOrCardAbility.controller` and `CardAbilityStep`'s sub-step player both map "opponent" to `.opponent` too.
- **The order of an effect that affects several players** (7.1.4, R9).
  - When the players can't be affected at the same time, the controller chooses the order they go in. For an event,
    that's the player who played it. A card that states its own order follows it.
  - Choices about hidden information, such as each player choosing a card from their own hand, are made at the same
    time, so no player sees another's choice before making their own.
  - Choices about open information, such as each player choosing a unit of theirs to defeat (Merciless Contest), are
    made one at a time, each player seeing the earlier ones, then resolve together. The controller chooses who goes
    first, unless the card states an order (RULES-7). Today each card fixes the order by the order it declares its
    target resolvers: the opponent chooses first in Merciless Contest, Wrecker, Wrecking the Empire and Governor's
    Shuttle, and the player who played the card in Time of Crisis and Rhydonium Detonation. With 3 or more players,
    CHOICE replaces those five fixed orders with the controller's choice.
  - **1v1 keeps today's orders.** RULES-7 is the rule in every game, but changing 1v1 is outside this project. Bringing
    1v1 in line (a "who chooses first" prompt on the five cards) is a separate change that can run in parallel with
    CHOICE or come after it; CHOICE should build the prompt so 1v1 can switch it on later.
  - **Check Guerilla Insurgency.** Each player defeats a resource they control and discards 2 cards. Resources are
    hidden from opponents (4.5.2), so which resource to defeat may be a hidden-information choice, made in secret
    rather than in sequence. The engine resolves it in sequence today.
- **LKI.** `controllerMeetsRequirements` also reads the event's last-known controller, which LKI changes. See the LKI
  section.
- **Start from:**
  - [TriggerWindowBase.ts](../../../server/game/core/gameSteps/abilityWindow/TriggerWindowBase.ts);
  - [TriggeredAbility.ts](../../../server/game/core/ability/TriggeredAbility.ts);
  - [PlayerOrCardAbility.ts](../../../server/game/core/ability/PlayerOrCardAbility.ts) (`controller`);
  - [CardAbilityStep.ts](../../../server/game/core/ability/CardAbilityStep.ts).
- **Decisions:**
  - **TRIGGER-1:** How does the active player order the triggers of 3 or more players, and delayed effects that happen at
    the same time (7.7.4.E, worded like 7.6.10)? The rule for triggers is ruled (R58, RULES-2): the active player picks
    which player resolves all of their triggers next, one player at a time, seeing each resolve first. Delayed effects
    follow the same rule (R59, RULES-3). What's left for TRIGGER is how the engine prompts for it.
  - **TRIGGER-2:** When an opponent can trigger an ability, which opponent does it belong to: the player an event points
    to, a chosen one, or each in turn? This is the single owner of that question. Cards and DERIVED use the answer.
    #3222's rulings settle the related question of who "you" is:
    - in a granted ability, "you" is the controller of the card that has it (R20);
    - when your card lets you use another unit's ability, "you" is you (R25).

**DERIVED: players taken from events (Bounty, attacks, control).** Size M.

- **Bounty.**
  - The player responsible for the defeat or capture collects (1.18, 7.5.13), through TRIGGER-2's mechanism.
  - The engine records responsibility in two places:
    - `FrameworkDefeatCardSystem` implements 1.18's later steps;
    - `UnitProperties` records the last player to change a unit's HP, through `ability.controller`, which itself reads
      `.opponent` for opponents' abilities.
  - A player who defeats or captures their own unit chooses which opponent collects, through CHOICE (R41). In Always
    Two, a teammate who defeats or captures the unit chooses which enemy collects (R41's judge ruling).
  - DERIVED also cites the Clone Deserter and Snoke ruling, in which a third player collects a bounty
    ([dev-team-sets-123.md](../../../.claude/reference/swu-rules/clarifications/dev-team-sets-123.md)).
- **The defending player.**
  - `Attack` stores one defending player, `targets[0].controller`, and Overwhelm damage goes to that player's base (a
    TSTODO in `AttackFlow` marks this).
  - R60 (RULES-4) rules that an attack's defenders can belong to different opponents. Each defender's controller is a
    defending player, and each defender's excess Overwhelm damage goes to its controller's base. An effect on "the
    defending player" applies to each of them. 24 cards say "the defending player", and some can apply to such an
    attack: Fallen Lightsaber and Condemn give the attacker an On Attack ability, and Fearless Attack and Masterstroke
    count the defending player's units (both players' units, under R60).
  - Under rule 11.4, a defending unit that changes control mid-attack stays in the attack. Today any change of control
    removes it (`takeControl` → `Attack.unitChangedController`).
- **Control.** Effects that give a card to "an opponent": about 11 call sites in card code, plus
  `AttachUpgradeSystem`'s final controller. The recipient is chosen through CHOICE's step. By R61 (RULES-5), another
  player (in Always Two, possibly a teammate) may take control of a card, whoever controls it now, so a card keeps
  only its owner and current controller.
  Who it was taken from, if a card ever needs it, comes from the take-control event or last-known information.
  Ten cards end their control effect with a delayed effect that hands the card back ("At the start of the regroup
  phase, its owner takes control of it"); it resolves as written even if control has changed again since (R61).
- **Checks on the "previous action".**
- **Start from:**
  - [BountyAbility.ts](../../../server/game/abilities/keyword/BountyAbility.ts);
  - [IDamageOrDefeatSource.ts](../../../server/game/IDamageOrDefeatSource.ts);
  - [FrameworkDefeatCardSystem.ts](../../../server/game/gameSystems/FrameworkDefeatCardSystem.ts);
  - [Attack.ts](../../../server/game/core/attack/Attack.ts) and [AttackFlow.ts](../../../server/game/core/attack/AttackFlow.ts);
  - [AttachUpgradeSystem.ts](../../../server/game/gameSystems/AttachUpgradeSystem.ts).
- **Decisions:**
  - **DERIVED-1:** Can one attack target units of different opponents, and if so, what does "the defending player" mean
    when there are two? The rule is ruled (R60, RULES-4): yes, and each defender's controller is a defending player.
    What's left for DERIVED is how `Attack` holds more than one defending player, and how card code reads it. RULES'
    independent review found three cases R60 doesn't settle; two were ruled on #3271's review, and one waits for
    DERIVED:
    - **Sentinel (ruled, R63):** the Sentinel check runs per defending player, so a Sentinel limits only the targets
      chosen from its controller's units; in Always Two, per opposing team. With one opponent today, a single Sentinel
      limits Darth Maul to attacking only that unit (`DarthMaulRevengeAtLast.spec.ts`, "can only attack one target if
      there is a single Sentinel"); with two defending players that check runs once for each.
    - **Condemn (ruled, R64):** Maul keeps both defenders, each defending player may disclose in an order Maul's
      controller chooses, and each disclosure gives its own -6/-0.
    - **A defender changing control mid-attack (open):** 11.4.5 says that if the defending player loses control of the
      defending unit to a player other than the attacking player, the attack continues with the new controller as the
      defending player; 8.27.3 says a unit whose control changes otherwise leaves the attack. Read per defender, that
      suggests: if the other defending player or a third opponent takes it, it stays a defender with that player as its
      defending player; if the attacking player takes it, it leaves the attack. Effects already applied "for this
      attack" (such as a Condemn disclosure) stay. Not ruled: 11.4.5 is written for one defender, and in Always Two
      the attacking player's teammate taking control is unknown (11.4.5 read literally keeps the unit defending). To
      be ruled when DERIVED reaches it.
  - **DERIVED-2:** How are these players expressed in VOCAB's terms?

### Phase 3: card sweep

**CARDS: card implementations.** Size XL, split by set across as many developers as are available. Its stage a, the
catalogue of patterns and the design of the codemod, can run during Phase 2. The codemod itself is written in stage c,
against what LKI step 3.2's codemod produced.

- **Scope.** 300 `.opponent` lines in 232 files, and 333 `RelativePlayer.Opponent` lines in 287 files.
- **What each card means comes from its text.**
  - About 220 cards mention an opponent: "an opponent" 110 times, "each opponent" 21, "your opponent" 11. The 11 are
    all Bounty reminder text, so the Bounty rule decides who collects.
  - 31 refer back to "that player" (21) or "that opponent" (10).
  - About 460 cards say "enemy".
- **The checklist is #3222's per-set lists.**
  - 545 cards have Twin Suns notes (701 lines), each written as an "Ensure …" test statement.
  - Each line is tagged with the area it tests. 90 lines carry a held project's tag (elimination 49, the Twin Suns
    format 33, game flow 10; some carry two), and 55 of them carry no other tag, so they belong to those projects.
  - The Always Two notes belong to the Always Two project.
  - The lists are grouped by first printing, so they match the set folders this sweep is split by.
- **Patterns,** each mapped onto VOCAB's terms using #3222's rulings:
  - "Each enemy X", written as `context.player.opponent.getArenaUnits()`, is a mechanical change.
  - Conditions about "an opponent":
    - in a static condition or a constant ability, any opponent who qualifies is enough (R1, R45);
    - in an effect that resolves, the controller chooses, separately for each sentence (R40, R55);
    - "if … an opponent, … that opponent" picks an opponent who qualifies (R18).
  - Comparisons and totals over "enemy units" pool all opponents (R17). Counts of one opponent's cards or actions stay
    separate for each opponent (R14, R16).
  - "An opponent's hand, base or deck" uses CHOICE's step.
  - "Each opponent may…" uses VOCAB's "each opponent in turn" case.
  - A reference back to "that player" is usually the target's controller. After a card returns a unit to its owner's
    hand, it's the owner (R54).
  - `=== context.player.opponent` gives a wrong answer with more players, and no error.
  - "Enemy" checks written as "not mine", such as `controller !== context.player` (26 lines in card code), are rewritten
    as "is an opponent of". They give the right answer until teams exist, and the wrong one after.
  - State-watcher arguments.
  - Giving control, which uses DERIVED's mechanism.
  - Abilities opponents can trigger, which use TRIGGER-2's answer.
  - The TSTODO markers in card code.
  - The TS26 set. It was designed for multiplayer, but was implemented for 1v1: 14 of its 78 files read `.opponent`, and
    11 of its cards mention an opponent (2 of them "each opponent").
- **The finish.**
  - During the sweep, a lint rule against `.opponent` in `server/game/cards/**` is switched on set by set, so new card PRs
    don't add any.
  - At the end the getter is deleted, and the compiler enforces it from then on.
  - The authoring guidance is written once VOCAB's API is final; see the LKI section.
- **Decisions:**
  - **CARDS-1:** What does the codemod rewrite, and what is reviewed card by card?
  - **CARDS-2:** Which cards need a spec with 3 or more players? #3222's Twin Suns notes largely answer this. What's left
    to decide is how to handle cards the notes don't cover, and notes that depend on held projects.
  - **CARDS-3:** How is the work batched, and how is it coordinated with card PRs in flight?
  - **CARDS-4:** Does the sweep sort the lines that use `RelativePlayer.Self` (491 lines in 420 files) into own and
    friendly now, or leave that to the Always Two project?
    - Recommended: leave it. Until teams exist, both meanings give the same answer, so a mistake in the sorting couldn't
      be caught until team games can be tested. The Always Two project will have #3222's Always Two notes to check
      against.
    - The "enemy" checks are different, so they're done in this sweep. There are only 26 lines, they mean the same thing
      in every format, and they're the same kind of opponent check the sweep already handles.

## Phases

| Phase | Workstreams | Exit (milestone) |
|---|---|---|
| 0. Kickoff | RULES | **M0:** scope and plan agreed, owners named, rules checked against the current CR. |
| 1. Foundation | MODEL, VOCAB, HARNESS | **M1:** a game with 3 or 4 players can be set up in tests, and its players can take turns. The vocabulary is merged. Every `.opponent` read fails loudly in such a game. The shapes the getter can't catch each have an assert or a pending smoke spec. 1v1 is unchanged. |
| 2. Parallel | CHOICE, VISIBILITY, TRIGGER, DERIVED | **M2:** the smoke suite passes in this project's areas. The engine reads `.opponent` nowhere except the asserting getter. |
| 3. Card sweep | CARDS | **M3, the project done:** `.opponent` is gone from the codebase, test helpers included. Every card that behaves differently with more players has a spec with 3 or more players. |

The phases overlap: Phase 2 workstreams investigate during Phase 1, and the CARDS pattern work runs during Phase 2.

**Why this order.**

- **MODEL and VOCAB come first because they reach furthest.**
  - Every `.opponent` read goes through MODEL's getter: 67 lines in the engine and 300 in cards.
  - The 333 card uses of `RelativePlayer.Opponent` are resolved in a few dozen engine places, most of which VOCAB changes.
  - Done later, each Phase 2 workstream would invent its own way of resolving players.
- **HARNESS comes first** because nothing can be verified without games with 3 or more players in tests.
- **Together they make most of the work visible.**
  - The asserting getter turns every remaining `.opponent` read into a failing spec.
  - Each shape it can't catch is listed in its workstream, with an assert or a pending smoke spec.

## Dependencies and parallel work

**Phase 1 runs in this order:**

1. MODEL's first PR.
2. HARNESS's first PR.
3. MODEL's second PR. It also waits on V-39, an item held by the maintainers.

VOCAB's design runs alongside all three, and its implementation starts once HARNESS's first PR has landed.

| Workstream | Stage c needs | Coordinate with |
|---|---|---|
| RULES | — | #3222 (its rulings and open questions) |
| MODEL, first PR | MODEL-2 decided | HARNESS |
| HARNESS | MODEL's first PR | The server project (HARNESS-1), the client project (HARNESS-3); #3222's engine notes (HARNESS-2) |
| MODEL, second PR | HARNESS's first PR; held (V-39) | LKI phase 2 (a flush in `ActionPhase`) |
| VOCAB | MODEL's first PR, HARNESS's first PR | LKI: D-38 and step 3.2 (`BaseCardSelector`, `CardTargetResolver`, `matchTarget`, cost adjusters), and `controllerMeetsRequirements`; VISIBILITY |
| CHOICE | VOCAB's API, HARNESS, MODEL's second PR | VISIBILITY (looking at, revealing, disclosing); LKI step 3.2 |
| VISIBILITY | MODEL's second PR, HARNESS, VOCAB's API | CHOICE |
| TRIGGER | VOCAB's API, HARNESS, MODEL's second PR, RULES (7.6.10) | DERIVED; LKI (`controllerMeetsRequirements`) |
| DERIVED | VOCAB's API, CHOICE's "choose an opponent" step, TRIGGER-2 decided, RULES (DERIVED-1) | TRIGGER; LKI phase 2, which comes later |
| CARDS | VOCAB, CHOICE, DERIVED, TRIGGER-2 decided, HARNESS, and **LKI step 3.2 merged** | LKI step 3.4 and phase 4; #3222's per-set lists |

**How many developers can work at once.**

- **Phases 0–1.** Four people can start: MODEL, VOCAB's design, HARNESS and RULES. At first only MODEL is implementing.
- **Phase 2.** About three can implement at once: CHOICE, VISIBILITY and TRIGGER. DERIVED follows once CHOICE's step and
  TRIGGER-2 are ready. CARDS' stage a is analysis, which anyone can take.
- **Phase 3.** CARDS splits by set directory, so it can take every developer who is available.
- **Developers not on this project** can start investigating the held projects. [Held for other
  projects](#held-for-other-projects) says what each one needs from this one.

A workstream tests its own area with scenarios that steer clear of other workstreams' unfinished areas, and of the held
projects' areas. The smoke suite shows the overall picture.

**Hot files.** The workstreams change each of these one at a time, in the order shown. Check the tracker before touching
a file that another workstream holds.

| File (under `server/game/`) | Changed by, in order |
|---|---|
| `core/Game.ts` | MODEL, then VOCAB (helpers on `Game`). Its win check, timeouts, conceding and rollback belong to held projects. |
| `core/Player.ts` | MODEL, then VOCAB, CHOICE, VISIBILITY |
| `core/Constants.ts` (`RelativePlayer`), `Interfaces.ts`, `TargetInterfaces.ts` | VOCAB |
| `core/utils/EnumHelpers.ts` | VOCAB, then VISIBILITY |
| `core/gameSteps/ActionWindow.ts`, `core/gameSteps/phases/ActionPhase.ts` | MODEL; LKI phase 2 |
| `core/card/Card.ts` | MODEL's second PR, then VISIBILITY |
| `core/cardSelector/BaseCardSelector.ts` | VOCAB; LKI D-38 and step 3.2 |
| `core/ability/abilityTargets/*`, `core/ongoingEffect/OngoingCardEffect.ts` | VOCAB, then CHOICE; LKI step 3.2 |
| `core/ability/TriggeredAbility.ts` | VOCAB, then TRIGGER, then DERIVED; LKI |
| `core/ability/CardAbilityStep.ts` | VOCAB, then TRIGGER |
| `core/ability/PlayerOrCardAbility.ts` | TRIGGER |

## Coordination with the LKI migration

The LKI plan, in [decisions and insights](../../lki-redesign-decisions-and-insights.md), changes how card code reads
cards. Step 3.1 merged in #3187 (2026-12-01) and the codemod's tooling, with its lint rule and the migration guide, in
#3234 (2026-12-07); the sweep follows, two card sets per PR.

- **Step 3.2 is where the two collide.**
  - It is a re-runnable codemod over about 800 card files: selector callbacks, and reads off `context` and `event`. It
    comes with a freeze window for card PRs in flight.
  - CARDS touches largely the same files, often the same lines. So CARDS' stage c starts once 3.2 has merged, and its
    codemod rewrites what 3.2's produced.
- **D-38 sets how card code reads a selector's candidate.**
  - D-38 decides how a selector callback receives its candidate. It was decided on 2026-12-03 as option (b): the
    candidate stays a `Card`, and the callback reads it with `cardStates.getCurrentProperties(card)`, which the codemod
    writes and the lint rule `lki-read-candidates-now` requires. No callback signature changes.
  - The engine still hands each callback a `Card`, so the engine files that call selector callbacks keep their
    signatures: `BaseCardSelector`, `CardTargetResolver`, the `matchTarget` of `OngoingCardEffect` and
    `OngoingAllCardsForPlayerEffect`, the cost adjusters, `DamageModificationAbility`, `AttackStepsSystem` and
    `InitiateAttackSystem`.
  - VOCAB and CHOICE change several of those files. Any callback they add reads its candidate through
    `getCurrentProperties`, and any new zone query card code filters must be added to the lint rule and the codemod,
    which recognise them by name.
  - **No new arguments to selector callbacks before 3.2** (VOCAB-2). A chosen opponent travels in `context`.
- **`controllerMeetsRequirements` is shared.**
  - `TriggeredAbility.controllerMeetsRequirements` reads the event's last-known controller.
  - The LKI plan names this exact function as its example of an engine refactor to `getLastKnownProperties`, and its
    phase 4 removes `event.lastKnownInformation`.
  - VOCAB, TRIGGER and DERIVED all change this function.
- **How players relate belongs on `Player` and `Game`.**
  - The LKI views keep `controller` and `owner` as live `Player` objects, so these helpers need nothing from LKI.
  - A helper on `Card` would have to be added by hand to both view interfaces (D-36), and recorded for cards that have
    left play.
- **LKI phase 2 runs after its phase 3.** The LKI phases go 0, 1, 3, 2, 4.
  - So LKI phase 2 probably comes after CHOICE and DERIVED, and rebases onto them.
  - Its item 4 adds a flush at the end of the action phase, in `ActionPhase`, where MODEL changes passing.
- **The authoring guidance.**
  - LKI step 3.4 updates the guidance in the codemod's own PR: `CLAUDE.md`, the dev guide, the card-implementer agent and
    `docs/implementing-cards.md`. That lands before CARDS starts.
  - So this project's card guidance is a second, smaller pass, written when VOCAB's API is final and CARDS begins. The
    alternative, holding the LKI sweep until VOCAB is final, would delay a PR that grows more expensive every week.
- **LKI phase 4 runs alongside CARDS on the same files.**
  - It migrates card by card, starting with the 49 card files that read `lastKnownInformation`.
  - It ends with D-28's lint rules on card code, next to CARDS' `.opponent` rule.

The engine-only workstreams don't touch card files, so LKI doesn't block them. It does edit engine files that MODEL,
VOCAB, CHOICE, TRIGGER and DERIVED also edit, as listed above.

## Held for other projects

Twin Suns, and later Always Two, need more than support for multiple opponents. The rest of the work is grouped below as
proposed projects. Once a higher-level Twin Suns plan is written, it decides their final grouping and order. Their rules
notes are in [Appendix C](#appendix-c-rules-for-the-held-projects), and #3222's engine notes and open questions list
much of what they need to test or decide.

When this project ends, the single-opponent code in these projects' areas is still there, but explicit (MODEL-3). It
fails loudly in a game with 3 or more players, and each project removes its own.

**Multiplayer game flow.**

- **Turn structure beyond this project's rotation.**
  - Setup with 3 or more players: who picks the player who starts with the initiative, and the mulligan order.
  - Regroup ordering.
  - Generalizing the prompts in which the player with the initiative chooses first (`InitiativePlayerFirstPrompt`).
  - It replaces HARNESS's test-only path through setup.
  - MODEL's turn order already makes setup and regroup run clockwise. Game flow confirms or changes that.
- **Per-player prompt state keyed by name**, in `InitiativePlayerFirstPrompt`, `MulliganPrompt`, `ResourcePrompt` and
  `GameOverPrompt`.
- **Elimination** (§11.3). #3222 adds rulings on the cases the rules leave open:
  - cards a player controls but doesn't own go to their owner's discard pile when that player is eliminated (R42);
  - an effect that eliminates a player partway through mostly fizzles for that player's cards (R39);
  - losing the game through a card eliminates the player, and winning through one ends the game (R48, R49).

  Its open question 6 asks what happens to an effect without "then" that eliminates a player partway through.
- **The end of the game.**
  - The win check, conceding, timeouts, leaving and `LoseGameSystem` all hand the win to `.opponent` today.
  - The timeout draw check reads one opponent's timer.
  - The game-over prompt.
  - A result model keyed by player id. Winners are stored by name today (#3219).
  - Twin Suns' end-of-game rule (12.7). Nothing here is built yet: `fauxSuns` uses the 1v1 win check, so Appendix C's
    question on whether `fauxSuns` should follow 12.7 is still open.
- **LKI.** Removing an eliminated player's cards is a departure, so it must write LKI records (D-22).
- **What it needs from this project:**
  - seat order and turn order;
  - what `opponents` means (MODEL-1);
  - the explicit single-opponent calls it inherits: 6 reads, plus conceding's `getOtherPlayer`.

**Undo with more players.**

- **The request and approval flow:**
  - who approves (today `player.opponent`);
  - the checks on what an opponent has seen (`hasShownChoiceToOpponent`, `hasResolvedAbilityThisTimepoint`);
  - quick undo's assumption that players alternate (`opponentActedSinceLastSnapshot`);
  - the counts of rejected requests.
- **What it needs from this project:**
  - MODEL;
  - snapshots and rollback working with more players, which HARNESS checks;
  - the 5 explicit single-opponent calls it inherits.

**The Twin Suns format.**

- **The format.** A format for 3–4 players, offered behind a feature flag as `fauxSuns` is.
  - It can reuse what `fauxSuns` already has: the deck rules (80 cards, one copy of each, two leaders, the pairing
    rules), TS26 legality, the Unlimited card pool, and the feature-flag check on lobby creation.
  - What it adds is the player count and the format capabilities.
- **Counters.** The `fauxSuns` work has already built the rules for claiming counters and for passing (12.5–12.6), and
  their logic already counts players. What remains:
  - Blast's damage to each opponent's base, a TSTODO in `ClaimCounterSystem` and `Game.claimCounter`. It can only be
    tested once a format with counters allows more players;
  - specs with 3 and 4 players for the existing rules, for example the 4-player rule that the last player may pass once
    all three counters are taken.
- **Format capabilities** in place of the `format === FauxSuns` checks, so that the new format gets the counters. These
  checks are scattered through `ActionWindow`'s claim buttons, `ActionPhase`'s counter reset, `Game`'s counter state and
  `hasUnclaimedClaimableCounter`, `Player`'s claimed-counter checks and `ClaimPlanCounterPutOnBottomSystem`.
- **What it needs from this project:**
  - MODEL-2;
  - MODEL's generic passing, which keeps a counter claim as a pass for the rest of the phase;
  - the 1 explicit single-opponent call it inherits (Blast).

**The client.**

- forceteki-client's UI for more players. The state it builds on already sends each player's `leaders` as a list, and
  who claimed each counter, which `fauxSuns` games use today.
- How prompts and state identify players, beyond a button per player.
- What an eliminated player sees.
- **What it needs from this project:** CHOICE-1, and the captures this project adds (HARNESS-3).

**The server and launch.**

- **Lobbies for more players:** capacity, assigning seats, the conditions for starting, chat permissions, spectators,
  leaving in the middle of a game, and action timers.
  - The second leader is already handled everywhere a deck travels: deck import, saved decks, lobby summaries and the
    ongoing-games list.
  - The summary fields are shaped for two players, though: `player1Leader`, `player1SecondLeader`, `player2Leader`, and
    so on.
- **Dev test games and the bug-report export** with more players.
  - The dev test-deck route already builds two-leader decks.
  - The export (`Game.captureGameState`) returns an error for more than two players, and the report state has
    `player1`, `player2` and `opponent` fields.
- **Matchmaking.**
- **Stats.**
  - SWUStats and SWUBase already receive Premier games only, so multiplayer games are left out unless that changes.
  - Karabast's own stats and deck matchups are updated for every format, so they need a shape for more players.
- **Reports, and the production rollout.**
- **What it needs:** the game-flow project's result model, and the Twin Suns format.

**Always Two (2v2).** A later format, played in teams of two. #3222 lists what it needs, mostly from the official Doubles
overview and judge rulings:

- **Teams.** Assigning players to teams and seats. Teams sit across from each other, so teammates are adjacent (R8, a
  judge ruling, since the Doubles overview doesn't cover seating). Seating within a team isn't defined (#3222's open
  question 7).
- **What "friendly" covers.**
  - Most "friendly" effects include the teammate's cards: units, resources and Credit tokens (R21, R23, R24, R46).
  - The exceptions are playing the teammate's cards, attacking with their units, paying with their resources, Exploit
    and Coordinate.
  - "Your hand", "your deck" and "your discard pile" stay the player's own.
  - The lines in card code that use `Self` get sorted into own and friendly here (CARDS-4), checked against #3222's
    Always Two notes.
- **Rules that change with teams.**
  - A Sentinel protects its whole team; with defenders of different opponents, the check runs per opposing team (R63).
  - Open: if the attacking player's teammate takes control of a defending unit, does it stay in the attack as 11.4.5
    reads literally? Deferred with DERIVED-1's control-change case.
  - Turns, and the initiative, are shared by the team: one action per team per turn, and no passing.
  - A team wins when both enemy bases have reached their health. A base at or past its health doesn't eliminate its
    player (R10, R28).
  - Winning or losing through a card applies to the whole team (R50).
  - Pilots can attach to a teammate's Vehicle (R36, R52).
- **Open questions.** #3222's open questions 1–5 and 7. Question 7 (seats within a team) also decides "in player order"
  in Always Two, which RULES-1 left to this project, leaning towards following the seating.
- **What it needs from this project:**
  - teams in the model (MODEL-4);
  - the own, friendly and enemy terms (VOCAB-1);
  - a visibility model that can show a player's hand and resources to their team (VISIBILITY-1).

## Risks

- **The CR changes again.** The rules copy is now v9.0 (#3270), and decisions cite the version they rely on. A new CR
  version means re-checking the table in [rules.md](rules.md), and the rules still worded for two players may change.
- **CARDS waits on LKI step 3.2.** If 3.2 slips, the engine work carries on, and CARDS gets its catalogue and codemod
  design ready.
- **Merge conflicts in the hot files.** One owner at a time, in a set order, and small PRs.
- **Scope creep into the held projects.** The stay-in-scope agreement, and MODEL-3's explicit calls, give each
  workstream a way to leave those areas alone.
- **Assumptions no search finds.** Some code is silently wrong, and the getter can't catch it. The review found several
  such places by reading. The workstreams list them, and the smoke suite should cover the rest.
- **Suite run time.** Specs with 3 or more players go only where the behavior differs.
- **Hidden information reaching a third player.** VISIBILITY tests for it, and anything exploitable is reported
  privately.
- **Team assumptions that can't be tested yet.** Nothing in this project can run a game with teams, so the room left for
  Always Two can only be checked by review. MODEL-4 and VOCAB-1 should be reviewed against #3222's Always Two notes
  before they're decided.
- **Rulings that change.** All of RULES-1 to RULES-7 are ruled (R9, R58–R62; [rules.md](rules.md#decisions)). If a later CR or an official ruling changes one, the workstreams that cite it update.

## Glossary

- **Seat order:** the fixed order of the players around the table, kept as an array.
- **Turn order:** seat order going clockwise from a given player, skipping players who have passed.
- **Seat neighbours:** the players on either side of a player. "The player to their right" is the player before them in
  turn order (R7).
- **Team:** the players who play together (MODEL-4). Until Always Two, every player is a team of one.
- **Teammate:** another player on the same team. There are none until Always Two.
- **Opponents:** the players on other teams. Until Always Two, that's every other player. MODEL-1 settles how eliminated
  players are treated, once elimination exists.
- **Own, friendly, enemy:** cards a player controls; cards they or a teammate control; cards an opponent controls. Until
  Always Two, own and friendly are the same.
- **The four cases:** filter, exactly one player, each opponent in turn, and the player themself (own or friendly). These
  are the meanings "opponent" can have in card definitions (VOCAB).
- **Chosen opponent:** "an opponent" picked during resolution. It is picked automatically when only one is legal.
- **Derived player:** a player taken from an event: the defending player, the player who defeated a unit, a captor.
- **Explicit single-opponent call:** what MODEL-3 turns a read in a held project's area into. It returns the only
  opponent, and fails when there are more. MODEL-3 suggests the name `getSingleOpponent()`, after Faux Suns'
  `getSingleLeader()`, to be re-evaluated with the broader design.
- **Held project:** a part of the Twin Suns or Always Two work outside this project. See
  [Held for other projects](#held-for-other-projects).
- **R1, R2, …:** the rulings and deductions in #3222's `rulings.md`.

## Appendix A: who owns which engine file

This appendix lists every engine site found so far that assumes a single opponent, with the workstream or held project
that changes it. It covers two kinds of site:

- every file with a reference at `4f5ac59b9`. A reference here means `.opponent`, `RelativePlayer.Opponent`,
  `getOtherPlayer` or `getPlayersInInitiativeOrder`;
- the further sites the review found by reading.

A file listed under more than one owner is split by the symbols named. Paths are under `server/game/`.

**This project:**

| Workstream | Files |
|---|---|
| MODEL | `core/Player.ts`; `core/Game.ts` (seat order and `getPlayers`, rotation, `getOtherPlayer`, `getPlayersInInitiativeOrder`, `prevActionPhasePlayerPassed`); `core/gameSteps/phases/ActionPhase.ts`; `core/snapshot/SnapshotInterfaces.ts` (the pass flag); `core/gameSteps/ActionWindow.ts`; `core/gameSteps/prompts/SelectCardPrompt.ts`, `DistributeAmongTargetsPrompt.ts` (clearing highlights); `core/card/Card.ts` (`isHiddenForPlayer`), which every menu prompt reaches through `core/gameSteps/prompts/HandlerMenuPrompt.js` |
| VOCAB | `core/ability/CardAbility.ts`, `CardAbilityStep.ts`, `TriggeredAbility.ts` (`controllerMeetsRequirements`), `abilityTargets/TargetResolver.ts`; `core/gameSteps/AbilityResolver.ts`; `core/cardSelector/BaseCardSelector.ts`; `core/ongoingEffect/OngoingCardEffect.ts`, `OngoingPlayerEffect.ts`, `OngoingAllCardsForPlayerEffect.ts`, `effectImpl/PlayPermission.ts`; `core/ability/DamageModificationAbility.ts` (`onlyFromPlayer`); `core/utils/EnumHelpers.ts` (`asConcretePlayer`, `asRelativePlayer`); `Interfaces.ts`, `TargetInterfaces.ts` (types and defaults); `costs/CostLibrary.ts`; `actions/PlayEventAction.ts`; in `gameSystems/`: `GameSystemLibrary`, `AllCardsForPlayerLastingEffectSystem`, `SelectCardSystem`, `ChooseNumberSystem`, `SelectChoiceSystem` (`hasTargetsChosenByPlayer`), `PutIntoPlaySystem` |
| CHOICE | `core/ability/abilityTargets/PlayerTargetResolver.ts`, `CardTargetResolver.ts` (`isOpponentEffect`); `core/gameSystem/PlayerTargetSystem.ts`; in `gameSystems/`: `CardEffectResourcePaymentSystem`, `ChooseModalEffectsSystem`, `DiscardCardsFromHandSystem`, `DiscardEntireHandSystem`, `DiscardFromDeckSystem`, `DiscloseAspectsSystem`, `DistributeAmongTargetsSystem`, `DistributeIndirectDamageToCardsSystem`, `ExhaustResourcesSystem`, `GiveTokenUpgradeSystem`, `IndirectDamageToPlayerSystem`, `LookAtSystem` (whom it acts on), `ResourceCardSystem`, `RevealSystem`, `SelectPlayerSystem`, `TakeControlOfCreditTokenSystem`, `TakeControlOfResourceSystem` |
| VISIBILITY | `core/card/Card.ts` (`getSummary`, the hidden-for flags); `core/ongoingEffect/OngoingEffectEngine.ts`; `core/utils/EnumHelpers.ts` (`isHiddenFromOpponent`); `core/zone/HandZone.ts`, `ResourceZone.ts`; `core/Player.ts` (`isTopCardShown`); `gameSystems/LookAtSystem.ts` (its log messages) |
| TRIGGER | `core/gameSteps/abilityWindow/TriggerWindowBase.ts`; `core/ability/TriggeredAbility.ts` (contexts per player); `core/ability/PlayerOrCardAbility.ts` (`controller`); `core/ability/CardAbilityStep.ts` (the sub-step player) |
| DERIVED | `abilities/keyword/BountyAbility.ts`; `gameSystems/FrameworkDefeatCardSystem.ts`; `core/card/propertyMixins/UnitProperties.ts` (the last player to change HP; `takeControl` during an attack); `core/attack/Attack.ts`, `AttackFlow.ts`; `gameSystems/AttachUpgradeSystem.ts` (its final controller) |

Each workstream also owns the text of the prompts it changes. In 1v1 that text stays as it is. HARNESS owns the test
helpers listed in its section, and `test/stateCaptures/StateCapture.ts`.

**Held projects.** MODEL turns the `.opponent` reads in these areas into explicit single-opponent calls.

| Held project | Files |
|---|---|
| Multiplayer game flow | `core/Game.ts` (win check, timeouts, conceding); `core/gameSteps/phases/SetupPhase.ts`, `RegroupPhase.ts`; `core/gameSteps/prompts/MulliganPrompt.ts`, `ResourcePrompt.ts`, `InitiativePlayerFirstPrompt.ts` (the prompt), `GameOverPrompt.js`; `gameSystems/LoseGameSystem.ts` |
| Undo with more players | `core/Game.ts` (rollback); `core/gameSteps/prompts/UndoConfirmationPrompt.js`, `InitiativePlayerFirstPrompt.ts` (`hasShownChoiceToOpponent`); `core/snapshot/SnapshotManager.ts` |
| The Twin Suns format | `gameSystems/ClaimCounterSystem.ts` and `core/Game.ts` (`claimCounter`): Blast |
| The server and launch | `core/Game.ts` (`captureGameState`); `Interfaces.ts` (the report state's player fields) |

Server code outside the engine (`server/gamenode/`, `server/utils/statHandlers/`, `server/utils/deck/DeckService.ts`)
belongs to the server and launch project. Card code belongs to CARDS.

## Appendix B: workstream document template

Copy this into `<id in lowercase>.md` in this folder at the start of stage a.

```markdown
# Multiple opponents: <workstream name> (<ID>)

Stage: a · Owner: <name> · Started: <date> · [Tracker](multiple-opponents-progress.md#workstreams) · [Plan](multiple-opponents-plan.md#workstreams)

## Scope
What this workstream covers, and what it leaves to others.

## Current behavior
What the code does today, with file links and the symbols involved.

## Rules
The CR sections (with their version) and rulings that apply, and what they leave open.

## Decisions
| ID | Question | Options | Recommendation | Decided (who, when) |
|---|---|---|---|---|

## Implementation
PR-sized steps, each with the specs that back it.

## Verification
Which specs with 3 or more players prove each behavior, and which pending smoke-suite specs this switches on.

## Log
Dated entries: what changed, and what was learned.
```

## Appendix C: rules for the held projects

These notes are kept here until each held project starts. They were first written from CR v7.0, and RULES checked them
against v9.0 on 2026-12-10. Sections 11 and 12 kept their numbers in v9.0, so the citations below still hold. #3222's
rulings also answer some of the questions below, as marked.

**Settled by the rules:**

| Topic | Rule | Held project | What the rules say |
|---|---|---|---|
| Setup | 5.2.1.C, 5.2.1.E, 11.2.1 | Game flow | A first player is chosen at random, and decides who starts with the initiative, which can be any player. Mulligans go clockwise, starting with the active player (the player with the initiative). |
| Elimination | 11.3.1–11.3.4 | Game flow | A player whose base has no HP left is eliminated and takes no more actions. All cards they own are removed from play, and cards other players own in their play area go to their owners' discard piles; neither counts as defeated or discarded, and nothing triggers. Their triggered abilities still waiting to resolve are ignored. Units captured by their units go back to their owners' control (11.3.1.A). They can't come back, their base can't be healed, and abilities can't affect them. Lasting and delayed effects they created earlier in the round they were eliminated stay active, and the remaining players resolve them as completely as possible (11.3.3). If they held the initiative, it goes back to the centre, available, and another player can take it. |
| Twin Suns end of game | 12.6.2, 12.7 | Game flow | Once a player is eliminated, the game ends at the end of the current phase; phase-ending effects still resolve. The player with the most HP on their base wins, and tied players share the win. A player who eliminates another heals 5 damage from their own base, after elimination resolves (12.6.2). Eliminating yourself earns nothing. |
| Twin Suns setup | 12.4 | Twin Suns format | Both leaders start below the base. The Blast and Plan counters go in the centre once the initiative has been given. **Built for `fauxSuns`.** |
| Twin Suns counters | 12.5 | Twin Suns format | "Take an available counter" replaces "take the initiative", once per round; a player who has taken one still resolves abilities triggered on their cards. Blast deals 1 damage to each opponent's base. Plan draws 1 card, then puts 1 card from hand on the bottom of the deck. A player may hold several counters. Blast and Plan return at the start of the regroup phase. **Built for `fauxSuns`.** Blast still damages only the opponent's base (TSTODO), and the counters are reset at the end of the action phase, which has the same effect. |
| Twin Suns passing | 12.6.1 | Twin Suns format | A player can't pass while a counter is available, and must pass after taking one. In a 4-player game, once all three counters are taken, the last player may pass to end the phase. **Built for `fauxSuns`.** Pass stays disabled until `min(3, number of players)` counters are claimed, which covers the 4-player rule, and claiming sets the claimer's `passedActionPhase`. |

**Not settled in v9.0, for the game-flow project:**

- **Regroup order.** The regroup resource step starts "with the active player" (5.5.1.C). Does it then go clockwise? (Who starts
  the mulligans is settled: 11.2.1, the active player, then clockwise.)
- **An eliminated player's remaining effects.** Who makes the choices in them? And 11.3.3 keeps only the effects they
  created "earlier in the round they were eliminated": what happens to effects from an earlier round that would still
  last, such as "for the rest of the game" or "while this unit is in play"?
- **Conceding.** 5.6.4 says a player who concedes loses the game immediately. With more players, is a player who
  concedes eliminated under 11.3, with the same effects (cards removed, no heal for anyone under 12.6.2)?
- **Cards an eliminated player controls but doesn't own.** 11.3.1 now says they go to their owners' discard piles,
  without being defeated or discarded, so nothing triggers. R42 (judge) adds that effects lasting "until it leaves play"
  end. What happens to upgrades on the removed units is still open.
- **An effect without "then" that eliminates a player partway through.** Does the rest still resolve? This is #3222's
  open question 6. Operation Cinder, which does say "then", is ruled.
- **Eliminating a player.**
  - Who eliminates a player when the damage has several sources? 12.6.2's example names "the last player to damage the
    eliminated player's base"; it is an example, so cases such as damage from several players at once stay open.
  - How does the healing work when several players are eliminated at once?
- **The initiative counter.** 11.3.4 says a different player can take it once it is back in the centre. Can that happen
  in the same round, by a player who hasn't taken a counter yet? (Presumably yes, under 12.5.3.)
- **`fauxSuns`.** Does the 1v1 format use 12.7's end-of-phase rule?
