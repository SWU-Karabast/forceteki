# Multiple opponents: the rules baseline (RULES)

Stage: ✅ · Owner: Chaqa · Started: 2026-12-10 · [Tracker](multiple-opponents-progress.md#workstreams) · [Plan](multiple-opponents-plan.md#phase-0-kickoff)

## Scope

RULES checks every rule the multiple-opponents plan relies on against the current Comprehensive Rules, **v9.0
(10/9/26)**, and gets the questions the rules leave open ruled on. It is one reading for all the Twin Suns projects:
answers that belong to a held project go in the plan's
[Appendix C](multiple-opponents-plan.md#appendix-c-rules-for-the-held-projects).

It covers:

- updating the repo's rules reference to v9.0, and adding the official Doubles overview;
- checking the plan's two rules tables, its "not settled" list and Appendix C against v9.0 and against #3222's
  [rulings](../test-research/rulings.md) and [open questions](../test-research/open-questions.md);
- the [decisions](#decisions) below, which the judge (Chaqa) rules on.

It writes no engine code. Each ruling goes to the workstream that needs it.

## Current behavior

The sources this project uses, and where they stand:

| Source | Where | State |
|---|---|---|
| Comprehensive Rules v9.0 | [swudb.com/rules](https://swudb.com/rules), and the [official PDF](https://cdn.starwarsunlimited.com//SWH_Comp_Rules_v9_0_c4aa591948.pdf) | The live CR. swudb.com is a transcription with at least one error (it repeats Overwhelm as 6.3.4.D); the PDF is the text of record. |
| The repo's rules reference | [.claude/reference/swu-rules/](../../../.claude/reference/swu-rules/INDEX.md) | Updated from v7.0 to v9.0 in #3270, as condensed paraphrases. |
| The official Doubles overview | [PDF](https://cdn.starwarsunlimited.com//SWH_OP_Doubles_Rules_f3d3a07209.pdf); [10-doubles-overview.md](../../../.claude/reference/swu-rules/10-doubles-overview.md) | Added in #3270. Two pages, no version or date, and no rule numbers: cite it by heading. |
| #3222's rulings and open questions | [rulings.md](../test-research/rulings.md), [open-questions.md](../test-research/open-questions.md) | Merged. Work from v9.0. R48 cited 11.7.1 for the end of the game, which is 12.7.1 in v9.0; corrected in #3270. |
| The rules clarifications | [.claude/reference/swu-rules/clarifications/](../../../.claude/reference/swu-rules/clarifications/README.md) | Not refreshed. Some files quote v7.0 section numbers. Four code comments that cited v7.0 section 8 numbers (Search, Capture, Up To) were updated in the Phase 0 follow-up. |

**Section numbering.** Sections 1–7 and 11–12 kept their numbers from v7.0 to v9.0. Section 8 lost one rule before
Modifiers, so v7.0's 8.16 (Modifiers) and every later section is one number lower in v9.0 (Take Control is now 8.27, Unique 8.29,
Capture 8.33, Indirect Damage 8.35). The plan cites section 8 only by v9.0 numbers (8.27.1, 8.27.3); the
clarifications still quote some v7.0 numbers.

**Citation style.** The CR letters sub-rules with capitals after the number: 5.2.1.E, 7.1.4.A, 7.5.13.F–G. The repo's
condensed copy writes them in lower case (7.1.4.a); these documents follow the CR.

## Rules

Each rule the plan's [Phase 0](multiple-opponents-plan.md#phase-0-kickoff) asks RULES to check, as v9.0 has it. Two
later passes added rules worded for two players outside sections 9–12 ("both players", "the other player", "their
opponent", "the opponent", "your opponent") and other rules that matter with more players: a second, adversarial pass
(marked *second pass*) and an independent review (marked *independent review*). Every citation in these documents was
checked against the official v9.0 text on 2026-12-11: swudb.com in the second pass, then the PDF in the independent
review, which is the text of record. The CR's own 1.16.5.B and 2.2.3 still say "See 8.30. Unique", a stale cross-reference;
Unique is 8.29.

"Not in the v7.0 copy" means the repo's old paraphrase didn't have it; that copy was condensed, so some of these may
already have been in v7.0 itself.

| Rule (v9.0) | What it says | Compared with the v7.0 copy | Effect on the plan |
|---|---|---|---|
| 1.4.2, 1.5.3 | "A player's opponent is the other person playing the game." Enemy cards are the ones "a player's opponent" controls. | Unchanged. | Section 11.4.2 generalizes "opponent" for multiplayer. Nothing changes. |
| 1.4.4, 5.4.1.B | *Second pass.* After the first player's action, "their opponent becomes the active player", then the first player again. | Unchanged. | 11.2.3 is the multiplayer version (clockwise). Nothing new. |
| 1.5.2.B, 1.5.2.D, 8.27.1 | A player keeps control "until either that card leaves play or their opponent takes control of it." | Unchanged, still worded for two players. 1.5.2.E (exchanging control) is not in the v7.0 copy. | Ruled: any other player ([RULES-5](#decisions), R61). |
| 1.14.2 | *Second pass.* Some abilities have "their opponent" choose the card a player discards. | Unchanged. | With several opponents, 11.4.2 and R40 decide which opponent. CHOICE. |
| 1.15.5.C, 1.15.6.C–D | *Second pass.* Taking the initiative on the action right after "their opponent passes" ends the action phase; it counts towards each player passing consecutively. | Unchanged. | 11.2.4 is the multiplayer version: every player has passed consecutively, taking the initiative counting as a pass. In Twin Suns, 12.5.3 and 12.6.1 replace it. Part of the turn rotation. |
| 1.7.4, 1.15.3, 1.15.5, 1.17.1, 8.15.1, 8.22.1, 8.29.5 | *Second pass, listed by the independent review.* Announcing a resource rearrangement "to their opponent"; attacking "the opponent's base"; flipping the initiative to "remind both players"; open information can't be withheld "from their opponent"; modified values are open "to both players"; a random method "agreed upon by both players"; "a player and their opponent" may each control a copy of a unique card. | Unchanged. | Each reads as every player or every opponent. Nothing to rule on. |
| 1.16.5.A | *Independent review.* A state rule: "If a player's base is defeated (such as by having 0 remaining HP), they lose the game." | Unchanged. | In multiplayer, 11.3.1 replaces losing with elimination, and in Twin Suns the game goes on to the end of the phase (12.7.1). The game-flow project's elimination check takes the place of this rule. |
| 1.17, 4.5.2, 4.6.1, 4.7.4 | A hand and resources are hidden information "for that player's opponent"; a deck is hidden from both players. | Unchanged, worded for two players. | VISIBILITY-1 decides the model with more players. R3 and the Doubles overview cover looking and revealing. |
| 1.18.1 | Who defeated a unit, steps A–E, as the plan's table has them. New preamble: a player is always responsible for a defeat they were directly told to make (including the uniqueness rule). | Steps unchanged. The preamble and 1.18.2 (which cards are responsible for damage) are not in the v7.0 copy. | The plan's row cites 1.18.1. |
| 1.9.7, 5.2.1.E, 5.6.1, 5.6.3 | Setup and the end of the game, worded for two players: the player with the initiative decides on a mulligan first, "then their opponent"; when a base is defeated, "their opponent wins"; if "both players'" bases reach 0 at once, the game is a draw. | Unchanged. | The multiplayer versions are 11.2.1 and 11.3, and 12.7 for Twin Suns. Section 11 itself has no end-of-game rule for multiplayer formats other than Twin Suns (Appendix C asks what `fauxSuns` uses). |
| 5.5.1.C | *Second pass.* The regroup resource step starts "with the active player". | Unchanged. | Appendix C's regroup-order question; it now cites this rule. |
| 5.6.2, 5.6.4 | *Independent review.* A player whose base has 0 remaining HP can't take actions or resolve abilities or effects. A player may concede at any time and "lose the game immediately". | Unchanged. | 11.3.1 covers the first for multiplayer. Conceding isn't defined for multiplayer (is the player eliminated under 11.3?); added to Appendix C. |
| 6.3.1 | The attacker attacks "an enemy unit or an opponent's base"; "the opponent that controls the enemy unit or base being attacked becomes the defending player." The same-arena requirement moved to 6.3.2.A. | The v7.0 copy had "an enemy unit in the same arena or the opponent's base." | Supports #3222's reading that an attack targets one opponent's unit or base, whose controller is the defending player. Still says nothing about defenders from two opponents: [RULES-4](#decisions). |
| 6.3.4.C, 6.3.5.D, 7.5.7.A | Overwhelm's excess damage goes to "the defending player's base." | Unchanged. | The Doubles overview sends it to the base of the controller of the unit that took the damage. See [RULES-4](#decisions). |
| 7.1.4 | An ability "that affects both players": simultaneous if possible, otherwise the controller of the card chooses the order. | Unchanged, worded for two players. | 11.4.3 is the multiplayer version. |
| 7.1.4.A | A choice about hidden information (each player discards from hand) is made by each player independently, then resolved simultaneously. A choice about open information (each player defeats a friendly unit) is made sequentially, then resolved simultaneously. | Not in the v7.0 copy. | Official basis for R9's hidden-information clause, and for its open-information clause: those choices are made **in sequence**. Who chooses first is not stated: [RULES-7](#decisions). |
| 7.5.11.B–C | *Second pass.* Sentinel and Saboteur: "if their opponent controls multiple units with Sentinel"; Saboteur may attack any unit in the arena "or the opponent's base". | Unchanged. | 11.4.4 limits Sentinel to its controller's cards, and 6.3.1 lets an attacker choose any opponent's base. Nothing new. |
| 7.5.13.F–G (Bounty) | An opponent of the unit's controller collects; a player who defeats or captures their own unit chooses the opponent; with more than two players, the opponent who defeated or captured it collects. | Same rules; the letters moved from E–F to F–G. | Matches R41. The plan's table cites 7.5.13.F–G. |
| 7.5.19.B, 8.25.1, 8.25.5, 8.25.6 | *Second pass.* Plot: "show your opponent each card with Plot" before playing it. To reveal is to show a card "to both players". | Unchanged. | R3 (deduced) reads a reveal as shown to every player; Plot's "show your opponent" reads the same way. VISIBILITY. |
| 7.6.9, 7.6.11–12 | One player orders their own triggers; nested triggers resolve before earlier ones. | Unchanged. | Unchanged. |
| 7.6.10 | "If both players" have triggers, the active player "chooses one player at a time"; each chosen player resolves all of theirs, "then the other player". | The "one player at a time" wording is not in the v7.0 copy. "Both" and "the other player" are still worded for two. | Supports open question 8's tentative answer, ruled as R58: [RULES-2](#decisions). |
| 7.7.4.E | Delayed effects at the same time: each controller orders their own; "if both players" have some, the active player chooses who goes first, "then the other player". | The v7.0 copy only said "the same rules apply as for simultaneous triggered abilities". | The same question as 7.6.10, for delayed effects: [RULES-3](#decisions), ruled as R59. Added to the plan's Phase 0 list. Belongs to TRIGGER. |
| 8.4.3 | "Choose a player" means "either player in the game", including the resolving player. | Unchanged, worded for two players. | R51 (judge) already reads unqualified "a player" as any player. Nothing new to rule on. |
| 8.27.3 | A unit that changes control during an attack stops being part of it. | Unchanged. | 11.4.5 is the multiplayer exception the plan relies on. |
| 11.2.1 | Multiplayer setup is as for two players, except mulligans go clockwise, starting with the active player. | The v7.0 copy said "first player decides, then clockwise". | Settles who starts the mulligans: the player with the initiative (the active player during setup, by 1.4.5). Appendix C updated. |
| 11.2.2 | Each player has their own portion of each arena, and each portion is part of the larger arena. | Unchanged. | The shared arena zones stay. |
| 11.2.3, 11.2.4 | Turns go clockwise from the player with the initiative. The phase ends once every player has passed consecutively. | Unchanged. | Unchanged. |
| 11.3.1 | An eliminated player can take no more actions. All cards they own are removed from play, and cards other players own in their play area go to their owners' discard piles. Removed cards aren't defeated or discarded and trigger nothing. Their triggered abilities still waiting to resolve are ignored. 11.3.1.A: the removed cards haven't "left play" for triggers, and units captured by them return to their owners' control. | The cards other players own, the ignored triggers and 11.3.1.A are not in the v7.0 copy. | Makes R42's main point official. Answers Appendix C's question about cards an eliminated player controls but doesn't own. |
| 11.3.2 | An eliminated player can't return to play, their base can't be healed, and abilities can't affect them. | Not in the v7.0 copy. | New for the game-flow project, and for MODEL-1: an eliminated player is someone abilities can't affect. |
| 11.3.3, 11.3.4 | A lasting or delayed effect the eliminated player created "earlier in the round they were eliminated" remains, and the remaining players resolve it as completely as possible. If they held the initiative, it returns to the centre and "can then be taken by a different player." | 11.3.4's last sentence is not in the v7.0 copy. | Answers Appendix C's question about taking the initiative again. Who makes the choices in an eliminated player's effects is still open, and so is what happens to effects they created in an earlier round (Appendix C). |
| 11.4.2 | "Opponent" is any one of the other players and "opponents" is each other player. "If a card ability only affects a single opponent, the player who played (for events) or controls (for unit abilities) the card chooses which opponent it affects." | The choice clause is not in the v7.0 copy. | The official basis for R40's choice. |
| 11.4.3 | An ability that affects several players resolves simultaneously if it can; otherwise the controller of the card chooses the order. | Not in the v7.0 copy. | Makes R9's ordering official. What's left of R9 is where "in player order" starts: [RULES-1](#decisions). |
| 11.4.4 | Sentinel protects only its controller's units and base. | Unchanged. | Unchanged. |
| 11.4.5 | If a defending unit goes to a player other than the attacker, the attack continues with its new controller as the defending player. | Unchanged. | Unchanged. |
| 12.4–12.6.1 | Twin Suns setup, counters and passing. 12.5.3 adds that a player who took a counter still resolves abilities triggered on their cards. | The rules are unchanged. | Already built for `fauxSuns`. |
| 12.6.2 | A player who eliminates another heals 5 from their own base, after elimination resolves. Not if a player eliminates themself. Its example: eliminating a player is "being the last player to damage the eliminated player's base". | The v7.0 copy listed it under 12.7. | Appendix C cites 12.6.2. The example partly answers Appendix C's question about who eliminates a player when the damage has several sources. |
| 12.7.1–12.7.3 | Once a player is eliminated, the game ends with the current phase; most remaining base HP wins; ties share the win. | Unchanged. | #3222 cited 11.7.1 (R48); corrected in #3270. |

Two corrections to the plan came out of this check:

- **Appendix C's note on numbering was wrong.** It said #3222's "11.7.1" showed that v9.0's numbering differs. v9.0 still
  numbers the end of the game 12.7; R48's citation was the error.
- **The old rules copy had the Twin Suns leader pairing wrong** (Villainy and Command). It is Villainy and Heroism, which
  is what `DeckValidator` enforces. Fixed in #3270.

## Decisions

The questions the rules leave open, for the judge. Each says which workstream waits on it.

| ID | Question | Options | Recommendation | Decided (who, when) |
|---|---|---|---|---|
| RULES-1 | **Where does "in player order" start?** 11.4.3 and 7.1.4.A now make the rest of R9 official; this is the part left. Two cards say it: Lom Pyke, Making a Withdrawal (the start makes no difference) and Reveal Intentions (it decides whether its player goes first or last). Waits: CHOICE, TRIGGER. | (a) The player to the active player's left, then clockwise, as R9 says. (b) The active player, then clockwise, which is what the two-player implementation of Reveal Intentions does today. | (a), as R9 says. | **Twin Suns: neither as written.** "Player order" is turn order, counted from the player who played the card or controls the ability. If that player takes part, they go first (Reveal Intentions, so today's implementation is right); if not, the first opponent clockwise from them goes first (Lom Pyke). It counts from the controller, not the active player. **Always Two: deferred** to the Always Two project. Turns alternate by team, so turn order gives no order of players; leaning towards following the seating clockwise from the controller, which needs open question 7 (seats within a team) first. Chaqa, 2026-12-11. Recorded in R9. |
| RULES-2 | **Trigger order with 3 or more players** (open question 8). 7.6.10 is still worded for two. Waits: TRIGGER-1. | (a) The active player picks one player at a time to resolve all of their triggers, and each player orders their own (the tentative answer). (b) Players resolve their triggers in turn order from the active player. | (a). It is the most direct extension of 7.6.10, and it leaves the active player the choice 7.6.10 gives them. | **(a).** The active player picks one player at a time, and may see each player's triggers resolve before picking the next. Also applies in Always Two. Chaqa, 2026-12-11. Recorded as R58. |
| RULES-3 | **Order of delayed effects with 3 or more players** (7.7.4.E, new). The same wording as 7.6.10. Waits: TRIGGER. | (a) The same as RULES-2. (b) A different rule. | (a). The two rules are worded alike, so they should extend alike. | **(a),** the same as R58. Also applies in Always Two. Chaqa, 2026-12-11. Recorded as R59. |
| RULES-4 | **One attack against units of different opponents** (open question 9; DERIVED-1). Only Darth Maul, Revenge At Last attacks two units. (i) May the two defenders belong to different opponents? (ii) If so, who is "the defending player" (24 cards say it)? Waits: DERIVED-1. | (i) Yes, the tentative answer; or no, both defenders must be one opponent's. (ii) Each defender's controller is a defending player, and an effect on "the defending player" applies to each of them; or the attacking player chooses one; or (i) is "no", so there is only ever one. | (i) Yes. 6.3.1 ties the defending player to the controller of what is attacked, and the Doubles overview already sends excess Overwhelm damage to each defender's own controller's base. (ii) Each defender's controller is a defending player, so Overwhelm needs no special case. For card text, a ruling is needed; the cards that can apply are Fallen Lightsaber, Condemn, Fearless Attack and Masterstroke. | **(i) Yes. (ii) Each defender's controller is a defending player,** and an effect on "the defending player" applies to each (Fearless Attack counts both players' units). Excess Overwhelm damage goes to each defender's controller's base. Chaqa, 2026-12-11. Recorded as R60. |
| RULES-5 | **Control (1.5.2, 8.27.1).** A player keeps control "until … their opponent takes control." Does that mean any opponent? Waits: DERIVED. | (a) Any opponent. (b) Only a specific opponent. | (a). 11.4.2 makes "opponent" any one other player, and 11.4.5 already lets a defending unit pass to a third player. | **(a).** A player told to take control of a unit may take any eligible unit, whoever controls it now. The engine tracks only the owner and the current controller; if who a card was taken from ever matters, it comes from the take-control event or last-known information. Control lasts until it leaves play or another player takes control of it (worded "another player" rather than "an opponent" on review, so a teammate in Always Two counts). An endpoint in the effect, such as "At the start of the regroup phase, its owner takes control of it", resolves as written even after a later change of control (added at Chaqa's request). Chaqa, 2026-12-11. Recorded as R61. |
| RULES-6 | **"Your opponent" on older cards** (open question 10). Eleven cards say it, all in Bounty reminder text. Waits: CARDS. | (a) Read it as "an opponent", with R40's choice (the tentative answer). (b) Something else. | (a). Since the phrase is only reminder text, the Bounty rule (R41, 7.5.13.G) decides who collects in any case. | **(a).** Read it as "an opponent", with R40's choice; the Bounty rule (R41) decides who collects. Also applies in Always Two. Chaqa, 2026-12-11. Recorded as R62. |
| RULES-7 | **Who makes open-information choices first** (7.1.4.A). Choices about open information are made one at a time, then resolve together, but 7.1.4.A doesn't say who goes first. Today each card fixes the order by the order it declares its target resolvers, and the five cards split: the opponent chooses first in Merciless Contest, Wrecker, Wrecking the Empire and Governor's Shuttle; the player who played the card chooses first in Time of Crisis and Rhydonium Detonation. 7.1.4.A applies to every game, so the ruling also has to say whether it covers 1v1 (raised in #3271's review). Found while adding 7.1.4.A to R9. Waits: CHOICE. | (a) The player who played or controls the card chooses the order. (b) Turn order, starting with that player. (c) Opponents first in turn order, that player last (today's order for three of the five cards). | (a), the principle 11.4.3 already uses for the order players are affected in; it includes both of today's orders. | **(a), unless the card states an order** (then "in player order" follows RULES-1). Chaqa, 2026-12-11. **Scope:** this is the rule in every game, 1v1 included, but this project implements it only for games with 3 or more players, and 1v1 keeps each card's current order. Bringing 1v1 in line is a separate change, outside this project, that can run in parallel or come after it. Chaqa, 2026-12-12, on #3271's review. Recorded in R9. |

**Settled by v9.0, to record in `rulings.md`:**

- **R9:** official by 7.1.4 and 11.4.3 (simultaneous if possible, otherwise the controller orders how the players are
  affected) and 7.1.4.A (hidden-information choices in secret, open-information choices one at a time, both resolved
  together). Who makes open-information choices first is RULES-7, and "in player order" is RULES-1. Updated in
  `rulings.md`.
- **R58:** supported by 7.6.10's "chooses one player at a time" (pointed out in #3270's review).
- **R42:** official by 11.3.1 that a card the eliminated player controls but doesn't own goes to its owner's discard pile
  and triggers nothing. Its points about effects that last "until it leaves play" stay a judge ruling.

## Implementation

1. **#3270:** `.claude/reference/swu-rules/` updated to v9.0, with the Doubles overview. Merged 2026-12-11.
2. **#3271:** this document; the plan's rules tables, "not settled" list, Risks and Appendix C updated to v9.0; the
   tracker. Merged 2026-12-12.
3. **After the rulings:** record each one in `rulings.md` and in the Decided column above, hand it to its workstream,
   and close RULES (stage d).
4. **The Phase 0 follow-up:** settled #3271's post-merge review: RULES-7's scope, R63 and R64, four code comments
   updated to v9.0 section numbers, and RULES closed (✅).

## Verification

RULES changes no code, so no spec proves it. Its output is checked by review:

- every row of the plan's rules tables cites a v9.0 section, or a ruling;
- every decision above is ruled on, and its answer is in the workstream that waits on it.

## Log

- **2026-12-10.** Read CR v9.0 (swudb.com/rules, 10/9/26) and the Doubles overview. Updated the rules reference
  (#3270). Compared the plan's rules with v9.0 (the table above). Found R48's wrong citation and the old copy's
  wrong pairing rule. Six questions for the judge.
- **2026-12-11.** Chaqa named owner. Ruled RULES-1 (Twin Suns; Always Two deferred), RULES-2 (R58), RULES-3 (R59) and
  RULES-4 (R60), recorded in `rulings.md`; open questions 8 and 9 marked answered. Ruled RULES-5 (R61): any opponent
  may take control, and the engine keeps only owner and controller. Ruled RULES-6 (R62): "your opponent" reads as "an
  opponent"; open question 10 marked answered. Every decision is ruled; each answer is in the plan section of the
  workstream that waits on it. RULES moves to stage d, closing when this PR merges.
- **2026-12-11, second pass.** An adversarial check against the official v9.0 text on swudb.com, not the condensed
  copy. Every rule number these documents cite matches its rule. Fixed: Appendix C cited setup as 5.2.c and 5.2.e
  (5.2.1.C, 5.2.1.E); the plan's Bounty row called 1.18.1's order "a ruling" and cited "1.18a"; this document still
  said the plan cites no section 8 rule, and that 7.7.4.E was not in the plan; sub-rule letters are now capitals, as
  in the CR. Added the two-player rules the first pass missed (marked *second pass* above), 11.3.1.A (captured
  units go back to their owners), and 12.6.2's example for who eliminates a player. None needs a new ruling.
- **2026-12-11, R9.** Adding 7.1.4.A's open-information half to R9 showed the CR doesn't say who makes those choices
  first. Asked and ruled as RULES-7: the player who played or controls the card chooses the order, unless the card
  states one. R9 rewritten as resolution order first, then how choices are made within it. The engine today fixes the
  order card by card (this entry first said the opponent always chooses first; corrected after #3271's review), so
  CHOICE replaces five fixed orders (Governor's Shuttle was missed at first) with the controller's choice.
- **2026-12-11, independent review.** A reviewer with no context checked the branch against the official PDF. Fixed:
  Overwhelm is 6.3.5.D only (6.3.4 ends at C; swudb.com and the repo's condensed copy both added a 6.3.4.D, and
  the condensed copy is fixed in this PR); 11.3.3
  keeps only effects created "earlier in the round they were eliminated"; the plan's end-of-phase row now cites
  1.15.5.B; R9 marks seeing earlier choices as deduced; Phase 0's checklist is ticked. Added 1.16.5.A, 5.6.2, 5.6.4
  and the second pass's harmless two-player rules; Appendix C gained conceding and effects from earlier rounds; three
  cases R60 leaves open went to DERIVED-1. FFG's per-card rulings (not card text) also say "your opponent" on six
  cards, such as I Am Your Father; CARDS reads them under R62.
  On the review's point, R61 now says control lasts until "another player" takes it, not "any opponent", so that a
  teammate taking control counts in Always Two (Chaqa).
  Also added to R61, at Chaqa's request: a control effect's endpoint ("At the start of the regroup phase, its owner
  takes control of it", on ten cards) resolves as written, even if control has changed again since.
- **2026-12-12, post-merge review of #3271.** RULES-7's engine claim corrected: the order is fixed card by card,
  and there are five cards, not one default (Governor's Shuttle was missed at first). Its scope ruled (Chaqa): the
  controller chooses the order in every game, but this project implements it only for 3 or more players; 1v1 keeps
  today's orders until a separate change, in parallel or after, brings it in line. Guerilla Insurgency's resource
  choice noted under CHOICE as possibly hidden information. Of the three attack cases R60 leaves open, Sentinel
  and Condemn were ruled (Chaqa) and recorded as R63 and R64; a defender changing control mid-attack stays deferred
  to DERIVED-1, with 11.4.5 and 8.27.3 noted there and the Always Two case of the attacker's teammate left open.
  With the review settled, RULES is done (✅): it closed with this Phase 0 follow-up, not when #3271 merged as the
  2026-12-11 entry expected.
