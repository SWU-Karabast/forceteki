# `zone-order.p1.swupgn`

This file is `zone-order.full.swupgn` redacted by SPEC §11 for seat 1 (`perspective:1`). These notes are informative; the vector files are the normative part. The `full` file was built by a script that tracks every place, so the numbers are not hand-typed. This file and its boards come from the reference redactor and applier. The lines these notes quote were then read against SPEC §11 by hand; the rest was not.

## Scenario

The order of the cards in every zone (`pos`, SPEC §7.3, W-68), and who is shown it (§10.3, R-18). Every card and token of the `full` file has a place, and both seats carry `deckOrder` (W-69). Entity ids below are the `full` file's.

| Step | What happens | What it shows about places |
|---|---|---|
| 0 | Setup: bases, leaders and four cards each. | A base zone holds the base at place 0 and the leader at place 1. Each hand holds places 0 to 3. Each seat's `deckOrder` lists its 8 remaining cards, top first. |
| 1 | Both seats keep. | |
| 2 | Each seat resources its second and fourth card. | A card that leaves the middle of a hand moves the cards after it down a place: the third card goes to place 1. The resource row fills from place 0. |
| 3 | P1 plays Battlefield Marine (`full` 5) from place 0 of its hand to place 0 of its ground arena. | The `full` `set` carries no `pos`: the number did not change. |
| 4 | P2 passes. | |
| 5 | P1 plays Distant Patroller (`full` 7). P1's hand is empty. | |
| 6 | P2 plays Cantina Bouncer (`full` 9), which returns Battlefield Marine to P1's hand (a `return` block before the move, W-66). | The Marine goes from place 0 of the arena to place 0 of the hand, so again the `full` `set` carries no `pos`. |
| 7 | P1 plays Battlefield Marine again. | |
| 8 | P2 plays Keep Fighting (`full` 11) to ready Cantina Bouncer. | The event is the bottom card of P2's discard pile: place 0. |
| 9, 10 | Both seats pass. Regroup: each seat draws 2 (CR 5.5.1.b). | `deckOrder` loses its top two cards. |
| 11 | Each seat resources one card, face down and exhausted: P1 its first, P2 its second (CR 5.5.1.c). Then every card readies (CR 5.5.1.d), and round 2 begins. | The resource rows grow to places 0 to 2. P1's other card moves down to place 0. |
| 12 | P1 plays a second Battlefield Marine (`full` 14). | It takes place 1 of the ground arena, after the first. |
| 13 | Cantina Bouncer attacks P1's base for 3. | |
| 14 | P1 passes. | |
| 15 | P2 plays a second Keep Fighting (`full` 15). | It lands on top of the first: place 1 of the discard pile. |

Costs and resource payments are not modelled, and the decks are short. Every card does what its text says.

## The redaction in brief

- **`deckOrder` is gone.** It is of class `full`: the `set` of `p1` and `p2` keeps `deckCount`, `handCount`, `credits` and `force`, and no `null` is written for it (§11.1). The viewer's own `DECKS` line loses `order` (R-11).
- **The viewer's own hand keeps every place**, with the `set` records that move cards down.
- **P2's resources are anonymous and still have a place** (R-02, R-05): `pos` is face-down, like `exhausted`. A viewer sees each face-down resource's place in the row.
- **Steps 6 and 8, P2's hand.** Cantina Bouncer and Keep Fighting are created on their `reveal` while still in P2's hand (R-03), with no `pos`: the viewer cannot see into that hand (R-18). The `set` that moves each into play then carries its place, though the `full` `set` carried none.
- **P2's draws and its cards that move within its hand emit nothing.**
